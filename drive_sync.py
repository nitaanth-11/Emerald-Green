"""
Real-time Google Drive & Local Media/Article Sync Engine for Emerald Green Environment Trust.

Supports:
1. Google Drive Service Account (service_account.json or GOOGLE_SERVICE_ACCOUNT_FILE)
2. Google Drive API v3 Key (GOOGLE_API_KEY) for publicly shared folders
3. Zero-config Public Drive Folder scraping (embeddedfolderview) when folder is shared
   as "Anyone with the link can view"
4. Local `articles/` and `work_photos/` mirror folders (with Drive-ID deduplication)
   so all content renders immediately and seamlessly transitions to live Drive updates.

Handles ANY content pushed to Drive:
- Google Docs, PDFs (both native text & scanned press clippings), DOCX, Markdown, TXT, HTML
- Google Slides / Presentations (rendered slide-by-slide via PDF)
- Google Sheets, CSV, XLSX (full interactive tabular datasets)
- Images (JPEG, PNG, WebP, GIF) — both in the Work Photos gallery and as visual blog dispatches
"""

from __future__ import annotations

import base64
import csv
import hashlib
import io
import json
import mimetypes
import os
import re
import time
import xml.etree.ElementTree as ET
import zipfile
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import fitz  # PyMuPDF
import openpyxl
import requests
from bs4 import BeautifulSoup
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding

BASE_DIR = Path(__file__).resolve().parent


def _load_dotenv(env_path: Path) -> None:
    """Load key=value pairs from .env into os.environ without overriding existing env vars."""
    if not env_path.is_file():
        return
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val
    except Exception:
        pass


_load_dotenv(BASE_DIR / ".env")

LOCAL_ARTICLES_DIR = BASE_DIR / "articles"
LOCAL_WORK_PHOTOS_DIR = BASE_DIR / "work_photos"

DEFAULT_FOLDER_ID = os.getenv("DRIVE_FOLDER_ID", "1id547FTD7hEQrRtxNWsNoKK-8jEWHjnz").strip()
WORK_PHOTOS_FOLDER_ID = os.getenv(
    "WORK_PHOTOS_FOLDER_ID", "1vmRBLbWyk2941ZWBw_ugCTGxj72CoftI"
).strip()

DRIVE_FOLDER_URL = f"https://drive.google.com/drive/folders/{DEFAULT_FOLDER_ID}?usp=drive_link"
WORK_PHOTOS_FOLDER_URL = (
    f"https://drive.google.com/drive/folders/{WORK_PHOTOS_FOLDER_ID}?usp=drive_link"
)

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp"}
DOCUMENT_EXTENSIONS = {".pdf", ".md", ".txt", ".docx", ".html", ".htm"}
SHEET_EXTENSIONS = {".xlsx", ".xls", ".csv"}

HTTP_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    )
}


@dataclass
class SourceItem:
    id: str
    name: str
    kind: str  # "pdf" | "sheet" | "document" | "image" | "slides" | "citation"
    mime_type: str
    view_url: str  # In-UI endpoint (/api/source/view/... or /api/source/sheet/...)
    download_url: str
    origin: str  # "drive" | "local" | "sample"
    modified_time: str = ""
    publisher: str = ""
    published_date: str = ""
    file_name: str = ""
    page_count: Optional[int] = None
    external_url: Optional[str] = None
    description: str = ""
    preview_rows: Optional[List[List[str]]] = None
    total_rows: int = 0


@dataclass
class ArticleItem:
    id: str
    title: str
    category: str
    author: str
    published_date: str
    modified_time: str
    read_time: str
    summary: str
    paragraphs: List[str]
    origin: str  # "drive" | "local" | "sample"
    file_name: str
    mime_type: str
    view_url: str
    pdf_url: Optional[str]
    sheet_url: Optional[str]
    is_sample: bool = False
    subtitle: str = ""
    content_kind: str = "document"  # "document" | "pdf_article" | "pdf_scan" | "markdown" | "slides" | "image" | "sheet"
    cover_image: Optional[str] = None
    page_count: Optional[int] = None
    blocks: List[Dict[str, Any]] = field(default_factory=list)
    publication_source: Optional[Dict[str, Any]] = None
    publication_sources: List[Dict[str, Any]] = field(default_factory=list)
    article_index: int = 0
    sort_timestamp: str = ""


@dataclass
class WorkPhotoItem:
    id: str
    name: str
    title: str
    caption: str
    date: str
    modified_time: str
    mime_type: str
    url: str
    thumbnail_url: str
    origin: str  # "drive" | "local"
    drive_url: Optional[str] = None
    size: Optional[int] = None


