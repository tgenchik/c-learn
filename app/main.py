from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.database import engine, Base

# Импортируем модели, чтобы Base.metadata знал все таблицы
import app.models  # noqa: F401

# Импортируем роутеры
from app.auth.router import router as auth_router
from app.tasks.router import router as tasks_router
from app.tasks.generate import router as generate_router
from app.submissions.router import router as submissions_router
from app.gamification.router import router as gamification_router
from app.analytics.router import router as analytics_router

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Создаём таблицы при запуске (в продакшене — Alembic миграции)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


app = FastAPI(
    title=settings.APP_NAME,
    description="Веб-тренажёр по языку C с геймификацией",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS — разрешаем фронтенд
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Подключаем роутеры
app.include_router(auth_router)
app.include_router(tasks_router)
app.include_router(generate_router)
app.include_router(submissions_router)
app.include_router(gamification_router)
app.include_router(analytics_router)


@app.get("/", tags=["health"])
async def root():
    return {"status": "ok", "app": settings.APP_NAME}


@app.get("/health", tags=["health"])
async def health():
    return {"status": "healthy"}
