from typing import Literal
from pydantic import BaseModel, Field
from app.schemas.ats import ATSCheckResponse


class CareerReadinessResult(BaseModel):
    score: int = Field(..., ge=0, le=100)
    explanation: str
    strengths: list[str]
    weaknesses: list[str]
    improvement_areas: list[str]


class AchievementFinding(BaseModel):
    severity: Literal["critical", "warning", "info"]
    title: str
    evidence: str
    suggestion: str


class AchievementQualityResult(BaseModel):
    score: int = Field(..., ge=0, le=100)
    quantified_count: int = Field(..., ge=0)
    weak_bullet_count: int = Field(..., ge=0)
    findings: list[AchievementFinding]


class SectionCompleteness(BaseModel):
    section: str
    detected: bool
    score: int = Field(..., ge=0, le=100)
    missing_info: str


class CompletenessResult(BaseModel):
    overall_score: int = Field(..., ge=0, le=100)
    sections: list[SectionCompleteness]


class ConsistencyIssue(BaseModel):
    severity: Literal["warning", "info"]
    title: str
    evidence: str
    explanation: str


class ConsistencyResult(BaseModel):
    score: int = Field(..., ge=0, le=100)
    issues: list[ConsistencyIssue]


class ResumeIntelligenceResponse(BaseModel):
    file_name: str
    ats: ATSCheckResponse
    career_readiness: CareerReadinessResult
    achievement_quality: AchievementQualityResult
    completeness: CompletenessResult
    consistency: ConsistencyResult
