// Autonomous seaside town visitors whose population scales with placed
// facilities and attractions. Pure game logic (no DOM or Galacean dependency).
import {
  facilities,
  isFacility,
  isTree,
  oriental,
  handmade,
  furnitureNames,
  displays,
  names,
  center,
  tiles,
  key,
  round,
  cell,
  dist,
  clamp,
  inside,
  passable,
} from './catalog.js'
import { outfits } from './outfits.js'
import { colors } from './look.js'
import { ground, itemAt } from './world.js'
import { levelAt, canStep, elevation } from './landform.js'
import { isPointInCameraLens } from './camera.js'
import {
  RIDE_SPEC,
  RIDE_META,
  SEAT_SPECS,
  FLOOR_MATS,
  localToWorld,
  activityPose,
  stepActivityPhase,
  transitionConfig,
} from './interactions.js'

export const MAX_VISITORS = 12
export const VISITOR_TIP = 15
export const VISITOR_MOOD_GIFT = 75
export const VISITOR_MAX_AFFINITY = 10

// Paved seaside town road gates connecting the surrounding town to the 50x50 district.
export const GATE_SPAWNS = [
  { name: '北门大道', x: 18, z: 1 },
  { name: '西街入口', x: 1, z: 25 },
  { name: '东港街口', x: 48, z: 23 },
]

