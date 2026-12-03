export type ClassId = 'warrior' | 'sage' | 'merchant' | 'monk' | 'diplomat'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type TaskType = 'habit' | 'quest'

export interface Task {
  id: string
  type: TaskType
  title: string
  classId: ClassId
  difficulty: Difficulty
  /** Для привычек: дни недели 0-6 (вс=0). Пусто/undefined = каждый день */
  weekdays?: number[]
  /** Для разовых задач: дата YYYY-MM-DD */
  date?: string
  /** Связь с целью (шаг цели) */
  goalId?: string
  stepId?: string
  createdAt: string
  archived: boolean
}

export interface GoalStep {
  id: string
  title: string
  done: boolean
}

export interface Goal {
  id: string
  title: string
  classId: ClassId
  deadline?: string
  steps: GoalStep[]
  createdAt: string
  archived: boolean
}

/** Запись о выполнении задачи в конкретный день */
export interface Completion {
  taskId: string
  date: string // YYYY-MM-DD
  xp: number
  classId: ClassId
  ts: number
}

/** Итог закрытого дня (для статистики) */
export interface DayRecord {
  date: string
  planned: number
  completed: number
  xp: number
}

export interface Profile {
  totalXP: number
  classXP: Record<ClassId, number>
  hp: number
  streak: number
  bestStreak: number
  /** Последний день, который был закрыт движком */
  lastClose: string | null
  history: DayRecord[]
}

/** Челлендж «30 дней» по привычке */
export interface Challenge {
  id: string
  taskId: string
  startDate: string // YYYY-MM-DD
  /** Награда +100 XP выдана */
  rewarded: boolean
}

/** Вечерняя рефлексия дня */
export interface Reflection {
  date: string // YYYY-MM-DD
  text: string
  ts: number
}

export interface GameState {
  version: 1
  profile: Profile
  tasks: Task[]
  goals: Goal[]
  completions: Completion[]
  challenges: Challenge[]
  reflections: Reflection[]
}
