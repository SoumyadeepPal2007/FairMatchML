import json
import time
import uuid
from dataclasses import asdict, dataclass, field

from app.core.database import get_connection, init_db
from app.services.matcher import MatchResult
from app.services.skill_extractor import ExtractedSkill


@dataclass
class StoredAnalysis:
    """Persistent record of a match analysis with TTL and optional user ownership."""

    analysis_id: str
    match_result: MatchResult
    tfidf_weight: float
    skill_weight: float
    required_skill_weight: float
    preferred_skill_weight: float
    resume_sections: dict[str, str] = field(default_factory=dict)
    expires_at: float = 0.0
    user_id: str | None = None
    created_at: float = 0.0


def _serialize_analysis(record: StoredAnalysis) -> str:
    data = asdict(record)
    return json.dumps(data)


def _deserialize_analysis(payload_json: str) -> StoredAnalysis:
    data = json.loads(payload_json)
    mr_data = data["match_result"]
    mr_data["resume_skills"] = [ExtractedSkill(**s) for s in mr_data.get("resume_skills", [])]
    mr_data["required_skills"] = [ExtractedSkill(**s) for s in mr_data.get("required_skills", [])]
    mr_data["preferred_skills"] = [ExtractedSkill(**s) for s in mr_data.get("preferred_skills", [])]
    data["match_result"] = MatchResult(**mr_data)
    return StoredAnalysis(**data)


class InMemoryAnalysisStore:
    """SQLite-backed, TTL-expiring store for match analyses (preserves legacy class name)."""

    def __init__(self, ttl_seconds: int = 1800, max_entries: int = 100, db_path: str | None = None) -> None:
        self._ttl_seconds = ttl_seconds
        self._max_entries = max_entries
        self._db_path = db_path
        init_db(self._db_path)

    def _purge_expired(self) -> None:
        now = time.time()
        with get_connection(self._db_path) as conn:
            # Only expire anonymous/ephemeral analyses; authenticated user history is permanent.
            conn.execute(
                "DELETE FROM analyses WHERE user_id IS NULL AND expires_at <= ?",
                (now,),
            )
            conn.commit()

    def save(self, record: StoredAnalysis) -> str:
        """Store an analysis and return its analysis_id."""
        init_db(self._db_path)
        self._purge_expired()
        now = time.time()
        with get_connection(self._db_path) as conn:
            if record.user_id is None:
                count_row = conn.execute(
                    "SELECT COUNT(*) AS cnt FROM analyses WHERE user_id IS NULL"
                ).fetchone()
                if count_row and count_row["cnt"] >= self._max_entries:
                    oldest = conn.execute(
                        "SELECT analysis_id FROM analyses WHERE user_id IS NULL ORDER BY expires_at ASC LIMIT 1"
                    ).fetchone()
                    if oldest:
                        conn.execute("DELETE FROM analyses WHERE analysis_id = ?", (oldest["analysis_id"],))

            analysis_id = record.analysis_id or str(uuid.uuid4())
            record.analysis_id = analysis_id
            record.created_at = record.created_at or now
            record.expires_at = now + self._ttl_seconds
            payload_json = _serialize_analysis(record)
            conn.execute(
                """
                INSERT INTO analyses (analysis_id, user_id, payload_json, expires_at, created_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT (analysis_id) DO UPDATE SET
                    user_id = EXCLUDED.user_id,
                    payload_json = EXCLUDED.payload_json,
                    expires_at = EXCLUDED.expires_at,
                    created_at = EXCLUDED.created_at
                """,
                (analysis_id, record.user_id, payload_json, record.expires_at, record.created_at),
            )
            conn.commit()
        return analysis_id

    def get(self, analysis_id: str) -> StoredAnalysis | None:
        """Retrieve a non-expired analysis by ID, or None if missing/expired."""
        init_db(self._db_path)
        self._purge_expired()
        with get_connection(self._db_path) as conn:
            row = conn.execute(
                "SELECT payload_json FROM analyses WHERE analysis_id = ?",
                (analysis_id,),
            ).fetchone()
        if not row:
            return None
        return _deserialize_analysis(row["payload_json"])

    def list_by_user(self, user_id: str, newest_first: bool = True) -> list[StoredAnalysis]:
        """Return all non-expired analyses owned by user_id."""
        init_db(self._db_path)
        self._purge_expired()
        order = "DESC" if newest_first else "ASC"
        with get_connection(self._db_path) as conn:
            rows = conn.execute(
                f"SELECT payload_json FROM analyses WHERE user_id = ? ORDER BY COALESCE(created_at, expires_at) {order}",
                (user_id,),
            ).fetchall()
        return [_deserialize_analysis(row["payload_json"]) for row in rows]

    def delete(self, analysis_id: str) -> bool:
        """Delete an analysis by ID."""
        init_db(self._db_path)
        with get_connection(self._db_path) as conn:
            cur = conn.execute("DELETE FROM analyses WHERE analysis_id = ?", (analysis_id,))
            conn.commit()
            return cur.rowcount > 0


analysis_store = InMemoryAnalysisStore()
