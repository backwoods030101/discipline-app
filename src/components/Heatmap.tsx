import { useMemo } from 'react'
import { useGame } from '@/hooks/useGame'
import { addDays, parseDate, plannedTasks } from '@/game/engine'

const WEEKS = 13
const DAY_LABELS = ['пн', '', 'ср', '', 'пт', '', '']

interface Cell {
  date: string
  /** -1 — данных нет (до старта или после сегодня) */
  ratio: number
  planned: number
  completed: number
}

/** Тепловая карта выполнения за последние 13 недель (как вклад на GitHub) */
export function Heatmap() {
  const { state, today } = useGame()

  const weeks = useMemo(() => {
    // Понедельник текущей недели — конец сетки справа
    const mondayIdx = (parseDate(today).getDay() + 6) % 7 // 0=пн
    const start = addDays(today, -(mondayIdx + (WEEKS - 1) * 7))

    const histMap = new Map(state.profile.history.map((h) => [h.date, h]))
    const todayComps = state.completions.filter((c) => c.date === today).length
    const todayPlanned = plannedTasks(state.tasks, today).length

    const cols: Cell[][] = []
    for (let w = 0; w < WEEKS; w++) {
      const col: Cell[] = []
      for (let d = 0; d < 7; d++) {
        const date = addDays(start, w * 7 + d)
        if (date > today) {
          col.push({ date, ratio: -1, planned: 0, completed: 0 })
          continue
        }
        if (date === today) {
          col.push({
            date,
            ratio: todayPlanned > 0 ? todayComps / todayPlanned : 0,
            planned: todayPlanned,
            completed: todayComps,
          })
          continue
        }
        const h = histMap.get(date)
        if (!h) {
          col.push({ date, ratio: -1, planned: 0, completed: 0 })
        } else {
          col.push({ date, ratio: h.planned > 0 ? h.completed / h.planned : 0, planned: h.planned, completed: h.completed })
        }
      }
      cols.push(col)
    }
    return cols
  }, [state, today])

  return (
    <div className="rounded-md border border-border bg-card p-4">
      <div className="flex gap-1 overflow-x-auto pb-1">
        <div className="mr-1 flex shrink-0 flex-col justify-between py-[1px]">
          {DAY_LABELS.map((l, i) => (
            <span key={i} className="flex h-[13px] items-center text-[9px] uppercase leading-none text-muted-foreground">
              {l}
            </span>
          ))}
        </div>
        {weeks.map((col, wi) => (
          <div key={wi} className="flex shrink-0 flex-col gap-[3px]">
            {col.map((cell) => (
              <div
                key={cell.date}
                title={
                  cell.ratio < 0
                    ? `${fmt(cell.date)} — нет данных`
                    : `${fmt(cell.date)} — ${cell.completed}/${cell.planned} задач`
                }
                className={`h-[13px] w-[13px] rounded-[3px] ${cellClass(cell.ratio)} ${
                  cell.date === today ? 'ring-1 ring-primary ring-offset-1 ring-offset-card' : ''
                }`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
        <span>срыв</span>
        {[0, 0.25, 0.5, 0.75, 1].map((r) => (
          <span key={r} className={`h-[11px] w-[11px] rounded-[3px] ${cellClass(r)}`} />
        ))}
        <span>идеально</span>
      </div>
    </div>
  )
}

function cellClass(ratio: number): string {
  if (ratio < 0) return 'bg-secondary'
  if (ratio === 0) return 'bg-[#d65a4a]/25'
  if (ratio <= 0.34) return 'bg-primary/25'
  if (ratio <= 0.67) return 'bg-primary/50'
  if (ratio < 1) return 'bg-primary/75'
  return 'bg-primary'
}

function fmt(date: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(parseDate(date))
}
