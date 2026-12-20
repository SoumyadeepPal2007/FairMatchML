from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel

from app.core.security import get_current_user, reject_demo_user
from app.services.analysis_store import analysis_store
from app.services.auth_service import TokenPayload

router = APIRouter()


class HistoryItemSchema(BaseModel):
    """Summary of a user's stored match analysis."""

    analysis_id: str
    overall_score: float
    predicted_class: int | None = None
    predicted_label: str | None = None
    confidence: float | None = None
    matched_skills: list[str]
    missing_skills: list[str]
    expires_at: float
    created_at: float = 0.0


class HistoryListResponse(BaseModel):
    """List of analyses belonging to the authenticated user."""

    items: list[HistoryItemSchema]
    total: int


@router.get(
    "",
    response_model=HistoryListResponse,
    summary="List User Analysis History",
)
async def list_history(
    sort: str = Query(default="newest", pattern="^(newest|oldest)$"),
    current_user: TokenPayload = Depends(get_current_user),
    _: TokenPayload | None = Depends(reject_demo_user),
) -> HistoryListResponse:
    """Return all analyses belonging to the authenticated user."""
    records = analysis_store.list_by_user(
        current_user.sub,
        newest_first=(sort == "newest"),
    )
    items = [
        HistoryItemSchema(
            analysis_id=r.analysis_id,
            overall_score=r.match_result.overall_score,
            predicted_class=r.match_result.predicted_class,
            predicted_label=r.match_result.predicted_label,
            confidence=r.match_result.confidence,
            matched_skills=r.match_result.matched_skills,
            missing_skills=r.match_result.missing_skills,
            expires_at=r.expires_at,
            created_at=r.created_at,
        )
        for r in records
    ]
    return HistoryListResponse(items=items, total=len(items))


@router.get(
    "/{analysis_id}",
    response_model=HistoryItemSchema,
    summary="Get Single User Analysis",
)
async def get_history_item(
    analysis_id: str,
    current_user: TokenPayload = Depends(get_current_user),
    _: TokenPayload | None = Depends(reject_demo_user),
) -> HistoryItemSchema:
    """Return a single analysis owned by the authenticated user."""
    stored = analysis_store.get(analysis_id)
    if not stored:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found.",
        )
    if stored.user_id != current_user.sub:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this analysis.",
        )
    return HistoryItemSchema(
        analysis_id=stored.analysis_id,
        overall_score=stored.match_result.overall_score,
        predicted_class=stored.match_result.predicted_class,
        predicted_label=stored.match_result.predicted_label,
        confidence=stored.match_result.confidence,
        matched_skills=stored.match_result.matched_skills,
        missing_skills=stored.match_result.missing_skills,
        expires_at=stored.expires_at,
        created_at=stored.created_at,
    )


@router.delete(
    "/{analysis_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete User Analysis",
)
async def delete_history_item(
    analysis_id: str,
    current_user: TokenPayload = Depends(get_current_user),
    _: TokenPayload | None = Depends(reject_demo_user),
) -> dict[str, str]:
    """Delete an analysis owned by the authenticated user."""
    stored = analysis_store.get(analysis_id)
    if not stored:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found or has expired.",
        )
    if stored.user_id != current_user.sub:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this analysis.",
        )
    analysis_store.delete(analysis_id)
    return {"status": "deleted", "analysis_id": analysis_id}
