import { CalendarDays, Check, Pencil, Plus } from 'lucide-react'
import type { Goal } from '@/game/types'
import { useGame } from '@/hooks/useGame'
import { CLASS_MAP } from '@/game/data'
import { parseDate } from '@/game/engine'
import { ClassIcon, ProgressBar, SectionTitle } from '@/components/ui-bits'
import { ChallengeCard } from '@/components/ChallengeCard'

const DEADLINE_FMT = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })

export function GoalsSection({
  onAddGoal,
  onEditGoal,
}: {
  onAddGoal: () => void
  onEditGoal: (goal: Goal) => void
}) {
  const { state, toggleGoalStep, stepToToday, today } = useGame()
  const goals = state.goals.filter((g) => !g.archived)
  const challenges = state.challenges
    .map((ch) => ({ ch, task: state.tasks.find((t) => t.id === ch.taskId) }))
    .filter((x): x is { ch: (typeof state.challenges)[number]; task: NonNullable<typeof x.task> } => Boolean(x.task && !x.task.archived))

  return (
    <div className="rise-in">
      <header className="pt-6">
        <h1 className="font-display text-[28px] font-bold leading-tight">Цели</h1>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Долгосрочные цели из шагов. Шаг можно вытянуть в задачи на сегодня.
        </p>
      </header>

      {challenges.length > 0 && (
        <>
          <SectionTitle>Челленджи · 30 дней</SectionTitle>
          <div className="grid gap-3 md:grid-cols-2">
            {challenges.map(({ ch, task }) => (
              <ChallengeCard key={ch.id} challenge={ch} task={task} />
            ))}
          </div>
        </>
      )}

      {goals.length === 0 && (
        <div className="mt-8 rounded-md border border-dashed border-border p-6 text-center">
          <p className="text-[13px] text-muted-foreground">
            Целей пока нет. Поставь первую — например, «30 тренировок до лета» — и разбей на шаги.
          </p>
          <button
            type="button"
            onClick={onAddGoal}
            className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-primary px-4 text-[12px] font-bold uppercase tracking-wider text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus size={15} /> Поставить цель
          </button>
        </div>
      )}

      {goals.length > 0 && <SectionTitle>Активные · {goals.length}</SectionTitle>}

      <div className="grid gap-3 md:grid-cols-2">
        {goals.map((g) => {
          const doneSteps = g.steps.filter((s) => s.done).length
          const progress = g.steps.length ? doneSteps / g.steps.length : 0
          const daysLeft = g.deadline ? Math.ceil((parseDate(g.deadline).getTime() - parseDate(today).getTime()) / 86400000) : null
          return (
            <article key={g.id} className="rounded-md border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[15px] font-medium leading-snug">{g.title}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <ClassIcon classId={g.classId} size={12} />
                      {CLASS_MAP[g.classId].name}
                    </span>
                    {g.deadline && (
                      <span className="flex items-center gap-1">
                        <CalendarDays size={12} aria-hidden />
                        {DEADLINE_FMT.format(parseDate(g.deadline))}
                        {daysLeft !== null && (
                          <span className={daysLeft < 7 ? 'text-[#d65a4a]' : ''}>
                            · {daysLeft >= 0 ? `${daysLeft} дн.` : 'просрочена'}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEditGoal(g)}
                  aria-label={`Изменить цель: ${g.title}`}
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Pencil size={15} />
                </button>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <div className="flex-1">
                  <ProgressBar value={progress} color={CLASS_MAP[g.classId].color} height={5} label={`Прогресс цели ${g.title}`} />
                </div>
                <span className="text-[12px] tabular-nums text-muted-foreground">
                  {doneSteps}/{g.steps.length}
                </span>
              </div>

              {g.steps.length > 0 && (
                <ul className="mt-3 border-t border-border pt-1">
                  {g.steps.map((s) => (
                    <li key={s.id} className="flex items-center gap-2 border-b border-border/50 py-2 last:border-0">
                      <button
                        type="button"
                        onClick={() => toggleGoalStep(g.id, s.id)}
                        aria-pressed={s.done}
                        aria-label={`${s.done ? 'Снять отметку' : 'Отметить'}: ${s.title}`}
                        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-input transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
                      >
                        {s.done && <Check size={16} className="check-pop text-primary" strokeWidth={3} />}
                      </button>
                      <span className={`min-w-0 flex-1 truncate text-[13px] ${s.done ? 'text-muted-foreground line-through' : ''}`}>
                        {s.title}
                      </span>
                      {!s.done && (
                        <button
                          type="button"
                          onClick={() => stepToToday(g, s)}
                          aria-label={`Добавить в задачи на сегодня: ${s.title}`}
                          title="В задачи на сегодня (+25 XP)"
                          className="flex h-11 shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 text-[11px] uppercase tracking-wider text-primary transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Plus size={13} /> Сегодня
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
