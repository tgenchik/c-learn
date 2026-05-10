import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, Filter, Zap, Coins, Plus } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import type { TaskListItem, Topic, Difficulty } from '../api/types'

const diffLabel: Record<Difficulty, string> = { easy: 'Легко', medium: 'Средне', hard: 'Сложно' }
const diffClass: Record<Difficulty, string> = { easy: 'badge-easy', medium: 'badge-medium', hard: 'badge-hard' }

export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [tasks, setTasks] = useState<TaskListItem[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  const topicId = searchParams.get('topic') ? Number(searchParams.get('topic')) : undefined
  const difficulty = searchParams.get('difficulty') as Difficulty | undefined

  useEffect(() => {
    api.getTopics().then(setTopics).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    api.getTasks(topicId, difficulty)
      .then(setTasks)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [topicId, difficulty])

  const setFilter = (key: string, val: string | null) => {
    const params = new URLSearchParams(searchParams)
    if (val) params.set(key, val)
    else params.delete(key)
    setSearchParams(params)
  }

  const currentTopic = topics.find(t => t.id === topicId)

  return (
    <div className="max-w-4xl animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Задачи</h1>
          {currentTopic && (
            <p className="text-surface-400 text-sm mt-1">Тема: {currentTopic.title}</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          {user && (user.role === 'teacher' || user.role === 'admin') && (
            <Link to="/tasks/new" className="btn-primary flex items-center gap-2 text-sm">
              <Plus size={16} /> Создать задачу
            </Link>
          )}
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-surface-500" />
            <span className="text-sm text-surface-500">{tasks.length} задач</span>
          </div>
        </div>
      </div>

      {/* Фильтры */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setFilter('topic', null)}
          className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
            !topicId ? 'bg-brand-600 text-white' : 'bg-surface-800 text-surface-400 hover:text-white'
          }`}
        >
          Все темы
        </button>
        {topics.map(t => (
          <button
            key={t.id}
            onClick={() => setFilter('topic', String(t.id))}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              topicId === t.id ? 'bg-brand-600 text-white' : 'bg-surface-800 text-surface-400 hover:text-white'
            }`}
          >
            {t.title}
          </button>
        ))}
      </div>

      {/* Фильтр сложности */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setFilter('difficulty', null)}
          className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
            !difficulty ? 'bg-surface-700 text-white' : 'bg-surface-800 text-surface-400 hover:text-white'
          }`}
        >
          Все
        </button>
        {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
          <button
            key={d}
            onClick={() => setFilter('difficulty', d)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              difficulty === d ? 'bg-surface-700 text-white' : 'bg-surface-800 text-surface-400 hover:text-white'
            }`}
          >
            {diffLabel[d]}
          </button>
        ))}
      </div>

      {/* Список задач */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="card text-center py-12">
          <BookOpen size={40} className="text-surface-600 mx-auto mb-3" />
          <p className="text-surface-400">Задач пока нет</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task, i) => (
            <Link
              key={task.id}
              to={`/tasks/${task.id}`}
              className="card flex items-center justify-between hover:border-surface-700 transition-all group animate-slide-up"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-surface-800 rounded-lg flex items-center justify-center text-sm font-mono text-surface-400 group-hover:bg-brand-600/20 group-hover:text-brand-400 transition-colors">
                  #{task.id}
                </div>
                <div>
                  <p className="font-medium group-hover:text-brand-400 transition-colors">{task.title}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className={`badge ${diffClass[task.difficulty]}`}>
                      {diffLabel[task.difficulty]}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-surface-500">
                <span className="flex items-center gap-1"><Zap size={12} className="text-xp" /> +{task.xp_reward}</span>
                <span className="flex items-center gap-1"><Coins size={12} className="text-coin" /> +{task.coin_reward}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
