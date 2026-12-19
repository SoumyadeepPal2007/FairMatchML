from typing import Literal
from pydantic import BaseModel, Field


class ATSCategoryScore(BaseModel):
    """Score and explanation for a single ATS evaluation category."""

    category: str
    score: int = Field(..., ge=0)
    max_score: int = Field(..., ge=1)
    percentage: float = Field(..., ge=0.0, le=100.0)
    explanation: str


class ATSFinding(BaseModel):
    """Individual issue or positive finding detected during ATS inspection."""

    category: str
    severity: Literal["critical", "warning", "info"]
    title: str
    detail: str


class ATSCheckResponse(BaseModel):
    """Complete rule-based ATS compatibility report."""

    file_name: str
    overall_score: int = Field(..., ge=0, le=100)
    word_count: int = Field(..., ge=0)
    has_job_description: bool
    category_scores: list[ATSCategoryScore]
    findings: list[ATSFinding]
    matched_keywords: list[str]
    missing_keywords: list[str]
    weak_action_verbs: list[str]
    buzzwords: list[str]
    spelling_issues: list[str]
    formatting_issues: list[str]
    missing_sections: list[str]
    suggestions: list[str]


class ProjectExperienceRequest(BaseModel):
    """Input payload for Project & Experience Analyzer."""

    project_text: str = Field(default="")
    experience_text: str = Field(default="")
    job_description: str | None = Field(default=None)


class ProjectExperienceFinding(BaseModel):
    """Finding for project or experience section analysis."""

    section: Literal["Projects", "Experience", "General"]
    severity: Literal["critical", "warning", "info"]
    title: str
    explanation: str


class BeforeAfterSuggestion(BaseModel):
    """Copyable before/after wording suggestion based strictly on supplied text."""

    before: str
    after: str


class ProjectExperienceResponse(BaseModel):
    """Rule-based analysis of project and experience descriptions."""

    technologies_found: list[str]
    metrics_found: int = Field(..., ge=0)
    weak_verbs_found: list[str]
    jd_matched_keywords: list[str]
    jd_missing_keywords: list[str]
    strengths: list[str]
    findings: list[ProjectExperienceFinding]
    suggestions: list[str]
    improved_samples: list[BeforeAfterSuggestion]
