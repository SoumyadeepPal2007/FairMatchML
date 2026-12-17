from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import reject_demo_user
from app.schemas.skill_gap import (
    LearningRecommendationSchema,
    SkillGapItemSchema,
    SkillGapResponse,
)
from app.services.analysis_store import analysis_store
from app.services.auth_service import TokenPayload
from app.services.skill_gap_analyzer import analyze_skill_gaps

router = APIRouter()


@router.get(
    "/{analysis_id}",
    response_model=SkillGapResponse,
    summary="Analyze Skill Gaps",
)
async def get_skill_gaps(
    analysis_id: str,
    current_user: TokenPayload | None = Depends(reject_demo_user),
) -> SkillGapResponse:
    """Return missing skills, strengths, priorities, and learning guidance."""
    stored = analysis_store.get(analysis_id)
    if not stored:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found or has expired.",
        )
    if stored.user_id and (not current_user or current_user.sub != stored.user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this analysis.",
        )

    analysis = analyze_skill_gaps(stored)
    return SkillGapResponse(
        analysis_id=analysis.analysis_id,
        strengths=analysis.strengths,
        missing_required=[
            SkillGapItemSchema(
                skill=g.skill,
                category=g.category,
                importance=g.importance,
                priority=g.priority,
            )
            for g in analysis.missing_required
        ],
        missing_preferred=[
            SkillGapItemSchema(
                skill=g.skill,
                category=g.category,
                importance=g.importance,
                priority=g.priority,
            )
            for g in analysis.missing_preferred
        ],
        categorized_gaps=analysis.categorized_gaps,
        recommendations=[
            LearningRecommendationSchema(
                skill=r.skill,
                priority=r.priority,
                topics=r.topics,
                suggested_exercise=r.suggested_exercise,
            )
            for r in analysis.recommendations
        ],
        guidance_note=analysis.guidance_note,
    )
