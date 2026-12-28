import { initRelief, canStep, levelAt, NORTH_FALL } from './landform.js'
import { riverAt, beachWidth, outerGround, isOutdoorArea, isSea } from './town.js'
import {
  rooms,
  spaces,
  spaceId,
  housePlan,
  houseStyles,
  facilities,
  inside,
  key,
  size,
  maxItemSpan,
  tiles,
  rand,
  round,
  passable,
  isTree,
  isCoaster,
  isPlant,
  dist,
  cell,
  clamp,
} from './catalog.js'
import { isCrop, stageOf } from './farm.js'
import { trackProblem } from './tram.js'

export const SAVE = 'pomelo-isle-v1'
const SIZE = 50
const newArea = (w, h, floor) => ({ w, h, ground: Array(w * h).fill(floor), items: {} })
export { isSea }
export const ground = (area, x, z) =>
  inside(area, x, z) ? area.ground[z * area.w + x] : isOutdoorArea(area) ? outerGround(x, z) : 'water'
export function paint(area, x, z, id) {
  area.ground[z * area.w + x] = id
}
export function put(area, id, x, z, rot = 0, attrs = {}) {
  return (area.items[key(x, z)] = { id, x, z, rot, ...attrs })
}
export function itemAt(area, x, z, layer = 'any') {
  // Multi-tile objects are anchored at the northwest corner.
  for (let i = 0; i < maxItemSpan; i++)
    for (let j = 0; j < maxItemSpan; j++) {
      const o = area.items[key(x - i, z - j)]
      if (!o) continue
      const [w, h] = size(o.id, o.rot)
      if (i < w && j < h && (layer === 'any' || o.id === layer)) return o
    }
}
export function itemDistance(p, o) {
  let best = Infinity
  for (const [tx, tz] of tiles(o)) best = Math.min(best, dist(p, { x: tx, z: tz }))
  return best
}
export function atHome(s, x, z, house = s.house) {
  return !s.inside && Math.abs(x - house.x) <= 2 && Math.abs(z - house.z) <= 1
}
export const areaKey = (s) => (!s.inside ? 'island' : s.upstairs && s.loft ? 'loft' : 'room')
export const areaOf = (s) => s[areaKey(s)]
// Stairs are a 2 × 2 step block plus a two-tile landing. (x, z) is the
// top-left corner of the whole footprint; rot 0 lands on the south side
// (the original bottom-left stairs), then east, north and west.
export const stairSize = (rot = 0) => (rot % 2 ? [3, 2] : [2, 3])
export const validStair = (st) =>
  !!st &&
  Number.isInteger(st.x) &&
  Number.isInteger(st.z) &&
  Number.isInteger(st.rot) &&
  st.rot >= 0 &&
  st.rot < 4
