import { useEffect, useRef, useState } from 'react'
import { Archive, Flame, Plus, X } from 'lucide-react'
import type { ClassId, Difficulty, Goal, Task, TaskType } from '@/game/types'
import { CHALLENGE_DAYS, CHALLENGE_REWARD_XP, CLASSES, DIFFICULTY_LABEL, XP_BY_DIFFICULTY } from '@/game/data'
import { todayStr } from '@/game/engine'
import { useGame } from '@/hooks/useGame'
import { ClassIcon } from './ui-bits'

export type SheetMode =
  | { kind: 'add'; taskType: TaskType }
  | { kind: 'add-goal' }
  | { kind: 'edit-task'; task: Task }
  | { kind: 'edit-goal'; goal: Goal }

const WEEKDAY_LABELS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] // Пн первым

export function EntitySheet({ mode, onClose }: { mode: SheetMode; onClose: () => void }) {
  const { addTask, updateTask, archiveTask, addGoal, updateGoal, archiveGoal, addChallenge, removeChallenge, challengeForTask } = useGame()

  const editingTask = mode.kind === 'edit-task' ? mode.task : null
  const editingGoal = mode.kind === 'edit-goal' ? mode.goal : null

  const [type, setType] = useState<TaskType | 'goal'>(
    mode.kind === 'add-goal' || mode.kind === 'edit-goal' ? 'goal' : mode.kind === 'edit-task' ? mode.task.type : mode.taskType,
  )
  const [title, setTitle] = useState(editingTask?.title ?? editingGoal?.title ?? '')
  const [classId, setClassId] = useState<ClassId>(editingTask?.classId ?? editingGoal?.classId ?? 'warrior')
  const [difficulty, setDifficulty] = useState<Difficulty>(editingTask?.difficulty ?? 'medium')
  const [weekdays, setWeekdays] = useState<number[]>(editingTask?.weekdays ?? [1, 2, 3, 4, 5, 6, 0])
  const [date, setDate] = useState(editingTask?.date ?? todayStr())
  const [deadline, setDeadline] = useState(editingGoal?.deadline ?? '')
  const [steps, setSteps] = useState<string[]>(
    editingGoal ? editingGoal.steps.map((s) => s.title) : [''],
  )
  const [challenge, setChallenge] = useState(() =>
    editingTask ? Boolean(challengeForTask(editingTask.id)) : false,
  )

  const overlayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const isGoal = type === 'goal'
  const valid = title.trim().length > 0 && (!isGoal || steps.some((s) => s.trim()))

  const submit = () => {
    if (!valid) return
    if (isGoal) {
      const payload = { title, classId, deadline: deadline || undefined, steps: steps.filter((s) => s.trim()) }
      if (editingGoal) {
        updateGoal(editingGoal.id, {
          title: title.trim(),
          classId,
          deadline: deadline || undefined,
          steps: payload.steps.map((t, i) => editingGoal.steps[i] && editingGoal.steps[i].title === t
            ? editingGoal.steps[i]
            : { id: Math.random().toString(36).slice(2, 9), title: t, done: false }),
        })
      } else {
        addGoal(payload)
      }
    } else {
      const payload = {
        title: title.trim(),
        classId,
        difficulty,
        weekdays: type === 'habit' ? weekdays : undefined,
        date: type === 'quest' ? date : undefined,
      }
      if (editingTask) {
        updateTask(editingTask.id, payload)
        if (editingTask.type === 'habit') {
          const has = Boolean(challengeForTask(editingTask.id))
          if (challenge && !has) addChallenge(editingTask.id)
          if (!challenge && has) removeChallenge(editingTask.id)
        }
      } else {
        addTask({ type: type as TaskType, ...payload, challenge: type === 'habit' ? challenge : undefined })
      }
    }
    onClose()
  }

  const archive = () => {
    if (editingTask) archiveTask(editingTask.id)
    if (editingGoal) archiveGoal(editingGoal.id)
    onClose()
  }

  const chipBtn = (active: boolean, color?: string) =>
    `flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-md border px-3 text-[12px] uppercase tracking-wider transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
      active
        ? 'border-transparent font-bold'
        : 'border-input bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground'
    }` + (active && !color ? ' bg-primary text-primary-foreground' : '')

  return (
    <div
      ref={overlayRef}
      className="backdrop-in fixed inset-0 z-40 flex items-end justify-center bg-black/60 sm:items-center"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-label={editingTask || editingGoal ? 'Редактирование' : 'Новая запись'}
    >
      <div className="sheet-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-border bg-popover p-5 pb-8 sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-[22px] font-semibold leading-none">
            {editingTask || editingGoal ? 'Изменить' : 'Новая запись'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X size={18} />
          </button>
        </div>

        {/* Тип записи */}
        {!editingTask && !editingGoal && (
          <div className="mb-5 grid grid-cols-3 gap-2">
            {(
              [
                ['habit', 'Привычка'],
                ['quest', 'Задача'],
                ['goal', 'Цель'],
              ] as const
            ).map(([t, label]) => (
              <button key={t} type="button" onClick={() => setType(t)} className={chipBtn(type === t)} aria-pressed={type === t}>
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Название */}
        <label className="mb-1 block text-[11px] uppercase tracking-[0.22em] text-muted-foreground" htmlFor="entity-title">
          Название
        </label>
        <input
          id="entity-title"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isGoal ? 'Например: выйти на 100к/мес' : 'Например: тренировка 40 минут'}
          className="mb-5 w-full rounded-md border border-input bg-card px-3 py-3 text-[15px] outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus-visible:ring-2 focus-visible:ring-ring"
        />

        {/* Класс */}
        <span className="mb-1 block text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Класс</span>
        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CLASSES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setClassId(c.id)}
              aria-pressed={classId === c.id}
              className={chipBtn(classId === c.id, c.color)}
              style={classId === c.id ? { backgroundColor: c.color, color: '#151515' } : undefined}
            >
              <ClassIcon classId={c.id} size={13} className={classId === c.id ? '!text-[#151515]' : undefined} />
              {c.name}
            </button>
          ))}
        </div>

        {/* Сложность (не для целей) */}
        {!isGoal && (
          <>
            <span className="mb-1 block text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Сложность</span>
            <div className="mb-5 grid grid-cols-3 gap-2">
              {(Object.keys(XP_BY_DIFFICULTY) as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  aria-pressed={difficulty === d}
                  className={chipBtn(difficulty === d)}
                >
                  {DIFFICULTY_LABEL[d]}
                  <span className={difficulty === d ? 'opacity-80' : 'text-primary'}>+{XP_BY_DIFFICULTY[d]}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* Дни недели (привычка) */}
        {type === 'habit' && (
          <>
            <span className="mb-1 block text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Дни недели</span>
            <div className="mb-4 grid grid-cols-7 gap-1.5">
              {WEEKDAY_ORDER.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={weekdays.includes(d)}
                  onClick={() =>
                    setWeekdays((w) => (w.includes(d) ? (w.length > 1 ? w.filter((x) => x !== d) : w) : [...w, d]))
                  }
                  className={chipBtn(weekdays.includes(d)) + ' !px-0'}
                >
                  {WEEKDAY_LABELS[d]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setChallenge((c) => !c)}
              aria-pressed={challenge}
              className={`mb-5 flex w-full cursor-pointer items-center gap-3 rounded-md border px-3 py-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                challenge ? 'border-primary/60 bg-primary/10' : 'border-input bg-card hover:border-primary/40'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                  challenge ? 'border-primary bg-primary text-primary-foreground' : 'border-input'
                }`}
              >
                {challenge && <Flame size={14} strokeWidth={2.5} />}
              </span>
              <span>
                <span className="block text-[13px] font-medium">Челлендж «{CHALLENGE_DAYS} дней»</span>
                <span className="block text-[11px] leading-snug text-muted-foreground">
                  Каждый день без пропусков. Срыв — с начала. Финиш: +{CHALLENGE_REWARD_XP} XP.
                </span>
              </span>
            </button>
          </>
        )}

        {/* Дата (задача) */}
        {type === 'quest' && (
          <>
            <label className="mb-1 block text-[11px] uppercase tracking-[0.22em] text-muted-foreground" htmlFor="entity-date">
              Дата
            </label>
            <input
              id="entity-date"
              type="date"
              value={date}
              min={todayStr()}
              onChange={(e) => setDate(e.target.value || todayStr())}
              className="mb-5 w-full rounded-md border border-input bg-card px-3 py-3 text-[15px] outline-none [color-scheme:dark] focus:border-primary focus-visible:ring-2 focus-visible:ring-ring"
            />
          </>
        )}

        {/* Цель: дедлайн + шаги */}
        {isGoal && (
          <>
            <label className="mb-1 block text-[11px] uppercase tracking-[0.22em] text-muted-foreground" htmlFor="entity-deadline">
              Дедлайн (необязательно)
            </label>
            <input
              id="entity-deadline"
              type="date"
              value={deadline}
              min={todayStr()}
              onChange={(e) => setDeadline(e.target.value)}
              className="mb-5 w-full rounded-md border border-input bg-card px-3 py-3 text-[15px] outline-none [color-scheme:dark] focus:border-primary focus-visible:ring-2 focus-visible:ring-ring"
            />
            <span className="mb-1 block text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Шаги к цели</span>
            <div className="mb-2 flex flex-col gap-2">
              {steps.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={s}
                    onChange={(e) => setSteps((arr) => arr.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder={`Шаг ${i + 1}`}
                    aria-label={`Шаг ${i + 1}`}
                    className="w-full rounded-md border border-input bg-card px-3 py-2.5 text-[14px] outline-none placeholder:text-muted-foreground/60 focus:border-primary focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {steps.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Удалить шаг ${i + 1}`}
                      onClick={() => setSteps((arr) => arr.filter((_, j) => j !== i))}
                      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSteps((arr) => [...arr, ''])}
              className="mb-5 flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md px-2 text-[12px] uppercase tracking-wider text-primary transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus size={14} /> Добавить шаг
            </button>
          </>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={!valid}
          className="min-h-[48px] w-full cursor-pointer rounded-md bg-primary text-[13px] font-bold uppercase tracking-[0.18em] text-primary-foreground transition-all duration-150 hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
        >
          {editingTask || editingGoal ? 'Сохранить' : 'Добавить'}
        </button>

        {(editingTask || editingGoal) && (
          <button
            type="button"
            onClick={archive}
            className="mt-2 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-md text-[12px] uppercase tracking-wider text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Archive size={14} /> В архив
          </button>
        )}
      </div>
    </div>
  )
}
