from pydantic import BaseModel
from datetime import datetime

from app.models.submission import SubmissionStatus


class SubmitRequest(BaseModel):
    task_id: int
    source_code: str


class SubmissionResponse(BaseModel):
    id: int
    task_id: int
    status: SubmissionStatus
    tests_passed: int
    tests_total: int
    compile_log: str | None = None
    execution_time_ms: int | None = None
    memory_used_kb: int | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class SubmissionListResponse(BaseModel):
    id: int
    task_id: int
    status: SubmissionStatus
    tests_passed: int
    tests_total: int
    created_at: datetime

    model_config = {"from_attributes": True}
