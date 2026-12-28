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

export const MAX_VISITORS = 5
export const VISITOR_TIP = 15
export const VISITOR_MOOD_GIFT = 75
export const VISITOR_MAX_AFFINITY = 10
export const VISITOR_ARRIVAL_FIRST = 6
export const VISITOR_ARRIVAL_INTERVAL = 14
export const VISITOR_STAY_MIN = 90
export const VISITOR_STAY_MAX = 125
export const VISITOR_INTERACT_EXTEND = 22
export const VISITOR_QUIET_MIN = 65
export const VISITOR_QUIET_MAX = 95
export const FACILITY_GRACE_SECONDS = 9
export const RIDE_BOARD_COOLDOWN = 7
export const VISITOR_NAMETAG_RANGE = 5.5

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
    giftLikes: ['草莓', '蜜桃', '草莓蛋糕', '蜜桃挞', '草莓果酱', '蜜桃果酱'],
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
    giftLikes: ['珍珠', '蓝闪蝶', '小丑鱼', '星砂', '香煎鱼排'],
    giftHint: '海边珍宝和彩蝶',
    giftPool: [
      { name: '星砂', n: 1 },
      { name: '琥珀', n: 1 },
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
    giftLikes: ['西瓜', '柑橘', '向日葵', '夏·海风冰茶', '柑橘果酱'],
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
    giftLikes: ['松果', '苹果', '蘑菇', '麦香暖茶', '苹果果酱', '田园蔬菜汤'],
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
    giftLikes: ['星砂', '南瓜', '胡萝卜', '胡萝卜蛋糕', '南瓜浓汤'],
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
    giftLikes: ['柑橘', '柠檬蝶', '柑橘果茶', '西瓜冰碗', '柑橘果酱', '西瓜果酱', '缤纷水果沙拉'],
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
    giftLikes: ['雏菊清茶', '白雏菊', '锦鲤', '蓝莓花果茶', '葡萄果酱'],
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
    giftLikes: ['苹果热茶', '苹果派', '南瓜饼', '蜜桃甜茶', '蓝莓果酱', '玉米浓汤'],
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
    giftLikes: ['星砂', '萤火虫', '蓝莓', '蓝莓花果茶', '蓝莓果酱'],
    giftHint: '闪亮星砂和蓝莓',
    giftPool: [
      { name: '星砂', n: 1 },
      { name: '琥珀', n: 1 },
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
    giftLikes: ['海鲈鱼', '小丑鱼', '西瓜', '玉米', '番茄鱼汤', '香煎鱼排'],
    giftHint: '新鲜海鱼和夏日蔬果',
    giftPool: [
      { name: '星砂', n: 1 },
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
    giftLikes: ['小麦', '草莓', '苹果派', '胡萝卜蛋糕', '草莓果酱', '蜜桃果酱', '苹果果酱'],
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
    giftLikes: ['蜜桃', '葡萄', '向日葵', '葡萄冷萃茶', '蜜桃果酱', '葡萄果酱'],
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
  if (count <= 1) return '海风小径'
  if (count <= 2) return '温馨街角'
  if (count <= 3) return '人气乐园'
  if (count <= 4) return '热闹嘉年华'
  return '梦幻海风游乐场'
}

function targetVisitorsForScore(score) {
  if (score < 0.5) return 0
  if (score < 2.2) return 1
  if (score < 4.8) return 2
  if (score < 7.8) return 3
  if (score < 11.2) return 4
  return MAX_VISITORS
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
  const targetCount = clamp(targetVisitorsForScore(score), 0, MAX_VISITORS)

  return {
    facilityCount,
    uniqueFacilities: facilityTypes.size,
    decorCount,
    score,
    targetCount,
    maxVisitors: MAX_VISITORS,
    rosterCount: VISITOR_ROSTER.length,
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

function canWalkStep(s, fromX, fromZ, toX, toZ) {
  const tx = round(toX),
    tz = round(toZ)
  if (!openTile(s, tx, tz)) return false
  const fx = round(fromX),
    fz = round(fromZ)
  if (fx === tx && fz === tz) return true
  if (!openTile(s, fx, fz)) return true
  return canStep(s.island, { x: fx, z: fz }, tx, tz)
}

function hasBodyClearance(s, x, z, r = 0.26) {
  const cx = round(x),
    cz = round(z)
  if (!openTile(s, cx, cz)) return false
  const baseLevel = levelAt(s.island, cx, cz)
  for (const [ox, oz] of [
    [r, 0],
    [-r, 0],
    [0, r],
    [0, -r],
  ]) {
    const nx = round(x + ox),
      nz = round(z + oz)
    if (nx === cx && nz === cz) continue
    if (!openTile(s, nx, nz) || Math.abs(levelAt(s.island, nx, nz) - baseLevel) > 1) return false
  }
  return true
}

function isNearItem(s, o, p, radius = 1.68) {
  if (!o) return false
  const a = s.island
  const pLevel = levelAt(a, round(p.x), round(p.z))
  for (const [tx, tz] of tiles(o)) {
    if (dist(p, { x: tx, z: tz }) <= radius && Math.abs(levelAt(a, tx, tz) - pLevel) <= 1) return true
  }
  return false
}

function occupiedBlockerTiles(list, excludeVisitor = null, player = null) {
  const blocked = new Set()
  if (list) {
    for (const other of list) {
      if (!other || other === excludeVisitor || other.activity || other.state === 'party') continue
      blocked.add(key(round(other.x), round(other.z)))
    }
  }
  if (player) blocked.add(key(round(player.x), round(player.z)))
  return blocked
}

function hasBlockerAt(p, list, excludeVisitor = null, player = null, radius = 0.72) {
  if (player && dist(player, p) < radius) return true
  if (list) {
    for (const other of list) {
      if (!other || other === excludeVisitor || other.activity || other.state === 'party') continue
      if (dist(other, p) < radius) return true
    }
  }
  return false
}

function edgeTileForItem(s, o, from, list = null, excludeVisitor = null, player = null) {
  const a = s.island
  const occupied = tiles(o)
  const seen = new Set()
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
      const k = key(x, z)
      if (seen.has(k) || !openTile(s, x, z)) continue
      seen.add(k)
      if (Math.abs(levelAt(a, x, z) - levelAt(a, tx, tz)) > 1) continue
      let score = from ? dist(from, { x, z }) : 0
      if (list || player) {
        if (hasBlockerAt({ x, z }, list, excludeVisitor, player, 0.85)) score += 6.5
        if (list) {
          for (const other of list) {
            if (!other || other === excludeVisitor || other.activity || other.state === 'party') continue
            const goal = other.route?.length ? other.route[other.route.length - 1] : null
            if (goal && goal.x === x && goal.z === z) score += 3.2
          }
        }
      }
      if (score < bestScore) {
        bestScore = score
        best = { x, z }
      }
    }
  }
  return best
}

// Fast bounded pathfinding on the outdoor island so visitors navigate smoothly
// around rivers, bridges, fences, houses, facilities, and optionally around
// standing crowds without blocking the frame.
function findPath(s, from, goal, maxExpansions = 950, avoid = null) {
  const a = s.island
  const start = nearestOpenTile(s, from, 4)
  const dest = nearestOpenTile(s, goal, 4)
  if (start.x === dest.x && start.z === dest.z) return []
  const dirs = [
    [0, 1, 1],
    [1, 0, 1],
    [-1, 0, 1],
    [0, -1, 1],
    [1, 1, 1.41],
    [-1, 1, 1.41],
    [1, -1, 1.41],
    [-1, -1, 1.41],
  ]
  const startKey = key(start.x, start.z)
  const destKey = key(dest.x, dest.z)

  if (!avoid || !avoid.size) {
    const queue = [{ x: start.x, z: start.z, prev: null }]
    const seen = new Set([startKey])
    let closest = queue[0]
    let closestD = dist(start, dest)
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

  // Cost-aware Dijkstra when avoiding tiles currently occupied by other visitors or the player.
  const open = [{ x: start.x, z: start.z, g: 0, f: dist(start, dest), prev: null }]
  const bestG = new Map([[startKey, 0]])
  const closed = new Set()
  let closest = open[0]
  let closestD = dist(start, dest)
  let expanded = 0

  while (open.length && expanded < maxExpansions) {
    let bestIdx = 0
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i
    }
    const cur = open.splice(bestIdx, 1)[0]
    const ck = key(cur.x, cur.z)
    if (closed.has(ck)) continue
    closed.add(ck)
    expanded++

    const d = dist(cur, dest)
    if (d < closestD) {
      closestD = d
      closest = cur
    }
    if (cur.x === dest.x && cur.z === dest.z) {
      closest = cur
      break
    }
    for (const [dx, dz, stepCost] of dirs) {
      const nx = cur.x + dx,
        nz = cur.z + dz
      const k = key(nx, nz)
      if (closed.has(k) || !openTile(s, nx, nz) || !canStep(a, cur, nx, nz)) continue
      if (dx && dz && (!openTile(s, nx, cur.z) || !openTile(s, cur.x, nz))) continue
      const penalty = k !== destKey && avoid.has(k) ? 7.5 : 0
      const ng = cur.g + stepCost + penalty
      if (ng < (bestG.get(k) ?? Infinity)) {
        bestG.set(k, ng)
        open.push({ x: nx, z: nz, g: ng, f: ng + dist({ x: nx, z: nz }, dest), prev: cur })
      }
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
    const oKey = key(o.x, o.z)
    if (blockedItems?.has(oKey)) continue
    if (v.avoidItemTimer > 0 && v.avoidItemKey === oKey && pool.length > 1) continue
    const cap = seatCapacity(o.id)
    const isRide = !!RIDE_META[o.id]
    const isPlayable = isFacility(o) || cap > 0
    const usedCount = cap > 0 ? occupiedSeats(list, o, playerActivity, v).size : 0
    if (cap > 0 && usedCount >= cap && !isFacility(o)) continue
    let w = isFacility(o) ? (isRide ? 5.5 : 4.2) : cap > 0 ? 1.8 : 1.4
    if (v.favorites.includes(o.id)) w *= 2.4
    // Spread visitors across attractions instead of crowding a single ride at once.
    if (usedCount > 0) w /= 1 + usedCount * 1.5
    // Prefer items not just visited
    if (v.lastSpot === oKey) w *= 0.25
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

function pickStrollSpot(s, v, random = Math.random, list = null, player = null) {
  const anchors = outdoorAttractions(s).map((o) => center(o))
  const anchor = anchors.length ? anchors[Math.floor(random() * anchors.length)] : { x: s.house.x, z: s.house.z + 4 }
  for (let i = 0; i < 14; i++) {
    const x = clamp(round(anchor.x + (random() * 2 - 1) * 6), 1, s.island.w - 2)
    const z = clamp(round(anchor.z + (random() * 2 - 1) * 6), 1, s.island.h - 4)
    if (openTile(s, x, z) && dist({ x, z }, v) > 1.5 && !hasBlockerAt({ x, z }, list, v, player, 0.85)) {
      return { x, z }
    }
  }
  return nearestOpenTile(s, { x: s.house.x, z: s.house.z + 4 })
}

// ── Spawning, Visit Rhythm & Population Synchronization ───────────────────────
const MAX_RECENT_VISITORS = Math.max(MAX_VISITORS, VISITOR_ROSTER.length - MAX_VISITORS)

export function createVisitorCycle() {
  return {
    phase: 'idle', // 'idle' (target=0) | 'visiting' (wave active) | 'quiet' (player alone time)
    cooldown: Infinity,
    gateCursor: -1,
    waveQuota: 0,
    waveSpawned: 0,
    quietLeft: 0,
    quietDuration: 0,
    lastTarget: 0,
    recentIds: [],
  }
}

export function rollVisitorStay(index = 0, random = Math.random, initial = false) {
  const span = VISITOR_STAY_MAX - VISITOR_STAY_MIN
  if (initial) {
    // Stagger initial visitors smoothly so they wind down and depart gradually
    // rather than everyone leaving on the exact same frame.
    const slot = (index % MAX_VISITORS) / MAX_VISITORS
    return Math.round((VISITOR_STAY_MIN + span * (0.12 + slot * 0.68 + random() * 0.2)) * 10) / 10
  }
  return Math.round((VISITOR_STAY_MIN + random() * span) * 10) / 10
}

export function rollVisitorQuiet(random = Math.random) {
  return Math.round((VISITOR_QUIET_MIN + random() * (VISITOR_QUIET_MAX - VISITOR_QUIET_MIN)) * 10) / 10
}

export function extendVisitorStay(v, minSeconds = VISITOR_INTERACT_EXTEND) {
  if (!v || v.state === 'leaving') return 0
  const cur = Number.isFinite(v.stayLeft) ? v.stayLeft : VISITOR_STAY_MIN
  v.stayLeft = Math.max(cur, minSeconds)
  return v.stayLeft
}

function recordRecentVisitor(cycle, id) {
  if (!cycle || !id) return
  if (!Array.isArray(cycle.recentIds)) cycle.recentIds = []
  const idx = cycle.recentIds.indexOf(id)
  if (idx >= 0) cycle.recentIds.splice(idx, 1)
  cycle.recentIds.push(id)
  while (cycle.recentIds.length > MAX_RECENT_VISITORS) cycle.recentIds.shift()
}

function ensureCycleFields(cycle, target, liveCount) {
  if (!cycle) return null
  if (!cycle.phase) {
    cycle.phase = target > 0 ? 'visiting' : 'idle'
    cycle.waveQuota = target
    cycle.waveSpawned = liveCount
    cycle.quietLeft = 0
    cycle.quietDuration = 0
    cycle.lastTarget = target
    if (!Array.isArray(cycle.recentIds)) cycle.recentIds = []
  }
  return cycle
}

export function visitorCycleStatus(list, s, cycle = null) {
  const attr = islandAttraction(s)
  const target = clamp(attr.targetCount, 0, MAX_VISITORS)
  const liveCount = list.filter((v) => v.state !== 'leaving').length
  const leavingCount = list.filter((v) => v.state === 'leaving').length
  if (target <= 0) {
    return {
      phase: 'idle',
      pending: 0,
      leavingCount,
      quietLeft: 0,
      quietDuration: 0,
    }
  }
  if (!cycle || !cycle.phase) {
    return {
      phase: 'visiting',
      pending: Math.max(0, target - liveCount),
      leavingCount,
      quietLeft: 0,
      quietDuration: 0,
    }
  }
  const phase = cycle.phase
  const pending =
    phase === 'visiting'
      ? Math.max(0, Math.min(target - liveCount, (cycle.waveQuota ?? target) - (cycle.waveSpawned ?? liveCount)))
      : 0
  return {
    phase,
    pending,
    leavingCount,
    quietLeft: phase === 'quiet' ? Math.max(0, Math.ceil(cycle.quietLeft || 0)) : 0,
    quietDuration: phase === 'quiet' ? Math.max(0, Math.ceil(cycle.quietDuration || 0)) : 0,
  }
}

function pickNextProfile(activeIds, activeNames, s, recentIds = null) {
  const placed = new Set(Object.values(s.island?.items || {}).map((o) => o?.id))
  const available = VISITOR_ROSTER.filter((p) => !activeIds.has(p.id) && !activeNames.has(p.name))
  if (!available.length) return null
  const dayOffset = Math.max(0, (s.journal?.day || 1) - 1)
  const rankOf = (p) => (VISITOR_ROSTER.indexOf(p) + dayOffset) % VISITOR_ROSTER.length
  const recentOrder = Array.isArray(recentIds) && recentIds.length ? recentIds : null
  // Rotate fresh visitors across waves while still prioritizing visitors whose
  // favorite facilities are currently built on the island!
  available.sort((a, b) => {
    const recA = recentOrder ? recentOrder.lastIndexOf(a.id) : -1
    const recB = recentOrder ? recentOrder.lastIndexOf(b.id) : -1
    const wasRecA = recA >= 0 ? 1 : 0
    const wasRecB = recB >= 0 ? 1 : 0
    if (wasRecA !== wasRecB) return wasRecA - wasRecB
    if (wasRecA && recA !== recB) return recA - recB
    const scoreA = a.favorites.reduce((acc, id, idx) => acc + (placed.has(id) ? 3 - idx : 0), 0)
    const scoreB = b.favorites.reduce((acc, id, idx) => acc + (placed.has(id) ? 3 - idx : 0), 0)
    if (scoreB !== scoreA) return scoreB - scoreA
    return rankOf(a) - rankOf(b)
  })
  return available[0]
}

function pickSpawnSpot(s, index, initial, list = null) {
  if (initial) {
    const attractions = outdoorAttractions(s)
    if (attractions.length) {
      const target = attractions[index % attractions.length]
      const edge = edgeTileForItem(s, target, null, list)
      if (edge) return edge
    }
    const offsetX = ((index % 3) - 1) * 2
    const offsetZ = 3 + Math.floor(index / 3) * 2
    return nearestOpenTile(s, { x: s.house.x + offsetX, z: s.house.z + offsetZ })
  }
  const gate = GATE_SPAWNS[index % GATE_SPAWNS.length]
  return nearestOpenTile(s, gate, 6)
}

function createVisitor(profile, spot, index, s = null, initial = true, random = Math.random) {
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
    timer: initial ? 1.5 + (index % 5) * 1.8 : 0.45,
    stayLeft: rollVisitorStay(index, random, initial),
    leaveReason: '',
    leaveGate: null,
    justArrived: !initial,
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
    progressX: spot.x,
    progressZ: spot.z,
    bestGoalDist: Infinity,
    wpTime: 0,
    walkTime: 0,
    photoBestDist: Infinity,
    photoWalkTime: 0,
    steerSide: 1,
    steerTimer: 0,
    stuckTime: 0,
    stuckCount: 0,
    yieldTimer: 0,
    avoidItemKey: '',
    avoidItemTimer: 0,
  }
}

export function spawnNextVisitor(list, s, { initial = false, gateIndex = null, recentIds = null, random = Math.random } = {}) {
  const liveCount = list.filter((v) => v.state !== 'leaving').length
  if (liveCount >= MAX_VISITORS) return null
  const activeIds = new Set(list.map((v) => v.id))
  const activeNames = new Set(list.map((v) => v.name))
  const profile = pickNextProfile(activeIds, activeNames, s, recentIds)
  if (!profile) return null
  const idx = gateIndex ?? list.length
  const spot = pickSpawnSpot(s, idx, initial, list)
  const v = createVisitor(profile, spot, idx, s, initial, random)
  list.push(v)
  return v
}

export function sendVisitorHome(v, s, reason = 'done', list = null, player = null) {
  if (!v || v.state === 'leaving') return false
  if (v.activity) dismountVisitor(v, s)
  v.state = 'leaving'
  v.leaveReason = reason
  v.targetItem = null
  v.photoSpot = null
  v.photoReady = false
  v.photoPose = ''
  v.photoUnreachable = false
  v.photoPoseKey = ''
  v.wave = Math.max(v.wave || 0, 2.2)
  v.timer = 34 // generous safety cap so departing visitors always walk out to the town gate cleanly
  v.stuckTime = 0
  v.stuckCount = 0
  v.wpTime = 0
  v.walkTime = 0
  const gate = GATE_SPAWNS.reduce((best, g) => (dist(v, g) < dist(v, best) ? g : best), GATE_SPAWNS[0])
  v.leaveGate = gate
  const avoid = list || player ? occupiedBlockerTiles(list, v, player) : null
  v.route = findPath(s, v, gate, 2200, avoid)
  v.bestGoalDist = v.route.length ? v.route.length + dist(v, v.route[0]) : 0
  return true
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
      rideCenter: isFacility(o) ? center(o) : null,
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
      fromRideBlend: curPose.rideBlend,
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

// Reconcile the live visitor list with the island's current facility attraction count
// while respecting the natural visiting wave and player alone-time (quiet) cadence.
export function syncVisitors(list, s, { initial = false, gradual = !initial, cycle = null, wake = false, random = Math.random } = {}) {
  const attr = islandAttraction(s)
  const target = clamp(attr.targetCount, 0, MAX_VISITORS)
  const added = []
  const leaving = []

  const sendExcessHome = () => {
    const active = list.filter((v) => v.state !== 'leaving' && v.state !== 'party')
    while (active.length > target) {
      const v = active.pop()
      if (!v) break
      sendVisitorHome(v, s, 'excess', list)
      leaving.push(v)
    }
  }

  if (!cycle) {
    // Legacy / direct sync without visit-cycle scheduling.
    const staying = list.filter((v) => v.state !== 'leaving')
    if (staying.length < target) {
      for (const v of list) {
        if (staying.length >= target) break
        if (v.state === 'leaving' && v.leaveReason !== 'done') {
          v.state = 'idle'
          v.leaveReason = ''
          v.leaveGate = null
          v.route = []
          v.timer = 0.8
          v.stuckTime = 0
          v.stuckCount = 0
          staying.push(v)
        }
      }
    }
    if (!gradual) {
      while (list.filter((v) => v.state !== 'leaving').length < target) {
        const v = spawnNextVisitor(list, s, { initial, random })
        if (!v) break
        added.push(v)
      }
    }
    sendExcessHome()
    const liveCount = list.filter((v) => v.state !== 'leaving').length
    return {
      attraction: attr,
      added,
      leaving,
      pending: Math.max(0, target - liveCount),
    }
  }

  // Cycle-aware sync: preserves quiet alone-time and wave caps across ordinary
  // island updates (crops maturing, doors, farming), while waking up promptly
  // whenever new facilities increase island attraction.
  if (target <= 0) {
    sendExcessHome()
    cycle.phase = 'idle'
    cycle.cooldown = Infinity
    cycle.waveQuota = 0
    cycle.waveSpawned = 0
    cycle.quietLeft = 0
    cycle.quietDuration = 0
    cycle.lastTarget = 0
    return { attraction: attr, added, leaving, pending: 0 }
  }

  if (initial) {
    cycle.phase = 'visiting'
    cycle.quietLeft = 0
    cycle.quietDuration = 0
    cycle.lastTarget = target
    if (!gradual) {
      while (list.filter((v) => v.state !== 'leaving').length < target) {
        const v = spawnNextVisitor(list, s, { initial: true, recentIds: cycle.recentIds, random })
        if (!v) break
        recordRecentVisitor(cycle, v.id)
        added.push(v)
      }
    }
    const liveCount = list.filter((v) => v.state !== 'leaving').length
    cycle.waveQuota = target
    cycle.waveSpawned = liveCount
    cycle.cooldown = liveCount < target ? VISITOR_ARRIVAL_FIRST : Infinity
    return {
      attraction: attr,
      added,
      leaving,
      pending: Math.max(0, target - liveCount),
    }
  }

  const prevTarget = cycle.lastTarget ?? 0
  const targetGrew = target > prevTarget
  const targetShrank = target < prevTarget
  cycle.lastTarget = target

  if (targetShrank) {
    sendExcessHome()
    const remainingLive = list.filter((v) => v.state !== 'leaving').length
    cycle.waveQuota = Math.min(cycle.waveQuota ?? target, target)
    cycle.waveSpawned = Math.min(Math.max(cycle.waveSpawned ?? remainingLive, remainingLive), cycle.waveQuota)
    if (cycle.phase === 'visiting' && cycle.waveSpawned >= cycle.waveQuota) {
      cycle.cooldown = Infinity
    }
  }

  const liveNow = list.filter((v) => v.state !== 'leaving')
  const shouldWake = targetGrew || wake

  if (cycle.phase === 'idle') {
    cycle.phase = 'visiting'
    cycle.quietLeft = 0
    cycle.quietDuration = 0
    cycle.waveQuota = target
    cycle.waveSpawned = liveNow.length
    if (!gradual) {
      while (list.filter((v) => v.state !== 'leaving').length < target) {
        const v = spawnNextVisitor(list, s, { initial: false, recentIds: cycle.recentIds, random })
        if (!v) break
        recordRecentVisitor(cycle, v.id)
        cycle.waveSpawned++
        added.push(v)
      }
    }
  } else if (cycle.phase === 'quiet') {
    if (shouldWake) {
      // Newly built attractions excite town visitors out of the quiet interval.
      cycle.phase = 'visiting'
      cycle.quietLeft = 0
      cycle.quietDuration = 0
      cycle.waveQuota = target
      cycle.waveSpawned = liveNow.length
      if (!gradual) {
        while (list.filter((v) => v.state !== 'leaving').length < target) {
          const v = spawnNextVisitor(list, s, { initial: false, recentIds: cycle.recentIds, random })
          if (!v) break
          recordRecentVisitor(cycle, v.id)
          cycle.waveSpawned++
          added.push(v)
        }
      }
    } else {
      // Keep the player's peaceful alone time undisturbed.
      cycle.cooldown = Infinity
    }
  } else if (cycle.phase === 'visiting') {
    if (shouldWake) {
      // Invite back any visitors who were only leaving due to temporary demolition (never those done visiting).
      const staying = list.filter((v) => v.state !== 'leaving')
      let recalled = 0
      if (staying.length < target) {
        for (const v of list) {
          if (staying.length >= target) break
          if (v.state === 'leaving' && v.leaveReason === 'excess') {
            v.state = 'idle'
            v.leaveReason = ''
            v.leaveGate = null
            v.route = []
            v.timer = 0.8
            v.stuckTime = 0
            v.stuckCount = 0
            extendVisitorStay(v, Math.round(VISITOR_STAY_MIN * 0.65))
            staying.push(v)
            recalled++
          }
        }
      }
      cycle.waveSpawned = Math.max((cycle.waveSpawned ?? 0) + recalled, staying.length)
      const room = Math.max(0, target - staying.length)
      const extraNeeded = wake ? room : Math.min(room, Math.max(0, target - prevTarget))
      cycle.waveQuota = Math.max(cycle.waveQuota ?? 0, cycle.waveSpawned + extraNeeded)
      // Current visitors linger a little longer to enjoy brand-new attractions.
      for (const v of staying) extendVisitorStay(v, Math.round(VISITOR_STAY_MIN * 0.65))
      if (!gradual) {
        while (
          list.filter((v) => v.state !== 'leaving').length < target &&
          cycle.waveSpawned < cycle.waveQuota
        ) {
          const v = spawnNextVisitor(list, s, { initial: false, recentIds: cycle.recentIds, random })
          if (!v) break
          recordRecentVisitor(cycle, v.id)
          cycle.waveSpawned++
          added.push(v)
        }
      }
    }
  }

  const status = visitorCycleStatus(list, s, cycle)
  if (status.pending > 0) {
    if (!Number.isFinite(cycle.cooldown) || cycle.cooldown < 0) cycle.cooldown = VISITOR_ARRIVAL_FIRST
  } else {
    cycle.cooldown = Infinity
  }

  return {
    attraction: attr,
    added,
    leaving,
    pending: status.pending,
  }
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
  const oKey = key(o.x, o.z)
  if (ctx.blockedItems?.has(oKey)) {
    v.state = 'idle'
    v.timer = 0.6
    return
  }
  const nowElapsed = ctx.elapsed ?? 0
  const inGrace = (ctx.facilityGrace?.get(oKey) ?? -Infinity) > nowElapsed
  const cap = seatCapacity(o.id)
  const lastBoard = ctx.rideBoardedAt?.get(oKey)
  const boardCooling = cap > 1 && lastBoard !== undefined && nowElapsed - lastBoard < RIDE_BOARD_COOLDOWN
  const freeSeat = inGrace || boardCooling ? -1 : findFreeSeat(list, o, ctx.playerActivity, v)
  if (freeSeat >= 0) {
    const rKey = 'island:' + o.x + ',' + o.z
    const startPhase = o.id === 'trampoline' ? 0 : ctx.rides?.get(rKey) || 0
    const exit = openTile(s, round(v.x), round(v.z))
      ? { x: v.x, z: v.z }
      : edgeTileForItem(s, o, v, list, v, ctx.player) || nearestOpenTile(s, v)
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
    ctx.rideBoardedAt?.set(oKey, nowElapsed)
    const pose = activityPose(v.activity, o)
    if (pose) {
      v.x = pose.x
      v.z = pose.z
      v.angle = pose.angle
    }
    v.state = 'play'
    v.moving = false
    v.speed = 0
    v.stuckTime = 0
    v.stuckCount = 0
    v.lastSpot = oKey
    v.timer = o.id === 'slide' ? cfg.mountDuration + RIDE_SPEC.slide.duration + 0.2 : 9 + (ctx.random?.() ?? Math.random()) * 7
    return
  }
  // Full ride, newly-built grace window, boarding cooldown, or admire-only facility: admire happily!
  const c = center(o)
  v.angle = Math.atan2(c.x - v.x, c.z - v.z)
  v.state = 'admire'
  v.moving = false
  v.speed = 0
  v.stuckTime = 0
  v.stuckCount = 0
  v.cheer = 2.4
  v.lastSpot = oKey
  v.timer = 4.5 + (ctx.random?.() ?? Math.random()) * 3.5
}

function chooseNextAction(v, list, s, ctx) {
  const random = ctx.random || Math.random
  const attractChance = v.justArrived ? 0.55 : 0.72
  v.justArrived = false
  const wantsAttraction = random() < attractChance
  const attr = wantsAttraction ? pickAttraction(v, list, s, ctx.playerActivity, random, ctx.blockedItems) : null
  const avoid = occupiedBlockerTiles(list, v, ctx.player)
  if (attr) {
    const edge = edgeTileForItem(s, attr, v, list, v, ctx.player)
    if (edge) {
      v.targetItem = { x: attr.x, z: attr.z, id: attr.id }
      v.route = findPath(s, v, edge, 950, avoid)
      v.state = 'walk'
      v.progressX = v.x
      v.progressZ = v.z
      v.bestGoalDist = v.route.length ? v.route.length + dist(v, v.route[0]) : 0
      v.wpTime = 0
      v.walkTime = 0
      v.stuckTime = 0
      v.stuckCount = 0
      if (!v.route.length && (dist(v, edge) < 0.65 || isNearItem(s, attr, v))) {
        boardAttraction(v, attr, list, s, ctx)
      }
      return
    }
  }
  const stroll = pickStrollSpot(s, v, random, list, ctx.player)
  v.targetItem = null
  v.route = findPath(s, v, stroll, 950, avoid)
  v.state = v.route.length ? 'walk' : 'idle'
  v.progressX = v.x
  v.progressZ = v.z
  v.bestGoalDist = v.route.length ? v.route.length + dist(v, v.route[0]) : 0
  v.wpTime = 0
  v.walkTime = 0
  v.stuckTime = 0
  v.stuckCount = 0
  v.timer = 2.5 + random() * 2.5
}

export const VISITOR_SPEED = 2.15
const SELFIE_SPEED = 2.85
const SEP_GAP = 0.78
export const MAX_SELFIE_GUESTS = MAX_VISITORS

const SELFIE_POSES = ['wave', 'cheer', 'hips', 'shy', 'wave', 'cheer']
// Depth bands behind the player (never closer to the camera than the player except as a last-resort wing).
const SELFIE_ROW_BANDS = [
  { row: 0, backs: [0.16, 0.3, 0.44], curve: 0.16, emergency: false },
  { row: 1, backs: [1.05, 1.28, 1.52], curve: 0.1, emergency: false },
  { row: 2, backs: [1.9, 2.26], curve: 0.06, emergency: false },
  { row: 3, backs: [-0.08], curve: 0, emergency: true },
]
const SELFIE_HEAD_RADIUS = 0.44

function projectToSelfieScreen(pose, x, y, z) {
  const vx = x - pose.cx
  const vy = y - pose.cy
  const vz = z - pose.cz
  const depth = vx * pose.fx + vy * pose.fy + vz * pose.fz
  const tanV = Math.tan((pose.fov * Math.PI) / 360)
  const tanH = tanV * pose.aspect
  const projX = vx * pose.rx + vy * pose.ry + vz * pose.rz
  const projY = vx * pose.ux + vy * pose.uy + vz * pose.uz
  const safeDepth = Math.max(0.25, depth)
  const ndcX = projX / (safeDepth * tanH)
  const ndcY = projY / (safeDepth * tanV)
  const headHalfNdc = SELFIE_HEAD_RADIUS / (safeDepth * tanH)
  return { depth, ndcX, ndcY, headHalfNdc, tanH, tanV }
}

function selfiePoseKey(pose, player) {
  if (!pose || !player) return ''
  const q = (n) => Math.round(n * 5)
  return `${q(player.x)},${q(player.z)},${q(pose.cx)},${q(pose.cz)},${q(pose.tx)},${q(pose.tz)},${Math.round(pose.fov)},${Math.round(pose.aspect * 20)}`
}

function localReachableTiles(s, origin, maxR = 5) {
  const a = s.island
  let ox = round(origin.x),
    oz = round(origin.z)
  if (!openTile(s, ox, oz)) {
    const near = nearestOpenTile(s, origin, 2)
    ox = round(near.x)
    oz = round(near.z)
  }
  const visited = new Set([key(ox, oz)])
  const queue = [{ x: ox, z: oz }]
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]
    const curL = levelAt(a, cur.x, cur.z)
    for (const [dx, dz] of dirs) {
      const nx = cur.x + dx,
        nz = cur.z + dz
      if (Math.abs(nx - ox) > maxR || Math.abs(nz - oz) > maxR) continue
      const k = key(nx, nz)
      if (visited.has(k)) continue
      if (!openTile(s, nx, nz)) continue
      if (Math.abs(levelAt(a, nx, nz) - curL) > 1) continue
      visited.add(k)
      queue.push({ x: nx, z: nz })
    }
  }
  return visited
}

function collectSightBlockers(s, pose, player) {
  const blockers = []
  const psx = player.x - pose.cx,
    psz = player.z - pose.cz,
    pseg2 = psx * psx + psz * psz
  for (const o of Object.values(s.island?.items || {})) {
    if (!o) continue
    let r = 0
    const tree = isTree(o) && !o.ready
    if (tree) r = 1.22
    else if (isFacility(o)) r = 1.05
    else if (oriental[o.id]) r = 0.9
    if (!r) continue
    const c = center(o)
    if (Math.hypot(c.x - player.x, c.z - player.z) > 9 && Math.hypot(c.x - pose.cx, c.z - pose.cz) > 9) continue
    // Trees engulfed by or directly between the selfie lens and the player are hidden by the renderer.
    if (tree) {
      if (Math.hypot(c.x - pose.cx, c.z - pose.cz) < 1.38) continue
      if (pseg2 > 1e-4) {
        const ptT = ((c.x - pose.cx) * psx + (c.z - pose.cz) * psz) / pseg2
        if (ptT > 0 && ptT < 0.92 && (c.x - pose.cx - psx * ptT) ** 2 + (c.z - pose.cz - psz * ptT) ** 2 < 1.25 * 1.25)
          continue
      }
    }
    blockers.push({ x: c.x, z: c.z, r2: r * r })
  }
  return blockers
}

function hasClearSightAgainst(pose, pt, blockers) {
  const sx = pt.x - pose.cx,
    sz = pt.z - pose.cz
  const seg2 = sx * sx + sz * sz
  if (seg2 < 1e-4) return true
  const segLen = Math.sqrt(seg2)
  for (const b of blockers) {
    const px = b.x - pose.cx,
      pz = b.z - pose.cz
    const t = (px * sx + pz * sz) / seg2
    if (t <= 0.05 || t >= 0.98) continue
    if (t * segLen < 0.35) continue
    const d2 = (px - sx * t) ** 2 + (pz - sz * t) ** 2
    if (d2 < b.r2) return false
  }
  return true
}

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

function selfieSlotOverlapScore(cand, placed, leftWall, rightWall, playerNdcX, pickIndex, leftCount, rightCount) {
  let worstOverlap = 0
  let leftNeighbor = null
  let rightNeighbor = null
  for (const p of placed) {
    const dx = Math.abs(cand.ndcX - p.ndcX)
    const depthDiff = Math.abs(cand.depth - p.depth)
    const sameRow = cand.row === p.row || depthDiff < 0.68
    const frontHalf = cand.depth < p.depth ? cand.headHalfNdc : p.headHalfNdc
    const backHalf = cand.depth < p.depth ? p.headHalfNdc : cand.headHalfNdc
    // Front/back pairs need clear face sight past the front head; same-row pairs need both heads clear.
    const reqClear = sameRow ? (cand.headHalfNdc + p.headHalfNdc) * 0.96 : frontHalf + backHalf * 0.62
    const rel = dx / Math.max(0.08, reqClear)
    if (rel < 1) {
      const ov = 1 - rel
      worstOverlap += ov * ov * (sameRow ? 8.5 : 14.0) + ov * (sameRow ? 2.1 : 3.2)
    }
    if (p.ndcX <= cand.ndcX && (!leftNeighbor || p.ndcX > leftNeighbor.ndcX)) leftNeighbor = p
    if (p.ndcX >= cand.ndcX && (!rightNeighbor || p.ndcX < rightNeighbor.ndcX)) rightNeighbor = p
  }

  // Fill the widest open horizontal interval in the camera frame ("尽量铺满画面，有空位补空位").
  const lx = leftNeighbor ? leftNeighbor.ndcX : leftWall
  const rx = rightNeighbor ? rightNeighbor.ndcX : rightWall
  const dL = Math.max(0, cand.ndcX - lx)
  const dR = Math.max(0, rx - cand.ndcX)
  const gapCenterClear = Math.min(dL, dR)
  const gapSpan = rx - lx

  // Normalize stagger bonus across existing immediate neighbors so outer wings and inner gaps both
  // reward front/back alternation equally ("前面的人和后面的人错开").
  let neighborCount = 0
  let staggeredNeighbors = 0
  if (leftNeighbor) {
    neighborCount++
    if (cand.row !== leftNeighbor.row && Math.abs(cand.depth - leftNeighbor.depth) >= 0.68) staggeredNeighbors++
  }
  if (rightNeighbor) {
    neighborCount++
    if (cand.row !== rightNeighbor.row && Math.abs(cand.depth - rightNeighbor.depth) >= 0.68) staggeredNeighbors++
  }
  const staggerBonus = neighborCount > 0 ? (staggeredNeighbors / neighborCount) * 0.56 : 0

  // Keep left & right halves balanced around the player unless obstacles force filling one side.
  let balanceBonus = 0
  if (cand.ndcX < playerNdcX - 0.04) {
    if (leftCount < rightCount) balanceBonus = 0.26
    else if (leftCount === rightCount) balanceBonus = 0.03
  } else if (cand.ndcX > playerNdcX + 0.04) {
    if (rightCount < leftCount) balanceBonus = 0.26
  }

  // First two flanking companions stand right beside the player in the front row; subsequent guests
  // span outer wings and staggered back-row gaps to fill the entire viewport cleanly.
  let rowBonus = 0
  if (pickIndex < 2) {
    rowBonus = cand.row === 0 ? 0.72 : cand.row === 1 ? 0.05 : -0.35
    rowBonus -= cand.back * 0.16 + cand.distToPlayer * 0.24
  } else {
    rowBonus = cand.row === 0 ? 0.08 : cand.row === 1 ? 0.08 : -0.2
    rowBonus -= cand.back * 0.08
  }

  const tierPenalty =
    cand.tier === 0 ? 0 : cand.tier === 1 ? -0.45 : cand.tier === 2 ? -1.45 : cand.tier === 3 ? -3.8 : -7.5

  return (
    tierPenalty -
    worstOverlap +
    gapCenterClear * 4.6 +
    gapSpan * 0.65 +
    staggerBonus +
    balanceBonus +
    rowBonus
  )
}

export function pickSelfieSlots(s, player, pose, count, lockedOccupied = []) {
  const a = s.island
  const pLevel = levelAt(a, round(player.x), round(player.z))
  const playerGroundY = elevation(a, player.x, player.z)
  const playerProj = projectToSelfieScreen(pose, player.x, playerGroundY + 0.92, player.z)
  const pForward = (player.x - pose.cx) * pose.flatFx + (player.z - pose.cz) * pose.flatFz
  const pRight = (player.x - pose.cx) * pose.rx + (player.z - pose.cz) * pose.rz
  const tanH = playerProj.tanH
  const maxGroupHalfW = 3.6
  const blockers = collectSightBlockers(s, pose, player)
  const reachable = localReachableTiles(s, player, 5)
  const useReachable = reachable.size > 1

  const candidates = []
  const addCandidate = (sx, sz, row, back, emergency) => {
    if (sx < 1.2 || sx > a.w - 2.2 || sz < 1.2 || sz > a.h - 2.2) return
    const tx = round(sx),
      tz = round(sz)
    if (!openTile(s, tx, tz)) return
    if (Math.abs(levelAt(a, tx, tz) - pLevel) > 1) return
    if (useReachable && !reachable.has(key(tx, tz))) return
    const dPlayer = dist({ x: sx, z: sz }, player)
    // Keep selfie slots strictly farther than player pushback (0.68) and visitor separation (0.78).
    if (dPlayer < 0.88 || dPlayer > 4.35) return
    const gy = elevation(a, sx, sz)
    const proj = projectToSelfieScreen(pose, sx, gy + 0.92, sz)
    const minDepth = emergency ? 2.0 : Math.max(1.95, playerProj.depth - 0.05)
    if (proj.depth < minDepth) return
    // Keep the character's entire head cleanly inside the horizontal & vertical camera viewport.
    if (Math.abs(proj.ndcX) + proj.headHalfNdc * 0.78 > 0.94) return
    if (proj.ndcY < -0.68 || proj.ndcY > 0.76) return
    const sight = hasClearSightAgainst(pose, { x: sx, z: sz }, blockers)
    const roomy = hasBodyClearance(s, sx, sz, 0.25)
    const tier = emergency
      ? 4
      : sight && roomy
        ? row <= 1
          ? 0
          : 1
        : sight
          ? 2
          : roomy
            ? 3
            : 4
    candidates.push({
      x: sx,
      z: sz,
      side: (sx - player.x) * pose.rx + (sz - player.z) * pose.rz,
      back,
      row,
      tier,
      depth: proj.depth,
      ndcX: proj.ndcX,
      ndcY: proj.ndcY,
      headHalfNdc: proj.headHalfNdc,
      distToPlayer: dPlayer,
    })
  }

  for (const band of SELFIE_ROW_BANDS) {
    for (const baseBack of band.backs) {
      for (let step = -21; step <= 21; step++) {
        const targetNdcX = step * 0.04
        if (band.emergency && Math.abs(targetNdcX) < 0.46) continue
        const back = baseBack + band.curve * Math.abs(targetNdcX)
        const fwd = pForward + back
        if (fwd < 1.95) continue
        const bx = pose.cx + pose.flatFx * fwd
        const bz = pose.cz + pose.flatFz * fwd
        const rowDepth =
          (bx - pose.cx) * pose.fx + (playerGroundY + 0.92 - pose.cy) * pose.fy + (bz - pose.cz) * pose.fz
        if (rowDepth < 1.85) continue
        const worldRight = targetNdcX * rowDepth * tanH
        if (Math.abs(worldRight - pRight) > maxGroupHalfW) continue
        addCandidate(bx + pose.rx * worldRight, bz + pose.rz * worldRight, band.row, back, band.emergency)
      }
    }
  }

  // Last-resort polar scan behind/beside the player if terrain around player is extremely tight.
  if (candidates.length < count) {
    for (const r of [1.15, 1.75, 2.35, 2.95]) {
      for (const deg of [-75, 75, -50, 50, -25, 25, 0, -95, 95]) {
        const rad = (deg * Math.PI) / 180
        const side = Math.sin(rad) * r
        const back = Math.cos(rad) * r
        addCandidate(
          player.x + pose.rx * side + pose.flatFx * back,
          player.z + pose.rz * side + pose.flatFz * back,
          back >= 0.85 ? 1 : back >= 0 ? 0 : 3,
          back,
          back < 0,
        )
      }
    }
  }

  const placed = [
    {
      x: player.x,
      z: player.z,
      ndcX: playerProj.ndcX,
      depth: playerProj.depth,
      headHalfNdc: playerProj.headHalfNdc,
      row: 0,
      isPlayer: true,
    },
  ]
  for (const occ of lockedOccupied) {
    if (!occ) continue
    const oy = elevation(a, occ.x, occ.z) + 0.92
    const op = projectToSelfieScreen(pose, occ.x, oy, occ.z)
    placed.push({
      x: occ.x,
      z: occ.z,
      ndcX: op.ndcX,
      depth: op.depth,
      headHalfNdc: op.headHalfNdc,
      row: op.depth - playerProj.depth >= 0.68 ? 1 : 0,
      isPlayer: false,
    })
  }

  const reachableNdcSpan = maxGroupHalfW / Math.max(0.4, playerProj.depth * tanH)
  const frameSpan = clamp(Math.min(0.93 - playerProj.headHalfNdc * 0.75, reachableNdcSpan), 0.36, 0.82)
  const wallPad = clamp(Math.max(frameSpan * 0.4, playerProj.headHalfNdc * 1.4), 0.18, 0.36)
  const leftWall = -frameSpan - wallPad
  const rightWall = frameSpan + wallPad

  const chosen = []
  let leftCount = lockedOccupied.filter((o) => {
    const op = projectToSelfieScreen(pose, o.x, elevation(a, o.x, o.z) + 0.92, o.z)
    return op.ndcX < playerProj.ndcX
  }).length
  let rightCount = lockedOccupied.length - leftCount

  for (let pick = 0; pick < count; pick++) {
    let best = null
    let bestScore = -Infinity
    for (const cand of candidates) {
      if (placed.some((p) => dist(p, cand) < 0.86)) continue
      const score = selfieSlotOverlapScore(
        cand,
        placed,
        leftWall,
        rightWall,
        playerProj.ndcX,
        pick,
        leftCount,
        rightCount,
      )
      if (score > bestScore) {
        bestScore = score
        best = cand
      }
    }
    if (!best) break
    chosen.push(best)
    placed.push(best)
    if (best.ndcX < playerProj.ndcX) leftCount++
    else rightCount++
  }

  return chosen
}

function segmentCrossesNearPoint(a, b, p, radius = 0.62) {
  const vx = b.x - a.x,
    vz = b.z - a.z
  const len2 = vx * vx + vz * vz
  if (len2 < 1e-4) return false
  const t = clamp(((p.x - a.x) * vx + (p.z - a.z) * vz) / len2, 0, 1)
  if (t <= 0.08 || t >= 0.92) return false
  const dx = a.x + vx * t - p.x
  const dz = a.z + vz * t - p.z
  return dx * dx + dz * dz < radius * radius
}

function matchVisitorsToSelfieSlots(visitorsToMatch, freeSlots, player) {
  const m = visitorsToMatch.length
  const k = freeSlots.length
  const assigned = new Array(m).fill(null)
  if (!m || !k) return assigned

  const cost = visitorsToMatch.map((v) =>
    freeSlots.map((slot) => dist(v, slot) + (player && segmentCrossesNearPoint(v, slot, player) ? 0.65 : 0)),
  )

  if (m <= 5 && k <= 6) {
    const used = new Array(k).fill(false)
    const cur = new Array(m).fill(-1)
    let bestTotal = Infinity
    let bestMap = null
    const dfs = (idx, acc) => {
      if (acc >= bestTotal) return
      if (idx === m) {
        bestTotal = acc
        bestMap = cur.slice()
        return
      }
      // If fewer slots remain than visitors, allow skipping only when no free slot exists
      let tried = false
      for (let j = 0; j < k; j++) {
        if (used[j]) continue
        tried = true
        used[j] = true
        cur[idx] = j
        dfs(idx + 1, acc + cost[idx][j])
        used[j] = false
      }
      if (!tried) {
        cur[idx] = -1
        dfs(idx + 1, acc + 100)
      }
    }
    dfs(0, 0)
    if (bestMap) {
      for (let i = 0; i < m; i++) {
        if (bestMap[i] >= 0) assigned[i] = freeSlots[bestMap[i]]
      }
      return assigned
    }
  }

  const remaining = freeSlots.slice()
  for (let i = 0; i < m; i++) {
    if (!remaining.length) break
    let bestIdx = 0,
      bestC = Infinity
    for (let j = 0; j < remaining.length; j++) {
      const c =
        dist(visitorsToMatch[i], remaining[j]) +
        (player && segmentCrossesNearPoint(visitorsToMatch[i], remaining[j], player) ? 0.65 : 0)
      if (c < bestC) {
        bestC = c
        bestIdx = j
      }
    }
    assigned[i] = remaining.splice(bestIdx, 1)[0]
  }
  return assigned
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
    v.photoPoseKey = ''
    v.photoGreeted = false
    v.route = []
    v.moving = false
    v.speed = 0
    v.wave = Math.max(v.wave || 0, 1.1)
    v.timer = 0.8
    extendVisitorStay(v, 8)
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
    extendVisitorStay(v, 15)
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

  const poseKey = selfiePoseKey(pose, player)

  // Release far-away visitors who are no longer inside the rotated selfie lens.
  for (const v of list) {
    if (v.state !== 'photo') continue
    if (!inLens(v) && dist(v, player) > 3.6) {
      v.state = 'idle'
      v.photoSpot = null
      v.photoReady = false
      v.photoPose = ''
      v.photoUnreachable = false
      v.photoPoseKey = ''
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
    v.photoPoseKey = ''
    v.photoGreeted = false
    v.photoPose = poseForVisitor(v)
    v.cheer = Math.max(v.cheer || 0, 1.2)
    current.push(v)
  }

  if (!current.length) return

  // Visitors who already settled gracefully for this exact camera pose stay put instead of thrashing,
  // while informing slot selection so other friends stagger cleanly around them.
  const locked = []
  const active = []
  for (const v of current) {
    if (v.photoUnreachable && v.photoSpot && v.photoPoseKey === poseKey) {
      locked.push(v)
      if (!v.photoPose) v.photoPose = poseForVisitor(v)
    } else {
      if (v.photoUnreachable && v.photoPoseKey !== poseKey) {
        v.photoUnreachable = false
        v.photoSpot = null
      }
      active.push(v)
    }
  }
  if (!active.length) return

  const slotCount = locked.length ? active.length : Math.max(active.length, 2)
  const slots = pickSelfieSlots(
    s,
    player,
    pose,
    slotCount,
    locked.filter((v) => dist(v.photoSpot, player) <= 4.3).map((v) => v.photoSpot),
  )
  if (!slots.length) return

  // Sticky slot matching: visitors who already hold a valid slot for the current camera pose
  // keep it so newcomers never bump posing friends into musical chairs; when the camera preset,
  // zoom, or angle changes, tighten tolerance so everyone smoothly re-staggers for the new frame.
  const freeSlots = slots.map((slot) => ({ ...slot }))
  const needsSlot = []
  for (const v of active) {
    if (v.photoSpot && !v.photoUnreachable) {
      let bestIdx = -1,
        bestD = v.photoPoseKey === poseKey ? 0.65 : 0.25
      for (let i = 0; i < freeSlots.length; i++) {
        const d = dist(v.photoSpot, freeSlots[i])
        if (d < bestD) {
          bestD = d
          bestIdx = i
        }
      }
      if (bestIdx >= 0) {
        freeSlots.splice(bestIdx, 1)
        v.photoPoseKey = poseKey
        if (!v.photoPose) v.photoPose = poseForVisitor(v)
        continue
      }
    }
    needsSlot.push(v)
  }

  // Optimal minimum-distance / minimum-crossing assignment so visitors step smoothly into their
  // nearest open gap without crisscrossing in front of the player.
  const matched = matchVisitorsToSelfieSlots(needsSlot, freeSlots, player)
  for (let i = 0; i < needsSlot.length; i++) {
    const v = needsSlot[i]
    const slot = matched[i]
    if (!v.photoPose) v.photoPose = poseForVisitor(v)
    if (!slot) {
      // Never stack two visitors onto the exact same selfie slot: pose gracefully in place instead.
      const safe = openTile(s, round(v.x), round(v.z)) ? { x: v.x, z: v.z } : nearestOpenTile(s, v, 3)
      v.photoSpot = safe
      v.route = []
      v.photoReady = false
      v.photoUnreachable = true
      v.photoPoseKey = poseKey
      v.photoBestDist = 0
      v.photoWalkTime = 0
      v.stuckTime = 0
      v.stuckCount = 0
      v.wpTime = 0
      continue
    }
    v.photoSpot = { x: slot.x, z: slot.z }
    v.photoReady = false
    v.photoUnreachable = false
    v.photoPoseKey = poseKey
    v.photoWalkTime = 0
    v.stuckTime = 0
    v.stuckCount = 0
    v.wpTime = 0
    const avoid = occupiedBlockerTiles(list, v, player)
    if (dist(v, slot) <= 2.6 && clearLine(s, v, slot) && !hasBlockerAt(slot, list, v, player, 0.72)) {
      v.route = []
    } else {
      const path = findPath(s, v, slot, 950, avoid)
      const end = path.length ? path[path.length - 1] : v
      if (dist(end, slot) <= 0.85 && clearLine(s, end, slot)) {
        v.route = path
      } else if (path.length && dist(end, player) >= 0.82 && !hasBlockerAt(end, list, v, player, 0.75)) {
        v.photoSpot = { x: end.x, z: end.z }
        v.route = path
      } else {
        const safe = openTile(s, round(v.x), round(v.z)) ? { x: v.x, z: v.z } : nearestOpenTile(s, v, 3)
        v.route = []
        v.photoSpot = safe
        v.photoUnreachable = true
        v.photoPoseKey = poseKey
      }
    }
    v.photoBestDist = v.route.length ? v.route.length + dist(v, v.route[0]) : dist(v, v.photoSpot)
  }
}

// Steer smoothly around blockers (other visitors or the player) directly ahead
// using a consistent right-hand rule with brief side commitment so oncoming
// walkers curve past each other cleanly without left-right oscillation.
function steerWalkingStep(v, dirX, dirZ, step, list, s, player) {
  let steerX = dirX
  let steerZ = dirZ
  let bestWeight = 0
  let preferSide = (v.steerTimer || 0) > 0 ? v.steerSide || 1 : 1
  let sawBlocker = false
  const avoidRange = 1.25

  const consider = (bx, bz) => {
    const px = bx - v.x
    const pz = bz - v.z
    const pd = Math.hypot(px, pz)
    if (pd < 1e-4 || pd >= avoidRange) return
    const dot = (px * dirX + pz * dirZ) / pd
    if (dot < 0.12) return
    const w = ((avoidRange - pd) / avoidRange) * (0.45 + 0.55 * dot)
    if (w > bestWeight) {
      bestWeight = w
      sawBlocker = true
      if ((v.steerTimer || 0) <= 0) {
        // cross > 0 means blocker is to our right; sidestep left (-1).
        // Near head-on (|cross| <= 0.28), both walkers consistently use right-hand rule (+1).
        const cross = dirZ * px - dirX * pz
        preferSide = Math.abs(cross / pd) > 0.28 ? (cross > 0 ? -1 : 1) : 1
      }
    }
  }

  for (const other of list) {
    if (!other || other === v || other.activity || other.state === 'party') continue
    consider(other.x, other.z)
  }
  if (player) consider(player.x, player.z)

  if (sawBlocker && bestWeight > 0) {
    const strength = Math.min(1.5, bestWeight * 1.65)
    for (const side of [preferSide, -preferSide]) {
      const rx = -dirZ * side
      const rz = dirX * side
      const cx = dirX + rx * strength
      const cz = dirZ + rz * strength
      const len = Math.hypot(cx, cz) || 1
      const probe = Math.max(step, 0.45)
      const nx = v.x + (cx / len) * probe
      const nz = v.z + (cz / len) * probe
      if (canWalkStep(s, v.x, v.z, nx, nz)) {
        steerX = cx / len
        steerZ = cz / len
        v.steerSide = side
        v.steerTimer = 0.65
        break
      }
    }
  }
  return { x: steerX, z: steerZ }
}

function settleSelfieVisitor(v, list, s, player, pose = null) {
  let sx = v.x,
    sz = v.z
  if (!openTile(s, round(sx), round(sz)) || (player && dist({ x: sx, z: sz }, player) < 0.72)) {
    const safe = nearestOpenTile(s, { x: sx, z: sz }, 3)
    sx = safe.x
    sz = safe.z
  }
  v.x = sx
  v.z = sz
  v.photoSpot = { x: sx, z: sz }
  v.route = []
  v.moving = false
  v.speed = 0
  v.photoReady = true
  v.photoUnreachable = true
  if (pose && player) v.photoPoseKey = selfiePoseKey(pose, player)
  v.stuckTime = 0
  v.stuckCount = 0
  v.wpTime = 0
}

function rescueFromObstacle(v, s, step) {
  if (openTile(s, round(v.x), round(v.z))) return false
  const safe = nearestOpenTile(s, v, 4)
  const dx = safe.x - v.x,
    dz = safe.z - v.z,
    d = Math.hypot(dx, dz)
  if (d <= step + 0.05) {
    v.x = safe.x
    v.z = safe.z
  } else {
    v.x += (dx / d) * step
    v.z += (dz / d) * step
  }
  return true
}

function recoverBlockedWalker(v, list, s, ctx) {
  const avoid = occupiedBlockerTiles(list, v, ctx.player)
  v.stuckCount = (v.stuckCount || 0) + 1
  v.stuckTime = 0
  v.wpTime = 0
  v.progressX = v.x
  v.progressZ = v.z

  if (v.state === 'leaving') {
    const gate = v.leaveGate || GATE_SPAWNS.reduce((best, g) => (dist(v, g) < dist(v, best) ? g : best), GATE_SPAWNS[0])
    v.route = findPath(s, v, gate, 2200, avoid)
    v.bestGoalDist = v.route.length ? v.route.length + dist(v, v.route[0]) : 0
    v.yieldTimer = Math.max(v.yieldTimer || 0, 2.0)
    return
  }

  if (v.targetItem) {
    const o = s.island.items[key(v.targetItem.x, v.targetItem.z)]
    if (o && isNearItem(s, o, v, 1.72)) {
      v.route = []
      v.targetItem = null
      boardAttraction(v, o, list, s, ctx)
      return
    }
    if (o && v.stuckCount < 2) {
      const altEdge = edgeTileForItem(s, o, v, list, v, ctx.player)
      if (altEdge) {
        const newRoute = findPath(s, v, altEdge, 950, avoid)
        if (newRoute.length) {
          v.route = newRoute
          v.bestGoalDist = newRoute.length + dist(v, newRoute[0])
          // Always grant brief yield on recovery so cramped spots clear smoothly.
          v.yieldTimer = Math.max(v.yieldTimer || 0, 1.8)
          return
        }
      }
    }
    // Persistent block toward this facility: yield and pick a different destination briefly.
    v.avoidItemKey = key(v.targetItem.x, v.targetItem.z)
    v.avoidItemTimer = 6.5
    v.targetItem = null
    v.route = []
    v.yieldTimer = Math.max(v.yieldTimer || 0, 2.2)
    chooseNextAction(v, list, s, ctx)
    return
  }

  // Strolling walker blocked: if already close to end of stroll, stop peacefully; else reroute or pick new stroll spot.
  const goal = v.route.length ? v.route[v.route.length - 1] : null
  if (goal && dist(v, goal) <= 1.45) {
    v.route = []
    v.state = 'idle'
    v.moving = false
    v.speed = 0
    v.timer = 1.6 + (ctx.random?.() ?? Math.random()) * 1.8
    return
  }
  if (goal && v.stuckCount < 2) {
    const detoured = findPath(s, v, goal, 800, avoid)
    if (detoured.length && detoured.length <= dist(v, goal) + 6) {
      v.route = detoured
      v.bestGoalDist = detoured.length + dist(v, detoured[0])
      v.yieldTimer = Math.max(v.yieldTimer || 0, 1.8)
      return
    }
    // If the only obstacle-free detour is a massive backtrack around walls, yield briefly to squeeze past.
    if (v.route.length) {
      v.yieldTimer = Math.max(v.yieldTimer || 0, 2.2)
      v.bestGoalDist = v.route.length + dist(v, v.route[0])
      return
    }
  }
  const fresh = pickStrollSpot(s, v, ctx.random || Math.random, list, ctx.player)
  v.route = findPath(s, v, fresh, 800, avoid)
  v.bestGoalDist = v.route.length ? v.route.length + dist(v, v.route[0]) : 0
  v.yieldTimer = Math.max(v.yieldTimer || 0, 2.0)
  if (!v.route.length) {
    v.state = 'idle'
    v.timer = 1.4
  }
}

function separateWalkingVisitors(list, s, player, dt = 0.05) {
  // Frame-rate independent separation so 60Hz/120Hz displays never overpower forward movement!
  const rate = Math.min(0.42, Math.max(0.008, dt) * 6.5)
  const isMovingState = (v) => v.state === 'walk' || v.state === 'leaving' || (v.state === 'photo' && !v.photoReady)
  const actors = list.filter((v) => !v.activity && v.state !== 'party')
  for (let i = 0; i < actors.length; i++) {
    for (let j = i + 1; j < actors.length; j++) {
      const a = actors[i],
        b = actors[j]
      if ((a.yieldTimer || 0) > 0 || (b.yieldTimer || 0) > 0) continue
      const dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz)
      if (d >= SEP_GAP) continue
      const aReady = a.state === 'photo' && a.photoReady
      const bReady = b.state === 'photo' && b.photoReady
      if (aReady && bReady) continue
      const ang = d > 1e-4 ? Math.atan2(dz, dx) : (i * 2.3 + j) * 1.1
      const ux = Math.cos(ang),
        uz = Math.sin(ang)
      const tx = -uz,
        tz = ux
      const gap = SEP_GAP - d
      const aMoving = isMovingState(a)
      const bMoving = isMovingState(b)
      const pushTotal = gap * rate
      const slideTotal = gap * rate * 0.65

      // Stationary/posing visitors stay anchored while moving walkers slip around them.
      const aShare = aReady ? 0 : bReady ? 1 : aMoving && !bMoving ? 0.85 : !aMoving && bMoving ? 0.15 : 0.5
      const bShare = 1 - aShare

      const ax = a.x - ux * pushTotal * aShare + tx * (aMoving ? slideTotal * aShare : 0)
      const az = a.z - uz * pushTotal * aShare + tz * (aMoving ? slideTotal * aShare : 0)
      const bx = b.x + ux * pushTotal * bShare - tx * (bMoving ? slideTotal * bShare : 0)
      const bz = b.z + uz * pushTotal * bShare - tz * (bMoving ? slideTotal * bShare : 0)

      const aOk = aShare > 0 && canWalkStep(s, a.x, a.z, ax, az)
      const bOk = bShare > 0 && canWalkStep(s, b.x, b.z, bx, bz)
      if (aOk) {
        a.x = ax
        a.z = az
      }
      if (bOk) {
        b.x = bx
        b.z = bz
      }
      // If one walker was pinned against an obstacle, give the open walker the remaining clearance.
      if (!aOk && bOk && aShare > 0 && !bReady) {
        const bx2 = b.x + ux * pushTotal * aShare
        const bz2 = b.z + uz * pushTotal * aShare
        if (canWalkStep(s, b.x, b.z, bx2, bz2)) {
          b.x = bx2
          b.z = bz2
        }
      } else if (!bOk && aOk && bShare > 0 && !aReady) {
        const ax2 = a.x - ux * pushTotal * bShare
        const az2 = a.z - uz * pushTotal * bShare
        if (canWalkStep(s, a.x, a.z, ax2, az2)) {
          a.x = ax2
          a.z = az2
        }
      }
    }
    if (player) {
      const a = actors[i]
      if ((a.yieldTimer || 0) > 0 || (a.state === 'photo' && a.photoReady)) continue
      const dx = a.x - player.x,
        dz = a.z - player.z,
        d = Math.hypot(dx, dz)
      if (d < 0.68) {
        const ang = d > 1e-4 ? Math.atan2(dz, dx) : 0
        const ux = Math.cos(ang),
          uz = Math.sin(ang)
        const gap = 0.68 - d
        const isMoving = isMovingState(a)
        const pRate = Math.min(0.5, Math.max(0.008, dt) * 7.5)
        const slide = isMoving ? gap * pRate * 0.75 : 0
        const nx = a.x + ux * gap * pRate - uz * slide
        const nz = a.z + uz * gap * pRate + ux * slide
        if (canWalkStep(s, a.x, a.z, nx, nz)) {
          a.x = nx
          a.z = nz
        }
      }
    }
  }
}

export function stepVisitors(list, s, dt, ctx = {}) {
  const rides = ctx.rides
  const playerAct = ctx.playerActivity
  const selfie = ctx.selfie || null
  const random = ctx.random || Math.random
  const steppedRides = new Set()
  let removed = false
  let targetCache = null
  const getTarget = () => {
    if (targetCache === null) targetCache = clamp(islandAttraction(s).targetCount, 0, MAX_VISITORS)
    return targetCache
  }

  // Visiting wave & quiet alone-time scheduling:
  // Visitors arrive gradually up to the wave quota, enjoy the island for a while,
  // head home once their visit ends, and leave a quiet alone-time window before
  // a fresh batch strolls in from the town gates.
  if (ctx.arrival && !ctx.paused) {
    const target = getTarget()
    const liveCount = list.filter((v) => v.state !== 'leaving').length
    const cycle = ensureCycleFields(ctx.arrival, target, liveCount)
    if (target <= 0) {
      cycle.phase = 'idle'
      cycle.cooldown = Infinity
      cycle.quietLeft = 0
      cycle.quietDuration = 0
    } else if (cycle.phase === 'quiet') {
      cycle.cooldown = Infinity
      cycle.quietLeft = Math.max(0, (cycle.quietLeft || 0) - dt)
      if (cycle.quietLeft <= 0) {
        cycle.phase = 'visiting'
        cycle.waveQuota = target
        cycle.waveSpawned = liveCount
        cycle.quietLeft = 0
        cycle.quietDuration = 0
        cycle.lastTarget = target
        cycle.cooldown = liveCount < target ? VISITOR_ARRIVAL_FIRST : Infinity
      }
    } else {
      if (cycle.phase === 'idle') {
        cycle.phase = 'visiting'
        cycle.waveQuota = target
        cycle.waveSpawned = liveCount
        cycle.lastTarget = target
      }
      const wavePending = Math.max(
        0,
        Math.min(target - liveCount, (cycle.waveQuota ?? target) - (cycle.waveSpawned ?? liveCount)),
      )
      if (wavePending > 0) {
        if (!Number.isFinite(cycle.cooldown) || cycle.cooldown < 0) {
          cycle.cooldown = VISITOR_ARRIVAL_FIRST
        }
        cycle.cooldown -= dt
        if (cycle.cooldown <= 0) {
          const gateIndex = (cycle.gateCursor = ((cycle.gateCursor ?? -1) + 1) % GATE_SPAWNS.length)
          const spawned = spawnNextVisitor(list, s, {
            initial: false,
            gateIndex,
            recentIds: cycle.recentIds,
            random,
          })
          if (spawned) {
            cycle.waveSpawned = (cycle.waveSpawned ?? liveCount) + 1
            recordRecentVisitor(cycle, spawned.id)
            ctx.arrived?.push(spawned)
            const nextPending = Math.max(0, Math.min(target - (liveCount + 1), cycle.waveQuota - cycle.waveSpawned))
            cycle.cooldown = nextPending > 0 ? VISITOR_ARRIVAL_INTERVAL : Infinity
          } else {
            cycle.cooldown = Infinity
          }
        }
      } else {
        cycle.cooldown = Infinity
      }
    }
  }

  const maybeEnterQuiet = () => {
    if (!ctx.arrival || ctx.paused) return
    const cycle = ctx.arrival
    if (cycle.phase !== 'visiting') return
    const target = getTarget()
    if (target <= 0 || list.length > 0) return
    if ((cycle.waveQuota ?? 0) > 0 && (cycle.waveSpawned ?? 0) >= cycle.waveQuota) {
      const quietSec = rollVisitorQuiet(random)
      cycle.phase = 'quiet'
      cycle.quietLeft = quietSec
      cycle.quietDuration = quietSec
      cycle.cooldown = Infinity
      cycle.waveQuota = 0
      cycle.waveSpawned = 0
      ctx.onQuietStart?.(quietSec)
    }
  }

  if (!list.length) {
    maybeEnterQuiet()
    return false
  }

  updateSelfieGathering(list, s, selfie, ctx.player)

  for (let i = list.length - 1; i >= 0; i--) {
    const v = list[i]
    if (v.state === 'party') continue
    v.joy = Math.max(0, v.joy - dt)
    v.wave = Math.max(0, v.wave - dt)
    v.cheer = Math.max(0, v.cheer - dt)
    v.yieldTimer = Math.max(0, (v.yieldTimer || 0) - dt)
    v.steerTimer = Math.max(0, (v.steerTimer || 0) - dt)
    v.avoidItemTimer = Math.max(0, (v.avoidItemTimer || 0) - dt)
    if (v.transition) {
      v.transition.elapsed += dt
      if (v.transition.elapsed >= v.transition.duration) v.transition = null
    }
    const isChatting = ctx.chattingId === v.id
    const busyWithPlayer = isChatting || v.state === 'greet' || v.state === 'photo'
    if (!ctx.paused && !ctx.holdStay && v.state !== 'leaving' && !busyWithPlayer && Number.isFinite(v.stayLeft)) {
      v.stayLeft = Math.max(0, v.stayLeft - dt)
      // Once their visit wraps up (and any current ride/dismount animation finishes),
      // visitors politely wave goodbye and stroll back out a town gate.
      if (v.stayLeft <= 0 && !v.activity && !v.transition) {
        sendVisitorHome(v, s, 'done', list, ctx.player)
        recordRecentVisitor(ctx.arrival, v.id)
        ctx.departed?.push(v)
      }
    }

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
        const stepMax = SELFIE_SPEED * dt
        if (rescueFromObstacle(v, s, stepMax)) {
          v.moving = true
          v.speed = SELFIE_SPEED
          v.photoReady = false
          continue
        }
        // Waypoint lookahead so sidestepping past an occupied intermediate tile advances smoothly.
        while (v.route.length > 1) {
          const wp0 = v.route[0],
            wp1 = v.route[1]
          const d0 = dist(v, wp0)
          if (d0 < 0.56 || (d0 < 1.15 && dist(v, wp1) <= dist(wp0, wp1) + 0.15 && clearLine(s, v, wp1))) {
            v.route.shift()
            v.wpTime = 0
          } else break
        }
        if (v.route.length && !openTile(s, v.route[0].x, v.route[0].z)) {
          v.route = findPath(s, v, spot, 700, occupiedBlockerTiles(list, v, ctx.player))
          v.photoBestDist = v.route.length ? v.route.length + dist(v, v.route[0]) : dist(v, spot)
          v.wpTime = 0
        }
        if (!v.route.length && dist(v, spot) > 0.35 && !clearLine(s, v, spot)) {
          const detour = findPath(s, v, spot, 700, occupiedBlockerTiles(list, v, ctx.player))
          if (detour.length) {
            v.route = detour
            v.photoBestDist = detour.length + dist(v, detour[0])
          } else {
            settleSelfieVisitor(v, list, s, ctx.player, camPos)
            continue
          }
        }
        const wp = v.route.length ? v.route[0] : spot
        const dx = wp.x - v.x,
          dz = wp.z - v.z,
          d = Math.hypot(dx, dz)
        if (v.route.length || d > 0.18) {
          const step = Math.min(d, stepMax)
          let moved = false
          if (d > 1e-4) {
            const steered = steerWalkingStep(v, dx / d, dz / d, step, list, s, ctx.player)
            const candX = v.x + steered.x * step
            const candZ = v.z + steered.z * step
            const straightX = v.x + (dx / d) * step
            const straightZ = v.z + (dz / d) * step
            if (canWalkStep(s, v.x, v.z, candX, candZ)) {
              v.x = candX
              v.z = candZ
              moved = true
            } else if (canWalkStep(s, v.x, v.z, straightX, straightZ)) {
              v.x = straightX
              v.z = straightZ
              moved = true
            }
            const targetAng = Math.atan2(steered.x, steered.z)
            const dAng = Math.atan2(Math.sin(targetAng - v.angle), Math.cos(targetAng - v.angle))
            v.angle += dAng * Math.min(1, dt * 12)
          }
          v.moving = moved
          v.speed = moved ? SELFIE_SPEED : 0
          v.photoReady = false
          v.photoWalkTime = (v.photoWalkTime || 0) + dt
          v.wpTime = (v.wpTime || 0) + dt
          if (v.route.length && d <= step + 0.1) {
            if (!hasBlockerAt(wp, list, v, ctx.player, 0.55)) {
              v.x = wp.x
              v.z = wp.z
            }
            v.route.shift()
            v.wpTime = 0
          }
          const spotDist = dist(v, spot)
          const photoRem = v.route.length ? v.route.length + dist(v, v.route[0]) : spotDist
          if (photoRem < (v.photoBestDist ?? Infinity) - 0.2) {
            v.photoBestDist = photoRem
            v.stuckTime = 0
            v.stuckCount = 0
          } else {
            v.stuckTime = (v.stuckTime || 0) + (moved ? dt : dt * 2.5)
          }
          if (v.photoWalkTime >= 9.5) {
            settleSelfieVisitor(v, list, s, ctx.player, camPos)
          } else if (v.stuckTime >= 0.75 || v.wpTime >= 1.5) {
            v.stuckCount = (v.stuckCount || 0) + 1
            v.stuckTime = 0
            v.wpTime = 0
            const maxRetries = spotDist > 1.5 ? 3 : 2
            if (v.stuckCount >= maxRetries || spotDist < 0.85) {
              settleSelfieVisitor(v, list, s, ctx.player, camPos)
            } else {
              const avoid = occupiedBlockerTiles(list, v, ctx.player)
              v.route = findPath(s, v, spot, 700, avoid)
              v.photoBestDist = v.route.length ? v.route.length + dist(v, v.route[0]) : spotDist
              v.yieldTimer = Math.max(v.yieldTimer || 0, 2.0)
            }
          }
          continue
        }
        v.x = spot.x
        v.z = spot.z
      }
      v.moving = false
      v.speed = 0
      v.photoReady = true
      v.stuckTime = 0
      v.stuckCount = 0
      v.wpTime = 0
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
      v.stuckTime = 0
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
      v.stuckTime = 0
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
        if (atBorder || v.timer <= 0) {
          list.splice(i, 1)
          removed = true
          continue
        }
        if (!v.route.length) {
          const gate =
            v.leaveGate || GATE_SPAWNS.reduce((best, g) => (dist(v, g) < dist(v, best) ? g : best), GATE_SPAWNS[0])
          const more = findPath(s, v, gate, 2200, occupiedBlockerTiles(list, v, ctx.player))
          if (more.length && dist(more[more.length - 1], gate) < dist(v, gate) - 0.5) {
            v.route = more
            v.bestGoalDist = more.length + dist(v, more[0])
          } else {
            list.splice(i, 1)
            removed = true
            continue
          }
        }
      }
      if (rescueFromObstacle(v, s, VISITOR_SPEED * dt)) {
        v.moving = true
        v.speed = VISITOR_SPEED
        continue
      }
      if (!v.route.length) {
        v.moving = false
        v.speed = 0
        v.stuckTime = 0
        v.stuckCount = 0
        v.wpTime = 0
        v.walkTime = 0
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
      // Waypoint lookahead: when sidestepping past an occupied intermediate tile, advance cleanly.
      while (v.route.length > 1) {
        const wp0 = v.route[0],
          wp1 = v.route[1]
        const d0 = dist(v, wp0)
        if (d0 < 0.56 || (d0 < 1.15 && dist(v, wp1) <= dist(wp0, wp1) + 0.15 && clearLine(s, v, wp1))) {
          v.route.shift()
          v.wpTime = 0
        } else break
      }
      const next = v.route[0]
      if (!openTile(s, next.x, next.z)) {
        // Obstacle placed in visitor's path — re-route cleanly
        v.route = []
        v.moving = false
        v.speed = 0
        v.stuckTime = 0
        v.wpTime = 0
        if (v.state === 'leaving') {
          const gate =
            v.leaveGate || GATE_SPAWNS.reduce((best, g) => (dist(v, g) < dist(v, best) ? g : best), GATE_SPAWNS[0])
          v.route = findPath(s, v, gate, 2200, occupiedBlockerTiles(list, v, ctx.player))
          v.bestGoalDist = v.route.length ? v.route.length + dist(v, v.route[0]) : 0
        } else {
          v.state = 'idle'
          v.timer = 0.5
        }
        continue
      }
      // If approaching final waypoint and someone is standing on it, finish cleanly instead of shoving.
      if (v.route.length === 1 && hasBlockerAt(next, list, v, ctx.player, 0.72)) {
        if (v.targetItem) {
          const o = s.island.items[key(v.targetItem.x, v.targetItem.z)]
          if (o && isNearItem(s, o, v, 1.72)) {
            v.route = []
            v.targetItem = null
            boardAttraction(v, o, list, s, ctx)
            continue
          }
        } else if (v.state === 'walk' && dist(v, next) < 1.25) {
          v.route = []
          v.moving = false
          v.speed = 0
          v.state = 'idle'
          v.timer = 1.8 + (ctx.random?.() ?? Math.random()) * 2.0
          continue
        }
      }
      const dx = next.x - v.x,
        dz = next.z - v.z,
        d = Math.hypot(dx, dz)
      const step = Math.min(d, VISITOR_SPEED * dt)
      let moved = false
      if (d > 1e-4) {
        const steered = steerWalkingStep(v, dx / d, dz / d, step, list, s, ctx.player)
        const candX = v.x + steered.x * step
        const candZ = v.z + steered.z * step
        const straightX = v.x + (dx / d) * step
        const straightZ = v.z + (dz / d) * step
        if (canWalkStep(s, v.x, v.z, candX, candZ)) {
          v.x = candX
          v.z = candZ
          moved = true
        } else if (canWalkStep(s, v.x, v.z, straightX, straightZ)) {
          v.x = straightX
          v.z = straightZ
          moved = true
        }
        const targetAng = Math.atan2(steered.x, steered.z)
        const dAng = Math.atan2(Math.sin(targetAng - v.angle), Math.cos(targetAng - v.angle))
        v.angle += dAng * Math.min(1, dt * 11)
      }
      v.moving = moved
      v.speed = moved ? VISITOR_SPEED : 0
      v.walkTime = (v.walkTime || 0) + dt
      v.wpTime = (v.wpTime || 0) + dt
      if (d <= step + 0.08) {
        if (v.route.length > 1 || !hasBlockerAt(next, list, v, ctx.player, 0.55)) {
          v.x = next.x
          v.z = next.z
        }
        v.route.shift()
        v.wpTime = 0
        v.stuckTime = 0
      } else {
        // Oscillation-proof and detour-safe net-progress monitor: advancing along A* waypoints
        // reduces remaining path distance monotonically even while rounding large facilities.
        const walkRem = v.route.length + dist(v, next)
        if (!Number.isFinite(v.bestGoalDist)) v.bestGoalDist = walkRem
        if (walkRem < v.bestGoalDist - 0.25) {
          v.bestGoalDist = walkRem
          v.stuckTime = 0
          v.stuckCount = 0
        } else {
          v.stuckTime = (v.stuckTime || 0) + (moved ? dt : dt * 2.5)
        }
        if (v.state === 'walk' && v.walkTime >= 16) {
          v.route = []
          v.targetItem = null
          v.state = 'idle'
          v.moving = false
          v.speed = 0
          v.walkTime = 0
          v.timer = 1.2
        } else if (v.stuckTime >= 0.8 || v.wpTime >= 1.5) {
          recoverBlockedWalker(v, list, s, ctx)
        }
      }
      continue
    }

    // 5. Idle — pick next facility or stroll spot
    v.moving = false
    v.speed = 0
    v.stuckTime = 0
    v.wpTime = 0
    v.walkTime = 0
    if (!openTile(s, round(v.x), round(v.z))) {
      const safe = nearestOpenTile(s, v)
      v.x = safe.x
      v.z = safe.z
    }
    v.timer -= dt
    if (v.timer <= 0) chooseNextAction(v, list, s, ctx)
  }

  separateWalkingVisitors(list, s, ctx.player, dt)
  maybeEnterQuiet()
  return removed
}

export function nearbyVisitors(list, player, range = VISITOR_NAMETAG_RANGE) {
  if (!Array.isArray(list) || !player) return []
  const near = []
  for (const v of list) {
    if (!v || v.state === 'leaving' || v.state === 'party') continue
    const d = dist(v, player)
    if (d <= range) near.push({ visitor: v, dist: d })
  }
  near.sort((a, b) => a.dist - b.dist)
  return near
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
