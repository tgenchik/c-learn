from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.models.task import Task
from app.models.submission import Submission, SubmissionStatus
from app.auth.dependencies import get_current_user
from app.submissions.schemas import SubmitRequest, SubmissionResponse, SubmissionListResponse

router = APIRouter(prefix="/api/submissions", tags=["submissions"])


@router.post("", response_model=SubmissionResponse, status_code=201)
async def submit_solution(
    body: SubmitRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(select(Task).where(Task.id == body.task_id))
    task = result.scalar_one_or_none()
    if not task or not task.is_published:
        raise HTTPException(status_code=404, detail="Задача не найдена")

    submission = Submission(
        user_id=user.id,
        task_id=body.task_id,
        source_code=body.source_code,
        status=SubmissionStatus.pending,
        tests_total=len(task.test_cases) if task.test_cases else 0,
    )
    db.add(submission)
    await db.commit()

    from app.judge.worker import judge_submission
    judge_submission.delay(submission.id)

    return submission


@router.get("", response_model=list[SubmissionListResponse])
async def list_my_submissions(
    task_id: int | None = Query(None),
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = select(Submission).where(Submission.user_id == user.id)
    if task_id:
        query = query.where(Submission.task_id == task_id)
    query = query.order_by(Submission.created_at.desc()).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{submission_id}", response_model=SubmissionResponse)
async def get_submission(
    submission_id: int,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Submission).where(Submission.id == submission_id)
    )
    submission = result.scalar_one_or_none()
    if not submission:
        raise HTTPException(status_code=404, detail="Посылка не найдена")
    if submission.user_id != user.id and user.role.value == "student":
        raise HTTPException(status_code=403, detail="Нет доступа")
    return submission
