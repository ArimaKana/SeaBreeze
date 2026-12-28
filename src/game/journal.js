import { reactive } from 'vue'
import { fauna, species, fish, seaFish, isBug, isFish, handmade, facilities, animalKinds, rand, dist } from './catalog.js'
import { ground, itemAt } from './world.js'
import { beachWidth } from './town.js'
import { COMPOST, CROP_IDS, CROPS, binPrice, binQuote, wantedOn } from './farm.js'
import {
  RECIPES,
  RECIPE_IDS,
  INITIAL_LEARNED,
  LEARN_RULES,
  FAVORITES,
  TOPICS,
  anyFishCount,
  isTeaName,
  isVisitorId,
  favoriteOf,
  favoriteTopicOf,
  returnGiftOf,
  recipeName,
  ruleMet,
  dailyOrders,
  orderText,
  orderMet,
  ORDER_COINS,
} from './tea.js'
import { VISITOR_MAX_AFFINITY } from './visitors.js'
import { DISHES, comboCounts, findDish, dishPrice, cookable } from './cooking.js'

export const FRIEND = 3
export const BEST = 5
export const DAILY_SHELLS = 3
const MIN_FINDS = 2
// The species list now lives with the rest of the catalog; keep it reachable here.
export { species }
const goods = {
  木材: 8,
  石材: 8,
  铁矿石: 16,
  黏土: 8,
  松果: 12,
  苹果: 9,
  蜜桃: 12,
  柑橘: 9,
  南瓜: 39,
  胡萝卜: 29,
  小麦: 27,
  草莓: 18,
  蓝莓: 14,
  番茄: 19,
  玉米: 28,
  西瓜: 88,
  葡萄: 26,
  堆肥: 5,
  星砂: 58,
  琥珀: 84,
  珍珠: 108,
}
// Tea and treats are kept for parties; compost belongs on the field.
export const recyclable = (name) => name !== COMPOST && !isTeaName(name)
export const price = (name) =>
  fauna[name]?.price ?? goods[name] ?? (dishPrice(name) || (name.endsWith('幼苗') ? 2 : 7))
// A fresh length for a catch or a specimen. Perfect timing adds a little.
export const rollSize = (name, perfect = false) =>
  Math.round(fauna[name].size * (0.68 + Math.random() * 0.67 + (perfect ? 0.19 : 0)) * 10) / 10

