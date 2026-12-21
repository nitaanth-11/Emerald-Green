"""
Database layer for Emerald Green Environment Trust (Vercel Postgres / Neon / Supabase + SQLite fallback).

Automatically connects to Postgres when any of the standard Vercel / cloud env vars are present:
  - POSTGRES_URL
  - DATABASE_URL
  - POSTGRES_PRISMA_URL
  - POSTGRES_URL_NON_POOLING

Falls back automatically to SQLite (`emerald_green.db` locally, or `/tmp/emerald_green.db` on Vercel
before a managed Postgres database is attached) so likes, comments, article indexing, and Ward Watch
submissions work immediately out of the box with zero crashes.

Tables initialized automatically on startup:
  - articles_index   (persistent index of all synced Drive articles, ordered latest first)
  - article_likes    (unique per-visitor likes for each article)
  - article_comments (reader comments per article)
  - ward_submissions (Ward Watch citizen observer signups & field reports)
"""

from __future__ import annotations

import os
import sqlite3
import ssl
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import parse_qs, unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent
IS_VERCEL = bool(os.getenv("VERCEL"))

try:
    import pg8000.dbapi as pg8000_dbapi  # type: ignore
except ImportError:
    pg8000_dbapi = None


def _get_postgres_url() -> str:
    for key in (
        "POSTGRES_URL",
        "DATABASE_URL",
        "POSTGRES_PRISMA_URL",
        "POSTGRES_URL_NON_POOLING",
    ):
        val = os.getenv(key, "").strip()
        if val and val.startswith(("postgres://", "postgresql://")):
            return val
    return ""