// Curated roster of 12 distinct seaside town visitors with unique outfits,
// faces, favorite facilities, and personality dialogue.
export const VISITOR_ROSTER = [
  {
    id: 'momo',
    name: '小桃',
    title: '甜点学徒',
    favorites: ['carousel', 'teacupRide', 'balloonCart'],
    giftLikes: ['草莓', '蜜桃', '草莓蛋糕', '蜜桃挞'],
    giftHint: '甜甜的水果和甜品',
    giftPool: [
      { name: '草莓', n: 2 },
      { name: '蜜桃', n: 2 },
      { name: '蜜桃挞', n: 1 },
      { name: '草莓蛋糕', n: 1 },
    ],
    look: {
      ...outfits.peach,
      hair: 'twintails',
      hairColor: colors.hairColor[5],
      eyes: 'smile',
      eyeColor: colors.eyeColor[7],
      nose: 'dot',
      mouth: 'open',
      skin: colors.skin[0],
      extra: 'bow',
    },
    lines: [
      '这里的糖果配色设施太梦幻了，像走进童话绘本一样！',
      '刚在旋转木马上听见铃铛声，整个人都被治愈啦～',
      '海风里飘着甜甜的香气，下次还要约朋友一起来玩！',
    ],
  },
  {
    id: 'ayu',
    name: '阿屿',
    title: '海风摄影师',
    favorites: ['ferrisWheel', 'balloonCart', 'lighthouse'],
    giftLikes: ['珍珠', '蓝闪蝶', '小丑鱼', '星砂'],
    giftHint: '海边珍宝和彩蝶',
    giftPool: [
      { name: '星砂', n: 1 },
      { name: '珍珠', n: 1 },
      { name: '柑橘', n: 2 },
      { name: '海鲈鱼', n: 1 },
    ],
    look: {
      ...outfits.coast,
      hair: 'crop',
      hairColor: colors.hairColor[0],
      eyes: 'almond',
      eyeColor: colors.eyeColor[5],
      nose: 'pointed',
      mouth: 'smile',
      skin: colors.skin[1],
      extra: 'beret',
    },
    lines: [
      '从摩天轮高处俯瞰海滨小城，每一帧都是明信片！',
      '这里的光线和设施搭配太绝了，我胶卷都要拍空啦！',
      '听说小岛又添了新景致，我立刻背上相机赶过来了。',
    ],
  },
  {
    id: 'haruko',
    name: '晴子',
    title: '游园达人',
    favorites: ['swing', 'slide', 'trampoline'],
    giftLikes: ['西瓜', '柑橘', '向日葵', '夏·海风冰茶'],
    giftHint: '清爽瓜果和向日葵',
    giftPool: [
      { name: '向日葵', n: 2 },
      { name: '柑橘', n: 2 },
      { name: '玉米', n: 2 },
      { name: '柑橘果茶', n: 1 },
    ],
    look: {
      ...outfits.buttercup,
      hair: 'ponytail',
      hairColor: colors.hairColor[3],
      eyes: 'round',
      eyeColor: colors.eyeColor[2],
      nose: 'upturned',
      mouth: 'grin',
      skin: colors.skin[0],
      extra: 'hat',
    },
    lines: [
      '迎着海风荡秋千的感觉超级畅快，烦恼全都飞走啦！',
      '彩虹滑梯和蹦床玩起来停不下来，这里越来越热闹了！',
      '每多建一座新设施，镇上大家都在讨论要来打卡呢！',
    ],
  },
  {
    id: 'linfeng',
    name: '林风',
    title: '森林旅人',
    favorites: ['trampoline', 'seesaw', 'tent'],
    giftLikes: ['松果', '苹果', '蘑菇', '麦香暖茶'],
    giftHint: '森林松果和热茶',
    giftPool: [
      { name: '松果', n: 2 },
      { name: '木材', n: 3 },
      { name: '琥珀', n: 1 },
      { name: '苹果', n: 2 },
    ],
    look: {
      ...outfits.forest,
      hair: 'fluffy',
      hairColor: colors.hairColor[1],
      eyes: 'almond',
      eyeColor: colors.eyeColor[3],
      nose: 'round',
      mouth: 'smile',
      skin: colors.skin[2],
      extra: 'glasses',
    },
    lines: [
      '在海边小城散步真惬意，累了还有长椅和亭子歇脚。',
      '和小熊玩偶一起玩跷跷板意外地有意思，哈哈！',
      '这里的绿意和游乐设施融合得很自然，住在这一定很幸福。',
    ],
  },
  {
    id: 'dango',
    name: '团子',
    title: '沙堡建筑师',
    favorites: ['sandbox', 'springHorse', 'slide'],
    giftLikes: ['星砂', '南瓜', '胡萝卜', '胡萝卜蛋糕'],
    giftHint: '星砂和脆甜瓜蔬',
    giftPool: [
      { name: '星砂', n: 1 },
      { name: '黏土', n: 3 },
      { name: '胡萝卜', n: 2 },
      { name: '胡萝卜蛋糕', n: 1 },
    ],
    look: {
      ...outfits.drizzle,
      hair: 'curly',
      hairColor: colors.hairColor[2],
      eyes: 'round',
      eyeColor: colors.eyeColor[1],
      nose: 'dot',
      mouth: 'o',
      skin: colors.skin[1],
      extra: 'cap',
    },
    lines: [
      '海星沙坑的沙子好细腻，真想建一座超级大城堡！',
      '摇摇木马晃起来哒哒哒的，比想象中还好玩！',
      '好多小伙伴都听说这里建了游乐场，特地跑来看呢！',
    ],
  },
  {
    id: 'soda',
    name: '苏打',
    title: '汽水店店员',
    favorites: ['teacupRide', 'balloonCart', 'carousel'],
    giftLikes: ['柑橘', '柠檬蝶', '柑橘果茶', '西瓜冰碗'],
    giftHint: '柑橘风味和清凉果饮',
    giftPool: [
      { name: '柑橘', n: 2 },
      { name: '蓝莓', n: 2 },
      { name: '柑橘果茶', n: 1 },
      { name: '西瓜', n: 1 },
    ],
    look: {
      ...outfits.cherry,
      hair: 'bun',
      hairColor: colors.hairColor[7],
      eyes: 'cat',
      eyeColor: colors.eyeColor[4],
      nose: 'dot',
      mouth: 'cat',
      skin: colors.skin[0],
      extra: 'flower',
    },
    lines: [
      '旋转咖啡杯转得晕乎乎又超开心，像喝了气泡水一样！',
      '气球小车的气球飘上天空的时候，大家都在抬头欢呼呢！',
      '这里人气越来越旺了，我都有点想在这开分店啦～',
    ],
  },
  {
    id: 'qinglan',
    name: '青岚',
    title: '茶寮画师',
    favorites: ['pavilion', 'ferrisWheel', 'moonGate'],
    giftLikes: ['雏菊清茶', '白雏菊', '锦鲤', '蓝莓花果茶'],
    giftHint: '雅致花茶和清雅花草',
    giftPool: [
      { name: '白雏菊', n: 2 },
      { name: '郁金香', n: 2 },
      { name: '雏菊清茶', n: 1 },
      { name: '琥珀', n: 1 },
    ],
    look: {
      ...outfits.porcelain,
      hair: 'long',
      hairColor: colors.hairColor[0],
      eyes: 'droopy',
      eyeColor: colors.eyeColor[4],
      nose: 'pointed',
      mouth: 'smile',
      skin: colors.skin[0],
      extra: 'sakuraPin',
    },
    lines: [
      '既有雅致的听雨亭，又有欢快的游乐场，构图妙极了。',
      '坐着吹吹海风、听着远处木马的乐声，灵感源源不断。',
      '画完这一幅游园长卷，镇上的邻居肯定会羡慕不已。',
    ],
  },
  {
    id: 'kuri',
    name: '小栗',
    title: '学院书虫',
    favorites: ['carousel', 'bench', 'seesaw'],
    giftLikes: ['苹果热茶', '苹果派', '南瓜饼', '蜜桃甜茶'],
    giftHint: '暖茶和烘焙点心',
    giftPool: [
      { name: '苹果', n: 2 },
      { name: '小麦', n: 3 },
      { name: '苹果派', n: 1 },
      { name: '苹果热茶', n: 1 },
    ],
    look: {
      ...outfits.tea,
      hair: 'bob',
      hairColor: colors.hairColor[8],
      eyes: 'almond',
      eyeColor: colors.eyeColor[1],
      nose: 'dot',
      mouth: 'smile',
      skin: colors.skin[1],
      extra: 'glasses',
    },
    lines: [
      '带本书来海风长椅上读一页，再抬头看看热闹的游乐场，真好。',
      '小动物们和访客相处得这么融洽，真是温柔的小镇。',
      '设施越来越丰富了，我每次来都能发现新角落！',
    ],
  },
  {
    id: 'hoshimi',
    name: '星见',
    title: '观星少女',
    favorites: ['ferrisWheel', 'moonLamp', 'teacupRide'],
    giftLikes: ['星砂', '萤火虫', '蓝莓', '蓝莓花果茶'],
    giftHint: '闪亮星砂和蓝莓',
    giftPool: [
      { name: '星砂', n: 1 },
      { name: '珍珠', n: 1 },
      { name: '蓝莓', n: 2 },
      { name: '蓝莓花果茶', n: 1 },
    ],
    look: {
      ...outfits.nocturne,
      hair: 'breeze',
      hairColor: colors.hairColor[6],
      eyes: 'sleepy',
      eyeColor: colors.eyeColor[6],
      nose: 'dot',
      mouth: 'smile',
      skin: colors.skin[0],
      extra: 'bow',
    },
    lines: [
      '摩天轮上的小灯亮起来时，就像把星空摘到了海边。',
      '慢悠悠转着圈吹晚风，感觉时间都变温柔了。',
      '这里已经是海滨小城最受欢迎的打卡地啦！',
    ],
  },
  {
    id: 'namika',
    name: '浪花',
    title: '海湾旅人',
    favorites: ['trampoline', 'slide', 'swing'],
    giftLikes: ['海鲈鱼', '小丑鱼', '西瓜', '玉米'],
    giftHint: '新鲜海鱼和夏日蔬果',
    giftPool: [
      { name: '珍珠', n: 1 },
      { name: '石材', n: 3 },
      { name: '小鱼饼干', n: 1 },
      { name: '番茄', n: 2 },
    ],
    look: {
      ...outfits.tide,
      hair: 'crop',
      hairColor: colors.hairColor[4],
      eyes: 'round',
      eyeColor: colors.eyeColor[5],
      nose: 'wide',
      mouth: 'grin',
      skin: colors.skin[3],
      extra: 'sunglasses',
    },
    lines: [
      '蹦床能跳这么高！感觉差点就能摸到海鸥的翅膀了！',
      '海边有这么棒的游乐场，每天都像在过夏日祭！',
      '刚才在街头碰到好几个熟人，大家全都是奔着这里来的！',
    ],
  },
  {
    id: 'cocoa',
    name: '可可',
    title: '烘焙店主',
    favorites: ['seesaw', 'swing', 'balloonCart'],
    giftLikes: ['小麦', '草莓', '苹果派', '胡萝卜蛋糕'],
    giftHint: '烘焙食材和甜点',
    giftPool: [
      { name: '小麦', n: 3 },
      { name: '胡萝卜蛋糕', n: 1 },
      { name: '苹果派', n: 1 },
      { name: '草莓', n: 2 },
    ],
    look: {
      ...outfits.maple,
      hair: 'bob',
      hairColor: colors.hairColor[1],
      eyes: 'smile',
      eyeColor: colors.eyeColor[2],
      nose: 'round',
      mouth: 'open',
      skin: colors.skin[1],
      extra: 'beanie',
    },
    lines: [
      '忙完店里的面包刚好来游乐场放松一下，氛围真暖！',
      '大家欢声笑语的样子，让人忍不住也跟着微笑起来。',
      '你的小岛布置得好用心，难怪访客越来越多了！',
    ],
  },
  {
    id: 'yuzuha',
    name: '柚夏',
    title: '假日旅人',
    favorites: ['carousel', 'sandbox', 'ferrisWheel'],
    giftLikes: ['蜜桃', '葡萄', '向日葵', '葡萄冷萃茶'],
    giftHint: '蜜桃葡萄和夏日鲜花',
    giftPool: [
      { name: '蜜桃', n: 2 },
      { name: '葡萄', n: 2 },
      { name: '蜜桃甜茶', n: 1 },
      { name: '琥珀', n: 1 },
    ],
    look: {
      ...outfits.sunshine,
      hair: 'long',
      hairColor: colors.hairColor[3],
      eyes: 'round',
      eyeColor: colors.eyeColor[4],
      nose: 'upturned',
      mouth: 'open',
      skin: colors.skin[0],
      extra: 'hat',
    },
    lines: [
      '早就听说海风茶话会的游乐场超级好玩，果然名不虚传！',
      '旋转木马、摩天轮、沙坑全都有，一整天都玩不够！',
      '海滨小城因为这些设施变得闪闪发光呢！',
    ],
  },
]

const MAJOR_FACILITIES = new Set(['carousel', 'ferrisWheel', 'teacupRide'])
const LANDMARK_DECOR = new Set(['pavilion', 'moonGate', 'fountain', 'bubble', 'mill', 'lighthouse', 'gacha', 'music'])

function popularityTier(count) {
  if (count <= 0) return '静谧海湾'
  if (count <= 2) return '海风小径'
  if (count <= 5) return '温馨街角'
  if (count <= 8) return '人气乐园'
  if (count <= 11) return '热闹嘉年华'
  return '梦幻海风游乐场'
}

