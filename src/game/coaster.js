import { clamp, inside, isCoaster, key } from './catalog.js'
import { levelAt } from './landform.js'
import { trackPoint } from './tram.js'

export const MAX_LIFT = 8
export const LIFT_STEP = 0.5
export const RAIL_BASE = 0.36
export const GAUGE = 0.46
export const SEAT = 0.39
export const DRIVES = { normal: '普通', boost: '加速', brake: '刹车' }
export const STUNTS = {
  left: { label: '左翻滚', width: 3 },
  right: { label: '右翻滚', width: 3 },
  loop: { label: '垂直回环', width: 5 },
}
const STEPS = 8
const TAU = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const angleMix = (a, b, t) => a + t * Math.atan2(Math.sin(b - a), Math.cos(b - a))

// Only the centre carries the saved stunt. A turn or station can never
// become part of an inversion, even if the two straights are adjacent.
function straight(path, center, radius) {
  const first = center - radius, last = center + radius
  if (first < 1 || last >= path.length) return false
  const a = path[first - 1], b = path[first]
  for (let i = first; i <= last; i++) {
    const p = path[i], q = path[(i + 1) % path.length]
    if (q.x - p.x !== b.x - a.x || q.z - p.z !== b.z - a.z) return false
  }
  return true
}

export function stuntAt(path, index) {
  for (let i = Math.max(1, index - 2); i <= Math.min(index + 2, path.length - 1); i++) {
    const kind = path[i].stunt
    if (kind && Math.abs(i - index) <= STUNTS[kind]?.width / 2) return i
  }
  return -1
}

export function setStunt(path, index, kind) {
  if (kind && !Object.hasOwn(STUNTS, kind)) return { error: '未知的特技轨道' }
  const old = stuntAt(path, index)
  const next = path.slice()
  if (old >= 0) {
    next[old] = { ...next[old] }
    delete next[old].stunt
  }
  if (!kind) return { path: next, selected: index }
  const { width } = STUNTS[kind], radius = (width - 1) / 2
  // A tap anywhere in a suitable run works, preferring the centred fit.
  for (let d = 0; d <= radius; d++) {
    for (const i of d ? [index - d, index + d] : [index]) {
      if (!straight(next, i, radius)) continue
      if (next.slice(i - radius, i + radius + 1).some((_, j) => stuntAt(next, i - radius + j) >= 0)) continue
      next[i] = { ...next[i], stunt: kind }
      return { path: next, selected: i }
    }
  }
  return { error: STUNTS[kind].label + '需要连续 ' + width + ' 格空闲直轨，不含车站和弯道' }
}

// The first tile is the station. The final edge is implicit and subject to
// exactly the same adjacency and grade limits as every other edge.
export function loopProblem(path) {
  if (path.length < 4) return '至少画 4 格，围成一圈'
  const seen = new Set()
  let prev = path.at(-1), end = 0
  for (const [i, p] of path.entries()) {
    const k = key(p.x, p.z)
    if (seen.has(k)) return '路线不能重叠，请绕开已画的格子'
    if (Math.abs(p.x - prev.x) + Math.abs(p.z - prev.z) !== 1) return '轨道还没有首尾相连'
    if (!Number.isInteger(p.lift) || p.lift < 0 || p.lift > MAX_LIFT ||
      Math.abs(p.lift - prev.lift) > 1 || !Object.hasOwn(DRIVES, p.drive))
      return '请检查轨道的高度和类型'
    if (p.stunt) {
      if (!Object.hasOwn(STUNTS, p.stunt)) return '未知的特技轨道'
      const radius = (STUNTS[p.stunt].width - 1) / 2
      if (i - radius <= end || !straight(path, i, radius)) return '特技轨道需要独立的连续直道'
      end = i + radius
    }
    seen.add(k)
    prev = p
  }
  return path[0].lift || path[0].drive !== 'normal' ? '车站必须保持在地面' : ''
}

export function coasterHills(path) {
  const n = path.length
  const crest = Math.min(7, Math.floor(n / 3))
  const peak = Math.max(1, crest - 1)
  return path.map((p, i) => {
    const first = Math.max(0, peak - Math.abs(i - crest))
    const second = Math.max(0, Math.min(4, i - crest - peak, n - i))
    return { ...p, lift: Math.max(first, second) }
  })
}

// Raise or lower just enough of both approaches to keep a continuous slope.
// Distance wraps around the station, which always stays at level zero.
export function adjustLift(path, index, delta) {
  const n = path.length
  const lift = path[index].lift + delta
  if (lift < 0 || lift > Math.min(MAX_LIFT, index, n - index)) return null
  return path.map((p, i) => {
    const d = Math.abs(index - i), reach = Math.min(d, n - d)
    const next = clamp(p.lift, lift - reach, lift + reach)
    return next === p.lift ? p : { ...p, lift: next }
  })
}