export const recipes = {
  mill: { cost: { 木材: 3, 向日葵: 1 }, hint: '扇叶随风转动' },
  bubble: { cost: { 木材: 2, 黏土: 2 }, hint: '吹出一串串泡泡' },
  chime: { cost: { 木材: 2, 黏土: 1, 松果: 2 }, hint: '风吹过，叮叮当当' },
  juice: { cost: { 木材: 2, 柑橘: 3, 柚币: 35 }, hint: '喝汽水，跑得更快' },
  bait: { cost: { 木材: 2, 小麦: 2, 柚币: 30 }, hint: '撒一把饵，鱼群聚过来' },
  nectar: { cost: { 木材: 2, 郁金香: 1, 白雏菊: 1, 柚币: 30 }, hint: '花香引蝶，挥网更顺手' },
  fountain: { cost: { 石材: 4, 黏土: 2, 铁矿石: 1, 柚币: 70 }, hint: '水雾滋润附近作物' },
  tank: { cost: { 石材: 2, 铁矿石: 1, 柚币: 60 }, species: 3, hint: '观察小鱼，翻阅图鉴' },
  gacha: { cost: { 木材: 4, 铁矿石: 2, 黏土: 1, 柚币: 90 }, hint: '每天扭一次，看看运气' },
  lighthouse: { cost: { 星砂: 1, 木材: 5, 石材: 4, 柚币: 180 }, hint: '点亮海岸，快速打开地图' },
  music: { cost: { 木材: 2, 珍珠: 1, 琥珀: 1, 柚币: 150 }, species: 8, hint: '打开盒盖，听一段小曲' },
  lantern: { cost: { 木材: 2, 琥珀: 2, 铁矿石: 1, 柚币: 120 }, known: 3, hint: '天一黑就亮起暖光' },
  sandbox: { cost: { 木材: 4, 黏土: 3, 柚币: 60 }, hint: '堆起海星沙堡，吸引访客驻足玩耍' },
  springHorse: { cost: { 木材: 4, 铁矿石: 1, 柚币: 70 }, hint: '前后摇晃的弹簧小木马，可乘坐晃动' },
  seesaw: { cost: { 木材: 5, 铁矿石: 2, 柚币: 90 }, hint: '和海风一起一上一下跷动游玩' },
  swing: { cost: { 木材: 6, 铁矿石: 2, 郁金香: 2, 柚币: 110 }, hint: '迎着海风越荡越高的彩虹秋千' },
  balloonCart: { cost: { 木材: 5, 黏土: 2, 绣球花: 2, 柚币: 120 }, hint: '五彩气球升上晴空，点亮游园气氛' },
  slide: { cost: { 木材: 6, 石材: 3, 黏土: 3, 柚币: 140 }, hint: '爬上云朵小梯，顺着彩虹滑道滑下' },
  trampoline: { cost: { 木材: 6, 铁矿石: 4, 黏土: 2, 柚币: 160 }, hint: '在弹性网面上越跳越高，欢笑不停' },
  teacupRide: { cost: { 木材: 8, 黏土: 5, 铁矿石: 3, 琥珀: 1, 柚币: 240 }, known: 4, hint: '三只马卡龙咖啡杯公转自转，多人同乘' },
  carousel: { cost: { 木材: 10, 铁矿石: 4, 珍珠: 1, 星砂: 1, 柚币: 320 }, known: 5, hint: '华盖彩灯下四匹小马上下起伏旋转' },
  ferrisWheel: { cost: { 木材: 10, 石材: 6, 铁矿石: 6, 星砂: 2, 珍珠: 1, 柚币: 420 }, known: 6, hint: '八座观景座舱缓缓升空，俯瞰整座海岛' },
}
const gachaPool = ['苹果', '柑橘', '蜜桃', '松果', '小麦', '木材', '石材', '黏土']
const pick = (list, random = Math.random) => list[Math.floor(random() * list.length)]
export const housingCosts = [
  { 木材: 4, 石材: 2, 柚币: 100 },
  { 木材: 10, 石材: 6, 铁矿石: 3, 柚币: 360 },
  { 木材: 14, 石材: 8, 黏土: 5, 柚币: 650 },
  { 木材: 20, 石材: 12, 铁矿石: 6, 柚币: 980 },
  { 木材: 26, 石材: 16, 铁矿石: 8, 柚币: 1500 },
]

