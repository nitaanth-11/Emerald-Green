"""
Real-time Google Drive & Local Article Sync Engine for Emerald Green Environment Trust.

Supports:
1. Google Drive Service Account (service_account.json or GOOGLE_SERVICE_ACCOUNT_FILE)
2. Google Drive API v3 Key (GOOGLE_API_KEY) for publicly shared folders
3. Zero-config Public Drive Folder scraping (embeddedfolderview) when folder is shared
   as "Anyone with the link can view"
4. Local `articles/` directory for instant drop-in PDF, TXT, MD, CSV, or XLSX files
"""

from __future__ import annotations

import base64
import csv
import hashlib
import io
import json
import os
import re
import time
from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote

import fitz  # PyMuPDF
import openpyxl
import requests
from bs4 import BeautifulSoup
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding

BASE_DIR = Path(__file__).resolve().parent
LOCAL_ARTICLES_DIR = BASE_DIR / "articles"
DEFAULT_FOLDER_ID = os.getenv("DRIVE_FOLDER_ID", "1id547FTD7hEQrRtxNWsNoKK-8jEWHjnz").strip()
DRIVE_FOLDER_URL = f"https://drive.google.com/drive/folders/{DEFAULT_FOLDER_ID}?usp=drive_link"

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
    kind: str  # "pdf" | "sheet" | "doc"
    mime_type: str
    view_url: str
    download_url: str
    origin: str  # "drive" | "local" | "sample"
    modified_time: str = ""
    preview_rows: Optional[List[List[str]]] = None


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


