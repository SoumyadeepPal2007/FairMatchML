from pydantic import BaseModel


class SkillGapItemSchema(BaseModel):
    skill: str
    category: str
    importance: str
    priority: str


class LearningRecommendationSchema(BaseModel):
    skill: str
    priority: str
    topics: list[str]
    suggested_exercise: str


class SkillGapResponse(BaseModel):
    analysis_id: str
    strengths: list[str]
    missing_required: list[SkillGapItemSchema]
    missing_preferred: list[SkillGapItemSchema]
    categorized_gaps: dict[str, list[str]]
    recommendations: list[LearningRecommendationSchema]
    guidance_note: str
