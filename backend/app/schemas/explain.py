from pydantic import BaseModel


class ScoreBreakdownSchema(BaseModel):
    overall_score: float
    text_similarity: float
    skill_coverage: float
    required_skill_coverage: float
    preferred_skill_coverage: float
    tfidf_weight: float
    skill_weight: float
    text_similarity_contribution: float
    skill_coverage_contribution: float


class EvidenceItemSchema(BaseModel):
    skill: str
    category: str
    evidence: str
    section: str | None = None


class ExplainResponse(BaseModel):
    analysis_id: str
    breakdown: ScoreBreakdownSchema
    strongest_areas: list[str]
    major_gaps: list[str]
    evidence: list[EvidenceItemSchema]
    summary: str
