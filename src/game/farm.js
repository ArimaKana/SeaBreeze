// Farm rules: how long each crop takes, how it is tended, what it yields, and
// what the recycling bin pays. Pure data and arithmetic; play.js drives it.
import { plants, fruit, isTree } from './catalog.js'

// `grow` is seconds from seedling to harvest. Crops with `again` keep standing
// and bear fruit once more after that many seconds. `season` is when a crop
// grows fastest; it still grows all year round.
export const CROPS = {
  strawberry: { grow: 40, again: 30, yield: 2, season: '春' },
  wheat: { grow: 35, yield: 1, season: '春' },
  blueberry: { grow: 50, again: 35, yield: 3, season: '夏' },
  tomato: { grow: 45, again: 30, yield: 2, season: '夏' },
  watermelon: { grow: 75, yield: 1, season: '夏' },
  corn: { grow: 55, yield: 2, season: '秋' },
  pumpkin: { grow: 35, yield: 1, season: '秋' },
  grape: { grow: 80, again: 50, yield: 3, season: '秋' },
  carrot: { grow: 35, yield: 1, season: '冬' },
}
export const CROP_IDS = Object.keys(CROPS)
export const isCrop = (o) => !!o && Object.hasOwn(CROPS, o.id)
export const COMPOST = '堆肥'
const RICH = 0.66, // black soil
  IN_SEASON = 0.75,
  DRINK = 0.2,
  FEED = 0.15

const pace = (soil, inSeason) => (soil === 'soil' ? RICH : 1) * (inSeason ? IN_SEASON : 1)
export function growTime(id, soil = 'dirt', season = '') {
  const crop = CROPS[id]
  if (crop) return crop.grow * 1000 * pace(soil, crop.season === season)
  return (isTree({ id }) ? 90000 : 35000) * pace(soil, false)
}
// What a freshly planted seedling stores. Only crops grow through stages, so
// only they remember how long the whole journey is.
export function sprout(id, soil, season, now = Date.now()) {
  const span = growTime(id, soil, season)
  return CROPS[id] ? { ready: now + span, span, stage: 0 } : { ready: now + span }
}
// 0 sprout, 1 leafy, 2 about to bear fruit. Seedlings saved before stages
// existed have no span and stay sprouts until they are ripe.
export function stageOf(o, now = Date.now()) {
  if (!o.ready || !o.span) return 0
  const done = 1 - (o.ready - now) / o.span
  return done < 1 / 3 ? 0 : done < 2 / 3 ? 1 : 2
}
// The ground dries whenever a crop reaches its next stage, so a bed is worth
// up to three rounds of watering. Everything else keeps the original rule.
export function water(o, now = Date.now()) {
  if (!o?.ready) return false
  if (isCrop(o) && o.span) {
    if (o.wet) return false
    o.ready = Math.max(now, o.ready - o.span * DRINK)
    o.stage = stageOf(o, now)
  } else o.ready = now + Math.max(0, (o.ready - now) * 0.38 - 5000)
  o.wet = true
  return true
}
// One helping of compost per harvest: a little faster, and one more to pick.
export function feed(o, now = Date.now()) {
  if (!o?.ready || !isCrop(o) || o.fed) return false
  o.ready = Math.max(now, o.ready - (o.span || o.ready - now) * FEED)
  o.fed = true
  return true
}
export const yieldOf = (o) => (CROPS[o.id]?.yield || 1) + (o.fed ? 1 : 0)
// After picking, a crop that bears again waits without its fruit. Returns false
// for the ones that are done and leave the bed empty.
export function regrow(o, soil, season, now = Date.now()) {
  const crop = CROPS[o.id]
  if (!crop?.again) return false
  const wait = crop.again * 1000 * pace(soil, crop.season === season)
  Object.assign(o, { ready: now + wait, span: wait * 3, stage: 2 })
  delete o.wet
  delete o.fed
  return true
}

// ── Recycling bin ─────────────────────────────────────────────────
export const BIN_SIZE = 60
const PRODUCE_LIST = [...CROP_IDS.map((id) => plants[id]), ...Object.values(fruit)]
const PRODUCE = new Set(PRODUCE_LIST)
const ORGANIC = new Set([...PRODUCE_LIST, ...Object.values(plants), '松果', '蘑菇'])
export const isProduce = (name) => PRODUCE.has(name)
export const isOrganic = (name) => ORGANIC.has(name) || name.endsWith('幼苗')
export const binCount = (bin) => Object.values(bin || {}).reduce((n, k) => n + k, 0)
// One kind of produce is in demand each day and pays double.
export const wantedOn = (day = 0) => PRODUCE_LIST[(day * 7 + Math.floor(day / 100)) % PRODUCE_LIST.length]
export const ORGANIC_PER_COMPOST = 4
export function binPrice(name, price, wanted) {
  return Math.round(price(name) * (name === wanted ? 2 : isProduce(name) ? 1.2 : 1))
}
export function binQuote(bin, price, wanted = '') {
  let count = 0,
    coins = 0,
    organic = 0
  for (const [name, n] of Object.entries(bin || {})) {
    count += n
    coins += n * binPrice(name, price, wanted)
    if (isOrganic(name)) organic += n
  }
  return { count, coins, compost: Math.floor(organic / ORGANIC_PER_COMPOST) }
}
