import { useEffect, useState } from 'react'
import { User, Zap, Coins, Flame, Target, Calendar } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'
import type { Submission } from '../api/types'

export default function ProfilePage() {
  const { user } = useAuth()
  const [submissions, setSubmissions] = useState<Submission[]>([])

  useEffect(() => {
    api.getSubmissions().then(setSubmissions).catch(() => {})
  }, [])

  if (!user) return null

  const totalSubs = submissions.length
  const accepted = submissions.filter(s => s.status === 'AC').length
  const solved = new Set(submissions.filter(s => s.status === 'AC').map(s => s.task_id)).size
  const rate = totalSubs > 0 ? Math.round((accepted / totalSubs) * 100) : 0
  const xpForNext = user.level * 100
  const xpProgress = Math.min((user.xp / xpForNext) * 100, 100)

  const roleLabel: Record<string, string> = {
    student: 'Студент', teacher: 'Преподаватель', admin: 'Администратор',
  }

  return (
    <div className="max-w-2xl animate-fade-in">
      {/* Шапка профиля */}
      <div className="card mb-6">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 bg-brand-600/20 rounded-2xl flex items-center justify-center">
            <User size={36} className="text-brand-400" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">{user.username}</h1>
            <p className="text-surface-400 text-sm">{user.email}</p>
            <span className="badge bg-brand-500/15 text-brand-400 mt-2">
              {roleLabel[user.role] || user.role}
            </span>
          </div>
        </div>
      </div>

      {/* Статистика */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { icon: Zap, label: 'Уровень', value: user.level, color: 'text-xp', bg: 'bg-xp/10' },
          { icon: Coins, label: 'Монеты', value: user.coins, color: 'text-coin', bg: 'bg-coin/10' },
          { icon: Flame, label: 'Стрик', value: `${user.current_streak}д`, color: 'text-streak', bg: 'bg-streak/10' },
          { icon: Target, label: 'Решено', value: solved, color: 'text-brand-400', bg: 'bg-brand-500/10' },
        ].map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className="card text-center">
            <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mx-auto mb-2`}>
              <Icon size={18} className={color} />
            </div>
            <p className="text-xl font-bold font-display">{value}</p>
            <p className="text-xs text-surface-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Прогресс уровня */}
      <div className="card mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-semibold">Прогресс уровня</h2>
          <span className="text-sm text-surface-400">{user.xp}/{xpForNext} XP до уровня {user.level + 1}</span>
        </div>
        <div className="h-3 bg-surface-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-xp to-brand-400 rounded-full transition-all duration-700"
            style={{ width: `${xpProgress}%` }}
          />
        </div>
      </div>

      {/* Доп. статистика */}
      <div className="card">
        <h2 className="font-display font-semibold mb-4">Статистика решений</h2>
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-surface-400">Всего посылок</span>
            <span className="font-medium">{totalSubs}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-surface-400">Принято</span>
            <span className="font-medium text-success">{accepted}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-surface-400">Уникальных задач решено</span>
            <span className="font-medium">{solved}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-surface-400">Процент принятых</span>
            <span className="font-medium">{rate}%</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-surface-400">Максимальный стрик</span>
            <span className="font-medium text-streak">{user.max_streak} дней</span>
          </div>
        </div>
      </div>
    </div>
  )
}
