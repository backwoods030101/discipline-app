// Яндекс.Метрика: безопасная отправка целей.
// Счётчик инициализируется в index.html (номер — в переменной YM_COUNTER там же).
// Если счётчик не подключён или заблокирован — просто ничего не происходит.

declare global {
  interface Window {
    ym?: (...args: unknown[]) => void
    YM_COUNTER?: number
  }
}

export function metrikaGoal(id: string): void {
  try {
    if (typeof window.ym === 'function' && window.YM_COUNTER) {
      window.ym(window.YM_COUNTER, 'reachGoal', id)
    }
  } catch {
    // аналитика не должна ломать приложение
  }
}
