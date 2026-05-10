"""
Аналитика для преподавателя.
Сводки по группам, задачам, студентам.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func as sqlfunc
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.submission import Submission, SubmissionStatus
from app.models.task import Task
from app.auth.dependencies import require_role

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/overview")
async def overview(
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(require_role(UserRole.teacher, UserRole.admin)),
):
    """Общая сводка: кол-во студентов, задач, посылок."""
    students = await db.execute(
        select(sqlfunc.count(User.id)).where(User.role == UserRole.student)
    )
    tasks = await db.execute(select(sqlfunc.count(Task.id)))
    subs = await db.execute(select(sqlfunc.count(Submission.id)))
    accepted = await db.execute(
        select(sqlfunc.count(Submission.id)).where(Submission.status == SubmissionStatus.AC)
    )

    return {
        "total_students": students.scalar(),
        "total_tasks": tasks.scalar(),
        "total_submissions": subs.scalar(),
        "total_accepted": accepted.scalar(),
    }


@router.get("/task-stats")
async def task_stats(
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(require_role(UserRole.teacher, UserRole.admin)),
):
    """Статистика по задачам: кол-во посылок, % принятых, среднее число попыток."""
    query = (
        select(
            Task.id,
            Task.title,
            sqlfunc.count(Submission.id).label("total_submissions"),
            sqlfunc.sum(
                sqlfunc.cast(Submission.status == SubmissionStatus.AC, sqlfunc.Integer)  # type: ignore
            ).label("accepted_count"),
        )
        .outerjoin(Submission, Submission.task_id == Task.id)
        .group_by(Task.id, Task.title)
        .order_by(Task.id)
    )

    result = await db.execute(query)
    rows = result.all()

    return [
        {
            "task_id": row.id,
            "title": row.title,
            "total_submissions": row.total_submissions,
            "accepted_count": row.accepted_count or 0,
            "acceptance_rate": round(
                (row.accepted_count or 0) / max(row.total_submissions, 1) * 100, 1
            ),
        }
        for row in rows
    ]


@router.get("/student-progress")
async def student_progress(
    group_id: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(require_role(UserRole.teacher, UserRole.admin)),
):
    """Прогресс студентов: решено задач, всего посылок."""
    query = (
        select(
            User.id,
            User.username,
            sqlfunc.count(sqlfunc.distinct(Submission.task_id))
            .filter(Submission.status == SubmissionStatus.AC)
            .label("tasks_solved"),
            sqlfunc.count(Submission.id).label("total_submissions"),
        )
        .outerjoin(Submission, Submission.user_id == User.id)
        .where(User.role == UserRole.student)
        .group_by(User.id, User.username)
        .order_by(sqlfunc.count(sqlfunc.distinct(Submission.task_id)).desc())
    )

    # TODO: фильтр по group_id через join с group_members

    result = await db.execute(query)
    rows = result.all()

    return [
        {
            "user_id": row.id,
            "username": row.username,
            "tasks_solved": row.tasks_solved,
            "total_submissions": row.total_submissions,
        }
        for row in rows
    ]