// Measure how attractive the outdoor map is and how many visitors it draws.
export function islandAttraction(s) {
  const items = Object.values(s.island?.items || {})
  let facilityCount = 0
  let facilityScore = 0
  const facilityTypes = new Set()
  let decorCount = 0
  let decorScore = 0

  for (const o of items) {
    if (!o) continue
    const id = o.id
    if (isFacility(o)) {
      facilityCount++
      facilityTypes.add(id)
      facilityScore += MAJOR_FACILITIES.has(id) ? 2.0 : id === 'springHorse' ? 1.2 : 1.5
    } else if (LANDMARK_DECOR.has(id)) {
      decorCount++
      decorScore += 0.6
    } else if (
      oriental[id] ||
      handmade[id] ||
      displays[id] ||
      furnitureNames[id] ||
      id === 'bench' ||
      id === 'fire' ||
      id === 'lamp' ||
      id === 'well' ||
      id === 'stump'
    ) {
      decorCount++
      decorScore += 0.25
    }
  }

  const varietyBonus = facilityTypes.size * 0.35
  const cappedDecor = Math.min(2.5, decorScore)
  const score = Math.round((facilityScore + varietyBonus + cappedDecor) * 100) / 100
  const targetCount = score < 0.5 ? 0 : clamp(Math.max(1, Math.floor(score)), 0, MAX_VISITORS)

  return {
    facilityCount,
    uniqueFacilities: facilityTypes.size,
    decorCount,
    score,
    targetCount,
    maxVisitors: MAX_VISITORS,
    tier: popularityTier(targetCount),
  }
}

// ── Walkability & Pathfinding on the Outdoor Island ───────────────────────────
const inHouse = (s, x, z) => Math.abs(x - s.house.x) <= 2 && Math.abs(z - s.house.z) <= 1

function openTile(s, x, z) {
  const a = s.island
  if (!inside(a, x, z) || inHouse(s, x, z)) return false
  const o = itemAt(a, x, z)
  return ground(a, x, z) === 'water' ? o?.id === 'bridge' : passable(o)
}

export function nearestOpenTile(s, p, maxR = 12) {
  const sx = clamp(round(p.x), 0, s.island.w - 1)
  const sz = clamp(round(p.z), 0, s.island.h - 1)
  if (openTile(s, sx, sz)) return { x: sx, z: sz }
  for (let r = 1; r <= maxR; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (const dz of [-r, r]) {
        if (openTile(s, sx + dx, sz + dz)) return { x: sx + dx, z: sz + dz }
      }
    }
    for (let dz = -r + 1; dz <= r - 1; dz++) {
      for (const dx of [-r, r]) {
        if (openTile(s, sx + dx, sz + dz)) return { x: sx + dx, z: sz + dz }
      }
    }
  }
  return { x: s.house.x, z: Math.min(s.island.h - 2, s.house.z + 3) }
}

function edgeTileForItem(s, o, from) {
  const a = s.island
  const occupied = tiles(o)
  let best = null,
    bestScore = Infinity
  for (const [tx, tz] of occupied) {
    for (const [dx, dz] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ]) {
      const x = tx + dx,
        z = tz + dz
      if (!openTile(s, x, z)) continue
      if (Math.abs(levelAt(a, x, z) - levelAt(a, tx, tz)) > 1) continue
      const d = from ? dist(from, { x, z }) : 0
      if (d < bestScore) {
        bestScore = d
        best = { x, z }
      }
    }
  }
  return best
}

// Fast bounded BFS on the outdoor island so visitors navigate smoothly around
// rivers, bridges, fences, houses, and facilities without blocking the frame.
function findPath(s, from, goal, maxExpansions = 950) {
  const a = s.island
  const start = nearestOpenTile(s, from, 4)
  const dest = nearestOpenTile(s, goal, 4)
  if (start.x === dest.x && start.z === dest.z) return []
  const queue = [{ x: start.x, z: start.z, prev: null }]
  const seen = new Set([key(start.x, start.z)])
  let closest = queue[0]
  let closestD = dist(start, dest)
  const dirs = [
    [0, 1],
    [1, 0],
    [-1, 0],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]
  for (let n = 0; n < queue.length && n < maxExpansions; n++) {
    const cur = queue[n]
    const d = dist(cur, dest)
    if (d < closestD) {
      closestD = d
      closest = cur
    }
    if (cur.x === dest.x && cur.z === dest.z) {
      closest = cur
      break
    }
    for (const [dx, dz] of dirs) {
      const nx = cur.x + dx,
        nz = cur.z + dz
      const k = key(nx, nz)
      if (seen.has(k) || !openTile(s, nx, nz) || !canStep(a, cur, nx, nz)) continue
      if (dx && dz && (!openTile(s, nx, cur.z) || !openTile(s, cur.x, nz))) continue
      seen.add(k)
      queue.push({ x: nx, z: nz, prev: cur })
    }
  }
  const route = []
  for (let t = closest; t && t.prev; t = t.prev) route.push({ x: t.x, z: t.z })
  return route.reverse()
}

// ── Attraction Capacity & Seat Slot Allocation ────────────────────────────────
function seatCapacity(id) {
  if (id === 'carousel') return 4
  if (id === 'ferrisWheel') return RIDE_SPEC.ferrisWheel.cars
  if (id === 'teacupRide') return RIDE_SPEC.teacupRide.cups
  if (RIDE_META[id]) return 1
  if (SEAT_SPECS[id] && !FLOOR_MATS.has(id) && SEAT_SPECS[id].kind !== 'lie' && SEAT_SPECS[id].kind !== 'soak') {
    return SEAT_SPECS[id].spots.length
  }
  return 0
}

function occupiedSeats(list, o, playerActivity, excludeVisitor = null) {
  const used = new Set()
  if (playerActivity && playerActivity.area === 'island' && playerActivity.x === o.x && playerActivity.z === o.z) {
    used.add(playerActivity.seatIndex || 0)
  }
  for (const v of list) {
    if (v === excludeVisitor || !v.activity) continue
    if (v.activity.x === o.x && v.activity.z === o.z) used.add(v.activity.seatIndex || 0)
  }
  return used
}

function findFreeSeat(list, o, playerActivity, excludeVisitor = null) {
  const cap = seatCapacity(o.id)
  if (cap <= 0) return -1
  const used = occupiedSeats(list, o, playerActivity, excludeVisitor)
  for (let i = 0; i < cap; i++) {
    if (!used.has(i)) return i
  }
  return -1
}

function outdoorAttractions(s) {
  const list = []
  for (const o of Object.values(s.island?.items || {})) {
    if (!o) continue
    if (isFacility(o) || seatCapacity(o.id) > 0 || LANDMARK_DECOR.has(o.id)) list.push(o)
  }
  return list
}

function pickAttraction(v, list, s, playerActivity, random = Math.random, blockedItems = null) {
  const pool = outdoorAttractions(s)
  if (!pool.length) return null
  const scored = []
  for (const o of pool) {
    if (blockedItems?.has(key(o.x, o.z))) continue
    const cap = seatCapacity(o.id)
    const isRide = !!RIDE_META[o.id]
    const isPlayable = isFacility(o) || cap > 0
    if (cap > 0 && findFreeSeat(list, o, playerActivity, v) < 0 && !isFacility(o)) continue
    let w = isFacility(o) ? (isRide ? 5.5 : 4.2) : cap > 0 ? 1.8 : 1.4
    if (v.favorites.includes(o.id)) w *= 2.4
    // Prefer items not just visited
    if (v.lastSpot === key(o.x, o.z)) w *= 0.25
    // Slight preference for closer attractions so visitors don't cross the entire map unnecessarily
    const d = dist(v, center(o))
    w /= 1 + d * 0.04
    if (isPlayable || LANDMARK_DECOR.has(o.id)) scored.push({ o, w })
  }
  if (!scored.length) return null
  let total = 0
  for (const entry of scored) total += entry.w
  let r = random() * total
  for (const entry of scored) {
    r -= entry.w
    if (r <= 0) return entry.o
  }
  return scored[scored.length - 1].o
}

