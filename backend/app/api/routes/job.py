from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.security import reject_demo_user
from app.schemas.job import JobParseRequest, JobParseResponse
from app.services.job_parser import parse_job_description

router = APIRouter()


@router.post(
    "/parse",
    response_model=JobParseResponse,
    summary="Parse Job Description",
)
async def parse_job(
    payload: JobParseRequest,
    settings: Settings = Depends(get_settings),
    _: object = Depends(reject_demo_user),
) -> JobParseResponse:
    """Validate and normalize a plain-text job description."""
    try:
        original_text, cleaned_text = parse_job_description(
            payload.text,
            max_length=settings.max_job_text_length,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return JobParseResponse(
        character_count=len(cleaned_text),
        original_text=original_text,
        cleaned_text=cleaned_text,
    )
