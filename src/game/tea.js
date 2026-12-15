// Tea party rules, recipes, tastes and pure session logic. Nothing in this
// file touches the DOM or mutates saved state; play.js and Party.vue drive it.
import { animalKinds, animalRoster, center, isFish, isPlant, isTree, tiles } from './catalog.js'
import { areaKey, areaOf, walkable } from './world.js'

export const TEAS = {
  daisy: { name: '雏菊清茶', cost: { 白雏菊: 2 }, note: '清淡花香' },
  peach: { name: '蜜桃甜茶', cost: { 蜜桃: 1, 白雏菊: 1 }, note: '蜜桃果香' },
  citrus: { name: '柑橘果茶', cost: { 柑橘: 2 }, note: '柑橘酸甜' },
  apple: { name: '苹果热茶', cost: { 苹果: 2 }, note: '苹果暖香' },
  wheat: { name: '麦香暖茶', cost: { 小麦: 2, 向日葵: 1 }, note: '谷物焦香' },
  spring: { name: '春·花信茶', cost: { 白雏菊: 2, 蜜桃: 1 }, note: '春花清香', season: '春' },
  summer: { name: '夏·海风冰茶', cost: { 柑橘: 2, 蜜桃: 1 }, note: '冰爽果香', season: '夏' },
  autumn: { name: '秋·丰收果茶', cost: { 苹果: 2, 柑橘: 1 }, note: '秋果甜香', season: '秋' },
  winter: { name: '冬·暖阳麦茶', cost: { 小麦: 2, 苹果: 1 }, note: '暖麦甜香', season: '冬' },
}
export const TREATS = {
  carrotCake: { name: '胡萝卜蛋糕', cost: { 胡萝卜: 2, 小麦: 2 }, note: '胡萝卜甜香' },
  applePie: { name: '苹果派', cost: { 苹果: 2, 小麦: 2 }, note: '烤苹果香' },
  peachTart: { name: '蜜桃挞', cost: { 蜜桃: 1, 小麦: 2 }, note: '蜜桃酥甜' },
  fishCookie: { name: '小鱼饼干', cost: { 小麦: 2 }, anyFish: 1, note: '鲜鱼脆香' },
  pumpkinPie: { name: '南瓜饼', cost: { 南瓜: 2, 小麦: 2 }, note: '南瓜软糯' },
  sunflowerCrisp: { name: '向日葵籽脆饼', cost: { 向日葵: 2, 小麦: 1 }, note: '葵籽酥香' },
}
export const RECIPES = { ...TEAS, ...TREATS }
export const TEA_IDS = Object.keys(TEAS)
export const TREAT_IDS = Object.keys(TREATS)
export const RECIPE_IDS = [...TEA_IDS, ...TREAT_IDS]
export const recipeKind = (id) => (TEAS[id] ? 'tea' : TREATS[id] ? 'treat' : '')
const NAME_TO_ID = Object.fromEntries(RECIPE_IDS.map((id) => [RECIPES[id].name, id]))
export const recipeIdByName = (name) => NAME_TO_ID[name] || ''
export const isTeaName = (name) => Object.hasOwn(NAME_TO_ID, name)
export const recipeName = (id) => RECIPES[id]?.name || ''

export const INITIAL_LEARNED = ['daisy', 'peach', 'carrotCake', 'applePie']
// Recipes unlock automatically once their counter is reached.
export const LEARN_RULES = [
  { ids: ['citrus', 'peachTart'], parties: 1 },
  { ids: ['fishCookie'], parties: 2 },
  { ids: ['wheat', 'pumpkinPie'], parties: 3 },
  { ids: ['apple', 'sunflowerCrisp'], tastes: 3 },
]
export function learnText(id) {
  if (INITIAL_LEARNED.includes(id)) return '初始配方'
  const season = RECIPES[id]?.season
  if (season) return season + '季限定'
  for (const rule of LEARN_RULES)
    if (rule.ids.includes(id))
      return rule.parties != null ? '举办 ' + rule.parties + ' 次茶会解锁' : '发现 ' + rule.tastes + ' 个口味解锁'
  return '未解锁'
}

