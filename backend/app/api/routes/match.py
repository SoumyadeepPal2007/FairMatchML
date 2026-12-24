from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.security import reject_demo_user
from app.schemas.match import ExtractedSkillSchema, MatchRequest, MatchResponse
from app.services.analysis_store import StoredAnalysis, analysis_store
from app.services.matcher import match_resume_to_job
from app.services.resume_parser import detect_resume_sections
from app.services.text_extractor import normalize_text

router = APIRouter()


@router.post(
    "",
    response_model=MatchResponse,
    summary="Match Resume to Job Description",
)
async def match_documents(
    payload: MatchRequest,
    settings: Settings = Depends(get_settings),
    current_user: object = Depends(reject_demo_user),
) -> MatchResponse:
    """Extract skills and compute an explainable hybrid match score."""
    cleaned_resume = normalize_text(payload.resume_text)
    cleaned_job = normalize_text(payload.job_text)
    cleaned_preferred = normalize_text(payload.preferred_job_text)

    result = match_resume_to_job(
        resume_text=cleaned_resume,
        job_text=cleaned_job,
        preferred_job_text=cleaned_preferred,
        tfidf_weight=settings.tfidf_weight,
        skill_weight=settings.skill_weight,
        required_skill_weight=settings.required_skill_weight,
        preferred_skill_weight=settings.preferred_skill_weight,
        enable_semantic_matching=settings.enable_semantic_matching,
        enable_ml_classifier=settings.enable_ml_classifier,
    )

    resume_sections = detect_resume_sections(cleaned_resume)
    analysis_id = analysis_store.save(
        StoredAnalysis(
            analysis_id="",
            match_result=result,
            tfidf_weight=settings.tfidf_weight,
            skill_weight=settings.skill_weight,
            required_skill_weight=settings.required_skill_weight,
            preferred_skill_weight=settings.preferred_skill_weight,
            resume_sections=resume_sections,
            user_id=getattr(current_user, "sub", None),
        )
    )

    return MatchResponse(
        analysis_id=analysis_id,
        overall_score=result.overall_score,
        text_similarity=result.text_similarity,
        skill_coverage=result.skill_coverage,
        required_skill_coverage=result.required_skill_coverage,
        preferred_skill_coverage=result.preferred_skill_coverage,
        matched_skills=result.matched_skills,
        missing_skills=result.missing_skills,
        missing_required_skills=result.missing_required_skills,
        missing_preferred_skills=result.missing_preferred_skills,
        predicted_class=result.predicted_class,
        predicted_label=result.predicted_label,
        confidence=result.confidence,
        probabilities=result.probabilities or {},
        resume_skills=[
            ExtractedSkillSchema(
                name=s.name,
                category=s.category,
                confidence=s.confidence,
                evidence=s.evidence,
            )
            for s in result.resume_skills
        ],
        semantic_similarity=result.semantic_similarity,
        semantic_model_used=result.semantic_model_used,
        classifier_used=result.classifier_used,
        classifier_skipped=result.classifier_skipped,
        classifier_status=result.classifier_status,
    )
