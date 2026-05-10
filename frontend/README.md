# C-Learn Frontend

React + TypeScript + Vite + Tailwind CSS

## Запуск

```bash
# Установить зависимости
npm install

# Запустить dev-сервер
npm run dev
```

Откроется на http://localhost:5173

**Важно:** бэкенд должен работать на http://localhost:8000 (Vite проксирует `/api` запросы туда автоматически).

## Страницы

- `/login` — вход / регистрация
- `/` — дашборд (статы, темы, мини-лидерборд)
- `/tasks` — список задач с фильтрами по теме и сложности
- `/tasks/:id` — условие задачи + Monaco-редактор кода + отправка решений
- `/leaderboard` — таблица лидеров
- `/achievements` — достижения
- `/profile` — профиль пользователя

## Стек

- **React 18** + TypeScript
- **React Router** — навигация
- **Monaco Editor** — редактор кода (тот же что в VS Code)
- **Tailwind CSS** — стили
- **Lucide React** — иконки
- **Vite** — сборка, proxy к бэкенду
