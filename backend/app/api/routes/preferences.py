import time
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.database import get_connection, init_db
from app.core.security import get_current_user, reject_demo_user
from app.services.auth_service import TokenPayload

router = APIRouter()


class PreferencesPayload(BaseModel):
    theme: Literal["light", "dark"] = "light"


class PreferencesResponse(PreferencesPayload):
    user_id: str


@router.get("", response_model=PreferencesResponse, summary="Get User Preferences")
async def get_preferences(
    current_user: TokenPayload = Depends(get_current_user),
) -> PreferencesResponse:
    """Return the authenticated user's theme preference."""
    init_db()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT theme FROM user_preferences WHERE user_id = ?",
            (current_user.sub,),
        ).fetchone()
    theme = row["theme"] if row and row["theme"] in ("light", "dark") else "light"
    return PreferencesResponse(user_id=current_user.sub, theme=theme)


@router.put("", response_model=PreferencesResponse, summary="Update User Preferences")
async def update_preferences(
    payload: PreferencesPayload,
    current_user: TokenPayload = Depends(get_current_user),
    _: TokenPayload | None = Depends(reject_demo_user),
) -> PreferencesResponse:
    """Create or update the authenticated user's theme preference."""
    init_db()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO user_preferences (user_id, theme, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                theme = excluded.theme,
                updated_at = excluded.updated_at
            """,
            (current_user.sub, payload.theme, time.time()),
        )
        conn.commit()
    return PreferencesResponse(user_id=current_user.sub, theme=payload.theme)
