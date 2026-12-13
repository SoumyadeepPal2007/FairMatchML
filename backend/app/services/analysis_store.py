import time
import uuid
from dataclasses import dataclass, field

from app.services.matcher import MatchResult


@dataclass
class StoredAnalysis:
    """Ephemeral in-memory record of a match analysis."""

    analysis_id: str
    match_result: MatchResult
    tfidf_weight: float
    skill_weight: float
    required_skill_weight: float
    preferred_skill_weight: float
    resume_sections: dict[str, str] = field(default_factory=dict)
    expires_at: float = 0.0


class InMemoryAnalysisStore:
    """Bounded, TTL-expiring in-memory store for temporary match analyses."""

    def __init__(self, ttl_seconds: int = 1800, max_entries: int = 100) -> None:
        self._ttl_seconds = ttl_seconds
        self._max_entries = max_entries
        self._store: dict[str, StoredAnalysis] = {}

    def _purge_expired(self) -> None:
        now = time.time()
        expired_keys = [
            key for key, item in self._store.items() if item.expires_at <= now
        ]
        for key in expired_keys:
            self._store.pop(key, None)

    def save(self, record: StoredAnalysis) -> str:
        """Store an analysis temporarily and return its analysis_id."""
        self._purge_expired()
        if len(self._store) >= self._max_entries:
            oldest_key = min(
                self._store, key=lambda k: self._store[k].expires_at
            )
            self._store.pop(oldest_key, None)

        analysis_id = record.analysis_id or str(uuid.uuid4())
        record.analysis_id = analysis_id
        record.expires_at = time.time() + self._ttl_seconds
        self._store[analysis_id] = record
        return analysis_id

    def get(self, analysis_id: str) -> StoredAnalysis | None:
        """Retrieve a non-expired analysis by ID, or None if missing/expired."""
        self._purge_expired()
        return self._store.get(analysis_id)

    def delete(self, analysis_id: str) -> bool:
        """Delete an analysis by ID."""
        return self._store.pop(analysis_id, None) is not None


analysis_store = InMemoryAnalysisStore()
