from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.models import (
    MethodEvaluationSchema,
    ModelInfoItemSchema,
    ModelsInfoResponse,
    ModelsMetricsResponse,
    SkillExtractionMetricsSchema,
)
from app.services.model_evaluator import (
    compute_skill_extraction_metrics,
    evaluate_matching_methods,
)

router = APIRouter()


@router.get(
    "",
    response_model=ModelsInfoResponse,
    summary="Get Matching Models Information",
)
async def get_models_info(
    settings: Settings = Depends(get_settings),
) -> ModelsInfoResponse:
    """Return implemented matching methods, model status, and configuration."""
    return ModelsInfoResponse(
        models=[
            ModelInfoItemSchema(
                name="tfidf_baseline",
                status="active",
                description="scikit-learn TfidfVectorizer with cosine similarity",
            ),
            ModelInfoItemSchema(
                name="skill_extractor",
                status="active",
                description="Curated rule-based skill taxonomy with synonym normalization",
            ),
            ModelInfoItemSchema(
                name="hybrid_matcher",
                status="active",
                description="Weighted combination of TF-IDF similarity and skill coverage",
            ),
            ModelInfoItemSchema(
                name="semantic_minilm",
                status="disabled" if not settings.enable_semantic_matching else "fallback",
                description="Optional Sentence-BERT (disabled by default for 512 MB RAM budget)",
            ),
        ],
        configuration={
            "tfidf_weight": settings.tfidf_weight,
            "skill_weight": settings.skill_weight,
            "required_skill_weight": settings.required_skill_weight,
            "preferred_skill_weight": settings.preferred_skill_weight,
            "enable_semantic_matching": settings.enable_semantic_matching,
        },
    )


@router.get(
    "/metrics",
    response_model=ModelsMetricsResponse,
    summary="Get Model Evaluation Metrics",
)
async def get_models_metrics() -> ModelsMetricsResponse:
    """Return skill extraction and ranking evaluation metrics on local fixtures."""
    skill_metrics = compute_skill_extraction_metrics()
    method_evals = evaluate_matching_methods()
    return ModelsMetricsResponse(
        skill_extraction=SkillExtractionMetricsSchema(
            precision=skill_metrics.precision,
            recall=skill_metrics.recall,
            f1=skill_metrics.f1,
        ),
        matching_methods=[
            MethodEvaluationSchema(
                method=m.method,
                spearman_correlation=m.spearman_correlation,
                ndcg_at_5=m.ndcg_at_5,
                avg_latency_ms=m.avg_latency_ms,
            )
            for m in method_evals
        ],
    )
