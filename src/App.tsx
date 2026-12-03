import { useState } from 'react'
import { HelpCircle } from 'lucide-react'
import { GameProvider } from '@/hooks/useGame'
import { TabBar, type Tab } from '@/components/TabBar'
import { Sidebar } from '@/components/Sidebar'
import { EntitySheet, type SheetMode } from '@/components/EntitySheet'
import { HelpSheet } from '@/components/HelpSheet'
import { Tour } from '@/components/Tour'
import { TodaySection } from '@/sections/TodaySection'
import { CalendarSection } from '@/sections/CalendarSection'
import { GoalsSection } from '@/sections/GoalsSection'
import { CharacterSection } from '@/sections/CharacterSection'
import { AchievementToasts } from '@/components/Achievements'
import { metrikaGoal } from '@/game/metrika'

const ONBOARDED_KEY = 'discipline-path-onboarded'
const TOUR_KEY = 'discipline-path-tour-done'

export default function App() {
  const [tab, setTab] = useState<Tab>('today')
  const [sheet, setSheet] = useState<SheetMode | null>(null)
  const [help, setHelp] = useState<'welcome' | 'help' | null>(() =>
    localStorage.getItem(ONBOARDED_KEY) ? null : 'welcome',
  )
  const [tour, setTour] = useState(false)

  const closeHelp = (startTour: boolean) => {
    localStorage.setItem(ONBOARDED_KEY, '1')
    setHelp(null)
    if (startTour && !localStorage.getItem(TOUR_KEY)) setTour(true)
  }

  const openTour = () => {
    setHelp(null)
    localStorage.setItem(ONBOARDED_KEY, '1')
    setTour(true)
  }

  const finishTour = () => {
    localStorage.setItem(TOUR_KEY, '1')
    metrikaGoal('tour_done')
    setTour(false)
  }

  return (
    <GameProvider>
      <Sidebar
        tab={tab}
        onTab={setTab}
        onAdd={() => setSheet({ kind: 'add', taskType: 'habit' })}
        onHelp={() => setHelp('help')}
      />

      <div className="mx-auto min-h-dvh w-full max-w-md px-4 pb-28 md:ml-60 md:max-w-2xl md:px-8 md:pb-10 lg:max-w-3xl">
        {/* Мобильная кнопка справки */}
        <button
          type="button"
          onClick={() => setHelp('help')}
          aria-label="Как пользоваться приложением"
          className="fixed right-3 top-3 z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
        >
          <HelpCircle size={20} />
        </button>

        {tab === 'today' && <TodaySection onEdit={(task) => setSheet({ kind: 'edit-task', task })} />}
        {tab === 'calendar' && <CalendarSection />}
        {tab === 'goals' && (
          <GoalsSection
            onAddGoal={() => setSheet({ kind: 'add-goal' })}
            onEditGoal={(goal) => setSheet({ kind: 'edit-goal', goal })}
          />
        )}
        {tab === 'character' && <CharacterSection />}
      </div>

      <TabBar tab={tab} onTab={setTab} onAdd={() => setSheet({ kind: 'add', taskType: 'habit' })} />

      {sheet && <EntitySheet mode={sheet} onClose={() => setSheet(null)} />}
      {help && <HelpSheet welcome={help === 'welcome'} onClose={closeHelp} onTour={openTour} />}
      {tour && <Tour onDone={finishTour} />}
      <AchievementToasts />
    </GameProvider>
  )
}
