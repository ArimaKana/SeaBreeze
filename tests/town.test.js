import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, ground, walkable, canBuild, isSea } from '../src/game/world.js'
import {
  TOWN_SIZE,
  EDGE_MIN,
  EDGE_MAX,
  coastZ,
  riverCenter,
  outerElevation,
  outerGround,
  isLandBeyondBuild,
  airWallHit,
  townLayout,
} from '../src/game/town.js'
import { defaultLook } from '../src/game/look.js'

function setup() {
  const s = freshWorld()
  s.sound = false
  s.look = defaultLook()
  s.island.items = {}
  s.island.heights.fill(0)
  const g = createGame(s, { setItem() {} })
  let t = 0
  g.step = (frames = 1) => {
    for (let i = 0; i < frames; i++) g.tick(0.02, (t += 20))
  }
  return g
}

test('seaside town faces the southern bay while north, west and east continue as coastal land', () => {
  const s = freshWorld()
  const a = s.island
  // Coastline meets playable southern edge seamlessly and curves outward at headlands.
  assert.equal(coastZ(EDGE_MIN), EDGE_MAX)
  assert.equal(coastZ(25), EDGE_MAX)
  assert.equal(coastZ(EDGE_MAX), EDGE_MAX)
  assert(coastZ(-15) > EDGE_MAX + 2, 'western headland curves south into the bay')
  assert(coastZ(65) > EDGE_MAX + 2, 'eastern lighthouse headland curves south into the bay')

  // Only the southern edge is beach sand by default; north, west and east are inland grass/paths.
  assert.equal(ground(a, 10, 49), 'sand')
  assert.equal(ground(a, 47, 49), 'sand')
  assert.notEqual(ground(a, 10, 0), 'sand')
  assert.notEqual(ground(a, 0, 15), 'sand')
  assert.notEqual(ground(a, 49, 15), 'sand')

  // Beyond the buildable boundary: south is sea, while north/west/east are coastal town land.
  assert(isSea(a, 20, 50))
  assert(!isLandBeyondBuild(a, 20, 50))
  assert.equal(ground(a, 20, 50), 'water')

  assert(!isSea(a, 10, -1))
  assert(isLandBeyondBuild(a, 10, -1))
  assert.notEqual(ground(a, 10, -1), 'water')

  assert(!isSea(a, -1, 25))
  assert(isLandBeyondBuild(a, -1, 25))
  assert.equal(outerGround(-1, 25), 'stone')

  assert(!isSea(a, 50, 23))
  assert(isLandBeyondBuild(a, 50, 23))
  assert.equal(outerGround(50, 23), 'stone')

  // Northern river continues smoothly out of z = 0 as freshwater, not sea.
  const rx = Math.round(riverCenter(-1))
  assert.equal(ground(a, rx, -1), 'water')
  assert(!isSea(a, rx, -1))

  // Outer elevation joins the playable perimeter smoothly at y = 0 and rises into northern hills.
  for (let i = 0; i < TOWN_SIZE; i += 5) {
    assert.equal(outerElevation(i, EDGE_MIN), 0)
    assert.equal(outerElevation(EDGE_MIN, i), 0)
    assert.equal(outerElevation(EDGE_MAX, i), 0)
  }
  assert(outerElevation(12, -28) > 1.5, 'northern hillside rises behind the town boulevard')
  assert(outerElevation(60.5, 49.0) > 0.5, 'eastern lighthouse headland rises gently above the beach')
})

test('invisible walls block walking, running and jumping past north, west and east land edges', () => {
  for (const [start, keyCode, side, check] of [
    [{ x: 18, z: 0 }, 'KeyW', 'north', (p) => p.z >= -0.36 && p.z <= 0.1],
    [{ x: 0, z: 25 }, 'KeyA', 'west', (p) => p.x >= -0.36 && p.x <= 0.1],
    [{ x: 49, z: 23 }, 'KeyD', 'east', (p) => p.x <= 49.36 && p.x >= 48.9],
  ]) {
    const g = setup()
    Object.assign(g.s.player, start)
    g.keys.add(keyCode)
    g.step(25)
    assert(check(g.s.player), `${side} air wall must keep player inside buildable area`)
    assert.equal(g.ui.airWall?.side, side, `${side} air wall shimmer activates on contact`)
    assert(g.ui.airWall.power > 0.2)
    assert.match(g.ui.toast, /边界/)

    // Jumping directly into the invisible wall cannot vault over it.
    assert(g.jump())
    g.step(30)
    assert(!g.ui.air)
    assert(check(g.s.player), `jumping cannot bypass ${side} air wall`)

    // Walking away fades the invisible wall shimmer back to completely invisible.
    g.keys.clear()
    g.step(30)
    assert.equal(g.ui.airWall, null)
  }

  // Pushing south into the open ocean stops at the water without triggering a land air wall.
  const g = setup()
  Object.assign(g.s.player, { x: 12, z: 49 })
  g.keys.add('KeyS')
  g.step(20)
  assert(g.s.player.z <= 49.36)
  assert.equal(g.ui.airWall, null)
  assert.equal(airWallHit(g.s.island, 12, 49.35, 0, 1), null)
})

