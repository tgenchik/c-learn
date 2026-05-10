// ===== Auth =====
export type UserRole = 'student' | 'teacher' | 'admin'

export interface User {
  id: number
  email: string
  username: string
  role: UserRole
  avatar_url: string | null
  xp: number
  coins: number
  level: number
  current_streak: number
  max_streak: number
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

// ===== Topics & Tasks =====
export interface Topic {
  id: number
  title: string
  description: string | null
  sort_order: number
  tasks_count: number
}

export type Difficulty = 'easy' | 'medium' | 'hard'

export interface TaskListItem {
  id: number
  title: string
  difficulty: Difficulty
  topic_id: number
  xp_reward: number
  coin_reward: number
  is_published: boolean
}

export interface TestCase {
  id: number
  input_data: string
  expected_output: string
  is_sample: boolean
  sort_order: number
}

export interface TaskDetail extends TaskListItem {
  description: string
  time_limit_ms: number
  memory_limit_mb: number
  sample_tests: TestCase[]
  hints_available: number
  forbidden_functions: string[]
}

// ===== Submissions =====
export type SubmissionStatus = 'pending' | 'CE' | 'WA' | 'AC' | 'TLE' | 'MLE' | 'RE' | 'FF'

export interface Submission {
  id: number
  task_id: number
  status: SubmissionStatus
  tests_passed: number
  tests_total: number
  compile_log: string | null
  execution_time_ms: number | null
  memory_used_kb: number | null
  created_at: string
}

// ===== Gamification =====
export interface LeaderboardEntry {
  rank: number
  username: string
  xp: number
  level: number
  tasks_solved: number
}

export interface Achievement {
  id: number
  name: string
  description: string
  icon_url: string | null
  earned: boolean
  earned_at: string | null
}

export interface HintContent {
  hint_id: number
  content: string
  cost_coins: number
}
