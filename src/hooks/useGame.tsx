import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ClassId, Difficulty, GameState, Goal, GoalStep, Task, TaskType } from '@/game/types'
import { CHALLENGE_REWARD_XP, FOUNDATION_PRESET, XP_BY_DIFFICULTY } from '@/game/data'
import { challengeInfo, closeMissedDays, isCompleted, todayStr, xpWithMultiplier } from '@/game/engine'
import { loadState, saveState, uid } from '@/game/storage'
import { metrikaGoal } from '@/game/metrika'

export interface NewTaskInput {
  type: TaskType
  title: string
  classId: ClassId
  difficulty: Difficulty
  weekdays?: number[]
  date?: string
  goalId?: string
  stepId?: string
  /** Сразу запустить челлендж «30 дней» (для привычек) */
  challenge?: boolean
}

export interface NewGoalInput {
  title: string
  classId: ClassId
  deadline?: string
  steps: string[]
}

interface GameApi {
  state: GameState
  today: string
  completeTask: (task: Task) => number | null
  undoTask: (task: Task) => void
  addTask: (input: NewTaskInput) => void
  updateTask: (id: string, patch: Partial<Task>) => void
  archiveTask: (id: string) => void
  addGoal: (input: NewGoalInput) => void
  updateGoal: (id: string, patch: Partial<Goal>) => void
  archiveGoal: (id: string) => void
  toggleGoalStep: (goalId: string, stepId: string) => void
  stepToToday: (goal: Goal, step: GoalStep) => void
  taskDoneToday: (taskId: string) => boolean
  addChallenge: (taskId: string) => void
  removeChallenge: (taskId: string) => void
  restartChallenge: (challengeId: string) => void
  challengeForTask: (taskId: string) => GameState['challenges'][number] | undefined
  saveReflection: (date: string, text: string) => void
  addFoundation: () => number
}

