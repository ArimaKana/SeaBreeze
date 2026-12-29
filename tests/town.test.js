import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, ground, walkable, canBuild, isSea } from '../src/game/world.js'
import {
  TOWN_SIZE,
  EDGE_MIN,
  EDGE_MAX,
  BOUNDARY_HINT_RANGE,
  coastZ,
  outerBeachTopZ,
  riverCenter,
  outerElevation,
  outerGround,
  isLandBeyondBuild,
  airWallHit,
  boundaryHints,
  townLayout,
} from '../src/game/town.js'
import { terraceGeometry } from '../src/game/terraces.js'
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
  for (const b of buildings) assert.match(b.roof, /^#[0-9a-f]{6}$/i, b.kind + ' needs a map roof colour')

  for (const item of [...buildings, ...trees]) {
    const insidePlayable = item.x > EDGE_MIN - 0.5 && item.x < EDGE_MAX + 0.5 && item.z > EDGE_MIN - 0.5 && item.z < EDGE_MAX + 0.5
    assert(!insidePlayable, `outer item ${item.kind} at (${item.x}, ${item.z}) must stay outside buildable zone`)
    assert(item.z < coastZ(item.x) - 1.0, `outer land item ${item.kind} at (${item.x}, ${item.z}) must stay on land`)
  }
})

test('outer beach edge joins the playable sand border smoothly with no step or buried border banks', () => {
  const s = freshWorld()
  const a = s.island
  // Find the northernmost sand cell on the leftmost (x=0) and rightmost (x=49) columns
  let westMinZ = TOWN_SIZE,
    eastMinZ = TOWN_SIZE
  for (let z = 0; z < TOWN_SIZE; z++) {
    if (ground(a, 0, z) === 'sand') westMinZ = Math.min(westMinZ, z)
    if (ground(a, TOWN_SIZE - 1, z) === 'sand') eastMinZ = Math.min(eastMinZ, z)
  }
  const westEdgeZ = westMinZ - 0.5
  const eastEdgeZ = eastMinZ - 0.5

  assert.equal(outerBeachTopZ(EDGE_MIN), westEdgeZ, 'west outer beach joins inner beach with zero step')
  assert.equal(outerBeachTopZ(EDGE_MAX), eastEdgeZ, 'east outer beach joins inner beach with zero step')
  // Zero slope right at the join so there is no sharp kink
  assert(Math.abs(outerBeachTopZ(EDGE_MIN - 0.1) - westEdgeZ) < 0.01)
  assert(Math.abs(outerBeachTopZ(EDGE_MAX + 0.1) - eastEdgeZ) < 0.01)

  // Outer ground tiles directly outside the beach match the inner sand/grass split
  assert.equal(outerGround(-1, westMinZ), 'sand')
  assert.equal(outerGround(-1, westMinZ - 1), 'grass')
  assert.equal(outerGround(TOWN_SIZE, eastMinZ), 'sand')
  assert.equal(outerGround(TOWN_SIZE, eastMinZ - 1), 'grass')

  // Flush North/West/East edges of the 50x50 town must not emit buried cliff banks at y = 0..-0.22
  a.heights.fill(0)
  const { banks } = terraceGeometry(a)
  for (const b of banks) {
    const onSouthRim = b.ends.every(([, z]) => Math.abs(z - EDGE_MAX) < 1e-6)
    assert(onSouthRim, `flat coastal town should only emit shoreline banks on south edge, got ${JSON.stringify(b.ends)}`)
  }
  // Raising a tile on the west edge emits a flush bank from STEP down to 0 (not -0.22)
  a.heights[10 * TOWN_SIZE + 0] = 1
  const raised = terraceGeometry(a).banks.filter((b) => b.ends.every(([x]) => Math.abs(x - EDGE_MIN) < 1e-6))
  assert(raised.length > 0)
  assert(raised.every((b) => b.bottom === 0 && b.top > 0))
})

test('proximity boundary bright-line hints activate smoothly near North, West and East edges', () => {
  const s = freshWorld()
  const a = s.island
  // Center of town and southern beach stay completely silent
  assert.deepEqual(boundaryHints(a, 25, 25), [])
  assert.deepEqual(boundaryHints(a, 25, 49), [])
  assert.deepEqual(boundaryHints(s.room, 0, 0), [])

  // Approaching North, West and East within BOUNDARY_HINT_RANGE ramps smoothly from 0 to 1
  const farWest = boundaryHints(a, BOUNDARY_HINT_RANGE + 1, 25)
  assert.deepEqual(farWest, [])
  const midWest = boundaryHints(a, 2.2, 25)
  const nearWest = boundaryHints(a, 0.2, 25)
  assert.equal(midWest.length, 1)
  assert.equal(midWest[0].side, 'west')
  assert.equal(nearWest.length, 1)
  assert(nearWest[0].intensity > midWest[0].intensity && nearWest[0].intensity > 0.95)

  const nearNorth = boundaryHints(a, 18, 0.3)
  assert.equal(nearNorth.length, 1)
  assert.equal(nearNorth[0].side, 'north')
  assert(nearNorth[0].intensity > 0.9)

  const nearEast = boundaryHints(a, 48.8, 22)
  assert.equal(nearEast.length, 1)
  assert.equal(nearEast[0].side, 'east')
  assert(nearEast[0].intensity > 0.9)

  // Corners light up both adjacent land edges simultaneously
  const nw = boundaryHints(a, 0.8, 0.8)
  assert.deepEqual(
    nw.map((h) => h.side).sort(),
    ['north', 'west'],
  )
  const ne = boundaryHints(a, 48.2, 0.8)
  assert.deepEqual(
    ne.map((h) => h.side).sort(),
    ['east', 'north'],
  )

  // Contact airWall activates/boosts the matching edge even from further back (e.g. tapping outer land)
  const tapped = boundaryHints(a, 8, 25, { side: 'west', x: EDGE_MIN, z: 25, power: 0.9 })
  assert.equal(tapped.length, 1)
  assert.equal(tapped[0].side, 'west')
  assert.equal(tapped[0].intensity, 0.9)
  assert.equal(tapped[0].contact, 0.9)
})

