"""
Скрипт начального заполнения БД.
Запуск: python -m app.seed
"""
import asyncio
from app.core.database import async_session, engine, Base
from app.models.user import User, UserRole
from app.models.gamification import UserProfile, Achievement
from app.models.task import Topic, Task, TestCase, ForbiddenFunction, Hint
from app.auth.security import hash_password

# Импортируем все модели
import app.models  # noqa


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session() as db:
        # ===== Админ =====
        admin = User(
            email="admin@clearn.local",
            username="admin",
            password_hash=hash_password("admin123"),
            role=UserRole.admin,
        )
        db.add(admin)
        await db.flush()
        db.add(UserProfile(user_id=admin.id))

        # ===== Преподаватель =====
        teacher = User(
            email="teacher@clearn.local",
            username="teacher",
            password_hash=hash_password("teacher123"),
            role=UserRole.teacher,
        )
        db.add(teacher)
        await db.flush()
        db.add(UserProfile(user_id=teacher.id))

        # ===== Тестовый студент =====
        student = User(
            email="student@clearn.local",
            username="student",
            password_hash=hash_password("student123"),
            role=UserRole.student,
        )
        db.add(student)
        await db.flush()
        db.add(UserProfile(user_id=student.id))

        # ===== Темы =====
        topics_data = [
            ("Введение в C", "Основы синтаксиса, компиляция, hello world", 1),
            ("Типы данных и переменные", "int, float, char, приведение типов", 2),
            ("Условные операторы", "if, else, switch, тернарный оператор", 3),
            ("Циклы", "for, while, do-while, break, continue", 4),
            ("Массивы", "Одномерные и многомерные массивы", 5),
            ("Указатели", "Адреса, разыменование, арифметика указателей", 6),
            ("Строки", "Работа с char[], стандартные функции", 7),
            ("Функции", "Объявление, прототипы, рекурсия", 8),
            ("Структуры", "struct, typedef, вложенные структуры", 9),
            ("Файловый ввод-вывод", "fopen, fread, fwrite, fprintf", 10),
        ]
        topic_objs = []
        for title, desc, order in topics_data:
            t = Topic(title=title, description=desc, sort_order=order)
            db.add(t)
            topic_objs.append(t)
        await db.flush()

        # ===== Пример задачи: Hello World =====
        task1 = Task(
            topic_id=topic_objs[0].id,
            title="Hello, World!",
            description=(
                "Напишите программу, которая выводит на экран строку `Hello, World!`\n\n"
                "### Формат вывода\n"
                "Одна строка: `Hello, World!`"
            ),
            difficulty="easy",
            time_limit_ms=1000,
            memory_limit_mb=128,
            xp_reward=5,
            coin_reward=2,
            created_by=teacher.id,
            is_published=True,
        )
        db.add(task1)
        await db.flush()

        db.add(TestCase(task_id=task1.id, input_data="", expected_output="Hello, World!", is_sample=True, sort_order=1))

        # ===== Пример задачи: Сумма двух чисел =====
        task2 = Task(
            topic_id=topic_objs[0].id,
            title="Сумма двух чисел",
            description=(
                "Считайте два целых числа a и b и выведите их сумму.\n\n"
                "### Формат ввода\n"
                "Два целых числа через пробел.\n\n"
                "### Формат вывода\n"
                "Одно целое число — сумма."
            ),
            difficulty="easy",
            time_limit_ms=1000,
            memory_limit_mb=128,
            xp_reward=10,
            coin_reward=5,
            created_by=teacher.id,
            is_published=True,
        )
        db.add(task2)
        await db.flush()

        db.add(TestCase(task_id=task2.id, input_data="2 3", expected_output="5", is_sample=True, sort_order=1))
        db.add(TestCase(task_id=task2.id, input_data="0 0", expected_output="0", is_sample=True, sort_order=2))
        db.add(TestCase(task_id=task2.id, input_data="-10 15", expected_output="5", is_sample=False, sort_order=3))
        db.add(TestCase(task_id=task2.id, input_data="1000000 2000000", expected_output="3000000", is_sample=False, sort_order=4))

        # Запрещённые функции (глобальные)
        for fn in ["system", "exec", "popen", "fork", "gets"]:
            db.add(ForbiddenFunction(task_id=None, function_name=fn))

        # Подсказка
        db.add(Hint(task_id=task2.id, content="Используйте scanf(\"%d %d\", &a, &b);", cost_coins=2, sort_order=1))
        db.add(Hint(task_id=task2.id, content="printf(\"%d\", a + b);", cost_coins=5, sort_order=2))

        # ===== Достижения =====
        achievements = [
            ("Первые шаги", "Решите первую задачу", "tasks_solved", 1),
            ("Десятка", "Решите 10 задач", "tasks_solved", 10),
            ("Полтинник", "Решите 50 задач", "tasks_solved", 50),
            ("Стрик 3 дня", "Занимайтесь 3 дня подряд", "streak", 3),
            ("Стрик 7 дней", "Занимайтесь неделю подряд", "streak", 7),
            ("Стрик 30 дней", "Месяц без пропусков!", "streak", 30),
            ("Новичок", "Наберите 100 XP", "xp", 100),
            ("Опытный", "Наберите 1000 XP", "xp", 1000),
        ]
        for name, desc, ctype, cval in achievements:
            db.add(Achievement(name=name, description=desc, condition_type=ctype, condition_value=cval))

        await db.commit()
        print("Seed completed!")
        print("  Admin:   admin@clearn.local / admin123")
        print("  Teacher: teacher@clearn.local / teacher123")
        print("  Student: student@clearn.local / student123")


if __name__ == "__main__":
    asyncio.run(seed())
