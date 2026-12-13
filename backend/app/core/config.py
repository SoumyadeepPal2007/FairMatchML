import os
from functools import lru_cache
from dotenv import load_dotenv
from pydantic import BaseModel

load_dotenv()


class Settings(BaseModel):
    """Application configuration loaded from environment variables."""

    app_name: str = os.getenv("APP_NAME", "FairMatchML API")
    app_version: str = os.getenv("APP_VERSION", "0.1.0")
    app_description: str = os.getenv(
        "APP_DESCRIPTION",
        "Explainable ML-based Resume-Job Match Analyzer API",
    )
    environment: str = os.getenv("ENVIRONMENT", "development")
    log_level: str = os.getenv("LOG_LEVEL", "INFO").upper()
    cors_origins: list[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "").split(",")
        if origin.strip()
    ]
    api_v1_prefix: str = "/api/v1"
    max_upload_size_bytes: int = int(os.getenv("MAX_UPLOAD_SIZE_BYTES", str(5 * 1024 * 1024)))
    max_job_text_length: int = int(os.getenv("MAX_JOB_TEXT_LENGTH", "20000"))


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
