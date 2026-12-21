"""
Python Backend for Emerald Green Environment Trust
- Serves the website frontend (React SPA in frontend/dist)
- Live Google Drive Blog sync (/api/articles + SSE /api/articles/stream)
- Live Google Drive Work Photos sync (/api/work-photos + SSE /api/work-photos/stream)
- Zero-redirect In-UI Media, PDF (raw + PyMuPDF page renderer), Sheet, and Document APIs
"""

from __future__ import annotations

import asyncio
import json
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any, Dict, Set

import uvicorn
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response, StreamingResponse
from pydantic import BaseModel, Field

from db import db_manager
from drive_sync import (
    BASE_DIR,
    DEFAULT_FOLDER_ID,
    WORK_PHOTOS_FOLDER_ID,
    DriveSyncService,
    WorkPhotosSyncService,
)

POLL_INTERVAL_SECONDS = max(2, int(os.getenv("DRIVE_POLL_INTERVAL", "5")))
IS_VERCEL = bool(os.getenv("VERCEL"))

sync_service = DriveSyncService(folder_id=DEFAULT_FOLDER_ID)
photos_service = WorkPhotosSyncService(folder_id=WORK_PHOTOS_FOLDER_ID)

latest_payload: Dict[str, Any] = {}
latest_photos_payload: Dict[str, Any] = {}

subscribers: Set[asyncio.Queue[str]] = set()
photo_subscribers: Set[asyncio.Queue[str]] = set()

_sync_lock = asyncio.Lock()
_photos_lock = asyncio.Lock()


async def perform_sync(force: bool = False) -> Dict[str, Any]:
    """Run Drive blog sync in a worker thread and broadcast SSE updates if anything changed."""
    global latest_payload
    async with _sync_lock:
        if force or not latest_payload:
            prev_fp = latest_payload.get("fingerprint") if latest_payload else None
            payload = await asyncio.to_thread(sync_service.sync)
            latest_payload = payload
            try:
                await asyncio.to_thread(
                    db_manager.sync_articles_index, payload.get("articles", [])
                )
            except Exception:
                pass
            if prev_fp and payload.get("fingerprint") != prev_fp:
                await _broadcast(subscribers, payload)
            return payload
        return latest_payload


async def perform_photos_sync(force: bool = False) -> Dict[str, Any]:
    """Run Work Photos Drive sync in a worker thread and broadcast SSE updates if anything changed."""
    global latest_photos_payload
    async with _photos_lock:
        if force or not latest_photos_payload:
            prev_fp = latest_photos_payload.get("fingerprint") if latest_photos_payload else None
            payload = await asyncio.to_thread(photos_service.sync)
            latest_photos_payload = payload
            if prev_fp and payload.get("fingerprint") != prev_fp:
                await _broadcast(photo_subscribers, payload)
            return payload
        return latest_photos_payload


async def _broadcast(queues: Set[asyncio.Queue[str]], payload: Dict[str, Any]) -> None:
    data = json.dumps(payload)
    dead: list[asyncio.Queue[str]] = []
    for q in queues:
        try:
            q.put_nowait(data)
        except Exception:
            dead.append(q)
    for q in dead:
        queues.discard(q)


