import { isTrack, key } from './catalog.js'
import { levelAt } from './landform.js'
import { directions } from './walls.js'

export const TRAM_SEAT = 0.69
export const TRAM_SCALE = { x: 1.14, y: 1.1, z: 1.18 }
// Half the unscaled roof width and the distance to the headlight lenses.
const HALF_WIDTH = 0.5345 * TRAM_SCALE.x
const HALF_LENGTH = 0.993 * TRAM_SCALE.z
const DWELL = 2.4
const SPEED = 2.6

// Relocating a stop leaves a rail in place. Only a lifted section of plain
// track is absent from the proposed layout.
export function trackMask(area, o, moving = null) {
  const h = levelAt(area, o.x, o.z)
  let mask = 0
  for (const [dx, dz, bit] of directions) {
    const other = area.items[key(o.x + dx, o.z + dz)]
    if (!isTrack(other) || (moving?.id === 'tramTrack' && other.x === moving.x && other.z === moving.z)) continue
    if (levelAt(area, other.x, other.z) === h) mask |= bit
  }
  return mask
}

const links = (mask) => directions.filter(([, , bit]) => mask & bit)

// Adding a tile can also turn an existing straight or bend into a junction.
export function trackProblem(area, p, moving) {
  const adjacent = links(trackMask(area, p, moving))
  const branch = '电车轨道不能分岔，平行线路请隔一格'
  if (adjacent.length > 2) return branch
  if (!isTrack(area.items[key(p.x, p.z)])) {
    for (const [dx, dz] of adjacent) {
      const other = area.items[key(p.x + dx, p.z + dz)]
      if (links(trackMask(area, other, moving)).length >= 2) return branch
    }
  }
  return ''
}

export function trackEnds(mask) {
  const sides = links(mask)
  if (sides.length === 2) return sides
  return mask & 12 ? directions.slice(2) : directions.slice(0, 2)
}

// Keep the rail as the stop's anchor. The platform goes beside a straight
// or outside a turn, never between the two arms of the bend.
export function platformSides(mask) {
  const [[ax, az], [bx, bz]] = trackEnds(mask)
  const x = -(ax + bx), z = -(az + bz)
  if (x && z) return [{ x, z }, { x, z: 0 }, { x: 0, z }]
  return ax ? [{ x: 0, z: -1 }, { x: 0, z: 1 }] : [{ x: -1, z: 0 }, { x: 1, z: 0 }]
}

export function platformPost(side) {
  const offset = side.narrow ? 0.24 : 0.35
  return { x: side.x + (side.x || -1) * offset, z: side.z + (side.z || -1) * offset }
}

// A second line or a hairpin can run alongside the same empty square.
// Test the post against the passing car in its local frame, including the
// swing of both cabs on a bend. Only adjacent rails can reach the platform.
export function platformClear(nodes, stop, side) {
  const post = platformPost(side)
  for (let dx = -1; dx <= 1; dx++)
    for (let dz = -1; dz <= 1; dz++) {
      const x = side.x + dx, z = side.z + dz
      if (!x && !z) continue
      const rail = nodes.get(key(stop.x + x, stop.z + z))
      if (!rail) continue
      const ends = trackEnds(rail.mask)
      const steps = (rail.mask & 3) && (rail.mask & 12) ? 16 : 2
      for (let i = 0; i <= steps; i++) {
        const pt = trackPoint(ends, i / steps)
        const u = post.x - x - pt.x, v = post.z - z - pt.z
        const c = Math.cos(pt.angle), s = Math.sin(pt.angle)
        const across = Math.max(0, Math.abs(u * c - v * s) - HALF_WIDTH)
        const along = Math.max(0, Math.abs(u * s + v * c) - HALF_LENGTH)
        if (across * across + along * along < 0.14 ** 2) return false
      }
    }
  return true
}

