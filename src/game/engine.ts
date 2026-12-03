import type { ClassId, DayRecord, GameState, Task } from './types'
import {
  CLASS_MAP,
  HP_PENALTY_PER_MISS,
  HP_REWARD_PERFECT_DAY,
  HP_REVIVE,
  MAX_HP,
  XP_BY_DIFFICULTY,
  streakMultiplier,
} from './data'

// ---------- Даты ----------

export function todayStr(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return todayStr(d)
}

// ---------- Уровни ----------

/** XP, необходимый для перехода с уровня n на n+1 */
export function xpForLevel(n: number): number {
  return Math.round(100 * Math.pow(n, 1.5))
}

export interface LevelInfo {
  level: number
  /** XP внутри текущего уровня */
  current: number
  /** XP до следующего уровня */
  needed: number
  progress: number // 0..1
}

export function levelFromXP(xp: number): LevelInfo {
  let level = 1
  let rest = xp
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level)
    level++
  }
  const needed = xpForLevel(level)
  return { level, current: rest, needed, progress: Math.min(1, rest / needed) }
}

/** Звание класса по XP ветки (10 рангов, кап на 10-м) */
export function classRank(classId: ClassId, xp: number): { rank: string; level: number; progress: LevelInfo } {
  const info = levelFromXP(xp)
  const capped = Math.min(info.level, 10)
  const ranks = CLASS_MAP[classId].ranks
  return { rank: ranks[capped - 1], level: capped, progress: info }
}

// ---------- Планирование ----------

/** Задачи, запланированные на дату (активные, не архивные) */
export function plannedTasks(tasks: Task[], date: string): Task[] {
  const weekday = parseDate(date).getDay()
  return tasks.filter((t) => {
    if (t.archived) return false
    // задача не может быть запланирована раньше даты создания
    if (t.createdAt.slice(0, 10) > date) return false
    if (t.type === 'quest') return t.date === date
    // привычка
    if (!t.weekdays || t.weekdays.length === 0) return true
    return t.weekdays.includes(weekday)
  })
}

export function isCompleted(state: GameState, taskId: string, date: string): boolean {
  return state.completions.some((c) => c.taskId === taskId && c.date === date)
}

// ---------- Закрытие дня ----------

/**
 * Закрывает все дни от lastClose (или первой активности) до вчера.
 * За каждый день: штрафы HP за пропуски, +HP за идеальный день, пересчёт streak.
 */
export function closeMissedDays(state: GameState, today: string): GameState {
  let start = state.profile.lastClose
  if (!start) {
    // первый запуск — считаем вчерашний день стартом истории, штрафов нет
    if (state.tasks.length === 0 && state.completions.length === 0) {
      return { ...state, profile: { ...state.profile, lastClose: addDays(today, -1) } }
    }
    const dates = [
      ...state.tasks.map((t) => t.createdAt.slice(0, 10)),
      ...state.completions.map((c) => c.date),
    ]
    start = dates.length ? addDays(dates.sort()[0], -1) : addDays(today, -1)
  }

  let day = addDays(start, 1)
  if (day >= today) {
    return state.profile.lastClose ? state : { ...state, profile: { ...state.profile, lastClose: start } }
  }

  let { hp, streak, bestStreak } = state.profile
  const history: DayRecord[] = [...state.profile.history]
  const brokenAt: string[] = []

  while (day < today) {
    const planned = plannedTasks(state.tasks, day)
    const done = planned.filter((t) => isCompleted(state, t.id, day))
    const missed = planned.length - done.length
    const xp = done.reduce((s, t) => s + XP_BY_DIFFICULTY[t.difficulty], 0)

    if (planned.length > 0) {
      if (missed > 0) {
        hp -= missed * HP_PENALTY_PER_MISS
      }
      if (missed === 0) {
        hp = Math.min(MAX_HP, hp + HP_REWARD_PERFECT_DAY)
        streak += 1
      } else if (done.length > 0) {
        streak += 1 // день засчитан, серия живёт
      } else {
        streak = 0 // день полностью провален
      }
      if (hp <= 0) {
        hp = HP_REVIVE
        streak = 0
        brokenAt.push(day)
      }
      bestStreak = Math.max(bestStreak, streak)
      history.push({ date: day, planned: planned.length, completed: done.length, xp })
    }
    day = addDays(day, 1)
  }

  return {
    ...state,
    profile: { ...state.profile, hp, streak, bestStreak, lastClose: addDays(today, -1), history: history.slice(-90) },
  }
}

// ---------- Челлендж «30 дней» ----------

export type ChallengeStatus = 'active' | 'done' | 'broken'

export interface ChallengeInfo {
  status: ChallengeStatus
  /** Выполненных дней подряд от старта (включая сегодня, если отмечен) */
  progress: number
  /** Побит на этой дате (для broken) */
  brokenAt: string | null
  /** Сегодня отмечен */
  todayDone: boolean
  /** Календарь 30 дней: 'done' | 'missed' | 'today' | 'future' */
  cells: { date: string; state: 'done' | 'missed' | 'today-done' | 'today' | 'future' }[]
}

export function challengeInfo(state: GameState, ch: { startDate: string; taskId: string }, today: string): ChallengeInfo {
  const doneDates = new Set(state.completions.filter((c) => c.taskId === ch.taskId).map((c) => c.date))
  const cells: ChallengeInfo['cells'] = []
  let progress = 0
  let brokenAt: string | null = null
  const end = addDays(ch.startDate, 29)

  let day = ch.startDate
  while (true) {
    const done = doneDates.has(day)
    if (day === today) {
      cells.push({ date: day, state: done ? 'today-done' : 'today' })
      if (done) progress += brokenAt ? 0 : 1
    } else if (day < today) {
      if (done) {
        cells.push({ date: day, state: 'done' })
        if (!brokenAt) progress++
      } else {
        cells.push({ date: day, state: 'missed' })
        if (!brokenAt && day <= end) brokenAt = day
      }
    } else {
      cells.push({ date: day, state: 'future' })
    }
    if (day >= end) break
    day = addDays(day, 1)
    if (cells.length > 40) break // страховка от бесконечного цикла
  }

  const status: ChallengeStatus = brokenAt ? 'broken' : progress >= 30 ? 'done' : 'active'
  return {
    status,
    progress,
    brokenAt,
    todayDone: doneDates.has(today),
    cells,
  }
}

// ---------- Начисление XP ----------

export function xpWithMultiplier(base: number, streak: number): number {
  return Math.round(base * streakMultiplier(streak))
}
