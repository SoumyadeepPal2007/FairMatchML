from pydantic import BaseModel, Field


class ResumeParseResponse(BaseModel):
    """Structured response returned after parsing an uploaded resume."""

    filename: str
    content_type: str
    character_count: int
    raw_text: str
    cleaned_text: str
    sections: dict[str, str] = Field(default_factory=dict)
