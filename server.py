"""
Python Backend for Emerald Green Environment Trust
- Serves the website frontend (index.html, styles.css, script.js, logo.png)
- Live Google Drive integration (/api/articles) with zero-stale-cache sync
- Instant Server-Sent Events (/api/articles/stream) that push updates to the
  browser as soon as a new article, PDF, or Sheet is uploaded to Google Drive
- Public PDF & Google Sheet source viewer/download routes
"""

from __future__ import annotations

import asyncio
import json
import mimetypes
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Set

import requests
import uvicorn
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse, Response, StreamingResponse
from pydantic import BaseModel, Field

from drive_sync import BASE_DIR, DEFAULT_FOLDER_ID, HTTP_HEADERS, DriveSyncService

POLL_INTERVAL_SECONDS = max(2, int(os.getenv("DRIVE_POLL_INTERVAL", "5")))

sync_service = DriveSyncService(folder_id=DEFAULT_FOLDER_ID)
latest_payload: Dict[str, Any] = {}
subscribers: Set[asyncio.Queue[str]] = set()
_sync_lock = asyncio.Lock()


async def perform_sync(force: bool = False) -> Dict[str, Any]:
    """Run Drive sync in a worker thread and broadcast SSE updates if anything changed."""
    global latest_payload
    async with _sync_lock:
        if force or not latest_payload:
            prev_fp = latest_payload.get("fingerprint") if latest_payload else None
            payload = await asyncio.to_thread(sync_service.sync)
            latest_payload = payload
            if prev_fp and payload.get("fingerprint") != prev_fp:
                await broadcast_update(payload)
            return payload
        return latest_payload


async def broadcast_update(payload: Dict[str, Any]) -> None:
    data = json.dumps(payload)
    dead: list[asyncio.Queue[str]] = []
    for q in subscribers:
        try:
            q.put_nowait(data)
        except Exception:
            dead.append(q)
    for q in dead:
        subscribers.discard(q)


