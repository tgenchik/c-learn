import type {
  User, TokenResponse, Topic, TaskListItem, TaskDetail,
  Submission, LeaderboardEntry, Achievement, HintContent, Difficulty,
} from './types'

const BASE = '/api'

function getToken(): string | null {
  return localStorage.getItem('token')
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> || {}),
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(
      typeof body.detail === 'string'
        ? body.detail
        : Array.isArray(body.detail)
          ? body.detail.map((d: any) => d.msg).join(', ')
          : `HTTP ${res.status}`
    )
  }

  return res.json()
}

// ===== Auth =====
export const api = {
  register(email: string, username: string, password: string, role = 'student') {
    return request<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, username, password, role }),
    })
  },

  login(email: string, password: string) {
    return request<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },

  getMe() {
    return request<User>('/auth/me')
  },

  // ===== Topics =====
  getTopics() {
    return request<Topic[]>('/topics')
  },

  // ===== Tasks =====
  getTasks(topicId?: number, difficulty?: Difficulty) {
    const params = new URLSearchParams()
    if (topicId) params.set('topic_id', String(topicId))
    if (difficulty) params.set('difficulty', difficulty)
    const qs = params.toString()
    return request<TaskListItem[]>(`/tasks${qs ? `?${qs}` : ''}`)
  },

  getTask(id: number) {
    return request<TaskDetail>(`/tasks/${id}`)
  },

  createTask(body: any) {
    return request<TaskListItem>('/tasks', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  publishTask(id: number) {
    return request<any>(`/tasks/${id}/publish`, { method: 'PATCH' })
  },

  generateOutputs(sourceCode: string, inputs: string[], timeLimitMs = 2000) {
    return request<{ outputs: (string | null)[]; compile_error: string | null }>(
      '/tasks/generate-outputs',
      {
        method: 'POST',
        body: JSON.stringify({ source_code: sourceCode, inputs, time_limit_ms: timeLimitMs }),
      }
    )
  },

  updateTask(id: number, body: any) {
    return request<TaskListItem>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  deleteTask(id: number) {
    return fetch(`${BASE}/tasks/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
    }).then(res => {
      if (!res.ok) throw new Error('Ошибка удаления')
    })
  },

  // ===== Submissions =====
  submit(taskId: number, sourceCode: string) {
    return request<Submission>('/submissions', {
      method: 'POST',
      body: JSON.stringify({ task_id: taskId, source_code: sourceCode }),
    })
  },

  getSubmissions(taskId?: number) {
    const qs = taskId ? `?task_id=${taskId}` : ''
    return request<Submission[]>(`/submissions${qs}`)
  },

  getSubmission(id: number) {
    return request<Submission>(`/submissions/${id}`)
  },

  // ===== Gamification =====
  getLeaderboard(limit = 20) {
    return request<LeaderboardEntry[]>(`/gamification/leaderboard?limit=${limit}`)
  },

  getAchievements() {
    return request<Achievement[]>('/gamification/achievements')
  },

  buyHint(hintId: number) {
    return request<HintContent>('/gamification/hints/buy', {
      method: 'POST',
      body: JSON.stringify({ hint_id: hintId }),
    })
  },
}
