import type { GameState, Profile } from './types'
import { MAX_HP } from './data'

const KEY = 'discipline-path-save-v1'

export function emptyProfile(): Profile {
  return {
    totalXP: 0,
    classXP: { warrior: 0, sage: 0, merchant: 0, monk: 0, diplomat: 0 },
    hp: MAX_HP,
    streak: 0,
    bestStreak: 0,
    lastClose: null,
    history: [],
  }
}

export function emptyState(): GameState {
  return { version: 1, profile: emptyProfile(), tasks: [], goals: [], completions: [], challenges: [], reflections: [] }
}

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as GameState
    if (parsed.version !== 1) return emptyState()
    return { ...emptyState(), ...parsed, profile: { ...emptyProfile(), ...parsed.profile } }
  } catch {
    return emptyState()
  }
}

export function saveState(state: GameState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // хранилище переполнено или недоступно — молча пропускаем
  }
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36)
}