export const FAVORITES = {
  'rabbit-white': { tea: 'daisy', treat: 'carrotCake' },
  'rabbit-grey': { tea: 'apple', treat: 'carrotCake' },
  'bird-blue': { tea: 'daisy', treat: 'sunflowerCrisp' },
  'bird-yellow': { tea: 'citrus', treat: 'sunflowerCrisp' },
  'bird-red': { tea: 'peach', treat: 'peachTart' },
  'cat-orange': { tea: 'wheat', treat: 'fishCookie' },
  'cat-tuxedo': { tea: 'apple', treat: 'fishCookie' },
  'dog-shiba': { tea: 'citrus', treat: 'pumpkinPie' },
  'dog-white': { tea: 'apple', treat: 'applePie' },
  redpanda: { tea: 'peach', treat: 'peachTart' },
  deer: { tea: 'citrus', treat: 'carrotCake' },
  sheep: { tea: 'wheat', treat: 'pumpkinPie' },
  alpaca: { tea: 'peach', treat: 'peachTart' },
  peacock: { tea: 'daisy', treat: 'sunflowerCrisp' },
  squirrel: { tea: 'apple', treat: 'applePie' },
}
export const RETURN_GIFTS = {
  rabbit: '胡萝卜',
  bird: '小麦',
  cat: '鲫鱼',
  dog: '苹果',
  redpanda: '蜜桃',
  deer: '苹果',
  sheep: '小麦',
  alpaca: '蜜桃',
  peacock: '向日葵',
  squirrel: '柑橘',
}
export const CHATS = {
  rabbit: ['今天的风软软的。', '茶点闻起来好香呀。', '下次还想来喝茶～'],
  bird: ['这壶茶香香的！', '花和茶最配啦。', '我刚才听见风铃响啦。'],
  cat: ['晒太阳喝茶最舒服了。', '这点心真不错。', '嗯…茶温刚刚好。'],
  dog: ['和大家一起喝茶真开心！', '我能再来一块吗？', '茶会真好玩！'],
  redpanda: ['刚摘的果子最甜。', '慢慢喝茶才香呢。', '谢谢你的邀请呀。'],
  deer: ['林子里的叶子落下来了。', '这茶真暖和。', '下次我带朋友一起来～'],
  sheep: ['毛茸茸的，喝茶最舒服。', '这个点心软软的！', '咩～今天也很开心。'],
  alpaca: ['我一直在找好喝的茶呢。', '慢慢喝，不着急。', '你的茶会真热闹呀。'],
  peacock: ['今天我的羽毛好看吗？', '花茶和我的尾巴最配啦。', '走起路来我会把尾巴收好。'],
  squirrel: ['我藏的坚果可多了！', '茶点留一块给我好吗？', '树上的风景最好啦。'],
}

export const TEA_TABLES = ['teaTable', 'tea']
export const STOVES = ['teaStove']
export const isTeaTable = (id) => TEA_TABLES.includes(id)
export const isStove = (id) => STOVES.includes(id)
export const SEATS = {
  cushion: 1,
  stool: 1,
  chair: 1,
  barrelStool: 1,
  cupcakeStool: 1,
  velvetChair: 1,
  rockingChair: 1,
  ironChair: 1,
  beanBag: 1,
  bench: 2,
  logBench: 2,
  windowSeat: 2,
}
// Top surface of each seat model in scene units, measured from the ground.
// Guests are raised by this much so they sit on the seat instead of inside it.
export const SEAT_HEIGHT = {
  cushion: 0.15,
  stool: 0.525,
  chair: 0.53,
  barrelStool: 0.67,
  cupcakeStool: 0.7,
  velvetChair: 0.525,
  rockingChair: 0.535,
  ironChair: 0.52,
  beanBag: 0.52,
  bench: 0.55,
  logBench: 0.665,
  windowSeat: 0.52,
}
export const seatHeight = (id) => SEAT_HEIGHT[id] || 0
export const SEAT_RADIUS = 2.5
const TEAHOUSE = new Set([
  'tatami',
  'curioShelf',
  'teaCabinet',
  'bambooScreen',
  'cushion',
  'teaStove',
  'scroll',
  'paperLantern',
])
const FLORA = new Set([
  'pot',
  'plantstand',
  'flowerCart',
  'orchidStand',
  'plantTower',
  'hangingBasket',
  'roseStand',
  'succulentTable',
  'terrarium',
])
const LAMPS = new Set([
  'lamp',
  'stoneLantern',
  'redLantern',
  'paperLantern',
  'campLantern',
  'moonLamp',
  'lampstand',
  'lampdesk',
  'lantern',
])
const MUSIC = new Set(['chime', 'music', 'gramophone'])

export const anyFishCount = (bag) => Object.keys(bag).filter(isFish).reduce((n, name) => n + bag[name], 0)

