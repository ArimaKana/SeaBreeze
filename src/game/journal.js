import { reactive } from 'vue'
import { fauna, species, fish, seaFish, isBug, handmade, rand, dist } from './catalog.js'
import { ground, itemAt } from './world.js'

export const FRIEND = 3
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
  星砂: 58,
  琥珀: 84,
  珍珠: 108,
}
export const price = (name) => fauna[name]?.price ?? goods[name] ?? (name.endsWith('幼苗') ? 2 : 7)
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
]
// A fixed starter goal and two rotating goals every local calendar day.
function dailyGoals(stamp) {
  const n = goals.length - 1
  const i = stamp % n
  return [goals[0], goals[1 + i], goals[1 + ((i + 2) % n)]]
}
const milestones = [
  ['fruit', '第一口果香', '空手摇一棵果树', 1, 30, 'hand'],
  ['species', '自然观察家', '发现不同的鱼和昆虫', 5, 100, 'journal'],
  ['craft', '岛屿工匠', '在手作页学会两份配方', 2, 130, 'build'],
  ['perfect', '眼疾手快', '在咬钩后 0.8 秒内收竿', 3, 150, 'rod'],
  ['friends', '动物朋友', '和小动物成为朋友', 3, 120, 'hand'],
  ['speciesAll', '自然收藏家', '收集全部鱼虫图鉴', species.length, 480, 'journal'],
]
function openSoil(s, { x, z }) {
  const h = s.house
  return (
    ['grass', 'dirt', 'sand', 'soil'].includes(ground(s.island, x, z)) &&
    !itemAt(s.island, x, z) &&
    !(Math.abs(h.x - x) <= 2 && Math.abs(h.z - z) <= 1) &&
    !(h.x === x && z === h.z + 2)
  )
}
function scatter(s, stamp) {
  const r = rand(stamp),
    spots = []
  const prizes = ['星砂', '珍珠', '琥珀', '星砂', '琥珀']
  for (const [cx, cz, range] of [
    [22, 27, 4],
    [10, 10, 9],
    [38, 11, 9],
    [11, 39, 9],
    [38, 38, 9],
  ]) {
    for (let i = 0; i < 240; i++) {
      const p = { x: Math.round(cx + (r() * 2 - 1) * range), z: Math.round(cz + (r() * 2 - 1) * range) }
      if (openSoil(s, p) && spots.every((q) => dist(p, q) > 3)) {
        spots.push({ ...p, prize: prizes[spots.length] })
        break
      }
    }
  }
  return spots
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
  function renew(date = new Date()) {
    const day = dayStamp(date)
    if (j.day === day) return false
    j.day = day
    j.today = {}
    j.paid = []
    j.spots = scatter(s, day)
    return true
  }
  renew()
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
  // Hearts from petting and feeding. `became` marks the moment a friend is made.
  function befriend(id, n = 1) {
    const before = j.friends[id] || 0
    j.friends[id] = before + n
    return { hearts: j.friends[id], became: before < FRIEND && j.friends[id] >= FRIEND }
  }
  function tasks() {
    const make =
      (daily) =>
      ([id, title, hint, goal, pay, icon]) => {
        const n =
          id === 'species' || id === 'speciesAll'
            ? Object.keys(j.book).length
            : id === 'craft'
              ? j.known.length
              : id === 'friends'
                ? Object.values(j.friends).filter((hearts) => hearts >= FRIEND).length
                : (daily ? j.today : j.total)[id] || 0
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
  // One capsule per local calendar day. `gift` is what came out.
  function gacha(date = new Date(), random = Math.random) {
    const day = dayStamp(date)
    if (j.gachaDay === day) return null
    j.gachaDay = day
    const roll = random()
    let gift
    if (roll < 0.1) gift = { name: pick(['珍珠', '琥珀', '星砂'], random), n: 1 }
    else if (roll < 0.55) gift = { name: '柚币', n: 15 + Math.floor(random() * 31) }
    else gift = { name: pick(gachaPool, random), n: 2 + Math.floor(random() * 2) }
    if (gift.name === '柚币') j.coins += gift.n
    else s.bag[gift.name] = (s.bag[gift.name] || 0) + gift.n
    commit()
    return gift
  }
  const unlocked = () => Object.fromEntries(j.known.map((id) => [id, handmade[id]]))
  const spots = () => j.spots.filter((p) => !p.dug && openSoil(s, p))
  const spotAt = (x, z) => j.spots.find((p) => p.x === x && p.z === z && !p.dug && openSoil(s, p))
  return {
    renew,
    record,
    discover,
    befriend,
    tasks,
    claim,
    sell,
    remove,
    count,
    affordable,
    spend,
    craft,
    gacha,
    unlocked,
    spots,
    spotAt,
  }
}
