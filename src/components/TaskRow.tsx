import { useState } from 'react'
import { Check, Pencil } from 'lucide-react'
import type { Task } from '@/game/types'
import { CLASS_MAP, XP_BY_DIFFICULTY } from '@/game/data'
import { playXpSound } from '@/game/sound'
import { ClassIcon } from './ui-bits'
import { useGame } from '@/hooks/useGame'

export function TaskRow({ task, done, onEdit }: { task: Task; done: boolean; onEdit: (task: Task) => void }) {
  const { completeTask, undoTask } = useGame()
  const [floater, setFloater] = useState<number | null>(null)

  const xp = XP_BY_DIFFICULTY[task.difficulty]

  const toggle = () => {
    if (done) {
      undoTask(task)
      return
    }
    const gained = completeTask(task)
    if (gained) {
      playXpSound()
      setFloater(gained)
      setTimeout(() => setFloater(null), 950)
    }
  }

  return (
    <div
      className={`group relative flex items-center gap-3 border-b border-border py-3 transition-opacity duration-200 ${
        done ? 'opacity-50' : ''
      }`}
    >
      <button
        type="button"
        onClick={toggle}
        aria-pressed={done}
        aria-label={done ? `Снять отметку: ${task.title}` : `Выполнить: ${task.title}`}
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-input bg-card transition-colors duration-150 hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
      >
        {done && <Check size={20} className="check-pop text-primary" strokeWidth={3} />}
      </button>

      <button
        type="button"
        onClick={toggle}
        className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
      >
        <span className={`block truncate text-[15px] leading-snug ${done ? 'line-through' : ''}`}>{task.title}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
          <ClassIcon classId={task.classId} size={12} />
          {CLASS_MAP[task.classId].name}
        </span>
      </button>

      <span className="relative shrink-0 text-[13px] font-medium tabular-nums" style={{ color: done ? undefined : CLASS_MAP[task.classId].color }}>
        {floater !== null && (
          <span className="xp-float pointer-events-none absolute -top-2 right-0 whitespace-nowrap text-[13px] font-bold text-primary">
            +{floater} XP
          </span>
        )}
        {done ? '✓' : `+${xp}`}
      </span>

      <button
        type="button"
        onClick={() => onEdit(task)}
        aria-label={`Изменить: ${task.title}`}
        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity duration-150 hover:bg-secondary hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 max-md:opacity-60"
      >
        <Pencil size={14} />
      </button>
    </div>
  )
}
