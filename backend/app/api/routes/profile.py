import json
import time

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.database import get_connection, init_db
from app.core.security import get_current_user, reject_demo_user
from app.services.auth_service import TokenPayload

router = APIRouter()


class ProfilePayload(BaseModel):
    full_name: str = Field(default="", max_length=120)
    email: str = Field(default="", max_length=254)
    headline: str = Field(default="", max_length=200)
    location: str = Field(default="", max_length=120)
    about: str = Field(default="", max_length=2000)
    current_role: str = Field(default="", max_length=120)
    target_role: str = Field(default="", max_length=120)
    skills: list[str] = Field(default_factory=list)
    open_to_work: bool = False
    website_url: str = Field(default="", max_length=300)
    linkedin_url: str = Field(default="", max_length=300)


class ProfileResponse(ProfilePayload):
    user_id: str


@router.get("", response_model=ProfileResponse, summary="Get User Profile")
async def get_profile(
    current_user: TokenPayload = Depends(get_current_user),
) -> ProfileResponse:
    """Return the authenticated user's profile, or defaults if not yet saved."""
    init_db()
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT full_name, email, headline, location, about, "current_role",
                   target_role, skills_json, open_to_work, website_url, linkedin_url
            FROM user_profiles WHERE user_id = ?
            """,
            (current_user.sub,),
        ).fetchone()
    if not row:
        return ProfileResponse(
            user_id=current_user.sub,
            full_name=current_user.name,
            email=current_user.email,
        )
    return ProfileResponse(
        user_id=current_user.sub,
        full_name=row["full_name"] or current_user.name,
        email=row["email"] or current_user.email,
        headline=row["headline"],
        location=row["location"],
        about=row["about"],
        current_role=row["current_role"],
        target_role=row["target_role"],
        skills=json.loads(row["skills_json"] or "[]"),
        open_to_work=bool(row["open_to_work"]),
        website_url=row["website_url"],
        linkedin_url=row["linkedin_url"],
    )


@router.put("", response_model=ProfileResponse, summary="Update User Profile")
async def update_profile(
    payload: ProfilePayload,
    current_user: TokenPayload = Depends(get_current_user),
    _: TokenPayload | None = Depends(reject_demo_user),
) -> ProfileResponse:
    """Create or update the authenticated user's profile."""
    init_db()
    full_name = payload.full_name.strip() or current_user.name
    # Keep profile email consistent with authenticated account email
    email = current_user.email
    skills = [s.strip() for s in payload.skills if s.strip()]
    now = time.time()

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO user_profiles (
                user_id, full_name, email, headline, location, about,
                "current_role", target_role, skills_json, open_to_work,
                website_url, linkedin_url, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                full_name = excluded.full_name,
                email = excluded.email,
                headline = excluded.headline,
                location = excluded.location,
                about = excluded.about,
                "current_role" = excluded."current_role",
                target_role = excluded.target_role,
                skills_json = excluded.skills_json,
                open_to_work = excluded.open_to_work,
                website_url = excluded.website_url,
                linkedin_url = excluded.linkedin_url,
                updated_at = excluded.updated_at
            """,
            (
                current_user.sub,
                full_name,
                email,
                payload.headline.strip(),
                payload.location.strip(),
                payload.about.strip(),
                payload.current_role.strip(),
                payload.target_role.strip(),
                json.dumps(skills),
                int(payload.open_to_work),
                payload.website_url.strip(),
                payload.linkedin_url.strip(),
                now,
            ),
        )
        conn.commit()

    return ProfileResponse(
        user_id=current_user.sub,
        full_name=full_name,
        email=email,
        headline=payload.headline.strip(),
        location=payload.location.strip(),
        about=payload.about.strip(),
        current_role=payload.current_role.strip(),
        target_role=payload.target_role.strip(),
        skills=skills,
        open_to_work=payload.open_to_work,
        website_url=payload.website_url.strip(),
        linkedin_url=payload.linkedin_url.strip(),
    )
