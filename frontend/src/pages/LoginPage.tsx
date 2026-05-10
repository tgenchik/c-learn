import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Terminal, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const { user, login, register } = useAuth()
  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to="/" replace />

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isRegister) {
        await register(email, username, password)
      } else {
        await login(email, password)
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Левая часть — декоративная */}
      <div className="hidden lg:flex lg:w-1/2 bg-surface-900 items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-600/20 via-transparent to-brand-900/30" />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-48 h-48 bg-brand-400/5 rounded-full blur-2xl" />

        <div className="relative z-10 max-w-md px-12">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-brand-600 rounded-xl flex items-center justify-center">
              <Terminal size={24} className="text-white" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold">
                <span className="text-brand-400">C</span>-Learn
              </h1>
            </div>
          </div>

          <p className="text-surface-300 text-lg leading-relaxed mb-8">
            Интерактивный тренажёр по языку&nbsp;C с&nbsp;автоматической проверкой решений
            и&nbsp;элементами геймификации.
          </p>

          <div className="space-y-3">
            {['Автопроверка в изолированном контейнере', 'XP, монеты, стрики и достижения', 'Лидерборд и соревнования'].map((text, i) => (
              <div key={i} className="flex items-center gap-3 text-surface-400 text-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                {text}
              </div>
            ))}
          </div>

          {/* Код-пример */}
          <div className="mt-10 bg-surface-950/80 rounded-xl border border-surface-800 p-5 font-mono text-sm">
            <div className="flex gap-1.5 mb-4">
              <div className="w-3 h-3 rounded-full bg-red-500/70" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
              <div className="w-3 h-3 rounded-full bg-green-500/70" />
            </div>
            <pre className="text-surface-300">
              <span className="text-brand-400">#include</span>{' '}
              <span className="text-green-400">&lt;stdio.h&gt;</span>{'\n\n'}
              <span className="text-brand-400">int</span>{' '}
              <span className="text-yellow-300">main</span>
              <span className="text-surface-500">()</span> {'{\n'}
              {'  '}
              <span className="text-yellow-300">printf</span>
              <span className="text-surface-500">(</span>
              <span className="text-green-400">"Hello, C-Learn!"</span>
              <span className="text-surface-500">);</span>{'\n'}
              {'  '}
              <span className="text-brand-400">return</span>{' '}
              <span className="text-orange-300">0</span>
              <span className="text-surface-500">;</span>{'\n'}
              {'}'}
            </pre>
          </div>
        </div>
      </div>

      {/* Правая часть — форма */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <h2 className="font-display text-2xl font-bold mb-2">
            {isRegister ? 'Регистрация' : 'Вход'}
          </h2>
          <p className="text-surface-400 text-sm mb-8">
            {isRegister
              ? 'Создайте аккаунт для начала обучения'
              : 'Войдите в свой аккаунт'}
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-surface-400 mb-1.5">Email</label>
              <input
                type="email"
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>

            {isRegister && (
              <div>
                <label className="block text-sm text-surface-400 mb-1.5">Имя пользователя</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  required
                  minLength={3}
                />
              </div>
            )}

            <div>
              <label className="block text-sm text-surface-400 mb-1.5">Пароль</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="input-field pr-10"
                  placeholder="••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-500 hover:text-surface-300"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Подождите...' : isRegister ? 'Создать аккаунт' : 'Войти'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-surface-500">
            {isRegister ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}{' '}
            <button
              onClick={() => { setIsRegister(!isRegister); setError('') }}
              className="text-brand-400 hover:text-brand-300 font-medium"
            >
              {isRegister ? 'Войти' : 'Зарегистрироваться'}
            </button>
          </p>

          {!isRegister && (
            <div className="mt-8 p-4 bg-surface-900 rounded-lg border border-surface-800">
              <p className="text-xs text-surface-500 mb-2">Тестовые аккаунты:</p>
              <div className="space-y-1 text-xs font-mono text-surface-400">
                <div>admin@clearn.local / admin123</div>
                <div>teacher@clearn.local / teacher123</div>
                <div>student@clearn.local / student123</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
