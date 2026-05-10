import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Plus, Trash2, Save, Eye, EyeOff, Lightbulb, ShieldBan, FlaskConical,
} from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import ReferenceRunner from '../components/ReferenceRunner'
import BulkTestsInput from '../components/BulkTestsInput'
import type { Topic, Difficulty } from '../api/types'

interface TestCaseForm {
  input_data: string
  expected_output: string
  is_sample: boolean
  sort_order: number
}

interface HintForm {
  content: string
  cost_coins: number
  sort_order: number
}

const emptyTest = (): TestCaseForm => ({
  input_data: '', expected_output: '', is_sample: false, sort_order: 0,
})

const emptyHint = (): HintForm => ({
  content: '', cost_coins: 10, sort_order: 0,
})

export default function TaskCreatePage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [topics, setTopics] = useState<Topic[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Поля формы
  const [topicId, setTopicId] = useState<number>(0)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [timeLimitMs, setTimeLimitMs] = useState(2000)
  const [memoryLimitMb, setMemoryLimitMb] = useState(256)
  const [xpReward, setXpReward] = useState(10)
  const [coinReward, setCoinReward] = useState(5)

  const [testCases, setTestCases] = useState<TestCaseForm[]>([emptyTest()])
  const [hints, setHints] = useState<HintForm[]>([])
  const [forbiddenFns, setForbiddenFns] = useState<string[]>([])
  const [newForbidden, setNewForbidden] = useState('')

  useEffect(() => {
    api.getTopics().then(t => {
      setTopics(t)
      if (t.length > 0 && topicId === 0) setTopicId(t[0].id)
    })
  }, [])

  // Тесты
  const addTest = () => setTestCases([...testCases, emptyTest()])
  const removeTest = (i: number) => setTestCases(testCases.filter((_, idx) => idx !== i))
  const updateTest = (i: number, field: keyof TestCaseForm, value: any) => {
    const copy = [...testCases]
    copy[i] = { ...copy[i], [field]: value }
    setTestCases(copy)
  }

  // Подсказки
  const addHint = () => setHints([...hints, emptyHint()])
  const removeHint = (i: number) => setHints(hints.filter((_, idx) => idx !== i))
  const updateHint = (i: number, field: keyof HintForm, value: any) => {
    const copy = [...hints]
    copy[i] = { ...copy[i], [field]: value }
    setHints(copy)
  }

  // Запрещённые функции
  const addForbidden = () => {
    const fn = newForbidden.trim()
    if (fn && !forbiddenFns.includes(fn)) {
      setForbiddenFns([...forbiddenFns, fn])
      setNewForbidden('')
    }
  }
  const removeForbidden = (fn: string) => setForbiddenFns(forbiddenFns.filter(f => f !== fn))

  const handleSubmit = async (publish: boolean) => {
    setError('')
    setSuccess('')

    if (!title.trim()) return setError('Введите название задачи')
    if (!description.trim()) return setError('Введите описание задачи')
    if (!topicId) return setError('Выберите тему')
    if (testCases.length === 0) return setError('Добавьте хотя бы один тест')

    const emptyTests = testCases.some(t => t.expected_output.trim() === '')
    if (emptyTests) return setError('У всех тестов должен быть ожидаемый вывод')

    setSaving(true)
    try {
      const body = {
        topic_id: topicId,
        title: title.trim(),
        description: description.trim(),
        difficulty,
        time_limit_ms: timeLimitMs,
        memory_limit_mb: memoryLimitMb,
        xp_reward: xpReward,
        coin_reward: coinReward,
        test_cases: testCases.map((tc, i) => ({ ...tc, sort_order: i + 1 })),
        hints: hints.map((h, i) => ({ ...h, sort_order: i + 1 })),
        forbidden_functions: forbiddenFns.map(fn => ({ function_name: fn })),
      }

      const task = await api.createTask(body)

      if (publish) {
        await api.publishTask(task.id)
      }

      setSuccess(`Задача "${task.title}" создана${publish ? ' и опубликована' : ''}!`)
      setTimeout(() => navigate(`/tasks/${task.id}`), 1500)
    } catch (err: any) {
      setError(err.message || 'Ошибка при создании задачи')
    } finally {
      setSaving(false)
    }
  }

  if (!user || (user.role !== 'teacher' && user.role !== 'admin')) {
    return (
      <div className="max-w-2xl animate-fade-in">
        <div className="card text-center py-12">
          <ShieldBan size={40} className="text-red-500 mx-auto mb-3" />
          <p className="text-surface-400">Только преподаватели и администраторы могут создавать задачи</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl animate-fade-in">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-surface-400 hover:text-white mb-4 text-sm">
        <ArrowLeft size={16} /> Назад
      </button>

      <h1 className="font-display text-2xl font-bold mb-6">Новая задача</h1>

      {error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Основные поля */}
        <div className="lg:col-span-2 space-y-5">
          {/* Название */}
          <div className="card">
            <label className="block text-sm text-surface-400 mb-1.5">Название задачи</label>
            <input
              type="text"
              className="input-field"
              placeholder="Например: Сумма двух чисел"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>

          {/* Описание */}
          <div className="card">
            <label className="block text-sm text-surface-400 mb-1.5">Описание (поддерживается Markdown)</label>
            <textarea
              className="input-field min-h-[200px] font-mono text-sm"
              placeholder={`Напишите программу, которая...\n\n### Формат ввода\nОписание входных данных.\n\n### Формат вывода\nОписание выходных данных.`}
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          {/* Тесты */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FlaskConical size={18} className="text-brand-400" />
                <h2 className="font-display font-semibold">Тесты</h2>
                <span className="text-xs text-surface-500">({testCases.length})</span>
              </div>
              <div className="flex items-center gap-2">
                <BulkTestsInput onAdd={(newTests) => setTestCases([...testCases, ...newTests])} />
                <button onClick={addTest} className="btn-secondary text-xs flex items-center gap-1.5 py-1.5 px-3">
                  <Plus size={14} /> Добавить тест
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {testCases.map((tc, i) => (
                <div key={i} className="bg-surface-950 rounded-lg p-4 relative group">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-surface-500">Тест {i + 1}</span>
                      <button
                        onClick={() => updateTest(i, 'is_sample', !tc.is_sample)}
                        className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full transition-colors ${
                          tc.is_sample
                            ? 'bg-brand-500/15 text-brand-400'
                            : 'bg-surface-800 text-surface-500 hover:text-surface-300'
                        }`}
                        title={tc.is_sample ? 'Виден студенту (пример)' : 'Скрытый тест'}
                      >
                        {tc.is_sample ? <Eye size={12} /> : <EyeOff size={12} />}
                        {tc.is_sample ? 'Пример' : 'Скрытый'}
                      </button>
                    </div>
                    {testCases.length > 1 && (
                      <button
                        onClick={() => removeTest(i)}
                        className="text-surface-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-surface-500 mb-1">Ввод (stdin)</label>
                      <textarea
                        className="input-field font-mono text-sm min-h-[80px]"
                        placeholder="Входные данные..."
                        value={tc.input_data}
                        onChange={e => updateTest(i, 'input_data', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-surface-500 mb-1">Ожидаемый вывод (stdout)</label>
                      <textarea
                        className="input-field font-mono text-sm min-h-[80px]"
                        placeholder="Ожидаемый результат..."
                        value={tc.expected_output}
                        onChange={e => updateTest(i, 'expected_output', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Эталонное решение */}
          <ReferenceRunner
            testCases={testCases}
            onUpdateTests={setTestCases}
            timeLimitMs={timeLimitMs}
          />

          {/* Подсказки */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Lightbulb size={18} className="text-amber-400" />
                <h2 className="font-display font-semibold">Подсказки</h2>
                <span className="text-xs text-surface-500">({hints.length})</span>
              </div>
              <button onClick={addHint} className="btn-secondary text-xs flex items-center gap-1.5 py-1.5 px-3">
                <Plus size={14} /> Добавить подсказку
              </button>
            </div>

            {hints.length === 0 ? (
              <p className="text-sm text-surface-500 text-center py-4">Подсказок пока нет</p>
            ) : (
              <div className="space-y-3">
                {hints.map((h, i) => (
                  <div key={i} className="bg-surface-950 rounded-lg p-4 relative group">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-surface-500">Подсказка {i + 1}</span>
                      <button
                        onClick={() => removeHint(i)}
                        className="text-surface-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <textarea
                      className="input-field font-mono text-sm min-h-[60px] mb-2"
                      placeholder="Текст подсказки..."
                      value={h.content}
                      onChange={e => updateHint(i, 'content', e.target.value)}
                    />
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-surface-500">Цена:</label>
                      <input
                        type="number"
                        className="input-field w-24 text-sm py-1.5"
                        min={0}
                        value={h.cost_coins}
                        onChange={e => updateHint(i, 'cost_coins', Number(e.target.value))}
                      />
                      <span className="text-xs text-surface-500">монет</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Сайдбар — настройки */}
        <div className="space-y-5">
          {/* Тема */}
          <div className="card">
            <label className="block text-sm text-surface-400 mb-1.5">Тема</label>
            <select
              className="input-field"
              value={topicId}
              onChange={e => setTopicId(Number(e.target.value))}
            >
              {topics.map(t => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>

          {/* Сложность */}
          <div className="card">
            <label className="block text-sm text-surface-400 mb-2">Сложность</label>
            <div className="flex gap-2">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                    difficulty === d
                      ? d === 'easy' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : d === 'medium' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : 'bg-surface-800 text-surface-500 border border-transparent hover:text-surface-300'
                  }`}
                >
                  {d === 'easy' ? 'Легко' : d === 'medium' ? 'Средне' : 'Сложно'}
                </button>
              ))}
            </div>
          </div>

          {/* Лимиты */}
          <div className="card space-y-3">
            <h3 className="text-sm font-medium text-surface-400">Лимиты</h3>
            <div>
              <label className="text-xs text-surface-500">Время (мс)</label>
              <input
                type="number"
                className="input-field text-sm mt-1"
                min={100}
                max={30000}
                step={100}
                value={timeLimitMs}
                onChange={e => setTimeLimitMs(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="text-xs text-surface-500">Память (МБ)</label>
              <input
                type="number"
                className="input-field text-sm mt-1"
                min={16}
                max={1024}
                value={memoryLimitMb}
                onChange={e => setMemoryLimitMb(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Награда */}
          <div className="card space-y-3">
            <h3 className="text-sm font-medium text-surface-400">Награда</h3>
            <div>
              <label className="text-xs text-surface-500">XP</label>
              <input
                type="number"
                className="input-field text-sm mt-1"
                min={0}
                value={xpReward}
                onChange={e => setXpReward(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="text-xs text-surface-500">Монеты</label>
              <input
                type="number"
                className="input-field text-sm mt-1"
                min={0}
                value={coinReward}
                onChange={e => setCoinReward(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Запрещённые функции */}
          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <ShieldBan size={16} className="text-red-400" />
              <h3 className="text-sm font-medium text-surface-400">Запрещённые функции</h3>
            </div>
            <p className="text-xs text-surface-600 mb-3">
              Глобальные (system, fork, gets...) действуют всегда. Здесь — дополнительные для этой задачи.
            </p>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                className="input-field text-sm flex-1"
                placeholder="strlen"
                value={newForbidden}
                onChange={e => setNewForbidden(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addForbidden())}
              />
              <button onClick={addForbidden} className="btn-secondary py-2 px-3">
                <Plus size={14} />
              </button>
            </div>
            {forbiddenFns.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {forbiddenFns.map(fn => (
                  <span key={fn} className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-500/10 text-red-400 rounded text-xs font-mono">
                    {fn}()
                    <button onClick={() => removeForbidden(fn)} className="hover:text-red-300">
                      <Trash2 size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Кнопки */}
          <div className="space-y-2">
            <button
              onClick={() => handleSubmit(true)}
              disabled={saving}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              <Save size={16} />
              {saving ? 'Сохранение...' : 'Создать и опубликовать'}
            </button>
            <button
              onClick={() => handleSubmit(false)}
              disabled={saving}
              className="btn-secondary w-full"
            >
              Сохранить как черновик
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