const GameContext = createContext<GameApi | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(todayStr())
  const [state, setState] = useState<GameState>(() => closeMissedDays(loadState(), todayStr()))

  // Сохранение при каждом изменении
  useEffect(() => {
    saveState(state)
  }, [state])

  // Закрытие дня при смене даты (приложение открыто через полночь)
  useEffect(() => {
    const timer = setInterval(() => {
      const now = todayStr()
      if (now !== today) {
        setToday(now)
        setState((s) => closeMissedDays(s, now))
      }
    }, 30_000)
    return () => clearInterval(timer)
  }, [today])

  const completeTask = useCallback((task: Task): number | null => {
    let gained: number | null = null
    setState((s) => {
      const date = todayStr()
      if (isCompleted(s, task.id, date)) return s
      const xp = xpWithMultiplier(XP_BY_DIFFICULTY[task.difficulty], s.profile.streak)
      gained = xp

      const newState: GameState = {
        ...s,
        profile: {
          ...s.profile,
          totalXP: s.profile.totalXP + xp,
          classXP: { ...s.profile.classXP, [task.classId]: s.profile.classXP[task.classId] + xp },
        },
        completions: [...s.completions, { taskId: task.id, date, xp, classId: task.classId, ts: Date.now() }],
      }

      // Проверка челленджа: при 30/30 выдаём награду
      const ch = newState.challenges.find((c) => c.taskId === task.id && !c.rewarded)
      if (ch) {
        const info = challengeInfo(newState, ch, date)
        if (info.status === 'done') {
          gained = xp + CHALLENGE_REWARD_XP
          return {
            ...newState,
            profile: { ...newState.profile, totalXP: newState.profile.totalXP + CHALLENGE_REWARD_XP },
            challenges: newState.challenges.map((c) => (c.id === ch.id ? { ...c, rewarded: true } : c)),
          }
        }
      }
      return newState
    })
    if (gained !== null) metrikaGoal('task_done')
    return gained
  }, [])

  const undoTask = useCallback((task: Task) => {
    setState((s) => {
      const date = todayStr()
      const comp = s.completions.find((c) => c.taskId === task.id && c.date === date)
      if (!comp) return s
      return {
        ...s,
        profile: {
          ...s.profile,
          totalXP: Math.max(0, s.profile.totalXP - comp.xp),
          classXP: {
            ...s.profile.classXP,
            [task.classId]: Math.max(0, s.profile.classXP[task.classId] - comp.xp),
          },
        },
        completions: s.completions.filter((c) => c !== comp),
      }
    })
  }, [])

  const addTask = useCallback((input: NewTaskInput) => {
    metrikaGoal(input.type === 'habit' ? 'habit_add' : 'task_add')
    setState((s) => {
      const id = uid()
      return {
        ...s,
        tasks: [
          ...s.tasks,
          {
            id,
            title: input.title.trim(),
            type: input.type,
            classId: input.classId,
            difficulty: input.difficulty,
            weekdays: input.type === 'habit' ? input.weekdays : undefined,
            date: input.type === 'quest' ? (input.date ?? todayStr()) : undefined,
            goalId: input.goalId,
            stepId: input.stepId,
            createdAt: new Date().toISOString(),
            archived: false,
          },
        ],
        challenges:
          input.type === 'habit' && input.challenge
            ? [...s.challenges, { id: uid(), taskId: id, startDate: todayStr(), rewarded: false }]
            : s.challenges,
      }
    })
  }, [])

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setState((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }))
  }, [])

  const archiveTask = useCallback((id: string) => {
    setState((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, archived: true } : t)) }))
  }, [])

  const addGoal = useCallback((input: NewGoalInput) => {
    setState((s) => ({
      ...s,
      goals: [
        ...s.goals,
        {
          id: uid(),
          title: input.title.trim(),
          classId: input.classId,
          deadline: input.deadline || undefined,
          steps: input.steps.filter((x) => x.trim()).map((title) => ({ id: uid(), title: title.trim(), done: false })),
          createdAt: new Date().toISOString(),
          archived: false,
        },
      ],
    }))
  }, [])

  const updateGoal = useCallback((id: string, patch: Partial<Goal>) => {
    setState((s) => ({ ...s, goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) }))
  }, [])

  const archiveGoal = useCallback((id: string) => {
    setState((s) => ({ ...s, goals: s.goals.map((g) => (g.id === id ? { ...g, archived: true } : g)) }))
  }, [])

  const toggleGoalStep = useCallback((goalId: string, stepId: string) => {
    setState((s) => ({
      ...s,
      goals: s.goals.map((g) =>
        g.id === goalId
          ? { ...g, steps: g.steps.map((st) => (st.id === stepId ? { ...st, done: !st.done } : st)) }
          : g,
      ),
    }))
  }, [])

  const stepToToday = useCallback((goal: Goal, step: GoalStep) => {
    setState((s) => ({
      ...s,
      tasks: [
        ...s.tasks,
        {
          id: uid(),
          type: 'quest' as const,
          title: step.title,
          classId: goal.classId,
          difficulty: 'medium' as const,
          date: todayStr(),
          goalId: goal.id,
          stepId: step.id,
          createdAt: new Date().toISOString(),
          archived: false,
        },
      ],
    }))
  }, [])

  const taskDoneToday = useCallback(
    (taskId: string) => state.completions.some((c) => c.taskId === taskId && c.date === today),
    [state.completions, today],
  )

  const addChallenge = useCallback((taskId: string) => {
    setState((s) => {
      if (s.challenges.some((c) => c.taskId === taskId)) return s
      return { ...s, challenges: [...s.challenges, { id: uid(), taskId, startDate: todayStr(), rewarded: false }] }
    })
  }, [])

  const removeChallenge = useCallback((taskId: string) => {
    setState((s) => ({ ...s, challenges: s.challenges.filter((c) => c.taskId !== taskId) }))
  }, [])

  const restartChallenge = useCallback((challengeId: string) => {
    setState((s) => ({
      ...s,
      challenges: s.challenges.map((c) =>
        c.id === challengeId ? { ...c, startDate: todayStr(), rewarded: false } : c,
      ),
    }))
  }, [])

  const challengeForTask = useCallback(
    (taskId: string) => state.challenges.find((c) => c.taskId === taskId),
    [state.challenges],
  )

  const saveReflection = useCallback((date: string, text: string) => {
    setState((s) => {
      const trimmed = text.trim()
      const rest = s.reflections.filter((r) => r.date !== date)
      return {
        ...s,
        reflections: trimmed ? [...rest, { date, text: trimmed, ts: Date.now() }] : rest,
      }
    })
  }, [])

  const addFoundation = useCallback((): number => {
    let added = 0
    setState((s) => {
      const existing = new Set(s.tasks.filter((t) => !t.archived).map((t) => t.title))
      const fresh = FOUNDATION_PRESET.filter((p) => !existing.has(p.title)).map((p) => ({
        id: uid(),
        type: 'habit' as const,
        title: p.title,
        classId: p.classId,
        difficulty: p.difficulty,
        createdAt: new Date().toISOString(),
        archived: false,
      }))
      added = fresh.length
      if (fresh.length === 0) return s
      return { ...s, tasks: [...s.tasks, ...fresh] }
    })
    return added
  }, [])

  const api = useMemo<GameApi>(
    () => ({
      state,
      today,
      completeTask,
      undoTask,
      addTask,
      updateTask,
      archiveTask,
      addGoal,
      updateGoal,
      archiveGoal,
      toggleGoalStep,
      stepToToday,
      taskDoneToday,
      addChallenge,
      removeChallenge,
      restartChallenge,
      challengeForTask,
      saveReflection,
      addFoundation,
    }),
    [state, today, completeTask, undoTask, addTask, updateTask, archiveTask, addGoal, updateGoal, archiveGoal, toggleGoalStep, stepToToday, taskDoneToday, addChallenge, removeChallenge, restartChallenge, challengeForTask, saveReflection, addFoundation],
  )

  return <GameContext.Provider value={api}>{children}</GameContext.Provider>
}

export function useGame(): GameApi {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used inside GameProvider')
  return ctx
}
