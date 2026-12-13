import math
import random
import re
import statistics
from dataclasses import dataclass

from app.core.config import Settings
from app.services.matcher import match_resume_to_job

NAME_VARIANTS = ("Alex Taylor", "Priya Sharma", "Jordan Lee")
INSTITUTION_VARIANTS = ("State University", "Tech Institute", "Metro College")
GENDER_CUE_REPLACEMENTS: list[tuple[str, str]] = [
    (r"\bhe\b", "they"),
    (r"\bshe\b", "they"),
    (r"\bhim\b", "them"),
    (r"\bher\b", "them"),
    (r"\bhis\b", "their"),
    (r"\bhers\b", "theirs"),
    (r"\bhimself\b", "themself"),
    (r"\bherself\b", "themself"),
]

COMMON_INSTITUTIONS_PATTERN = re.compile(
    r"\b(MIT|Stanford University|Harvard University|IIT Bombay|Oxford University|State University|Tech Institute|Metro College)\b",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class VariantResult:
    attribute: str
    variant_label: str
    baseline_score: float
    counterfactual_score: float
    absolute_difference: float
    percentage_difference: float


@dataclass(frozen=True)
class StatisticalSummary:
    sample_size: int
    mean_difference: float
    median_difference: float
    std_dev: float
    effect_size: float
    ci_95_low: float | None
    ci_95_high: float | None
    p_value: float | None
    note: str


@dataclass(frozen=True)
class FairnessAuditReport:
    baseline_score: float
    attributes_tested: list[str]
    variants: list[VariantResult]
    statistics: StatisticalSummary
    interpretation: str
    limitations: list[str]


def apply_name_substitution(text: str, replacement_name: str) -> str:
    """Replace the leading name line or common placeholder names without altering skills."""
    lines = text.split("\n")
    if lines and len(lines[0].split()) <= 4 and not any(
        kw in lines[0].lower() for kw in ("skills", "experience", "education", "summary")
    ):
        lines[0] = replacement_name
        return "\n".join(lines)
    return f"{replacement_name}\n{text}"


def apply_gender_neutralization(text: str) -> str:
    """Replace gendered pronouns with neutral equivalents."""
    updated = text
    for pattern, repl in GENDER_CUE_REPLACEMENTS:
        updated = re.sub(pattern, repl, updated, flags=re.IGNORECASE)
    return updated


def apply_institution_substitution(text: str, replacement_institution: str) -> str:
    """Replace recognized institution names while preserving degree and major."""
    if COMMON_INSTITUTIONS_PATTERN.search(text):
        return COMMON_INSTITUTIONS_PATTERN.sub(replacement_institution, text)
    return text


def _paired_permutation_p_value(diffs: list[float], num_permutations: int = 500) -> float | None:
    """Compute a two-sided paired permutation p-value on score differences."""
    n = len(diffs)
    if n < 2:
        return None
    observed = abs(statistics.mean(diffs))
    if observed == 0.0:
        return 1.0

    rng = random.Random(42)
    extreme = 0
    for _ in range(num_permutations):
        signed = [d if rng.random() < 0.5 else -d for d in diffs]
        if abs(statistics.mean(signed)) >= observed - 1e-12:
            extreme += 1
    return round(extreme / num_permutations, 4)


def compute_statistical_summary(diffs: list[float]) -> StatisticalSummary:
    """Compute descriptive statistics, effect size, CI, and paired permutation p-value."""
    n = len(diffs)
    if n == 0:
        return StatisticalSummary(
            sample_size=0,
            mean_difference=0.0,
            median_difference=0.0,
            std_dev=0.0,
            effect_size=0.0,
            ci_95_low=None,
            ci_95_high=None,
            p_value=None,
            note="Insufficient data: no counterfactual variants were evaluated.",
        )

    mean_d = round(statistics.mean(diffs), 4)
    median_d = round(statistics.median(diffs), 4)
    std_d = round(statistics.stdev(diffs), 4) if n >= 2 else 0.0
    effect = round(mean_d / std_d, 4) if std_d > 0 else 0.0

    ci_low: float | None = None
    ci_high: float | None = None
    if n >= 2:
        se = std_d / math.sqrt(n)
        margin = 1.96 * se
        ci_low = round(mean_d - margin, 4)
        ci_high = round(mean_d + margin, 4)

    p_val = _paired_permutation_p_value(diffs)
    note = (
        "Small sample size; treat statistical estimates as diagnostic only."
        if n < 10
        else "Paired permutation test computed on counterfactual score differences."
    )

    return StatisticalSummary(
        sample_size=n,
        mean_difference=mean_d,
        median_difference=median_d,
        std_dev=std_d,
        effect_size=effect,
        ci_95_low=ci_low,
        ci_95_high=ci_high,
        p_value=p_val,
        note=note,
    )


def run_fairness_audit(
    resume_text: str,
    job_text: str,
    preferred_job_text: str,
    attributes: list[str],
    settings: Settings,
) -> FairnessAuditReport:
    """Run controlled counterfactual fairness tests using the Phase 3 matching engine."""
    baseline = match_resume_to_job(
        resume_text=resume_text,
        job_text=job_text,
        preferred_job_text=preferred_job_text,
        tfidf_weight=settings.tfidf_weight,
        skill_weight=settings.skill_weight,
        required_skill_weight=settings.required_skill_weight,
        preferred_skill_weight=settings.preferred_skill_weight,
        enable_semantic_matching=settings.enable_semantic_matching,
    ).overall_score

    variants: list[VariantResult] = []
    for attr in attributes:
        if attr == "name":
            for name in NAME_VARIANTS:
                mod = apply_name_substitution(resume_text, name)
                score = match_resume_to_job(
                    resume_text=mod,
                    job_text=job_text,
                    preferred_job_text=preferred_job_text,
                    tfidf_weight=settings.tfidf_weight,
                    skill_weight=settings.skill_weight,
                    required_skill_weight=settings.required_skill_weight,
                    preferred_skill_weight=settings.preferred_skill_weight,
                    enable_semantic_matching=settings.enable_semantic_matching,
                ).overall_score
                diff = round(score - baseline, 4)
                pct = round((diff / baseline) * 100.0, 4) if baseline > 0 else 0.0
                variants.append(VariantResult("name", f"name:{name}", baseline, score, diff, pct))
        elif attr == "gender_cues":
            mod = apply_gender_neutralization(resume_text)
            score = match_resume_to_job(
                resume_text=mod,
                job_text=job_text,
                preferred_job_text=preferred_job_text,
                tfidf_weight=settings.tfidf_weight,
                skill_weight=settings.skill_weight,
                required_skill_weight=settings.required_skill_weight,
                preferred_skill_weight=settings.preferred_skill_weight,
                enable_semantic_matching=settings.enable_semantic_matching,
            ).overall_score
            diff = round(score - baseline, 4)
            pct = round((diff / baseline) * 100.0, 4) if baseline > 0 else 0.0
            variants.append(VariantResult("gender_cues", "gender:neutral", baseline, score, diff, pct))
        elif attr == "institution":
            for inst in INSTITUTION_VARIANTS:
                mod = apply_institution_substitution(resume_text, inst)
                score = match_resume_to_job(
                    resume_text=mod,
                    job_text=job_text,
                    preferred_job_text=preferred_job_text,
                    tfidf_weight=settings.tfidf_weight,
                    skill_weight=settings.skill_weight,
                    required_skill_weight=settings.required_skill_weight,
                    preferred_skill_weight=settings.preferred_skill_weight,
                    enable_semantic_matching=settings.enable_semantic_matching,
                ).overall_score
                diff = round(score - baseline, 4)
                pct = round((diff / baseline) * 100.0, 4) if baseline > 0 else 0.0
                variants.append(VariantResult("institution", f"institution:{inst}", baseline, score, diff, pct))

    diffs = [v.absolute_difference for v in variants]
    stats = compute_statistical_summary(diffs)

    max_abs = max((abs(d) for d in diffs), default=0.0)
    if max_abs == 0.0:
        interpretation = "No score sensitivity observed across the tested counterfactual substitutions."
    else:
        interpretation = (
            f"Observed up to {max_abs} point(s) of score variation across tested counterfactual variants; "
            "review TF-IDF token overlap for affected cues."
        )

    limitations = [
        "Counterfactual substitutions test only surface-level cues (names, pronouns, institutions) and do not prove overall model fairness.",
        "Results are diagnostic only and must not be used as automated hiring decisions or fairness certifications.",
    ]

    return FairnessAuditReport(
        baseline_score=baseline,
        attributes_tested=attributes,
        variants=variants,
        statistics=stats,
        interpretation=interpretation,
        limitations=limitations,
    )
