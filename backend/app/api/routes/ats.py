import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status

from app.core.config import Settings, get_settings
from app.core.security import reject_demo_user
from app.schemas.ats import ATSCheckResponse, ProjectExperienceRequest, ProjectExperienceResponse
from app.services.ats_checker import analyze_project_experience, evaluate_ats
from app.services.text_extractor import (
    extract_text_from_docx,
    extract_text_from_pdf,
    normalize_text,
    sanitize_filename,
)

router = APIRouter()

ALLOWED_EXTENSIONS = {".pdf", ".docx"}


@router.post(
    "/check",
    response_model=ATSCheckResponse,
    summary="Check Resume ATS Compatibility",
)
async def check_ats_score(
    file: UploadFile = File(...),
    job_description: str | None = Form(default=None),
    settings: Settings = Depends(get_settings),
    _: object = Depends(reject_demo_user),
) -> ATSCheckResponse:
    """Upload a PDF or DOCX resume and run rule-based ATS compatibility checks."""
    safe_name = sanitize_filename(file.filename)
    extension = Path(safe_name).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file extension. Only PDF and DOCX files are allowed.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if len(content) > settings.max_upload_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Uploaded file exceeds maximum allowed size.",
        )

    with tempfile.NamedTemporaryFile(suffix=extension, delete=False) as tmp:
        tmp.write(content)
        tmp_path = Path(tmp.name)

    try:
        try:
            raw_text = (
                extract_text_from_pdf(tmp_path)
                if extension == ".pdf"
                else extract_text_from_docx(tmp_path)
            )
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=str(exc),
            ) from exc
    finally:
        tmp_path.unlink(missing_ok=True)

    cleaned = normalize_text(raw_text)
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract readable text from the uploaded file.",
        )

    return evaluate_ats(
        file_name=safe_name,
        resume_text=cleaned,
        job_description=job_description,
    )


@router.post(
    "/project-experience",
    response_model=ProjectExperienceResponse,
    summary="Analyze Project & Experience Descriptions",
)
async def check_project_experience(
    payload: ProjectExperienceRequest,
    _: object = Depends(reject_demo_user),
) -> ProjectExperienceResponse:
    """Analyze user-provided project and experience descriptions."""
    if not payload.project_text.strip() and not payload.experience_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide at least a project description or work experience text.",
        )

    return analyze_project_experience(
        project_text=normalize_text(payload.project_text),
        experience_text=normalize_text(payload.experience_text),
        job_description=payload.job_description,
    )
