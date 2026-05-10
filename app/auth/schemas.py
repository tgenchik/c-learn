from pydantic import BaseModel, Field

from app.models.user import UserRole


class RegisterRequest(BaseModel):
    email: str
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=6, max_length=128)
    role: UserRole = UserRole.student


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: int
    email: str
    username: str
    role: UserRole
    avatar_url: str | None = None

    model_config = {"from_attributes": True}


class UserWithProfileResponse(UserResponse):
    xp: int = 0
    coins: int = 0
    level: int = 1
    current_streak: int = 0
    max_streak: int = 0
