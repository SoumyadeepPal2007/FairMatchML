from pydantic import BaseModel, EmailStr, Field, field_validator

from app.services.auth_service import validate_password_strength


class SignupRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Name cannot be empty.")
        return value.strip()

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        return validate_password_strength(value)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class DemoLoginRequest(BaseModel):
    email: EmailStr


class UserInfoSchema(BaseModel):
    id: str
    name: str
    email: str
    role: str
    is_demo: bool = False


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserInfoSchema


class LogoutResponse(BaseModel):
    message: str
