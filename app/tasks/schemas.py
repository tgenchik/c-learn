from pydantic import BaseModel, Field
from datetime import datetime

from app.models.task import Difficulty


# ===== Topics =====

class TopicCreate(BaseModel):
    title: str = Field(max_length=300)
    description: str | None = None
    sort_order: int = 0


class TopicResponse(BaseModel):
    id: int
    title: str
    description: str | None
    sort_order: int
    tasks_count: int = 0

    model_config = {"from_attributes": True}


# ===== Tasks =====

class TestCaseCreate(BaseModel):
    input_data: str
    expected_output: str
    is_sample: bool = False
    sort_order: int = 0


class TestCaseResponse(BaseModel):
    id: int
    input_data: str
    expected_output: str
    is_sample: bool
    sort_order: int

    model_config = {"from_attributes": True}


class HintCreate(BaseModel):
    content: str
    cost_coins: int = 10
    sort_order: int = 0


class ForbiddenFunctionCreate(BaseModel):
    function_name: str


class TaskCreate(BaseModel):
    topic_id: int
    title: str = Field(max_length=300)
    description: str
    difficulty: Difficulty = Difficulty.easy
    time_limit_ms: int = 2000
    memory_limit_mb: int = 256
    xp_reward: int = 10
    coin_reward: int = 5
    test_cases: list[TestCaseCreate] = []
    hints: list[HintCreate] = []
    forbidden_functions: list[ForbiddenFunctionCreate] = []


class TaskListResponse(BaseModel):
    id: int
    title: str
    difficulty: Difficulty
    topic_id: int
    xp_reward: int
    coin_reward: int
    is_published: bool

    model_config = {"from_attributes": True}


class TaskDetailResponse(TaskListResponse):
    description: str
    time_limit_ms: int
    memory_limit_mb: int
    sample_tests: list[TestCaseResponse] = []
    hints_available: int = 0
    forbidden_functions: list[str] = []

    model_config = {"from_attributes": True}