class DriveBaseClient:
    """Shared Google Drive auth, listing, and reliable binary download helpers."""

    def __init__(self, folder_id: str) -> None:
        self.folder_id = folder_id
        self._sa_token: Optional[str] = None
        self._sa_token_expiry: float = 0.0

    def _service_account_path(self) -> Optional[Path]:
        env_path = os.getenv("GOOGLE_SERVICE_ACCOUNT_FILE", "").strip()
        candidates = []
        if env_path:
            candidates.append(Path(env_path))
        candidates.append(BASE_DIR / "service_account.json")
        candidates.append(BASE_DIR / "credentials.json")
        for candidate in candidates:
            if candidate.exists() and candidate.is_file():
                try:
                    data = json.loads(candidate.read_text(encoding="utf-8"))
                    if data.get("type") == "service_account" and "private_key" in data:
                        return candidate
                except Exception:
                    continue
        return None

    def _service_account_dict(self) -> Optional[Dict[str, Any]]:
        """Load Service Account JSON from GOOGLE_SERVICE_ACCOUNT_JSON env var (raw or base64) or local file."""
        raw_env = os.getenv("GOOGLE_SERVICE_ACCOUNT_JSON", "").strip()
        if raw_env:
            try:
                if raw_env.startswith("{"):
                    data = json.loads(raw_env)
                else:
                    decoded = base64.b64decode(raw_env).decode("utf-8")
                    data = json.loads(decoded)
                if data.get("type") == "service_account" and "private_key" in data:
                    return data
            except Exception:
                pass

        sa_path = self._service_account_path()
        if sa_path:
            try:
                data = json.loads(sa_path.read_text(encoding="utf-8"))
                if data.get("type") == "service_account" and "private_key" in data:
                    return data
            except Exception:
                pass
        return None

    def _get_service_account_token(self, sa: Dict[str, Any]) -> Optional[str]:
        now = time.time()
        if self._sa_token and now < self._sa_token_expiry - 60:
            return self._sa_token

        try:
            private_key = serialization.load_pem_private_key(
                sa["private_key"].encode("utf-8"), password=None
            )
            header = {"alg": "RS256", "typ": "JWT"}
            payload = {
                "iss": sa["client_email"],
                "scope": "https://www.googleapis.com/auth/drive.readonly",
                "aud": sa.get("token_uri", "https://oauth2.googleapis.com/token"),
                "iat": int(now),
                "exp": int(now) + 3600,
            }

            def b64url(obj: dict) -> str:
                raw = json.dumps(obj, separators=(",", ":")).encode("utf-8")
                return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")

            signing_input = f"{b64url(header)}.{b64url(payload)}".encode("ascii")
            signature = private_key.sign(
                signing_input, padding.PKCS1v15(), hashes.SHA256()
            )
            jwt_token = (
                signing_input.decode("ascii")
                + "."
                + base64.urlsafe_b64encode(signature).rstrip(b"=").decode("ascii")
            )

            resp = requests.post(
                sa.get("token_uri", "https://oauth2.googleapis.com/token"),
                data={
                    "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
                    "assertion": jwt_token,
                },
                timeout=12,
            )
            if resp.ok:
                token_data = resp.json()
                self._sa_token = token_data.get("access_token")
                self._sa_token_expiry = now + float(token_data.get("expires_in", 3600))
                return self._sa_token
        except Exception:
            return None
        return None

    def get_active_token(self) -> Optional[str]:
        sa = self._service_account_dict()
        if sa:
            return self._get_service_account_token(sa)
        return None

    def _fetch_via_drive_api(self) -> Tuple[str, List[Dict[str, Any]], Optional[str]]:
        sa = self._service_account_dict()
        api_key = os.getenv("GOOGLE_API_KEY", "").strip()

        headers = dict(HTTP_HEADERS)
        params: Dict[str, Any] = {
            "q": f"'{self.folder_id}' in parents and trashed = false",
            "fields": "files(id,name,mimeType,modifiedTime,createdTime,webViewLink,webContentLink,size,description)",
            "orderBy": "modifiedTime desc",
            "pageSize": 100,
            "supportsAllDrives": "true",
            "includeItemsFromAllDrives": "true",
        }

        token: Optional[str] = None
        if sa:
            token = self._get_service_account_token(sa)
            if token:
                headers["Authorization"] = f"Bearer {token}"
        elif api_key:
            params["key"] = api_key
        else:
            return "unconfigured", [], None

        try:
            resp = requests.get(
                "https://www.googleapis.com/drive/v3/files",
                headers=headers,
                params=params,
                timeout=15,
            )
            if resp.status_code in (401, 403):
                return "auth_required", [], f"Google Drive API returned HTTP {resp.status_code}"
            resp.raise_for_status()
            files = resp.json().get("files", [])
            return "ok", files, token
        except Exception as exc:
            return "error", [], str(exc)

    def _fetch_via_public_folder(self) -> Tuple[str, List[Dict[str, Any]], Optional[str]]:
        embed_url = f"https://drive.google.com/embeddedfolderview?id={self.folder_id}#list"
        try:
            resp = requests.get(embed_url, headers=HTTP_HEADERS, timeout=15)
            if resp.status_code in (401, 403) or "ServiceLogin" in resp.url:
                return (
                    "auth_required",
                    [],
                    "Drive folder requires public 'Anyone with the link' sharing or API credentials.",
                )
            if not resp.ok:
                return "error", [], f"Google Drive returned HTTP {resp.status_code}"

            soup = BeautifulSoup(resp.text, "html.parser")
            files: List[Dict[str, Any]] = []
            seen_ids = set()

            for entry in soup.select(".flip-entry"):
                raw_id = entry.get("id", "")
                file_id = raw_id.replace("entry-", "").strip()
                if not file_id or file_id in seen_ids:
                    continue
                seen_ids.add(file_id)

                title_el = entry.select_one(".flip-entry-title")
                title = title_el.get_text(strip=True) if title_el else file_id
                link_el = entry.select_one("a")
                href = link_el.get("href", "") if link_el else ""
                modified_el = entry.select_one(".flip-entry-last-modified")
                modified = modified_el.get_text(strip=True) if modified_el else ""

                mime = self._infer_mime_from_url_and_name(href, title)
                files.append(
                    {
                        "id": file_id,
                        "name": title,
                        "mimeType": mime,
                        "modifiedTime": modified,
                        "webViewLink": href or f"https://drive.google.com/file/d/{file_id}/view",
                    }
                )

            if not files:
                for a in soup.find_all("a", href=True):
                    href = a["href"]
                    m = re.search(
                        r"/(?:file|document|spreadsheets|presentation)/d/([A-Za-z0-9_-]{15,})",
                        href,
                    )
                    if m:
                        fid = m.group(1)
                        if fid in seen_ids or fid == self.folder_id:
                            continue
                        seen_ids.add(fid)
                        title = a.get_text(strip=True) or fid
                        files.append(
                            {
                                "id": fid,
                                "name": title,
                                "mimeType": self._infer_mime_from_url_and_name(href, title),
                                "modifiedTime": "",
                                "webViewLink": href,
                            }
                        )

            return "ok", files, None
        except Exception as exc:
            return "error", [], str(exc)

    @staticmethod
    def _infer_mime_from_url_and_name(url: str, name: str) -> str:
        low_url = (url or "").lower()
        low_name = (name or "").lower()
        if "spreadsheets" in low_url or low_name.endswith((".xlsx", ".xls")):
            return "application/vnd.google-apps.spreadsheet"
        if low_name.endswith(".csv"):
            return "text/csv"
        if "document" in low_url:
            return "application/vnd.google-apps.document"
        if "presentation" in low_url:
            return "application/vnd.google-apps.presentation"
        if low_name.endswith(".pdf"):
            return "application/pdf"
        if low_name.endswith(".md"):
            return "text/markdown"
        if low_name.endswith(".txt"):
            return "text/plain"
        if low_name.endswith((".html", ".htm")):
            return "text/html"
        if low_name.endswith(".docx"):
            return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        if low_name.endswith((".jpg", ".jpeg")):
            return "image/jpeg"
        if low_name.endswith(".png"):
            return "image/png"
        if low_name.endswith(".webp"):
            return "image/webp"
        if low_name.endswith(".gif"):
            return "image/gif"
        guessed, _ = mimetypes.guess_type(name)
        return guessed or "application/octet-stream"

    def download_drive_bytes(
        self,
        file_id: str,
        mime_type: str = "",
        token: Optional[str] = None,
        export_mime: Optional[str] = None,
    ) -> Optional[bytes]:
        headers = dict(HTTP_HEADERS)
        api_key = os.getenv("GOOGLE_API_KEY", "").strip()
        active_token = token or self.get_active_token()

        if active_token or api_key:
            if active_token:
                headers["Authorization"] = f"Bearer {active_token}"
            if export_mime:
                url = f"https://www.googleapis.com/drive/v3/files/{file_id}/export"
                params: Dict[str, Any] = {"mimeType": export_mime}
            else:
                url = f"https://www.googleapis.com/drive/v3/files/{file_id}"
                params = {"alt": "media"}
            if not active_token and api_key:
                params["key"] = api_key
            try:
                r = requests.get(url, headers=headers, params=params, timeout=30)
                if r.ok and r.content:
                    return r.content
            except Exception:
                pass

        # Public unauthenticated download/export endpoints
        candidate_urls: List[str] = []
        if mime_type == "application/vnd.google-apps.document":
            fmt_map = {
                "application/pdf": "pdf",
                "text/markdown": "md",
                "text/html": "html",
                "text/plain": "txt",
            }
            fmt = fmt_map.get(export_mime or "", "md")
            candidate_urls.append(f"https://docs.google.com/document/d/{file_id}/export?format={fmt}")
            if fmt == "md":
                candidate_urls.append(f"https://docs.google.com/document/d/{file_id}/export?format=txt")
        elif mime_type == "application/vnd.google-apps.spreadsheet":
            fmt = "csv" if export_mime == "text/csv" else "xlsx"
            candidate_urls.append(
                f"https://docs.google.com/spreadsheets/d/{file_id}/export?format={fmt}"
            )
        elif mime_type == "application/vnd.google-apps.presentation":
            candidate_urls.append(
                f"https://docs.google.com/presentation/d/{file_id}/export?format=pdf"
            )
        elif mime_type.startswith("image/"):
            candidate_urls.extend(
                [
                    f"https://lh3.googleusercontent.com/d/{file_id}=w1800",
                    f"https://drive.google.com/thumbnail?id={file_id}&sz=w1800",
                    f"https://drive.usercontent.google.com/download?id={file_id}&export=download&confirm=t",
                    f"https://drive.google.com/uc?export=download&id={file_id}",
                ]
            )
        else:
            candidate_urls.extend(
                [
                    f"https://drive.usercontent.google.com/download?id={file_id}&export=download&confirm=t",
                    f"https://drive.google.com/uc?export=download&confirm=t&id={file_id}",
                    f"https://drive.google.com/uc?export=download&id={file_id}",
                ]
            )

        for url in candidate_urls:
            try:
                r = requests.get(url, headers=HTTP_HEADERS, timeout=30, allow_redirects=True)
                if not r.ok or "accounts.google.com" in r.url:
                    continue
                ctype = (r.headers.get("Content-Type") or "").lower()
                # Skip Google HTML virus-scan warning pages when expecting binary/PDF/image
                if (
                    "text/html" in ctype
                    and not mime_type.startswith("text/")
                    and export_mime not in ("text/html", "text/plain", "text/markdown")
                    and b"<!DOCTYPE html" in r.content[:200]
                ):
                    continue
                if r.content:
                    return r.content
            except Exception:
                continue
        return None

    @staticmethod
    def split_local_drive_filename(filename: str) -> Tuple[Optional[str], str]:
        """
        Supports local mirrored filenames formatted as `{drive_file_id}__{original_name}`.
        Returns (drive_id_or_None, display_name).
        """
        m = re.match(r"^([A-Za-z0-9_-]{18,})__(.+)$", filename)
        if m:
            return m.group(1), m.group(2)
        return None, filename

    @staticmethod
    def format_date(raw: str) -> str:
        if not raw:
            return ""
        try:
            dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
            return dt.strftime("%B %d, %Y")
        except Exception:
            return raw


