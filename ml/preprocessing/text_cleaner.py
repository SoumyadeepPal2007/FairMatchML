"""Text cleaning utilities matching FairMatchML_Data_Preprocessing.ipynb."""

import re
from typing import Any

PLACEHOLDER_VALUES = frozenset({"", "nan", "none", "null", "n/a", "na"})


def clean_text(value: Any) -> str | None:
    """Normalize text using the exact logic from FairMatchML_Data_Preprocessing.ipynb.

    - Returns None for None or NaN-like values.
    - Strips HTML tags.
    - Collapses whitespace and strips leading/trailing spaces.
    - Returns None for empty or placeholder strings.
    """
    if value is None:
        return None

    # Handle float NaN without requiring pandas as a hard runtime dependency.
    if isinstance(value, float) and value != value:
        return None

    text = str(value)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()

    if text.lower() in PLACEHOLDER_VALUES:
        return None

    return text


def clean_match_inputs(resume_text: Any, job_text: Any) -> tuple[str, str]:
    """Clean and validate resume and job description texts for model inference."""
    cleaned_resume = clean_text(resume_text)
    if cleaned_resume is None:
        raise ValueError("Resume text is empty or invalid after preprocessing.")

    cleaned_job = clean_text(job_text)
    if cleaned_job is None:
        raise ValueError("Job description text is empty or invalid after preprocessing.")

    return cleaned_resume, cleaned_job
