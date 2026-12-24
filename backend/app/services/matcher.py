import logging
import re
from dataclasses import dataclass

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.services.skill_extractor import ExtractedSkill, extract_skills
from app.services.trained_model import predict_match

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class MatchResult:
    """Explainable matching result combining TF-IDF and skill coverage."""

    overall_score: float
    text_similarity: float
    skill_coverage: float
    required_skill_coverage: float
    preferred_skill_coverage: float
    matched_skills: list[str]
    missing_skills: list[str]
    missing_required_skills: list[str]
    missing_preferred_skills: list[str]
    resume_skills: list[ExtractedSkill]
    required_skills: list[ExtractedSkill]
    preferred_skills: list[ExtractedSkill]
    predicted_class: int | None = None
    predicted_label: str | None = None
    confidence: float | None = None
    probabilities: dict[str, float] | None = None
    semantic_similarity: float | None = None
    semantic_model_used: bool = False
    classifier_used: bool = False
    classifier_skipped: bool = False
    classifier_status: str = "skipped"


def compute_tfidf_similarity(resume_text: str, job_text: str) -> float:
    """Compute TF-IDF cosine similarity between two texts in [0.0, 1.0]."""
    if not resume_text or not resume_text.strip() or not job_text or not job_text.strip():
        return 0.0

    try:
        vectorizer = TfidfVectorizer(stop_words="english")
        matrix = vectorizer.fit_transform([resume_text, job_text])
        score = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
        return max(0.0, min(1.0, round(score, 4)))
    except ValueError:
        return 0.0


def _compute_coverage(
    resume_skill_names: set[str],
    target_skills: list[ExtractedSkill],
) -> tuple[float, list[str], list[str]]:
    """Return (coverage_ratio, matched_names, missing_names) for a skill list."""
    if not target_skills:
        return 1.0, [], []

    target_names = [s.name for s in target_skills]
    matched = [name for name in target_names if name in resume_skill_names]
    missing = [name for name in target_names if name not in resume_skill_names]
    coverage = len(matched) / len(target_names)
    return round(coverage, 4), matched, missing


_PREFERRED_HEADING_RE = re.compile(
    r"(?im)^[ \t]*(?:preferred(?:\s+(?:skills|qualifications|requirements))?|"
    r"nice\s+to\s+have|bonus(?:\s+(?:skills|qualifications))?|optional(?:\s+skills)?)\s*:?\s*$"
)


def _split_required_preferred_sections(job_text: str) -> tuple[str, str]:
    """Split job_text into (required_text, preferred_text) if a preferred heading is present."""
    match = _PREFERRED_HEADING_RE.search(job_text)
    if not match:
        return job_text, ""
    required_part = job_text[: match.start()].strip()
    preferred_part = job_text[match.end() :].strip()
    return (required_part or job_text), preferred_part


def match_resume_to_job(
    resume_text: str,
    job_text: str,
    preferred_job_text: str = "",
    tfidf_weight: float = 0.4,
    skill_weight: float = 0.6,
    required_skill_weight: float = 0.75,
    preferred_skill_weight: float = 0.25,
    enable_semantic_matching: bool = False,
    enable_ml_classifier: bool = True,
) -> MatchResult:
    """Run skill extraction, TF-IDF similarity, and hybrid scoring."""
    effective_job_text = job_text
    effective_preferred_text = preferred_job_text
    if not effective_preferred_text or not effective_preferred_text.strip():
        effective_job_text, effective_preferred_text = _split_required_preferred_sections(job_text)

    resume_skills = extract_skills(resume_text)
    required_skills = extract_skills(effective_job_text)
    preferred_skills = extract_skills(effective_preferred_text)

    resume_names = {s.name for s in resume_skills}
    req_cov, req_matched, req_missing = _compute_coverage(resume_names, required_skills)
    pref_cov, pref_matched, pref_missing = _compute_coverage(resume_names, preferred_skills)

    if required_skills and preferred_skills:
        total_w = required_skill_weight + preferred_skill_weight
        w_req = required_skill_weight / total_w if total_w > 0 else 0.75
        w_pref = preferred_skill_weight / total_w if total_w > 0 else 0.25
        skill_coverage = round(w_req * req_cov + w_pref * pref_cov, 4)
    elif required_skills:
        skill_coverage = req_cov
    elif preferred_skills:
        skill_coverage = pref_cov
    else:
        skill_coverage = 0.0

    combined_job_text = f"{job_text}\n{preferred_job_text}".strip()
    text_similarity = compute_tfidf_similarity(resume_text, combined_job_text)

    total_score_weight = tfidf_weight + skill_weight
    w_tfidf = tfidf_weight / total_score_weight if total_score_weight > 0 else 0.4
    w_skill = skill_weight / total_score_weight if total_score_weight > 0 else 0.6

    raw_score = (w_tfidf * text_similarity + w_skill * skill_coverage) * 100.0
    overall_score = max(0.0, min(100.0, round(raw_score, 2)))

    matched_all = sorted(set(req_matched) | set(pref_matched), key=str.lower)
    missing_all = sorted(set(req_missing) | set(pref_missing), key=str.lower)

    # Semantic matching is disabled by default for 512 MB RAM safety;
    # if enabled without an available ONNX model, gracefully fall back to None.
    semantic_similarity: float | None = None
    semantic_model_used = False
    if enable_semantic_matching:
        semantic_similarity = None
        semantic_model_used = False

    predicted_class: int | None = None
    predicted_label: str | None = None
    confidence: float | None = None
    probabilities: dict[str, float] | None = None
    classifier_used = False
    classifier_skipped = True
    classifier_status = "skipped"
    if enable_ml_classifier:
        try:
            ml_prediction = predict_match(resume_text, combined_job_text)
            predicted_class = ml_prediction["predicted_class"]
            predicted_label = ml_prediction["predicted_label"]
            confidence = ml_prediction["confidence"]
            probabilities = ml_prediction["probabilities"]
            classifier_used = True
            classifier_skipped = False
            classifier_status = "used"
        except (ValueError, FileNotFoundError, OSError, RuntimeError, MemoryError) as exc:
            logger.warning("ML classifier inference skipped due to error: %s", exc)
            classifier_status = f"skipped ({type(exc).__name__})"

    return MatchResult(
        overall_score=overall_score,
        text_similarity=text_similarity,
        skill_coverage=skill_coverage,
        required_skill_coverage=req_cov,
        preferred_skill_coverage=pref_cov,
        matched_skills=matched_all,
        missing_skills=missing_all,
        missing_required_skills=req_missing,
        missing_preferred_skills=pref_missing,
        resume_skills=resume_skills,
        required_skills=required_skills,
        preferred_skills=preferred_skills,
        predicted_class=predicted_class,
        predicted_label=predicted_label,
        confidence=confidence,
        probabilities=probabilities,
        semantic_similarity=semantic_similarity,
        semantic_model_used=semantic_model_used,
        classifier_used=classifier_used,
        classifier_skipped=classifier_skipped,
        classifier_status=classifier_status,
    )
