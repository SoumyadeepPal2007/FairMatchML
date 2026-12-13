from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse, summary="Health Check")
async def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return the service health status, application name, and API version."""
    return HealthResponse(
        name=settings.app_name,
        status="ok",
        version=settings.app_version,
    )
