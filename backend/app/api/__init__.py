from fastapi import APIRouter

from app.api.routes.health import router as health_router
from app.api.routes.job import router as job_router
from app.api.routes.match import router as match_router
from app.api.routes.resume import router as resume_router

api_router = APIRouter()
api_router.include_router(health_router, tags=["Health"])
api_router.include_router(resume_router, prefix="/resume", tags=["Resume"])
api_router.include_router(job_router, prefix="/job", tags=["Job"])
api_router.include_router(match_router, prefix="/match", tags=["Match"])
