from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # --- Database ---
    DATABASE_URL: str = "postgresql+asyncpg://clearn:clearn_secret@localhost:5432/clearn"

    # --- Redis ---
    REDIS_URL: str = "redis://localhost:6379/0"

    # --- JWT ---
    JWT_SECRET: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440  # 24 часа

    # --- Judge ---
    JUDGE_TIME_LIMIT_MS: int = 2000  # дефолтный лимит времени
    JUDGE_MEMORY_LIMIT_MB: int = 256  # дефолтный лимит памяти
    JUDGE_CONTAINER_IMAGE: str = "gcc:14"  # образ для компиляции

    # --- App ---
    APP_NAME: str = "C-Learn"
    DEBUG: bool = True

    class Config:
        env_file = ".env"


@lru_cache
def get_settings() -> Settings:
    return Settings()
