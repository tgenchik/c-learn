from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select, func as sqlfunc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.task import Topic, Task, TestCase, ForbiddenFunction, Hint, Difficulty
from app.models.submission import Submission
from app.auth.dependencies import get_current_user, require_role
from app.tasks.schemas import (
    TopicCreate, TopicResponse,
    TaskCreate, TaskListResponse, TaskDetailResponse,
    TestCaseResponse,
)

router = APIRouter(prefix="/api", tags=["tasks"])


# ==================== TOPICS ====================

@router.get("/topics", response_model=list[TopicResponse])
async def list_topics(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Topic).order_by(Topic.sort_order))
    topics = result.scalars().all()
    response = []
    for t in topics:
        response.append(TopicResponse(
            id=t.id,
            title=t.title,
            description=t.description,
            sort_order=t.sort_order,
            tasks_count=len(t.tasks) if t.tasks else 0,
        ))
    return response


@router.post("/topics", response_model=TopicResponse, status_code=201)
async def create_topic(
    body: TopicCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.teacher, UserRole.admin)),
):
    topic = Topic(**body.model_dump())
    db.add(topic)
    await db.flush()
    return TopicResponse(
        id=topic.id,
        title=topic.title,
        description=topic.description,
        sort_order=topic.sort_order,
        tasks_count=0,
    )


# ==================== TASKS ====================

@router.get("/tasks", response_model=list[TaskListResponse])
async def list_tasks(
    topic_id: int | None = Query(None),
    difficulty: Difficulty | None = Query(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = select(Task)
    if user.role == UserRole.student:
        query = query.where(Task.is_published == True)
    if topic_id:
        query = query.where(Task.topic_id == topic_id)
    if difficulty:
        query = query.where(Task.difficulty == difficulty)
    result = await db.execute(query.order_by(Task.id))
    return result.scalars().all()


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
async def get_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Task)
        .options(selectinload(Task.test_cases), selectinload(Task.hints), selectinload(Task.forbidden_functions))
        .where(Task.id == task_id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")
    if user.role == UserRole.student and not task.is_published:
        raise HTTPException(status_code=404, detail="Задача не найдена")

    # Студенты видят только sample-тесты, преподаватели — все
    if user.role == UserRole.student:
        sample_tests = [t for t in task.test_cases if t.is_sample]
    else:
        sample_tests = list(task.test_cases)

    return TaskDetailResponse(
        id=task.id,
        title=task.title,
        difficulty=task.difficulty,
        topic_id=task.topic_id,
        xp_reward=task.xp_reward,
        coin_reward=task.coin_reward,
        is_published=task.is_published,
        description=task.description,
        time_limit_ms=task.time_limit_ms,
        memory_limit_mb=task.memory_limit_mb,
        sample_tests=[TestCaseResponse.model_validate(t) for t in sample_tests],
        hints_available=len(task.hints),
        forbidden_functions=[f.function_name for f in task.forbidden_functions],
    )


@router.post("/tasks", response_model=TaskListResponse, status_code=201)
async def create_task(
    body: TaskCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.teacher, UserRole.admin)),
):
    task = Task(
        topic_id=body.topic_id,
        title=body.title,
        description=body.description,
        difficulty=body.difficulty,
        time_limit_ms=body.time_limit_ms,
        memory_limit_mb=body.memory_limit_mb,
        xp_reward=body.xp_reward,
        coin_reward=body.coin_reward,
        created_by=user.id,
    )
    db.add(task)
    await db.flush()

    for tc in body.test_cases:
        db.add(TestCase(task_id=task.id, **tc.model_dump()))
    for h in body.hints:
        db.add(Hint(task_id=task.id, **h.model_dump()))
    for ff in body.forbidden_functions:
        db.add(ForbiddenFunction(task_id=task.id, **ff.model_dump()))

    return task


@router.patch("/tasks/{task_id}/publish")
async def publish_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.teacher, UserRole.admin)),
):
    result = await db.execute(select(Task).where(Task.id == task_id))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")
    task.is_published = True
    return {"detail": "Задача опубликована"}


@router.put("/tasks/{task_id}", response_model=TaskListResponse)
async def update_task(
    task_id: int,
    body: TaskCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.teacher, UserRole.admin)),
):
    result = await db.execute(
        select(Task)
        .options(selectinload(Task.test_cases), selectinload(Task.hints), selectinload(Task.forbidden_functions))
        .where(Task.id == task_id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")

    task.topic_id = body.topic_id
    task.title = body.title
    task.description = body.description
    task.difficulty = body.difficulty
    task.time_limit_ms = body.time_limit_ms
    task.memory_limit_mb = body.memory_limit_mb
    task.xp_reward = body.xp_reward
    task.coin_reward = body.coin_reward

    for tc in task.test_cases:
        await db.delete(tc)
    for h in task.hints:
        await db.delete(h)
    for ff in task.forbidden_functions:
        await db.delete(ff)

    for tc in body.test_cases:
        db.add(TestCase(task_id=task.id, **tc.model_dump()))
    for h in body.hints:
        db.add(Hint(task_id=task.id, **h.model_dump()))
    for ff in body.forbidden_functions:
        db.add(ForbiddenFunction(task_id=task.id, **ff.model_dump()))

    return task


@router.delete("/tasks/{task_id}", status_code=204)
async def delete_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role(UserRole.teacher, UserRole.admin)),
):
    result = await db.execute(
        select(Task)
        .options(selectinload(Task.test_cases), selectinload(Task.hints), selectinload(Task.forbidden_functions))
        .where(Task.id == task_id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")

    for tc in task.test_cases:
        await db.delete(tc)
    for h in task.hints:
        await db.delete(h)
    for ff in task.forbidden_functions:
        await db.delete(ff)

    subs = await db.execute(select(Submission).where(Submission.task_id == task_id))
    for s in subs.scalars().all():
        await db.delete(s)

    await db.delete(task)
    return None
