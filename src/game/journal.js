import { reactive } from 'vue'
import { fish, seaFish, bugs, handmade, rand, dist } from './catalog.js'
import { ground, itemAt } from './world.js'

export const species = [...fish, ...seaFish, ...bugs]
const baseLengths = [20, 42, 11, 46, 54, 72, 61, 10, 49, 25, 60, 5, 12, 7]
const values = [28, 35, 60, 42, 66, 115, 34, 53, 45, 37, 89, 22, 35, 30]
export const price = (name) => {
  const i = species.indexOf(name)
  return i >= 0
    ? values[i]
    : {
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
      }[name] || (name.endsWith('幼苗') ? 2 : 7)
}

export const recipes = {
  mill: { cost: { 木材: 3, 向日葵: 1 }, hint: '扇叶随风转动' },
  juice: { cost: { 木材: 2, 柑橘: 3, 柚币: 35 }, hint: '喝汽水，跑得更快' },
  tank: { cost: { 石材: 2, 铁矿石: 1, 柚币: 60 }, species: 3, hint: '观察小鱼，翻阅图鉴' },
  lighthouse: { cost: { 星砂: 1, 木材: 5, 石材: 4, 柚币: 180 }, hint: '点亮海岸，快速打开地图' },
}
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
]
// A fixed starter goal and two rotating goals every local calendar day.
function dailyGoals(stamp) {
  const i = stamp % 5
  return [goals[0], goals[1 + i], goals[1 + ((i + 2) % 5)]]
}
const milestones = [
  ['fruit', '第一口果香', '空手摇一棵果树', 1, 30, 'hand'],
  ['species', '自然观察家', '发现不同的鱼和蝴蝶', 5, 100, 'journal'],
  ['craft', '岛屿工匠', '在手作页学会两份配方', 2, 130, 'build'],
  ['perfect', '眼疾手快', '在咬钩后 0.8 秒内收竿', 3, 150, 'rod'],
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
export function catchFish(sea, delay, random = Math.random) {
  const pool = sea ? seaFish : fish
  const perfect = delay >= 0 && delay <= 800
  const rare = random() < (perfect ? 0.45 : 0.12)
  const name = rare ? pool.at(-1) : pool[Math.floor(random() * (pool.length - 1))]
  return { name, perfect }
}

export function createJournal(s, commit) {
  s.bag = reactive(s.bag)
  if (!s.journal) {
    // Original saves can already contain catches. Keep these discoveries even after sale.
    const book = {}
    for (const name of species) if (s.bag[name]) book[name] = { count: s.bag[name], best: 0 }
    s.journal = { coins: 0, book, known: [], total: {}, claimed: [], free: false }
  }
  const j = (s.journal = reactive(s.journal))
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
    const i = species.indexOf(name)
    if (i < 0) return ''
    const first = !j.book[name]
    const entry = (j.book[name] ||= { count: 0, best: 0 })
    const length = Math.round(baseLengths[i] * (0.68 + Math.random() * 0.67 + (perfect ? 0.19 : 0)) * 10) / 10
    const best = length > entry.best
    entry.count++
    entry.best = Math.max(length, entry.best)
    record(bugs.includes(name) ? 'bug' : 'fish')
    if (perfect) record('perfect')
    return [perfect ? '完美收竿' : '', first ? '图鉴新增' : best ? '新纪录' : '', name + ' ' + length + ' cm']
      .filter(Boolean)
      .join(' · ')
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
    if (!recipe || j.known.includes(id) || recipe.species > Object.keys(j.book).length || !spend(recipe.cost))
      return false
    j.known.push(id)
    commit()
    return true
  }
  const unlocked = () => Object.fromEntries(j.known.map((id) => [id, handmade[id]]))
  const spots = () => j.spots.filter((p) => !p.dug && openSoil(s, p))
  const spotAt = (x, z) => j.spots.find((p) => p.x === x && p.z === z && !p.dug && openSoil(s, p))
  return { renew, record, discover, tasks, claim, sell, count, affordable, spend, craft, unlocked, spots, spotAt }
}
