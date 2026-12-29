// Home cooking: ingredient combinations, finished dishes and the table/shelf
// slots where dishes can be set out as decoration. Pure data and matching so
// play.js, journal.js, the UI and the 3D scene share exactly the same rules.
import { isFish } from './catalog.js'

export const DISHES = {
  strawberryJam: {
    name: '草莓果酱',
    cost: { 草莓: 3, 柑橘: 1 },
    price: 96,
    note: '酸甜莓果香',
    look: { kind: 'jam', color: '#e85a6a', accent: '#ffd9dc' },
  },
  blueberryJam: {
    name: '蓝莓果酱',
    cost: { 蓝莓: 3, 苹果: 1 },
    price: 84,
    note: '莓紫微酸',
    look: { kind: 'jam', color: '#6a63c9', accent: '#dcd8ff' },
  },
  peachJam: {
    name: '蜜桃果酱',
    cost: { 蜜桃: 2, 柑橘: 1 },
    price: 66,
    note: '蜜桃甜香',
    look: { kind: 'jam', color: '#f3927a', accent: '#ffe0d2' },
  },
  appleJam: {
    name: '苹果果酱',
    cost: { 苹果: 3, 柑橘: 1 },
    price: 68,
    note: '苹果暖香',
    look: { kind: 'jam', color: '#e6a23c', accent: '#ffeab8' },
  },
  citrusJam: {
    name: '柑橘果酱',
    cost: { 柑橘: 4 },
    price: 68,
    note: '柑橘清甜',
    look: { kind: 'jam', color: '#f6b33d', accent: '#ffefba' },
  },
  grapeJam: {
    name: '葡萄果酱',
    cost: { 葡萄: 3, 蓝莓: 1 },
    price: 126,
    note: '葡萄果香',
    look: { kind: 'jam', color: '#7d4a9f', accent: '#e5d0f0' },
  },
  watermelonJam: {
    name: '西瓜果酱',
    cost: { 西瓜: 1, 柑橘: 1 },
    price: 130,
    note: '西瓜清甜',
    look: { kind: 'jam', color: '#f06a72', accent: '#ffd6d8' },
  },
  tomatoFishSoup: {
    name: '番茄鱼汤',
    cost: { 番茄: 2 },
    anyFish: 1,
    price: 98,
    note: '酸甜鱼鲜',
    look: { kind: 'soup', color: '#e8693d', accent: '#ffd9a8' },
  },
  panFriedFish: {
    name: '香煎鱼排',
    cost: { 小麦: 1, 柑橘: 1 },
    anyFish: 1,
    price: 100,
    note: '外酥里嫩',
    look: { kind: 'plate', color: '#e7b566', accent: '#f7d36b' },
  },
  vegSoup: {
    name: '田园蔬菜汤',
    cost: { 胡萝卜: 1, 番茄: 1, 玉米: 1 },
    price: 112,
    note: '清甜蔬菜',
    look: { kind: 'soup', color: '#e9b04a', accent: '#7fbf58' },
  },
  pumpkinSoup: {
    name: '南瓜浓汤',
    cost: { 南瓜: 1, 小麦: 1, 胡萝卜: 1 },
    price: 132,
    note: '绵密南瓜',
    look: { kind: 'soup', color: '#e79a32', accent: '#ffe2a0' },
  },
  fruitSalad: {
    name: '缤纷水果沙拉',
    cost: { 苹果: 1, 蜜桃: 1, 草莓: 1, 蓝莓: 1 },
    price: 88,
    note: '清爽果香',
    look: { kind: 'salad', color: '#f7f1dc', accent: '#ef7d62' },
  },
  cornSoup: {
    name: '玉米浓汤',
    cost: { 玉米: 2, 小麦: 1 },
    price: 118,
    note: '奶香玉米',
    look: { kind: 'soup', color: '#f3cc57', accent: '#fff0a8' },
  },
}
export const DISH_IDS = Object.keys(DISHES)
export const DISH_LIST = DISH_IDS.map((id) => ({ id, ...DISHES[id] }))
const NAME_TO_ID = Object.fromEntries(DISH_IDS.map((id) => [DISHES[id].name, id]))
export const dishIdByName = (name) => NAME_TO_ID[name] || ''
export const dishByName = (name) => DISHES[NAME_TO_ID[name]] || null
export const isDishName = (name) => Object.hasOwn(NAME_TO_ID, name)
export const dishPrice = (name) => dishByName(name)?.price || 0