# ==============================================================================
# 1. WORK PHOTOS SYNC SERVICE (Live Google Drive Folder -> Our Work Gallery)
# ==============================================================================
class WorkPhotosSyncService(DriveBaseClient):
    """Syncs field photographs from Google Drive folder `WORK_PHOTOS_FOLDER_ID` and `work_photos/`."""

    def __init__(self, folder_id: str = WORK_PHOTOS_FOLDER_ID) -> None:
        super().__init__(folder_id=folder_id)
        self._bytes_cache: Dict[str, Tuple[bytes, str]] = {}
        self._photo_index: Dict[str, Dict[str, Any]] = {}

    @staticmethod
    def _parse_photo_metadata(display_name: str, index_num: int, fallback_date: str) -> Tuple[str, str, str]:
        stem = re.sub(r"\.(jpe?g|png|webp|gif|bmp)$", "", display_name, flags=re.IGNORECASE).strip()

        # WhatsApp / camera style: PHOTO-2024-12-07-14-40-43
        m = re.match(r"^(?:PHOTO|IMG|DSC|WA|PXL)[-_]?(\d{4})[-_](\d{2})[-_](\d{2})", stem, re.IGNORECASE)
        if m:
            y, mo, d = m.groups()
            try:
                dt = datetime(int(y), int(mo), int(d))
                date_str = dt.strftime("%B %d, %Y")
            except Exception:
                date_str = f"{y}-{mo}-{d}"
            title = f"Field Documentation #{index_num:02d}"
            caption = f"On-ground environmental field documentation captured on {date_str}."
            return title, caption, date_str

        # Generic YYYY-MM-DD prefix
        m2 = re.match(r"^(\d{4})-(\d{2})-(\d{2})[_\-\s]+(.+)$", stem)
        if m2:
            y, mo, d, rest = m2.groups()
            try:
                date_str = datetime(int(y), int(mo), int(d)).strftime("%B %d, %Y")
            except Exception:
                date_str = f"{y}-{mo}-{d}"
            clean = re.sub(r"[_-]+", " ", rest).strip().title()
            return clean, f"Field photograph — {clean} ({date_str}).", date_str

        clean = re.sub(r"[_-]+", " ", stem).strip()
        title = clean.title() if clean else f"Field Photograph #{index_num:02d}"
        caption = f"On-ground work documentation by Emerald Green Environment Trust."
        return title, caption, fallback_date or "Field Archive"

    def _scan_local_photos(self) -> List[Dict[str, Any]]:
        items: List[Dict[str, Any]] = []
        if not LOCAL_WORK_PHOTOS_DIR.exists():
            return items
        for path in sorted(LOCAL_WORK_PHOTOS_DIR.iterdir(), key=lambda p: p.name):
            if not path.is_file() or path.suffix.lower() not in IMAGE_EXTENSIONS:
                continue
            drive_id, display_name = self.split_local_drive_filename(path.name)
            fid = drive_id or ("local-photo-" + hashlib.sha1(path.name.encode("utf-8")).hexdigest()[:12])
            mime, _ = mimetypes.guess_type(path.name)
            mtime = datetime.fromtimestamp(path.stat().st_mtime, tz=timezone.utc).isoformat()
            items.append(
                {
                    "id": fid,
                    "name": display_name,
                    "mimeType": mime or "image/jpeg",
                    "modifiedTime": mtime,
                    "size": path.stat().st_size,
                    "origin": "local",
                    "local_path": path,
                    "drive_url": f"https://drive.google.com/file/d/{drive_id}/view" if drive_id else None,
                }
            )
        return items

    def sync(self) -> Dict[str, Any]:
        status, drive_files, err_or_token = self._fetch_via_drive_api()
        if status == "unconfigured":
            status, drive_files, err_or_token = self._fetch_via_public_folder()

        combined: List[Dict[str, Any]] = []
        seen_ids: set[str] = set()

        for f in drive_files:
            fid = f["id"]
            name = f.get("name", "Field Photo")
            mime = f.get("mimeType", "")
            ext = Path(name).suffix.lower()
            if not (mime.startswith("image/") or ext in IMAGE_EXTENSIONS):
                continue
            if fid in seen_ids:
                continue
            seen_ids.add(fid)
            combined.append(
                {
                    "id": fid,
                    "name": name,
                    "mimeType": mime if mime.startswith("image/") else (mimetypes.guess_type(name)[0] or "image/jpeg"),
                    "modifiedTime": f.get("modifiedTime", ""),
                    "size": int(f["size"]) if str(f.get("size", "")).isdigit() else None,
                    "origin": "drive",
                    "local_path": None,
                    "drive_url": f.get("webViewLink") or f"https://drive.google.com/file/d/{fid}/view",
                }
            )

        for lf in self._scan_local_photos():
            if lf["id"] not in seen_ids:
                seen_ids.add(lf["id"])
                combined.append(lf)

        photos: List[WorkPhotoItem] = []
        new_index: Dict[str, Dict[str, Any]] = {}
        for idx, item in enumerate(combined, start=1):
            fid = item["id"]
            fmt_mtime = self.format_date(item["modifiedTime"])
            title, caption, date_str = self._parse_photo_metadata(item["name"], idx, fmt_mtime)
            new_index[fid] = item
            photos.append(
                WorkPhotoItem(
                    id=fid,
                    name=item["name"],
                    title=title,
                    caption=caption,
                    date=date_str,
                    modified_time=fmt_mtime,
                    mime_type=item["mimeType"],
                    url=f"/api/media/{fid}",
                    thumbnail_url=f"/api/media/{fid}",
                    origin=item["origin"],
                    drive_url=item.get("drive_url"),
                    size=item.get("size"),
                )
            )

        self._photo_index = new_index

        fingerprint = hashlib.sha256(
            json.dumps(
                {
                    "status": status,
                    "photos": [(p.id, p.name, p.modified_time) for p in photos],
                },
                sort_keys=True,
            ).encode("utf-8")
        ).hexdigest()

        return {
            "folder_id": self.folder_id,
            "folder_url": WORK_PHOTOS_FOLDER_URL,
            "drive_status": status,
            "using_local_mirror": status != "ok" and len(photos) > 0,
            "error_detail": err_or_token if status != "ok" else None,
            "synced_at": datetime.now(timezone.utc).isoformat(),
            "fingerprint": fingerprint,
            "count": len(photos),
            "photos": [asdict(p) for p in photos],
        }

    def get_media_bytes(self, file_id: str) -> Optional[Tuple[bytes, str, str]]:
        """Returns (bytes, mime_type, filename) for a work photo without redirecting."""
        if file_id in self._bytes_cache:
            raw, mime = self._bytes_cache[file_id]
            name = self._photo_index.get(file_id, {}).get("name", f"{file_id}.jpg")
            return raw, mime, name

        meta = self._photo_index.get(file_id)
        if meta and meta.get("local_path"):
            path: Path = meta["local_path"]
            if path.is_file():
                raw = path.read_bytes()
                mime = meta.get("mimeType") or "image/jpeg"
                return raw, mime, meta["name"]

        # Check local folder directly in case sync hasn't indexed yet
        if LOCAL_WORK_PHOTOS_DIR.exists():
            for path in LOCAL_WORK_PHOTOS_DIR.iterdir():
                if not path.is_file():
                    continue
                drive_id, display_name = self.split_local_drive_filename(path.name)
                local_fid = drive_id or ("local-photo-" + hashlib.sha1(path.name.encode("utf-8")).hexdigest()[:12])
                if local_fid == file_id:
                    mime, _ = mimetypes.guess_type(path.name)
                    return path.read_bytes(), mime or "image/jpeg", display_name

        # Live fetch from Google Drive
        mime = (meta or {}).get("mimeType") or "image/jpeg"
        name = (meta or {}).get("name") or f"{file_id}.jpg"
        raw = self.download_drive_bytes(file_id, mime_type=mime)
        if raw:
            if len(self._bytes_cache) > 64:
                self._bytes_cache.clear()
            self._bytes_cache[file_id] = (raw, mime)
            return raw, mime, name
        return None


