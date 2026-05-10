# C-Learn — Веб-тренажёр по языку C с геймификацией

## Быстрый старт

### 1. Docker (рекомендуется)
```bash
# Поднять всё: API + PostgreSQL + Redis + Celery worker
docker-compose up --build

# В другом терминале — заполнить БД тестовыми данными
docker-compose exec api python -m app.seed
```

API будет доступен на http://localhost:8000  
Swagger-документация: http://localhost:8000/docs

### 2. Локально (без Docker)
```bash
# Установить зависимости
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Запустить PostgreSQL и Redis (должны быть установлены)
# Настроить .env

# Запустить API
uvicorn app.main:app --reload

# Заполнить БД
python -m app.seed

# Запустить Celery worker (для проверки решений)
celery -A app.judge.worker worker --loglevel=info
```

## Тестовые аккаунты (после seed)
| Роль          | Email                    | Пароль      |
|---------------|--------------------------|-------------|
| Админ         | admin@clearn.local       | admin123    |
| Преподаватель | teacher@clearn.local     | teacher123  |
| Студент       | student@clearn.local     | student123  |

## Структура проекта
```
c-learn/
├── app/
│   ├── main.py                # FastAPI приложение
│   ├── seed.py                # Заполнение БД тестовыми данными
│   ├── core/
│   │   ├── config.py          # Настройки из .env
│   │   └── database.py        # Подключение к PostgreSQL
│   ├── models/
│   │   ├── user.py            # User, Group, GroupMember
│   │   ├── task.py            # Topic, Task, TestCase, Hint, ForbiddenFunction
│   │   ├── submission.py      # Submission
│   │   └── gamification.py    # UserProfile, Achievement, UserAchievement, UserHint
│   ├── auth/
│   │   ├── security.py        # JWT, bcrypt
│   │   ├── dependencies.py    # get_current_user, require_role
│   │   ├── schemas.py         # Pydantic-схемы
│   │   └── router.py          # /api/auth/*
│   ├── tasks/
│   │   ├── schemas.py
│   │   └── router.py          # /api/tasks/*, /api/topics/*
│   ├── submissions/
│   │   ├── schemas.py
│   │   └── router.py          # /api/submissions/*
│   ├── gamification/
│   │   ├── schemas.py
│   │   ├── service.py         # XP, стрики, достижения
│   │   └── router.py          # /api/gamification/*
│   ├── judge/
│   │   └── worker.py          # Celery: компиляция + тесты
│   └── analytics/
│       └── router.py          # /api/analytics/* (для преподавателя)
├── alembic/                   # Миграции БД
├── tests/
├── docker-compose.yml
├── Dockerfile
├── requirements.txt
├── alembic.ini
├── .env
└── README.md
```

## API Эндпоинты

### Auth
- `POST /api/auth/register` — регистрация
- `POST /api/auth/login` — получить JWT-токен
- `GET  /api/auth/me` — текущий пользователь + профиль

### Topics & Tasks
- `GET  /api/topics` — список тем
- `POST /api/topics` — создать тему (teacher/admin)
- `GET  /api/tasks` — список задач (фильтры: topic_id, difficulty)
- `GET  /api/tasks/{id}` — детали задачи
- `POST /api/tasks` — создать задачу с тестами (teacher/admin)
- `PATCH /api/tasks/{id}/publish` — опубликовать (teacher/admin)

### Submissions
- `POST /api/submissions` — отправить решение
- `GET  /api/submissions` — мои посылки
- `GET  /api/submissions/{id}` — детали посылки

### Gamification
- `GET  /api/gamification/leaderboard` — таблица лидеров
- `GET  /api/gamification/achievements` — список достижений
- `POST /api/gamification/hints/buy` — купить подсказку

### Analytics (teacher/admin)
- `GET /api/analytics/overview` — сводка
- `GET /api/analytics/task-stats` — статистика по задачам
- `GET /api/analytics/student-progress` — прогресс студентов
