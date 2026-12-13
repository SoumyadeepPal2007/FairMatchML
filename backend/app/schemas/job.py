from pydantic import BaseModel, Field, field_validator


class JobParseRequest(BaseModel):
    """Request payload for parsing a plain-text job description."""

    text: str = Field(..., description="Plain-text job description")

    @field_validator("text")
    @classmethod
    def validate_non_empty(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Job description text cannot be empty.")
        return value


class JobParseResponse(BaseModel):
    """Structured response returned after parsing a job description."""

    character_count: int
    original_text: str
    cleaned_text: str