class DatabaseManager:
    """Thread-safe DB manager supporting Postgres (on Vercel) and SQLite (local/fallback)."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._initialized = False
        self._backend = "sqlite"
        self._pg_url = _get_postgres_url()
        self._sqlite_path = (
            Path("/tmp/emerald_green.db") if IS_VERCEL else (BASE_DIR / "emerald_green.db")
        )
        self._init_error: Optional[str] = None

    @property
    def backend(self) -> str:
        self.ensure_initialized()
        return self._backend

    @property
    def is_persistent_cloud(self) -> bool:
        self.ensure_initialized()
        return self._backend == "postgres"

    def _connect_pg(self):
        if not pg8000_dbapi or not self._pg_url:
            raise RuntimeError("Postgres driver or URL unavailable")
        parsed = urlparse(self._pg_url)
        qs = parse_qs(parsed.query)
        sslmode = (qs.get("sslmode", ["require"])[0] or "require").lower()

        ssl_context = None
        if sslmode != "disable":
            ssl_context = ssl.create_default_context()
            if sslmode in ("require", "prefer"):
                ssl_context.check_hostname = False
                ssl_context.verify_mode = ssl.CERT_NONE

        return pg8000_dbapi.connect(
            user=unquote(parsed.username or ""),
            password=unquote(parsed.password or ""),
            host=parsed.hostname or "localhost",
            port=parsed.port or 5432,
            database=(parsed.path or "/").lstrip("/") or "postgres",
            ssl_context=ssl_context,
            timeout=10,
        )

    def _connect_sqlite(self):
        conn = sqlite3.connect(str(self._sqlite_path), check_same_thread=False)
        conn.row_factory = sqlite3.Row
        return conn

    def _connect(self):
        if self._backend == "postgres":
            return self._connect_pg()
        return self._connect_sqlite()

    def _ph(self) -> str:
        return "%s" if self._backend == "postgres" else "?"

    def ensure_initialized(self) -> None:
        if self._initialized:
            return
        with self._lock:
            if self._initialized:
                return
            self._pg_url = _get_postgres_url()
            if self._pg_url and pg8000_dbapi is not None:
                try:
                    self._backend = "postgres"
                    self._create_tables()
                    self._initialized = True
                    return
                except Exception as exc:
                    self._init_error = f"Postgres init failed, using SQLite fallback: {exc}"

            self._backend = "sqlite"
            self._create_tables()
            self._initialized = True

    def _create_tables(self) -> None:
        conn = self._connect()
        try:
            cur = conn.cursor()
            if self._backend == "postgres":
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS articles_index (
                        id TEXT PRIMARY KEY,
                        index_number INTEGER NOT NULL,
                        title TEXT NOT NULL,
                        category TEXT DEFAULT '',
                        author TEXT DEFAULT '',
                        published_date TEXT DEFAULT '',
                        sort_timestamp TEXT DEFAULT '',
                        content_kind TEXT DEFAULT 'document',
                        cover_image TEXT DEFAULT '',
                        file_name TEXT DEFAULT '',
                        synced_at TEXT NOT NULL
                    )
                    """
                )
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS article_likes (
                        id SERIAL PRIMARY KEY,
                        article_id TEXT NOT NULL,
                        visitor_id TEXT NOT NULL,
                        created_at TEXT NOT NULL,
                        UNIQUE(article_id, visitor_id)
                    )
                    """
                )
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS article_comments (
                        id SERIAL PRIMARY KEY,
                        article_id TEXT NOT NULL,
                        author_name TEXT NOT NULL,
                        body TEXT NOT NULL,
                        created_at TEXT NOT NULL
                    )
                    """
                )
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS ward_submissions (
                        id SERIAL PRIMARY KEY,
                        name TEXT NOT NULL,
                        email TEXT NOT NULL,
                        ward TEXT DEFAULT '',
                        role TEXT DEFAULT '',
                        note TEXT DEFAULT '',
                        submitted_at TEXT NOT NULL
                    )
                    """
                )
            else:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS articles_index (
                        id TEXT PRIMARY KEY,
                        index_number INTEGER NOT NULL,
                        title TEXT NOT NULL,
                        category TEXT DEFAULT '',
                        author TEXT DEFAULT '',
                        published_date TEXT DEFAULT '',
                        sort_timestamp TEXT DEFAULT '',
                        content_kind TEXT DEFAULT 'document',
                        cover_image TEXT DEFAULT '',
                        file_name TEXT DEFAULT '',
                        synced_at TEXT NOT NULL
                    )
                    """
                )
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS article_likes (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        article_id TEXT NOT NULL,
                        visitor_id TEXT NOT NULL,
                        created_at TEXT NOT NULL,
                        UNIQUE(article_id, visitor_id)
                    )
                    """
                )
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS article_comments (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        article_id TEXT NOT NULL,
                        author_name TEXT NOT NULL,
                        body TEXT NOT NULL,
                        created_at TEXT NOT NULL
                    )
                    """
                )
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS ward_submissions (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        name TEXT NOT NULL,
                        email TEXT NOT NULL,
                        ward TEXT DEFAULT '',
                        role TEXT DEFAULT '',
                        note TEXT DEFAULT '',
                        submitted_at TEXT NOT NULL
                    )
                    """
                )
            conn.commit()
        finally:
            conn.close()

    # ------------------------------------------------------------------
    # Article Indexing
    # ------------------------------------------------------------------
    def sync_articles_index(self, articles: List[Dict[str, Any]]) -> None:
        """Persist the latest ordered index of all synced Drive articles."""
        self.ensure_initialized()
        if not articles:
            return
        now = datetime.now(timezone.utc).isoformat()
        ph = self._ph()
        with self._lock:
            conn = self._connect()
            try:
                cur = conn.cursor()
                for idx, art in enumerate(articles, start=1):
                    aid = str(art.get("id", ""))
                    if not aid:
                        continue
                    idx_num = int(art.get("article_index") or idx)
                    params = (
                        aid,
                        idx_num,
                        str(art.get("title", "")),
                        str(art.get("category", "")),
                        str(art.get("author", "")),
                        str(art.get("published_date", "")),
                        str(art.get("sort_timestamp", "")),
                        str(art.get("content_kind", "document")),
                        str(art.get("cover_image") or ""),
                        str(art.get("file_name") or ""),
                        now,
                    )
                    cur.execute(
                        f"""
                        INSERT INTO articles_index (
                            id, index_number, title, category, author, published_date,
                            sort_timestamp, content_kind, cover_image, file_name, synced_at
                        ) VALUES ({ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph}, {ph})
                        ON CONFLICT (id) DO UPDATE SET
                            index_number = EXCLUDED.index_number,
                            title = EXCLUDED.title,
                            category = EXCLUDED.category,
                            author = EXCLUDED.author,
                            published_date = EXCLUDED.published_date,
                            sort_timestamp = EXCLUDED.sort_timestamp,
                            content_kind = EXCLUDED.content_kind,
                            cover_image = EXCLUDED.cover_image,
                            file_name = EXCLUDED.file_name,
                            synced_at = EXCLUDED.synced_at
                        """,
                        params,
                    )
                conn.commit()
            finally:
                conn.close()

    def get_indexed_articles(self) -> List[Dict[str, Any]]:
        self.ensure_initialized()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                """
                SELECT id, index_number, title, category, author, published_date,
                       sort_timestamp, content_kind, cover_image, file_name, synced_at
                FROM articles_index
                ORDER BY index_number ASC
                """
            )
            rows = cur.fetchall()
            cols = [
                "id",
                "index_number",
                "title",
                "category",
                "author",
                "published_date",
                "sort_timestamp",
                "content_kind",
                "cover_image",
                "file_name",
                "synced_at",
            ]
            return [dict(zip(cols, r)) for r in rows]
        finally:
            conn.close()

    # ------------------------------------------------------------------
    # Likes
    # ------------------------------------------------------------------
    def toggle_like(self, article_id: str, visitor_id: str) -> Tuple[int, bool]:
        """Toggle a like for (article_id, visitor_id). Returns (likes_count, liked_now)."""
        self.ensure_initialized()
        ph = self._ph()
        now = datetime.now(timezone.utc).isoformat()
        with self._lock:
            conn = self._connect()
            try:
                cur = conn.cursor()
                cur.execute(
                    f"SELECT id FROM article_likes WHERE article_id = {ph} AND visitor_id = {ph}",
                    (article_id, visitor_id),
                )
                existing = cur.fetchone()
                if existing:
                    cur.execute(
                        f"DELETE FROM article_likes WHERE article_id = {ph} AND visitor_id = {ph}",
                        (article_id, visitor_id),
                    )
                    liked_now = False
                else:
                    cur.execute(
                        f"INSERT INTO article_likes (article_id, visitor_id, created_at) VALUES ({ph}, {ph}, {ph})",
                        (article_id, visitor_id, now),
                    )
                    liked_now = True

                cur.execute(
                    f"SELECT COUNT(*) FROM article_likes WHERE article_id = {ph}",
                    (article_id,),
                )
                count = int(cur.fetchone()[0])
                conn.commit()
                return count, liked_now
            finally:
                conn.close()

    # ------------------------------------------------------------------
    # Comments
    # ------------------------------------------------------------------
    def get_comments(self, article_id: str) -> List[Dict[str, Any]]:
        self.ensure_initialized()
        ph = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute(
                f"""
                SELECT id, article_id, author_name, body, created_at
                FROM article_comments
                WHERE article_id = {ph}
                ORDER BY id DESC
                LIMIT 100
                """,
                (article_id,),
            )
            rows = cur.fetchall()
            cols = ["id", "article_id", "author_name", "body", "created_at"]
            return [dict(zip(cols, r)) for r in rows]
        finally:
            conn.close()

    def add_comment(self, article_id: str, author_name: str, body: str) -> Dict[str, Any]:
        self.ensure_initialized()
        ph = self._ph()
        now = datetime.now(timezone.utc).isoformat()
        with self._lock:
            conn = self._connect()
            try:
                cur = conn.cursor()
                if self._backend == "postgres":
                    cur.execute(
                        f"""
                        INSERT INTO article_comments (article_id, author_name, body, created_at)
                        VALUES ({ph}, {ph}, {ph}, {ph})
                        RETURNING id
                        """,
                        (article_id, author_name, body, now),
                    )
                    new_id = int(cur.fetchone()[0])
                else:
                    cur.execute(
                        f"""
                        INSERT INTO article_comments (article_id, author_name, body, created_at)
                        VALUES ({ph}, {ph}, {ph}, {ph})
                        """,
                        (article_id, author_name, body, now),
                    )
                    new_id = int(cur.lastrowid)
                conn.commit()
                return {
                    "id": new_id,
                    "article_id": article_id,
                    "author_name": author_name,
                    "body": body,
                    "created_at": now,
                }
            finally:
                conn.close()

    # ------------------------------------------------------------------
    # Aggregated Engagement Summary (1 fast call for all blog cards)
    # ------------------------------------------------------------------
    def get_engagement_summary(self, visitor_id: str = "") -> Dict[str, Any]:
        self.ensure_initialized()
        ph = self._ph()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute("SELECT article_id, COUNT(*) FROM article_likes GROUP BY article_id")
            likes_map = {str(r[0]): int(r[1]) for r in cur.fetchall()}

            cur.execute("SELECT article_id, COUNT(*) FROM article_comments GROUP BY article_id")
            comments_map = {str(r[0]): int(r[1]) for r in cur.fetchall()}

            liked_by_me: Dict[str, bool] = {}
            if visitor_id:
                cur.execute(
                    f"SELECT article_id FROM article_likes WHERE visitor_id = {ph}",
                    (visitor_id,),
                )
                liked_by_me = {str(r[0]): True for r in cur.fetchall()}

            return {
                "backend": self._backend,
                "persistent": self._backend == "postgres" or not IS_VERCEL,
                "likes": likes_map,
                "liked_by_me": liked_by_me,
                "comments_count": comments_map,
            }
        finally:
            conn.close()

    # ------------------------------------------------------------------
    # Ward Watch Civic Action Submissions
    # ------------------------------------------------------------------
    def add_ward_submission(
        self, name: str, email: str, ward: str, role: str, note: str, submitted_at: str
    ) -> None:
        self.ensure_initialized()
        ph = self._ph()
        with self._lock:
            conn = self._connect()
            try:
                cur = conn.cursor()
                cur.execute(
                    f"""
                    INSERT INTO ward_submissions (name, email, ward, role, note, submitted_at)
                    VALUES ({ph}, {ph}, {ph}, {ph}, {ph}, {ph})
                    """,
                    (name, email, ward, role, note, submitted_at),
                )
                conn.commit()
            finally:
                conn.close()

    # ------------------------------------------------------------------
    # Status / Diagnostics
    # ------------------------------------------------------------------
    def get_status(self) -> Dict[str, Any]:
        self.ensure_initialized()
        conn = self._connect()
        try:
            cur = conn.cursor()
            cur.execute("SELECT COUNT(*) FROM articles_index")
            indexed = int(cur.fetchone()[0])
            cur.execute("SELECT COUNT(*) FROM article_likes")
            likes = int(cur.fetchone()[0])
            cur.execute("SELECT COUNT(*) FROM article_comments")
            comments = int(cur.fetchone()[0])
            return {
                "backend": self._backend,
                "persistent_cloud_db": self._backend == "postgres",
                "indexed_articles": indexed,
                "total_likes": likes,
                "total_comments": comments,
                "note": self._init_error,
            }
        finally:
            conn.close()


db_manager = DatabaseManager()
