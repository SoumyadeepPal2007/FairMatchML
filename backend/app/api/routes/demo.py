from fastapi import APIRouter, Depends

from app.core.security import get_current_user
from app.services.auth_service import TokenPayload
from app.services.demo_service import (
    get_demo_dashboard,
    get_demo_fairness,
    get_demo_models,
    get_demo_results,
    get_demo_skill_gaps,
)

router = APIRouter()


@router.get("/dashboard", summary="Demo Dashboard Data")
async def demo_dashboard(
    _: TokenPayload = Depends(get_current_user),
) -> dict:
    return get_demo_dashboard()


@router.get("/results", summary="Demo Match Results")
async def demo_results(
    _: TokenPayload = Depends(get_current_user),
) -> dict:
    return get_demo_results()


@router.get("/skill-gaps", summary="Demo Skill Gaps")
async def demo_skill_gaps(
    _: TokenPayload = Depends(get_current_user),
) -> dict:
    return get_demo_skill_gaps()


@router.get("/fairness", summary="Demo Fairness Report")
async def demo_fairness(
    _: TokenPayload = Depends(get_current_user),
) -> dict:
    return get_demo_fairness()


@router.get("/models", summary="Demo Models Info")
async def demo_models(
    _: TokenPayload = Depends(get_current_user),
) -> dict:
    return get_demo_models()