function pickStrollSpot(s, v, random = Math.random) {
  const anchors = outdoorAttractions(s).map((o) => center(o))
  const anchor = anchors.length ? anchors[Math.floor(random() * anchors.length)] : { x: s.house.x, z: s.house.z + 4 }
  for (let i = 0; i < 12; i++) {
    const x = clamp(round(anchor.x + (random() * 2 - 1) * 6), 1, s.island.w - 2)
    const z = clamp(round(anchor.z + (random() * 2 - 1) * 6), 1, s.island.h - 4)
    if (openTile(s, x, z) && dist({ x, z }, v) > 1.5) return { x, z }
  }
  return nearestOpenTile(s, { x: s.house.x, z: s.house.z + 4 })
}

// ── Spawning & Population Synchronization ─────────────────────────────────────
function pickNextProfile(activeIds, s) {
  const placed = new Set(Object.values(s.island?.items || {}).map((o) => o?.id))
  const available = VISITOR_ROSTER.filter((p) => !activeIds.has(p.id))
  if (!available.length) return null
  // Prioritize visitors whose favorite facility is currently built on the island!
  available.sort((a, b) => {
    const scoreA = a.favorites.reduce((acc, id, idx) => acc + (placed.has(id) ? 3 - idx : 0), 0)
    const scoreB = b.favorites.reduce((acc, id, idx) => acc + (placed.has(id) ? 3 - idx : 0), 0)
    return scoreB - scoreA
  })
  return available[0]
}

function pickSpawnSpot(s, index, initial) {
  if (initial) {
    const attractions = outdoorAttractions(s)
    if (attractions.length) {
      const target = attractions[index % attractions.length]
      const edge = edgeTileForItem(s, target)
      if (edge) return edge
    }
    const offsetX = ((index % 3) - 1) * 2
    const offsetZ = 3 + Math.floor(index / 3) * 2
    return nearestOpenTile(s, { x: s.house.x + offsetX, z: s.house.z + offsetZ })
  }
  const gate = GATE_SPAWNS[index % GATE_SPAWNS.length]
  return nearestOpenTile(s, gate, 6)
}

function createVisitor(profile, spot, index, s = null) {
  const placed = new Set(Object.values(s?.island?.items || {}).map((o) => o?.id))
  const favHits = profile.favorites.filter((id) => placed.has(id)).length
  const baseMood = clamp(58 + favHits * 7 + (index % 5) * 2, 55, 80)
  return {
    id: profile.id,
    name: profile.name,
    title: profile.title,
    favorites: profile.favorites,
    giftLikes: profile.giftLikes || [],
    giftHint: profile.giftHint || '小岛特产',
    giftPool: profile.giftPool || [{ name: '苹果', n: 1 }],
    look: { ...profile.look },
    lines: profile.lines,
    x: spot.x,
    z: spot.z,
    angle: (index * 1.4) % (Math.PI * 2),
    state: 'idle', // 'idle' | 'walk' | 'play' | 'admire' | 'greet' | 'leaving'
    moving: false,
    speed: 0,
    route: [],
    targetItem: null, // { x, z, id }
    activity: null, // ride/seat state identical in shape to ui.activity
    transition: null, // smooth dismount transition
    timer: 0.4 + (index % 4) * 0.45,
    mood: baseMood,
    joy: 0,
    wave: 0,
    cheer: 0,
    lastSpot: '',
    lineIdx: 0,
    chatIdx: 0,
    photoSpot: null,
    photoReady: false,
    photoPose: '',
    photoUnreachable: false,
    photoGreeted: false,
  }
}

export function dismountVisitor(v, s, immediate = false) {
  if (!v.activity) return
  const act = v.activity
  const o = s.island?.items?.[key(act.x, act.z)]
  const curPose = o && o.id === act.id ? activityPose(act, o) : null
  const fromElev = o && curPose ? elevation(s.island, o.x, o.z) + curPose.y : elevation(s.island, v.x, v.z)
  const exit = act.exit || nearestOpenTile(s, { x: v.x, z: v.z })
  v.activity = null
  const safe = openTile(s, round(exit.x), round(exit.z)) ? exit : nearestOpenTile(s, exit)
  v.x = safe.x
  v.z = safe.z
  if (!immediate && curPose) {
    const cfg = transitionConfig(act.id)
    const moved = Math.hypot(safe.x - curPose.x, safe.z - curPose.z)
    const exitAngle = moved > 0.08 ? Math.atan2(safe.x - curPose.x, safe.z - curPose.z) : curPose.angle
    v.angle = exitAngle
    v.transition = {
      kind: 'dismount',
      pose: curPose.pose || 'sit',
      fromX: curPose.x,
      fromY: fromElev,
      fromZ: curPose.z,
      fromAngle: curPose.angle,
      fromPitch: curPose.pitch || 0,
      fromRoll: curPose.roll || 0,
      fromSwingTheta: curPose.swingTheta || 0,
      fromAirFrac: curPose.airFrac ?? 0.5,
      fromPoseBlend: curPose.poseBlend ?? 1,
      fromCamLift: 0,
      toX: safe.x,
      toZ: safe.z,
      toAngle: exitAngle,
      arc: cfg.dismountArc,
      elapsed: 0,
      duration: cfg.dismountDuration,
    }
  } else if (immediate) {
    v.transition = null
  }
  v.state = 'idle'
  v.timer = 0.8
}

// Reconcile the live visitor list with the island's current facility attraction count.
export function syncVisitors(list, s, { initial = false } = {}) {
  const attr = islandAttraction(s)
  const target = attr.targetCount
  const added = []
  const leaving = []

  // First, if visitors were leaving and attraction went back up, invite them to stay!
  const staying = list.filter((v) => v.state !== 'leaving')
  if (staying.length < target) {
    for (const v of list) {
      if (staying.length >= target) break
      if (v.state === 'leaving') {
        v.state = 'idle'
        v.route = []
        v.timer = 0.5
        staying.push(v)
      }
    }
  }

  // Spawn new visitors when attraction grew
  const activeIds = new Set(list.map((v) => v.id))
  while (list.filter((v) => v.state !== 'leaving').length < target) {
    const profile = pickNextProfile(activeIds, s)
    if (!profile) break
    activeIds.add(profile.id)
    const spot = pickSpawnSpot(s, list.length, initial)
    const v = createVisitor(profile, spot, list.length, s)
    if (!initial) {
      // Newly arriving visitors head straight toward a facility right away!
      v.timer = 0.1
    }
    list.push(v)
    added.push(v)
  }

  // Politely send excess visitors back toward a town gate if facilities were removed
  const active = list.filter((v) => v.state !== 'leaving' && v.state !== 'party')
  while (active.length > target) {
    const v = active.pop()
    if (!v) break
    dismountVisitor(v, s)
    v.state = 'leaving'
    v.targetItem = null
    v.timer = 22 // safety cap so departing visitors always exit cleanly
    const gate = GATE_SPAWNS.reduce((best, g) => (dist(v, g) < dist(v, best) ? g : best), GATE_SPAWNS[0])
    v.route = findPath(s, v, gate, 1200)
    leaving.push(v)
  }

  return { attraction: attr, added, leaving }
}

// Immediately yield a ride/seat slot when the player boards it.
export function evictVisitorsForPlayer(list, s, o, seatIndex = 0) {
  const evicted = []
  const single = seatCapacity(o.id) <= 1
  for (const v of list) {
    if (!v.activity) continue
    if (v.activity.x !== o.x || v.activity.z !== o.z) continue
    if (single || (v.activity.seatIndex || 0) === seatIndex) {
      dismountVisitor(v, s)
      v.cheer = 1.6
      evicted.push(v)
    }
  }
  return evicted
}

