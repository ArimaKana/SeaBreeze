// Insects and small animals that live outdoors. Pure game logic: the scene
// only reads positions and draws whatever these lists contain.
import { fauna, animalKinds, animalRoster, round, dist, inside, isTree, isPlant, passable, clamp } from './catalog.js'
import { ground, itemAt } from './world.js'
import { levelAt } from './landform.js'
import { terraceLevel } from './terraces.js'

export const isNight = (hour) => hour < 5 || hour >= 19.5
// Wildlife stays on the island even while the player is indoors, where the
// helpers in world.js would look at the room instead.
const inHouse = (s, x, z) => Math.abs(x - s.house.x) <= 2 && Math.abs(z - s.house.z) <= 1
function open(s, x, z) {
  const a = s.island
  if (!inside(a, x, z) || inHouse(s, x, z)) return false
  const o = itemAt(a, x, z)
  return ground(a, x, z) === 'water' ? o?.id === 'bridge' : passable(o)
}
// Something an animal cannot walk through, as opposed to water it could
// reach over: a peacock's train may hang out over a pond, not through a wall.
const solid = (s, x, z) =>
  inside(s.island, x, z) && (inHouse(s, x, z) || (ground(s.island, x, z) !== 'water' && !passable(itemAt(s.island, x, z))))

// An animal is a body, not a point: its nose and tail reach as far as `reach`
// from where it stands. It only moves where that whole circle stays on tiles
// it can walk on, so no part of it pokes into furniture, a tree or the house.
const BODY = 0.35
const PLAYER = 0.3
export const reachOf = (a) => animalKinds[a.kind]?.reach ?? BODY
const shown = (a) => animalKinds[a.kind]?.show ?? reachOf(a)
// Visit every tile whose square a circle of radius r at (x, z) reaches into,
// with the distance from the centre to that square and whether the circle
// only reaches it at a corner rather than along a face.
function touches(x, z, r, visit) {
  for (let cx = round(x - r); cx <= round(x + r); cx++)
    for (let cz = round(z - r); cz <= round(z + r); cz++) {
      const dx = Math.max(0, Math.abs(x - cx) - 0.5),
        dz = Math.max(0, Math.abs(z - cz) - 0.5),
        gap = Math.hypot(dx, dz)
      if (gap < r) visit(cx, cz, gap, dx > 0 && dz > 0)
    }
}

// How far an animal's body has pushed into a terrace above the ground it
// stands on, from 0 to 1. Crossing a step necessarily carries the body over
// the edge; the scene raises the model by this much so that it reads as a
// hop up the ledge instead of a body passing through the wall.
export function ledgeLift(a, island) {
  const r = reachOf(a)
  if (!r) return 0
  const here = terraceLevel(island, a.x, a.z)
  let depth = 0
  touches(a.x, a.z, r, (cx, cz, gap) => {
    if (levelAt(island, cx, cz) > here) depth = Math.max(depth, r - gap)
  })
  return Math.min(1, depth / (r * 0.5))
}

// How each kind of insect drifts around its home spot:
// [radius x, radius z, speed x, speed z, height, bob, bob speed].
// Ladybugs and beetles crawl close to the ground instead of flying.
const flight = {
  butterfly: [0.593, 0.479, 0.86, 1.184, 0.69, 0.17, 2.4],
  bee: [0.42, 0.42, 2.3, 2.9, 0.55, 0.09, 5.1],
  ladybug: [0.28, 0.24, 0.55, 0.7, 0.09, 0.01, 1.6],
  dragonfly: [0.8, 0.62, 1.9, 1.3, 0.62, 0.06, 3.3],
  firefly: [0.5, 0.5, 0.6, 0.75, 0.5, 0.16, 1.2],
  beetle: [0.2, 0.18, 0.4, 0.5, 0.11, 0.01, 1.1],
}
const styleOf = { 蜜蜂: 'bee', 瓢虫: 'ladybug', 蜻蜓: 'dragonfly', 萤火虫: 'firefly', 独角仙: 'beetle' }
export const bugStyle = (name) => styleOf[name] || 'butterfly'
export const bugFlies = (name) => !['ladybug', 'beetle'].includes(bugStyle(name))

