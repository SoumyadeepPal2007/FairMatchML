import re
import time
import uuid
from dataclasses import dataclass

import bcrypt
import jwt

from app.core.database import get_connection, init_db


@dataclass
class UserRecord:
    """In-memory registered user record (ephemeral; lost on restart)."""

    user_id: str
    name: str
    email: str
    password_hash: str


@dataclass(frozen=True)
class TokenPayload:
    """Decoded JWT payload."""

    sub: str
    email: str
    name: str
    role: str  # "authenticated" | "demo"
    jti: str
    exp: int


class InMemoryAuthStore:
    """SQLite-backed store for users and revoked JWT IDs (preserves legacy class name)."""

    def __init__(self, db_path: str | None = None) -> None:
        self._db_path = db_path
        init_db(self._db_path)

    def clear(self) -> None:
        init_db(self._db_path)
        with get_connection(self._db_path) as conn:
            conn.execute("DELETE FROM users")
            conn.execute("DELETE FROM revoked_tokens")
            conn.commit()

    def get_user(self, email: str) -> UserRecord | None:
        init_db(self._db_path)
        normalized = email.strip().lower()
        with get_connection(self._db_path) as conn:
            row = conn.execute(
                "SELECT user_id, name, email, password_hash FROM users WHERE email = ?",
                (normalized,),
            ).fetchone()
        if not row:
            return None
        return UserRecord(
            user_id=row["user_id"],
            name=row["name"],
            email=row["email"],
            password_hash=row["password_hash"],
        )

    def create_user(self, name: str, email: str, password: str) -> UserRecord:
        init_db(self._db_path)
        normalized_email = email.strip().lower()
        if self.get_user(normalized_email) is not None:
            raise ValueError("An account with this email already exists.")

        password_hash = bcrypt.hashpw(
            password.encode("utf-8"), bcrypt.gensalt()
        ).decode("utf-8")
        user = UserRecord(
            user_id=str(uuid.uuid4()),
            name=name.strip(),
            email=normalized_email,
            password_hash=password_hash,
        )
        with get_connection(self._db_path) as conn:
            conn.execute(
                "INSERT INTO users (user_id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
                (user.user_id, user.name, user.email, user.password_hash, time.time()),
            )
            conn.commit()
        return user

    def authenticate_user(self, email: str, password: str) -> UserRecord | None:
        user = self.get_user(email.strip().lower())
        if not user:
            return None
        if not bcrypt.checkpw(
            password.encode("utf-8"), user.password_hash.encode("utf-8")
        ):
            return None
        return user

    def revoke_token(self, jti: str) -> None:
        init_db(self._db_path)
        with get_connection(self._db_path) as conn:
            conn.execute(
                "INSERT INTO revoked_tokens (jti, revoked_at) VALUES (?, ?) ON CONFLICT (jti) DO NOTHING",
                (jti, time.time()),
            )
            conn.commit()

    def is_revoked(self, jti: str) -> bool:
        init_db(self._db_path)
        with get_connection(self._db_path) as conn:
            row = conn.execute(
                "SELECT 1 FROM revoked_tokens WHERE jti = ?",
                (jti,),
            ).fetchone()
        return row is not None


auth_store = InMemoryAuthStore()


def validate_password_strength(password: str) -> str:
    """Require at least 8 characters with at least one letter and one digit."""
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise ValueError("Password must contain at least one letter and one number.")
    return password


def create_access_token(
    *,
    user_id: str,
    email: str,
    name: str,
    role: str,
    secret_key: str,
    algorithm: str,
    expire_minutes: int,
) -> str:
    """Create a signed JWT access token."""
    now = int(time.time())
    payload = {
        "sub": user_id,
        "email": email,
        "name": name,
        "role": role,
        "jti": str(uuid.uuid4()),
        "iat": now,
        "exp": now + (expire_minutes * 60),
    }
    return jwt.encode(payload, secret_key, algorithm=algorithm)


def decode_access_token(
    token: str,
    *,
    secret_key: str,
    algorithm: str,
) -> TokenPayload:
    """Decode and validate a JWT access token, checking revocation."""
    try:
        raw = jwt.decode(token, secret_key, algorithms=[algorithm])
    except jwt.ExpiredSignatureError as exc:
        raise ValueError("Token has expired.") from exc
    except jwt.InvalidTokenError as exc:
        raise ValueError("Invalid authentication token.") from exc

    jti = str(raw.get("jti", ""))
    if not jti or auth_store.is_revoked(jti):
        raise ValueError("Token has been revoked.")

    return TokenPayload(
        sub=str(raw["sub"]),
        email=str(raw["email"]),
        name=str(raw["name"]),
        role=str(raw["role"]),
        jti=jti,
        exp=int(raw["exp"]),
    )
