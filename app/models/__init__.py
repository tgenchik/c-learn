# Импортируем все модели, чтобы Base.metadata знал обо всех таблицах
from app.models.user import User, Group, GroupMember, UserRole
from app.models.task import Topic, Task, TestCase, ForbiddenFunction, Hint, Difficulty
from app.models.submission import Submission, SubmissionStatus
from app.models.gamification import UserProfile, Achievement, UserAchievement, UserHint

__all__ = [
    "User", "Group", "GroupMember", "UserRole",
    "Topic", "Task", "TestCase", "ForbiddenFunction", "Hint", "Difficulty",
    "Submission", "SubmissionStatus",
    "UserProfile", "Achievement", "UserAchievement", "UserHint",
]
