from pydantic import BaseModel
from datetime import datetime


class ProfileResponse(BaseModel):
    user_id: int
    username: str
    xp: int
    coins: int
    level: int
    current_streak: int
    max_streak: int


class LeaderboardEntry(BaseModel):
    rank: int
    username: str
    xp: int
    level: int
    tasks_solved: int


class AchievementResponse(BaseModel):
    id: int
    name: str
    description: str
    icon_url: str | None = None
    earned: bool = False
    earned_at: datetime | None = None

    model_config = {"from_attributes": True}


class BuyHintRequest(BaseModel):
    hint_id: int


class HintContentResponse(BaseModel):
    hint_id: int
    content: str
    cost_coins: int
