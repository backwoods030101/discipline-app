import type { ReactNode } from 'react'
import { BookOpen, Coins, Flower2, Handshake, Sword, type LucideIcon } from 'lucide-react'
import type { ClassId } from '@/game/types'
import { CLASS_MAP } from '@/game/data'

export const CLASS_ICONS: Record<ClassId, LucideIcon> = {
  warrior: Sword,
  sage: BookOpen,
  merchant: Coins,
  monk: Flower2,
  diplomat: Handshake,
}

export function ClassIcon({ classId, size = 14, className }: { classId: ClassId; size?: number; className?: string }) {
  const Icon = CLASS_ICONS[classId]
  return <Icon size={size} className={className} style={{ color: CLASS_MAP[classId].color }} aria-hidden />
}

/** Прогресс-бар: янтарная заливка, плавная смена ширины */
export function ProgressBar({
  value,
  color = '#d69900',
  height = 6,
  label,
}: {
  value: number // 0..1
  color?: string
  height?: number
  label?: string
}) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="w-full overflow-hidden rounded-full bg-secondary"
      style={{ height }}
    >
      <div
        className="h-full rounded-full transition-[width] duration-300 ease-out"
        style={{ width: `${pct}%`, backgroundColor: color, filter: pct >= 100 ? 'brightness(1.25)' : undefined }}
      />
    </div>
  )
}

/** Метка раздела в стиле интерфейса */
export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 mt-7 flex items-baseline justify-between gap-3">
      <h2 className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">{children}</h2>
      {right}
    </div>
  )
}

/** Чип класса с цветной точкой */
export function ClassChip({ classId }: { classId: ClassId }) {
  const c = CLASS_MAP[classId]
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
      <ClassIcon classId={classId} size={13} />
      {c.name}
    </span>
  )
}
