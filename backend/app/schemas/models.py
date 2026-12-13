from pydantic import BaseModel


class ModelInfoItemSchema(BaseModel):
    name: str
    status: str
    description: str


class ModelsInfoResponse(BaseModel):
    models: list[ModelInfoItemSchema]
    configuration: dict[str, float | bool]


class SkillExtractionMetricsSchema(BaseModel):
    precision: float
    recall: float
    f1: float


class MethodEvaluationSchema(BaseModel):
    method: str
    spearman_correlation: float
    ndcg_at_5: float
    avg_latency_ms: float


class ModelsMetricsResponse(BaseModel):
    skill_extraction: SkillExtractionMetricsSchema
    matching_methods: list[MethodEvaluationSchema]