class DriveSyncService:
    """Fetches articles and sheet/PDF sources directly from Google Drive and local storage."""

    def __init__(self, folder_id: str = DEFAULT_FOLDER_ID) -> None:
        self.folder_id = folder_id
        self._sa_token: Optional[str] = None
        self._sa_token_expiry: float = 0.0
        self._file_content_cache: Dict[str, Tuple[str, Dict[str, Any]]] = {}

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

    def _get_service_account_token(self, sa_path: Path) -> Optional[str]:
        now = time.time()
        if self._sa_token and now < self._sa_token_expiry - 60:
            return self._sa_token

        try:
            sa = json.loads(sa_path.read_text(encoding="utf-8"))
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

    # ------------------------------------------------------------------
    # Google Drive API v3 (Service Account or API Key)
    # ------------------------------------------------------------------
    def _fetch_via_drive_api(self) -> Tuple[str, List[Dict[str, Any]], Optional[str]]:
        sa_path = self._service_account_path()
        api_key = os.getenv("GOOGLE_API_KEY", "").strip()

        headers = dict(HTTP_HEADERS)
        params: Dict[str, Any] = {
            "q": f"'{self.folder_id}' in parents and trashed = false",
            "fields": "files(id,name,mimeType,modifiedTime,createdTime,webViewLink,webContentLink,size)",
            "orderBy": "modifiedTime desc",
            "pageSize": 100,
            "supportsAllDrives": "true",
            "includeItemsFromAllDrives": "true",
        }

        token: Optional[str] = None
        if sa_path:
            token = self._get_service_account_token(sa_path)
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

    # ------------------------------------------------------------------
    # Zero-Config Public Folder Scraper (embeddedfolderview)
    # ------------------------------------------------------------------
    def _fetch_via_public_folder(self) -> Tuple[str, List[Dict[str, Any]], Optional[str]]:
        embed_url = f"https://drive.google.com/embeddedfolderview?id={self.folder_id}#list"
        try:
            resp = requests.get(embed_url, headers=HTTP_HEADERS, timeout=15)
            if resp.status_code in (401, 403) or "ServiceLogin" in resp.url:
                return "auth_required", [], "Drive folder requires public 'Anyone with the link' sharing or API credentials."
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

            # Fallback anchor scan if DOM layout differs
            if not files:
                for a in soup.find_all("a", href=True):
                    href = a["href"]
                    m = re.search(r"/(?:file|document|spreadsheets)/d/([A-Za-z0-9_-]{15,})", href)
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
        if "spreadsheets" in low_url or low_name.endswith(".xlsx") or low_name.endswith(".xls"):
            return "application/vnd.google-apps.spreadsheet"
        if low_name.endswith(".csv"):
            return "text/csv"
        if "document" in low_url:
            return "application/vnd.google-apps.document"
        if low_name.endswith(".pdf"):
            return "application/pdf"
        if low_name.endswith(".md"):
            return "text/markdown"
        if low_name.endswith(".txt"):
            return "text/plain"
        if low_name.endswith(".docx"):
            return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        return "application/octet-stream"

    # ------------------------------------------------------------------
    # Download & Content Extraction
    # ------------------------------------------------------------------
    def _download_drive_bytes(
        self, file_id: str, mime_type: str, token: Optional[str], export_mime: Optional[str] = None
    ) -> Optional[bytes]:
        headers = dict(HTTP_HEADERS)
        api_key = os.getenv("GOOGLE_API_KEY", "").strip()

        if token or api_key:
            if token:
                headers["Authorization"] = f"Bearer {token}"
            if export_mime:
                url = f"https://www.googleapis.com/drive/v3/files/{file_id}/export"
                params: Dict[str, Any] = {"mimeType": export_mime}
            else:
                url = f"https://www.googleapis.com/drive/v3/files/{file_id}"
                params = {"alt": "media"}
            if not token and api_key:
                params["key"] = api_key
            try:
                r = requests.get(url, headers=headers, params=params, timeout=20)
                if r.ok:
                    return r.content
            except Exception:
                pass

        # Public unauthenticated download/export endpoints
        if mime_type == "application/vnd.google-apps.document":
            fmt = "pdf" if export_mime == "application/pdf" else "txt"
            url = f"https://docs.google.com/document/d/{file_id}/export?format={fmt}"
        elif mime_type == "application/vnd.google-apps.spreadsheet":
            fmt = "csv" if export_mime == "text/csv" else "xlsx"
            url = f"https://docs.google.com/spreadsheets/d/{file_id}/export?format={fmt}"
        else:
            url = f"https://drive.google.com/uc?export=download&id={file_id}"

        try:
            r = requests.get(url, headers=HTTP_HEADERS, timeout=20, allow_redirects=True)
            if r.ok and "accounts.google.com" not in r.url:
                return r.content
        except Exception:
            return None
        return None

    @staticmethod
    def _extract_pdf_paragraphs(raw_bytes: bytes) -> List[str]:
        doc = fitz.open(stream=raw_bytes, filetype="pdf")
        full_text_parts = []
        for page in doc:
            txt = page.get_text("text").strip()
            if txt:
                full_text_parts.append(txt)
        joined = "\n\n".join(full_text_parts)
        return DriveSyncService._split_into_paragraphs(joined)

    @staticmethod
    def _extract_sheet_preview(raw_bytes: bytes, is_csv: bool = False) -> List[List[str]]:
        rows: List[List[str]] = []
        try:
            if is_csv:
                text = raw_bytes.decode("utf-8", errors="replace")
                reader = csv.reader(io.StringIO(text))
                for idx, row in enumerate(reader):
                    if idx >= 12:
                        break
                    rows.append([str(c).strip() for c in row[:8]])
            else:
                wb = openpyxl.load_workbook(io.BytesIO(raw_bytes), read_only=True, data_only=True)
                ws = wb.active
                for idx, row in enumerate(ws.iter_rows(values_only=True)):
                    if idx >= 12:
                        break
                    cleaned = ["" if c is None else str(c).strip() for c in row[:8]]
                    if any(cleaned):
                        rows.append(cleaned)
                wb.close()
        except Exception:
            return []
        return rows

    @staticmethod
    def _split_into_paragraphs(text: str) -> List[str]:
        cleaned = text.replace("\r\n", "\n").replace("\r", "\n").strip()
        if not cleaned:
            return []
        blocks = [re.sub(r"\s+", " ", b).strip() for b in re.split(r"\n\s*\n+", cleaned)]
        paragraphs = [b for b in blocks if len(b) > 2]
        if len(paragraphs) <= 1 and len(cleaned) > 350:
            lines = [ln.strip() for ln in cleaned.split("\n") if ln.strip()]
            grouped: List[str] = []
            buf: List[str] = []
            for ln in lines:
                buf.append(ln)
                if len(" ".join(buf)) > 260 or ln.endswith((".", "!", "?")):
                    grouped.append(" ".join(buf))
                    buf = []
            if buf:
                grouped.append(" ".join(buf))
            return grouped
        return paragraphs

    @staticmethod
    def _clean_title(name: str) -> str:
        stem = re.sub(r"\.(pdf|docx?|txt|md|xlsx?|csv)$", "", name, flags=re.IGNORECASE)
        stem = stem.replace("_", " ").replace("-", " ").strip()
        return re.sub(r"\s+", " ", stem) or name

    @staticmethod
    def _estimate_read_time(paragraphs: List[str]) -> str:
        words = sum(len(p.split()) for p in paragraphs)
        mins = max(1, round(words / 180))
        return f"{mins} min read"

    # ------------------------------------------------------------------
    # Local Articles Folder Scanner (optional offline / instant drop-in)
    # ------------------------------------------------------------------
    def _scan_local_folder(self) -> Tuple[List[ArticleItem], List[SourceItem]]:
        articles: List[ArticleItem] = []
        sources: List[SourceItem] = []
        if not LOCAL_ARTICLES_DIR.exists():
            return articles, sources

        for path in sorted(LOCAL_ARTICLES_DIR.iterdir(), key=lambda p: p.stat().st_mtime, reverse=True):
            if not path.is_file():
                continue
            ext = path.suffix.lower()
            fid = "local-" + hashlib.sha1(path.name.encode("utf-8")).hexdigest()[:12]
            mtime = datetime.fromtimestamp(path.stat().st_mtime, tz=timezone.utc).strftime("%B %d, %Y")
            raw = path.read_bytes()

            if ext in (".xlsx", ".csv"):
                rows = self._extract_sheet_preview(raw, is_csv=(ext == ".csv"))
                sources.append(
                    SourceItem(
                        id=fid,
                        name=path.name,
                        kind="sheet",
                        mime_type="text/csv" if ext == ".csv" else "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                        view_url=f"/api/source/view/{fid}",
                        download_url=f"/api/source/download/{fid}",
                        origin="local",
                        modified_time=mtime,
                        preview_rows=rows,
                    )
                )
            elif ext == ".pdf":
                paragraphs = self._extract_pdf_paragraphs(raw)
                title = self._clean_title(path.name)
                summary = paragraphs[0][:260] + ("..." if len(paragraphs[0]) > 260 else "") if paragraphs else ""
                sources.append(
                    SourceItem(
                        id=fid,
                        name=path.name,
                        kind="pdf",
                        mime_type="application/pdf",
                        view_url=f"/api/source/view/{fid}",
                        download_url=f"/api/source/download/{fid}",
                        origin="local",
                        modified_time=mtime,
                    )
                )
                articles.append(
                    ArticleItem(
                        id=fid,
                        title=title,
                        category="Research Dispatch",
                        author="Emerald Green Environment Trust",
                        published_date=mtime,
                        modified_time=mtime,
                        read_time=self._estimate_read_time(paragraphs),
                        summary=summary,
                        paragraphs=paragraphs,
                        origin="local",
                        file_name=path.name,
                        mime_type="application/pdf",
                        view_url=f"/api/source/view/{fid}",
                        pdf_url=f"/api/source/view/{fid}",
                        sheet_url=None,
                    )
                )
            elif ext in (".txt", ".md"):
                text = raw.decode("utf-8", errors="replace")
                paragraphs = self._split_into_paragraphs(text)
                title = self._clean_title(path.name)
                if paragraphs and paragraphs[0].startswith("#"):
                    title = paragraphs[0].lstrip("#").strip()
                    paragraphs = paragraphs[1:]
                summary = paragraphs[0][:260] + ("..." if len(paragraphs[0]) > 260 else "") if paragraphs else ""
                articles.append(
                    ArticleItem(
                        id=fid,
                        title=title,
                        category="Environmental Article",
                        author="Emerald Green Environment Trust",
                        published_date=mtime,
                        modified_time=mtime,
                        read_time=self._estimate_read_time(paragraphs),
                        summary=summary,
                        paragraphs=paragraphs,
                        origin="local",
                        file_name=path.name,
                        mime_type="text/plain",
                        view_url=f"/api/source/view/{fid}",
                        pdf_url=None,
                        sheet_url=None,
                    )
                )
        return articles, sources

    def resolve_local_file(self, file_id: str) -> Optional[Path]:
        if not LOCAL_ARTICLES_DIR.exists():
            return None
        for path in LOCAL_ARTICLES_DIR.iterdir():
            if path.is_file():
                fid = "local-" + hashlib.sha1(path.name.encode("utf-8")).hexdigest()[:12]
                if fid == file_id:
                    return path
        return None

    # ------------------------------------------------------------------
    # Unified Live Sync
    # ------------------------------------------------------------------
    def sync(self) -> Dict[str, Any]:
        status, drive_files, token = self._fetch_via_drive_api()
        if status == "unconfigured":
            status, drive_files, token = self._fetch_via_public_folder()

        articles: List[ArticleItem] = []
        pdf_sources: List[SourceItem] = []
        sheet_sources: List[SourceItem] = []

        for f in drive_files:
            fid = f["id"]
            name = f.get("name", "Untitled")
            mime = f.get("mimeType", "application/octet-stream")
            mtime_raw = f.get("modifiedTime", "")
            mtime_fmt = self._format_date(mtime_raw)
            cache_key = f"{fid}:{mtime_raw}"

            view_link = f.get("webViewLink") or f"https://drive.google.com/file/d/{fid}/view"

            # Spreadsheet / Sheet source
            if "spreadsheet" in mime or name.lower().endswith((".xlsx", ".xls", ".csv")):
                is_csv = mime == "text/csv" or name.lower().endswith(".csv")
                export_mime = "text/csv" if mime == "application/vnd.google-apps.spreadsheet" else None
                preview_rows: List[List[str]] = []

                if cache_key in self._file_content_cache:
                    preview_rows = self._file_content_cache[cache_key][1].get("rows", [])
                else:
                    raw = self._download_drive_bytes(fid, mime, token, export_mime=export_mime)
                    if raw:
                        preview_rows = self._extract_sheet_preview(
                            raw, is_csv=(is_csv or mime == "application/vnd.google-apps.spreadsheet")
                        )
                    self._file_content_cache[cache_key] = (mtime_raw, {"rows": preview_rows})

                sheet_view = (
                    f"https://docs.google.com/spreadsheets/d/{fid}/view"
                    if mime == "application/vnd.google-apps.spreadsheet"
                    else view_link
                )
                sheet_dl = (
                    f"https://docs.google.com/spreadsheets/d/{fid}/export?format=xlsx"
                    if mime == "application/vnd.google-apps.spreadsheet"
                    else f"/api/source/download/{fid}"
                )
                sheet_sources.append(
                    SourceItem(
                        id=fid,
                        name=name,
                        kind="sheet",
                        mime_type=mime,
                        view_url=sheet_view,
                        download_url=sheet_dl,
                        origin="drive",
                        modified_time=mtime_fmt,
                        preview_rows=preview_rows,
                    )
                )
                continue

            # PDF or Google Doc / Text article
            is_pdf = mime == "application/pdf" or name.lower().endswith(".pdf")
            is_gdoc = mime == "application/vnd.google-apps.document"
            is_text = mime in ("text/plain", "text/markdown") or name.lower().endswith((".txt", ".md"))

            if not (is_pdf or is_gdoc or is_text):
                continue

            if cache_key in self._file_content_cache:
                paragraphs = self._file_content_cache[cache_key][1].get("paragraphs", [])
            else:
                export_m = "text/plain" if is_gdoc else None
                raw = self._download_drive_bytes(fid, mime, token, export_mime=export_m)
                paragraphs = []
                if raw:
                    if is_pdf:
                        paragraphs = self._extract_pdf_paragraphs(raw)
                    else:
                        paragraphs = self._split_into_paragraphs(raw.decode("utf-8", errors="replace"))
                self._file_content_cache[cache_key] = (mtime_raw, {"paragraphs": paragraphs})

            title = self._clean_title(name)
            summary = (
                paragraphs[0][:280] + ("..." if len(paragraphs[0]) > 280 else "")
                if paragraphs
                else "Open the PDF or Google Drive source below to view the full document."
            )

            pdf_view_url = (
                f"https://docs.google.com/document/d/{fid}/export?format=pdf"
                if is_gdoc
                else f"/api/source/view/{fid}"
            )
            if is_pdf:
                pdf_sources.append(
                    SourceItem(
                        id=fid,
                        name=name,
                        kind="pdf",
                        mime_type="application/pdf",
                        view_url=view_link,
                        download_url=f"/api/source/download/{fid}",
                        origin="drive",
                        modified_time=mtime_fmt,
                    )
                )
            elif is_gdoc:
                pdf_sources.append(
                    SourceItem(
                        id=fid,
                        name=f"{title}.pdf",
                        kind="pdf",
                        mime_type="application/pdf",
                        view_url=f"https://docs.google.com/document/d/{fid}/export?format=pdf",
                        download_url=f"https://docs.google.com/document/d/{fid}/export?format=pdf",
                        origin="drive",
                        modified_time=mtime_fmt,
                    )
                )

            articles.append(
                ArticleItem(
                    id=fid,
                    title=title,
                    category="Population Density & Environment"
                    if "population" in title.lower() or "density" in title.lower()
                    else "Drive Publication",
                    author="Emerald Green Environment Trust",
                    published_date=mtime_fmt or "Published via Drive",
                    modified_time=mtime_raw or mtime_fmt,
                    read_time=self._estimate_read_time(paragraphs) if paragraphs else "Source PDF",
                    summary=summary,
                    paragraphs=paragraphs,
                    origin="drive",
                    file_name=name,
                    mime_type=mime,
                    view_url=view_link,
                    pdf_url=pdf_view_url if (is_pdf or is_gdoc) else None,
                    sheet_url=None,
                )
            )

        # Merge any local files in articles/
        local_articles, local_sources = self._scan_local_folder()
        articles.extend(local_articles)
        for src in local_sources:
            if src.kind == "sheet":
                sheet_sources.append(src)
            elif src.kind == "pdf":
                pdf_sources.append(src)

        # Pair sheet_url / pdf_url onto articles when available in the folder
        default_sheet_url = sheet_sources[0].view_url if sheet_sources else None
        default_pdf_url = pdf_sources[0].view_url if pdf_sources else None
        for art in articles:
            if not art.sheet_url and default_sheet_url:
                art.sheet_url = default_sheet_url
            if not art.pdf_url and default_pdf_url:
                art.pdf_url = default_pdf_url

        # Prioritize population density article first so it headlines the blog header
        articles.sort(
            key=lambda a: (0 if "population" in a.title.lower() or "density" in a.title.lower() else 1)
        )

        # If Drive folder is not yet publicly shared / no local files exist, provide a clearly
        # marked Population Density preview so the layout & source buttons remain functional.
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
            "error_detail": token if status != "ok" else None,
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
    def _format_date(raw: str) -> str:
        if not raw:
            return ""
        try:
            dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
            return dt.strftime("%B %d, %Y")
        except Exception:
            return raw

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
                "recharge drops. Conversely, compact neighborhoods paired with protected urban forests "
                "and pocket Miyawaki groves demonstrate cooler microclimates and richer biodiversity."
            ),
            (
                "Ward-level canopy audits show that preserving multi-layered native trees—such as "
                "Banyan, Peepal, Jamun, and Karanj—along dense transit corridors buffers particulate "
                "dust, lowers peak afternoon heat by 3°C to 4.5°C, and sustains pollinator networks "
                "between Sanjay Gandhi National Park and surrounding residential wards."
            ),
            (
                "Emerald Green Environment Trust tracks ward-level tree cover alongside population "
                "density datasets to prioritize native plantations, stream rejuvenation, and community "
                "composting drives where ecological relief is needed most."
            ),
        ]
        sample_article = ArticleItem(
            id="population-density-urban-green-cover",
            title="Population Density & Urban Green Cover: Ecological Balance in Growing Cities",
            category="Population Density & Ecology",
            author="Emerald Green Environment Trust",
            published_date="Research Report",
            modified_time="2026-11-22",
            read_time="4 min read",
            summary=sample_paragraphs[0],
            paragraphs=sample_paragraphs,
            origin="drive",
            file_name="Population_Density_Article.pdf",
            mime_type="application/pdf",
            view_url=DRIVE_FOLDER_URL,
            pdf_url=DRIVE_FOLDER_URL,
            sheet_url=DRIVE_FOLDER_URL,
            is_sample=True,
        )
        sample_pdf = SourceItem(
            id="population-density-pdf",
            name="Population Density Report (PDF)",
            kind="pdf",
            mime_type="application/pdf",
            view_url=DRIVE_FOLDER_URL,
            download_url=DRIVE_FOLDER_URL,
            origin="drive",
            modified_time="Public PDF Source",
        )
        sample_sheet = SourceItem(
            id="population-density-sheet",
            name="Population Density Dataset (Google Sheets)",
            kind="sheet",
            mime_type="application/vnd.google-apps.spreadsheet",
            view_url=DRIVE_FOLDER_URL,
            download_url=DRIVE_FOLDER_URL,
            origin="drive",
            modified_time="Public Sheet Source",
        )
        return [sample_article], [sample_pdf], [sample_sheet]
