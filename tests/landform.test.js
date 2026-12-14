import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, loadWorld, put, paint, canBuild, goNear, walkable } from '../src/game/world.js'
import { levelAt, STEP, elevation } from '../src/game/landform.js'
import { terraceGeometry, terraceLevel } from '../src/game/terraces.js'
import { Horizon } from '../src/scene/curve.js'

function setup() {
  const s = freshWorld(),
    a = s.island
  s.sound = false
  a.items = {}
  a.ground.fill('grass')
  a.heights.fill(0)
  s.player = { x: 9, z: 9, angle: 0 }
  let saved
  const storage = {
    setItem(_, data) {
      saved = data
    },
    getItem() {
      return saved
    },
  }
  const g = createGame(s, storage)
  let t = 0
  function step(frames = 1) {
    for (let i = 0; i < frames; i++) g.tick(0.02, (t += 20))
  }
  return { ...g, a, step, restore: () => loadWorld(storage) }
}
test('height is independent from floor, respects bounds and survives save and undo', () => {
  const g = setup(),
    p = { x: 11, z: 12 }
  g.build()
  g.ui.pick = 'brick'
  g.buildAt(p)
  g.tab('地形')
  for (let i = 1; i <= 3; i++) {
    assert(g.buildAt(p))
    assert.equal(levelAt(g.a, 11, 12), i)
  }
  assert(!g.buildAt(p))
  g.ui.pick = 'flatten'
  g.buildAt(p)
  assert.equal(levelAt(g.a, 11, 12), 0)
  g.ui.pick = 'lower'
  assert(g.buildAt(p))
  assert(!g.buildAt(p))
  assert.equal(levelAt(g.a, 11, 12), -1)
  g.undo()
  assert.equal(levelAt(g.s.island, 11, 12), 0)
  g.undo()
  g.finish()
  const a = g.restore().island
  assert.equal(a.ground[611], 'brick')
  assert.equal(elevation(a, 11, 12), 3 * STEP)
})
test('one continuous overlapping brush stroke raises once, with a single undo', () => {
  const g = setup()
  g.build()
  g.tab('地形')
  g.ui.brush = 3
  for (let x = 9; x <= 12; x++) {
    assert(g.buildAt({ x, z: 12 }))
    g.stroke(true)
  }
  g.stroke(false)
  assert.equal(g.ui.undo, 1)
  assert.equal(g.a.heights.filter((n) => n === 1).length, 18)
  g.undo()
  assert(g.s.island.heights.every((h) => h === 0))
})
test('doorway stays on its foundation and wide furniture cannot straddle a ledge', () => {
  const g = setup(),
    a = g.a
  put(a, 'bench', 14, 13)
  g.build()
  g.tab('地形')
  assert(!g.buildAt({ x: 20, z: 23 }))
  assert(!g.buildAt({ x: 20, z: 21 }))
  assert(!g.buildAt({ x: 14, z: 13 }))
  assert(g.buildAt({ x: 9, z: 12 }))
  assert(canBuild(g.s, 'bench', 9, 12))
  assert(canBuild(g.s, 'house', 8, 12))
  g.ui.brush = 3
  assert(g.buildAt({ x: 14, z: 13 }))
  assert.equal(levelAt(a, 14, 13), levelAt(a, 15, 13))
})
test('old saves receive terraces once and keep existing choices', () => {
  const world = freshWorld()
  delete world.island.heights
  paint(world.island, 21, 11, 'brick')
  const old = loadWorld({ getItem: () => JSON.stringify(world) })
  assert(old.island.heights.some((h) => h > 0))
  assert.equal(levelAt(old.island, 21, 11), 0)
  assert.equal(old.island.ground[571], 'brick')
  old.island.heights.fill(0)
  const again = loadWorld({ getItem: () => JSON.stringify(old) })
  assert(again.island.heights.every((h) => h === 0))
})
test('ray picks the raised surface before the base plane in build mode', () => {
  const { a } = setup()
  const curve = new Horizon()
  curve.area = a
  a.heights[459] = 3
  const hit = curve.pick({ origin: { x: 9, y: 10, z: 13.04 }, direction: { x: 0, y: -1, z: -0.5 } })
  assert.equal(hit.x, 9)
  assert(Math.abs(hit.z - 9) < 0.0001)
})
test('running is the default and Shift walks more slowly', () => {
  const g = setup()
  g.keys.add('KeyD')
  g.step(10)
  const run = g.s.player.x - 9
  assert(run > 1.05)
  g.keys.add('ShiftLeft')
  g.step(10)
  const walk = g.s.player.x - 9 - run
  assert(walk > 0 && walk < run * 0.6)
})
test('walking and navigation reject a two-level ledge, jump reaches it with no double jump', () => {
  const g = setup()
  for (let z = 0; z < 50; z++) for (let x = 10; x < 50; x++) g.a.heights[z * 50 + x] = 2
  assert.equal(goNear(g.s, { x: 12, z: 9 }), null)
  g.keys.add('KeyD')
  g.step(12)
  assert(g.s.player.x < 9.5)
  assert(g.jump())
  assert(!g.jump())
  g.step(12)
  assert(g.ui.air.y > STEP * 2)
  g.step(28)
  assert(!g.ui.air)
  assert(g.s.player.x > 10.5)
})
test('jump can clear a water channel or fence and returns to shore on a missed landing', () => {
  for (const mode of ['water', 'fence', 'wide']) {
    const g = setup()
    for (let x = 10; x <= (mode === 'wide' ? 18 : 10); x++) {
      if (mode === 'fence') put(g.a, 'fence', x, 9)
      else paint(g.a, x, 9, 'water')
    }
    g.keys.add('KeyD')
    g.jump()
    g.step(15)
    g.save(true)
    const saved = g.restore()
    assert(walkable(saved, Math.round(saved.player.x), 9))
    g.step(24)
    assert(!g.ui.air)
    assert(walkable(g.s, Math.round(g.s.player.x), 9))
    assert(mode === 'wide' ? g.s.player.x < 9.5 : g.s.player.x > 10.5)
  }
})
test('one step can be crossed on foot or by route, and jump cannot bypass the house', () => {
  const g = setup()
  g.a.heights[460] = 1
  assert(goNear(g.s, { x: 10, z: 9 })?.length)
  g.click({ x: 10, z: 9 })
  g.step(18)
  assert.equal(g.s.player.x, 10)
  g.travel({ x: 21, z: 24 })
  g.keys.add('KeyW')
  g.jump()
  g.step(44)
  assert(!g.s.inside)
  assert(g.s.player.z > 22.5)
})
test('standing hops land in 400ms and cannot change into flight after takeoff', () => {
  const g = setup()
  assert(g.jump())
  g.keys.add('KeyD')
  g.step(10)
  assert(Math.abs(g.ui.air.y - 0.625) < 1e-6)
  assert.equal(g.s.player.x, 9)
  g.step(10)
  assert.equal(g.ui.air, null)
  assert.equal(g.s.player.x, 9)
  g.step()
  assert(g.s.player.x > 9)
})
test('terrace corners and infill cover the entire island, even in diagonal saddles and L-shaped pits', () => {
  const { a } = setup()
  for (let i = 0; i < 256; i++) {
    const x = (i % 16) * 3 + 1,
      z = Math.floor(i / 16) * 3 + 1
    for (let j = 0; j < 4; j++) a.heights[50 * (z + (j >> 1)) + x + (j & 1)] = ((i >> (j * 2)) & 3) - 1
  }
  const { points, triangles, banks } = terraceGeometry(a)
  let area = 0
  for (let i = 0; i < triangles.length; i += 3) {
    const [x, z] = points[triangles[i]],
      [X, Z] = points[triangles[i + 1]],
      [u, v] = points[triangles[i + 2]]
    const twiceArea = (u - x) * (Z - z) - (X - x) * (v - z)
    assert(twiceArea > 0)
    area += twiceArea * 0.5
  }
  assert(Math.abs(area - 2500) < 1e-7)
  assert(banks.every((b) => b.top > b.bottom && b.length > 0))
  a.heights.fill(1)
  a.heights[102] = 0
  assert.equal(terraceLevel(a, 2.48, 2.48), 1)
  assert.equal(terraceLevel(a, 2.2, 2.2), 0)
})
