import { useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import { useGame } from '@/hooks/useGame'
import { classRank, levelFromXP } from '@/game/engine'
import { CLASSES } from '@/game/data'
import { metrikaGoal } from '@/game/metrika'

const W = 1080
const H = 1350

/** Генерирует карточку прогресса (PNG) и предлагает поделиться или скачать */
export function ShareCardButton() {
  const { state } = useGame()
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const share = async () => {
    setBusy(true)
    try {
      const blob = await renderCard(state)
      const file = new File([blob], 'put-discipliny-progress.png', { type: 'image/png' })
      metrikaGoal('share_progress')

      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
      if (nav.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Путь Дисциплины',
          text: 'Мой прогресс в приложении «Путь Дисциплины» — put-discipliny.ru',
        })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        a.click()
        URL.revokeObjectURL(url)
        setSaved(true)
        setTimeout(() => setSaved(false), 2500)
      }
    } catch {
      // пользователь отменил шеринг — ничего страшного
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      disabled={busy}
      className="mx-auto mt-5 flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-primary/50 bg-primary/10 px-4 text-[12px] font-bold uppercase tracking-wider text-primary transition-all hover:bg-primary/20 active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {saved ? <Download size={15} aria-hidden /> : <Share2 size={15} aria-hidden />}
      {busy ? 'Готовлю карточку…' : saved ? 'Сохранено в загрузки' : 'Поделиться прогрессом'}
    </button>
  )
}

async function renderCard(state: ReturnType<typeof useGame>['state']): Promise<Blob> {
  try {
    await document.fonts.ready
  } catch {
    // шрифты не критичны
  }

  const p = state.profile
  const lvl = levelFromXP(p.totalXP)
  const mainClass = CLASSES.reduce((a, b) => (p.classXP[a.id] >= p.classXP[b.id] ? a : b))
  const rank = classRank(mainClass.id, p.classXP[mainClass.id])
  const dateStr = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  // Фон
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#1b1509')
  bg.addColorStop(0.5, '#14100a')
  bg.addColorStop(1, '#0c0906')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Свечение
  const glow = ctx.createRadialGradient(W / 2, H * 0.36, 60, W / 2, H * 0.36, 560)
  glow.addColorStop(0, 'rgba(214,153,0,0.28)')
  glow.addColorStop(1, 'rgba(214,153,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Рамка
  ctx.strokeStyle = 'rgba(214,153,0,0.45)'
  ctx.lineWidth = 3
  ctx.strokeRect(42, 42, W - 84, H - 84)

  const center = (text: string, y: number, font: string, color: string, spacing = 0) => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (spacing > 0 && 'letterSpacing' in ctx) {
      ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${spacing}px`
    }
    ctx.fillText(text, W / 2, y)
    if ('letterSpacing' in ctx) {
      ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px'
    }
  }

  // Шапка
  center('П У Т Ь   Д И С Ц И П Л И Н Ы', 130, '500 30px "JetBrains Mono", monospace', '#a08c6a', 4)

  // Меч
  center('⚔️', 300, '150px serif', '#d69900')

  // Ранг и класс
  center(rank.rank.toUpperCase(), 460, '700 92px "Cormorant", Georgia, serif', '#f0b323')
  center(`${mainClass.name} · уровень ${lvl.level}`, 530, '500 34px "Cormorant", Georgia, serif', '#c9bda6')

  // Прогресс уровня
  const barW = 560
  const barY = 585
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  roundRect(ctx, W / 2 - barW / 2, barY, barW, 12, 6)
  ctx.fill()
  ctx.fillStyle = '#d69900'
  roundRect(ctx, W / 2 - barW / 2, barY, Math.max(14, barW * lvl.progress), 12, 6)
  ctx.fill()

  // Линия-разделитель
  ctx.strokeStyle = 'rgba(214,153,0,0.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(W / 2 - 260, 690)
  ctx.lineTo(W / 2 + 260, 690)
  ctx.stroke()

  // Статистика
  const stats: { value: string; label: string }[] = [
    { value: String(p.streak), label: 'ДНЕЙ СЕРИЯ' },
    { value: String(p.totalXP), label: 'ВСЕГО XP' },
    { value: String(p.bestStreak), label: 'ЛУЧШАЯ СЕРИЯ' },
  ]
  stats.forEach((s, i) => {
    const x = W / 2 + (i - 1) * 300
    ctx.font = '700 84px "Cormorant", Georgia, serif'
    ctx.fillStyle = i === 0 ? '#f0b323' : '#e8e0cf'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(s.value, x, 800)
    ctx.font = '500 22px "JetBrains Mono", monospace'
    ctx.fillStyle = '#8f8268'
    ctx.fillText(s.label, x, 862)
  })

  // Итоговая фраза
  center('Каждый день — один шаг по Пути.', 990, 'italic 500 36px "Cormorant", Georgia, serif', '#c9bda6')

  // Подвал
  center(dateStr, 1150, '400 26px "JetBrains Mono", monospace', '#8f8268')
  center('put-discipliny.ru', 1215, '700 34px "JetBrains Mono", monospace', '#f0b323')

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png')
  })
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
