from pydantic import BaseModel, Field, field_validator


class ExtractedSkillSchema(BaseModel):
    """Schema representing an extracted and normalized skill."""

    name: str
    category: str
    confidence: float
    evidence: str


class MatchRequest(BaseModel):
    """Request payload for matching a parsed resume against a job description."""

    resume_text: str = Field(..., description="Cleaned or raw resume text")
    job_text: str = Field(..., description="Required job description text")
    preferred_job_text: str = Field(
        default="",
        description="Optional preferred/nice-to-have job qualifications text",
    )

    @field_validator("resume_text", "job_text")
    @classmethod
    def validate_non_empty(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Text field cannot be empty.")
        return value


class MatchResponse(BaseModel):
    """Explainable matching response."""

    analysis_id: str | None = None
    overall_score: float
    text_similarity: float
    skill_coverage: float
    required_skill_coverage: float
    preferred_skill_coverage: float
    matched_skills: list[str]
    missing_skills: list[str]
    missing_required_skills: list[str]
    missing_preferred_skills: list[str]
    resume_skills: list[ExtractedSkillSchema]
    predicted_class: int | None = None
    predicted_label: str | None = None
    confidence: float | None = None
    probabilities: dict[str, float] = Field(default_factory=dict)
    semantic_similarity: float | None = None
    semantic_model_used: bool = False
    classifier_used: bool = False
    classifier_skipped: bool = False
    classifier_status: str = "skipped"
