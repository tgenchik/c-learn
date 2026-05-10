import { useEffect, useState, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import {
  ArrowLeft, Play, Clock, HardDrive, Zap, Coins, AlertTriangle, Lightbulb, CheckCircle2, XCircle, Pencil, Trash2,
} from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import type { TaskDetail, Submission } from '../api/types'

const DEFAULT_CODE = `#include <stdio.h>

int main() {
    // Ваш код здесь

    return 0;
}
`

const statusLabel: Record<string, { text: string; color: string }> = {
  AC: { text: 'Принято!', color: 'text-success' },
  WA: { text: 'Неверный ответ', color: 'text-danger' },
  CE: { text: 'Ошибка компиляции', color: 'text-danger' },
  TLE: { text: 'Превышено время', color: 'text-warning' },
  MLE: { text: 'Превышена память', color: 'text-warning' },
  RE: { text: 'Runtime Error', color: 'text-danger' },
  FF: { text: 'Запрещённая функция', color: 'text-red-500' },
  pending: { text: 'Проверяется...', color: 'text-surface-400' },
}

const diffBadge: Record<string, string> = {
  easy: 'badge-easy', medium: 'badge-medium', hard: 'badge-hard',
}
const diffLabel: Record<string, string> = {
  easy: 'Легко', medium: 'Средне', hard: 'Сложно',
}

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user, refresh } = useAuth()
  const [task, setTask] = useState<TaskDetail | null>(null)
  const [code, setCode] = useState(DEFAULT_CODE)
  const [submitting, setSubmitting] = useState(false)
  const [lastResult, setLastResult] = useState<Submission | null>(null)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [error, setError] = useState('')
  const pollRef = useRef<ReturnType<typeof setInterval>>()

  useEffect(() => {
    if (!id) return
    api.getTask(Number(id)).then(setTask).catch(() => setError('Задача не найдена'))
    api.getSubmissions(Number(id)).then(setSubmissions).catch(() => {})

    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [id])

  const handleSubmit = async () => {
    if (!task || submitting) return
    setSubmitting(true)
    setLastResult(null)
    setError('')

    try {
      const sub = await api.submit(task.id, code)
      setLastResult(sub)

      // Поллим статус, если pending
      if (sub.status === 'pending') {
        pollRef.current = setInterval(async () => {
          try {
            const updated = await api.getSubmission(sub.id)
            setLastResult(updated)
            if (updated.status !== 'pending') {
              clearInterval(pollRef.current)
              api.getSubmissions(Number(id)).then(setSubmissions)
              if (updated.status === 'AC') refresh()
            }
          } catch {}
        }, 1500)
      } else {
        api.getSubmissions(Number(id)).then(setSubmissions)
        if (sub.status === 'AC') refresh()
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (error && !task) {
    return (
      <div className="max-w-4xl animate-fade-in">
        <Link to="/tasks" className="flex items-center gap-2 text-surface-400 hover:text-white mb-6">
          <ArrowLeft size={18} /> Назад к задачам
        </Link>
        <div className="card text-center py-12">
          <XCircle size={40} className="text-red-500 mx-auto mb-3" />
          <p className="text-surface-400">{error}</p>
        </div>
      </div>
    )
  }

  if (!task) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-6xl animate-fade-in">
      {/* Шапка */}
      <Link to="/tasks" className="flex items-center gap-2 text-surface-400 hover:text-white mb-4 text-sm">
        <ArrowLeft size={16} /> Назад к задачам
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">{task.title}</h1>
          <div className="flex items-center gap-3 mt-2">
            <span className={`badge ${diffBadge[task.difficulty]}`}>{diffLabel[task.difficulty]}</span>
            <span className="text-xs text-surface-500 flex items-center gap-1">
              <Clock size={12} /> {task.time_limit_ms}ms
            </span>
            <span className="text-xs text-surface-500 flex items-center gap-1">
              <HardDrive size={12} /> {task.memory_limit_mb}MB
            </span>
            <span className="text-xs text-xp flex items-center gap-1">
              <Zap size={12} /> +{task.xp_reward} XP
            </span>
            <span className="text-xs text-coin flex items-center gap-1">
              <Coins size={12} /> +{task.coin_reward}
            </span>
          </div>
        </div>
        {user && (user.role === 'teacher' || user.role === 'admin') && (
          <div className="flex items-center gap-2 flex-shrink-0">
            <Link to={`/tasks/${task.id}/edit`} className="btn-secondary flex items-center gap-2 text-sm">
              <Pencil size={14} /> Редактировать
            </Link>
            <button
              onClick={async () => {
                if (!confirm('Удалить задачу? Все посылки тоже удалятся.')) return
                await api.deleteTask(task.id)
                window.location.href = '/tasks'
              }}
              className="btn-danger flex items-center gap-2 text-sm"
            >
              <Trash2 size={14} /> Удалить
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Левая часть — условие */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="font-display font-semibold mb-3">Условие</h2>
            <div className="prose prose-invert prose-sm max-w-none text-surface-300 whitespace-pre-wrap">
              {task.description}
            </div>
          </div>

          {/* Примеры тестов */}
          {task.sample_tests.length > 0 && (
            <div className="card">
              <h2 className="font-display font-semibold mb-3">Примеры</h2>
              <div className="space-y-3">
                {task.sample_tests.map((tc, i) => (
                  <div key={tc.id} className="bg-surface-950 rounded-lg p-3">
                    <p className="text-xs text-surface-500 mb-2">Тест {i + 1}</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-surface-500 mb-1">Ввод:</p>
                        <pre className="font-mono text-sm text-surface-300 bg-surface-900 rounded p-2">
                          {tc.input_data || '(пусто)'}
                        </pre>
                      </div>
                      <div>
                        <p className="text-xs text-surface-500 mb-1">Вывод:</p>
                        <pre className="font-mono text-sm text-surface-300 bg-surface-900 rounded p-2">
                          {tc.expected_output}
                        </pre>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Запрещённые функции */}
          {task.forbidden_functions.length > 0 && (
            <div className="card border-red-500/20">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle size={16} className="text-red-400" />
                <h3 className="text-sm font-medium text-red-400">Запрещённые функции</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {task.forbidden_functions.map(fn => (
                  <code key={fn} className="px-2 py-0.5 bg-red-500/10 text-red-400 rounded text-xs font-mono">
                    {fn}()
                  </code>
                ))}
              </div>
            </div>
          )}

          {/* Подсказки */}
          {task.hints_available > 0 && (
            <div className="card border-amber-500/20">
              <div className="flex items-center gap-2">
                <Lightbulb size={16} className="text-amber-400" />
                <span className="text-sm text-amber-400">
                  Доступно подсказок: {task.hints_available}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Правая часть — редактор и результат */}
        <div className="space-y-4">
          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-800 flex items-center justify-between">
              <span className="text-sm font-medium text-surface-300">solution.c</span>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="btn-primary flex items-center gap-2 text-sm py-2"
              >
                <Play size={14} />
                {submitting ? 'Отправка...' : 'Отправить'}
              </button>
            </div>
            <Editor
              height="400px"
              defaultLanguage="c"
              theme="vs-dark"
              value={code}
              onChange={(v) => setCode(v || '')}
              options={{
                fontSize: 14,
                fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 12 },
                lineNumbers: 'on',
                renderLineHighlight: 'line',
                tabSize: 4,
              }}
            />
          </div>

          {/* Результат */}
          {lastResult && (
            <div className={`card border ${
              lastResult.status === 'AC' ? 'border-success/30 bg-success/5' :
              lastResult.status === 'pending' ? 'border-surface-700' :
              'border-danger/30 bg-danger/5'
            }`}>
              <div className="flex items-center gap-3 mb-2">
                {lastResult.status === 'AC' ? (
                  <CheckCircle2 size={20} className="text-success" />
                ) : lastResult.status === 'pending' ? (
                  <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <XCircle size={20} className="text-danger" />
                )}
                <span className={`font-semibold ${statusLabel[lastResult.status]?.color || 'text-surface-400'}`}>
                  {statusLabel[lastResult.status]?.text || lastResult.status}
                </span>
              </div>

              <div className="flex gap-4 text-xs text-surface-400">
                <span>Тесты: {lastResult.tests_passed}/{lastResult.tests_total}</span>
                {lastResult.execution_time_ms && <span>Время: {lastResult.execution_time_ms}ms</span>}
              </div>

              {lastResult.compile_log && (
                <pre className="mt-3 p-3 bg-surface-950 rounded-lg font-mono text-xs text-red-400 overflow-x-auto max-h-40">
                  {lastResult.compile_log}
                </pre>
              )}
            </div>
          )}

          {/* История посылок */}
          {submissions.length > 0 && (
            <div className="card">
              <h3 className="text-sm font-medium text-surface-400 mb-3">История посылок</h3>
              <div className="space-y-2">
                {submissions.slice(0, 10).map(s => (
                  <div key={s.id} className="flex items-center justify-between text-sm py-1.5 border-b border-surface-800/50 last:border-0">
                    <span className={`font-medium ${statusLabel[s.status]?.color}`}>
                      {statusLabel[s.status]?.text || s.status}
                    </span>
                    <span className="text-xs text-surface-500">
                      {s.tests_passed}/{s.tests_total} · {new Date(s.created_at).toLocaleString('ru')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
