import uuid

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.security import get_current_user
from app.schemas.auth import (
    AuthTokenResponse,
    DemoLoginRequest,
    LoginRequest,
    LogoutResponse,
    SignupRequest,
    UserInfoSchema,
)
from app.services.auth_service import (
    TokenPayload,
    auth_store,
    create_access_token,
)

router = APIRouter()


@router.post(
    "/signup",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register New Account",
)
async def signup(
    payload: SignupRequest,
    settings: Settings = Depends(get_settings),
) -> AuthTokenResponse:
    """Create a new user account with hashed password and return a JWT."""
    try:
        user = auth_store.create_user(
            name=payload.name,
            email=str(payload.email),
            password=payload.password,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    token = create_access_token(
        user_id=user.user_id,
        email=user.email,
        name=user.name,
        role="authenticated",
        secret_key=settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
        expire_minutes=settings.jwt_expire_minutes,
    )
    return AuthTokenResponse(
        access_token=token,
        user=UserInfoSchema(
            id=user.user_id,
            name=user.name,
            email=user.email,
            role="authenticated",
            is_demo=False,
        ),
    )


@router.post(
    "/login",
    response_model=AuthTokenResponse,
    summary="Sign In",
)
async def login(
    payload: LoginRequest,
    settings: Settings = Depends(get_settings),
) -> AuthTokenResponse:
    """Authenticate a registered user and return a signed JWT."""
    user = auth_store.authenticate_user(
        email=str(payload.email),
        password=payload.password,
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(
        user_id=user.user_id,
        email=user.email,
        name=user.name,
        role="authenticated",
        secret_key=settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
        expire_minutes=settings.jwt_expire_minutes,
    )
    return AuthTokenResponse(
        access_token=token,
        user=UserInfoSchema(
            id=user.user_id,
            name=user.name,
            email=user.email,
            role="authenticated",
            is_demo=False,
        ),
    )


@router.post(
    "/demo",
    response_model=AuthTokenResponse,
    summary="Enter Demo Mode",
)
async def demo_login(
    payload: DemoLoginRequest,
    settings: Settings = Depends(get_settings),
) -> AuthTokenResponse:
    """Create a temporary, restricted Demo Mode session using email only."""
    demo_id = f"demo-{uuid.uuid4()}"
    email = str(payload.email).lower()
    token = create_access_token(
        user_id=demo_id,
        email=email,
        name="Demo Explorer",
        role="demo",
        secret_key=settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
        expire_minutes=settings.demo_expire_minutes,
    )
    return AuthTokenResponse(
        access_token=token,
        user=UserInfoSchema(
            id=demo_id,
            name="Demo Explorer",
            email=email,
            role="demo",
            is_demo=True,
        ),
    )


@router.post(
    "/logout",
    response_model=LogoutResponse,
    summary="Sign Out",
)
async def logout(
    current_user: TokenPayload = Depends(get_current_user),
) -> LogoutResponse:
    """Revoke the current JWT access token."""
    auth_store.revoke_token(current_user.jti)
    return LogoutResponse(message="Successfully signed out.")


@router.get(
    "/me",
    response_model=UserInfoSchema,
    summary="Get Current User",
)
async def get_me(
    current_user: TokenPayload = Depends(get_current_user),
) -> UserInfoSchema:
    """Return the currently authenticated or demo user profile."""
    return UserInfoSchema(
        id=current_user.sub,
        name=current_user.name,
        email=current_user.email,
        role=current_user.role,
        is_demo=current_user.role == "demo",
    )
