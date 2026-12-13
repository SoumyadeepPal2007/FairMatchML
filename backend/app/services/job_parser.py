from app.services.text_extractor import normalize_text


def parse_job_description(text: str, max_length: int) -> tuple[str, str]:
    """Validate and normalize a plain-text job description."""
    if len(text) > max_length:
        raise ValueError(
            f"Job description exceeds maximum length of {max_length} characters."
        )
    cleaned_text = normalize_text(text)
    if not cleaned_text:
        raise ValueError("Job description text cannot be empty.")
    return text, cleaned_text
