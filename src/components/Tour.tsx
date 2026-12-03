import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { HP_PENALTY_PER_MISS, HP_REWARD_PERFECT_DAY, XP_BY_DIFFICULTY } from '@/game/data'

interface TourStep {
  /** data-tour целевого элемента; без target — шаг по центру экрана */
  target?: string
  title: string
  text: string
}

const STEPS: TourStep[] = [
  {
    title: 'Это твой Путь',
    text: 'Приложение превращает дисциплину в игру: дела дают опыт, опыт — уровни, а пропуски бьют по здоровью. Покажу главное за 30 секунд — или жми «Пропустить» и разберись сам.',
  },
  {
    target: 'level',
    title: 'Уровень героя',
    text: `Каждое выполненное дело даёт опыт: лёгкое +${XP_BY_DIFFICULTY.easy} XP, среднее +${XP_BY_DIFFICULTY.medium} XP, сложное +${XP_BY_DIFFICULTY.hard} XP. Шкала заполняется — растут уровень и звание.`,
  },
  {
    target: 'streak',
    title: 'Серия и здоровье',
    text: `День с хотя бы одним выполненным делом продлевает серию — она умножает весь опыт вплоть до ×1.5. Невыполненные задачи в полночь бьют по HP (−${HP_PENALTY_PER_MISS} за каждую): при нуле серия сгорает.`,
  },
  {
    target: 'day-progress',
    title: 'Ход дня',
    text: `Счётчик показывает, сколько дел закрыто и сколько опыта ещё на кону. Идеально закрытый день — +${HP_REWARD_PERFECT_DAY} HP завтра и рост серии.`,
  },
  {
    target: 'habits',
    title: 'Привычки и задачи',
    text: 'Отмечай выполнение галочкой — опыт начисляется сразу. Привычки повторяются по дням недели, задачи — разовые дела на конкретную дату.',
  },
  {
    target: 'add',
    title: 'Кнопка «Добавить»',
    text: 'Здесь создаются привычки, задачи и цели. У привычки можно включить челлендж — 30 дней без права на пропуск, с наградой за финиш.',
  },
  {
    target: 'tabs',
    title: 'Три раздела',
    text: '«Сегодня» — твой день. «Цели» — долгосрочные цели и челленджи 30 дней. «Герой» — класс, звание, статистика недели и дневник.',
  },
  {
    target: 'ritual',
    title: 'Вечерний ритуал',
    text: 'Две минуты каждый вечер: закрой оставшиеся дела до полуночи и запиши, чем продвинулся к цели. Записи складываются в дневник на экране «Герой».',
  },
  {
    title: 'Первый шаг',
    text: 'Всё остальное узнаешь в деле. Начни с малого: одна-две привычки или набор «Фундамент» — и первый закрытый день уже сегодня.',
  },
]

/** Пошаговое обучение с подсветкой элементов. Показывается один раз; перезапуск — из «Как пользоваться». */
export function Tour({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const step = STEPS[i]
  const last = i === STEPS.length - 1
  const nextRef = useRef<HTMLButtonElement>(null)

  const findTarget = useCallback((key?: string): HTMLElement | null => {
    if (!key) return null
    const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${key}"]`))
    return (
      els.find((el) => {
        const r = el.getBoundingClientRect()
        return r.width > 0 && r.height > 0
      }) ?? null
    )
  }, [])

  const measure = useCallback(() => {
    const el = findTarget(STEPS[i].target)
    setRect(el ? el.getBoundingClientRect() : null)
  }, [findTarget, i])

  // При смене шага: подскроллить к цели, измерить, сфокусировать кнопку
  useLayoutEffect(() => {
    const el = findTarget(step.target)
    if (el) el.scrollIntoView({ block: 'center' })
    measure()
    nextRef.current?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])

  useEffect(() => {
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [measure])

  const next = () => (last ? onDone() : setI((v) => v + 1))
  const prev = () => setI((v) => Math.max(0, v - 1))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone()
      else if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Позиция подсказки: под целью, если есть место, иначе над; без цели — по центру
  const vw = window.innerWidth
  const tipW = Math.min(340, vw - 24)
  let tipStyle: React.CSSProperties
  if (!rect) {
    tipStyle = { top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: tipW }
  } else {
    const below = window.innerHeight - rect.bottom
    const placeBelow = below >= 230 || below >= rect.top
    const cx = rect.left + rect.width / 2
    const left = Math.min(Math.max(12, cx - tipW / 2), vw - tipW - 12)
    tipStyle = placeBelow
      ? { top: rect.bottom + 14, left, width: tipW }
      : { top: rect.top - 14, left, width: tipW, transform: 'translateY(-100%)' }
  }

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Обучение по приложению">
      {rect ? (
        <div
          aria-hidden
          className="tour-spot"
          style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 }}
        />
      ) : (
        <div aria-hidden className="absolute inset-0" style={{ background: 'rgba(8, 6, 4, 0.78)' }} />
      )}

      <div className="fixed" style={tipStyle}>
        <div className="tour-tip rounded-lg border border-border bg-popover p-5 shadow-[0_16px_48px_rgba(0,0,0,0.55)]">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Шаг {i + 1} из {STEPS.length}
          </span>
          <button
            type="button"
            onClick={onDone}
            aria-label="Закрыть обучение"
            className="flex h-11 w-11 -mr-2 -mt-2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X size={16} />
          </button>
        </div>

        <h2 className="font-display text-[22px] font-semibold leading-tight">{step.title}</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{step.text}</p>

        <div className="mt-4 flex items-center gap-1.5" aria-hidden>
          {STEPS.map((_, d) => (
            <span
              key={d}
              className={`h-1 rounded-full transition-all duration-200 ${d === i ? 'w-4 bg-primary' : 'w-1.5 bg-border'}`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onDone}
            className="min-h-[44px] cursor-pointer rounded-md px-2 text-[12px] uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Пропустить
          </button>
          <div className="flex gap-2">
            {i > 0 && (
              <button
                type="button"
                onClick={prev}
                className="min-h-[44px] cursor-pointer rounded-md border border-border px-4 text-[12px] font-bold uppercase tracking-wider text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Назад
              </button>
            )}
            <button
              key={i}
              ref={nextRef}
              type="button"
              onClick={next}
              className="min-h-[44px] cursor-pointer rounded-md bg-primary px-5 text-[12px] font-bold uppercase tracking-wider text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
            >
              {last ? 'Начать путь' : 'Далее'}
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}
