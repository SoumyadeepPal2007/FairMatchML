from fastapi import APIRouter, HTTPException, status

from app.schemas.explain import (
    EvidenceItemSchema,
    ExplainResponse,
    ScoreBreakdownSchema,
)
from app.services.analysis_store import analysis_store
from app.services.explainer import build_match_explanation

router = APIRouter()


@router.get(
    "/{analysis_id}",
    response_model=ExplainResponse,
    summary="Explain Match Score",
)
async def explain_match(analysis_id: str) -> ExplainResponse:
    """Return score breakdown, evidence, and explanations for a stored analysis."""
    stored = analysis_store.get(analysis_id)
    if not stored:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found or has expired.",
        )

    explanation = build_match_explanation(stored)
    b = explanation.breakdown
    return ExplainResponse(
        analysis_id=explanation.analysis_id,
        breakdown=ScoreBreakdownSchema(
            overall_score=b.overall_score,
            text_similarity=b.text_similarity,
            skill_coverage=b.skill_coverage,
            required_skill_coverage=b.required_skill_coverage,
            preferred_skill_coverage=b.preferred_skill_coverage,
            tfidf_weight=b.tfidf_weight,
            skill_weight=b.skill_weight,
            text_similarity_contribution=b.text_similarity_contribution,
            skill_coverage_contribution=b.skill_coverage_contribution,
        ),
        strongest_areas=explanation.strongest_areas,
        major_gaps=explanation.major_gaps,
        evidence=[
            EvidenceItemSchema(
                skill=e.skill,
                category=e.category,
                evidence=e.evidence,
                section=e.section,
            )
            for e in explanation.evidence
        ],
        summary=explanation.summary,
    )
