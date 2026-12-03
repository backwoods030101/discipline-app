import type { ClassId, Difficulty } from './types'

export const XP_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 10,
  medium: 25,
  hard: 50,
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Лёгкая',
  medium: 'Средняя',
  hard: 'Сложная',
}

export const MAX_HP = 100
export const HP_PENALTY_PER_MISS = 10
export const HP_REWARD_PERFECT_DAY = 10
export const HP_REVIVE = 50

/** Множитель XP за серию дней */
export function streakMultiplier(streak: number): number {
  if (streak >= 30) return 1.5
  if (streak >= 14) return 1.4
  if (streak >= 7) return 1.25
  if (streak >= 3) return 1.1
  return 1
}

export interface ClassDef {
  id: ClassId
  name: string
  color: string
  ranks: string[]
}

export const CLASSES: ClassDef[] = [
  {
    id: 'warrior',
    name: 'Воин',
    color: '#c84b32',
    ranks: ['Рекрут', 'Ополченец', 'Боец', 'Ветеран', 'Рубака', 'Капитан', 'Полководец', 'Мастер меча', 'Варлорд', 'Легенда'],
  },
  {
    id: 'sage',
    name: 'Мудрец',
    color: '#5b8dc9',
    ranks: ['Ученик', 'Чтец', 'Писец', 'Знаток', 'Исследователь', 'Философ', 'Хранитель', 'Мудрец', 'Провидец', 'Легенда'],
  },
  {
    id: 'merchant',
    name: 'Торговец',
    color: '#d69900',
    ranks: ['Подмастерье', 'Лавочник', 'Купец', 'Делец', 'Коммерсант', 'Магнат', 'Банкир', 'Торговый князь', 'Олигарх', 'Легенда'],
  },
  {
    id: 'monk',
    name: 'Монах',
    color: '#9a6fc9',
    ranks: ['Послушник', 'Аскет', 'Отшельник', 'Созерцатель', 'Наставник', 'Старец', 'Мастер', 'Гуру', 'Просветлённый', 'Легенда'],
  },
  {
    id: 'diplomat',
    name: 'Дипломат',
    color: '#6aa858',
    ranks: ['Гонец', 'Посланник', 'Переговорщик', 'Консул', 'Посол', 'Советник', 'Канцлер', 'Стратег', 'Миротворец', 'Легенда'],
  },
]

export const CLASS_MAP: Record<ClassId, ClassDef> = Object.fromEntries(
  CLASSES.map((c) => [c.id, c]),
) as Record<ClassId, ClassDef>

export const CHALLENGE_DAYS = 30
export const CHALLENGE_REWARD_XP = 100

/** Стартовый набор привычек «Фундамент» по методике книги */
export const FOUNDATION_PRESET: { title: string; classId: ClassId; difficulty: Difficulty }[] = [
  { title: 'Лечь до 23:00', classId: 'monk', difficulty: 'easy' },
  { title: 'Подъём в 6:00', classId: 'monk', difficulty: 'medium' },
  { title: 'Тренировка 30 минут', classId: 'warrior', difficulty: 'medium' },
  { title: 'День без сахара', classId: 'monk', difficulty: 'medium' },
  { title: 'Чтение 10 страниц', classId: 'sage', difficulty: 'easy' },
]
