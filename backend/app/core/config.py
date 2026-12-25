import os
from functools import lru_cache
from pathlib import Path
from dotenv import load_dotenv
from pydantic import BaseModel

load_dotenv()

_DEFAULT_DB_PATH = str(Path(__file__).resolve().parents[2] / "data" / "fairmatchml.db")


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
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:3000,http://localhost:5173,https://v0-fairmatchml.vercel.app,https://fairmatchml-gamma.vercel.app,https://fair-match-ml.vercel.app",
        ).split(",")
        if origin.strip()
    ]
    api_v1_prefix: str = "/api/v1"
    max_upload_size_bytes: int = int(os.getenv("MAX_UPLOAD_SIZE_BYTES", str(5 * 1024 * 1024)))
    max_job_text_length: int = int(os.getenv("MAX_JOB_TEXT_LENGTH", "20000"))
    tfidf_weight: float = float(os.getenv("TFIDF_WEIGHT", "0.4"))
    skill_weight: float = float(os.getenv("SKILL_WEIGHT", "0.6"))
    required_skill_weight: float = float(os.getenv("REQUIRED_SKILL_WEIGHT", "0.75"))
    preferred_skill_weight: float = float(os.getenv("PREFERRED_SKILL_WEIGHT", "0.25"))
    enable_semantic_matching: bool = os.getenv("ENABLE_SEMANTIC_MATCHING", "false").lower() == "true"
    enable_ml_classifier: bool = (
        os.getenv(
            "ENABLE_ML_CLASSIFIER",
            "false"
            if (
                os.getenv("ENVIRONMENT", "development").lower() == "production"
                or os.getenv("RENDER", "").lower() == "true"
            )
            else "true",
        ).lower()
        == "true"
    )
    analysis_ttl_seconds: int = int(os.getenv("ANALYSIS_TTL_SECONDS", "1800"))
    analysis_max_entries: int = int(os.getenv("ANALYSIS_MAX_ENTRIES", "100"))
    jwt_secret_key: str = os.getenv("JWT_SECRET_KEY", "dev-insecure-secret-change-in-production")
    jwt_algorithm: str = os.getenv("JWT_ALGORITHM", "HS256")
    jwt_expire_minutes: int = int(os.getenv("JWT_EXPIRE_MINUTES", "60"))
    demo_expire_minutes: int = int(os.getenv("DEMO_EXPIRE_MINUTES", "30"))
    database_path: str = os.getenv("DATABASE_PATH", _DEFAULT_DB_PATH)
    smtp_host: str = os.getenv("SMTP_HOST", "")
    smtp_port: int = int(os.getenv("SMTP_PORT", "587"))
    smtp_user: str = os.getenv("SMTP_USER", "")
    smtp_password: str = os.getenv("SMTP_PASSWORD", "")
    smtp_from_email: str = os.getenv("SMTP_FROM_EMAIL", "")
    smtp_use_tls: bool = os.getenv("SMTP_USE_TLS", "true").lower() == "true"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
