from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func as sqlfunc
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.models.submission import Submission, SubmissionStatus
from app.models.gamification import UserProfile, Achievement, UserAchievement, UserHint
from app.models.task import Hint
from app.auth.dependencies import get_current_user
from app.gamification.schemas import (
    LeaderboardEntry,
    AchievementResponse,
    BuyHintRequest,
    HintContentResponse,
)

router = APIRouter(prefix="/api/gamification", tags=["gamification"])


@router.get("/leaderboard", response_model=list[LeaderboardEntry])
async def get_leaderboard(
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    """Таблица лидеров по XP."""
    # Подзапрос: кол-во решённых задач (AC) на пользователя
    solved_subq = (
        select(
            Submission.user_id,
            sqlfunc.count(sqlfunc.distinct(Submission.task_id)).label("tasks_solved"),
        )
        .where(Submission.status == SubmissionStatus.AC)
        .group_by(Submission.user_id)
        .subquery()
    )

    query = (
        select(
            User.username,
            UserProfile.xp,
            UserProfile.level,
            sqlfunc.coalesce(solved_subq.c.tasks_solved, 0).label("tasks_solved"),
        )
        .join(UserProfile, UserProfile.user_id == User.id)
        .outerjoin(solved_subq, solved_subq.c.user_id == User.id)
        .order_by(UserProfile.xp.desc())
        .limit(limit)
    )

    result = await db.execute(query)
    rows = result.all()

    return [
        LeaderboardEntry(
            rank=i + 1,
            username=row.username,
            xp=row.xp,
            level=row.level,
            tasks_solved=row.tasks_solved,
        )
        for i, row in enumerate(rows)
    ]


@router.get("/achievements", response_model=list[AchievementResponse])
async def list_achievements(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Список всех достижений с отметкой полученных."""
    # Все достижения
    result = await db.execute(select(Achievement))
    all_achievements = result.scalars().all()

    # Полученные текущим пользователем
    result = await db.execute(
        select(UserAchievement).where(UserAchievement.user_id == user.id)
    )
    earned = {ua.achievement_id: ua.earned_at for ua in result.scalars().all()}

    return [
        AchievementResponse(
            id=a.id,
            name=a.name,
            description=a.description,
            icon_url=a.icon_url,
            earned=a.id in earned,
            earned_at=earned.get(a.id),
        )
        for a in all_achievements
    ]


@router.post("/hints/buy", response_model=HintContentResponse)
async def buy_hint(
    body: BuyHintRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Купить подсказку за монеты."""
    # Проверяем, не куплена ли уже
    existing = await db.execute(
        select(UserHint).where(
            UserHint.user_id == user.id,
            UserHint.hint_id == body.hint_id,
        )
    )
    if existing.scalar_one_or_none():
        # Уже куплена — просто возвращаем контент
        hint_result = await db.execute(select(Hint).where(Hint.id == body.hint_id))
        hint = hint_result.scalar_one()
        return HintContentResponse(hint_id=hint.id, content=hint.content, cost_coins=0)

    # Получаем подсказку
    hint_result = await db.execute(select(Hint).where(Hint.id == body.hint_id))
    hint = hint_result.scalar_one_or_none()
    if not hint:
        raise HTTPException(status_code=404, detail="Подсказка не найдена")

    # Проверяем баланс
    profile = user.profile
    if not profile or profile.coins < hint.cost_coins:
        raise HTTPException(status_code=400, detail="Недостаточно монет")

    # Списываем монеты
    profile.coins -= hint.cost_coins
    db.add(UserHint(user_id=user.id, hint_id=hint.id))

    return HintContentResponse(hint_id=hint.id, content=hint.content, cost_coins=hint.cost_coins)
