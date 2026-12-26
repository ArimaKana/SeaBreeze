import { DAYS_PER_SEASON, islandTime } from './clock.js'

export const PERIOD_HOURS = 6
export const PERIOD_NAMES = ['深夜', '上午', '午后', '傍晚']
const SEASON_INDEX = { 春: 0, 夏: 1, 秋: 2, 冬: 3 }

export const WEATHERS = {
  sunny: {
    id: 'sunny',
    name: '晴朗',
    rain: 0,
    snow: 0,
    wind: 0.25,
    cloud: 0,
    wet: false,
    tip: '阳光明媚，适合去海边捡贝壳、垂钓或举办茶话会',
  },
  cloudy: {
    id: 'cloudy',
    name: '多云',
    rain: 0,
    snow: 0,
    wind: 0.45,
    cloud: 0.62,
    wet: false,
    tip: '云朵柔和地遮住日光，海岛笼罩在温润的天色里',
  },
  rain: {
    id: 'rain',
    name: '小雨',
    rain: 1,
    snow: 0,
    wind: 0.72,
    cloud: 0.88,
    wet: true,
    tip: '细雨滋润大地，户外作物会自动浇水，鱼群也更活跃',
  },
  snow: {
    id: 'snow',
    name: '飘雪',
    rain: 0,
    snow: 1,
    wind: 0.55,
    cloud: 0.72,
    wet: false,
    tip: '轻柔的雪花慢慢飘落，把小岛装点成童话世界',
  },
}

export const WEATHER_IDS = Object.keys(WEATHERS)

export const SEASON_WEATHERS = {
  春: ['sunny', 'cloudy', 'rain'],
  夏: ['sunny', 'cloudy', 'rain'],
  秋: ['sunny', 'cloudy', 'rain'],
  冬: ['sunny', 'cloudy', 'snow'],
}

// Redistribute dry weather without changing any rain or winter snow slots.
const WEIGHTS = {
  春: [
    ['sunny', 0.58],
    ['cloudy', 0.82],
    ['rain', 1.0],
  ],
  夏: [
    ['sunny', 0.6],
    ['cloudy', 0.8],
    ['rain', 1.0],
  ],
  秋: [
    ['sunny', 0.56],
    ['cloudy', 0.84],
    ['rain', 1.0],
  ],
  冬: [
    ['sunny', 0.32],
    ['cloudy', 0.54],
    ['snow', 0.88],
    ['sunny', 1.0],
  ],
}

export function isWeatherId(id) {
  return typeof id === 'string' && Object.hasOwn(WEATHERS, id)
}

export function isWeatherAllowedInSeason(id, season = '春') {
  const pool = SEASON_WEATHERS[season] || SEASON_WEATHERS.春
  return pool.includes(id)
}

export function weatherLabel(id) {
  return WEATHERS[id]?.name || WEATHERS.sunny.name
}

function hashSlot(season, day, period) {
  const s = SEASON_INDEX[season] ?? 0
  let x = (s * 997 + day * 131 + period * 37 + 4129) | 0
  x = Math.imul(x ^ (x >>> 16), 2246822519)
  x = Math.imul(x ^ (x >>> 13), 3266489917)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

export function weatherForSlot(season, day, period) {
  // Always greet a brand-new island's opening morning with clear sunshine.
  if (season === '春' && day === 1 && period === 1) return 'sunny'
  const roll = hashSlot(season, day, period)
  const table = WEIGHTS[season] || WEIGHTS.春
  let picked = table.at(-1)[0]
  for (const [id, edge] of table) {
    if (roll < edge) {
      picked = id
      break
    }
  }
  return isWeatherAllowedInSeason(picked, season) ? picked : 'sunny'
}

export function weatherAt(state, now = Date.now()) {
  const time = islandTime(state, now)
  const period = Math.floor(time.hour / PERIOD_HOURS) % 4
  const id = weatherForSlot(time.season, time.day, period)
  return {
    ...WEATHERS[id],
    natural: id,
    manual: false,
    period,
    season: time.season,
    day: time.day,
  }
}

const SEASONS = '春夏秋冬'

export function forecast(state, now = Date.now(), count = 4) {
  const time = islandTime(state, now)
  const startPeriod = Math.floor(time.hour / PERIOD_HOURS) % 4
  const startSeason = SEASON_INDEX[time.season] ?? 0
  const list = []
  for (let i = 1; i <= count; i++) {
    const total = startPeriod + i
    const period = total % 4
    const dayShift = Math.floor(total / 4)
    const rawDay = time.day - 1 + dayShift
    const season = SEASONS[(startSeason + Math.floor(rawDay / DAYS_PER_SEASON)) % SEASONS.length]
    const day = (rawDay % DAYS_PER_SEASON) + 1
    const id = weatherForSlot(season, day, period)
    list.push({
      season,
      day,
      period,
      slot: PERIOD_NAMES[period],
      id,
      name: weatherLabel(id),
    })
  }
  return list
}