// Seats are individual tiles of chair-like furniture inside SEAT_RADIUS of
// the table, and each one needs its own tile or a neighbour the guest can
// step onto.
export function findSeats(s, table) {
  const a = areaOf(s)
  const tc = center(table)
  const spots = []
  for (const o of Object.values(a.items)) {
    const cap = SEATS[o.id]
    if (!cap) continue
    const oc = center(o)
    const d = Math.hypot(oc.x - tc.x, oc.z - tc.z)
    if (d > SEAT_RADIUS + 1e-6) continue
    for (const [x, z] of tiles(o)) {
      let ok = walkable(s, x, z)
      for (let dx = -1; dx <= 1 && !ok; dx++)
        for (let dz = -1; dz <= 1 && !ok; dz++)
          if ((dx || dz) && walkable(s, x + dx, z + dz)) ok = true
      if (ok) spots.push({ x, z, seat: o.id, dist: d })
    }
  }
  spots.sort((p, q) => p.dist - q.dist || q.z - p.z || p.x - q.x)
  return spots
}

export function comfort(s, table) {
  const a = areaOf(s)
  const tc = center(table)
  const near = (radius) => {
    const out = []
    for (const o of Object.values(a.items)) {
      if (o === table) continue
      const oc = center(o)
      if (Math.hypot(oc.x - tc.x, oc.z - tc.z) <= radius + 1e-6) out.push(o)
    }
    return out
  }
  const near3 = near(3)
  const near4 = near(4)
  const flora = near3.filter((o) => (isPlant(o) && !isTree(o)) || FLORA.has(o.id)).length
  const lamp = near3.some((o) => LAMPS.has(o.id))
  const music = near4.some((o) => MUSIC.has(o.id))
  const style = near3.filter((o) => TEAHOUSE.has(o.id)).length
  const tea = !!TEAS[table.tea]
  const treats = (table.treats || []).filter((id) => TREATS[id]).length
  const items = [
    { key: 'tea', label: '桌上有一壶茶', ok: tea, points: 1 },
    { key: 'treat2', label: '点心至少 2 款', ok: treats >= 2, points: 1 },
    { key: 'treat3', label: '点心摆满 3 款', ok: treats >= 3, points: 1 },
    { key: 'flora', label: '3 格内有两株花草盆栽', ok: flora >= 2, points: 1 },
    { key: 'lamp', label: '3 格内有一盏灯', ok: lamp, points: 1 },
    { key: 'music', label: '4 格内有风铃或八音盒', ok: music, points: 1 },
    { key: 'style', label: '3 格内有两件听雨茶寮家具', ok: style >= 2, points: 1 },
  ]
  return { total: items.filter((i) => i.ok).length, items, flora, style, music }
}

export function startHeat(score, teaId, hour, season) {
  const base = score * 3
  const afternoon = hour >= 14 && hour < 17 ? 6 : 0
  const seasonal = TEAS[teaId]?.season && TEAS[teaId].season === season ? 6 : 0
  return { base, afternoon, seasonal, total: base + afternoon + seasonal }
}

export function canStartParty(s, table, guestIds = []) {
  if (!table || !isTeaTable(table.id)) return '先摆一张矮茶桌或茶具桌'
  if (!TEAS[table.tea]) return '先煮一壶茶放上桌'
  const treats = (table.treats || []).filter((id) => TREATS[id])
  if (treats.length < 2) return '还要再摆 1 款点心'
  if (!Array.isArray(guestIds) || guestIds.length < 2) return '至少邀请 2 位朋友'
  if (guestIds.length > 4) return '最多邀请 4 位朋友'
  if (new Set(guestIds).size !== guestIds.length) return '有重复的客人'
  for (const id of guestIds) {
    const r = animalRoster.find((x) => x.id === id)
    if (!r) return '找不到这位朋友'
    if ((s.journal.friends?.[id] || 0) < 1) return r.name + '还不够熟悉（至少 1 颗心）'
  }
  const seats = findSeats(s, table)
  if (seats.length < guestIds.length) return '座位不够：邀请 ' + guestIds.length + ' 位需要 ' + guestIds.length + ' 个座位'
  return ''
}

export function createParty(s, table, guestIds, env = {}) {
  const now = env.now ?? performance.now()
  const hour = env.hour ?? 12
  const season = env.season ?? '春'
  const seats = findSeats(s, table).slice(0, 4)
  const c = comfort(s, table)
  const h = startHeat(c.total, table.tea, hour, season)
  const tc = center(table)
  // Outgoing animals get the seats nearest the table, shy ones sit farther.
  const ordered = [...guestIds].sort((a, b) => {
    const ra = animalRoster.find((x) => x.id === a),
      rb = animalRoster.find((x) => x.id === b)
    return Number(!!animalKinds[ra.kind]?.shy) - Number(!!animalKinds[rb.kind]?.shy)
  })
  const guests = ordered.map((id, i) => {
    const r = animalRoster.find((x) => x.id === id)
    const seat = seats[i]
    return {
      id,
      kind: r.kind,
      look: r.look,
      name: r.name,
      seat: { x: seat.x, z: seat.z, id: seat.seat },
      lift: seatHeight(seat.seat),
      angle: Math.atan2(tc.x - seat.x, tc.z - seat.z),
      mood: 0,
      done: false,
      wish: null,
      wishUntil: 0,
      lastWish: '',
      nextWishAt: now + 1900 + i * 420,
      favored: { tea: false, treat: false },
      arrived: false,
      route: null,
      routeIndex: 0,
      arriveAt: 0,
      scent: false,
    }
  })
  return {
    area: areaKey(s),
    x: table.x,
    z: table.z,
    tx: tc.x,
    tz: tc.z,
    tea: table.tea,
    treats: [...(table.treats || [])],
    comfort: c.total,
    music: c.music,
    heat: h.total,
    startHeat: h,
    phase: 'gather',
    season,
    startedAt: now,
    gatherUntil: now + 4000,
    endsAt: now + 240000,
    endingAt: 0,
    guests,
    result: null,
  }
}

