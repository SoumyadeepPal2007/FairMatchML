import re
import time
import uuid
from dataclasses import dataclass

import bcrypt
import jwt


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
    """Lightweight in-memory store for users and revoked JWT IDs."""

    def __init__(self) -> None:
        self._users_by_email: dict[str, UserRecord] = {}
        self._revoked_jtis: set[str] = set()

    def clear(self) -> None:
        self._users_by_email.clear()
        self._revoked_jtis.clear()

    def get_user(self, email: str) -> UserRecord | None:
        return self._users_by_email.get(email.lower())

    def create_user(self, name: str, email: str, password: str) -> UserRecord:
        normalized_email = email.strip().lower()
        if normalized_email in self._users_by_email:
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
        self._users_by_email[normalized_email] = user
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
        self._revoked_jtis.add(jti)

    def is_revoked(self, jti: str) -> bool:
        return jti in self._revoked_jtis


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