// Ingredients that can go in the pot: every crop used by a recipe plus any fish.
const BASE_INGREDIENTS = new Set(Object.values(DISHES).flatMap((dish) => Object.keys(dish.cost)))
export const isCookIngredient = (name) => BASE_INGREDIENTS.has(name) || isFish(name)

// Accept either a list of chosen ingredients (with repeats) or a { name: count } map.
export function comboCounts(combo) {
  const counts = {}
  if (Array.isArray(combo)) {
    for (const name of combo)
      if (typeof name === 'string' && name) counts[name] = (counts[name] || 0) + 1
  } else if (combo && typeof combo === 'object') {
    for (const [name, n] of Object.entries(combo)) {
      const count = Math.floor(Number(n) || 0)
      if (name && count > 0) counts[name] = count
    }
  }
  return counts
}

// Exact unordered match: the selected ingredients must be a recipe's listed
// ingredients plus the right number of fish for recipes with `anyFish`.
export function findDish(combo) {
  const counts = comboCounts(combo)
  const names = Object.keys(counts)
  if (!names.length) return ''
  const total = names.reduce((n, name) => n + counts[name], 0)
  for (const id of DISH_IDS) {
    const dish = DISHES[id]
    const base = dish.cost || {}
    const fishNeed = dish.anyFish || 0
    const needTotal = Object.values(base).reduce((n, count) => n + count, 0) + fishNeed
    if (total !== needTotal) continue
    let ok = true
    for (const [name, need] of Object.entries(base))
      if ((counts[name] || 0) < need) {
        ok = false
        break
      }
    if (!ok) continue
    let fishCount = 0
    for (const name of names) {
      const extra = counts[name] - (base[name] || 0)
      if (extra < 0) {
        ok = false
        break
      }
      if (!extra) continue
      if (isFish(name)) fishCount += extra
      else {
        ok = false
        break
      }
    }
    if (ok && fishCount === fishNeed) return id
  }
  return ''
}

// Local [x, z] slots, including the height of any runner or doily. Scale down
// only where the furniture's own books, cups, flowers etc. limit the space.
export const DISH_SURFACES = {
  table: {
    y: 0.786,
    slots: [[-0.71, -0.13], [0.71, -0.13], [-0.32, 0.13], [0.32, 0.13]],
    // Centre each place beside the vase until it has to share with a second dish.
    single: [[-0.5, 0.04], [0.5, 0.04]],
  },
  lowtable: { y: 0.468, scale: 0.62, slots: [[0.205, -0.2], [-0.267, -0.14]] },
  shelf: { y: 1.972, slots: [[-0.55, 0], [0, 0], [0.55, 0]] },
  bar: { y: 1.014, scale: 0.8, slots: [[-0.23, 0.17], [0.36, 0.21]] },
  desk: { y: 0.759, scale: 0.75, slots: [[0.205, 0.19]] },
  curioShelf: { y: 1.802, scale: 0.94, slots: [[-0.55, 0], [0, 0], [0.55, 0]] },
  shellShelf: { y: 1.552, slots: [[-0.55, 0], [0, 0], [0.55, 0]] },
  honeyShelf: { y: 1.502, scale: 0.83, slots: [[-0.1, 0.02], [0.68, 0.02]] },
  pineShelf: { y: 1.502, scale: 0.73, slots: [[-0.183, 0.055]] },
  roseTable: { y: 0.515, scale: 0.69, slots: [[0.165, -0.155]] },
  dessertTable: { y: 0.782, scale: 0.66, slots: [[0.23, 0.275]] },
}
export const surfaceSpec = (id) => DISH_SURFACES[id] || null
export const isDishSurfaceId = (id) => Object.hasOwn(DISH_SURFACES, id)
export const isDishSurface = (o) => !!o && isDishSurfaceId(o.id)

// Whether the bag holds everything a dish needs, including any fish for
// recipes that accept any catch.
export function cookable(bag, id) {
  const dish = DISHES[id]
  if (!dish) return false
  for (const [name, n] of Object.entries(dish.cost || {})) if ((bag?.[name] || 0) < n) return false
  if (dish.anyFish) {
    let fish = 0
    for (const [name, n] of Object.entries(bag || {})) if (n > 0 && isFish(name)) fish += n
    if (fish < dish.anyFish) return false
  }
  return true
}