async def drive_watcher_loop() -> None:
    """Continuously watches the Google Drive folder so new uploads reflect instantly."""
    while True:
        try:
            await perform_sync(force=True)
        except Exception:
            pass
        await asyncio.sleep(POLL_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(_: FastAPI):
    watcher_task = asyncio.create_task(drive_watcher_loop())
    try:
        yield
    finally:
        watcher_task.cancel()
        try:
            await watcher_task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="Emerald Green Environment Trust API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health() -> JSONResponse:
    payload = await perform_sync(force=False)
    return JSONResponse(
        {
            "status": "ok",
            "drive_folder_id": payload.get("drive_folder_id"),
            "drive_status": payload.get("drive_status"),
            "article_count": len(payload.get("articles", [])),
            "synced_at": payload.get("synced_at"),
        },
        headers={"Cache-Control": "no-store"},
    )


@app.get("/api/articles")
async def get_articles(refresh: int = Query(default=1, ge=0, le=1)) -> JSONResponse:
    """
    Fetch articles immediately from Google Drive.
    Defaults to refresh=1 so every call reflects newly uploaded Drive files right away.
    """
    payload = await perform_sync(force=bool(refresh))
    return JSONResponse(payload, headers={"Cache-Control": "no-store"})


@app.get("/api/articles/stream")
async def stream_articles(request: Request) -> StreamingResponse:
    """Server-Sent Events stream for instant browser updates when Drive changes."""
    queue: asyncio.Queue[str] = asyncio.Queue()
    subscribers.add(queue)

    async def event_generator():
        try:
            initial = await perform_sync(force=False)
            yield f"event: articles_updated\ndata: {json.dumps(initial)}\n\n"

            while True:
                if await request.is_disconnected():
                    break
                try:
                    data = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield f"event: articles_updated\ndata: {data}\n\n"
                except asyncio.TimeoutError:
                    yield ": heartbeat\n\n"
        finally:
            subscribers.discard(queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/webhook/drive")
async def drive_webhook() -> JSONResponse:
    """Optional Google Drive Push Notification webhook for sub-second sync."""
    payload = await perform_sync(force=True)
    await broadcast_update(payload)
    return JSONResponse({"synced": True, "synced_at": payload.get("synced_at")})


class WardActionSubmission(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=160)
    ward: str = Field(default="", max_length=120)
    role: str = Field(default="Ward Observer", max_length=80)
    note: str = Field(default="", max_length=1200)


SUBMISSIONS_FILE = BASE_DIR / "submissions.json"


@app.post("/api/action/join")
async def submit_ward_action(entry: WardActionSubmission) -> JSONResponse:
    """Record citizen observer signups or unchecked-concretization field reports."""
    record = {
        "submitted_at": datetime.now(timezone.utc).isoformat(),
        "name": entry.name.strip(),
        "email": entry.email.strip(),
        "ward": entry.ward.strip(),
        "role": entry.role.strip(),
        "note": entry.note.strip(),
    }
    try:
        existing = []
        if SUBMISSIONS_FILE.exists():
            existing = json.loads(SUBMISSIONS_FILE.read_text(encoding="utf-8"))
        existing.append(record)
        SUBMISSIONS_FILE.write_text(json.dumps(existing, indent=2), encoding="utf-8")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not save submission: {exc}")

    return JSONResponse(
        {
            "ok": True,
            "message": "Thank you for joining the Ward Watch. Our team will reach out shortly.",
            "submitted_at": record["submitted_at"],
        }
    )


def _get_drive_token() -> str | None:
    sa_path = sync_service._service_account_path()
    if sa_path:
        return sync_service._get_service_account_token(sa_path)
    return None


@app.get("/api/source/view/{file_id}")
async def view_source(file_id: str):
    """Stream a PDF/file inline in the browser or redirect to Google Drive view."""
    if file_id.startswith("local-"):
        local_path = sync_service.resolve_local_file(file_id)
        if not local_path:
            raise HTTPException(status_code=404, detail="Source file not found")
        mime, _ = mimetypes.guess_type(local_path.name)
        return FileResponse(
            local_path,
            media_type=mime or "application/octet-stream",
            headers={"Content-Disposition": f'inline; filename="{local_path.name}"'},
        )

    token = _get_drive_token()
    if token:
        r = await asyncio.to_thread(
            requests.get,
            f"https://www.googleapis.com/drive/v3/files/{file_id}",
            headers={**HTTP_HEADERS, "Authorization": f"Bearer {token}"},
            params={"alt": "media"},
            timeout=25,
        )
        if r.ok:
            ctype = r.headers.get("Content-Type", "application/pdf")
            return Response(
                content=r.content,
                media_type=ctype,
                headers={"Content-Disposition": "inline"},
            )

    return RedirectResponse(url=f"https://drive.google.com/file/d/{file_id}/view")


@app.get("/api/source/download/{file_id}")
async def download_source(file_id: str):
    """Download a PDF or spreadsheet source directly."""
    if file_id.startswith("local-"):
        local_path = sync_service.resolve_local_file(file_id)
        if not local_path:
            raise HTTPException(status_code=404, detail="Source file not found")
        return FileResponse(local_path, filename=local_path.name)

    token = _get_drive_token()
    if token:
        r = await asyncio.to_thread(
            requests.get,
            f"https://www.googleapis.com/drive/v3/files/{file_id}",
            headers={**HTTP_HEADERS, "Authorization": f"Bearer {token}"},
            params={"alt": "media"},
            timeout=25,
        )
        if r.ok:
            ctype = r.headers.get("Content-Type", "application/octet-stream")
            return Response(
                content=r.content,
                media_type=ctype,
                headers={"Content-Disposition": f'attachment; filename="{file_id}"'},
            )

    return RedirectResponse(url=f"https://drive.google.com/uc?export=download&id={file_id}")


# ----------------------------------------------------------------------
# React SPA Static Files (serves frontend/dist when built, with fallback)
# ----------------------------------------------------------------------
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"


@app.get("/")
async def serve_index() -> FileResponse:
    dist_index = FRONTEND_DIST / "index.html"
    if dist_index.exists():
        return FileResponse(dist_index, media_type="text/html")
    return FileResponse(BASE_DIR / "index.html", media_type="text/html")


@app.get("/{full_path:path}")
async def serve_spa_or_asset(full_path: str) -> FileResponse:
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API route not found")

    # 1. Check built React dist assets first
    if FRONTEND_DIST.exists():
        candidate = (FRONTEND_DIST / full_path).resolve()
        if str(candidate).startswith(str(FRONTEND_DIST.resolve())) and candidate.is_file():
            return FileResponse(candidate)

    # 2. Check workspace root static assets (logo.png, bg-forest.jpg, snake-frame.png, etc.)
    root_allowed = {
        "index.html",
        "styles.css",
        "script.js",
        "logo.png",
        "logo.jpg",
        "bg-forest.jpg",
        "snake-frame.png",
    }
    if full_path in root_allowed and (BASE_DIR / full_path).is_file():
        return FileResponse(BASE_DIR / full_path)

    # 3. React Router SPA fallback for client-side routes (/about, /blog, /mission-vision, /work, /location)
    dist_index = FRONTEND_DIST / "index.html"
    if dist_index.exists():
        return FileResponse(dist_index, media_type="text/html")

    raise HTTPException(status_code=404, detail="File not found")


if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("server:app", host="0.0.0.0", port=port, reload=False)