// The first two keep the original spots by the front path, so the opening
// minute of an island still has a butterfly in reach.
const swarm = [
  '柠檬蝶',
  '蓝闪蝶',
  '桃红蝶',
  '柠檬蝶',
  '蓝闪蝶',
  '桃红蝶',
  '凤蝶',
  '白粉蝶',
  '柠檬蝶',
  '蓝闪蝶',
  '桃红蝶',
  '凤蝶',
  '白粉蝶',
  '瓢虫',
  '蜜蜂',
  '萤火虫',
  '蜻蜓',
  '独角仙',
  '瓢虫',
  '蜜蜂',
  '萤火虫',
  '蜻蜓',
  '独角仙',
  '瓢虫',
  '蜜蜂',
  '萤火虫',
  '蜻蜓',
]
const flowers = (o) => isPlant(o) && !isTree(o)
function near(a, x, z, radius, test) {
  for (let dx = -radius; dx <= radius; dx++)
    for (let dz = -radius; dz <= radius; dz++) if (test(x + dx, z + dz)) return true
  return false
}
// A cell where this insect can be seen and reached.
function fits(s, name, x, z) {
  const a = s.island
  if (!open(s, x, z) || itemAt(a, x, z)?.id === 'bridge') return false
  const spot = fauna[name].spot
  if (spot === 'water') return near(a, x, z, 1, (px, pz) => ground(a, px, pz) === 'water')
  if (spot === 'tree') return near(a, x, z, 2, (px, pz) => isTree(itemAt(a, px, pz)))
  if (spot === 'bush')
    return near(a, x, z, 1, (px, pz) => {
      const i = itemAt(a, px, pz)
      return i?.id === 'bush' || flowers(i)
    })
  if (spot === 'flower') return near(a, x, z, 2, (px, pz) => flowers(itemAt(a, px, pz)))
  return ground(a, x, z) === 'grass'
}
function settle(s, name, random) {
  const a = s.island
  for (let i = 0; i < 120; i++) {
    const x = 2 + Math.floor(random() * (a.w - 4)),
      z = 2 + Math.floor(random() * (a.h - 4))
    if (fits(s, name, x, z)) return [x + (random() - 0.5) * 0.6, z + (random() - 0.5) * 0.6]
  }
  for (let i = 0; i < 60; i++) {
    const x = 2 + Math.floor(random() * (a.w - 4)),
      z = 2 + Math.floor(random() * (a.h - 4))
    if (open(s, x, z) && ground(a, x, z) === 'grass') return [x, z]
  }
  return [24.68, 25.9]
}

