import { Award, BookOpen, Flame, Footprints, Layers, Medal, Shield, Sparkles, Star, Trophy, type LucideIcon } from 'lucide-react'
import type { GameState } from './types'
import { levelFromXP } from './engine'

export interface Badge {
  id: string
  title: string
  desc: string
  icon: LucideIcon
}

export const BADGES: Badge[] = [
  { id: 'first-step', title: 'Первый шаг', desc: 'Выполнена первая задача', icon: Footprints },
  { id: 'xp-100', title: 'Первая сотня', desc: 'Набрано 100 XP', icon: Award },
  { id: 'xp-1000', title: 'Тысяча опыта', desc: 'Набрано 1000 XP', icon: Trophy },
  { id: 'streak-7', title: 'Неделя огня', desc: 'Серия 7 дней подряд', icon: Flame },
  { id: 'streak-30', title: 'Несгибаемый', desc: 'Серия 30 дней подряд', icon: Shield },
  { id: 'perfect-3', title: 'Идеальные дни', desc: 'Три дня без единого пропуска', icon: Sparkles },
  { id: 'challenge-done', title: '30 дней позади', desc: 'Пройден челлендж «30 дней»', icon: Medal },
  { id: 'diary-5', title: 'Летописец', desc: 'Пять записей в дневнике успехов', icon: BookOpen },
  { id: 'system-5', title: 'Система', desc: 'Пять активных привычек одновременно', icon: Layers },
  { id: 'level-5', title: 'Ветеран пути', desc: 'Достигнут 5 уровень героя', icon: Star },
]

export const BADGE_MAP: Record<string, Badge> = Object.fromEntries(BADGES.map((b) => [b.id, b]))

/** Вычисляет id разблокированных достижений из текущего состояния */
export function unlockedBadges(state: GameState): string[] {
  const p = state.profile
  const perfectDays = p.history.filter((d) => d.planned > 0 && d.completed === d.planned).length
  const activeHabits = state.tasks.filter((t) => t.type === 'habit' && !t.archived).length
  const out: string[] = []

  if (state.completions.length >= 1) out.push('first-step')
  if (p.totalXP >= 100) out.push('xp-100')
  if (p.totalXP >= 1000) out.push('xp-1000')
  if (p.streak >= 7 || p.bestStreak >= 7) out.push('streak-7')
  if (p.streak >= 30 || p.bestStreak >= 30) out.push('streak-30')
  if (perfectDays >= 3) out.push('perfect-3')
  if (state.challenges.some((c) => c.rewarded)) out.push('challenge-done')
  if (state.reflections.length >= 5) out.push('diary-5')
  if (activeHabits >= 5) out.push('system-5')
  if (levelFromXP(p.totalXP).level >= 5) out.push('level-5')

  return out
}