// The same centerline drives the sleepers, rails and car. Turns are quarter
// circles tangent to both adjacent tiles, including at the seam of a loop.
export function trackPoint([[ax, az], [bx, bz]], t) {
  if (ax === -bx && az === -bz)
    return { x: bx * (t - 0.5), z: bz * (t - 0.5), angle: Math.atan2(bx, bz) }
  const sin = Math.sin(t * Math.PI / 2), cos = Math.cos(t * Math.PI / 2)
  return {
    x: (ax * (1 - sin) + bx * (1 - cos)) / 2,
    z: (az * (1 - sin) + bz * (1 - cos)) / 2,
    angle: Math.atan2(bx * sin - ax * cos, bz * sin - az * cos),
  }
}

// Timetables and cars are derived, never saved. Traverse open lines from an
// endpoint first, then the remaining cycles, independent of placement order.
export function tramNetwork(area) {
  const tracks = Object.values(area.items).filter(isTrack).sort((a, b) => a.z - b.z || a.x - b.x)
  const nodes = new Map()
  const lines = [], byStop = new Map()
  let stops = 0
  for (const o of tracks) {
    const mask = trackMask(area, o)
    const neighbors = links(mask).map(([dx, dz]) => key(o.x + dx, o.z + dz))
    nodes.set(key(o.x, o.z), { x: o.x, z: o.z, stop: o.id === 'tramStop', mask, neighbors })
    if (o.id === 'tramStop') stops++
  }
  const unseen = new Set(nodes.keys())
  function trace(start) {
    const path = [], stations = []
    let k = start, prev
    while (unseen.delete(k)) {
      const node = nodes.get(k)
      if (node.stop) stations.push(path.length)
      path.push(node)
      const next = node.neighbors.find((v) => v !== prev)
      prev = k
      k = next
    }
    if (stations.length < 2 || path.some((n) => n.neighbors.length > 2)) return
    const loop = k === start
    for (let i = 0; i < path.length; i++) {
      const node = path[i]
      const ends = trackEnds(node.mask)
      const next = path[i + 1] || (loop ? path[0] : null)
      const dx = next ? next.x - node.x : node.x - path[i - 1].x
      const dz = next ? next.z - node.z : node.z - path[i - 1].z
      node.ends = ends[0][0] === dx && ends[0][1] === dz ? ends.reverse() : ends
    }
    const line = { number: lines.length + 1, path, stations, loop, car: { direction: 1 } }
    lines.push(line)
    stations.forEach((i, index) => byStop.set(key(path[i].x, path[i].z), { line, index }))
    arrive(line, 0)
  }
  for (const [k, n] of nodes) if (n.neighbors.length < 2 && unseen.has(k)) trace(k)
  for (const k of unseen) trace(k)
  return { nodes, stops, lines, byStop }
}

function locateCar({ path, car }, progress) {
  const i = Math.round(progress)
  const tile = path[i % path.length]
  const p = trackPoint(tile.ends, progress - i + 0.5)
  car.x = tile.x + p.x
  car.z = tile.z + p.z
  car.angle = p.angle
}

export function arrive(line, index) {
  const { stations, car, path, loop } = line
  if (index === 0) car.direction = 1
  if (!loop && index === stations.length - 1) car.direction = -1
  car.at = index
  car.next = (index + car.direction) % stations.length
  car.start = stations[index]
  car.distance = (stations[car.next] - car.start) * car.direction
  if (car.distance < 0) car.distance += path.length
  car.ramp = Math.min(0.48, car.distance / SPEED)
  car.duration = car.distance / SPEED + car.ramp
  car.time = -DWELL
  locateCar(line, car.start)
}

export function stepTram(line, dt) {
  const { car } = line
  car.time += dt
  while (car.time >= car.duration) {
    const left = car.time - car.duration
    arrive(line, car.next)
    car.time += left
  }
  if (car.time < 0) return
  car.at = -1
  // Equal acceleration and braking ramps with a constant-speed middle.
  const { ramp, duration } = car
  const edge = Math.min(car.time, duration - car.time)
  const d = SPEED * (edge < ramp ? edge * edge / (2 * ramp) : edge - ramp / 2)
  locateCar(line, car.start + car.direction * (car.time < duration / 2 ? d : car.distance - d))
}
