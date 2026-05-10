import { useEffect, useState } from 'react'
import { Trophy, TrendingUp, Zap, Target } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import type { LeaderboardEntry } from '../api/types'

export default function LeaderboardPage() {
  const { user } = useAuth()
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getLeaderboard(50)
      .then(setEntries)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const rankBg = (rank: number) => {
    if (rank === 1) return 'bg-yellow-500/10 border-yellow-500/20'
    if (rank === 2) return 'bg-surface-400/5 border-surface-400/20'
    if (rank === 3) return 'bg-orange-500/10 border-orange-500/20'
    return 'bg-surface-900 border-surface-800'
  }

  const rankIcon = (rank: number) => {
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return `#${rank}`
  }

  return (
    <div className="max-w-2xl animate-fade-in">
      <div className="flex items-center gap-3 mb-8">
        <Trophy size={28} className="text-yellow-400" />
        <h1 className="font-display text-2xl font-bold">Лидерборд</h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : entries.length === 0 ? (
        <div className="card text-center py-12">
          <Trophy size={40} className="text-surface-600 mx-auto mb-3" />
          <p className="text-surface-400">Пока никто не решал задачи</p>
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map((entry, i) => {
            const isMe = entry.username === user?.username
            return (
              <div
                key={entry.rank}
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${rankBg(entry.rank)} ${
                  isMe ? 'ring-1 ring-brand-500/30' : ''
                }`}
                style={{ animationDelay: `${i * 30}ms` }}
              >
                <div className="w-10 text-center text-lg font-bold">
                  {rankIcon(entry.rank)}
                </div>

                <div className="flex-1 min-w-0">
                  <p className={`font-semibold ${isMe ? 'text-brand-400' : 'text-white'}`}>
                    {entry.username}
                    {isMe && <span className="text-xs text-brand-400/70 ml-2">(ты)</span>}
                  </p>
                  <p className="text-xs text-surface-500">Уровень {entry.level}</p>
                </div>

                <div className="flex items-center gap-5 text-sm">
                  <div className="text-center">
                    <div className="flex items-center gap-1 text-xp">
                      <Zap size={14} />
                      <span className="font-semibold">{entry.xp}</span>
                    </div>
                    <p className="text-xs text-surface-500">XP</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center gap-1 text-brand-400">
                      <Target size={14} />
                      <span className="font-semibold">{entry.tasks_solved}</span>
                    </div>
                    <p className="text-xs text-surface-500">Решено</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
