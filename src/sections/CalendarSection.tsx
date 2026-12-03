import { useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Flag, Flame, Repeat } from 'lucide-react'
import { useGame } from '@/hooks/useGame'
import { addDays, isCompleted, parseDate, plannedTasks } from '@/game/engine'
import { CLASS_MAP, XP_BY_DIFFICULTY } from '@/game/data'
import { SectionTitle } from '@/components/ui-bits'
import type { Task } from '@/game/types'

const WD_SHORT = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']

export function CalendarSection() {
  const { state, today } = useGame()

  // Текущий отображаемый месяц (YYYY-MM) и выбранный день
  const [cursor, setCursor] = useState(() => today.slice(0, 7))
  const [selected, setSelected] = useState(today)

  // 42 ячейки сетки (6 недель), начало — понедельник
  const cells = useMemo(() => {
    const monthStart = `${cursor}-01`
    const offset = (parseDate(monthStart).getDay() + 6) % 7
    return Array.from({ length: 42 }, (_, i) => addDays(monthStart, i - offset))
  }, [cursor])

  // Планы на каждый видимый день (кол-во задач + есть ли дедлайн цели)
  const marks = useMemo(() => {
    const m = new Map<string, { planned: number; goal: boolean }>()
    for (const date of cells) {
      const planned = plannedTasks(state.tasks, date).length
      const goal = state.goals.some((g) => !g.archived && g.deadline === date)
      m.set(date, { planned, goal })
    }
    return m
  }, [cells, state.tasks, state.goals])

  const shiftMonth = (n: number) => {
    const d = parseDate(`${cursor}-15`)
    d.setMonth(d.getMonth() + n)
    const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    setCursor(next)
    // если выбранный день остался в старом месяце — переносим выбор на 1-е число
    if (!selected.startsWith(next)) setSelected(`${next}-01`)
  }

  const monthTitle = (() => {
    const s = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(parseDate(`${cursor}-01`))
    return s[0].toUpperCase() + s.slice(1)
  })()

  // Содержимое выбранного дня
  const day = useMemo(() => {
    const tasks = plannedTasks(state.tasks, selected)
    const habits = tasks.filter((t) => t.type === 'habit')
    const quests = tasks.filter((t) => t.type === 'quest')
    const goals = state.goals.filter((g) => !g.archived && g.deadline === selected)
    const challenges = state.challenges
      .filter((ch) => ch.startDate <= selected && addDays(ch.startDate, 29) >= selected)
      .map((ch) => {
        const task = state.tasks.find((t) => t.id === ch.taskId)
        const dayNum = Math.round((parseDate(selected).getTime() - parseDate(ch.startDate).getTime()) / 86400000) + 1
        return { id: ch.id, title: task?.title ?? 'Привычка', dayNum }
      })
    return { habits, quests, goals, challenges }
  }, [state, selected])

  const isPast = selected < today
  const isToday = selected === today
  const empty = day.habits.length + day.quests.length + day.goals.length + day.challenges.length === 0

  const selectedTitle = (() => {
    const s = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' }).format(parseDate(selected))
    return s[0].toUpperCase() + s.slice(1)
  })()

  return (
    <div className="rise-in">
      <SectionTitle>Календарь</SectionTitle>

      {/* Сетка месяца */}
      <div className="rounded-md border border-border bg-card p-3">
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Предыдущий месяц"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ChevronLeft size={18} />
          </button>
          <p className="font-display text-[17px] font-semibold">{monthTitle}</p>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Следующий месяц"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider text-muted-foreground">
          {WD_SHORT.map((d) => (
            <span key={d} className="py-1">{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((date) => {
            const inMonth = date.startsWith(cursor)
            const mark = marks.get(date)!
            const isSel = date === selected
            const isT = date === today
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelected(date)}
                className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md text-[13px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSel
                    ? 'bg-primary font-bold text-primary-foreground'
                    : inMonth
                      ? 'hover:bg-secondary'
                      : 'text-muted-foreground/40 hover:bg-secondary/50'
                } ${isT && !isSel ? 'ring-1 ring-primary' : ''}`}
              >
                <span>{parseDate(date).getDate()}</span>
                <span className="flex h-1.5 items-center gap-0.5">
                  {mark.planned > 0 && (
                    <span className={`h-1 w-1 rounded-full ${isSel ? 'bg-primary-foreground' : 'bg-primary'}`} />
                  )}
                  {mark.goal && <span className={`h-1 w-1 rounded-full ${isSel ? 'bg-primary-foreground' : 'bg-[#d65a4a]'}`} />}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2">
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> планы</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#d65a4a]" /> дедлайн цели</span>
          </div>
          {!isToday && (
            <button
              type="button"
              onClick={() => { setCursor(today.slice(0, 7)); setSelected(today) }}
              className="cursor-pointer text-[11px] uppercase tracking-wider text-primary hover:brightness-110"
            >
              Сегодня
            </button>
          )}
        </div>
      </div>

      {/* Выбранный день */}
      <SectionTitle>
        {selectedTitle}
        {isToday && <span className="ml-2 text-[10px] uppercase tracking-widest text-primary">сегодня</span>}
      </SectionTitle>

      {empty ? (
        <div className="rounded-md border border-dashed border-border bg-card/50 px-4 py-6 text-center text-[13px] text-muted-foreground">
          На этот день ничего не запланировано
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {day.challenges.length > 0 && (
            <Group icon={<Flame size={14} className="text-[#d65a4a]" />} title="Челлендж «30 дней»">
              {day.challenges.map((c) => (
                <Row key={c.id} right={`день ${c.dayNum}/30`}>{c.title}</Row>
              ))}
            </Group>
          )}

          {day.habits.length > 0 && (
            <Group icon={<Repeat size={14} className="text-primary" />} title="Привычки">
              {day.habits.map((t) => (
                <TaskLine key={t.id} task={t} date={selected} showDone={isPast || isToday} />
              ))}
            </Group>
          )}

          {day.quests.length > 0 && (
            <Group icon={<Check size={14} className="text-primary" />} title="Задачи">
              {day.quests.map((t) => (
                <TaskLine key={t.id} task={t} date={selected} showDone={isPast || isToday} />
              ))}
            </Group>
          )}

          {day.goals.length > 0 && (
            <Group icon={<Flag size={14} className="text-[#d65a4a]" />} title="Дедлайны целей">
              {day.goals.map((g) => {
                const done = g.steps.filter((s) => s.done).length
                return (
                  <Row key={g.id} right={`${done}/${g.steps.length} шагов`}>
                    {g.title}
                  </Row>
                )
              })}
            </Group>
          )}
        </div>
      )}

      <p className="mt-5 text-[12px] leading-relaxed text-muted-foreground">
        Выбирай любой день — увидишь, что на него запланировано. Прошедшие дни показывают, что выполнено.
      </p>
    </div>
  )
}

function Group({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-card">
      <p className="flex items-center gap-2 border-b border-border/60 px-4 py-2.5 text-[11px] uppercase tracking-wider text-muted-foreground">
        {icon} {title}
      </p>
      <div className="flex flex-col">{children}</div>
    </div>
  )
}

function Row({ right, children }: { right?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px] last:pb-3">
      <span className="leading-snug">{children}</span>
      {right && <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">{right}</span>}
    </div>
  )
}

function TaskLine({ task, date, showDone }: { task: Task; date: string; showDone: boolean }) {
  const { state } = useGame()
  const done = showDone && isCompleted(state, task.id, date)
  const missed = showDone && date < (state.profile.lastClose ?? date) && !done
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px] last:pb-3">
      <span className={`flex items-center gap-2 leading-snug ${done ? 'text-muted-foreground line-through' : ''}`}>
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ background: CLASS_MAP[task.classId].color }}
          title={CLASS_MAP[task.classId].name}
        />
        {task.title}
      </span>
      <span className="flex shrink-0 items-center gap-2 text-[11px] tabular-nums text-muted-foreground">
        {done && <Check size={13} className="text-primary" aria-label="Выполнено" />}
        {missed && <span className="text-[#d65a4a]">пропуск</span>}
        +{XP_BY_DIFFICULTY[task.difficulty]} XP
      </span>
    </div>
  )
}