export function stairPose(area) {
  const st = area?.stairs
  if (validStair(st) && st.x >= 0 && st.z >= 0) {
    const [w, h] = stairSize(st.rot)
    if (st.x + w <= area.w && st.z + h <= area.h) return st
  }
  return { x: 1, z: Math.max(0, area.h - 3), rot: 0 }
}
export function stairBlock(pose) {
  return {
    x: pose.rot === 3 ? pose.x + 1 : pose.x,
    z: pose.rot === 2 ? pose.z + 1 : pose.z,
  }
}
export function stairPivot(pose) {
  const block = stairBlock(pose)
  return { x: block.x + 0.5, z: block.z + 0.5 }
}
export function stairSpot(pose) {
  const { x, z, rot } = pose
  return rot === 0
    ? { x: x + 1, z: z + 2 }
    : rot === 1
      ? { x: x + 2, z: z }
      : rot === 2
        ? { x, z }
        : { x, z: z + 1 }
}
// Direction walked from the landing up into the steps.
export function stairAscent(pose) {
  const { rot } = pose
  return rot === 0
    ? { x: 0, z: -1 }
    : rot === 1
      ? { x: -1, z: 0 }
      : rot === 2
        ? { x: 0, z: 1 }
        : { x: 1, z: 0 }
}
export function stairCells(pose) {
  const [w, h] = stairSize(pose.rot)
  const cells = []
  for (let dz = 0; dz < h; dz++) for (let dx = 0; dx < w; dx++) cells.push([pose.x + dx, pose.z + dz])
  return cells
}
export const stairLanding = (s) => stairSpot(stairPose(areaOf(s)))
export function onStair(s, x, z, includeLanding = false) {
  if (!s.inside || !s.loft) return false
  const { x: sx, z: sz, rot } = stairPose(areaOf(s))
  const dx = x - sx,
    dz = z - sz
  if (dx < 0 || dz < 0) return false
  if (rot % 2 === 0) {
    if (dx > 1) return false
    if (rot === 0) return dz < 2 || (includeLanding && dz === 2)
    return dz >= 1 ? dz <= 2 : includeLanding && dz === 0
  }
  if (dz > 1) return false
  if (rot === 1) return dx < 2 || (includeLanding && dx === 2)
  return dx >= 1 ? dx <= 2 : includeLanding && dx === 0
}
export const entry = (s) =>
  s.inside
    ? s.upstairs
      ? stairLanding(s)
      : { x: Math.floor(s.room.w / 2), z: s.room.h - 1 }
    : { x: s.house.x, z: s.house.z + 2 }
export function walkable(s, x, z) {
  const a = areaOf(s)
  if (!inside(a, x, z) || atHome(s, x, z) || onStair(s, x, z)) return false
  const o = itemAt(a, x, z)
  return ground(a, x, z) === 'water' ? o?.id === 'bridge' : passable(o)
}
export function stairProblem(s, pose) {
  if (!s.inside || !validStair(pose) || pose.x < 0 || pose.z < 0) return '超出可建范围了'
  const a = areaOf(s)
  const [w, h] = stairSize(pose.rot)
  if (pose.x + w > a.w || pose.z + h > a.h) return '超出可建范围了'
  const door = s.upstairs ? null : { x: Math.floor(a.w / 2), z: a.h - 1 }
  const block = stairBlock(pose)
  for (const [cx, cz] of stairCells(pose)) {
    if (door && cx === door.x && cz === door.z) return '给家门口留条路吧'
    if (itemAt(a, cx, cz)) return '这里已经有东西了'
    if (
      cx >= block.x &&
      cx <= block.x + 1 &&
      cz >= block.z &&
      cz <= block.z + 1 &&
      cx === round(s.player.x) &&
      cz === round(s.player.z)
    )
      return '这里站着自己呀'
  }
  return ''
}
export function goNear(s, p, radius = 0) {
  const a = areaOf(s)
  const start = cell(s.player),
    queue = [{ ...start, prev: null }]
  const seen = new Set([key(start.x, start.z)])
  // Shortest route to a reachable spot, including when tapping an occupied object.
  for (let n = 0; n < queue.length; n++) {
    const cur = queue[n]
    if (dist(cur, p) <= radius + 0.001 && Math.abs(levelAt(a, cur.x, cur.z) - levelAt(a, p.x, p.z)) <= 1) {
      const route = []
      for (let t = cur; t.prev; t = t.prev) route.push({ x: t.x, z: t.z })
      if (!route.length && dist(s.player, cur) > 0.06) route.push({ x: cur.x, z: cur.z })
      return route.reverse()
    }
    for (const [dx, dz] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const x = cur.x + dx,
        z = cur.z + dz,
        k = key(x, z)
      if (seen.has(k) || !inside(a, x, z) || !walkable(s, x, z) || !canStep(a, cur, x, z)) continue
      if (dx && dz && (!walkable(s, x, cur.z) || !walkable(s, cur.x, z))) continue
      seen.add(k)
      queue.push({ x, z, prev: cur })
    }
  }
  return null
}
export function goNearItem(s, o, radius = 1.42) {
  const a = areaOf(s)
  const cells = tiles(o).map(([x, z]) => ({ x, z }))
  const reached = (cur) =>
    cells.some((t) => dist(cur, t) <= radius + 0.001 && Math.abs(levelAt(a, cur.x, cur.z) - levelAt(a, t.x, t.z)) <= 1)
  const start = cell(s.player),
    queue = [{ ...start, prev: null }]
  const seen = new Set([key(start.x, start.z)])
  for (let n = 0; n < queue.length; n++) {
    const cur = queue[n]
    if (reached(cur)) {
      const route = []
      for (let t = cur; t.prev; t = t.prev) route.push({ x: t.x, z: t.z })
      if (!route.length && dist(s.player, cur) > 0.06) route.push({ x: cur.x, z: cur.z })
      return route.reverse()
    }
    for (const [dx, dz] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const x = cur.x + dx,
        z = cur.z + dz,
        k = key(x, z)
      if (seen.has(k) || !inside(a, x, z) || !walkable(s, x, z) || !canStep(a, cur, x, z)) continue
      if (dx && dz && (!walkable(s, x, cur.z) || !walkable(s, cur.x, z))) continue
      seen.add(k)
      queue.push({ x, z, prev: cur })
    }
  }
  return null
}
export function nearestSpace(s, p) {
  const a = areaOf(s)
  let best = null,
    d = Infinity
  for (let z = 0; z < a.h; z++)
    for (let x = 0; x < a.w; x++) {
      const r = dist(p, { x, z })
      if (r < d && walkable(s, x, z)) {
        best = { x, z }
        d = r
      }
    }
  return best
}