// ── Per-Frame Visitor Simulation ──────────────────────────────────────────────
function boardAttraction(v, o, list, s, ctx) {
  if (ctx.blockedItems?.has(key(o.x, o.z))) {
    v.state = 'idle'
    v.timer = 0.6
    return
  }
  const freeSeat = findFreeSeat(list, o, ctx.playerActivity, v)
  if (freeSeat >= 0) {
    const rKey = 'island:' + o.x + ',' + o.z
    const startPhase = o.id === 'trampoline' ? 0 : ctx.rides?.get(rKey) || 0
    const exit = openTile(s, round(v.x), round(v.z))
      ? { x: v.x, z: v.z }
      : edgeTileForItem(s, o, v) || nearestOpenTile(s, v)
    const cfg = transitionConfig(o.id)
    const fromY = elevation(s.island, v.x, v.z) - elevation(s.island, o.x, o.z)
    v.transition = null
    v.activity = {
      kind: RIDE_META[o.id]?.kind || SEAT_SPECS[o.id]?.kind || 'sit',
      area: 'island',
      x: o.x,
      z: o.z,
      id: o.id,
      rot: o.rot || 0,
      seatIndex: freeSeat,
      age: 0,
      phase: startPhase,
      boost: 0,
      exit,
      mountDuration: cfg.mountDuration,
      mount: {
        fromX: v.x,
        fromY,
        fromZ: v.z,
        fromAngle: v.angle,
        elapsed: 0,
        duration: cfg.mountDuration,
        arc: cfg.mountArc,
      },
    }
    const pose = activityPose(v.activity, o)
    if (pose) {
      v.x = pose.x
      v.z = pose.z
      v.angle = pose.angle
    }
    v.state = 'play'
    v.moving = false
    v.speed = 0
    v.lastSpot = key(o.x, o.z)
    v.timer = o.id === 'slide' ? cfg.mountDuration + RIDE_SPEC.slide.duration + 0.2 : 9 + (ctx.random?.() ?? Math.random()) * 7
    return
  }
  // Full ride or admire-only facility (sandbox, balloonCart, fountain, etc.): admire happily!
  const c = center(o)
  v.angle = Math.atan2(c.x - v.x, c.z - v.z)
  v.state = 'admire'
  v.moving = false
  v.speed = 0
  v.cheer = 2.4
  v.lastSpot = key(o.x, o.z)
  v.timer = 4.8 + (ctx.random?.() ?? Math.random()) * 3.8
}

function chooseNextAction(v, list, s, ctx) {
  const random = ctx.random || Math.random
  const wantsAttraction = random() < 0.78
  const attr = wantsAttraction ? pickAttraction(v, list, s, ctx.playerActivity, random, ctx.blockedItems) : null
  if (attr) {
    const edge = edgeTileForItem(s, attr, v)
    if (edge) {
      v.targetItem = { x: attr.x, z: attr.z, id: attr.id }
      v.route = findPath(s, v, edge)
      v.state = 'walk'
      if (!v.route.length && dist(v, edge) < 0.6) {
        boardAttraction(v, attr, list, s, ctx)
      }
      return
    }
  }
  const stroll = pickStrollSpot(s, v, random)
  v.targetItem = null
  v.route = findPath(s, v, stroll)
  v.state = v.route.length ? 'walk' : 'idle'
  v.timer = 2.5 + random() * 2.5
}

export const VISITOR_SPEED = 2.15
const SELFIE_SPEED = 2.85
const SEP_GAP = 0.78
export const MAX_SELFIE_GUESTS = 6

const SELFIE_POSES = ['wave', 'cheer', 'hips', 'shy', 'wave', 'cheer']
const SELFIE_SLOTS = [
  { side: -0.98, back: 0.22 },
  { side: 0.98, back: 0.22 },
  { side: -1.8, back: 0.52 },
  { side: 1.8, back: 0.52 },
  { side: -0.55, back: 1.05 },
  { side: 0.55, back: 1.05 },
  { side: -1.48, back: 1.25 },
  { side: 1.48, back: 1.25 },
  { side: 0, back: 1.32 },
  { side: -2.25, back: 0.9 },
  { side: 2.25, back: 0.9 },
]

function poseForVisitor(v) {
  let h = 0
  for (let i = 0; i < v.id.length; i++) h = (h * 31 + v.id.charCodeAt(i)) % 997
  return SELFIE_POSES[h % SELFIE_POSES.length]
}

function canJoinSelfie(v) {
  if (!v || v.state === 'leaving' || v.state === 'party') return false
  if (v.state === 'play' && (v.activity?.id === 'ferrisWheel' || v.activity?.id === 'slide')) return false
  return true
}

function clearLine(s, from, to) {
  const a = s.island
  const baseLevel = levelAt(a, round(from.x), round(from.z))
  const steps = Math.max(2, Math.ceil(dist(from, to) * 2.5))
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const x = from.x + (to.x - from.x) * t
    const z = from.z + (to.z - from.z) * t
    if (!openTile(s, round(x), round(z))) return false
    if (Math.abs(levelAt(a, round(x), round(z)) - baseLevel) > 1) return false
  }
  return true
}

function hasClearCameraSight(s, pose, player, pt) {
  const sx = pt.x - pose.cx,
    sz = pt.z - pose.cz
  const seg2 = sx * sx + sz * sz
  if (seg2 < 1e-4) return true
  const psx = player.x - pose.cx,
    psz = player.z - pose.cz,
    pseg2 = psx * psx + psz * psz
  const segLen = Math.sqrt(seg2)
  for (const o of Object.values(s.island?.items || {})) {
    if (!o) continue
    let r = 0
    const tree = isTree(o) && !o.ready
    if (tree) r = 1.1
    else if (isFacility(o)) r = 1.05
    else if (oriental[o.id]) r = 0.9
    if (!r) continue
    const c = center(o)
    // Trees engulfed by or directly between the selfie lens and the player are hidden by the renderer.
    if (tree) {
      if (Math.hypot(c.x - pose.cx, c.z - pose.cz) < 1.38) continue
      if (pseg2 > 1e-4) {
        const ptT = ((c.x - pose.cx) * psx + (c.z - pose.cz) * psz) / pseg2
        if (ptT > 0 && ptT < 0.92 && (c.x - pose.cx - psx * ptT) ** 2 + (c.z - pose.cz - psz * ptT) ** 2 < 1.25 * 1.25)
          continue
      }
    }
    const px = c.x - pose.cx,
      pz = c.z - pose.cz
    const t = (px * sx + pz * sz) / seg2
    if (t <= 0.05 || t >= 0.98) continue
    if (t * segLen < 0.35) continue
    const d2 = (px - sx * t) ** 2 + (pz - sz * t) ** 2
    if (d2 < r * r) return false
  }
  return true
}

