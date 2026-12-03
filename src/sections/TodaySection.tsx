import { useEffect, useMemo, useState } from 'react'
import { Check, Flame, Heart } from 'lucide-react'
import { useGame } from '@/hooks/useGame'
import { levelFromXP, plannedTasks, todayStr } from '@/game/engine'
import { XP_BY_DIFFICULTY, streakMultiplier } from '@/game/data'
import { ProgressBar, SectionTitle } from '@/components/ui-bits'
import { TaskRow } from '@/components/TaskRow'
import type { Task } from '@/game/types'

const DATE_FMT = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })

export function TodaySection({ onEdit }: { onEdit: (task: Task) => void }) {
  const { state, today } = useGame()
  const { profile } = state

  const planned = useMemo(() => plannedTasks(state.tasks, today), [state.tasks, today])
  const habits = planned.filter((t) => t.type === 'habit')
  const quests = planned.filter((t) => t.type === 'quest')

  const doneIds = useMemo(
    () => new Set(state.completions.filter((c) => c.date === today).map((c) => c.taskId)),
    [state.completions, today],
  )
  const doneCount = planned.filter((t) => doneIds.has(t.id)).length
  const xpToday = state.completions.filter((c) => c.date === today).reduce((s, c) => s + c.xp, 0)
  const xpPossible = planned.reduce((s, t) => s + XP_BY_DIFFICULTY[t.difficulty], 0)

  const lvl = levelFromXP(profile.totalXP)
  const mult = streakMultiplier(profile.streak)

  return (
    <div className="rise-in">
      {/* Шапка: дата, уровень, серия */}
      <header className="pt-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground first-letter:uppercase">
          {DATE_FMT.format(new Date())}
        </p>

        <div data-tour="level" className="mt-4 flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md border border-primary/50 bg-card">
            <span className="text-[9px] uppercase tracking-widest text-muted-foreground">ур.</span>
            <span className="-mt-0.5 font-display text-[24px] font-bold leading-none text-primary">{lvl.level}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="truncate text-[12px] uppercase tracking-wider text-muted-foreground">Опыт героя</span>
              <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground">
                {lvl.current} / {lvl.needed} XP
              </span>
            </div>
            <ProgressBar value={lvl.progress} label="Прогресс уровня" />
          </div>
        </div>

        <div data-tour="streak" className="mt-4 flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-[12px] tabular-nums">
            <Flame size={14} className={`text-primary ${profile.streak >= 3 ? 'flame-pulse' : ''}`} aria-hidden />
            {profile.streak} {pluralDays(profile.streak)}
            {mult > 1 && <span className="font-bold text-primary">×{mult}</span>}
          </span>
          <span className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-[12px] tabular-nums">
            <Heart size={14} className="text-[#d65a4a]" aria-hidden />
            {profile.hp} HP
          </span>
        </div>
      </header>

      {/* Итог дня */}
      <div data-tour="day-progress" className="mt-6 rounded-md border border-border bg-card p-4">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-[12px] uppercase tracking-wider text-muted-foreground">Ход дня</span>
          <span className="text-[13px] tabular-nums">
            {doneCount}/{planned.length} · <span className="text-primary">+{xpToday} XP</span>
          </span>
        </div>
        <ProgressBar value={planned.length ? doneCount / planned.length : 0} label="Выполнено задач сегодня" />
        {planned.length > 0 && doneCount === planned.length && (
          <p className="mt-2 text-[12px] text-primary">День закрыт полностью — завтра +{10} HP и серия растёт.</p>
        )}
        {planned.length > 0 && doneCount < planned.length && (
          <p className="mt-2 text-[12px] text-muted-foreground">
            Осталось {planned.length - doneCount} · на кону {xpPossible - planned.filter((t) => doneIds.has(t.id)).reduce((s, t) => s + XP_BY_DIFFICULTY[t.difficulty], 0)} XP
          </p>
        )}
      </div>

      {/* Привычки */}
      <div data-tour="habits">
        <SectionTitle>Привычки</SectionTitle>
        {habits.length === 0 ? (
          <Empty text="Привычек на сегодня нет. Добавь первую через «+»." />
        ) : (
          <div>
            {habits.map((t) => (
              <TaskRow key={t.id} task={t} done={doneIds.has(t.id)} onEdit={onEdit} />
            ))}
          </div>
        )}
      </div>

      {/* Задачи */}
      <SectionTitle>Задачи на сегодня</SectionTitle>
      {quests.length === 0 ? (
        <Empty text="Разовых задач нет." />
      ) : (
        <div>
          {quests.map((t) => (
            <TaskRow key={t.id} task={t} done={doneIds.has(t.id)} onEdit={onEdit} />
          ))}
        </div>
      )}

      {planned.length === 0 && <FoundationEmpty />}

      {/* Вечерний ритуал */}
      <div data-tour="ritual">
        <SectionTitle>Вечерний ритуал</SectionTitle>
        <EveningRitual />
      </div>
    </div>
  )
}

