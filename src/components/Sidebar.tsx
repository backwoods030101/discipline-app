import { CalendarCheck, CalendarDays, HelpCircle, Plus, Target, User } from 'lucide-react'
import type { Tab } from './TabBar'

const NAV: { id: Tab; label: string; icon: typeof CalendarCheck }[] = [
  { id: 'today', label: 'Сегодня', icon: CalendarCheck },
  { id: 'calendar', label: 'Календарь', icon: CalendarDays },
  { id: 'goals', label: 'Цели', icon: Target },
  { id: 'character', label: 'Герой', icon: User },
]

/** Левое меню для десктопа (≥768px). На мобильном не рендерится. */
export function Sidebar({
  tab,
  onTab,
  onAdd,
  onHelp,
}: {
  tab: Tab
  onTab: (t: Tab) => void
  onAdd: () => void
  onHelp: () => void
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-background px-4 py-6 md:flex">
      <div className="mb-8 flex items-center gap-3 px-2">
        <img src="./icons/icon.svg" alt="" className="h-9 w-9 rounded-md" />
        <div>
          <p className="font-display text-[18px] font-bold leading-none text-primary">Путь</p>
          <p className="mt-0.5 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Дисциплины</p>
        </div>
      </div>

      <nav data-tour="tabs" className="flex flex-col gap-1" aria-label="Основная навигация">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md px-3 text-[13px] uppercase tracking-wider transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              tab === id ? 'bg-secondary text-primary' : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <Icon size={18} aria-hidden />
            {label}
          </button>
        ))}
      </nav>

      <button
        type="button"
        data-tour="add"
        onClick={onAdd}
        className="mt-6 flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-md bg-primary text-[12px] font-bold uppercase tracking-[0.18em] text-primary-foreground transition-all duration-150 hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Plus size={16} strokeWidth={2.5} /> Добавить
      </button>

      <div className="mt-auto">
        <button
          type="button"
          onClick={onHelp}
          className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-md px-3 text-[12px] uppercase tracking-wider text-muted-foreground transition-colors duration-150 hover:bg-secondary/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <HelpCircle size={17} aria-hidden />
          Как пользоваться
        </button>
      </div>
    </aside>
  )
}
