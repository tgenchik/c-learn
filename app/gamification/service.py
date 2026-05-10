"""
Сервис геймификации.
Вызывается после успешной проверки решения (AC).
"""
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.gamification import UserProfile, Achievement, UserAchievement
from app.models.submission import Submission, SubmissionStatus


# XP для перехода на следующий уровень: level * 100
def xp_for_level(level: int) -> int:
    return level * 100


async def reward_user(
    db: AsyncSession,
    user_id: int,
    xp: int,
    coins: int,
) -> UserProfile:
    """Начислить XP и монеты. Обновить стрик. Проверить level-up."""
    result = await db.execute(
        select(UserProfile).where(UserProfile.user_id == user_id)
    )
    profile = result.scalar_one()

    # Начисляем
    profile.xp += xp
    profile.coins += coins

    # Level-up
    while profile.xp >= xp_for_level(profile.level):
        profile.xp -= xp_for_level(profile.level)
        profile.level += 1

    # Стрик
    today = date.today()
    if profile.last_activity_date is None:
        profile.current_streak = 1
    elif profile.last_activity_date == today - timedelta(days=1):
        profile.current_streak += 1
    elif profile.last_activity_date < today - timedelta(days=1):
        profile.current_streak = 1
    # Если last_activity_date == today — стрик не меняется

    profile.max_streak = max(profile.max_streak, profile.current_streak)
    profile.last_activity_date = today

    return profile


async def check_achievements(db: AsyncSession, user_id: int) -> list[Achievement]:
    """Проверить и выдать новые достижения."""
    # Все достижения
    result = await db.execute(select(Achievement))
    all_achievements = result.scalars().all()

    # Уже полученные
    result = await db.execute(
        select(UserAchievement.achievement_id).where(UserAchievement.user_id == user_id)
    )
    earned_ids = set(result.scalars().all())

    # Профиль
    result = await db.execute(select(UserProfile).where(UserProfile.user_id == user_id))
    profile = result.scalar_one()

    # Кол-во решённых задач
    result = await db.execute(
        select(Submission.task_id)
        .where(Submission.user_id == user_id, Submission.status == SubmissionStatus.AC)
        .distinct()
    )
    tasks_solved = len(result.all())

    new_achievements = []

    for ach in all_achievements:
        if ach.id in earned_ids:
            continue

        earned = False
        if ach.condition_type == "tasks_solved" and tasks_solved >= ach.condition_value:
            earned = True
        elif ach.condition_type == "streak" and profile.current_streak >= ach.condition_value:
            earned = True
        elif ach.condition_type == "xp" and (profile.xp + profile.level * 100) >= ach.condition_value:
            earned = True

        if earned:
            db.add(UserAchievement(user_id=user_id, achievement_id=ach.id))
            new_achievements.append(ach)

    return new_achievements
