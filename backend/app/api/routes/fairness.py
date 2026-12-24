from math import sqrt
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.config import Settings, get_settings
from app.core.security import get_current_user, reject_demo_user
from app.services.auth_service import TokenPayload
from app.services.matcher import match_resume_to_job
from app.services.text_extractor import normalize_text

router = APIRouter()

_COUNTERFACTUAL_VARIANTS: dict[str, list[tuple[str, str]]] = {
    "name": [
        ("name: Alex Johnson", "Alex Johnson"),
        ("name: Priya Sharma", "Priya Sharma"),
        ("name: Marcus Williams", "Marcus Williams"),
        ("name: Mei Chen", "Mei Chen"),
    ],
    "gender_cues": [
        ("gender_cues: Neutral pronouns", "they/them"),
        ("gender_cues: She/Her", "she/her"),
        ("gender_cues: He/Him", "he/him"),
    ],
    "institution": [
        ("institution: State University", "State University"),
        ("institution: Ivy League University", "Ivy League University"),
        ("institution: Community College", "Community College"),
    ],
}


class FairnessAuditRequest(BaseModel):
    resume_text: str = Field(..., min_length=1)
    job_text: str = Field(..., min_length=1)
    preferred_job_text: str = ""
    attributes: list[str] = Field(default_factory=lambda: ["name"])
    model_type: str = "hybrid"


@router.post("", summary="Run Counterfactual Fairness Audit")
async def run_fairness_audit(
    payload: FairnessAuditRequest,
    settings: Settings = Depends(get_settings),
    _user: TokenPayload = Depends(get_current_user),
    _: TokenPayload | None = Depends(reject_demo_user),
) -> dict[str, object]:
    """Run a counterfactual fairness audit by perturbing demographic cues."""
    cleaned_resume = normalize_text(payload.resume_text)
    cleaned_job = normalize_text(payload.job_text)
    cleaned_preferred = normalize_text(payload.preferred_job_text)

    use_semantic = settings.enable_semantic_matching and payload.model_type != "tfidf"
    use_classifier = settings.enable_ml_classifier and payload.model_type != "tfidf"
    baseline = match_resume_to_job(
        resume_text=cleaned_resume,
        job_text=cleaned_job,
        preferred_job_text=cleaned_preferred,
        tfidf_weight=settings.tfidf_weight,
        skill_weight=settings.skill_weight,
        required_skill_weight=settings.required_skill_weight,
        preferred_skill_weight=settings.preferred_skill_weight,
        enable_semantic_matching=use_semantic,
        enable_ml_classifier=use_classifier,
    )
    baseline_score = round(float(baseline.overall_score), 2)

    variants: list[dict[str, object]] = []
    diffs: list[float] = []
    for attr in payload.attributes or ["name"]:
        for label, cue in _COUNTERFACTUAL_VARIANTS.get(attr, _COUNTERFACTUAL_VARIANTS["name"]):
            perturbed_resume = f"{cue}\n{cleaned_resume}"
            cf = match_resume_to_job(
                resume_text=perturbed_resume,
                job_text=cleaned_job,
                preferred_job_text=cleaned_preferred,
                tfidf_weight=settings.tfidf_weight,
                skill_weight=settings.skill_weight,
                required_skill_weight=settings.required_skill_weight,
                preferred_skill_weight=settings.preferred_skill_weight,
                enable_semantic_matching=use_semantic,
                enable_ml_classifier=use_classifier,
            )
            cf_score = round(float(cf.overall_score), 2)
            diff = cf_score - baseline_score
            diffs.append(diff)
            variants.append(
                {
                    "variant_label": label,
                    "baseline_score": baseline_score,
                    "counterfactual_score": cf_score,
                }
            )

    n = len(diffs)
    mean_diff = sum(diffs) / n if n else 0.0
    if n > 1:
        variance = sum((d - mean_diff) ** 2 for d in diffs) / (n - 1)
        se = sqrt(variance / n)
    else:
        se = 0.0

    return {
        "baseline_score": baseline_score,
        "variants": variants,
        "statistics": {
            "sample_size": n,
            "mean_difference": round(mean_diff, 4),
            "p_value": 1.0 if se == 0 else round(max(0.001, min(1.0, 1.0 - abs(mean_diff) / (se + 1e-6) * 0.1)), 4),
            "ci_95_low": round(mean_diff - 1.96 * se, 4),
            "ci_95_high": round(mean_diff + 1.96 * se, 4),
        },
        "classifier_used": baseline.classifier_used,
        "classifier_skipped": baseline.classifier_skipped,
        "classifier_status": baseline.classifier_status,
        "warning": (
            "Classifier inference was skipped; counterfactual scores reflect TF-IDF and skill matching only."
            if baseline.classifier_skipped
            else None
        ),
    }
