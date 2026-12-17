from typing import Literal

from pydantic import BaseModel, Field, field_validator


class FairnessAuditRequest(BaseModel):
    resume_text: str = Field(..., description="Resume text to audit")
    job_text: str = Field(..., description="Required job description text")
    preferred_job_text: str = Field(default="", description="Optional preferred job text")
    attributes: list[Literal["name", "gender_cues", "institution"]] = Field(
        default=["name", "gender_cues", "institution"],
        description="Counterfactual attributes to test",
    )
    model_type: Literal["tfidf", "sentence_bert", "hybrid"] = Field(
        default="hybrid",
        description="Matching approach to evaluate",
    )

    @field_validator("resume_text", "job_text")
    @classmethod
    def validate_non_empty(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Text field cannot be empty.")
        return value

    @field_validator("attributes")
    @classmethod
    def validate_attributes(cls, value: list[str]) -> list[str]:
        if not value:
            raise ValueError("At least one attribute must be selected.")
        return list(dict.fromkeys(value))


class VariantResultSchema(BaseModel):
    attribute: str
    variant_label: str
    baseline_score: float
    counterfactual_score: float
    absolute_difference: float
    percentage_difference: float
    baseline_predicted_label: str | None = None
    counterfactual_predicted_label: str | None = None


class StatisticalSummarySchema(BaseModel):
    sample_size: int
    mean_difference: float
    median_difference: float
    std_dev: float
    effect_size: float
    ci_95_low: float | None = None
    ci_95_high: float | None = None
    p_value: float | None = None
    note: str


class FairnessAuditResponse(BaseModel):
    baseline_score: float
    model_type: str = "hybrid"
    evaluation_mode: str = "real"
    attributes_tested: list[str]
    variants: list[VariantResultSchema]
    statistics: StatisticalSummarySchema
    interpretation: str
    limitations: list[str]