const WISHES = [
  ['tea', 0.4],
  ['treat', 0.4],
  ['chat', 0.2],
]
export function pickWish(last = '', random = Math.random) {
  const pool = WISHES.filter(([k]) => k !== last)
  const total = pool.reduce((sum, [, w]) => sum + w, 0)
  let r = random() * total
  for (const [k, w] of pool) {
    if (r < w) return k
    r -= w
  }
  return pool[pool.length - 1][0]
}

export function stepParty(party, now, random = Math.random) {
  const events = []
  if (!party) return events
  if (party.phase === 'hosting') {
    if (party.guests.every((g) => g.done)) {
      party.phase = 'ending'
      party.endingAt = now + 2000
      events.push({ type: 'ending' })
      return events
    }
    if (now >= party.endsAt) {
      events.push({ type: 'finish' })
      return events
    }
    for (const g of party.guests) {
      if (g.done) continue
      if (g.wish && now > g.wishUntil) {
        g.wish = null
        g.nextWishAt = now + 2500
      }
      if (!g.wish && now >= g.nextWishAt) {
        g.wish = pickWish(g.lastWish, random)
        g.wishUntil = now + 18000
        g.lastWish = g.wish
        events.push({ type: 'wish', guest: g.id, wish: g.wish })
      }
    }
  } else if (party.phase === 'ending' && now >= party.endingAt) {
    events.push({ type: 'finish' })
  }
  return events
}

export function serveWish(party, guestId, kind, treatId, now) {
  if (!party || party.phase !== 'hosting') return { ok: false, reason: '茶会还没开始呢' }
  const g = party.guests.find((x) => x.id === guestId)
  if (!g) return { ok: false, reason: '' }
  if (g.done) return { ok: false, reason: g.name + '已经心满意足啦' }
  if (!g.wish) return { ok: false, reason: g.name + '正陶醉在茶香里…' }
  if (g.wish !== kind) {
    const want = { tea: '喝茶', treat: '吃点心', chat: '聊聊天' }[g.wish]
    return { ok: false, reason: g.name + '现在更想' + want }
  }
  let fav = false
  let recipe = ''
  if (kind === 'tea') {
    recipe = party.tea
    if (FAVORITES[g.id]?.tea === party.tea && !g.favored.tea) {
      fav = true
      g.favored.tea = true
    }
  } else if (kind === 'treat') {
    if (!party.treats.includes(treatId)) return { ok: false, reason: '桌上没有这款点心' }
    recipe = treatId
    if (FAVORITES[g.id]?.treat === treatId && !g.favored.treat) {
      fav = true
      g.favored.treat = true
    }
  }
  const before = g.mood
  g.mood = Math.min(3, g.mood + 1 + (fav ? 1 : 0))
  const gain = 8 + (fav ? 4 : 0)
  party.heat += gain
  g.wish = null
  g.done = g.mood >= 3
  g.nextWishAt = now + 3400
  g.joyAt = now
  return { ok: true, gain, fav, done: g.done, mood: g.mood, before, recipe, name: g.name, kind }
}

export const TIERS = ['', '暖融融的午后', '热热闹闹的茶会', '难忘的茶话会']
export const TIER_COINS = [0, 10, 20, 35]
export function tierOf(heat) {
  return heat >= 95 ? 3 : heat >= 60 ? 2 : 1
}

export function settleParty(party) {
  const tier = tierOf(party.heat)
  return {
    tea: party.tea,
    treats: [...party.treats],
    comfort: party.comfort,
    heat: party.heat,
    tier,
    tierName: TIERS[tier],
    coins: TIER_COINS[tier],
    season: party.season,
    guests: party.guests.map((g) => ({
      id: g.id,
      name: g.name,
      kind: g.kind,
      mood: g.mood,
      done: g.done,
      favored: { tea: g.favored.tea, treat: g.favored.treat },
    })),
  }
}
