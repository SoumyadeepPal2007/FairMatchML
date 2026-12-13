import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.core.config import Settings, get_settings
from app.core.security import reject_demo_user
from app.schemas.resume import ResumeParseResponse
from app.services.resume_parser import parse_resume_text
from app.services.text_extractor import (
    extract_text_from_docx,
    extract_text_from_pdf,
    sanitize_filename,
)

router = APIRouter()

ALLOWED_EXTENSIONS = {".pdf", ".docx"}
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


@router.post(
    "/parse",
    response_model=ResumeParseResponse,
    summary="Parse Resume",
)
async def parse_resume(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
    _: object = Depends(reject_demo_user),
) -> ResumeParseResponse:
    """Upload, validate, extract, and structure a PDF or DOCX resume."""
    safe_name = sanitize_filename(file.filename)
    extension = Path(safe_name).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file extension. Only PDF and DOCX files are allowed.",
        )

    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported MIME type. Only PDF and DOCX files are allowed.",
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
            detail=f"File exceeds maximum allowed size of {settings.max_upload_size_bytes} bytes.",
        )

    temp_path: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=extension) as tmp:
            tmp.write(content)
            temp_path = Path(tmp.name)

        if extension == ".pdf":
            raw_text = extract_text_from_pdf(temp_path)
        else:
            raw_text = extract_text_from_docx(temp_path)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    finally:
        if temp_path and temp_path.exists():
            temp_path.unlink(missing_ok=True)
        await file.close()

    cleaned_text, sections = parse_resume_text(raw_text)
    if not cleaned_text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No readable text could be extracted from the uploaded document.",
        )

    return ResumeParseResponse(
        filename=safe_name,
        content_type=content_type,
        character_count=len(cleaned_text),
        raw_text=raw_text,
        cleaned_text=cleaned_text,
        sections=sections,
    )