const dayStamp = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
const goals = [
  ['dig', '地下的星光', '用铲子挖开地图上标星的裂缝', 2, 75, 'shovel'],
  ['fish', '河畔时光', '在淡水或海边钓鱼', 2, 60, 'rod'],
  ['bug', '追着蝴蝶跑', '靠近飞舞的蝴蝶，挥网捕捉', 2, 50, 'net'],
  ['wood', '林间回响', '挥斧收集木材', 4, 36, 'axe'],
  ['ore', '岩石的秘密', '敲击岩石收集矿物', 3, 42, 'hammer'],
  ['plant', '园艺日记', '从背包选择幼苗种下', 3, 48, 'can'],
  ['pet', '小动物在哪里', '找到小动物，摸摸它或喂它吃东西', 2, 45, 'hand'],
  ['tea', '海风茶话会', '摆好茶席，邀请朋友举办一次茶话会', 1, 60, 'tea'],
  ['harvest', '菜园丰收', '收获自己种下的作物', 6, 60, 'crop'],
]
// A fixed starter goal and two rotating goals every local calendar day.
function dailyGoals(stamp) {
  const n = goals.length - 1
  const i = stamp % n
  return [goals[0], goals[1 + i], goals[1 + ((i + 2) % n)]]
}
const milestones = [
  ['fruit', '第一口果香', '空手摇一棵果树', 1, 30, 'hand'],
  ['harvest', '第一篮收成', '收获自己种下的作物', 5, 60, 'crop'],
  ['cropAll', '小岛菜园', '收获过全部 ' + CROP_IDS.length + ' 种作物', CROP_IDS.length, 260, 'crop'],
  ['recycle', '回收小帮手', '用回收箱回收物品', 30, 120, 'recycle'],
  ['species', '自然观察家', '发现不同的鱼和昆虫', 5, 100, 'journal'],
  ['craft', '岛屿工匠', '在手作页学会两份配方', 2, 130, 'build'],
  ['perfect', '眼疾手快', '在咬钩后 0.8 秒内收竿', 3, 150, 'rod'],
  ['friends', '动物朋友', '和小动物成为朋友', 3, 120, 'hand'],
  ['speciesAll', '自然收藏家', '收集全部鱼虫图鉴', species.length, 480, 'journal'],
  ['teaFirst', '茶会初主人', '第一次举办茶话会', 1, 120, 'tea'],
  ['teaFive', '小岛茶会主人', '累计举办五次茶话会', 5, 200, 'tea'],
  ['teaStar', '难忘的下午茶', '获得一次三星茶会评价', 1, 180, 'tea'],
  ['tasteAll', '口味达人', '发现全部小动物的口味', Object.keys(FAVORITES).length * 2, 300, 'journal'],
  ['bestFriends', '知己', '和三只小动物成为知己', 3, 200, 'hand'],
  ['recipeAll', '茶谱全收录', '制作过全部 ' + RECIPE_IDS.length + ' 种茶点', RECIPE_IDS.length, 360, 'journal'],
]
function clearTile(s, { x, z }) {
  const h = s.house
  return (
    !itemAt(s.island, x, z) &&
    !(Math.abs(h.x - x) <= 2 && Math.abs(h.z - z) <= 1) &&
    !(h.x === x && z === h.z + 2)
  )
}
function openSoil(s, p) {
  return !p.dug && ['grass', 'dirt', 'sand', 'soil'].includes(ground(s.island, p.x, p.z)) && clearTile(s, p)
}
function beachSand(s, p) {
  return s.island.h - 1 - p.z < beachWidth(p.x) && ground(s.island, p.x, p.z) === 'sand'
}
function scatter(s, stamp) {
  const r = rand(stamp),
    spots = []
  const prizes = ['星砂', '琥珀']
  for (const [cx, cz, range] of [
    [22, 27, 4],
    [10, 10, 9],
    [38, 11, 9],
    [11, 39, 9],
    [38, 38, 9],
  ]) {
    for (let i = 0; i < 240; i++) {
      const p = { x: Math.round(cx + (r() * 2 - 1) * range), z: Math.round(cz + (r() * 2 - 1) * range) }
      if (openSoil(s, p) && !beachSand(s, p) && spots.every((q) => dist(p, q) > 3)) {
        spots.push({ ...p, prize: prizes[spots.length % prizes.length] })
        break
      }
    }
  }
  return spots
}

function openShell(s, p) {
  return !p.picked && beachSand(s, p) && clearTile(s, p)
}

function findTile(s, shell, occupied, random) {
  const { w, h } = s.island
  const tiles = []
  for (let x = 0; x < w; x++) {
    // Only the southern bay is a beach. Painting sand inland doesn't create shells.
    const depth = shell ? beachWidth(x) : h
    for (let i = 0; i < depth; i++) tiles.push({ x, z: h - 1 - i })
  }
  // Sample without replacement. On crowded islands allow closer, distinct tiles.
  let nearby
  while (tiles.length) {
    const i = Math.floor(random() * tiles.length)
    const p = tiles[i]
    tiles[i] = tiles[tiles.length - 1]
    tiles.pop()
    if (!(shell ? openShell(s, p) : openSoil(s, p))) continue
    if (occupied.every((q) => dist(p, q) > (shell && !q.prize ? 5 : 3))) return p
    if (!nearby && occupied.every((q) => p.x !== q.x || p.z !== q.z)) nearby = p
  }
  return nearby
}

// Called after the bite. Quicker responses reveal larger and rarer catches.
export function catchFish(sea, delay, random = Math.random, lure = false) {
  const pool = (sea ? seaFish : fish).map((name) => fauna[name])
  const perfect = delay >= 0 && delay <= (lure ? 1200 : 800)
  const rare = random() < (perfect ? (lure ? 0.65 : 0.45) : lure ? 0.3 : 0.12)
  const list = pool.filter((f) => f.rare === rare)
  return { name: list[Math.floor(random() * list.length)].name, perfect }
}