export function spawnInsects(s) {
  return swarm.map((name, i) => {
    const home = i < 2 ? [[24.68, 25.9], [19.9, 26.7]][i] : settle(s, name, seeded(i))
    return { name, home, x: home[0], z: home[1], y: 0.69, until: 0, asleep: false }
  })
}
function seeded(i) {
  let seed = 4100 + i * 977
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
// Move every insect and let a caught one reappear somewhere else.
export function stepInsects(list, elapsed, hour, s, now = Date.now(), random = Math.random) {
  const night = isNight(hour)
  for (const [i, b] of list.entries()) {
    if (b.until && now > b.until) {
      b.until = 0
      b.home = settle(s, b.name, random)
    }
    const f = flight[bugStyle(b.name)]
    b.x = b.home[0] + Math.sin(elapsed * f[2] + i) * f[0]
    b.z = b.home[1] + Math.cos(elapsed * f[3] + i) * f[1]
    b.y = f[4] + Math.cos(elapsed * f[6] + i) * f[5]
    const time = fauna[b.name].time
    b.asleep = time !== 'any' && (time === 'night') !== night
  }
}

// Small animals crowd around the player and one another. Keep their bodies
// apart so two friends never end up standing on the same spot.
const GAP = 0.8
// Friendly animals come over to play for a short while. They stop a little
// way off instead of pressing against the player, then head off on their own
// and leave the whole group alone for a while before visiting again.
const PLAY_MIN = 3.2
const PLAY_SPAN = 2.4
const REST_MIN = 12
const REST_SPAN = 8
const PLAYMATES = 2
// On its own an animal strolls well below the speed it can trot at, and stops
// for long enough to sit down, graze or wash before it moves on.
const STROLL = 0.58
const LINGER_MIN = 2.4
const LINGER_SPAN = 5.6
const KEEP = 1.55
const KEEP_SLACK = 0.2
function separate(s, list, player) {
  // A few relaxation passes settle a whole crowd instead of only pairwise.
  for (let pass = 0; pass < 3; pass++) {
    let moved = false
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i],
          b = list[j]
        const gap = Math.max(GAP, shown(a) + shown(b))
        const dx = b.x - a.x,
          dz = b.z - a.z,
          d = Math.hypot(dx, dz)
        if (d >= gap) continue
        const angle = d > 1e-4 ? Math.atan2(dz, dx) : (i * 3 + j) * 1.7
        const ux = Math.cos(angle),
          uz = Math.sin(angle),
          push = (gap - d) / 2
        const aX = a.x - ux * push,
          aZ = a.z - uz * push,
          bX = b.x + ux * push,
          bZ = b.z + uz * push
        const canA = free(s, a, aX, aZ),
          canB = free(s, b, bX, bZ)
        if (canA) {
          a.x = aX
          a.z = aZ
          moved = true
        }
        if (canB) {
          b.x = bX
          b.z = bZ
          moved = true
        }
        // Water or a tree on one side: the other one steps clear on its own.
        if (canA && !canB && free(s, b, b.x + ux * push, b.z + uz * push)) {
          b.x += ux * push
          b.z += uz * push
          moved = true
        } else if (canB && !canA && free(s, a, a.x - ux * push, a.z - uz * push)) {
          a.x -= ux * push
          a.z -= uz * push
          moved = true
        }
      }
    // The player never gives way, so an animal in their way steps aside.
    if (player)
      for (const a of list) {
        const gap = reachOf(a) + PLAYER
        const dx = a.x - player.x,
          dz = a.z - player.z,
          d = Math.hypot(dx, dz)
        if (d >= gap) continue
        const angle = d > 1e-4 ? Math.atan2(dz, dx) : 0
        const nx = a.x + Math.cos(angle) * (gap - d),
          nz = a.z + Math.sin(angle) * (gap - d)
        if (free(s, a, nx, nz)) {
          a.x = nx
          a.z = nz
          moved = true
        } else if (free(s, a, nx, a.z)) {
          a.x = nx
          moved = true
        } else if (free(s, a, a.x, nz)) {
          a.z = nz
          moved = true
        }
      }
    if (!moved) break
  }
}
// Whatever was built on top of an animal, or a ledge it stopped on, pushes it
// back onto clear ground. Moving animals are left alone: stepping up or down a
// terrace necessarily carries the body across the edge for a moment.
function standClear(s, list, dt) {
  for (const a of list) {
    const r = reachOf(a)
    let px = 0,
      pz = 0
    if (!open(s, round(a.x), round(a.z))) {
      // Something was built right on top of it: head for the nearest open tile.
      const spot = nearestOpen(s, a)
      if (!spot) continue
      const dx = spot.x - a.x,
        dz = spot.z - a.z,
        d = Math.hypot(dx, dz) || 1
      px = dx / d
      pz = dz / d
    } else {
      const level = levelAt(s.island, a.x, a.z)
      touches(a.x, a.z, r, (cx, cz, gap) => {
        const ledge = levelAt(s.island, cx, cz) !== level
        if (open(s, cx, cz) && !(ledge && !a.moving)) return
        const nx = a.x - clamp(a.x, cx - 0.5, cx + 0.5),
          nz = a.z - clamp(a.z, cz - 0.5, cz + 0.5),
          d = Math.hypot(nx, nz)
        if (d > 1e-6) {
          px += (nx / d) * (r - gap)
          pz += (nz / d) * (r - gap)
        }
      })
    }
    const push = Math.hypot(px, pz)
    if (push < 1e-4) continue
    const step = Math.min(push, (animalKinds[a.kind]?.speed || 2) * dt)
    a.x += (px / push) * step
    a.z += (pz / push) * step
    a.moving = true
  }
}
// A peacock fans its train out only where nothing is close enough to be in it.
function crowded(s, a, list, player) {
  const show = animalKinds[a.kind]?.show
  if (!show) return false
  let tight = false
  touches(a.x, a.z, show, (cx, cz) => {
    if (solid(s, cx, cz)) tight = true
  })
  if (tight) return true
  if (player && dist(a, player) < show + 0.5) return true
  return list.some((b) => b !== a && dist(a, b) < show + reachOf(b) - 0.03)
}
function nearestOpen(s, p, taken = []) {
  const a = s.island
  let best = null,
    d = Infinity
  for (let z = 0; z < a.h; z++)
    for (let x = 0; x < a.w; x++) {
      const r = dist(p, { x, z })
      if (r < d && open(s, x, z) && taken.every((t) => dist(t, { x, z }) >= GAP)) {
        best = { x, z }
        d = r
      }
    }
  return best
}
export function spawnAnimals(s) {
  const taken = []
  return animalRoster.map((r, i) => {
    const spot = nearestOpen(s, { x: r.home[0], z: r.home[1] }, taken) || { x: r.home[0], z: r.home[1] }
    taken.push(spot)
    return {
      ...r,
      x: spot.x,
      z: spot.z,
      home: spot,
      angle: i * 1.7,
      goal: null,
      wait: 0.6 + (i % 4) * 0.7,
      moving: false,
      run: 0,
      joy: 0,
      calm: 0,
      follow: 0,
      rest: 0,
      fed: 0,
      greeted: 0,
      // A peacock starts with its train folded and opens it once it has room.
      tight: true,
    }
  })
}
export function nearestAnimal(list, player, range = 2.1) {
  let best = null,
    d = range
  for (const a of list) {
    const n = dist(a, player)
    if (n <= d) {
      best = a
      d = n
    }
  }
  return best
}
// A spot is free when the whole body fits there: every tile the circle
// reaches into is open ground, and none is more than one terrace from the
// height the animal stands on. Stepping onto or off a terrace, or heading
// for another height, carries the body over the edge, but only for as long
// as the step heads straight at it: creeping along a ledge would leave the
// body inside the wall for the whole walk. Anywhere else it may only step
// away from a ledge, never rest against or along it.
function free(s, a, x, z, ux = 0, uz = 0) {
  const here = levelAt(s.island, a.x, a.z),
    there = levelAt(s.island, x, z)
  const crossing = there !== here || (!!a.goal && levelAt(s.island, a.goal.x, a.goal.z) !== here)
  let ok = true
  touches(x, z, reachOf(a), (cx, cz, gap, corner) => {
    const level = levelAt(s.island, cx, cz)
    if (!open(s, cx, cz) || Math.abs(level - here) > 1) ok = false
    else if (level !== here && there === here) {
      // How the step runs past the nearest point of that tile: the cosine of
      // the angle between the step and the way out of the tile.
      const along = (clamp(x, cx - 0.5, cx + 0.5) - x) * ux + (clamp(z, cz - 0.5, cz + 0.5) - z) * uz
      if (crossing ? !corner && Math.abs(along) < 0.5 * gap : along >= 0) ok = false
    }
  })
  return ok
}
function wander(s, a, random) {
  for (let i = 0; i < 8; i++) {
    const x = round(a.home.x + (random() * 2 - 1) * 3),
      z = round(a.home.z + (random() * 2 - 1) * 3)
    if (dist({ x, z }, a.home) <= 3.6 && free(s, a, x, z)) return { x, z, stroll: true }
  }
  return null
}
function flee(s, a, player) {
  const away = Math.atan2(a.x - player.x, a.z - player.z)
  for (const reach of [3.5, 2.5, 4.5])
    for (const side of [0, 0.7, -0.7, 1.4, -1.4]) {
      const x = round(a.x + Math.sin(away + side) * reach),
        z = round(a.z + Math.cos(away + side) * reach)
      if (free(s, a, x, z)) return { x, z }
    }
  return null
}
function face(a, target, dt) {
  const turn = Math.atan2(Math.sin(target - a.angle), Math.cos(target - a.angle))
  a.angle += turn * Math.min(1, dt * 9)
}
// Where an animal heads when its playtime is over: somewhere near home that
// is clear of the player, or simply away from the player if home is too close.
function leaveSpot(s, a, player, random) {
  for (let i = 0; i < 8; i++) {
    const x = round(a.home.x + (random() * 2 - 1) * 3),
      z = round(a.home.z + (random() * 2 - 1) * 3)
    if (dist({ x, z }, a.home) <= 3.6 && free(s, a, x, z) && dist({ x, z }, player) >= 2.5) return { x, z }
  }
  return flee(s, a, player)
}
// A step never carries an animal into the player or into another animal,
// though it may always back away from one it is already touching.
function room(a, list, player, x, z) {
  const clear = (b, gap) => {
    const now = dist({ x, z }, b)
    return now >= gap - 1e-6 || now > dist(a, b)
  }
  if (player && !clear(player, reachOf(a) + PLAYER)) return false
  return list.every((b) => b === a || clear(b, Math.max(GAP, shown(a) + shown(b))))
}
// `hurry` is true while the player is running. Shy animals run from that;
// friendly ones come over to play for a moment, and anything that has been
// greeted stays a little longer. When playtime ends an animal walks off and
// the friendly group keeps away from the player for a rest.
export function stepAnimals(list, dt, s, player, hurry, random = Math.random) {
  let playing = list.reduce((n, a) => n + (a.follow > 0 ? 1 : 0), 0)
  // Nobody is standing on the island while the player is indoors.
  const host = s.inside ? null : player
  for (const a of list) {
    const kind = animalKinds[a.kind]
    const d = dist(a, player)
    a.joy = Math.max(0, a.joy - dt)
    a.calm = Math.max(0, a.calm - dt)
    a.run = Math.max(0, a.run - dt)
    a.rest = Math.max(0, a.rest - dt)
    const wasPlaying = a.follow > 0
    a.follow = Math.max(0, a.follow - dt)
    if (wasPlaying && a.follow <= 0) {
      playing = Math.max(0, playing - 1)
      a.goal = leaveSpot(s, a, player, random)
      a.wait = a.goal ? 0 : 0.8
      const rest = REST_MIN + random() * REST_SPAN
      for (const other of list) if (!animalKinds[other.kind].shy) other.rest = Math.max(other.rest, rest)
    }
    if (kind.shy && hurry && d < 2.4 && a.calm <= 0) {
      a.goal = flee(s, a, player)
      a.calm = 2.4
      a.run = 1.6
    } else if (!kind.shy && !a.follow && a.rest <= 0 && d < 2.6 && playing < PLAYMATES) {
      a.follow = PLAY_MIN + random() * PLAY_SPAN
      playing++
    }
    if (a.follow > 0) {
      if (d > KEEP + KEEP_SLACK) {
        const k = (d - KEEP) / d
        a.goal = { x: player.x + (a.x - player.x) * k, z: player.z + (a.z - player.z) * k }
      } else a.goal = null
    } else if (!a.goal) {
      a.wait -= dt
      if (a.wait <= 0) {
        a.goal = wander(s, a, random)
        a.wait = a.goal ? 0 : 0.6
      }
    }
    a.moving = false
    if (a.goal) {
      const dx = a.goal.x - a.x,
        dz = a.goal.z - a.z,
        len = Math.hypot(dx, dz)
      if (len < 0.07) {
        a.goal = null
        a.wait = LINGER_MIN + random() * LINGER_SPAN
      } else {
        const step = Math.min(len, kind.speed * (a.run > 0 ? 1.9 : a.goal.stroll ? STROLL : 1) * dt)
        const ux = dx / len,
          uz = dz / len
        const nx = a.x + ux * step,
          nz = a.z + uz * step
        if (free(s, a, nx, nz, ux, uz) && room(a, list, host, nx, nz)) {
          a.x = nx
          a.z = nz
          a.moving = true
        } else {
          // Slide along whatever is in the way instead of stopping dead.
          const sx = a.x + ux * step,
            sz = a.z + uz * step
          if (Math.abs(ux) > 0.05 && free(s, a, sx, a.z, Math.sign(ux), 0) && room(a, list, host, sx, a.z)) {
            a.x = sx
            a.moving = true
          }
          if (Math.abs(uz) > 0.05 && free(s, a, a.x, sz, 0, Math.sign(uz)) && room(a, list, host, a.x, sz)) {
            a.z = sz
            a.moving = true
          }
          if (!a.moving) {
            a.goal = null
            a.wait = 0.5
          }
        }
        if (a.moving) face(a, Math.atan2(dx, dz), dt)
      }
    }
    if (!a.moving && d < 3.2) face(a, Math.atan2(player.x - a.x, player.z - a.z), dt)
  }
  separate(s, list, host)
  standClear(s, list, dt)
  for (const a of list) a.tight = crowded(s, a, list, host)
}
