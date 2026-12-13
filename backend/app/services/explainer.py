from dataclasses import dataclass

from app.services.analysis_store import StoredAnalysis


@dataclass(frozen=True)
class ScoreBreakdownData:
    overall_score: float
    text_similarity: float
    skill_coverage: float
    required_skill_coverage: float
    preferred_skill_coverage: float
    tfidf_weight: float
    skill_weight: float
    text_similarity_contribution: float
    skill_coverage_contribution: float


@dataclass(frozen=True)
class EvidenceData:
    skill: str
    category: str
    evidence: str
    section: str | None


@dataclass(frozen=True)
class ExplanationData:
    analysis_id: str
    breakdown: ScoreBreakdownData
    strongest_areas: list[str]
    major_gaps: list[str]
    evidence: list[EvidenceData]
    summary: str


def build_match_explanation(stored: StoredAnalysis) -> ExplanationData:
    """Generate an explainable score breakdown and evidence from a stored analysis."""
    result = stored.match_result
    total_w = stored.tfidf_weight + stored.skill_weight
    w_tfidf = stored.tfidf_weight / total_w if total_w > 0 else 0.4
    w_skill = stored.skill_weight / total_w if total_w > 0 else 0.6

    text_contrib = round(w_tfidf * result.text_similarity * 100.0, 2)
    skill_contrib = round(w_skill * result.skill_coverage * 100.0, 2)

    breakdown = ScoreBreakdownData(
        overall_score=result.overall_score,
        text_similarity=result.text_similarity,
        skill_coverage=result.skill_coverage,
        required_skill_coverage=result.required_skill_coverage,
        preferred_skill_coverage=result.preferred_skill_coverage,
        tfidf_weight=round(w_tfidf, 4),
        skill_weight=round(w_skill, 4),
        text_similarity_contribution=text_contrib,
        skill_coverage_contribution=skill_contrib,
    )

    strongest_areas: list[str] = []
    if result.matched_skills:
        strongest_areas.append(
            f"Matched {len(result.matched_skills)} skill(s): {', '.join(result.matched_skills[:5])}"
        )
    if result.required_skill_coverage >= 0.7:
        strongest_areas.append(
            f"Strong required skill coverage ({round(result.required_skill_coverage * 100, 1)}%)"
        )
    if result.text_similarity >= 0.4:
        strongest_areas.append(
            f"Good textual alignment (TF-IDF similarity: {result.text_similarity})"
        )

    major_gaps: list[str] = []
    if result.missing_required_skills:
        major_gaps.append(
            f"Missing required skill(s): {', '.join(result.missing_required_skills[:5])}"
        )
    if result.missing_preferred_skills:
        major_gaps.append(
            f"Missing preferred skill(s): {', '.join(result.missing_preferred_skills[:5])}"
        )

    matched_set = set(result.matched_skills)
    evidence_items: list[EvidenceData] = []
    for skill in result.resume_skills:
        if skill.name not in matched_set:
            continue
        found_section: str | None = None
        for sec_name, sec_text in stored.resume_sections.items():
            if skill.evidence.lower() in sec_text.lower():
                found_section = sec_name
                break
        evidence_items.append(
            EvidenceData(
                skill=skill.name,
                category=skill.category,
                evidence=skill.evidence,
                section=found_section,
            )
        )

    summary = (
        f"Overall match score is {result.overall_score}/100, combining "
        f"{text_contrib} points from text similarity and {skill_contrib} points from skill coverage."
    )

    return ExplanationData(
        analysis_id=stored.analysis_id,
        breakdown=breakdown,
        strongest_areas=strongest_areas,
        major_gaps=major_gaps,
        evidence=evidence_items,
        summary=summary,
    )