function pickSelfieSlots(s, player, pose, count) {
  const a = s.island
  const pLevel = levelAt(a, round(player.x), round(player.z))
  const clearSlots = []
  const fallbackSlots = []
  const seen = []
  const tryAdd = (sx, sz, side) => {
    const x = clamp(sx, 1.2, a.w - 2.2)
    const z = clamp(sz, 1.2, a.h - 2.2)
    if (!openTile(s, round(x), round(z))) return false
    if (Math.abs(levelAt(a, round(x), round(z)) - pLevel) > 1) return false
    if (dist({ x, z }, player) < 0.78) return false
    if (seen.some((o) => dist(o, { x, z }) < 0.74)) return false
    const slot = { x, z, side }
    seen.push(slot)
    if (hasClearCameraSight(s, pose, player, slot)) clearSlots.push(slot)
    else fallbackSlots.push(slot)
    return true
  }
  for (const c of SELFIE_SLOTS) {
    if (clearSlots.length >= count) break
    tryAdd(player.x + pose.rx * c.side + pose.flatFx * c.back, player.z + pose.rz * c.side + pose.flatFz * c.back, c.side)
  }
  if (clearSlots.length < count) {
    for (const r of [1.15, 1.75, 2.25]) {
      for (const deg of [-70, 70, -40, 40, -105, 105, 0, -135, 135]) {
        if (clearSlots.length >= count) break
        const rad = (deg * Math.PI) / 180
        const side = Math.sin(rad) * r
        const back = Math.cos(rad) * r
        tryAdd(player.x + pose.rx * side + pose.flatFx * back, player.z + pose.rz * side + pose.flatFz * back, side)
      }
    }
  }
  return [...clearSlots, ...fallbackSlots].slice(0, count)
}

export function releaseSelfieVisitors(list) {
  if (!Array.isArray(list)) return false
  let released = false
  for (const v of list) {
    if (v.state !== 'photo') continue
    v.state = 'idle'
    v.photoSpot = null
    v.photoReady = false
    v.photoPose = ''
    v.photoUnreachable = false
    v.photoGreeted = false
    v.route = []
    v.moving = false
    v.speed = 0
    v.wave = Math.max(v.wave || 0, 1.1)
    v.timer = 0.8
    released = true
  }
  return released
}

export function celebrateSelfieSnap(list) {
  if (!Array.isArray(list)) return []
  const namesOut = []
  for (const v of list) {
    if (v.state !== 'photo') continue
    v.cheer = Math.max(v.cheer || 0, 1.9)
    if (!v.photoGreeted) {
      adjustVisitorMood(v, 4)
      v.photoGreeted = true
    }
    namesOut.push(v.name)
  }
  return namesOut
}

function updateSelfieGathering(list, s, selfie, player) {
  const pose = selfie?.pose
  if (!pose || !player) {
    releaseSelfieVisitors(list)
    return
  }
  const inLens = (v) =>
    isPointInCameraLens(pose, {
      x: v.x,
      y: elevation(s.island, v.x, v.z) + 0.85,
      z: v.z,
    })

  // Release far-away visitors who are no longer inside the rotated selfie lens.
  for (const v of list) {
    if (v.state !== 'photo') continue
    if (!inLens(v) && dist(v, player) > 3.6) {
      v.state = 'idle'
      v.photoSpot = null
      v.photoReady = false
      v.photoPose = ''
      v.photoUnreachable = false
      v.photoGreeted = false
      v.route = []
      v.moving = false
      v.speed = 0
      v.timer = 0.7
    }
  }

  const current = list.filter((v) => v.state === 'photo')
  const candidates = list.filter((v) => v.state !== 'photo' && canJoinSelfie(v) && inLens(v))
  candidates.sort((a, b) => dist(a, player) - dist(b, player))

  for (const v of candidates) {
    if (current.length >= MAX_SELFIE_GUESTS) break
    if (v.activity) dismountVisitor(v, s)
    v.state = 'photo'
    v.targetItem = null
    v.route = []
    v.photoSpot = null
    v.photoReady = false
    v.photoUnreachable = false
    v.photoGreeted = false
    v.photoPose = poseForVisitor(v)
    v.cheer = Math.max(v.cheer || 0, 1.2)
    current.push(v)
  }

  if (!current.length) return
  const slots = pickSelfieSlots(s, player, pose, Math.max(current.length, 2))
  if (!slots.length) return

  // Sticky slot matching: visitors who already hold a valid slot near the current
  // camera framing keep it so newcomers never bump posing friends into musical chairs.
  const freeSlots = slots.map((slot) => ({ ...slot }))
  const needsSlot = []
  for (const v of current) {
    if (v.photoSpot && !v.photoUnreachable) {
      let bestIdx = -1,
        bestD = 0.65
      for (let i = 0; i < freeSlots.length; i++) {
        const d = dist(v.photoSpot, freeSlots[i])
        if (d < bestD) {
          bestD = d
          bestIdx = i
        }
      }
      if (bestIdx >= 0) {
        freeSlots.splice(bestIdx, 1)
        if (!v.photoPose) v.photoPose = poseForVisitor(v)
        continue
      }
    }
    needsSlot.push(v)
  }

  // Greedily match unassigned visitors to their nearest open flanking slot so they never
  // cross in front of the player when an open slot is already right on their side.
  for (const v of needsSlot) {
    let bestIdx = 0
    let bestD = Infinity
    for (let i = 0; i < freeSlots.length; i++) {
      const d = dist(v, freeSlots[i])
      if (d < bestD) {
        bestD = d
        bestIdx = i
      }
    }
    const slot = freeSlots.length ? freeSlots.splice(bestIdx, 1)[0] : slots[0]
    if (!v.photoPose) v.photoPose = poseForVisitor(v)
    v.photoSpot = { x: slot.x, z: slot.z }
    v.photoReady = false
    v.photoUnreachable = false
    if (dist(v, slot) <= 2.8 && clearLine(s, v, slot)) {
      v.route = []
    } else {
      const path = findPath(s, v, slot, 950)
      const end = path.length ? path[path.length - 1] : v
      if (dist(end, slot) <= 2.6) {
        v.route = path
      } else {
        v.route = []
        v.photoSpot = { x: v.x, z: v.z }
        v.photoUnreachable = true
      }
    }
  }
}

function separateWalkingVisitors(list, s, player) {
  const walkers = list.filter((v) => !v.activity && v.state !== 'party' && !(v.state === 'photo' && v.photoReady))
  for (let i = 0; i < walkers.length; i++) {
    for (let j = i + 1; j < walkers.length; j++) {
      const a = walkers[i],
        b = walkers[j]
      const dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz)
      if (d >= SEP_GAP) continue
      const ang = d > 1e-4 ? Math.atan2(dz, dx) : (i * 2.3 + j) * 1.1
      const push = (SEP_GAP - d) * 0.45
      const ax = a.x - Math.cos(ang) * push,
        az = a.z - Math.sin(ang) * push
      const bx = b.x + Math.cos(ang) * push,
        bz = b.z + Math.sin(ang) * push
      if (openTile(s, round(ax), round(az))) {
        a.x = ax
        a.z = az
      }
      if (openTile(s, round(bx), round(bz))) {
        b.x = bx
        b.z = bz
      }
    }
    if (player) {
      const a = walkers[i]
      const dx = a.x - player.x,
        dz = a.z - player.z,
        d = Math.hypot(dx, dz)
      if (d < 0.68) {
        const ang = d > 1e-4 ? Math.atan2(dz, dx) : 0
        const nx = a.x + Math.cos(ang) * (0.68 - d) * 0.6
        const nz = a.z + Math.sin(ang) * (0.68 - d) * 0.6
        if (openTile(s, round(nx), round(nz))) {
          a.x = nx
          a.z = nz
        }
      }
    }
  }
}

