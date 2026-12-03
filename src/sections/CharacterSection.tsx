import { useMemo } from 'react'
import { Flame, Heart, TrendingUp } from 'lucide-react'
import { useGame } from '@/hooks/useGame'
import { addDays, classRank, levelFromXP, parseDate, plannedTasks, todayStr } from '@/game/engine'
import { CLASSES, streakMultiplier } from '@/game/data'
import { ClassIcon, ProgressBar, SectionTitle } from '@/components/ui-bits'
import { Achievements } from '@/components/Achievements'
import { Heatmap } from '@/components/Heatmap'
import { ShareCardButton } from '@/components/ShareCard'

export function CharacterSection() {
  const { state, today } = useGame()
  const { profile } = state
  const lvl = levelFromXP(profile.totalXP)
  const mult = streakMultiplier(profile.streak)

  // Главный класс — максимум XP
  const mainClass = useMemo(
    () => CLASSES.reduce((a, b) => (profile.classXP[a.id] >= profile.classXP[b.id] ? a : b)),
    [profile.classXP],
  )
  const mainRank = classRank(mainClass.id, profile.classXP[mainClass.id])

  // Статистика за 7 дней
  const weekStats = useMemo(() => {
    const days: { date: string; xp: number; planned: number; completed: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const date = addDays(today, -i)
      const hist = state.profile.history.find((h) => h.date === date)
      if (date === today) {
        const comps = state.completions.filter((c) => c.date === today)
        days.push({
          date,
          xp: comps.reduce((s, c) => s + c.xp, 0),
          planned: plannedTasks(state.tasks, today).length,
          completed: comps.length,
        })
      } else {
        days.push({ date, xp: hist?.xp ?? 0, planned: hist?.planned ?? 0, completed: hist?.completed ?? 0 })
      }
    }
    return days
  }, [state, today])

  const weekXP = weekStats.reduce((s, d) => s + d.xp, 0)
  const weekPlanned = weekStats.reduce((s, d) => s + d.planned, 0)
  const weekCompleted = weekStats.reduce((s, d) => s + d.completed, 0)
  const weekRate = weekPlanned > 0 ? Math.round((weekCompleted / weekPlanned) * 100) : 0
  const weekPerfect = weekStats.filter((d) => d.planned > 0 && d.completed === d.planned).length
  const maxDayXP = Math.max(1, ...weekStats.map((d) => d.xp))

  return (
    <div className="rise-in">
      {/* Карточка героя */}
      <header className="pt-6 text-center">
        <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">{mainClass.name}</p>
        <h1 className="font-display mt-1 text-[34px] font-bold leading-tight text-primary">{mainRank.rank}</h1>
        <p className="mt-1 text-[12px] uppercase tracking-wider text-muted-foreground">
          Уровень {lvl.level} · {profile.totalXP} XP всего
        </p>

        <div className="mx-auto mt-4 max-w-[280px]">
          <div className="mb-1.5 flex justify-between text-[11px] tabular-nums text-muted-foreground">
            <span>{lvl.current} XP</span>
            <span>{lvl.needed} XP</span>
          </div>
          <ProgressBar value={lvl.progress} height={8} label="Прогресс до следующего уровня" />
        </div>

        {/* HP и серия */}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className="rounded-md border border-border bg-card p-3 text-left">
            <div className="mb-1.5 flex items-center justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Heart size={13} className="text-[#d65a4a]" aria-hidden /> Здоровье
              </span>
              <span className="tabular-nums">{profile.hp}/100</span>
            </div>
            <ProgressBar value={profile.hp / 100} color="#d65a4a" height={5} label="Здоровье героя" />
          </div>
          <div className="rounded-md border border-border bg-card p-3 text-left">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Flame size={13} className={`text-primary ${profile.streak >= 3 ? 'flame-pulse' : ''}`} aria-hidden /> Серия
              </span>
              {mult > 1 && <span className="font-bold text-primary">×{mult} XP</span>}
            </div>
            <p className="mt-1 text-[20px] font-bold leading-none tabular-nums">
              {profile.streak} <span className="text-[11px] font-normal text-muted-foreground">дн. подряд</span>
            </p>
          </div>
        </div>

        <ShareCardButton />
      </header>

      {/* Неделя */}
      <SectionTitle>Последние 7 дней</SectionTitle>
      <div className="rounded-md border border-border bg-card p-4">
        <div className="flex h-20 items-end gap-1.5">
          {weekStats.map((d) => (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-sm bg-primary/85 transition-[height] duration-300"
                style={{ height: `${Math.max(d.xp > 0 ? 8 : 2, (d.xp / maxDayXP) * 64)}px`, opacity: d.xp > 0 ? 1 : 0.25 }}
                title={`${d.date}: ${d.xp} XP`}
              />
              <span className="text-[9px] uppercase text-muted-foreground">
                {['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][parseDate(d.date).getDay()]}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-center md:grid-cols-4">
          <Stat label="XP за неделю" value={String(weekXP)} accent />
          <Stat label="Выполнено" value={`${weekRate}%`} />
          <Stat label="Идеальных дней" value={String(weekPerfect)} />
          <Stat label="Лучшая серия" value={String(profile.bestStreak)} />
        </div>
      </div>

      {/* Тепловая карта */}
      <SectionTitle>Карта пути · 13 недель</SectionTitle>
      <Heatmap />

      {/* Достижения */}
      <SectionTitle>Достижения</SectionTitle>
      <Achievements />

      {/* Классы */}
      <SectionTitle right={<TrendingUp size={14} className="text-muted-foreground" aria-hidden />}>Пути прокачки</SectionTitle>
      <div className="grid gap-3 md:grid-cols-2">
        {CLASSES.map((c) => {
          const xp = profile.classXP[c.id]
          const rank = classRank(c.id, xp)
          const isMain = c.id === mainClass.id
          return (
            <div key={c.id} className="rounded-md border border-border bg-card p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[13px]">
                  <ClassIcon classId={c.id} size={15} />
                  <span className="font-medium">{c.name}</span>
                  {isMain && xp > 0 && <span className="text-[10px] uppercase tracking-widest text-primary">главный</span>}
                </span>
                <span className="text-[12px] text-muted-foreground">
                  <span className="font-display text-[15px] font-semibold" style={{ color: c.color }}>
                    {rank.rank}
                  </span>{' '}
                  · {rank.level} ур.
                </span>
              </div>
              <ProgressBar value={rank.level >= 10 ? 1 : rank.progress.progress} color={c.color} height={4} label={`Прогресс класса ${c.name}`} />
              <p className="mt-1.5 text-[11px] tabular-nums text-muted-foreground">{xp} XP</p>
            </div>
          )
        })}
      </div>

      {/* Дневник успехов */}
      {state.reflections.length > 0 && (
        <>
          <SectionTitle>Дневник успехов</SectionTitle>
          <div className="rounded-md border border-border bg-card">
            {[...state.reflections]
              .sort((a, b) => (a.date < b.date ? 1 : -1))
              .slice(0, 7)
              .map((r) => (
                <div key={r.date} className="border-b border-border/60 px-4 py-3 last:border-0">
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    {new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' }).format(
                      parseDate(r.date),
                    )}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-foreground/90">{r.text}</p>
                </div>
              ))}
          </div>
        </>
      )}

      <p className="mt-6 text-[12px] leading-relaxed text-muted-foreground">
        Здоровье падает на 10 за каждую пропущенную задачу дня и восстанавливается на 10 за идеальный день.
        При 0 HP серия сгорает. Серия дней даёт множитель XP: ×1.1 с 3 дней, ×1.25 с 7, ×1.4 с 14, ×1.5 с 30.
      </p>
    </div>
  )
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <p className={`text-[18px] font-bold tabular-nums ${accent ? 'text-primary' : ''}`}>{value}</p>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  )
}

export { todayStr }
