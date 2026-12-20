from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.security import get_current_user, reject_demo_user
from app.services.analysis_store import analysis_store
from app.services.auth_service import TokenPayload

router = APIRouter()


class DashboardStatsResponse(BaseModel):
    """User-specific dashboard summary metrics."""

    total_analyses: int
    average_match_score: float
    skills_identified: int
    open_skill_gaps: int


@router.get(
    "",
    response_model=DashboardStatsResponse,
    summary="Get User Dashboard Statistics",
)
async def get_dashboard_stats(
    current_user: TokenPayload = Depends(get_current_user),
    _: TokenPayload | None = Depends(reject_demo_user),
) -> DashboardStatsResponse:
    """Compute dashboard statistics from the authenticated user's stored analyses."""
    records = analysis_store.list_by_user(current_user.sub, newest_first=True)
    if not records:
        return DashboardStatsResponse(
            total_analyses=0,
            average_match_score=0.0,
            skills_identified=0,
            open_skill_gaps=0,
        )

    total = len(records)
    avg_score = round(sum(r.match_result.overall_score for r in records) / total, 2)
    distinct_matched = {s for r in records for s in r.match_result.matched_skills}
    distinct_missing = {s for r in records for s in r.match_result.missing_skills}

    return DashboardStatsResponse(
        total_analyses=total,
        average_match_score=avg_score,
        skills_identified=len(distinct_matched),
        open_skill_gaps=len(distinct_missing),
    )
