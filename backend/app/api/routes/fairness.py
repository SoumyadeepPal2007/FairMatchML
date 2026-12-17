from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.security import reject_demo_user
from app.schemas.fairness import (
    FairnessAuditRequest,
    FairnessAuditResponse,
    StatisticalSummarySchema,
    VariantResultSchema,
)
from app.services.fairness_audit import run_fairness_audit
from app.services.text_extractor import normalize_text

router = APIRouter()


@router.post(
    "",
    response_model=FairnessAuditResponse,
    summary="Run Counterfactual Fairness Audit",
)
async def fairness_audit(
    payload: FairnessAuditRequest,
    settings: Settings = Depends(get_settings),
    _: object = Depends(reject_demo_user),
) -> FairnessAuditResponse:
    """Run controlled counterfactual tests on demographic-related cues."""
    report = run_fairness_audit(
        resume_text=normalize_text(payload.resume_text),
        job_text=normalize_text(payload.job_text),
        preferred_job_text=normalize_text(payload.preferred_job_text),
        attributes=payload.attributes,
        settings=settings,
        model_type=payload.model_type,
    )
    s = report.statistics
    return FairnessAuditResponse(
        baseline_score=report.baseline_score,
        model_type=payload.model_type,
        evaluation_mode="real",
        attributes_tested=report.attributes_tested,
        variants=[
            VariantResultSchema(
                attribute=v.attribute,
                variant_label=v.variant_label,
                baseline_score=v.baseline_score,
                counterfactual_score=v.counterfactual_score,
                absolute_difference=v.absolute_difference,
                percentage_difference=v.percentage_difference,
                baseline_predicted_label=v.baseline_predicted_label,
                counterfactual_predicted_label=v.counterfactual_predicted_label,
            )
            for v in report.variants
        ],
        statistics=StatisticalSummarySchema(
            sample_size=s.sample_size,
            mean_difference=s.mean_difference,
            median_difference=s.median_difference,
            std_dev=s.std_dev,
            effect_size=s.effect_size,
            ci_95_low=s.ci_95_low,
            ci_95_high=s.ci_95_high,
            p_value=s.p_value,
            note=s.note,
        ),
        interpretation=report.interpretation,
        limitations=report.limitations,
    )