export function stepVisitors(list, s, dt, ctx = {}) {
  if (!list.length) return false
  const rides = ctx.rides
  const playerAct = ctx.playerActivity
  const selfie = ctx.selfie || null
  const steppedRides = new Set()
  let removed = false

  updateSelfieGathering(list, s, selfie, ctx.player)

  for (let i = list.length - 1; i >= 0; i--) {
    const v = list[i]
    if (v.state === 'party') continue
    v.joy = Math.max(0, v.joy - dt)
    v.wave = Math.max(0, v.wave - dt)
    v.cheer = Math.max(0, v.cheer - dt)
    if (v.transition) {
      v.transition.elapsed += dt
      if (v.transition.elapsed >= v.transition.duration) v.transition = null
    }
    const isChatting = ctx.chattingId === v.id

    // 0. Gathering & posing beside player for a front-camera group selfie
    if (v.state === 'photo' && selfie?.pose) {
      if (v.transition) {
        v.moving = false
        v.speed = 0
        continue
      }
      const spot = v.photoSpot
      const camPos = selfie.pose
      if (spot && !v.photoUnreachable) {
        if (v.route.length && !openTile(s, v.route[0].x, v.route[0].z)) {
          v.route = findPath(s, v, spot, 700)
        }
        const wp = v.route.length ? v.route[0] : spot
        let dx = wp.x - v.x,
          dz = wp.z - v.z
        const d = Math.hypot(dx, dz)
        if (v.route.length || d > 0.16) {
          // Gently sidestep around the player if walking directly across them.
          if (ctx.player && d > 0.2) {
            const px = ctx.player.x - v.x,
              pz = ctx.player.z - v.z,
              pd = Math.hypot(px, pz)
            if (pd > 0.01 && pd < 0.9 && (px * dx + pz * dz) / (pd * d) > 0.65) {
              const sideSign = px * dz - pz * dx >= 0 ? 1 : -1
              dx += (-pz / pd) * sideSign * 0.9
              dz += (px / pd) * sideSign * 0.9
            }
          }
          const mLen = Math.hypot(dx, dz) || 1
          const step = Math.min(d, SELFIE_SPEED * dt)
          if (d > 1e-4) {
            v.x += (dx / mLen) * step
            v.z += (dz / mLen) * step
            const targetAng = Math.atan2(dx, dz)
            const dAng = Math.atan2(Math.sin(targetAng - v.angle), Math.cos(targetAng - v.angle))
            v.angle += dAng * Math.min(1, dt * 12)
          }
          v.moving = true
          v.speed = SELFIE_SPEED
          v.photoReady = false
          if (v.route.length && d <= step + 0.08) {
            v.x = wp.x
            v.z = wp.z
            v.route.shift()
          }
          continue
        }
        v.x = spot.x
        v.z = spot.z
      }
      v.moving = false
      v.speed = 0
      v.photoReady = true
      const faceAng = Math.atan2(camPos.cx - v.x, camPos.cz - v.z)
      const dAng = Math.atan2(Math.sin(faceAng - v.angle), Math.cos(faceAng - v.angle))
      v.angle += dAng * Math.min(1, dt * 11)
      continue
    }

    // 1. Greeting / active conversation pause: face player & stay put
    if (v.state === 'greet' || (isChatting && !v.activity && v.state !== 'leaving')) {
      v.state = 'greet'
      v.moving = false
      v.speed = 0
      v.route = []
      if (ctx.player) {
        const targetAng = Math.atan2(ctx.player.x - v.x, ctx.player.z - v.z)
        const dAng = Math.atan2(Math.sin(targetAng - v.angle), Math.cos(targetAng - v.angle))
        v.angle += dAng * Math.min(1, dt * 10)
      }
      if (isChatting) {
        v.timer = Math.max(v.timer, 0.8)
      } else {
        v.timer -= dt
        if (v.timer <= 0) {
          v.state = 'idle'
          v.timer = 0.8
        }
      }
      continue
    }

    // 2. Playing on a facility or sitting on furniture
    if (v.state === 'play' && v.activity) {
      const o = s.island.items[key(v.activity.x, v.activity.z)]
      if (!o || o.id !== v.activity.id) {
        dismountVisitor(v, s)
        continue
      }
      // Playing on facilities naturally lifts a visitor's mood (even faster on favorites!).
      const moodGain = v.favorites.includes(o.id) ? 1.8 : 0.9
      v.mood = clamp((v.mood ?? 60) + dt * moodGain, 20, 96)
      const rKey = 'island:' + o.x + ',' + o.z
      const playerOnSame =
        !!playerAct && playerAct.area === 'island' && playerAct.x === o.x && playerAct.z === o.z
      if (playerOnSame) {
        // Lock to player's master ride phase when sharing carousel/Ferris wheel/teacups!
        if (v.activity.mount) {
          v.activity.mount.elapsed += dt
          if (v.activity.mount.elapsed >= v.activity.mount.duration) v.activity.mount = null
        }
        v.activity.phase = playerAct.phase
        v.activity.age += dt
      } else if (o.id !== 'slide' && rides && steppedRides.has(rKey)) {
        // Another visitor already stepped this shared ride's phase this frame
        if (v.activity.mount) {
          v.activity.mount.elapsed += dt
          if (v.activity.mount.elapsed >= v.activity.mount.duration) v.activity.mount = null
        }
        v.activity.phase = rides.get(rKey) ?? v.activity.phase
        v.activity.age += dt
      } else {
        stepActivityPhase(v.activity, dt)
        if (o.id !== 'slide' && rides) {
          rides.set(rKey, v.activity.phase)
          steppedRides.add(rKey)
        }
      }
      const pose = activityPose(v.activity, o)
      if (pose) {
        v.x = pose.x
        v.z = pose.z
        v.angle = pose.angle
        if (pose.done) {
          // Slide finished: hop safely onto chute landing!
          const land = localToWorld(o, 0, 1.45)
          v.activity = null
          const safe = openTile(s, round(land.x), round(land.z)) ? land : nearestOpenTile(s, land)
          v.x = safe.x
          v.z = safe.z
          v.state = 'admire'
          v.cheer = 1.6
          v.timer = 1.6
          continue
        }
      }
      v.timer -= dt
      if (v.timer <= 0) dismountVisitor(v, s)
      continue
    }

    // 3. Admiring a facility / landmark
    if (v.state === 'admire') {
      v.moving = false
      v.speed = 0
      v.mood = clamp((v.mood ?? 60) + dt * 0.45, 20, 88)
      v.timer -= dt
      if (v.timer <= 0) {
        v.state = 'idle'
        v.timer = 0.6
      }
      continue
    }

    // 4. Walking (to an attraction, strolling, or leaving via town gate)
    if (v.state === 'walk' || v.state === 'leaving') {
      if (v.state === 'leaving') {
        v.timer -= dt
        const atBorder = v.x <= 1.6 || v.x >= s.island.w - 2.6 || v.z <= 1.6
        if (atBorder || v.timer <= 0 || !v.route.length) {
          list.splice(i, 1)
          removed = true
          continue
        }
      }
      if (!v.route.length) {
        v.moving = false
        v.speed = 0
        if (v.targetItem) {
          const o = s.island.items[key(v.targetItem.x, v.targetItem.z)]
          v.targetItem = null
          if (o) {
            boardAttraction(v, o, list, s, ctx)
            continue
          }
        }
        v.state = 'idle'
        v.timer = 2.0 + (ctx.random?.() ?? Math.random()) * 2.2
        continue
      }
      const next = v.route[0]
      if (!openTile(s, next.x, next.z)) {
        // Obstacle placed in visitor's path — re-route cleanly
        v.route = []
        v.moving = false
        v.speed = 0
        if (v.state === 'leaving') {
          const gate = GATE_SPAWNS.reduce((best, g) => (dist(v, g) < dist(v, best) ? g : best), GATE_SPAWNS[0])
          v.route = findPath(s, v, gate, 900)
        } else {
          v.state = 'idle'
          v.timer = 0.5
        }
        continue
      }
      const dx = next.x - v.x,
        dz = next.z - v.z,
        d = Math.hypot(dx, dz)
      const step = Math.min(d, VISITOR_SPEED * dt)
      if (d > 1e-4) {
        v.x += (dx / d) * step
        v.z += (dz / d) * step
        const targetAng = Math.atan2(dx, dz)
        const dAng = Math.atan2(Math.sin(targetAng - v.angle), Math.cos(targetAng - v.angle))
        v.angle += dAng * Math.min(1, dt * 11)
      }
      v.moving = true
      v.speed = VISITOR_SPEED
      if (d <= step + 0.05) {
        v.x = next.x
        v.z = next.z
        v.route.shift()
      }
      continue
    }

    // 5. Idle — pick next facility or stroll spot
    v.moving = false
    v.speed = 0
    if (!openTile(s, round(v.x), round(v.z))) {
      const safe = nearestOpenTile(s, v)
      v.x = safe.x
      v.z = safe.z
    }
    v.timer -= dt
    if (v.timer <= 0) chooseNextAction(v, list, s, ctx)
  }

  separateWalkingVisitors(list, s, ctx.player)
  return removed
}

