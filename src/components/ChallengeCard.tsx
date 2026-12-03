import { Check, Flame, RotateCcw, Trophy } from 'lucide-react'
import type { Challenge, Task } from '@/game/types'
import { CHALLENGE_DAYS, CHALLENGE_REWARD_XP, CLASS_MAP } from '@/game/data'
import { challengeInfo } from '@/game/engine'
import { useGame } from '@/hooks/useGame'
import { ClassIcon } from './ui-bits'

export function ChallengeCard({ challenge, task }: { challenge: Challenge; task: Task }) {
  const { state, today, completeTask, restartChallenge, removeChallenge } = useGame()
  const info = challengeInfo(state, challenge, today)

  return (
    <article className="rounded-md border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-[15px] font-medium leading-snug">
            <Flame size={15} className="shrink-0 text-primary" aria-hidden />
            <span className="truncate">{task.title}</span>
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
            <ClassIcon classId={task.classId} size={12} />
            {CLASS_MAP[task.classId].name}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-md px-2 py-1 text-[11px] uppercase tracking-wider ${
            info.status === 'done'
              ? 'bg-primary/15 text-primary'
              : info.status === 'broken'
                ? 'bg-destructive/15 text-[#d65a4a]'
                : 'bg-secondary text-muted-foreground'
          }`}
        >
          {info.status === 'done' ? 'Финиш' : info.status === 'broken' ? 'Сломан' : `${info.progress}/${CHALLENGE_DAYS}`}
        </span>
      </div>

      {/* Календарь 30 дней */}
      <div className="mt-3 grid grid-cols-10 gap-1" role="img" aria-label={`Календарь челленджа: ${info.progress} из ${CHALLENGE_DAYS} дней`}>
        {info.cells.map((cell, i) => (
          <span
            key={cell.date}
            title={`День ${i + 1} · ${cell.date}`}
            className={`aspect-square rounded-[3px] ${
              cell.state === 'done' || cell.state === 'today-done'
                ? 'bg-primary'
                : cell.state === 'missed'
                  ? 'bg-[#d65a4a]/60'
                  : cell.state === 'today'
                    ? 'border border-primary/70 bg-transparent'
                    : 'bg-secondary'
            }`}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-muted-foreground">
        {info.status === 'active' && (
          <span>
            День {Math.min(info.progress + (info.todayDone ? 0 : 1), CHALLENGE_DAYS)} из {CHALLENGE_DAYS}
            {info.todayDone ? ' — сегодня отмечено' : ' — отметь привычку на экране «Сегодня»'}
          </span>
        )}
        {info.status === 'done' && (
          <span className="flex items-center gap-1.5 text-primary">
            <Trophy size={13} aria-hidden />
            Челлендж пройден · +{CHALLENGE_REWARD_XP} XP{challenge.rewarded ? ' получены' : ''}
          </span>
        )}
        {info.status === 'broken' && <span className="text-[#d65a4a]">Пропуск {info.brokenAt} — серия сломана</span>}

        {(info.status === 'broken' || info.status === 'done') && (
          <button
            type="button"
            onClick={() => restartChallenge(challenge.id)}
            className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md px-2 text-[11px] uppercase tracking-wider text-primary transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RotateCcw size={12} aria-hidden /> Начать заново
          </button>
        )}
        {info.status === 'done' && (
          <button
            type="button"
            onClick={() => removeChallenge(task.id)}
            className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md px-2 text-[11px] uppercase tracking-wider text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Check size={12} aria-hidden /> Убрать из челленджей
          </button>
        )}
        {info.status === 'active' && !info.todayDone && (
          <button
            type="button"
            onClick={() => completeTask(task)}
            className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md px-2 text-[11px] uppercase tracking-wider text-primary transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Check size={12} aria-hidden /> Отметить сегодня
          </button>
        )}
      </div>
    </article>
  )
}
