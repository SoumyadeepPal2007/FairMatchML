from fastapi import APIRouter

from app.api.routes.ats import router as ats_router
from app.api.routes.auth import router as auth_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.demo import router as demo_router
from app.api.routes.explain import router as explain_router
from app.api.routes.fairness import router as fairness_router
from app.api.routes.health import router as health_router
from app.api.routes.history import router as history_router
from app.api.routes.intelligence import router as intelligence_router
from app.api.routes.job import router as job_router
from app.api.routes.match import router as match_router
from app.api.routes.models import router as models_router
from app.api.routes.preferences import router as preferences_router
from app.api.routes.profile import router as profile_router
from app.api.routes.resume import router as resume_router
from app.api.routes.skill_gaps import router as skill_gaps_router

api_router = APIRouter()
api_router.include_router(health_router, tags=["Health"])
api_router.include_router(resume_router, prefix="/resume", tags=["Resume"])
api_router.include_router(ats_router, prefix="/ats", tags=["ATS"])
api_router.include_router(intelligence_router, prefix="/intelligence", tags=["Resume Intelligence"])
api_router.include_router(job_router, prefix="/job", tags=["Job"])
api_router.include_router(match_router, prefix="/match", tags=["Match"])
api_router.include_router(explain_router, prefix="/explain", tags=["Explainability"])
api_router.include_router(fairness_router, prefix="/fairness-audit", tags=["Fairness"])
api_router.include_router(skill_gaps_router, prefix="/skill-gaps", tags=["Skill Gaps"])
api_router.include_router(models_router, prefix="/models", tags=["Models"])
api_router.include_router(auth_router, prefix="/auth", tags=["Authentication"])
api_router.include_router(demo_router, prefix="/demo", tags=["Demo"])
api_router.include_router(history_router, prefix="/history", tags=["History"])
api_router.include_router(profile_router, prefix="/profile", tags=["Profile"])
api_router.include_router(preferences_router, prefix="/preferences", tags=["Preferences"])
api_router.include_router(dashboard_router, prefix="/dashboard", tags=["Dashboard"])
