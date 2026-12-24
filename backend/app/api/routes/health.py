from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.database import get_database_backend_type
from app.schemas.health import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse, summary="Health Check")
async def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return the service health status, application name, API version, and database type."""
    return HealthResponse(
        name=settings.app_name,
        status="ok",
        version=settings.app_version,
        database=get_database_backend_type(),
    )