export function nearestVisitor(list, player, range = 2.15) {
  let best = null,
    d = range
  for (const v of list) {
    if (v.state === 'leaving' || v.state === 'party') continue
    const n = dist(v, player)
    if (n <= d) {
      best = v
      d = n
    }
  }
  return best
}

export function visitorStatusText(v) {
  if (!v) return ''
  if (v.state === 'party') return '正在参加茶话会'
  if (v.state === 'leaving') return '准备回城啦'
  if (v.state === 'photo') return '正在和你一起自拍合影'
  if (v.state === 'greet') return '正在和你打招呼'
  if (v.state === 'play' && v.activity) {
    const label = names[v.activity.id] || '设施'
    if (v.activity.id === 'swing') return '正在荡' + label
    if (v.activity.id === 'slide') return '正在滑' + label
    if (v.activity.id === 'trampoline') return '正在蹦' + label
    if (v.activity.id === 'seesaw') return '正在玩' + label
    if (v.activity.id === 'springHorse') return '正在骑' + label
    return '正在体验' + label
  }
  if (v.state === 'admire' && v.lastSpot) return '正在欣赏风景'
  if (v.state === 'walk' && v.targetItem) return '正前往' + (names[v.targetItem.id] || '设施')
  return '正在园中散步'
}

export function moodTier(mood = 60) {
  const m = Math.round(clamp(mood, 0, 100))
  if (m >= 88) return { level: 4, label: '开心极了', tone: 'bliss' }
  if (m >= VISITOR_MOOD_GIFT) return { level: 3, label: '心情超好', tone: 'happy' }
  if (m >= 55) return { level: 2, label: '兴致勃勃', tone: 'warm' }
  if (m >= 35) return { level: 1, label: '悠闲自在', tone: 'calm' }
  return { level: 0, label: '有点安静', tone: 'quiet' }
}

export function isVisitorHappy(v) {
  return (v?.mood ?? 0) >= VISITOR_MOOD_GIFT
}

export function adjustVisitorMood(v, delta) {
  if (!v) return 0
  v.mood = Math.round(clamp((v.mood ?? 60) + delta, 20, 100))
  return v.mood
}

export function isFavoriteGift(v, itemName) {
  return !!v && Array.isArray(v.giftLikes) && v.giftLikes.includes(itemName)
}

export function pickVisitorGift(v, random = Math.random, excludeName = '') {
  const raw = v?.giftPool?.length ? v.giftPool : [{ name: '苹果', n: 1 }]
  const filtered = excludeName ? raw.filter((item) => item.name !== excludeName) : raw
  const pool = filtered.length ? filtered : raw
  const pick = pool[Math.floor(random() * pool.length)]
  return { name: pick.name, n: pick.n || 1 }
}

export function visitorGreeting(v, attraction, firstToday = false) {
  const favBuilt = v.favorites.find((id) => facilities[id])
  let line = v.lines[v.lineIdx++ % v.lines.length]
  if (attraction.facilityCount >= 6 && v.lineIdx % 3 === 0) {
    line = `这里已经有 ${attraction.facilityCount} 座游乐设施啦，简直是海滨小城最热闹的乐园！`
  } else if (attraction.facilityCount === 0 && v.lineIdx === 1) {
    line = `听说这里正准备建游乐场呢，如果放上${names[favBuilt] || '游乐设施'}，大家一定会慕名而来！`
  }
  return firstToday ? `${v.name}：「${line}」（收到纪念小费 +${VISITOR_TIP} 柚币）` : `${v.name}：「${line}」`
}

export function visitorDialogue(v, opts = {}) {
  const {
    attraction = { facilityCount: 0, tier: '静谧海湾' },
    placedIds = null,
    season = '春',
    weatherName = '晴朗',
    topic = 'greet',
    giftGiven = '',
    giftLiked = false,
    returnGift = null,
  } = opts
  if (topic === 'receiveGift') {
    const base = giftLiked
      ? `哇！！竟然是${giftGiven}！我平时最喜欢${v.giftHint || '这个'}了，谢谢你专门送给我，今天真是太幸福啦！`
      : `这是送给我的${giftGiven}吗？好贴心呀，谢谢你！我会把这份来自海风小岛的心意好好收起来～`
    if (returnGift) {
      return `${base} 我现在心情好极了，这份 ${returnGift.name} ×${returnGift.n} 请你一定要收下！`
    }
    return base
  }
  if (topic === 'giveGift' && returnGift) {
    return `今天在你岛上玩得太开心啦！这件 ${returnGift.name} ×${returnGift.n} 是我准备的小礼物，送给你当回礼哦～`
  }
  if (topic === 'chat') {
    const favBuilt = placedIds ? v.favorites.find((id) => placedIds.has(id)) : null
    const favWish = placedIds ? v.favorites.find((id) => !placedIds.has(id)) : v.favorites[0]
    const pool = [
      ...v.lines,
      `今天岛上是${season}天的${weatherName}天气呢，吹着海风聊天真舒服！`,
      favBuilt
        ? `刚才看到岛上建了${names[favBuilt] || '我最爱的设施'}，待会儿我还要再去玩一圈呢！`
        : `要是岛上哪天摆上了${names[favWish] || '新的游乐设施'}，我一定第一时间跑来打卡！`,
      `偷偷告诉你，平时散步最让我开心的小礼物就是${v.giftHint || '小岛特产'}啦～`,
      isVisitorHappy(v)
        ? `现在这里已经是「${attraction.tier}」了，我今天心情特别好，随时都想把好运分享给你！`
        : `听说这里越来越有「${attraction.tier}」的气氛了，能和你聊聊天真好呀！`,
    ]
    const line = pool[v.chatIdx++ % pool.length]
    if (returnGift) {
      return `${line} 对了，和你聊完心情超好，这份 ${returnGift.name} ×${returnGift.n} 送给你！`
    }
    return line
  }
  // Greet topic
  const favBuilt = v.favorites.find((id) => facilities[id])
  let line = v.lines[v.lineIdx++ % v.lines.length]
  if (attraction.facilityCount >= 6 && v.lineIdx % 3 === 0) {
    line = `这里已经有 ${attraction.facilityCount} 座游乐设施啦，简直是海滨小城最热闹的乐园！`
  } else if (attraction.facilityCount === 0 && v.lineIdx === 1) {
    line = `听说这里正准备建游乐场呢，如果放上${names[favBuilt] || '游乐设施'}，大家一定会慕名而来！`
  }
  if (returnGift) {
    return `${line} 今天心情实在太好了，顺手带了份 ${returnGift.name} ×${returnGift.n} 送给你，收下吧！`
  }
  return line
}
