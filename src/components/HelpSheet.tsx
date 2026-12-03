import { useEffect, useRef, useState } from 'react'
import { Check, X, Flame, Heart, Sword, Target, CalendarCheck, TrendingUp } from 'lucide-react'
import { CHALLENGE_DAYS, CHALLENGE_REWARD_XP, CLASSES, FOUNDATION_PRESET, XP_BY_DIFFICULTY } from '@/game/data'
import { useGame } from '@/hooks/useGame'
import { ClassIcon } from './ui-bits'

export function HelpSheet({
  welcome,
  onClose,
  onTour,
}: {
  welcome?: boolean
  onClose: (startTour: boolean) => void
  onTour: () => void
}) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const { addFoundation } = useGame()
  const [foundationAdded, setFoundationAdded] = useState<number | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      ref={overlayRef}
      className="backdrop-in fixed inset-0 z-40 flex items-end justify-center bg-black/60 sm:items-center"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose(false)
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Как пользоваться приложением"
    >
      <div className="sheet-in max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-border bg-popover p-5 pb-8 sm:rounded-2xl md:p-7">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-[24px] font-semibold leading-tight">
              {welcome ? 'Добро пожаловать на Путь' : 'Как пользоваться'}
            </h2>
            {welcome && (
              <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                Это не просто список дел, а игра. Каждое выполненное дело даёт опыт, опыт поднимает уровень,
                а уровни складываются в звания. Проигрывает тот, кто пропускает дни.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onClose(false)}
            aria-label="Закрыть"
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X size={18} />
          </button>
        </div>

        <HelpSection icon={<Sword size={15} className="text-primary" />} title="1. Начни с малого — 3 привычки, не больше">
          Главная ошибка — «новая жизнь с понедельника»: десять привычек сразу, и через две недели срыв.
          Дисциплина растёт от малой нагрузки к большой. Добавь 2–3 привычки, выдержи серию в неделю — и только
          потом добавляй новые. Равномерность важнее рывков: лучше 3 задачи каждый день, чем 10 через день.
        </HelpSection>

        {welcome && (
          <div className="mb-4 rounded-md border border-primary/40 bg-primary/10 p-4">
            <p className="text-[12px] uppercase tracking-[0.18em] text-primary">Быстрый старт</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-foreground/90">
              Набор «Фундамент» — {FOUNDATION_PRESET.length} базовых привычек по методике книги:
              сон, подъём, тренировка, питание и чтение. Добавляются в один клик.
            </p>
            {foundationAdded === null ? (
              <button
                type="button"
                onClick={() => setFoundationAdded(addFoundation())}
                className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-primary px-4 text-[12px] font-bold uppercase tracking-wider text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Добавить набор «Фундамент»
              </button>
            ) : (
              <p className="mt-3 flex items-center gap-2 text-[13px] text-primary">
                <Check size={15} aria-hidden />
                {foundationAdded > 0 ? `Добавлено привычек: ${foundationAdded}` : 'Набор уже добавлен ранее'}
              </p>
            )}
          </div>
        )}

        <HelpSection icon={<CalendarCheck size={15} className="text-primary" />} title="2. Привычки, задачи и цели">
          <b>Привычка</b> — повторяющееся действие (тренировка, чтение, ранний подъём). Настраивается по дням недели.{' '}
          <b>Задача</b> — разовое дело на конкретную дату. <b>Цель</b> — большое достижение из шагов: любой шаг
          можно одной кнопкой вытянуть в задачи на сегодня. Класс и сложность задаётся каждой записи — от них зависит награда.
        </HelpSection>

        <HelpSection icon={<TrendingUp size={15} className="text-primary" />} title="3. Опыт и уровни">
          За выполнение начисляется опыт: лёгкая задача +{XP_BY_DIFFICULTY.easy} XP, средняя +
          {XP_BY_DIFFICULTY.medium} XP, сложная +{XP_BY_DIFFICULTY.hard} XP. Опыт идёт в общий уровень героя и
          одновременно в ветку класса задачи. Каждый класс — 10 званий, от первого до Легенды.
        </HelpSection>

        <HelpSection icon={<Flame size={15} className="text-primary" />} title="4. Серия дней — главный множитель">
          День засчитывается в серию, если выполнена хотя бы одна запланированная задача. Серия умножает весь
          опыт: ×1.1 с 3 дней, ×1.25 с 7, ×1.4 с 14, ×1.5 с 30. День без единого выполненного дела обнуляет серию.
          Это механика «не разрывай цепь»: выигрывает тот, кто держит ритм.
        </HelpSection>

        <HelpSection icon={<Heart size={15} className="text-[#d65a4a]" />} title="5. Здоровье (HP) — цена пропусков">
          Каждая невыполненная задача дня −10 HP в полночь. Идеально закрытый день +10 HP. При 0 HP серия сгорает,
          а герой восстанавливается с 50 HP. Штрафы — не наказание, а честный счётчик цены пропуска.
        </HelpSection>

        <HelpSection icon={<Target size={15} className="text-primary" />} title="6. Классы — направления жизни">
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {CLASSES.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1 text-[12px]">
                <ClassIcon classId={c.id} size={12} /> {c.name}
              </span>
            ))}
          </span>{' '}
          Класс с наибольшим опытом становится главным и задаёт твоё звание. Качать можно все пять, но методика
          дисциплины советует один-два приоритета за раз — фокус вместо распыления.
        </HelpSection>

        <HelpSection icon={<Flame size={15} className="text-primary" />} title="7. Челлендж «30 дней»">
          При создании привычки включи челлендж — это режим без права на пропуск: каждый день привычка должна
          быть выполнена, иначе серия челленджа ломается и начинается заново. Прогресс и календарь — на экране
          «Цели». Финиш всех {CHALLENGE_DAYS} дней даёт +{CHALLENGE_REWARD_XP} XP.
        </HelpSection>

        <div className="mt-6 rounded-md border border-primary/30 bg-primary/5 p-4">
          <p className="text-[12px] uppercase tracking-[0.18em] text-primary">Вечерний ритуал — 2 минуты</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-foreground/90">
            Каждый вечер открывай «Сегодня» и закрывай оставшиеся задачи до полуночи — иначе они спишут здоровье.
            Затем запиши итог дня в блоке «Вечерний ритуал»: «Продвинулся ли я сегодня к цели?» Записи собираются
            в дневник на экране «Герой». Эта регулярная рефлексия — основа дисциплины: действия становятся
            привычками, привычки — характером.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onClose(Boolean(welcome))}
          className="mt-6 min-h-[48px] w-full cursor-pointer rounded-md bg-primary text-[13px] font-bold uppercase tracking-[0.18em] text-primary-foreground transition-all duration-150 hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
        >
          {welcome ? 'Начать путь' : 'Понятно'}
        </button>

        {!welcome && (
          <button
            type="button"
            onClick={onTour}
            className="mt-2 flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-md border border-border text-[12px] font-bold uppercase tracking-[0.18em] text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Пройти тур по экрану
          </button>
        )}
      </div>
    </div>
  )
}

function HelpSection({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-4 border-b border-border/60 pb-4 last:border-0">
      <h3 className="mb-1.5 flex items-center gap-2 text-[13px] font-medium leading-snug">
        {icon}
        {title}
      </h3>
      <p className="text-[13px] leading-relaxed text-muted-foreground">{children}</p>
    </section>
  )
}
