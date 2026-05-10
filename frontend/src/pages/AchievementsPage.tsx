import { useEffect, useState } from 'react'
import { Medal, Lock, CheckCircle2 } from 'lucide-react'
import { api } from '../api/client'
import type { Achievement } from '../api/types'

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getAchievements()
      .then(setAchievements)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const earned = achievements.filter(a => a.earned)
  const locked = achievements.filter(a => !a.earned)

  return (
    <div className="max-w-3xl animate-fade-in">
      <div className="flex items-center gap-3 mb-2">
        <Medal size={28} className="text-amber-400" />
        <h1 className="font-display text-2xl font-bold">Достижения</h1>
      </div>
      <p className="text-surface-400 text-sm mb-8">
        Получено: {earned.length} из {achievements.length}
      </p>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Полученные */}
          {earned.length > 0 && (
            <div className="mb-8">
              <h2 className="text-sm font-medium text-surface-500 mb-4 uppercase tracking-wider">Получены</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {earned.map((a, i) => (
                  <div
                    key={a.id}
                    className="card border-amber-500/20 bg-amber-500/5 flex items-center gap-4 animate-slide-up"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <div className="w-12 h-12 bg-amber-500/15 rounded-xl flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 size={24} className="text-amber-400" />
                    </div>
                    <div>
                      <p className="font-semibold text-amber-300">{a.name}</p>
                      <p className="text-xs text-surface-400 mt-0.5">{a.description}</p>
                      {a.earned_at && (
                        <p className="text-xs text-surface-600 mt-1">
                          {new Date(a.earned_at).toLocaleDateString('ru')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Заблокированные */}
          {locked.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-surface-500 mb-4 uppercase tracking-wider">Ещё не получены</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {locked.map((a, i) => (
                  <div
                    key={a.id}
                    className="card opacity-60 flex items-center gap-4"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <div className="w-12 h-12 bg-surface-800 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Lock size={20} className="text-surface-600" />
                    </div>
                    <div>
                      <p className="font-medium text-surface-400">{a.name}</p>
                      <p className="text-xs text-surface-600 mt-0.5">{a.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