test('tapping or building on outer coastal town land is rejected by the invisible boundary', () => {
  const g = setup()
  Object.assign(g.s.player, { x: 2, z: 25 })
  g.click({ x: -3, z: 25 })
  assert.match(g.ui.toast, /不可访问/)
  assert.equal(g.ui.airWall?.side, 'west')
  assert.equal(g.ui.go, null)

  g.click({ x: 18, z: -4 })
  assert.equal(g.ui.airWall?.side, 'north')
  assert.match(g.ui.toast, /不可访问/)

  assert(!walkable(g.s, -1, 25))
  assert(!walkable(g.s, 50, 23))
  assert(!walkable(g.s, 18, -1))
  assert.match(canBuild(g.s, 'bench', -1, 25), /超出可建范围/)
  assert.match(canBuild(g.s, 'bench', 18, -1), /超出可建范围/)
  assert.match(canBuild(g.s, 'bench', 50, 23), /超出可建范围/)
})

test('fishing rod casts into the southern sea and northern stream, never onto outer dry land', () => {
  const g = setup()
  g.tool('rod')

  // Southern beach -> sea fishing
  Object.assign(g.s.player, { x: 15, z: 49, angle: 0 })
  g.action({ x: 15, z: 50 })
  assert(g.ui.fishing && g.ui.fishing.sea === true, 'casting south into bay catches sea fish')
  g.ui.fishing = null
  g.step(25)

  // Northern river continuation -> freshwater fishing
  const rx = Math.round(riverCenter(-1))
  Object.assign(g.s.player, { x: rx, z: 0, angle: Math.PI })
  g.s.island.ground[rx] = 'grass'
  g.action({ x: rx, z: -1 })
  assert(g.ui.fishing && g.ui.fishing.sea === false, 'casting into northern stream catches freshwater fish')
  g.ui.fishing = null
  g.step(25)

  // Outer dry land on north, west, east -> fishing refused
  for (const [px, pz, tx, tz] of [
    [10, 0, 10, -1],
    [0, 25, -1, 25],
    [49, 23, 50, 23],
  ]) {
    Object.assign(g.s.player, { x: px, z: pz })
    g.action({ x: tx, z: tz })
    assert.equal(g.ui.fishing, null, `cannot fish on dry town land at (${tx}, ${tz})`)
    g.step(25)
  }
})

test('coastal town layout keeps all buildings and trees outside the playable zone and above sea', () => {
  const { buildings, props, trees } = townLayout()
  assert(buildings.length >= 30)
  assert(trees.length >= 60)
  assert(buildings.some((b) => b.kind === 'clocktower'))
  assert(buildings.some((b) => b.kind === 'lighthouse'))
  assert(buildings.some((b) => b.kind === 'windmill'))
  assert(props.some((p) => p.kind === 'arch-bridge'))
  assert(props.some((p) => p.kind === 'pier'))
  assert(props.some((p) => p.kind === 'sailboat'))

  for (const item of [...buildings, ...trees]) {
    const insidePlayable = item.x > EDGE_MIN - 0.5 && item.x < EDGE_MAX + 0.5 && item.z > EDGE_MIN - 0.5 && item.z < EDGE_MAX + 0.5
    assert(!insidePlayable, `outer item ${item.kind} at (${item.x}, ${item.z}) must stay outside buildable zone`)
    assert(item.z < coastZ(item.x) - 1.0, `outer land item ${item.kind} at (${item.x}, ${item.z}) must stay on land`)
  }
})