# ==============================================================================
# 2. UNIVERSAL DRIVE-TO-BLOG ARTICLE & SOURCE SYNC SERVICE
# ==============================================================================
class DriveSyncService(DriveBaseClient):
    """
    Fetches ANY file pushed to Google Drive (Docs, PDFs, DOCX, MD, TXT, Slides, Sheets, Images)
    and transforms it into rich structured blog articles + zero-redirect in-UI sources.
    """

    def __init__(self, folder_id: str = DEFAULT_FOLDER_ID) -> None:
        super().__init__(folder_id=folder_id)
        self._file_content_cache: Dict[str, Tuple[str, Dict[str, Any]]] = {}
        self._raw_bytes_cache: Dict[str, Tuple[bytes, str, str]] = {}
        self._sheet_data_cache: Dict[str, Dict[str, Any]] = {}
        self._file_registry: Dict[str, Dict[str, Any]] = {}

    # ------------------------------------------------------------------
    # Rich Content Parsing Helpers
    # ------------------------------------------------------------------
    @staticmethod
    def _extract_sort_timestamp(name: str, mtime_raw: str) -> str:
        """
        Return a sortable ISO-8601 timestamp string (YYYY-MM-DDTHH:MM:SSZ)
        prioritizing explicit YYYY-MM-DD dates in the filename, then ISO modifiedTime.
        """
        m = re.match(r"^(\d{4})[-_](\d{2})[-_](\d{2})", name.strip())
        if m:
            y, mo, d = m.groups()
            return f"{y}-{mo}-{d}T12:00:00Z"

        raw = (mtime_raw or "").strip()
        if raw:
            try:
                dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
                return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
            except Exception:
                pass
            # Handle Drive embeddedfolderview dates like "Nov 21" or "Feb 20" or "5:12 am"
            now_year = datetime.now(timezone.utc).year
            for fmt in ("%b %d, %Y", "%B %d, %Y", "%b %d"):
                try:
                    dt = datetime.strptime(raw, fmt)
                    if fmt == "%b %d":
                        dt = dt.replace(year=now_year)
                    return dt.strftime("%Y-%m-%dT00:00:00Z")
                except Exception:
                    continue
            if re.search(r"\d{1,2}:\d{2}\s*(?:am|pm)", raw, re.IGNORECASE):
                return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        return "1970-01-01T00:00:00Z"

    @staticmethod
    def _choose_supporting_image(title: str, category: str, index_hint: int = 0) -> str:
        """Select a contextually matched supporting editorial image so every article has a visual."""
        text = f"{title} {category}".lower()
        if re.search(r"\b(?:flood|floodplain|rainfall|drainage|catchment|monsoon|wetland)\b", text):
            return "/images/editorial-floodplain.jpg"
        if re.search(r"\b(?:water|stream|river|mithi|watershed)\b", text):
            return "/images/editorial-watershed.jpg"
        if re.search(r"\b(?:aarey|forest|biodiversity|wildlife|canopy|trees?)\b", text):
            return "/images/editorial-biodiversity.jpg"
        if re.search(r"\b(?:heat|shade|temperature|corridor|transit)\b", text):
            return "/images/editorial-shade-corridor.jpg"
        if re.search(r"\b(?:population|density|overcrowding|urban|concrete|fsi|vertical)\b", text):
            return "/images/editorial-urban-ecology.jpg"
        pool = [
            "/images/editorial-urban-ecology.jpg",
            "/images/editorial-shade-corridor.jpg",
            "/images/editorial-watershed.jpg",
            "/images/editorial-biodiversity.jpg",
            "/images/editorial-floodplain.jpg",
        ]
        return pool[index_hint % len(pool)]

    @staticmethod
    def _extract_date_from_name(name: str) -> Tuple[str, str]:
        """Extracts leading YYYY-MM-DD from filename, returning (formatted_date, remainder)."""
        stem = re.sub(r"\.(pdf|docx?|txt|md|xlsx?|csv|html?|jpe?g|png|webp|pptx?)$", "", name, flags=re.IGNORECASE)
        m = re.match(r"^(\d{4})[-_](\d{2})[-_](\d{2})[_\-\s]*(.*)$", stem)
        if m:
            y, mo, d, rest = m.groups()
            try:
                fmt = datetime(int(y), int(mo), int(d)).strftime("%B %d, %Y")
            except Exception:
                fmt = f"{y}-{mo}-{d}"
            return fmt, rest.strip() or stem
        return "", stem

    @staticmethod
    def _detect_publication_name(name: str, sample_text: str = "") -> str:
        combined = f"{name} {sample_text[:800]}".lower()
        if "mumbaimirror" in combined or "mumbai mirror" in combined or "_mirror_" in combined or "mirror_" in combined:
            return "Sunday Mumbai Mirror"
        if "times of india" in combined or "timesofindia" in combined:
            return "The Times of India"
        if "indian express" in combined:
            return "The Indian Express"
        if "hindustan times" in combined:
            return "Hindustan Times"
        if "mid-day" in combined or "midday" in combined:
            return "Mid-Day"
        if "police" in combined and "bmc" in combined:
            return "Mumbai Police & BMC Official Records"
        return "Emerald Green Environment Trust"

    @staticmethod
    def _clean_title(name: str) -> str:
        _, remainder = DriveSyncService._extract_date_from_name(name)
        stem = remainder.replace("_", " ").replace("-", " ").strip()
        stem = re.sub(r"\s+", " ", stem)
        if stem and stem == stem.lower():
            stem = stem.title()
        return stem or name

    @staticmethod
    def _estimate_read_time(paragraphs: List[str]) -> str:
        words = sum(len(p.split()) for p in paragraphs)
        mins = max(1, round(words / 180))
        return f"{mins} min read"

    @staticmethod
    def _extract_markdown_links(text: str) -> List[Dict[str, str]]:
        citations: List[Dict[str, str]] = []
        seen_urls = set()
        for m in re.finditer(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", text):
            label = m.group(1).strip()
            url = m.group(2).strip()
            if url not in seen_urls:
                seen_urls.add(url)
                host = urlparse(url).netloc.replace("www.", "")
                citations.append({"label": label, "url": url, "host": host})
        return citations

    @staticmethod
    def _strip_markdown_inline(text: str) -> str:
        s = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r"\1", text)
        s = re.sub(r"\*\*([^*]+)\*\*", r"\1", s)
        s = re.sub(r"\*([^*]+)\*", r"\1", s)
        s = re.sub(r"`([^`]+)`", r"\1", s)
        return s.strip()

    @staticmethod
    def _slugify(text: str, idx: int) -> str:
        base = re.sub(r"[^a-z0-9\s-]", "", text.lower()).strip()
        base = re.sub(r"\s+", "-", base)[:48]
        return f"section-{base}" if base else f"section-{idx}"

    @classmethod
    def _parse_rich_document(cls, raw_text: str, fallback_title: str) -> Dict[str, Any]:
        """
        Transforms Markdown / Google Doc export / plain text into structured blog blocks,
        extracting frontmatter, title, headings, bullet/numbered lists, quotes, tables,
        paragraphs (preserving inline bold/italic/links), and official citations.
        """
        text = raw_text.replace("\r\n", "\n").replace("\r", "\n").strip()
        meta: Dict[str, str] = {}

        # Optional YAML frontmatter
        if text.startswith("---\n"):
            end_idx = text.find("\n---", 4)
            if end_idx != -1:
                fm = text[4:end_idx]
                for line in fm.splitlines():
                    if ":" in line:
                        k, v = line.split(":", 1)
                        meta[k.strip().lower()] = v.strip().strip('"').strip("'")
                text = text[end_idx + 4 :].strip()

        citations = cls._extract_markdown_links(text)
        raw_blocks = [b.strip() for b in re.split(r"\n\s*\n+", text) if b.strip()]

        title = meta.get("title", "")
        blocks: List[Dict[str, Any]] = []
        plain_paragraphs: List[str] = []
        heading_count = 0

        for idx, raw_block in enumerate(raw_blocks):
            lines = [ln.strip() for ln in raw_block.split("\n") if ln.strip()]
            if not lines:
                continue

            # Explicit Markdown Heading (#, ##, ###)
            if len(lines) == 1 and re.match(r"^#{1,4}\s+", lines[0]):
                m = re.match(r"^(#{1,4})\s+(.+)$", lines[0])
                assert m
                level = len(m.group(1))
                htext = cls._strip_markdown_inline(m.group(2))
                if level == 1 and not title and idx <= 1:
                    title = htext
                    continue
                heading_count += 1
                blocks.append(
                    {
                        "type": "heading",
                        "level": 3 if level >= 3 else 2,
                        "text": htext,
                        "id": cls._slugify(htext, heading_count),
                    }
                )
                plain_paragraphs.append(f"{'###' if level >= 3 else '##'} {htext}")
                continue

            # Unordered bullet list
            if all(re.match(r"^[-*•]\s+", ln) for ln in lines):
                items = [re.sub(r"^[-*•]\s+", "", ln).strip() for ln in lines]
                blocks.append({"type": "ul", "items": items})
                plain_paragraphs.append("\n".join(f"- {cls._strip_markdown_inline(it)}" for it in items))
                continue

            # Ordered numbered list
            if all(re.match(r"^\d+[.)]\s+", ln) for ln in lines):
                items = [re.sub(r"^\d+[.)]\s+", "", ln).strip() for ln in lines]
                blocks.append({"type": "ol", "items": items})
                plain_paragraphs.append(
                    "\n".join(f"{i + 1}. {cls._strip_markdown_inline(it)}" for i, it in enumerate(items))
                )
                continue

            # Markdown table
            if len(lines) >= 2 and "|" in lines[0] and re.match(r"^\|?[\s:\-|]+\|?$", lines[1]):
                headers = [c.strip() for c in lines[0].strip("|").split("|")]
                rows = [
                    [c.strip() for c in row_line.strip("|").split("|")]
                    for row_line in lines[2:]
                    if "|" in row_line
                ]
                blocks.append({"type": "table", "headers": headers, "rows": rows})
                continue

            # Blockquote
            if all(ln.startswith(">") for ln in lines):
                qtext = " ".join(ln.lstrip(">").strip() for ln in lines)
                blocks.append({"type": "quote", "text": qtext})
                plain_paragraphs.append(f"> {cls._strip_markdown_inline(qtext)}")
                continue

            joined = re.sub(r"\s+", " ", " ".join(lines)).strip()
            plain_joined = cls._strip_markdown_inline(joined)

            # First standalone title line in Google Docs export (e.g. "The Silent Cost of Overcrowding: ...")
            if (
                idx == 0
                and not title
                and len(plain_joined) <= 160
                and not plain_joined.endswith((".", "!", "?"))
                and len(raw_blocks) > 1
            ):
                title = plain_joined
                continue

            # Heuristic subheading from Google Docs (short standalone line without terminal sentence punctuation)
            if (
                len(lines) == 1
                and 8 <= len(plain_joined) <= 105
                and not plain_joined.endswith((".", "!", "?", ";", ","))
                and idx < len(raw_blocks) - 1
            ):
                heading_count += 1
                blocks.append(
                    {
                        "type": "heading",
                        "level": 2,
                        "text": plain_joined,
                        "id": cls._slugify(plain_joined, heading_count),
                    }
                )
                plain_paragraphs.append(f"## {plain_joined}")
                continue

            blocks.append({"type": "paragraph", "text": joined})
            plain_paragraphs.append(plain_joined)

        if not title:
            title = fallback_title

        # Summary = first real body paragraph
        first_body = next(
            (cls._strip_markdown_inline(b["text"]) for b in blocks if b["type"] == "paragraph"),
            "",
        )
        summary = first_body[:300] + ("..." if len(first_body) > 300 else "") if first_body else ""

        return {
            "title": title,
            "meta": meta,
            "blocks": blocks,
            "paragraphs": plain_paragraphs,
            "summary": summary,
            "citations": citations,
        }

    @classmethod
    def _parse_docx_bytes(cls, raw_bytes: bytes, fallback_title: str) -> Dict[str, Any]:
        """Parse DOCX paragraphs, headings, and lists using stdlib zipfile + XML."""
        lines: List[str] = []
        try:
            with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
                xml_data = zf.read("word/document.xml")
            root = ET.fromstring(xml_data)
            ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
            for p in root.findall(".//w:body/w:p", ns):
                texts = [t.text for t in p.findall(".//w:t", ns) if t.text]
                line = "".join(texts).strip()
                if not line:
                    continue
                pstyle = p.find("./w:pPr/w:pStyle", ns)
                style_val = pstyle.attrib.get(f"{{{ns['w']}}}val", "") if pstyle is not None else ""
                num_pr = p.find("./w:pPr/w:numPr", ns)
                if style_val.lower().startswith("heading1") or style_val.lower() == "title":
                    lines.append(f"# {line}")
                elif style_val.lower().startswith("heading2"):
                    lines.append(f"## {line}")
                elif style_val.lower().startswith("heading3"):
                    lines.append(f"### {line}")
                elif num_pr is not None:
                    lines.append(f"- {line}")
                else:
                    lines.append(line)
        except Exception:
            pass
        return cls._parse_rich_document("\n\n".join(lines), fallback_title)

    @classmethod
    def _parse_html_bytes(cls, raw_bytes: bytes, fallback_title: str) -> Dict[str, Any]:
        soup = BeautifulSoup(raw_bytes.decode("utf-8", errors="replace"), "html.parser")
        for tag in soup(["script", "style", "head"]):
            tag.decompose()
        md_parts: List[str] = []
        body = soup.body or soup
        for el in body.find_all(["h1", "h2", "h3", "p", "ul", "ol", "blockquote"], recursive=True):
            if el.name == "h1":
                md_parts.append(f"# {el.get_text(' ', strip=True)}")
            elif el.name == "h2":
                md_parts.append(f"## {el.get_text(' ', strip=True)}")
            elif el.name == "h3":
                md_parts.append(f"### {el.get_text(' ', strip=True)}")
            elif el.name == "blockquote":
                md_parts.append(f"> {el.get_text(' ', strip=True)}")
            elif el.name in ("ul", "ol"):
                items = []
                for i, li in enumerate(el.find_all("li", recursive=False), start=1):
                    txt = li.get_text(" ", strip=True)
                    if txt:
                        items.append(f"{i}. {txt}" if el.name == "ol" else f"- {txt}")
                if items:
                    md_parts.append("\n".join(items))
            elif el.name == "p" and not el.find_parent(["li", "blockquote"]):
                # Preserve anchor tags as markdown links
                parts = []
                for child in el.children:
                    if getattr(child, "name", None) == "a" and child.get("href"):
                        href = child.get("href")
                        label = child.get_text(" ", strip=True)
                        if href.startswith("http"):
                            parts.append(f"[{label}]({href})")
                        else:
                            parts.append(label)
                    else:
                        parts.append(
                            child.get_text(" ", strip=True)
                            if hasattr(child, "get_text")
                            else str(child)
                        )
                p_txt = re.sub(r"\s+", " ", "".join(parts)).strip()
                if p_txt:
                    md_parts.append(p_txt)
        return cls._parse_rich_document("\n\n".join(md_parts), fallback_title)

    @classmethod
    def _analyze_pdf(cls, raw_bytes: bytes, file_id: str, file_name: str) -> Dict[str, Any]:
        doc = fitz.open(stream=raw_bytes, filetype="pdf")
        page_count = len(doc)
        meta = doc.metadata or {}
        creator = f"{meta.get('creator', '')} {meta.get('producer', '')}".lower()
        is_scanner = any(
            k in creator for k in ("scan", "adobe scan", "camscanner", "ocr", "paperstream")
        )

        page_texts: List[str] = []
        image_heavy_pages = 0
        for page in doc:
            txt = page.get_text("text").strip()
            page_texts.append(txt)
            if len(page.get_images()) > 0 and len(txt) < 1200:
                image_heavy_pages += 1
        doc.close()

        joined_text = "\n\n".join(t for t in page_texts if t)
        publisher = cls._detect_publication_name(file_name, joined_text)
        date_from_name, remainder = cls._extract_date_from_name(file_name)

        # Clean title
        pdf_meta_title = (meta.get("title") or "").strip()
        if pdf_meta_title and len(pdf_meta_title) > 4 and not pdf_meta_title.lower().endswith(".pdf"):
            clean_title = pdf_meta_title
        else:
            # Make human-friendly title from filename (e.g. "mirror_vertical_density" -> "Mumbai Mirror: Vertical Density & Concrete Surge")
            cleaned_stem = re.sub(r"[_-]+", " ", remainder).strip()
            if publisher == "Sunday Mumbai Mirror" and "mirror" in cleaned_stem.lower():
                topic = re.sub(r"\bmirror\b", "", cleaned_stem, flags=re.IGNORECASE).strip()
                topic = re.sub(r"\s+", " ", topic).title()
                clean_title = f"Mumbai Mirror Report: {topic}" if topic else "Sunday Mumbai Mirror Feature"
            else:
                clean_title = cleaned_stem.title() if cleaned_stem == cleaned_stem.lower() else cleaned_stem

        # Check if scanned press clipping / image-heavy PDF
        is_visual_scan = is_scanner or (page_count > 0 and image_heavy_pages >= max(1, page_count // 2))

        if is_visual_scan:
            # Extract cleaner readable excerpts per page (filtering short noisy OCR fragments)
            cleaned_excerpts: List[str] = []
            for p_idx, ptxt in enumerate(page_texts, start=1):
                lines = [re.sub(r"\s+", " ", ln).strip() for ln in ptxt.splitlines()]
                good_lines = [ln for ln in lines if len(ln) >= 25]
                if good_lines:
                    excerpt = " ".join(good_lines[:10])
                    if len(excerpt) > 420:
                        excerpt = excerpt[:420].rsplit(" ", 1)[0] + "..."
                    cleaned_excerpts.append(f"Page {p_idx}: {excerpt}")

            intro = (
                f"Archived {page_count}-page print publication from {publisher}"
                + (f" ({date_from_name})" if date_from_name else "")
                + ". Read every page directly below on this page with zoom and page navigation — no external redirects."
            )
            blocks: List[Dict[str, Any]] = [
                {"type": "paragraph", "text": intro},
                {
                    "type": "pdf_viewer",
                    "file_id": file_id,
                    "name": clean_title,
                    "file_name": file_name,
                    "publisher": publisher,
                    "page_count": page_count,
                    "published_date": date_from_name,
                },
            ]
            if cleaned_excerpts:
                blocks.append(
                    {
                        "type": "heading",
                        "level": 2,
                        "text": "Extracted Publication Highlights (OCR Index)",
                        "id": "section-ocr-highlights",
                    }
                )
                for ex in cleaned_excerpts:
                    blocks.append({"type": "paragraph", "text": ex})

            paragraphs = [intro] + cleaned_excerpts
            return {
                "title": clean_title,
                "subtitle": f"{page_count}-Page Print Publication Archive • {publisher}",
                "publisher": publisher,
                "date_from_name": date_from_name,
                "page_count": page_count,
                "content_kind": "pdf_scan",
                "blocks": blocks,
                "paragraphs": paragraphs,
                "summary": intro,
                "citations": [],
            }

        # Standard text-rich PDF report -> parse into full structured blog blocks + attach inline PDF viewer
        parsed = cls._parse_rich_document(joined_text, clean_title)
        blocks = list(parsed["blocks"])
        blocks.append(
            {
                "type": "heading",
                "level": 2,
                "text": "Original PDF Document",
                "id": "section-original-pdf",
            }
        )
        blocks.append(
            {
                "type": "pdf_viewer",
                "file_id": file_id,
                "name": parsed["title"],
                "file_name": file_name,
                "publisher": publisher,
                "page_count": page_count,
                "published_date": date_from_name,
            }
        )
        return {
            "title": parsed["title"],
            "subtitle": f"{page_count}-Page Research PDF • {publisher}",
            "publisher": publisher,
            "date_from_name": date_from_name,
            "page_count": page_count,
            "content_kind": "pdf_article",
            "blocks": blocks,
            "paragraphs": parsed["paragraphs"],
            "summary": parsed["summary"]
            or f"Full {page_count}-page PDF publication available inline below.",
            "citations": parsed["citations"],
        }

    @staticmethod
    def _extract_sheet_all_rows(raw_bytes: bytes, is_csv: bool = False, max_rows: int = 500) -> List[List[str]]:
        rows: List[List[str]] = []
        try:
            if is_csv:
                text = raw_bytes.decode("utf-8", errors="replace")
                reader = csv.reader(io.StringIO(text))
                for idx, row in enumerate(reader):
                    if idx >= max_rows:
                        break
                    cleaned = [re.sub(r"\s+", " ", str(c)).strip() for c in row]
                    if any(cleaned):
                        rows.append(cleaned)
            else:
                wb = openpyxl.load_workbook(io.BytesIO(raw_bytes), read_only=True, data_only=True)
                ws = wb.active
                for idx, row in enumerate(ws.iter_rows(values_only=True)):
                    if idx >= max_rows:
                        break
                    cleaned = [
                        "" if c is None else re.sub(r"\s+", " ", str(c)).strip() for c in row
                    ]
                    if any(cleaned):
                        rows.append(cleaned)
                wb.close()
        except Exception:
            return []
        return rows

    # ------------------------------------------------------------------
    # Binary Retrieval & PDF Page Rendering for In-UI Viewers
    # ------------------------------------------------------------------
    def resolve_local_file(self, file_id: str) -> Optional[Path]:
        if not LOCAL_ARTICLES_DIR.exists():
            return None
        for path in LOCAL_ARTICLES_DIR.iterdir():
            if not path.is_file():
                continue
            drive_id, _ = self.split_local_drive_filename(path.name)
            fid = drive_id or ("local-" + hashlib.sha1(path.name.encode("utf-8")).hexdigest()[:12])
            if fid == file_id:
                return path
        return None

    def get_source_bytes(self, file_id: str, as_pdf: bool = False) -> Optional[Tuple[bytes, str, str]]:
        """
        Retrieve raw bytes (or PDF export for Google Docs/Slides) for zero-redirect in-UI display.
        Returns (bytes, mime_type, filename).
        """
        cache_key = f"{file_id}:{'pdf' if as_pdf else 'raw'}"
        if cache_key in self._raw_bytes_cache:
            return self._raw_bytes_cache[cache_key]

        meta = self._file_registry.get(file_id, {})
        mime = meta.get("mimeType", "")
        name = meta.get("name", file_id)

        # 1. Check local file first if present
        local_path = self.resolve_local_file(file_id)
        if local_path and local_path.is_file():
            raw = local_path.read_bytes()
            lmime, _ = mimetypes.guess_type(local_path.name)
            _, disp_name = self.split_local_drive_filename(local_path.name)
            final_mime = lmime or "application/octet-stream"
            if not as_pdf or final_mime == "application/pdf":
                return raw, final_mime, disp_name

        # 2. Fetch live from Google Drive
        export_mime = None
        if as_pdf and mime in (
            "application/vnd.google-apps.document",
            "application/vnd.google-apps.presentation",
            "application/vnd.google-apps.spreadsheet",
        ):
            export_mime = "application/pdf"
        elif mime == "application/vnd.google-apps.document":
            export_mime = "application/pdf" if as_pdf else "text/markdown"
        elif mime == "application/vnd.google-apps.spreadsheet":
            export_mime = "text/csv"
        elif mime == "application/vnd.google-apps.presentation":
            export_mime = "application/pdf"

        raw = self.download_drive_bytes(file_id, mime_type=mime, export_mime=export_mime)
        if raw:
            out_mime = export_mime or mime or "application/pdf"
            out_name = name
            if out_mime == "application/pdf" and not out_name.lower().endswith(".pdf"):
                out_name = f"{out_name}.pdf"
            if len(self._raw_bytes_cache) > 32:
                self._raw_bytes_cache.clear()
            self._raw_bytes_cache[cache_key] = (raw, out_mime, out_name)
            return raw, out_mime, out_name
        return None

    def get_pdf_info(self, file_id: str) -> Optional[Dict[str, Any]]:
        res = self.get_source_bytes(file_id, as_pdf=True)
        if not res:
            return None
        raw, mime, name = res
        if "pdf" not in mime.lower() and not raw[:5] == b"%PDF-":
            return None
        doc = fitz.open(stream=raw, filetype="pdf")
        pages = []
        for idx, p in enumerate(doc, start=1):
            rect = p.rect
            pages.append({"page": idx, "width": round(rect.width), "height": round(rect.height)})
        info = {
            "file_id": file_id,
            "name": name,
            "page_count": len(doc),
            "pages": pages,
            "metadata": doc.metadata or {},
        }
        doc.close()
        return info

    def render_pdf_page_image(self, file_id: str, page_num: int, scale: float = 1.65) -> Optional[bytes]:
        res = self.get_source_bytes(file_id, as_pdf=True)
        if not res:
            return None
        raw, mime, _ = res
        if "pdf" not in mime.lower() and not raw[:5] == b"%PDF-":
            return None
        clamped_scale = max(0.5, min(2.8, scale))
        doc = fitz.open(stream=raw, filetype="pdf")
        if page_num < 1 or page_num > len(doc):
            doc.close()
            return None
        page = doc[page_num - 1]
        mat = fitz.Matrix(clamped_scale, clamped_scale)
        pix = page.get_pixmap(matrix=mat, alpha=False)
        img_bytes = pix.tobytes("jpeg", jpg_quality=88)
        doc.close()
        return img_bytes

    def get_sheet_data(self, file_id: str) -> Optional[Dict[str, Any]]:
        if file_id in self._sheet_data_cache:
            return self._sheet_data_cache[file_id]
        res = self.get_source_bytes(file_id, as_pdf=False)
        if not res:
            return None
        raw, mime, name = res
        is_csv = "csv" in mime.lower() or name.lower().endswith(".csv")
        rows = self._extract_sheet_all_rows(raw, is_csv=is_csv)
        if not rows:
            return None
        headers = rows[0]
        body_rows = rows[1:]
        data = {
            "id": file_id,
            "name": name,
            "headers": headers,
            "rows": body_rows,
            "total_rows": len(body_rows),
        }
        self._sheet_data_cache[file_id] = data
        return data

    # ------------------------------------------------------------------
    # Process a Single File (Drive or Local) into Article / Source
    # ------------------------------------------------------------------
    def _process_entry(
        self,
        fid: str,
        name: str,
        mime: str,
        mtime_raw: str,
        origin: str,
        external_url: Optional[str],
        raw_loader,
    ) -> Tuple[Optional[ArticleItem], Optional[SourceItem], Optional[SourceItem]]:
        """
        Returns (article_or_None, pdf_or_doc_source_or_None, sheet_source_or_None).
        """
        mtime_fmt = self.format_date(mtime_raw)
        date_from_name, _ = self._extract_date_from_name(name)
        published_date = date_from_name or mtime_fmt or "Published via Drive"
        low_name = name.lower()
        ext = Path(name).suffix.lower()

        # 1. Spreadsheets / CSV / XLSX
        if "spreadsheet" in mime or ext in SHEET_EXTENSIONS:
            is_csv = mime == "text/csv" or ext == ".csv" or mime == "application/vnd.google-apps.spreadsheet"
            raw = raw_loader(export_mime="text/csv" if mime == "application/vnd.google-apps.spreadsheet" else None)
            all_rows = self._extract_sheet_all_rows(raw, is_csv=is_csv) if raw else []
            if all_rows:
                self._sheet_data_cache[fid] = {
                    "id": fid,
                    "name": self._clean_title(name),
                    "file_name": name,
                    "headers": all_rows[0],
                    "rows": all_rows[1:],
                    "total_rows": max(0, len(all_rows) - 1),
                    "modified_time": mtime_fmt,
                }
            publisher = self._detect_publication_name(name)
            sheet_src = SourceItem(
                id=fid,
                name=self._clean_title(name),
                file_name=name,
                kind="sheet",
                mime_type=mime,
                view_url=f"/api/source/sheet/{fid}",
                download_url=f"/api/source/download/{fid}",
                origin=origin,
                modified_time=mtime_fmt,
                publisher=publisher,
                published_date=published_date,
                external_url=external_url,
                description=f"Structured dataset ({max(0, len(all_rows) - 1)} records) synced from Google Drive.",
                preview_rows=[r[:8] for r in all_rows[:12]],
                total_rows=max(0, len(all_rows) - 1),
            )
            return None, None, sheet_src

        # 2. PDFs & Google Slides (exported as PDF)
        is_pdf = mime == "application/pdf" or ext == ".pdf"
        is_slides = mime == "application/vnd.google-apps.presentation"
        if is_pdf or is_slides:
            raw = raw_loader(export_mime="application/pdf" if is_slides else None)
            if raw:
                self._raw_bytes_cache[f"{fid}:pdf"] = (raw, "application/pdf", name)
                self._raw_bytes_cache[f"{fid}:raw"] = (raw, "application/pdf", name)
                pdf_data = self._analyze_pdf(raw, fid, name)
            else:
                clean_title = self._clean_title(name)
                pdf_data = {
                    "title": clean_title,
                    "subtitle": "PDF Publication",
                    "publisher": self._detect_publication_name(name),
                    "date_from_name": date_from_name,
                    "page_count": None,
                    "content_kind": "pdf_scan",
                    "blocks": [
                        {
                            "type": "pdf_viewer",
                            "file_id": fid,
                            "name": clean_title,
                            "file_name": name,
                            "publisher": self._detect_publication_name(name),
                            "page_count": None,
                            "published_date": published_date,
                        }
                    ],
                    "paragraphs": ["Open the inline PDF viewer below to read this publication."],
                    "summary": "Open the inline PDF viewer on this page to read this publication.",
                    "citations": [],
                }

            pdf_pub_date = pdf_data.get("date_from_name") or published_date
            publisher = pdf_data.get("publisher") or "Emerald Green Environment Trust"
            page_count = pdf_data.get("page_count")
            pdf_src = SourceItem(
                id=fid,
                name=pdf_data["title"],
                file_name=name,
                kind="slides" if is_slides else "pdf",
                mime_type="application/pdf",
                view_url=f"/api/source/view/{fid}",
                download_url=f"/api/source/download/{fid}",
                origin=origin,
                modified_time=mtime_fmt,
                publisher=publisher,
                published_date=pdf_pub_date,
                page_count=page_count,
                external_url=external_url,
                description=pdf_data.get("subtitle", ""),
            )

            category = (
                "Press Archive & Urban Density"
                if publisher != "Emerald Green Environment Trust"
                else (
                    "Population Density & Environment"
                    if any(k in pdf_data["title"].lower() for k in ("population", "density", "vertical"))
                    else ("Visual Deck" if is_slides else "Research Publication")
                )
            )

            art = ArticleItem(
                id=fid,
                title=pdf_data["title"],
                subtitle=pdf_data.get("subtitle", ""),
                category=category,
                author=publisher,
                published_date=pdf_pub_date,
                modified_time=mtime_raw or mtime_fmt,
                read_time=f"{page_count} pages • PDF"
                if pdf_data["content_kind"] == "pdf_scan" and page_count
                else self._estimate_read_time(pdf_data["paragraphs"]),
                summary=pdf_data["summary"],
                paragraphs=pdf_data["paragraphs"],
                origin=origin,
                file_name=name,
                mime_type="application/pdf",
                view_url=f"/api/source/view/{fid}",
                pdf_url=f"/api/source/view/{fid}",
                sheet_url=None,
                content_kind="slides" if is_slides else pdf_data["content_kind"],
                cover_image=f"/api/source/pdf-page/{fid}/1?scale=1.35"
                if raw
                else self._choose_supporting_image(pdf_data["title"], category),
                page_count=page_count,
                blocks=pdf_data["blocks"],
                publication_source=asdict(pdf_src),
                publication_sources=[asdict(pdf_src)],
                sort_timestamp=self._extract_sort_timestamp(name, mtime_raw),
            )
            return art, pdf_src, None

        # 3. Google Docs, Markdown, TXT, DOCX, HTML
        is_gdoc = mime == "application/vnd.google-apps.document"
        is_docx = (
            mime == "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            or ext == ".docx"
        )
        is_html = mime == "text/html" or ext in (".html", ".htm")
        is_text = mime in ("text/plain", "text/markdown") or ext in (".txt", ".md")

        if is_gdoc or is_docx or is_html or is_text:
            if is_gdoc:
                raw = raw_loader(export_mime="text/markdown")
            else:
                raw = raw_loader(export_mime=None)

            fallback_title = self._clean_title(name)
            if raw:
                if is_docx:
                    parsed = self._parse_docx_bytes(raw, fallback_title)
                elif is_html:
                    parsed = self._parse_html_bytes(raw, fallback_title)
                else:
                    parsed = self._parse_rich_document(
                        raw.decode("utf-8", errors="replace"), fallback_title
                    )
            else:
                parsed = {
                    "title": fallback_title,
                    "meta": {},
                    "blocks": [{"type": "paragraph", "text": "Document synced from Google Drive."}],
                    "paragraphs": ["Document synced from Google Drive."],
                    "summary": "Document synced from Google Drive.",
                    "citations": [],
                }

            meta = parsed.get("meta", {})
            publisher = meta.get("publication") or meta.get("source") or "Emerald Green Environment Trust"
            author = meta.get("author") or publisher
            pub_date = meta.get("date") or published_date
            category = meta.get("category") or (
                "Population Density & Urban Health"
                if any(k in parsed["title"].lower() for k in ("population", "density", "overcrowding"))
                else "Drive Publication"
            )

            doc_source = SourceItem(
                id=fid,
                name=parsed["title"],
                file_name=name,
                kind="document",
                mime_type=mime,
                view_url=f"/api/source/document/{fid}",
                download_url=f"/api/source/download/{fid}",
                origin=origin,
                modified_time=mtime_fmt,
                publisher=publisher,
                published_date=pub_date,
                external_url=external_url,
                description=f"Primary source publication synced from {origin.title()} ({name}).",
            )

            pub_sources: List[Dict[str, Any]] = [asdict(doc_source)]
            for idx, cit in enumerate(parsed.get("citations", []), start=1):
                pub_sources.append(
                    asdict(
                        SourceItem(
                            id=f"{fid}-citation-{idx}",
                            name=cit["label"],
                            file_name=cit["host"],
                            kind="citation",
                            mime_type="text/html",
                            view_url=cit["url"],
                            download_url=cit["url"],
                            origin="reference",
                            publisher=cit["label"],
                            published_date=pub_date,
                            external_url=cit["url"],
                            description=f"Official source referenced in \"{parsed['title']}\" ({cit['host']}).",
                        )
                    )
                )

            art = ArticleItem(
                id=fid,
                title=parsed["title"],
                subtitle=meta.get("subtitle", ""),
                category=category,
                author=author,
                published_date=pub_date,
                modified_time=mtime_raw or mtime_fmt,
                read_time=self._estimate_read_time(parsed["paragraphs"]),
                summary=parsed["summary"],
                paragraphs=parsed["paragraphs"],
                origin=origin,
                file_name=name,
                mime_type=mime,
                view_url=f"/api/source/document/{fid}",
                pdf_url=f"/api/source/view/{fid}" if is_gdoc else None,
                sheet_url=None,
                content_kind="markdown" if ext == ".md" else "document",
                cover_image=self._choose_supporting_image(parsed["title"], category),
                blocks=parsed["blocks"],
                publication_source=asdict(doc_source),
                publication_sources=pub_sources,
                sort_timestamp=self._extract_sort_timestamp(name, mtime_raw),
            )
            return art, None, None

        # 4. Images pushed directly into the Blog Drive Folder -> Visual Photo Dispatch
        if mime.startswith("image/") or ext in IMAGE_EXTENSIONS:
            title = self._clean_title(name)
            img_src = SourceItem(
                id=fid,
                name=title,
                file_name=name,
                kind="image",
                mime_type=mime if mime.startswith("image/") else "image/jpeg",
                view_url=f"/api/source/view/{fid}",
                download_url=f"/api/source/download/{fid}",
                origin=origin,
                modified_time=mtime_fmt,
                publisher="Emerald Green Environment Trust",
                published_date=published_date,
                external_url=external_url,
                description=f"Visual field dispatch uploaded to Google Drive ({name}).",
            )
            caption = f"Visual field documentation published on {published_date}."
            art = ArticleItem(
                id=fid,
                title=title,
                subtitle="Visual Field Dispatch",
                category="Field Visuals",
                author="Emerald Green Environment Trust",
                published_date=published_date,
                modified_time=mtime_raw or mtime_fmt,
                read_time="Visual Dispatch",
                summary=caption,
                paragraphs=[caption],
                origin=origin,
                file_name=name,
                mime_type=img_src.mime_type,
                view_url=f"/api/source/view/{fid}",
                pdf_url=None,
                sheet_url=None,
                content_kind="image",
                cover_image=f"/api/source/view/{fid}",
                blocks=[
                    {"type": "image", "src": f"/api/source/view/{fid}", "alt": title, "caption": caption},
                    {"type": "paragraph", "text": caption},
                ],
                publication_source=asdict(img_src),
                publication_sources=[asdict(img_src)],
                sort_timestamp=self._extract_sort_timestamp(name, mtime_raw),
            )
            return art, None, None

        return None, None, None

    # ------------------------------------------------------------------
    # Unified Live Sync
    # ------------------------------------------------------------------
    def sync(self) -> Dict[str, Any]:
        status, drive_files, token_or_err = self._fetch_via_drive_api()
        if status == "unconfigured":
            status, drive_files, token_or_err = self._fetch_via_public_folder()

        token = token_or_err if status == "ok" else None
        articles: List[ArticleItem] = []
        pdf_sources: List[SourceItem] = []
        sheet_sources: List[SourceItem] = []
        seen_ids: set[str] = set()
        new_registry: Dict[str, Dict[str, Any]] = {}

        # 1. Process live Google Drive files
        for f in drive_files:
            fid = f["id"]
            if fid in seen_ids:
                continue
            seen_ids.add(fid)
            name = f.get("name", "Untitled")
            mime = f.get("mimeType", "application/octet-stream")
            mtime_raw = f.get("modifiedTime", "")
            view_link = f.get("webViewLink") or f"https://drive.google.com/file/d/{fid}/view"
            new_registry[fid] = {"id": fid, "name": name, "mimeType": mime, "origin": "drive"}

            cache_key = f"drive:{fid}:{mtime_raw}"
            if cache_key in self._file_content_cache:
                cached = self._file_content_cache[cache_key][1]
                art, psrc, ssrc = cached["art"], cached["psrc"], cached["ssrc"]
            else:
                def loader(export_mime=None, _fid=fid, _mime=mime, _tok=token):
                    return self.download_drive_bytes(_fid, _mime, _tok, export_mime=export_mime)

                art, psrc, ssrc = self._process_entry(
                    fid=fid,
                    name=name,
                    mime=mime,
                    mtime_raw=mtime_raw,
                    origin="drive",
                    external_url=view_link,
                    raw_loader=loader,
                )
                self._file_content_cache[cache_key] = (
                    mtime_raw,
                    {"art": art, "psrc": psrc, "ssrc": ssrc},
                )

            if art:
                articles.append(art)
            if psrc:
                pdf_sources.append(psrc)
            if ssrc:
                sheet_sources.append(ssrc)

        # 2. Merge local `articles/` mirror (deduplicated by Drive ID)
        if LOCAL_ARTICLES_DIR.exists():
            for path in sorted(LOCAL_ARTICLES_DIR.iterdir(), key=lambda p: p.stat().st_mtime, reverse=True):
                if not path.is_file():
                    continue
                drive_id, display_name = self.split_local_drive_filename(path.name)
                fid = drive_id or ("local-" + hashlib.sha1(path.name.encode("utf-8")).hexdigest()[:12])
                if fid in seen_ids:
                    continue
                seen_ids.add(fid)

                ext = path.suffix.lower()
                mime, _ = mimetypes.guess_type(display_name)
                if ext == ".md":
                    mime = "text/markdown"
                elif ext == ".csv":
                    mime = "text/csv"
                elif not mime:
                    mime = "application/octet-stream"

                mtime_raw = datetime.fromtimestamp(path.stat().st_mtime, tz=timezone.utc).isoformat()
                external_url = (
                    f"https://drive.google.com/file/d/{drive_id}/view" if drive_id else None
                )
                new_registry[fid] = {
                    "id": fid,
                    "name": display_name,
                    "mimeType": mime,
                    "origin": "local",
                }

                cache_key = f"local:{fid}:{int(path.stat().st_mtime)}"
                if cache_key in self._file_content_cache:
                    cached = self._file_content_cache[cache_key][1]
                    art, psrc, ssrc = cached["art"], cached["psrc"], cached["ssrc"]
                else:
                    def local_loader(export_mime=None, _path=path):
                        return _path.read_bytes()

                    art, psrc, ssrc = self._process_entry(
                        fid=fid,
                        name=display_name,
                        mime=mime,
                        mtime_raw=mtime_raw,
                        origin="drive" if drive_id else "local",
                        external_url=external_url,
                        raw_loader=local_loader,
                    )
                    self._file_content_cache[cache_key] = (
                        mtime_raw,
                        {"art": art, "psrc": psrc, "ssrc": ssrc},
                    )

                if art:
                    articles.append(art)
                if psrc:
                    pdf_sources.append(psrc)
                if ssrc:
                    sheet_sources.append(ssrc)

        self._file_registry = new_registry

        # 3. Attach related folder PDFs and Sheets as clickable in-UI publication sources on every article
        default_sheet_url = sheet_sources[0].view_url if sheet_sources else None
        default_pdf_url = pdf_sources[0].view_url if pdf_sources else None

        for art in articles:
            if not art.sheet_url and default_sheet_url:
                art.sheet_url = default_sheet_url
            if not art.pdf_url and default_pdf_url:
                art.pdf_url = default_pdf_url

            existing_src_ids = {s["id"] for s in art.publication_sources}
            for psrc in pdf_sources:
                if psrc.id not in existing_src_ids:
                    art.publication_sources.append(asdict(psrc))
                    existing_src_ids.add(psrc.id)
            for ssrc in sheet_sources:
                if ssrc.id not in existing_src_ids:
                    art.publication_sources.append(asdict(ssrc))
                    existing_src_ids.add(ssrc.id)

        # Sort strictly LATEST FIRST by Drive / publication timestamp so new Drive uploads lead immediately
        articles.sort(
            key=lambda a: (a.sort_timestamp or "1970-01-01T00:00:00Z", a.title.lower()),
            reverse=True,
        )

        # Assign clean sequential index numbers (#1 = Latest) and guarantee every article has a supporting image
        for idx, art in enumerate(articles, start=1):
            art.article_index = idx
            if not art.cover_image:
                art.cover_image = self._choose_supporting_image(art.title, art.category, idx - 1)

        using_fallback = False
        if not articles:
            using_fallback = True
            articles, pdf_sources, sheet_sources = self._fallback_population_density_preview()

        fingerprint = hashlib.sha256(
            json.dumps(
                {
                    "status": status,
                    "articles": [(a.id, a.modified_time, a.title) for a in articles],
                    "pdfs": [(s.id, s.name) for s in pdf_sources],
                    "sheets": [(s.id, s.name) for s in sheet_sources],
                },
                sort_keys=True,
            ).encode("utf-8")
        ).hexdigest()

        return {
            "drive_folder_id": self.folder_id,
            "drive_folder_url": DRIVE_FOLDER_URL,
            "drive_status": status,  # "ok" | "auth_required" | "error"
            "using_fallback": using_fallback,
            "using_local_mirror": status != "ok" and not using_fallback,
            "error_detail": token_or_err if status != "ok" else None,
            "synced_at": datetime.now(timezone.utc).isoformat(),
            "fingerprint": fingerprint,
            "featured_article": asdict(articles[0]) if articles else None,
            "articles": [asdict(a) for a in articles],
            "sources": {
                "pdfs": [asdict(s) for s in pdf_sources],
                "sheets": [asdict(s) for s in sheet_sources],
            },
        }

    @staticmethod
    def _fallback_population_density_preview() -> Tuple[List[ArticleItem], List[SourceItem], List[SourceItem]]:
        sample_paragraphs = [
            (
                "Urban population density directly shapes how much green canopy, permeable soil, "
                "and clean watershed buffer remains inside a growing metropolis. Across Mumbai's "
                "suburban corridors—particularly around Goregaon East and the Aarey forest belt—high "
                "housing density creates intense localized heat islands and stormwater runoff pressures."
            ),
            (
                "When residential density increases without proportional native tree corridors and "
                "open catchment pockets, ambient street temperatures rise sharply and groundwater "
                "recharge drops."
            ),
        ]
        sample_pdf = SourceItem(
            id="population-density-pdf",
            name="Population Density Report (PDF)",
            file_name="Population_Density_Report.pdf",
            kind="pdf",
            mime_type="application/pdf",
            view_url=DRIVE_FOLDER_URL,
            download_url=DRIVE_FOLDER_URL,
            origin="sample",
            publisher="Emerald Green Environment Trust",
            published_date="Research Archive",
        )
        sample_sheet = SourceItem(
            id="population-density-sheet",
            name="Population Density Dataset (Google Sheets)",
            file_name="Population_Density_Dataset.csv",
            kind="sheet",
            mime_type="application/vnd.google-apps.spreadsheet",
            view_url=DRIVE_FOLDER_URL,
            download_url=DRIVE_FOLDER_URL,
            origin="sample",
            publisher="Emerald Green Environment Trust",
            published_date="Research Archive",
        )
        sample_article = ArticleItem(
            id="population-density-urban-green-cover",
            title="Population Density & Urban Green Cover: Ecological Balance in Growing Cities",
            category="Population Density & Ecology",
            author="Emerald Green Environment Trust",
            published_date="Research Report",
            modified_time="2026-11-22",
            read_time="2 min read",
            summary=sample_paragraphs[0],
            paragraphs=sample_paragraphs,
            origin="sample",
            file_name="Population_Density_Article.pdf",
            mime_type="application/pdf",
            view_url=DRIVE_FOLDER_URL,
            pdf_url=DRIVE_FOLDER_URL,
            sheet_url=DRIVE_FOLDER_URL,
            is_sample=True,
            blocks=[{"type": "paragraph", "text": p} for p in sample_paragraphs],
            publication_source=asdict(sample_pdf),
            publication_sources=[asdict(sample_pdf), asdict(sample_sheet)],
        )
        return [sample_article], [sample_pdf], [sample_sheet]