test('coastal town buildings have no exposed coplanar Z-fighting faces', async () => {
  globalThis.window ??= { AudioContext: class {} }
  const { group } = await import('../src/scene/shapes.js')
  const { townHouse, townShop, clockTower, stoneArchBridge } = await import('../src/scene/town.js')

  function exposedCoplanarPairs(builder) {
    const root = group()
    builder(root)
    const parts = []
    root.collect(null, parts)
    const faces = []
    for (let pi = 0; pi < parts.length; pi++) {
      const g = parts[pi].geom
      const pos = g.positions,
        idx = g.indices
      const col = g.colors ? g.colors.slice(0, 3).map((v) => Math.round(v * 255)).join(',') : 'none'
      const count = idx ? idx.length : pos.length / 3
      for (let t = 0; t < count; t += 3) {
        const i0 = (idx ? idx[t] : t) * 3,
          i1 = (idx ? idx[t + 1] : t + 1) * 3,
          i2 = (idx ? idx[t + 2] : t + 2) * 3
        const ax = pos[i0],
          ay = pos[i0 + 1],
          az = pos[i0 + 2]
        const bx = pos[i1],
          by = pos[i1 + 1],
          bz = pos[i1 + 2]
        const cx = pos[i2],
          cy = pos[i2 + 1],
          cz = pos[i2 + 2]
        const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay)
        const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az)
        const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
        const len = Math.hypot(nx, ny, nz)
        if (len < 1e-6) continue
        const ux = nx / len,
          uy = ny / len,
          uz = nz / len
        const axis = Math.abs(ux) > 0.999 ? 0 : Math.abs(uy) > 0.999 ? 1 : Math.abs(uz) > 0.999 ? 2 : -1
        if (axis === -1) continue
        const sign = Math.sign([ux, uy, uz][axis])
        const pts = [
          [ax, ay, az],
          [bx, by, bz],
          [cx, cy, cz],
        ]
        const uA = (axis + 1) % 3,
          vA = (axis + 2) % 3
        const uMin = Math.min(pts[0][uA], pts[1][uA], pts[2][uA]),
          uMax = Math.max(pts[0][uA], pts[1][uA], pts[2][uA])
        const vMin = Math.min(pts[0][vA], pts[1][vA], pts[2][vA]),
          vMax = Math.max(pts[0][vA], pts[1][vA], pts[2][vA])
        if (uMax - uMin < 0.015 || vMax - vMin < 0.015) continue
        faces.push({ pi, col, axis, sign, plane: pts[0][axis], uMin, uMax, vMin, vMax })
      }
    }
    const pairs = new Set()
    for (let i = 0; i < faces.length; i++) {
      const a = faces[i]
      for (let j = i + 1; j < faces.length; j++) {
        const b = faces[j]
        if (a.pi === b.pi || a.axis !== b.axis || a.sign !== b.sign) continue
        if (Math.abs(a.plane - b.plane) > 0.008) continue
        const ou = Math.min(a.uMax, b.uMax) - Math.max(a.uMin, b.uMin)
        const ov = Math.min(a.vMax, b.vMax) - Math.max(a.vMin, b.vMin)
        if (ou > 0.05 && ov > 0.05) pairs.add(`${a.pi}-${b.pi}-${a.axis}-${a.sign}`)
      }
    }
    return pairs.size
  }

  assert.equal(exposedCoplanarPairs((p) => townHouse(p, '#df5940', '#fff4d6', '#3b9b8b', false)), 0)
  assert.equal(exposedCoplanarPairs((p) => townHouse(p, '#4e7eb5', '#fff8e8', '#e58e49', true)), 0)
  assert.equal(exposedCoplanarPairs((p) => townShop(p, '#3d988c', '#457099', '#3d988c')), 0)
  assert.equal(exposedCoplanarPairs((p) => clockTower(p)), 0)
  assert.equal(exposedCoplanarPairs((p) => stoneArchBridge(p)), 0)
})
