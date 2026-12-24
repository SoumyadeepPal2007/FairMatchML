import logging
import os
import sqlite3
import sys
from pathlib import Path
from typing import Any

from app.core.config import get_settings

logger = logging.getLogger(__name__)
_initialized_targets: set[str] = set()


class _PostgresConnectionWrapper:
    """Thin wrapper around psycopg.Connection providing sqlite3-compatible execute(?) semantics."""

    def __init__(self, conn: Any) -> None:
        self._conn = conn

    def execute(self, sql: str, params: tuple[Any, ...] | list[Any] = ()) -> Any:
        pg_sql = sql.replace("?", "%s")
        return self._conn.execute(pg_sql, params)

    def commit(self) -> None:
        self._conn.commit()

    def rollback(self) -> None:
        self._conn.rollback()

    def close(self) -> None:
        self._conn.close()

    def __enter__(self) -> "_PostgresConnectionWrapper":
        self._conn.__enter__()
        return self

    def __exit__(self, exc_type: Any, exc_val: Any, exc_tb: Any) -> Any:
        return self._conn.__exit__(exc_type, exc_val, exc_tb)


def _get_database_url() -> str:
    if "pytest" in sys.modules:
        return ""
    return os.getenv("DATABASE_URL", "").strip()


def _is_production_runtime() -> bool:
    return (
        get_settings().environment.lower() == "production"
        or os.getenv("RENDER", "").lower() == "true"
    )


def get_database_backend_type() -> str:
    """Return 'postgresql' when DATABASE_URL is configured, otherwise 'sqlite'."""
    return "postgresql" if _get_database_url() else "sqlite"


def get_connection(db_path: str | None = None) -> Any:
    """Return a PostgreSQL connection when DATABASE_URL is configured, otherwise SQLite (non-production only)."""
    database_url = _get_database_url()
    if database_url and db_path is None:
        import psycopg
        from psycopg.rows import dict_row

        kwargs: dict[str, Any] = {
            "row_factory": dict_row,
            "connect_timeout": 10,
        }
        if "sslmode=" not in database_url:
            kwargs["sslmode"] = "require"
        try:
            conn = psycopg.connect(database_url, **kwargs)
        except Exception as exc:
            logger.error("PostgreSQL connection failed (%s)", type(exc).__name__)
            raise
        return _PostgresConnectionWrapper(conn)

    if db_path is None and "pytest" not in sys.modules and _is_production_runtime():
        logger.error("DATABASE_URL is not configured in production; refusing SQLite fallback.")
        raise RuntimeError("DATABASE_URL is not configured for production.")

    resolved_path = db_path or get_settings().database_path
    if resolved_path != ":memory:":
        Path(resolved_path).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(resolved_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: str | None = None) -> None:
    """Initialize tables for users, revoked tokens, analyses, profiles, and preferences."""
    database_url = _get_database_url()
    target_key = "postgres" if (database_url and db_path is None) else (db_path or get_settings().database_path)
    if target_key != ":memory:" and target_key in _initialized_targets:
        return

    with get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at DOUBLE PRECISION NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS revoked_tokens (
                jti TEXT PRIMARY KEY,
                revoked_at DOUBLE PRECISION NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                analysis_id TEXT PRIMARY KEY,
                user_id TEXT,
                payload_json TEXT NOT NULL,
                expires_at DOUBLE PRECISION NOT NULL,
                created_at DOUBLE PRECISION NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS user_profiles (
                user_id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL DEFAULT '',
                email TEXT NOT NULL DEFAULT '',
                headline TEXT NOT NULL DEFAULT '',
                location TEXT NOT NULL DEFAULT '',
                about TEXT NOT NULL DEFAULT '',
                "current_role" TEXT NOT NULL DEFAULT '',
                target_role TEXT NOT NULL DEFAULT '',
                skills_json TEXT NOT NULL DEFAULT '[]',
                open_to_work INTEGER NOT NULL DEFAULT 1,
                website_url TEXT NOT NULL DEFAULT '',
                linkedin_url TEXT NOT NULL DEFAULT '',
                avatar_id TEXT NOT NULL DEFAULT 'avatar-1',
                updated_at DOUBLE PRECISION NOT NULL
            )
            """
        )
        if isinstance(conn, sqlite3.Connection):
            cols = {r[1] for r in conn.execute("PRAGMA table_info(analyses)").fetchall()}
            if "created_at" not in cols:
                conn.execute("ALTER TABLE analyses ADD COLUMN created_at REAL NOT NULL DEFAULT 0")
            pcols = {r[1] for r in conn.execute("PRAGMA table_info(user_profiles)").fetchall()}
            if pcols and "email" not in pcols:
                conn.execute("ALTER TABLE user_profiles ADD COLUMN email TEXT NOT NULL DEFAULT ''")
        else:
            conn.execute("ALTER TABLE analyses ADD COLUMN IF NOT EXISTS created_at DOUBLE PRECISION NOT NULL DEFAULT 0")
            conn.execute("ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT ''")
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_analyses_user_created
            ON analyses (user_id, created_at DESC)
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS user_preferences (
                user_id TEXT PRIMARY KEY,
                theme TEXT NOT NULL DEFAULT 'system',
                explanations_enabled INTEGER NOT NULL DEFAULT 1,
                updated_at DOUBLE PRECISION NOT NULL
            )
            """
        )
    if target_key != ":memory:":
        _initialized_targets.add(target_key)
