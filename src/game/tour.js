import { dist, inside, isPlant, isTree, passable } from './catalog.js'
import { ground } from './world.js'
import { levelAt } from './landform.js'

// Where the start page points its camera. Every stop is an open view of
// something on the player's own island: the house, the sea, a flower bed or a
// tea table, a bridge, and in between whichever animals are easy to see.
const YAWS = [0, -14, 14, -26, 26]
const ORDER = ['home', 'friend', 'garden', 'friend', 'shore', 'friend', 'brook']
const DEG = Math.PI / 180

// How much stands between a camera to the south and the spot it looks at.
// Yaw swings the camera around that spot, in degrees.
export function clutter(s, at, yaw = 0) {
  const a = s.island,
    sin = Math.sin(yaw * DEG),
    cos = Math.cos(yaw * DEG)
  const lane = (x, z, width) => {
    const dx = x - at.x,
      dz = z - at.z,
      near = dx * sin + dz * cos,
      side = Math.abs(dx * cos - dz * sin)
    return near > 0.3 && near < 7 && side < width ? 1 - side / width : 0
  }
  let sum = lane(s.house.x, s.house.z, 5) * 6
  for (const o of Object.values(a.items)) {
    if (o.id === 'bridge' || (passable(o) && !isTree(o))) continue
    sum += isTree(o) ? lane(o.x, o.z, 3.6) : lane(o.x, o.z, 2.4) * 0.4
  }
  // A terrace in front hides the ground behind it.
  const floor = levelAt(a, at.x, at.z)
  for (let d = 1; d <= 6; d++) sum += Math.max(0, levelAt(a, at.x + sin * d, at.z + cos * d) - floor) * 0.6
  return sum
}
export function clearestYaw(s, at) {
  const cost = (yaw) => clutter(s, at, yaw) + Math.abs(yaw) * 0.006
  return YAWS.reduce((best, yaw) => (cost(yaw) < cost(best) ? yaw : best))
}
function pick(spots, score) {
  let best = null,
    top = -Infinity
  for (const spot of spots) {
    const n = score(spot)
    if (n > top) {
      best = spot
      top = n
    }
  }
  return best
}
const seen = (s, at) => clutter(s, at, clearestYaw(s, at))

// Places that stay put. `fresh` tells which are away from the other stops.
const spots = {
  home: (s) => ({ x: s.house.x, z: s.house.z + 1.8 }),
  // The north beach looks out over open water.
  shore(s, fresh) {
    const a = s.island,
      items = Object.values(a.items)
    const beach = Array.from({ length: a.w - 10 }, (_, i) => ({ x: i + 5, z: 3 }))
    return pick(
      beach.filter((at) => ground(a, at.x, at.z) !== 'water' && fresh(at)),
      (at) =>
        -clutter(s, at) -
        items.filter((o) => isTree(o) && o.z <= at.z && Math.abs(o.x - at.x) < 5).length * 0.7 +
        items.filter((o) => !isTree(o) && isPlant(o) && dist(o, at) < 4).length * 0.15,
    )
  },
  // The most varied patch: beds in bloom, crops, a tea table, anything built.
  garden(s, fresh) {
    const a = s.island,
      items = Object.values(a.items).filter((o) => !isTree(o) && !['rocks', 'stump', 'bridge'].includes(o.id)),
      patches = []
    for (let x = 4; x < a.w - 4; x += 2)
      for (let z = 6; z < a.h - 4; z += 2) {
        const at = { x, z }
        if (!fresh(at)) continue
        const near = items.filter((o) => Math.abs(o.x - x) < 3.4 && dist(o, at) < 3.4)
        if (!near.length) continue
        const worth = near.reduce((n, o) => n + (isPlant(o) ? 0.25 : 0.6), 0) + new Set(near.map((o) => o.id)).size * 0.4
        patches.push({ at, worth })
      }
    // Looking for a clear line of sight takes longer, so only the best are tried.
    patches.sort((p, q) => q.worth - p.worth)
    return pick(patches.slice(0, 16), ({ at, worth }) => worth - seen(s, at) * 1.5)?.at
  },
  brook(s, fresh) {
    const bridges = Object.values(s.island.items).filter((o) => o.id === 'bridge' && fresh(o))
    return pick(bridges, (at) => -seen(s, at))
  },
}

// An animal in front of the camera only sets off for places the camera can see.
export function keepInView(s, { kind, at, yaw }) {
  if (kind !== 'friend' || !at.goal || clutter(s, at.goal, yaw) <= Math.max(0.5, clutter(s, at, yaw))) return
  at.goal = null
  at.wait = 1.2
}

export function createTour(s, animals) {
  // Nothing on this copy of the island is rebuilt, so the places are found once.
  const places = {}
  for (const kind of Object.keys(spots))
    places[kind] = spots[kind](s, (at) => Object.values(places).every((p) => !p || dist(p, at) > 9))
  let n = 0,
    met = []
  function friend() {
    if (met.length >= Math.min(5, animals.length)) met = met.slice(-1)
    const pet = pick(
      animals.filter((a) => !met.includes(a.id) && inside(s.island, Math.round(a.x), Math.round(a.z))),
      (a) => -seen(s, a),
    )
    if (!pet) return null
    met.push(pet.id)
    return pet
  }
  // The next view. A friend keeps walking, so `at` is followed, not copied.
  return function next() {
    for (;;) {
      const kind = ORDER[n++ % ORDER.length]
      const at = kind === 'friend' ? friend() : places[kind]
      if (at) return { kind, at, yaw: clearestYaw(s, at), turn: n % 2 ? 1 : -1 }
    }
  }
}