// One full twist on a raised crest. At the inverted midpoint the passenger
// hangs below the rails, so even a flat design needs overhead clearance.
function twist(sections, i, sample) {
  const center = sections[i]
  const direction = center.stunt === 'left' ? -1 : 1
  const rise = (2.55 - RAIL_BASE) * (1 - center.lift / MAX_LIFT)
  for (let j = i - 1; j <= i + 1; j++) {
    const p = sections[j]
    p.feature = center.stunt
    p.samples = Array.from({ length: 17 }, (_, k) => {
      const q = sample(p, j, k / 16)
      const t = (j - i + 1 + k / 16) / 3
      q.y += rise * Math.sin(Math.PI * t) ** 2
      q.pitch = -Math.atan(-Math.tan(q.pitch) + rise * Math.PI / 3 * Math.sin(TAU * t))
      q.roll += direction * TAU * ease(t)
      return q
    })
  }
}

// The circular loop has separate entry and exit lanes. Cross over laterally
// near the crown where the train runs backwards along the original heading.
// A constant yaw through each vertical avoids the 180° Euler flip there.
function verticalLoop(sections, i) {
  const center = sections[i], angle = center.samples[0].angle
  const radius = 1.95, offset = 0.46, base = RAIL_BASE + 0.24 + center.lift * 0.12
  const forward = Math.sin(angle), across = Math.cos(angle)
  for (let j = i - 2; j <= i + 2; j++) {
    const section = sections[j], part = j - i
    section.feature = 'loop'
    const entry = part === -2, approach = entry || part === 2
    const edge = entry ? section.samples[0] : section.samples.at(-1)
    const steps = approach ? 16 : 24
    section.samples = Array.from({ length: steps + 1 }, (_, k) => {
      const t = k / steps
      let s, x, y, yaw, pitch, roll = 0
      if (approach) {
        const u = entry ? t : 1 - t, dir = entry ? -1 : 1
        s = dir * 2.5 * (1 - u)
        x = dir * offset * ease(u)
        const slope = -Math.tan(edge.pitch)
        y = mix(edge.y, base, ease(u)) - dir * 2.5 * slope * u * (1 - u) ** 2
        const dy = slope * (1 - u) * (1 - 3 * u) - dir * (base - edge.y) * 6 * u * (1 - u) / 2.5
        const dx = -offset * 6 * u * (1 - u) / 2.5
        yaw = Math.atan(dx)
        pitch = -Math.atan2(dy, Math.hypot(1, dx))
        roll = edge.roll * (1 - ease(u))
      } else {
        const theta = TAU * (part + 1 + t) / 3
        const u = clamp((theta / Math.PI - 0.65) / 0.7, 0, 1)
        s = radius * Math.sin(theta)
        x = offset * (2 * ease(u) - 1)
        y = base + radius * (1 - Math.cos(theta))
        const dx = 12 * offset * u * (1 - u) / (0.7 * Math.PI)
        const ds = radius * Math.cos(theta)
        yaw = dx ? Math.atan(dx / ds) : 0
        pitch = dx ? -Math.atan2(radius * Math.sin(theta), -Math.hypot(dx, ds)) : -theta
      }
      return {
        x: center.x + forward * s + across * x, y, z: center.z + across * s - forward * x,
        angle: angle + yaw, pitch, roll, index: j,
      }
    })
  }
}