function makeIsland() {
  const a = newArea(SIZE, SIZE, 'grass'),
    random = rand(92814)
  for (let z = 0; z < SIZE; z++)
    for (let x = 0; x < SIZE; x++) {
      // Only the southern edge faces the open bay; north, west and east join the coastal town.
      const coast = 49 - z
      if (coast < beachWidth(x)) paint(a, x, z, 'sand')
      if (
        riverAt(x, z) ||
        ((x - 11) / 4.2) ** 2 + ((z - 14) / 3.4) ** 2 < 1 ||
        ((x - 36) / 3) ** 2 + ((z - 38) / 2.6) ** 2 < 1
      )
        paint(a, x, z, 'water')
    }
  for (const z of [9, 23, 37])
    for (let x = 0; x < a.w; x++) {
      if (ground(a, x, z) === 'water') put(a, 'bridge', x, z)
    }
  a.waterwaysUpdated = true
  // Paths linking the front step to the southern beach and the surrounding town avenues.
  const path = (x, z) => {
    if (ground(a, x, z) === 'grass') paint(a, x, z, 'dirt')
  }
  for (let z = 22; z < 49; z++) {
    const x = z <= 26 ? [20, 20, 21, 22, 23][z - 22] : round(22 + 1.2 * Math.cos((z - 26) * 0.56))
    path(x, z)
    path(x + (z < 26 ? 1 : -1), z)
  }
  for (let x = 23; x <= 49; x++) {
    path(x, 23 + Math.max(0, 25 - x))
    if (x >= 44) path(x, 22)
  }
  for (let x = 0; x <= 22; x++) {
    const pz = x < 6 ? 25 : 26 - round(1.6 * Math.sin((22 - x) / 3))
    path(x, pz)
    if (x < 6) path(x, 24)
  }
  for (let z = 0; z <= 15; z++) {
    path(18, z)
    path(19, z)
  }
  const layout = {
    apple: [
      [17, 26],
      [24, 20],
      [31, 26],
      [16, 18],
      [24, 33],
      [34, 19],
    ],
    orange: [
      [25, 22],
      [16, 22],
      [32, 21],
      [18, 31],
      [26, 16],
    ],
    peach: [
      [15, 28],
      [32, 30],
      [22, 16],
      [11, 23],
    ],
    pine: [
      [15, 20],
      [18, 17],
      [20, 16],
      [25, 17],
      [31, 18],
      [33, 23],
      [13, 26],
      [30, 32],
      [15, 32],
    ],
    fence: [
      [17, 23],
      [18, 23],
      [19, 23],
      [22, 23],
      [23, 23],
      [24, 23],
    ],
    mailbox: [[21, 23]],
    sign: [[25, 25]],
    lamp: [[19, 24]],
    bench: [[18, 25]],
    rocks: [
      [25, 28],
      [31, 25],
      [15, 24],
      [19, 29],
      [25, 18],
    ],
    stump: [[20, 28]],
    mushroom: [
      [19, 28],
      [16, 27],
      [24, 21],
      [31, 29],
    ],
    bush: [
      [17, 24],
      [23, 22],
      [18, 28],
      [24, 29],
      [31, 24],
      [26, 20],
      [22, 18],
      [16, 25],
    ],
    hydrangea: [
      [18, 24],
      [24, 24],
      [25, 29],
      [30, 27],
      [17, 28],
      [22, 22],
    ],
    daisy: [
      [20, 25],
      [18, 27],
      [25, 24],
      [24, 27],
      [21, 29],
      [19, 27],
      [26, 22],
      [26, 29],
      [31, 28],
      [23, 21],
      [16, 24],
    ],
    tulip: [
      [22, 24],
      [23, 24],
      [17, 27],
      [20, 29],
      [25, 27],
      [30, 26],
      [17, 25],
      [24, 22],
    ],
    sunflower: [
      [26, 24],
      [26, 25],
      [21, 28],
      [16, 28],
      [30, 23],
    ],
    poppy: [
      [18, 26],
      [24, 28],
      [23, 29],
      [30, 28],
      [23, 20],
    ],
  }
  for (const [id, pts] of Object.entries(layout))
    for (const [x, z] of pts) {
      if (Math.abs(x - 20) <= 2 && Math.abs(z - 21) <= 1) continue
      if (ground(a, x, z) === 'water') continue
      if (ground(a, x, z) === 'dirt' && !['mailbox', 'sign'].includes(id)) paint(a, x, z, 'grass')
      put(a, id, x, z)
    }
  const pool = [
    'pine',
    'orange',
    'apple',
    'peach',
    'pine',
    'orange',
    'bush',
    'bush',
    'daisy',
    'daisy',
    'tulip',
    'sunflower',
    'mushroom',
    'rocks',
    'rocks',
    'poppy',
    'hydrangea',
  ]
  const landings = new Set(['29,9', '33,9', '26,23', '29,23', '23,37', '26,37', '33,37', '39,37'])
  for (let z = 1; z < 49; z++)
    for (let x = 1; x < 49; x++) {
      if (
        ground(a, x, z) !== 'grass' ||
        itemAt(a, x, z) ||
        landings.has(key(x, z)) ||
        (x >= 15 && x <= 32 && z >= 17 && z <= 32) ||
        random() > 0.25
      )
        continue
      const id = pool[Math.floor(random() * pool.length)]
      if (isTree({ id }) && Object.values(a.items).some((o) => isTree(o) && dist(o, { x, z }) < 2.6)) continue
      put(a, id, x, z)
    }
  return a
}
function makeRoom() {
  const a = newArea(rooms[0].w, rooms[0].h, 'oak')
  for (const [id, x, z, r] of [
    ['bed', 0, 0],
    ['side', 1, 0],
    ['shelf', 2, 0],
    ['plantstand', 4, 0],
    ['clock', 5, 0],
    ['cupboard', 6, 0],
    ['fridge', 7, 0],
    ['sofa', 0, 3, 1],
    ['lowtable', 2, 3],
    ['lampstand', 0, 5],
    ['table', 5, 2],
    ['chair', 6, 3, 2],
    ['stool', 5, 3],
    ['pot', 7, 5],
    ['gramophone', 7, 2],
    ['bear', 1, 1],
  ])
    put(a, id, x, z, r)
  return a
}
export function freshWorld() {
  const state = {
    version: 1,
    island: makeIsland(),
    room: makeRoom(),
    upstairs: false,
    house: { x: 20, z: 21, level: 0, style: 'classic', space: 'large', stash: { room: [], loft: [] } },
    player: { x: 23, z: 26, angle: -0.13 },
    inside: false,
    bag: {},
    sound: true,
    zoom: 1,
    chase: false,
  }
  initRelief(state)
  return state
}
function ensureStash(s) {
  const house = (s.house ||= {})
  if (!house.stash || typeof house.stash !== 'object') house.stash = {}
  if (!Array.isArray(house.stash.room)) house.stash.room = []
  if (!Array.isArray(house.stash.loft)) house.stash.loft = []
  return house.stash
}
function clampStair(st, w, h) {
  const [sw, sh] = stairSize(st.rot)
  return { x: clamp(st.x, 0, w - sw), z: clamp(st.z, 0, h - sh), rot: st.rot }
}
function defaultStair(w, h) {
  return { x: 1, z: Math.max(0, h - 3), rot: 0 }
}
function normalizeStairs(area, hasStairs) {
  if (!area.stairs) return
  if (!hasStairs || !validStair(area.stairs)) {
    delete area.stairs
    return
  }
  const [w, h] = stairSize(area.stairs.rot)
  if (area.stairs.x < 0 || area.stairs.z < 0 || area.stairs.x + w > area.w || area.stairs.z + h > area.h)
    delete area.stairs
}
const clearCell = (area, blocked, o) =>
  tiles(o).every(([x, z]) => inside(area, x, z) && !blocked.has(key(x, z)))
