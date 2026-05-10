import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, BookOpen, Trophy, Medal, User, LogOut, Flame, Zap, Coins,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Дашборд' },
  { to: '/tasks', icon: BookOpen, label: 'Задачи' },
  { to: '/leaderboard', icon: Trophy, label: 'Лидерборд' },
  { to: '/achievements', icon: Medal, label: 'Достижения' },
  { to: '/profile', icon: User, label: 'Профиль' },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-surface-900 border-r border-surface-800 flex flex-col z-40">
      {/* Логотип */}
      <div className="px-5 py-6 border-b border-surface-800">
        <h1 className="font-display text-xl font-bold tracking-tight">
          <span className="text-brand-400">C</span>
          <span className="text-white">-Learn</span>
        </h1>
        <p className="text-surface-500 text-xs mt-1">Тренажёр по языку C</p>
      </div>

      {/* Статы */}
      {user && (
        <div className="px-4 py-4 border-b border-surface-800 space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Zap size={14} className="text-xp" />
            <span className="text-surface-300">{user.xp} XP</span>
            <span className="text-surface-600 text-xs">Ур. {user.level}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Coins size={14} className="text-coin" />
            <span className="text-surface-300">{user.coins} монет</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Flame size={14} className="text-streak" />
            <span className="text-surface-300">Стрик: {user.current_streak} дн.</span>
          </div>
        </div>
      )}

      {/* Навигация */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-brand-600/15 text-brand-400'
                  : 'text-surface-400 hover:text-white hover:bg-surface-800'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Юзер и логаут */}
      <div className="px-4 py-4 border-t border-surface-800">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.username}</p>
            <p className="text-xs text-surface-500 truncate">{user?.role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 text-surface-500 hover:text-red-400 rounded-lg hover:bg-surface-800 transition-colors"
            title="Выйти"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}
