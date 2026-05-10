import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Zap, Coins, Flame, Trophy, BookOpen, ArrowRight, TrendingUp } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'
import type { Submission, Topic, LeaderboardEntry } from '../api/types'

export default function Dashboard() {
  const { user } = useAuth()
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])

  useEffect(() => {
    api.getSubmissions().then(setSubmissions).catch(() => {})
    api.getTopics().then(setTopics).catch(() => {})
    api.getLeaderboard(5).then(setLeaderboard).catch(() => {})
  }, [])

  if (!user) return null

  const solved = new Set(
    submissions.filter(s => s.status === 'AC').map(s => s.task_id)
  ).size

  const xpForNext = user.level * 100
  const xpProgress = Math.min((user.xp / xpForNext) * 100, 100)

  const statusLabel: Record<string, string> = {
    AC: 'Принято', WA: 'Неверный ответ', CE: 'Ошибка компиляции',
    TLE: 'Превышено время', MLE: 'Превышена память', RE: 'Runtime Error',
    FF: 'Запрещённая функция', pending: 'Проверяется...',
  }

  return (
    <div className="max-w-6xl animate-fade-in">
      {/* Приветствие */}
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold">
          Привет, <span className="text-brand-400">{user.username}</span>!
        </h1>
        <p className="text-surface-400 mt-1">Продолжай решать задачи и зарабатывать XP</p>
      </div>

      {/* Статы */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { icon: Zap, label: 'Уровень', value: user.level, sub: `${user.xp}/${xpForNext} XP`, color: 'text-xp', bg: 'bg-xp/10' },
          { icon: Coins, label: 'Монеты', value: user.coins, sub: 'Для подсказок', color: 'text-coin', bg: 'bg-coin/10' },
          { icon: Flame, label: 'Стрик', value: `${user.current_streak} дн.`, sub: `Рекорд: ${user.max_streak}`, color: 'text-streak', bg: 'bg-streak/10' },
          { icon: BookOpen, label: 'Решено', value: solved, sub: 'задач', color: 'text-brand-400', bg: 'bg-brand-500/10' },
        ].map(({ icon: Icon, label, value, sub, color, bg }) => (
          <div key={label} className="card flex items-center gap-4">
            <div className={`w-11 h-11 ${bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
              <Icon size={20} className={color} />
            </div>
            <div>
              <p className="text-2xl font-bold font-display">{value}</p>
              <p className="text-xs text-surface-500">{label} · {sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Прогресс-бар уровня */}
      <div className="card mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-surface-400">Прогресс уровня {user.level}</span>
          <span className="text-sm text-surface-500">{user.xp}/{xpForNext} XP</span>
        </div>
        <div className="h-2.5 bg-surface-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full transition-all duration-700"
            style={{ width: `${xpProgress}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Темы */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold">Темы курса</h2>
            <Link to="/tasks" className="text-sm text-brand-400 hover:text-brand-300 flex items-center gap-1">
              Все задачи <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {topics.slice(0, 6).map((topic, i) => (
              <Link
                key={topic.id}
                to={`/tasks?topic=${topic.id}`}
                className="card hover:border-surface-700 transition-colors group"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm group-hover:text-brand-400 transition-colors">
                      {topic.title}
                    </p>
                    <p className="text-xs text-surface-500 mt-1">{topic.tasks_count} задач</p>
                  </div>
                  <ArrowRight size={16} className="text-surface-600 group-hover:text-brand-400 transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Мини-лидерборд */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold">Топ игроков</h2>
            <Link to="/leaderboard" className="text-sm text-brand-400 hover:text-brand-300 flex items-center gap-1">
              Все <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card space-y-3">
            {leaderboard.map((entry) => (
              <div key={entry.rank} className="flex items-center gap-3">
                <span className={`w-6 text-center text-sm font-bold ${
                  entry.rank === 1 ? 'text-yellow-400' :
                  entry.rank === 2 ? 'text-surface-300' :
                  entry.rank === 3 ? 'text-orange-400' : 'text-surface-500'
                }`}>
                  {entry.rank}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {entry.username}
                    {entry.username === user.username && (
                      <span className="text-brand-400 ml-1">(ты)</span>
                    )}
                  </p>
                </div>
                <div className="text-xs text-surface-400 flex items-center gap-1">
                  <TrendingUp size={12} />
                  {entry.xp} XP
                </div>
              </div>
            ))}
            {leaderboard.length === 0 && (
              <p className="text-sm text-surface-500 text-center py-4">Пока пусто</p>
            )}
          </div>
        </div>
      </div>

      {/* Последние посылки */}
      {submissions.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-lg font-semibold mb-4">Последние посылки</h2>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-surface-500 text-left border-b border-surface-800">
                  <th className="pb-3 font-medium">ID</th>
                  <th className="pb-3 font-medium">Задача</th>
                  <th className="pb-3 font-medium">Статус</th>
                  <th className="pb-3 font-medium">Тесты</th>
                  <th className="pb-3 font-medium">Время</th>
                </tr>
              </thead>
              <tbody>
                {submissions.slice(0, 5).map(s => (
                  <tr key={s.id} className="border-b border-surface-800/50 last:border-0">
                    <td className="py-3 text-surface-400">#{s.id}</td>
                    <td className="py-3">
                      <Link to={`/tasks/${s.task_id}`} className="text-brand-400 hover:text-brand-300">
                        Задача #{s.task_id}
                      </Link>
                    </td>
                    <td className={`py-3 font-medium status-${s.status}`}>
                      {statusLabel[s.status] || s.status}
                    </td>
                    <td className="py-3 text-surface-400">{s.tests_passed}/{s.tests_total}</td>
                    <td className="py-3 text-surface-500">
                      {s.execution_time_ms ? `${s.execution_time_ms}ms` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