// Shrink or grow one interior while keeping the top-centre anchor used by
// extend(). Furniture that no longer fits is parked in the stash with the
// same coordinate shift, so a later switch back restores it in place.
function resizeArea(area, w, h, stash, floor, { room = false, hasStairs = false } = {}) {
  const dx = Math.floor(w / 2) - Math.floor(area.w / 2)
  const next = newArea(w, h, floor)
  for (let z = 0; z < Math.min(area.h, h); z++)
    for (let x = 0; x < area.w; x++) {
      const nx = x + dx
      if (nx >= 0 && nx < w) next.ground[z * w + nx] = area.ground[z * area.w + x]
    }
  // Stairs follow the room's centre when the footprint resizes; untouched
  // default stairs are recomputed at the bottom-left of the new size.
  const custom = hasStairs && validStair(area.stairs)
  const stairs = hasStairs
    ? custom
      ? clampStair({ ...area.stairs, x: area.stairs.x + dx }, w, h)
      : defaultStair(w, h)
    : null
  if (custom) next.stairs = stairs
  const blocked = new Set()
  if (stairs) for (const [x, z] of stairCells(stairs)) blocked.add(key(x, z))
  if (room) blocked.add(key(Math.floor(w / 2), h - 1))
  for (const o of stash) o.x += dx
  for (const o of Object.values(area.items)) {
    const moved = { ...o, x: o.x + dx }
    if (clearCell(next, blocked, moved)) put(next, moved.id, moved.x, moved.z, moved.rot, moved)
    else stash.push(moved)
  }
  for (let i = 0; i < stash.length; ) {
    const o = stash[i]
    if (
      clearCell(next, blocked, o) &&
      tiles(o).every(([x, z]) => !itemAt(next, x, z))
    ) {
      put(next, o.id, o.x, o.z, o.rot, o)
      stash.splice(i, 1)
    } else i++
  }
  return next
}
function fitSpaceAreas(s, space) {
  const plan = housePlan(s.house.level, space)
  const stash = ensureStash(s)
  if (s.room.w !== plan.w || s.room.h !== plan.h)
    s.room = resizeArea(s.room, plan.w, plan.h, stash.room, 'oak', {
      room: true,
      hasStairs: !!plan.loft,
    })
  if (plan.loft && s.loft && (s.loft.w !== plan.loft.w || s.loft.h !== plan.loft.h))
    s.loft = resizeArea(s.loft, plan.loft.w, plan.loft.h, stash.loft, 'wood', {
      hasStairs: true,
    })
}
export function setSpace(s, space) {
  if (!spaces.some((t) => t.id === space) || spaceId(s.house.space) === space) return false
  s.house.space = space
  fitSpaceAreas(s, space)
  return true
}
export function extend(s) {
  const next = rooms[s.house.level + 1]
  if (!next) return false
  const oldW = s.room.w
  s.house.level++
  const space = spaceId(s.house.space)
  s.house.space = space
  const plan = housePlan(s.house.level, space)
  if (plan.loft && !s.loft) s.loft = newArea(plan.loft.w, plan.loft.h, 'wood')
  fitSpaceAreas(s, space)
  if (s.inside) s.player.x += Math.floor(plan.w / 2) - Math.floor(oldW / 2)
  return true
}
export function mature(s, now = Date.now()) {
  let dirty = false
  for (const obj of Object.values(s.island.items)) {
    if (obj.ready && now >= obj.ready && !(isTree(obj) && !s.inside && dist(s.player, obj) < 0.8)) {
      delete obj.ready
      delete obj.wet
      delete obj.span
      delete obj.stage
      dirty = true
    } else if (obj.span && isCrop(obj)) {
      // Reaching the next stage dries the bed, so it can be watered again.
      const stage = stageOf(obj, now)
      if (stage !== obj.stage) {
        obj.stage = stage
        delete obj.wet
        dirty = true
      }
    }
    if (obj.refill && now >= obj.refill) {
      delete obj.refill
      delete obj.hits
      dirty = true
    }
  }
  return dirty
}
export function canBuild(s, id, x, z, rot = 0, moving = null) {
  if (s.inside && isCoaster({ id })) return '过山车只能在室外建造'
  if (s.inside && Object.hasOwn(facilities, id)) return '游乐设施只能摆放在室外'
  const rail = id === 'tramTrack' || id === 'tramStop'
  if (s.inside && rail) return '有轨电车只能在室外建造'
  const a = areaOf(s),
    door = entry(s)
  const base =
    id === 'house'
      ? Array.from({ length: 15 }, (_, i) => [x + (i % 5) - 2, z + Math.floor(i / 5) - 1])
      : tiles({ id, x, z, rot })
  if (id === 'house') base.push([x, z + 2])
  for (const [cx, cz] of base) {
    if (!inside(a, cx, cz)) return '超出可建范围了'
    if (onStair(s, cx, cz, true)) return '给楼梯和落脚处留点空间'
    if (levelAt(a, cx, cz) !== levelAt(a, x, z)) return '地面有高低差，请先整平'
    if (id !== 'house' && (atHome(s, cx, cz) || (cx === door.x && cz === door.z))) return '给家门口留条路吧'
    if (!passable({ id }) && cx === round(s.player.x) && cz === round(s.player.z)) return '这里站着自己呀'
    const soil = ground(a, cx, cz),
      o = itemAt(a, cx, cz)
    if (rail) {
      const msg = trackProblem(a, { x, z }, moving)
      if (msg) return msg
      if (id === 'tramStop' && o?.id === 'tramTrack') continue
      if (id === 'tramTrack' && o?.id === 'bridge' && !o.tram) continue
      if (id === 'tramTrack' && o?.tram) return '栈桥上已经铺了轨道'
      if (soil === 'water') return id === 'tramTrack' ? '先在水面架好木栈桥再铺轨' : '车站需要建在陆地上'
    }
    if (id === 'bridge' && soil !== 'water') return '把栈桥架在水面上吧'
    if (id !== 'bridge' && soil === 'water') return '这里是水面，先铺一块地吧'
    if (isPlant({ id }) && !['dirt', 'soil'].includes(soil)) return '植物只能在泥土或黑土里播种'
    if (o && !(moving && o.x === moving.x && o.z === moving.z) && !(o.id === 'hole' && isPlant({ id })))
      return '这里已经有东西了'
  }
  return ''
}
// The old row scan stopped at x=36, two tiles short of the east bank.
// Only complete the original span once, so later demolition stays permanent.
function migratePondBridge(a) {
  const z = 37
  for (let x = 33; x <= 39; x++) {
    const bank = x === 33 || x === 39
    if (ground(a, x, z) !== (bank ? 'grass' : 'water') || levelAt(a, x, z) !== 0) return
    const o = itemAt(a, x, z)
    if (x >= 34 && x <= 36) {
      if (o?.id !== 'bridge' || o.rot) return
    } else if (o) return
  }
  for (const x of [37, 38]) put(a, 'bridge', x, z)
}
// Old islands raised the river above the beach and both bridge approaches.
// Check the entire original channel before changing any height.
function migrateNorthRiver(a) {
  if (levelAt(a, 29, 9) !== 0 || levelAt(a, 33, 9) !== 0) return
  const channel = []
  for (let z = 0; z < NORTH_FALL; z++)
    for (let x = 22; x <= 33; x++) {
      const water = ground(a, x, z) === 'water'
      if (water !== riverAt(x, z)) return
      if (!water) continue
      if (levelAt(a, x, z) !== 1) return
      const o = itemAt(a, x, z)
      if (z === 9) {
        if (o?.id !== 'bridge' || o.rot) return
      } else if (o) return
      channel.push(z * a.w + x)
    }
  for (const i of channel) a.heights[i] = 0
}
// Migrate retired artwork once. Retain the original drawing data and its
// coordinates in the save, without loading or rendering user-supplied images.
function migrateArtwork(s) {
  const archive = { images: s.designs || {} }
  for (const name of ['island', 'room']) {
    const a = s[name]
    archive[name] = { tiles: a.patterns || {}, walls: {} }
    for (let i = 0; i < a.ground.length; i++) {
      if (a.ground[i] === 'art') a.ground[i] = name === 'room' ? 'oak' : 'grass'
    }
    for (const [k, o] of Object.entries(a.items)) {
      if (o.id !== 'wallart') continue
      archive[name].walls[k] = o.design
      o.id = 'plaster'
      delete o.design
    }
    delete a.patterns
  }
  if (Object.keys(archive.images).length) s.retiredArtwork = archive
  delete s.designs
  delete s.lastDesign
}
export function parseWorld(raw) {
  const s = JSON.parse(raw)
  if (
    s?.version === 1 &&
    s.island?.ground.length === 2500 &&
    s.room?.items &&
    Array.isArray(s.room.ground) &&
    s.island.items &&
    s.house &&
    s.player &&
    rooms[s.house.level]
  ) {
    if (!Object.hasOwn(houseStyles, s.house.style)) s.house.style = 'classic'
    s.house.space = spaceId(s.house.space)
    const upper = rooms[s.house.level].loft
    if (upper && !s.loft) s.loft = newArea(upper.w, upper.h, 'wood')
    normalizeStairs(s.room, !!upper)
    if (upper && s.loft) normalizeStairs(s.loft, true)
    fitSpaceAreas(s, s.house.space)
    s.upstairs = !!(s.inside && s.loft && s.upstairs)
    s.zoom = clamp(s.zoom || 1, 0.7, 1.55)
    s.chase = !!s.chase
    delete s.weather
    if (Array.isArray(s.savedOutfits))
      s.savedOutfits = s.savedOutfits.filter((o) => o && typeof o === 'object' && typeof o.top === 'string').slice(0, 4)
    else delete s.savedOutfits
    initRelief(s)
    if (!s.island.waterwaysUpdated) {
      migratePondBridge(s.island)
      migrateNorthRiver(s.island)
      s.island.waterwaysUpdated = true
    }
    migrateArtwork(s)
    mature(s)
    return s
  }
  throw new Error('Invalid island')
}
export function loadWorld(storage) {
  try {
    return parseWorld((storage || window.localStorage).getItem(SAVE))
  } catch {
    /* Fresh world if the browser blocks access or the save is unreadable. */
  }
  return freshWorld()
}
