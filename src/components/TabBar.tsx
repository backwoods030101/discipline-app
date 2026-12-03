import { CalendarCheck, CalendarDays, Plus, Target, User } from 'lucide-react'

export type Tab = 'today' | 'calendar' | 'goals' | 'character'

const TABS: { id: Tab; label: string; icon: typeof CalendarCheck }[] = [
  { id: 'today', label: 'Сегодня', icon: CalendarCheck },
  { id: 'calendar', label: 'Календарь', icon: CalendarDays },
  { id: 'goals', label: 'Цели', icon: Target },
  { id: 'character', label: 'Герой', icon: User },
]

export function TabBar({ tab, onTab, onAdd }: { tab: Tab; onTab: (t: Tab) => void; onAdd: () => void }) {
  return (
    <nav
      data-tour="tabs"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label="Основная навигация"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center">
        {TABS.slice(0, 2).map(({ id, label, icon: Icon }) => (
          <TabButton key={id} active={tab === id} onClick={() => onTab(id)} label={label} icon={<Icon size={20} />} />
        ))}
        <div className="flex justify-center">
          <button
            type="button"
            data-tour="add"
            onClick={onAdd}
            aria-label="Добавить задачу, привычку или цель"
            className="-mt-5 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_24px_rgba(214,153,0,0.35)] transition-transform duration-150 hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Plus size={26} strokeWidth={2.5} />
          </button>
        </div>
        {TABS.slice(2).map(({ id, label, icon: Icon }) => (
          <TabButton key={id} active={tab === id} onClick={() => onTab(id)} label={label} icon={<Icon size={20} />} />
        ))}
      </div>
    </nav>
  )
}

function TabButton({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-[56px] cursor-pointer flex-col items-center justify-center gap-1 text-[10px] uppercase tracking-widest transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}
