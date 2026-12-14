export const DAY_MS = 30 * 60 * 1000
export const DAYS_PER_SEASON = 15
const SEASONS = '春夏秋冬'
const HOUR_MS = DAY_MS / 24

// Count from midnight on the first day, even though a new island opens at 10:00.
export function islandTime(state, now = Date.now()) {
  const elapsed = Math.max(0, now - state.dayStart) + (10 + (state.fastForward || 0)) * HOUR_MS
  const days = Math.floor(elapsed / DAY_MS)
  return {
    hour: (elapsed % DAY_MS) / HOUR_MS,
    season: SEASONS[Math.floor(days / DAYS_PER_SEASON) % SEASONS.length],
    day: (days % DAYS_PER_SEASON) + 1,
  }
}
export function islandHour(state, now = Date.now()) {
  return islandTime(state, now).hour
}
export function formatDate({ season, day }) {
  return season + day + '日'
}
export function formatHour(hour) {
  const mins = Math.floor(hour * 60 + 0.00001) % 1440
  return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0')
}
export function skyLight(hour) {
  const sun = Math.sin(((hour - 6) * Math.PI) / 12)
  const day = Math.max(0, Math.min(1, (sun + 0.39) * 1.48))
  const sunset = Math.max(0, 1 - Math.abs(sun - 0.015) * 2.65)
  return { day, sunset, sun }
}