async def drive_watcher_loop() -> None:
    """Continuously watches both Google Drive folders so new uploads reflect live."""
    while True:
        try:
            await asyncio.gather(
                perform_sync(force=True),
                perform_photos_sync(force=True),
                return_exceptions=True,
            )
        except Exception:
            pass
        await asyncio.sleep(POLL_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(_: FastAPI):
    if IS_VERCEL:
        yield
        return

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
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ----------------------------------------------------------------------
# Health & Live Sync APIs (Articles + Work Photos)
# ----------------------------------------------------------------------
@app.get("/api/health")
async def health() -> JSONResponse:
    articles_payload, photos_payload = await asyncio.gather(
        perform_sync(force=False),
        perform_photos_sync(force=False),
    )
    db_status = await asyncio.to_thread(db_manager.get_status)
    return JSONResponse(
        {
            "status": "ok",
            "drive_folder_id": articles_payload.get("drive_folder_id"),
            "drive_status": articles_payload.get("drive_status"),
            "article_count": len(articles_payload.get("articles", [])),
            "work_photos_folder_id": photos_payload.get("folder_id"),
            "work_photos_status": photos_payload.get("drive_status"),
            "work_photo_count": photos_payload.get("count", 0),
            "database": db_status,
            "synced_at": articles_payload.get("synced_at"),
        },
        headers={"Cache-Control": "no-store"},
    )


@app.get("/api/db/status")
async def get_db_status() -> JSONResponse:
    """Return database backend status (Postgres on Vercel vs SQLite fallback) and row counts."""
    await perform_sync(force=False)
    status = await asyncio.to_thread(db_manager.get_status)
    return JSONResponse(status, headers={"Cache-Control": "no-store"})


# ----------------------------------------------------------------------
# Database-Backed Article Index, Likes & Comments APIs
# ----------------------------------------------------------------------
class LikeToggleRequest(BaseModel):
    visitor_id: str = Field(..., min_length=4, max_length=120)


class CommentCreateRequest(BaseModel):
    author_name: str = Field(..., min_length=2, max_length=80)
    body: str = Field(..., min_length=2, max_length=1500)


@app.get("/api/articles/index")
async def get_articles_index() -> JSONResponse:
    """Return the persistent ordered index of synced Drive articles with engagement counts."""
    await perform_sync(force=False)
    indexed = await asyncio.to_thread(db_manager.get_indexed_articles)
    eng = await asyncio.to_thread(db_manager.get_engagement_summary, "")
    for item in indexed:
        aid = item["id"]
        item["likes_count"] = eng["likes"].get(aid, 0)
        item["comments_count"] = eng["comments_count"].get(aid, 0)
    return JSONResponse(
        {
            "backend": eng["backend"],
            "persistent": eng["persistent"],
            "count": len(indexed),
            "articles": indexed,
        },
        headers={"Cache-Control": "no-store"},
    )


@app.get("/api/articles/engagement")
async def get_articles_engagement(visitor_id: str = Query(default="")) -> JSONResponse:
    """Return like counts, current visitor's liked map, and comment counts for all articles."""
    summary = await asyncio.to_thread(db_manager.get_engagement_summary, visitor_id.strip())
    return JSONResponse(summary, headers={"Cache-Control": "no-store"})


@app.post("/api/articles/{article_id}/like")
async def toggle_article_like(article_id: str, req: LikeToggleRequest) -> JSONResponse:
    """Toggle a like on an article for a given visitor_id and return updated count."""
    count, liked = await asyncio.to_thread(
        db_manager.toggle_like, article_id.strip(), req.visitor_id.strip()
    )
    return JSONResponse(
        {"article_id": article_id, "likes_count": count, "liked": liked},
        headers={"Cache-Control": "no-store"},
    )


@app.get("/api/articles/{article_id}/comments")
async def list_article_comments(article_id: str) -> JSONResponse:
    """Return all reader comments for an article (newest first)."""
    comments = await asyncio.to_thread(db_manager.get_comments, article_id.strip())
    return JSONResponse(
        {"article_id": article_id, "count": len(comments), "comments": comments},
        headers={"Cache-Control": "no-store"},
    )


@app.post("/api/articles/{article_id}/comments")
async def create_article_comment(article_id: str, req: CommentCreateRequest) -> JSONResponse:
    """Store a new reader comment on an article in the database."""
    author = req.author_name.strip()
    body = req.body.strip()
    if len(author) < 2 or len(body) < 2:
        raise HTTPException(status_code=400, detail="Please enter both your name and a comment.")
    comment = await asyncio.to_thread(db_manager.add_comment, article_id.strip(), author, body)
    all_comments = await asyncio.to_thread(db_manager.get_comments, article_id.strip())
    return JSONResponse(
        {
            "ok": True,
            "comment": comment,
            "count": len(all_comments),
            "comments": all_comments,
        },
        status_code=201,
        headers={"Cache-Control": "no-store"},
    )


@app.get("/api/articles")
async def get_articles(refresh: int = Query(default=1, ge=0, le=1)) -> JSONResponse:
    """Fetch articles immediately from Google Drive (and local mirror)."""
    payload = await perform_sync(force=bool(refresh))
    return JSONResponse(payload, headers={"Cache-Control": "no-store"})


@app.get("/api/articles/stream")
async def stream_articles(request: Request):
    """Server-Sent Events stream for instant browser updates when Drive changes."""
    if IS_VERCEL:
        return Response(status_code=204)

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


@app.get("/api/work-photos")
async def get_work_photos(refresh: int = Query(default=1, ge=0, le=1)) -> JSONResponse:
    """Fetch work pictures from the Google Drive folder (and local mirror)."""
    payload = await perform_photos_sync(force=bool(refresh))
    return JSONResponse(payload, headers={"Cache-Control": "no-store"})


@app.get("/api/work-photos/stream")
async def stream_work_photos(request: Request):
    """Server-Sent Events stream for instant Work Gallery updates when Drive photos change."""
    if IS_VERCEL:
        return Response(status_code=204)

    queue: asyncio.Queue[str] = asyncio.Queue()
    photo_subscribers.add(queue)

    async def event_generator():
        try:
            initial = await perform_photos_sync(force=False)
            yield f"event: photos_updated\ndata: {json.dumps(initial)}\n\n"

            while True:
                if await request.is_disconnected():
                    break
                try:
                    data = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield f"event: photos_updated\ndata: {data}\n\n"
                except asyncio.TimeoutError:
                    yield ": heartbeat\n\n"
        finally:
            photo_subscribers.discard(queue)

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
    articles_payload, photos_payload = await asyncio.gather(
        perform_sync(force=True),
        perform_photos_sync(force=True),
    )
    await asyncio.gather(
        _broadcast(subscribers, articles_payload),
        _broadcast(photo_subscribers, photos_payload),
    )
    return JSONResponse(
        {
            "synced": True,
            "synced_at": articles_payload.get("synced_at"),
            "article_count": len(articles_payload.get("articles", [])),
            "photo_count": photos_payload.get("count", 0),
        }
    )


# ----------------------------------------------------------------------
# Zero-Redirect Media & In-UI Source Viewer Endpoints
# ----------------------------------------------------------------------
@app.get("/api/media/{file_id}")
async def serve_work_media(file_id: str) -> Response:
    """Stream work gallery photo bytes directly inline without ever redirecting to Drive."""
    await perform_photos_sync(force=False)
    res = await asyncio.to_thread(photos_service.get_media_bytes, file_id)
    if not res:
        # Also allow serving image files from the articles folder
        await perform_sync(force=False)
        res = await asyncio.to_thread(sync_service.get_source_bytes, file_id, False)
    if not res:
        raise HTTPException(status_code=404, detail="Media file not found")
    raw, mime, name = res
    return Response(
        content=raw,
        media_type=mime,
        headers={
            "Content-Disposition": f'inline; filename="{name}"',
            "Cache-Control": "public, max-age=3600",
        },
    )


@app.get("/api/source/view/{file_id}")
async def view_source(file_id: str, as_pdf: int = Query(default=0, ge=0, le=1)) -> Response:
    """
    Stream a PDF, document, or media file directly INLINE in the browser.
    NEVER redirects to Google Drive.
    """
    await perform_sync(force=False)
    res = await asyncio.to_thread(sync_service.get_source_bytes, file_id, bool(as_pdf))
    if not res:
        raise HTTPException(
            status_code=404,
            detail="Source file is not accessible locally or from Google Drive right now.",
        )
    raw, mime, name = res
    return Response(
        content=raw,
        media_type=mime,
        headers={
            "Content-Disposition": f'inline; filename="{name}"',
            "Cache-Control": "public, max-age=600",
            "X-Content-Type-Options": "nosniff",
        },
    )


@app.get("/api/source/pdf-info/{file_id}")
async def get_pdf_info(file_id: str) -> JSONResponse:
    """Return page count, dimensions, and metadata for the zero-redirect in-UI PDF viewer."""
    await perform_sync(force=False)
    info = await asyncio.to_thread(sync_service.get_pdf_info, file_id)
    if not info:
        raise HTTPException(status_code=404, detail="PDF preview not available for this source")
    return JSONResponse(info, headers={"Cache-Control": "public, max-age=600"})


@app.get("/api/source/pdf-page/{file_id}/{page_num}")
async def render_pdf_page(
    file_id: str,
    page_num: int,
    scale: float = Query(default=1.65, ge=0.5, le=2.8),
) -> Response:
    """Render a single PDF page directly to a crisp JPEG image for universal in-UI viewing."""
    await perform_sync(force=False)
    img_bytes = await asyncio.to_thread(
        sync_service.render_pdf_page_image, file_id, page_num, scale
    )
    if not img_bytes:
        raise HTTPException(status_code=404, detail="PDF page not found")
    return Response(
        content=img_bytes,
        media_type="image/jpeg",
        headers={
            "Content-Disposition": f'inline; filename="{file_id}_page_{page_num}.jpg"',
            "Cache-Control": "public, max-age=3600",
        },
    )


@app.get("/api/source/sheet/{file_id}")
async def get_sheet_source(file_id: str) -> JSONResponse:
    """Return full structured spreadsheet rows for interactive in-UI table viewing."""
    await perform_sync(force=False)
    data = await asyncio.to_thread(sync_service.get_sheet_data, file_id)
    if not data:
        raise HTTPException(status_code=404, detail="Spreadsheet dataset not found")
    return JSONResponse(data, headers={"Cache-Control": "no-store"})


@app.get("/api/source/document/{file_id}")
async def get_document_source(file_id: str) -> JSONResponse:
    """Return structured document blocks and publication source metadata for in-UI viewing."""
    payload = await perform_sync(force=False)
    for art in payload.get("articles", []):
        if art.get("id") == file_id:
            return JSONResponse(
                {
                    "id": art["id"],
                    "title": art["title"],
                    "subtitle": art.get("subtitle", ""),
                    "author": art.get("author", ""),
                    "published_date": art.get("published_date", ""),
                    "file_name": art.get("file_name", ""),
                    "mime_type": art.get("mime_type", ""),
                    "content_kind": art.get("content_kind", "document"),
                    "blocks": art.get("blocks", []),
                    "paragraphs": art.get("paragraphs", []),
                    "publication_source": art.get("publication_source"),
                    "publication_sources": art.get("publication_sources", []),
                },
                headers={"Cache-Control": "no-store"},
            )
    raise HTTPException(status_code=404, detail="Document source not found")


@app.get("/api/source/download/{file_id}")
async def download_source(file_id: str) -> Response:
    """Download a PDF, document, or spreadsheet source directly."""
    await perform_sync(force=False)
    res = await asyncio.to_thread(sync_service.get_source_bytes, file_id, False)
    if not res:
        raise HTTPException(status_code=404, detail="Source file not found")
    raw, mime, name = res
    return Response(
        content=raw,
        media_type=mime or "application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{name}"'},
    )


# ----------------------------------------------------------------------
# Ward Watch Civic Action Form Endpoint
# ----------------------------------------------------------------------
class WardActionSubmission(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=160)
    ward: str = Field(default="", max_length=120)
    role: str = Field(default="Ward Observer", max_length=80)
    note: str = Field(default="", max_length=1200)


from pathlib import Path

SUBMISSIONS_FILE = (
    Path("/tmp/submissions.json") if IS_VERCEL else (BASE_DIR / "submissions.json")
)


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
        await asyncio.to_thread(
            db_manager.add_ward_submission,
            record["name"],
            record["email"],
            record["ward"],
            record["role"],
            record["note"],
            record["submitted_at"],
        )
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


# ----------------------------------------------------------------------
# React SPA Static Files (serves frontend/dist when built, with fallback)
# ----------------------------------------------------------------------
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"


NO_CACHE_HTML_HEADERS = {
    "Cache-Control": "no-cache, no-store, must-revalidate",
    "Pragma": "no-cache",
    "Expires": "0",
}


@app.get("/")
async def serve_index() -> FileResponse:
    dist_index = FRONTEND_DIST / "index.html"
    if dist_index.exists():
        return FileResponse(dist_index, media_type="text/html", headers=NO_CACHE_HTML_HEADERS)
    return FileResponse(BASE_DIR / "index.html", media_type="text/html", headers=NO_CACHE_HTML_HEADERS)


@app.get("/{full_path:path}")
async def serve_spa_or_asset(full_path: str) -> FileResponse:
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API route not found")

    # 1. Check built React dist assets first
    if FRONTEND_DIST.exists():
        candidate = (FRONTEND_DIST / full_path).resolve()
        if str(candidate).startswith(str(FRONTEND_DIST.resolve())) and candidate.is_file():
            headers = (
                {"Cache-Control": "public, max-age=31536000, immutable"}
                if full_path.startswith("assets/")
                else None
            )
            return FileResponse(candidate, headers=headers)

    # Never serve HTML SPA fallback for missing static assets (prevents MIME-type blank screen on stale caches)
    if full_path.startswith(("assets/", "images/")) or "." in Path(full_path).name:
        # Check workspace root static assets before 404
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
        raise HTTPException(status_code=404, detail="Asset not found")

    # 3. React Router SPA fallback for client-side routes (/about, /blog, /mission-vision, /work, /location)
    dist_index = FRONTEND_DIST / "index.html"
    if dist_index.exists():
        return FileResponse(dist_index, media_type="text/html", headers=NO_CACHE_HTML_HEADERS)

    raise HTTPException(status_code=404, detail="File not found")


if __name__ == "__main__":
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "8080"))
    uvicorn.run("server:app", host=host, port=port, reload=False)