/** Пустой день: предлагаем стартовый набор привычек из книги */
function FoundationEmpty() {
  const { addFoundation } = useGame()
  const [added, setAdded] = useState<number | null>(null)

  return (
    <div className="mt-8 rounded-md border border-dashed border-border p-5 text-center">
      <p className="text-[13px] text-muted-foreground">
        День свободен. Начни с набора «Фундамент» — 5 базовых привычек по методике книги:
        сон, подъём, тренировка, питание, чтение.
      </p>
      {added === null ? (
        <button
          type="button"
          onClick={() => setAdded(addFoundation())}
          className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-primary px-4 text-[12px] font-bold uppercase tracking-wider text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Добавить набор «Фундамент»
        </button>
      ) : (
        <p className="mt-4 flex items-center justify-center gap-2 text-[13px] text-primary">
          <Check size={15} aria-hidden />
          {added > 0 ? `Добавлено привычек: ${added}. Отмечай их каждый день и держи серию.` : 'Все привычки из набора уже есть в списке.'}
        </p>
      )}
    </div>
  )
}

/** Поле вечерней рефлексии: «Чем сегодня продвинулся к цели?» */
function EveningRitual() {
  const { state, today, saveReflection } = useGame()
  const existing = state.reflections.find((r) => r.date === today)
  const [text, setText] = useState(existing?.text ?? '')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setText(existing?.text ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today])

  return (
    <div className="rounded-md border border-primary/30 bg-primary/5 p-4">
      <label htmlFor="ritual-text" className="block text-[12px] uppercase tracking-[0.18em] text-primary">
        Чем сегодня продвинулся к цели?
      </label>
      <p className="mt-1 text-[12px] text-muted-foreground">
        2 минуты рефлексии каждый вечер — записи складываются в дневник на экране «Герой».
      </p>
      <textarea
        id="ritual-text"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setSaved(false)
        }}
        rows={3}
        placeholder="Например: сделал тренировку, закрыл две задачи по работе, лёг вовремя…"
        className="mt-3 w-full resize-none rounded-md border border-input bg-card px-3 py-2.5 text-[14px] leading-relaxed outline-none placeholder:text-muted-foreground/60 focus:border-primary focus-visible:ring-2 focus-visible:ring-ring"
      />
      <button
        type="button"
        onClick={() => {
          saveReflection(today, text)
          setSaved(true)
        }}
        disabled={!text.trim() && !existing}
        className="mt-2 flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-primary px-4 text-[12px] font-bold uppercase tracking-wider text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {saved ? (
          <>
            <Check size={14} aria-hidden /> Записано
          </>
        ) : (
          'Записать итог дня'
        )}
      </button>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="py-2 text-[13px] text-muted-foreground/70">{text}</p>
}

function pluralDays(n: number): string {
  const a = n % 10
  const b = n % 100
  if (a === 1 && b !== 11) return 'день'
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'дня'
  return 'дней'
}

export { todayStr }
