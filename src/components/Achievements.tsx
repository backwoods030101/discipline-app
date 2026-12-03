import { useEffect, useMemo, useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import { useGame } from '@/hooks/useGame'
import { BADGES, BADGE_MAP, unlockedBadges } from '@/game/achievements'

const SEEN_KEY = 'discipline-path-badges-v1'

function loadSeen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[]
  } catch {
    return []
  }
}

/** Сетка достижений на экране «Герой» */
export function Achievements() {
  const { state } = useGame()
  const unlocked = useMemo(() => new Set(unlockedBadges(state)), [state])
  const got = BADGES.filter((b) => unlocked.has(b.id)).length

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {BADGES.map((b) => {
          const isOpen = unlocked.has(b.id)
          const Icon = b.icon
          return (
            <div
              key={b.id}
              className={`rounded-md border p-3 transition-colors ${
                isOpen ? 'border-primary/40 bg-primary/5' : 'border-border bg-card opacity-45'
              }`}
              title={isOpen ? `${b.title} — ${b.desc}` : `Не открыто: ${b.desc}`}
            >
              <div className="flex items-center gap-2">
                {isOpen ? (
                  <Icon size={16} className="shrink-0 text-primary" aria-hidden />
                ) : (
                  <Lock size={14} className="shrink-0 text-muted-foreground" aria-hidden />
                )}
                <span className={`truncate text-[12px] font-medium ${isOpen ? '' : 'text-muted-foreground'}`}>
                  {b.title}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{b.desc}</p>
            </div>
          )
        })}
      </div>
      <p className="mt-2 text-[11px] tabular-nums text-muted-foreground">
        Открыто {got} из {BADGES.length}
      </p>
    </div>
  )
}

/** Всплывающие уведомления о новых достижениях (монтируется один раз в App) */
export function AchievementToasts() {
  const { state } = useGame()
  const [queue, setQueue] = useState<string[]>([])
  const [current, setCurrent] = useState<string | null>(null)
  const seeded = useRef(false)

  const unlocked = useMemo(() => unlockedBadges(state), [state])

  useEffect(() => {
    if (!seeded.current) {
      // Первый запуск после обновления: уже заработанные не спамим, просто запоминаем
      seeded.current = true
      if (!localStorage.getItem(SEEN_KEY)) {
        localStorage.setItem(SEEN_KEY, JSON.stringify(unlocked))
        return
      }
    }
    const seen = loadSeen()
    const fresh = unlocked.filter((id) => !seen.includes(id))
    if (fresh.length > 0) {
      localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, ...fresh]))
      setQueue((q) => [...q, ...fresh.filter((id) => !q.includes(id))])
    }
  }, [unlocked])

  useEffect(() => {
    if (current || queue.length === 0) return
    const [next, ...rest] = queue
    setCurrent(next)
    setQueue(rest)
  }, [current, queue])

  useEffect(() => {
    if (!current) return
    const t = setTimeout(() => setCurrent(null), 3600)
    return () => clearTimeout(t)
  }, [current])

  if (!current) return null
  const badge = BADGE_MAP[current]
  if (!badge) return null
  const Icon = badge.icon

  return (
    <div
      role="status"
      className="badge-toast fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-sm items-center gap-3 rounded-md border border-primary/50 bg-popover p-3.5 shadow-lg shadow-black/40 md:bottom-8"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-primary/40 bg-primary/10">
        <Icon size={20} className="text-primary" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] uppercase tracking-[0.2em] text-primary">Достижение открыто</span>
        <span className="block truncate text-[14px] font-bold">{badge.title}</span>
        <span className="block truncate text-[12px] text-muted-foreground">{badge.desc}</span>
      </span>
    </div>
  )
}