export function createJournal(s, commit) {
  s.bag = reactive(s.bag)
  if (!s.journal) {
    // Original saves can already contain catches. Keep these discoveries even after sale.
    const book = {}
    for (const name of species) if (s.bag[name]) book[name] = { count: s.bag[name], best: 0 }
    s.journal = { coins: 0, book, known: [], total: {}, claimed: [], free: false, friends: {} }
  }
  const j = (s.journal = reactive(s.journal))
  j.friends ||= {}
  if (!j.farm || typeof j.farm !== 'object') j.farm = {}
  if (!j.visitors || typeof j.visitors !== 'object')
    j.visitors = { met: [], greetedDay: '', greetedToday: [], total: 0, peak: 0 }
  if (!Array.isArray(j.visitors.met)) j.visitors.met = []
  if (!Array.isArray(j.visitors.greetedToday)) j.visitors.greetedToday = []
  if (!Number.isFinite(j.visitors.total)) j.visitors.total = 0
  if (!Number.isFinite(j.visitors.peak)) j.visitors.peak = 0
  if (typeof j.visitors.giftedDay !== 'string') j.visitors.giftedDay = ''
  if (!Array.isArray(j.visitors.giftedToday)) j.visitors.giftedToday = []
  if (typeof j.visitors.givenDay !== 'string') j.visitors.givenDay = ''
  if (!j.visitors.givenToday || typeof j.visitors.givenToday !== 'object') j.visitors.givenToday = {}
  if (!j.visitors.affinity || typeof j.visitors.affinity !== 'object') j.visitors.affinity = {}
  if (!Number.isFinite(j.visitors.giftsReceived)) j.visitors.giftsReceived = 0
  if (!Number.isFinite(j.visitors.giftsGiven)) j.visitors.giftsGiven = 0
  j.tea ||= {}
  const t = j.tea
  if (!Number.isFinite(t.parties)) t.parties = 0
  if (!Array.isArray(t.learned)) t.learned = [...INITIAL_LEARNED]
  for (const id of INITIAL_LEARNED) if (!t.learned.includes(id)) t.learned.push(id)
  if (!Array.isArray(t.made)) t.made = []
  if (!t.tastes || typeof t.tastes !== 'object') t.tastes = {}
  if (!Array.isArray(t.memories)) t.memories = []
  if (!t.heartDay || typeof t.heartDay !== 'object') t.heartDay = {}
  j.cooking ||= {}
  if (!Array.isArray(j.cooking.made)) j.cooking.made = []
  function replenish(taken, newBeach = false) {
    const random = taken ? Math.random : rand(Math.imul(j.day, 2654435761))
    // Old, depleted saves can reuse their empty tiles. Reserve the current pickup for this pass only.
    const occupied = [...j.shells, ...j.spots].filter((p) => p === taken || (!p.picked && !p.dug))
    function fill(prize, minimum = MIN_FINDS) {
      const shell = prize === '珍珠'
      const list = shell ? j.shells : j.spots
      const same = shell ? list : list.filter((p) => p.prize === prize)
      const unavailable = same.filter((p) => !(shell ? openShell(s, p) : openSoil(s, p)))
      const count = same.length - unavailable.length
      // Replace every pickup, even when the day's initial scatter exceeded the minimum.
      const need = Math.max(minimum - count, same.includes(taken) ? 1 : 0)
      for (let i = 0; i < need; i++) {
        const tile = findTile(s, shell, occupied, random)
        if (!tile) break
        if (!shell) tile.prize = prize
        const slot = list.indexOf(unavailable.pop())
        if (slot < 0) list.push(tile)
        else list[slot] = tile
        occupied.push(tile)
      }
    }
    fill('珍珠')
    fill('星砂')
    fill('琥珀')
    if (newBeach) fill('珍珠', DAILY_SHELLS)
  }
  function renew(date = new Date()) {
    const day = dayStamp(date)
    if (j.day === day) return false
    j.day = day
    j.today = {}
    j.paid = []
    j.spots = scatter(s, day)
    j.shells = []
    replenish(null, true)
    return true
  }
  if (!renew()) {
    // Upgrade today's finds in place without resetting claimed tasks or dug spots.
    if (!Array.isArray(j.spots)) j.spots = []
    for (const p of j.spots) if (!p.dug && p.prize === '珍珠') p.prize = '琥珀'
    const newBeach = !Array.isArray(j.shells)
    if (newBeach) j.shells = []
    replenish(null, newBeach)
  }
  function record(id, n = 1) {
    j.today[id] = (j.today[id] || 0) + n
    j.total[id] = (j.total[id] || 0) + n
  }
  function discover(name, perfect = false) {
    if (!fauna[name]) return ''
    const first = !j.book[name]
    const entry = (j.book[name] ||= { count: 0, best: 0 })
    const length = rollSize(name, perfect)
    const best = length > entry.best
    entry.count++
    entry.best = Math.max(length, entry.best)
    record(isBug(name) ? 'bug' : 'fish')
    if (perfect) record('perfect')
    return [perfect ? '完美收竿' : '', first ? '图鉴新增' : best ? '新纪录' : '', name + ' ' + length + ' cm']
      .filter(Boolean)
      .join(' · ')
  }
  // Hearts from petting and feeding stop at friendship; tea parties alone can
  // carry a friendship on to BEST. `became` marks the moment a friend is made.
  function befriend(id, n = 1, cap = FRIEND) {
    const before = j.friends[id] || 0
    const after = before >= cap ? before : Math.min(cap, before + n)
    j.friends[id] = after
    return { hearts: after, became: before < FRIEND && after >= FRIEND }
  }
  // Picking a crop counts towards the farm goals once per plant, however many
  // pieces it gave.
  function harvested(id) {
    if (!CROPS[id]) return []
    j.farm[id] = (j.farm[id] || 0) + 1
    record('harvest')
    return learn()
  }
  // Teach every recipe whose condition now holds; returns the new ones.
  function learn() {
    const fresh = []
    const state = { parties: t.parties, tastes: tastesFound(), farm: j.farm }
    for (const rule of LEARN_RULES) {
      if (!ruleMet(rule, state)) continue
      for (const id of rule.ids)
        if (!t.learned.includes(id)) {
          t.learned.push(id)
          fresh.push(id)
        }
    }
    return fresh
  }
  // Today's two requests, fixed for the day once they have been looked at.
  function orders() {
    if (t.orders?.day !== j.day) t.orders = { day: j.day, list: dailyOrders(j.day, t.learned), done: [] }
    return t.orders.list.map((id) => ({ id, text: orderText(id), coins: ORDER_COINS, done: t.orders.done.includes(id) }))
  }
  const wanted = () => wantedOn(j.day)
  const binValue = (name) => binPrice(name, price, wanted())
  const quote = (bin) => binQuote(bin, price, wanted())
  function recycle(bin) {
    const deal = quote(bin)
    if (!deal.count) return null
    j.coins += deal.coins
    if (deal.compost) s.bag[COMPOST] = (s.bag[COMPOST] || 0) + deal.compost
    record('recycle', deal.count)
    commit()
    return deal
  }
  const tastesFound = () =>
    Object.values(t.tastes).reduce((n, entry) => n + (entry?.tea ? 1 : 0) + (entry?.treat ? 1 : 0), 0)
  function tasks() {
    const special = {
      species: Object.keys(j.book).length,
      speciesAll: Object.keys(j.book).length,
      craft: j.known.length,
      cropAll: CROP_IDS.filter((id) => j.farm[id]).length,
      friends: Object.values(j.friends).filter((hearts) => hearts >= FRIEND).length,
      teaFirst: t.parties,
      teaFive: t.parties,
      teaStar: t.memories.some((m) => m.tier === 3) ? 1 : 0,
      tasteAll: tastesFound(),
      bestFriends: Object.values(j.friends).filter((hearts) => hearts >= BEST).length,
      recipeAll: t.made.length,
    }
    const make =
      (daily) =>
      ([id, title, hint, goal, pay, icon]) => {
        const n = Object.hasOwn(special, id) ? special[id] : (daily ? j.today : j.total)[id] || 0
        return {
          id,
          title,
          hint,
          goal,
          pay,
          icon,
          daily,
          n: Math.min(n, goal),
          done: (daily ? j.paid : j.claimed).includes(id),
        }
      }
    return [...dailyGoals(j.day).map(make(true)), ...milestones.map(make(false))]
  }
  function claim(id) {
    const task = tasks().find((t) => t.id === id)
    if (!task || task.done || task.n < task.goal) return false
    ;(task.daily ? j.paid : j.claimed).push(id)
    j.coins += task.pay
    commit()
    return true
  }
  function sell(name, quantity = 1) {
    if (isTeaName(name)) return false
    if (!Number.isInteger(quantity) || quantity < 1 || !(s.bag[name] >= quantity)) return false
    remove(name, quantity)
    j.coins += quantity * price(name)
    commit()
    return true
  }
  function remove(name, n) {
    if (name === '柚币') j.coins -= n
    else if ((s.bag[name] -= n) === 0) delete s.bag[name]
  }
  const count = (name) => (name === '柚币' ? j.coins : s.bag[name] || 0)
  const affordable = (cost) => !!cost && Object.entries(cost).every(([name, n]) => count(name) >= n)
  function spend(cost) {
    if (!affordable(cost)) return false
    for (const [name, n] of Object.entries(cost)) remove(name, n)
    return true
  }
  function craft(id) {
    const recipe = recipes[id]
    if (
      !recipe ||
      j.known.includes(id) ||
      (recipe.species || 0) > Object.keys(j.book).length ||
      (recipe.known || 0) > j.known.length ||
      !spend(recipe.cost)
    )
      return false
    j.known.push(id)
    commit()
    return true
  }
  const availableTea = (id, season = '春') => {
    const recipe = RECIPES[id]
    if (!recipe) return false
    if (recipe.season) return recipe.season === season || t.learned.includes(id)
    return t.learned.includes(id)
  }
  const affordableTea = (id) => {
    const recipe = RECIPES[id]
    if (!recipe) return false
    for (const [name, n] of Object.entries(recipe.cost || {})) if (count(name) < n) return false
    if (recipe.anyFish && anyFishCount(s.bag) < recipe.anyFish) return false
    return true
  }
  function fishStock() {
    return Object.entries(s.bag)
      .filter(([name, n]) => n > 0 && isFish(name))
      .sort((a, b) => price(a[0]) - price(b[0]))
  }
  function spendFish(count) {
    let left = count
    for (const [name] of fishStock()) {
      const take = Math.min(left, s.bag[name])
      if (take > 0) remove(name, take)
      left -= take
      if (!left) break
    }
    return left === 0
  }
  function spendTea(id) {
    if (!affordableTea(id)) return false
    const recipe = RECIPES[id]
    for (const [name, n] of Object.entries(recipe.cost || {})) remove(name, n)
    if (recipe.anyFish) spendFish(recipe.anyFish)
    return true
  }
  // Combine bag ingredients into a finished dish. Failed attempts keep every
  // ingredient untouched so the pot can be adjusted and tried again.
  function cook(combo) {
    const counts = comboCounts(combo)
    if (!Object.keys(counts).length) return { ok: false, reason: 'empty' }
    const id = findDish(counts)
    if (!id) return { ok: false, reason: 'recipe' }
    const dish = DISHES[id]
    if (!cookable(s.bag, id)) return { ok: false, reason: 'missing' }
    for (const [name, n] of Object.entries(dish.cost || {})) remove(name, n)
    if (dish.anyFish) spendFish(dish.anyFish)
    s.bag[dish.name] = (s.bag[dish.name] || 0) + 1
    if (!j.cooking.made.includes(id)) j.cooking.made.push(id)
    commit()
    return { ok: true, id, name: dish.name }
  }
  // Brew one tea or bake one treat into the bag. Seasonal recipes are only
  // available in their own season and never enter `learned`.
  function brew(id, season = '春') {
    if (!availableTea(id, season) || !spendTea(id)) return false
    const recipe = RECIPES[id]
    s.bag[recipe.name] = (s.bag[recipe.name] || 0) + 1
    if (!t.made.includes(id)) t.made.push(id)
    commit()
    return true
  }
  // Apply a finished party atomically: hearts, tastes, return gifts, coins,
  // the memory card, recipe unlocks and the daily goal counter.
  function finishTea(summary) {
    const stamp = j.day || dayStamp(new Date())
    const discovered = []
    const hearts = []
    for (const g of summary.guests) {
      const isVisitor = g.type === 'visitor' || isVisitorId(g.id)
      const fav = favoriteOf(g.id)
      const topic = favoriteTopicOf(g)
      t.tastes[g.id] ||= {}
      for (const kind of ['tea', 'treat']) {
        if (!g.favored?.[kind] || t.tastes[g.id][kind]) continue
        const rid = fav?.[kind]
        if (!rid) continue
        t.tastes[g.id][kind] = true
        discovered.push({ animal: g.id, name: g.name, kind, recipe: rid, recipeName: recipeName(rid) })
      }
      if (g.favored?.topic && !t.tastes[g.id].topic && topic) {
        t.tastes[g.id].topic = true
        discovered.push({ animal: g.id, name: g.name, kind: 'topic', recipe: topic, recipeName: TOPICS[topic] })
      }
      if (isVisitor) {
        if (!j.visitors.met.includes(g.id)) j.visitors.met.push(g.id)
        if (g.mood >= 2) {
          const beforePts = j.visitors.affinity[g.id] || 0
          const beforeHearts = Math.floor(beforePts / 2)
          if (beforePts < VISITOR_MAX_AFFINITY && t.heartDay[g.id] !== stamp) {
            const afterPts = Math.min(VISITOR_MAX_AFFINITY, beforePts + 2)
            j.visitors.affinity[g.id] = afterPts
            const afterHearts = Math.floor(afterPts / 2)
            t.heartDay[g.id] = stamp
            const became = beforeHearts < FRIEND && afterHearts >= FRIEND
            const gift = became ? returnGiftOf(g) : ''
            if (gift) s.bag[gift] = (s.bag[gift] || 0) + 1
            hearts.push({
              id: g.id,
              type: 'visitor',
              name: g.name,
              hearts: afterHearts,
              gain: afterHearts - beforeHearts,
              became,
              gift,
            })
          }
        }
      } else if (g.mood >= 2) {
        const before = j.friends[g.id] || 0
        if (before < BEST && t.heartDay[g.id] !== stamp) {
          const res = befriend(g.id, 1, BEST)
          t.heartDay[g.id] = stamp
          const gift = res.became ? animalKinds[g.kind]?.gift : ''
          if (gift) s.bag[gift] = (s.bag[gift] || 0) + 1
          hearts.push({ id: g.id, type: 'animal', name: g.name, hearts: res.hearts, gain: res.hearts - before, became: res.became, gift })
        }
      }
    }
    const gifts = []
    for (const g of summary.guests) {
      if (g.mood < 3) continue
      const name = returnGiftOf(g)
      if (!name) continue
      s.bag[name] = (s.bag[name] || 0) + 1
      const found = gifts.find((x) => x.name === name)
      if (found) found.n++
      else gifts.push({ name, n: 1 })
    }
    j.coins += summary.coins || 0
    const filled = orders().filter((o) => !o.done && orderMet(o.id, summary))
    for (const o of filled) {
      t.orders.done.push(o.id)
      j.coins += o.coins
    }
    t.parties++
    record('tea')
    const memory = {
      season: summary.season,
      day: summary.day,
      tea: summary.tea,
      treats: [...summary.treats],
      guests: summary.guests.map((g) => g.id),
      tier: summary.tier,
      comfort: summary.comfort,
      heat: summary.heat,
    }
    t.memories.push(memory)
    if (t.memories.length > 30) t.memories.splice(0, t.memories.length - 30)
    const newLearned = learn()
    const result = {
      memory,
      hearts,
      gifts,
      newLearned,
      newTastes: discovered,
      orders: filled,
      coins: summary.coins || 0,
    }
    commit()
    return result
  }
  // One capsule per local calendar day. `gift` is what came out.
  function gacha(date = new Date(), random = Math.random) {
    const day = dayStamp(date)
    if (j.gachaDay === day) return null
    j.gachaDay = day
    const roll = random()
    let gift
    if (roll < 0.1) gift = { name: pick(['星砂', '琥珀'], random), n: 1 }
    else if (roll < 0.55) gift = { name: '柚币', n: 15 + Math.floor(random() * 31) }
    else gift = { name: pick(gachaPool, random), n: 2 + Math.floor(random() * 2) }
    if (gift.name === '柚币') j.coins += gift.n
    else s.bag[gift.name] = (s.bag[gift.name] || 0) + gift.n
    commit()
    return gift
  }
  function greetVisitor(id, dayKey, tip = 15) {
    const v = j.visitors
    if (v.greetedDay !== dayKey) {
      v.greetedDay = dayKey
      v.greetedToday = []
    }
    if (!v.met.includes(id)) v.met.push(id)
    const firstToday = !v.greetedToday.includes(id)
    if (firstToday) {
      v.greetedToday.push(id)
      v.total++
      j.coins += tip
      commit()
    }
    return { firstToday, greetedToday: v.greetedToday.length, totalMet: v.met.length }
  }
  function noteVisitorPeak(count) {
    if (count > (j.visitors.peak || 0)) j.visitors.peak = count
  }
  function visitorGreetedToday(id, dayKey) {
    return j.visitors.greetedDay === dayKey && j.visitors.greetedToday.includes(id)
  }
  function visitorGiftedToday(id, dayKey) {
    return j.visitors.giftedDay === dayKey && j.visitors.giftedToday.includes(id)
  }
  function receiveVisitorGift(id, dayKey, gift) {
    if (!gift?.name) return { ok: false }
    const v = j.visitors
    if (v.giftedDay !== dayKey) {
      v.giftedDay = dayKey
      v.giftedToday = []
    }
    if (v.giftedToday.includes(id)) return { ok: false }
    v.giftedToday.push(id)
    v.giftsReceived++
    const qty = Math.max(1, Math.floor(gift.n || 1))
    if (gift.name === '柚币') j.coins += qty
    else s.bag[gift.name] = (s.bag[gift.name] || 0) + qty
    commit()
    return { ok: true, gift: { name: gift.name, n: qty } }
  }
  function giveVisitorGift(id, dayKey, itemName, liked = false) {
    if (!itemName || !(s.bag[itemName] > 0)) return { ok: false }
    const v = j.visitors
    if (!v.met.includes(id)) v.met.push(id)
    if (v.givenDay !== dayKey) {
      v.givenDay = dayKey
      v.givenToday = {}
    }
    remove(itemName, 1)
    v.givenToday[id] = (v.givenToday[id] || 0) + 1
    v.giftsGiven++
    const before = v.affinity[id] || 0
    const after = Math.min(10, before + (liked ? 2 : 1))
    v.affinity[id] = after
    commit()
    return {
      ok: true,
      affinity: after,
      hearts: Math.floor(after / 2),
      givenToday: v.givenToday[id],
    }
  }
  function visitorAffinity(id) {
    const points = j.visitors.affinity?.[id] || 0
    return { points, hearts: Math.floor(points / 2) }
  }
  function visitorGivenToday(id, dayKey) {
    return j.visitors.givenDay === dayKey ? j.visitors.givenToday?.[id] || 0 : 0
  }
  const unlocked = () =>
    Object.fromEntries(j.known.filter((id) => Object.hasOwn(handmade, id)).map((id) => [id, handmade[id]]))
  const unlockedFacilities = () =>
    Object.fromEntries(Object.keys(facilities).filter((id) => j.known.includes(id)).map((id) => [id, facilities[id]]))
  const spots = () => j.spots.filter((p) => openSoil(s, p))
  const spotAt = (x, z) => j.spots.find((p) => p.x === x && p.z === z && openSoil(s, p))
  const shells = () => j.shells.filter((p) => openShell(s, p))
  const shellAt = (x, z) => j.shells.find((p) => p.x === x && p.z === z && openShell(s, p))
  return {
    renew,
    replenish,
    record,
    discover,
    befriend,
    harvested,
    orders,
    wanted,
    binValue,
    quote,
    recycle,
    tasks,
    claim,
    sell,
    remove,
    count,
    affordable,
    spend,
    craft,
    brew,
    cook,
    availableTea,
    affordableTea,
    tastesFound,
    finishTea,
    gacha,
    greetVisitor,
    noteVisitorPeak,
    visitorGreetedToday,
    visitorGiftedToday,
    receiveVisitorGift,
    giveVisitorGift,
    visitorAffinity,
    visitorGivenToday,
    unlocked,
    unlockedFacilities,
    spots,
    spotAt,
    shells,
    shellAt,
  }
}