// Bend the plan through quarter circles. Between tile centres use a monotone
// cubic in horizontal distance, with horizontal tangents at peaks and valleys.
export function coasterCourse(path) {
  const n = path.length
  const sections = path.map((p, i) => {
    const a = path[(i + n - 1) % n], b = path[(i + 1) % n]
    const ends = [[a.x - p.x, a.z - p.z], [b.x - p.x, b.z - p.z]]
    const turn = ends[0][0] * ends[1][1] - ends[0][1] * ends[1][0]
    return { ...p, ends, span: turn ? Math.PI / 4 : 1, bank: i ? -turn * 0.17 : 0 }
  })
  const at = (i) => sections[(i + n) % n]
  for (const [i, p] of sections.entries()) {
    const a = at(i - 1), b = at(i + 1)
    p.slope = (p.lift - a.lift) * (b.lift - p.lift) > 0
      ? 2 * LIFT_STEP * (b.lift - a.lift) / (a.span + 2 * p.span + b.span) : 0
  }
  function sample(p, i, t) {
    const a = t < 0.5 ? at(i - 1) : p, b = t < 0.5 ? p : at(i + 1)
    const gap = (a.span + b.span) / 2
    const u = (t < 0.5 ? 1 : 0) + (t - 0.5) * p.span / gap
    const dh = (b.lift - a.lift) * LIFT_STEP
    const c = gap * a.slope, d = gap * b.slope
    const h = 3 * dh - 2 * c - d, k = c + d - 2 * dh
    const y = RAIL_BASE + a.lift * LIFT_STEP + u * (c + u * (h + k * u))
    const slope = (c + u * (2 * h + 3 * k * u)) / gap
    const { x, z, angle } = trackPoint(p.ends, t)
    return {
      x: p.x + x, z: p.z + z, y, angle, pitch: -Math.atan(slope),
      roll: mix(a.bank, b.bank, ease(u)), index: i,
    }
  }
  for (const [i, p] of sections.entries()) {
    p.samples = Array.from({ length: STEPS + 1 }, (_, j) => sample(p, i, j / STEPS))
  }
  for (const [i, p] of sections.entries()) {
    if (p.stunt === 'loop') verticalLoop(sections, i)
    else if (p.stunt) twist(sections, i, sample)
  }
  const points = sections.flatMap((p) => p.samples.slice(0, -1))
  // Both rails, the parked car and the rider share this arc-length table.
  points.push(...points.splice(0, STEPS / 2))
  points.push({ ...points[0] })
  let length = 0
  for (const [i, p] of points.entries()) {
    const prev = points[i - 1]
    if (prev) length += Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z)
    p.distance = length
  }
  return { sections, points, length }
}

export function coasterNetwork(area) {
  const groups = new Map(), routes = new Map()
  for (const o of Object.values(area.items)) {
    if (!isCoaster(o)) continue
    if (!groups.has(o.station)) groups.set(o.station, [])
    groups.get(o.station).push(o)
  }
  for (const [station, path] of groups) {
    path.sort((a, b) => a.index - b.index)
    const start = path[0]
    if (key(start.x, start.z) !== station || loopProblem(path)) continue
    if (path.some((o, i) => o.index !== i || o.id !== (i ? 'coasterTrack' : 'coasterStation') ||
      !Number.isInteger(o.x) || !Number.isInteger(o.z) || !inside(area, o.x, o.z) ||
      area.items[key(o.x, o.z)] !== o || levelAt(area, o.x, o.z) !== levelAt(area, start.x, start.z))) continue
    routes.set(station, coasterCourse(path))
  }
  return routes
}

// Local lateral and vertical offsets in the banked, pitched car frame.
export function railOffset(p, side, up) {
  const x = side * Math.cos(p.roll) - up * Math.sin(p.roll)
  const y = side * Math.sin(p.roll) + up * Math.cos(p.roll)
  const z = y * Math.sin(p.pitch)
  return {
    x: p.x + x * Math.cos(p.angle) + z * Math.sin(p.angle),
    y: p.y + y * Math.cos(p.pitch),
    z: p.z - x * Math.sin(p.angle) + z * Math.cos(p.angle),
  }
}

export function coasterPoint({ points, length }, distance) {
  const s = ((distance % length) + length) % length
  let lo = 0, hi = points.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (points[mid].distance <= s) lo = mid
    else hi = mid
  }
  const a = points[lo], b = points[hi]
  const t = (s - a.distance) / (b.distance - a.distance)
  return {
    x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t),
    angle: angleMix(a.angle, b.angle, t),
    pitch: angleMix(a.pitch, b.pitch, t), roll: angleMix(a.roll, b.roll, t), index: a.index,
  }
}

export function stepCoaster(act, dt) {
  const { course } = act
  // A chain lift keeps the car moving uphill. Gravity, rolling resistance
  // and local drive/brake sections change speed along the actual 3D rail.
  while (dt > 0) {
    const step = Math.min(dt, 1 / 60)
    dt -= step
    if (act.dwell > 0) {
      act.dwell -= step
      continue
    }
    const { pitch, index } = act.car
    const { drive, feature } = course.sections[index]
    const speed = act.speed
    const motor = drive === 'boost' ? 12 : drive === 'brake' ? -14 : speed < 2.5 ? 4 : 0
    const acceleration = 9.8 * Math.sin(pitch) + motor - 0.045 * speed ** 2
    const remaining = course.length - act.phase
    const limit = Math.sqrt(2 * 8 * remaining)
    const lift = feature ? Math.min(4.8, speed + step * 7) : Math.min(1.5, speed + step * 4)
    act.speed = Math.min(limit, clamp(speed + step * acceleration, lift, 8))
    act.phase += act.speed * step
    if (act.phase >= course.length - 0.001) {
      act.laps++
      act.phase = act.speed = 0
      act.dwell = 1.2
    }
    act.car = coasterPoint(course, act.phase)
  }
}
