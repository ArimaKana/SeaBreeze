import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { canBuild, freshWorld, loadWorld, paint, put, walkable } from '../src/game/world.js'
import { activityPose } from '../src/game/interactions.js'
import { key, cell, dist } from '../src/game/catalog.js'
import { tramNetwork, trackMask, stepTram } from '../src/game/tram.js'

const p = (x, z = 26) => ({ x, z })

function setup() {
  let raw
  const storage = { getItem: () => raw, setItem: (_, text) => { raw = text } }
  const s = freshWorld()
  s.sound = false
  s.island.items = {}
  s.island.ground.fill('grass')
  s.island.heights.fill(0)
  Object.assign(s.player, p(20, 27))
  const g = createGame(s, storage)
  g.animals.length = 0
  g.build()
  g.tab('电车')
  return { g, a: s.island, read: () => loadWorld(storage) }
}

function station(g, x, z = 26) {
  g.tab('电车')
  g.ui.pick = 'tramStop'
  assert.equal(g.buildAt(p(x, z)), true)
}
function tick(g, seconds) {
  for (let i = 0; i < Math.round(seconds * 20); i++) g.tick(0.05, performance.now())
}

test('outdoor rails can cross a bridge and be removed one layer at a time', () => {
  const { g, a, read } = setup()
  assert(g.categories().includes('电车'))
  assert.equal(g.ui.pick, 'tramTrack')
  assert.match(g.problem(p(20, 23)), /门口/)
  paint(a, 22, 26, 'water')
  assert.match(g.problem(p(22)), /栈桥/)
  put(a, 'bridge', 22, 26, 1)
  assert(g.layTrack(p(20), p(24)))
  assert.equal(a.items['22,26'].tram, true)
  assert(walkable(g.s, 22, 26))
  assert(walkable(g.s, 21, 26))
  station(g, 20)
  station(g, 24)
  assert.match(g.problem(p(22)), /陆地/)
  assert.equal(g.trams.lines.length, 1)
  g.finish()
  assert.equal(tramNetwork(read().island).lines.length, 1)
  g.build()
  g.tab('拆除')
  g.buildAt(p(20))
  assert.equal(a.items['20,26'].id, 'tramTrack')
  assert.equal(g.trams.lines.length, 0)
  g.buildAt(p(22))
  assert.deepEqual(a.items['22,26'], { id: 'bridge', x: 22, z: 26, rot: 1 })
  assert(!g.trams.nodes.has('22,26'))
  g.cancelBuild()
  assert.equal(g.trams.lines.length, 1)
  assert.equal(read().island.items['22,26'].tram, true)
  g.door()
  assert(!g.categories().includes('电车'))
  assert.match(canBuild(g.s, 'tramStop', 1, 1), /室外/)
  assert.match(canBuild(g.s, 'tramTrack', 1, 1), /室外/)
})

test('moving a stop keeps its track and cannot introduce a branch through the old location', () => {
  const { g, a } = setup()
  g.layTrack(p(20), p(24))
  station(g, 20)
  station(g, 24)
  g.tab('移动')
  assert(g.buildAt(p(20)))
  assert.match(g.problem(p(21, 25)), /分岔/)
  assert(g.buildAt(p(21)))
  assert.equal(a.items['20,26'].id, 'tramTrack')
  assert.equal(a.items['21,26'].id, 'tramStop')
  assert.equal(g.trams.lines.length, 1)
  assert(g.buildAt(p(22)))
  assert(g.buildAt(p(22, 29)))
  assert.equal(g.trams.lines.length, 0)
  g.undo()
  assert.equal(g.trams.lines.length, 1)
})

test('the extra platform tile boards, moves and removes the same stop without adding a rail', () => {
  const { g, a, read } = setup()
  assert(g.layTrack(p(20), p(24)))
  station(g, 20)
  station(g, 24)
  assert.equal(g.platforms.get('20,25'), g.trams.nodes.get('20,26'))
  assert.equal(g.trams.nodes.size, 5)
  g.finish()
  assert(!read().island.items['20,25'])
  g.click(p(20, 25))
  assert.equal(g.ui.activity.kind, 'tram')
  assert.equal(g.ui.activity.waiting, false)
  g.build()
  g.tab('移动')
  assert(g.buildAt(p(20, 25)))
  assert(g.buildAt(p(21)))
  assert.equal(a.items['20,26'].id, 'tramTrack')
  assert(!g.platforms.has('20,25'))
  g.tab('拆除')
  assert(g.buildAt(p(21, 25)))
  assert.equal(a.items['21,26'].id, 'tramTrack')
  assert.equal(g.trams.lines.length, 0)
  g.undo()
  assert(g.platforms.has('21,25'))
  g.cancelBuild()
  assert(g.platforms.has('20,25'))
})

test('platforms follow a new bend, avoid occupied land and return when space is freed', () => {
  const { g, a } = setup()
  station(g, 20)
  assert(g.platforms.has('20,25'))
  g.tab('电车')
  assert(g.layTrack(p(20), p(20, 29)))
  assert(g.platforms.has('19,26'))
  assert(g.layTrack(p(20), p(23)))
  assert(g.platforms.has('19,25'))
  put(a, 'bench', 18, 25)
  paint(a, 19, 26, 'water')
  station(g, 23)
  assert(g.platforms.has('20,25'))
  g.tab('地形')
  g.ui.pick = 'raise'
  assert(g.buildAt(p(20, 25)))
  assert.equal(g.trams.nodes.get('20,26').platform, null)
  assert.equal(g.trams.lines.length, 1)
  g.undo()
  assert(g.platforms.has('20,25'))
})

test('a neighboring line can pass beside a platform but its terminus cannot point into the post', () => {
  const { g } = setup()
  assert(g.layTrack(p(23), p(27)))
  station(g, 23)
  g.tab('电车')
  assert(g.layTrack(p(23, 24), p(27, 24)))
  assert(g.platforms.get('23,25').platform.narrow)
  g.undo()
  assert(g.layTrack(p(23, 22), p(23, 24)))
  assert(!g.platforms.has('23,25'))
  assert(g.platforms.has('23,27'))
})

test('a starter island can run over the eastern crossing and dismount safely above water', () => {
  const s = freshWorld()
  s.sound = false
  const g = createGame(s, { setItem() {} })
  g.build()
  g.tab('电车')
  assert(g.layTrack(p(26, 23), p(29, 23)))
  station(g, 26, 23)
  station(g, 29, 23)
  g.finish()
  g.travel(p(26, 23))
  g.action(p(26, 23))
  tick(g, 3.2)
  g.jump()
  const { x, z } = cell(s.player)
  assert.equal(z, 23)
  assert(x === 27 || x === 28)
  assert.equal(s.island.items[key(x, z)].id, 'bridge')
  assert(walkable(s, x, z))
  assert(!g.ui.activity)
})

test('spans validate the whole stroke, preserve stops, refuse junctions and undo together', () => {
  const { g, a } = setup()
  put(a, 'bench', 22, 26)
  assert(!g.layTrack(p(20), p(25)))
  assert(!a.items['20,26'])
  delete a.items['22,26']
  a.heights[26 * 50 + 23] = 1
  assert(!g.layTrack(p(20), p(25)))
  assert.equal(g.ui.undo, 0)
  a.heights.fill(0)
  station(g, 21)
  g.tab('电车')
  assert(g.layTrack(p(20), p(25), true))
  assert(g.layTrack(p(25), p(25, 28), true))
  g.stroke(false)
  assert.equal(a.items['21,26'].id, 'tramStop')
  assert.equal(trackMask(a, p(25)), 9)
  assert.match(g.problem(p(22, 25)), /分岔/)
  g.tab('地形')
  assert.match(g.problem(p(22)), /拆除轨道/)
  g.undo()
  assert.deepEqual(Object.keys(g.s.island.items), ['21,26'])
  g.tab('电车')
  g.ui.linking = true
  g.click(p(21))
  g.click(p(26, 28))
  assert.equal(g.ui.toast, '')
  assert.equal(g.ui.undo, 2)
  assert.equal(g.trams.nodes.size, 8)
  assert.equal(g.ui.trackFrom, null)
})

test('auto-link routes around obstacles and flags unreachable endpoints with a red preview', () => {
  const { g, a } = setup()
  put(a, 'bench', 23, 26)
  g.tab('电车')
  g.ui.linking = true
  g.click(p(20))
  assert.deepEqual(g.ui.trackFrom, p(20))
  const plan = g.trackPlan(p(20), p(25, 28))
  assert.equal(plan.error, undefined)
  assert.deepEqual(plan.cells[0], p(20))
  assert.deepEqual(plan.cells.at(-1), p(25, 28))
  assert(plan.cells.length >= 8)
  assert(!plan.cells.some((c) => c.x === 23 && c.z === 26), 'route avoids the bench')

  // Water at the destination needs a bridge first, so the route fails in preview.
  paint(a, 25, 28, 'water')
  const bad = g.trackPlan(p(20), p(25, 28))
  assert.equal(bad.error, '当前终点无法连线')
  assert.ok(bad.cells.length > 0, 'failed preview keeps cells to paint red')
  g.click(p(25, 28))
  assert.equal(g.ui.toast, '当前终点无法连线')
  assert.equal(g.ui.undo, 0)
  assert.deepEqual(g.ui.trackFrom, p(20), 'failed endpoint keeps the chosen start')

  // Height differences cannot be linked either.
  paint(a, 25, 28, 'grass')
  a.heights[28 * 50 + 25] = 1
  assert.equal(g.trackPlan(p(20), p(25, 28)).error, '当前终点无法连线')
  a.heights[28 * 50 + 25] = 0

  g.click(p(25, 28))
  assert.equal(g.ui.toast, '')
  assert.equal(g.ui.undo, 1)
  assert.equal(g.ui.trackFrom, null)
  assert.equal(a.items['23,26'].id, 'bench')
  const nodes = tramNetwork(a).nodes
  assert(nodes.has('20,26') && nodes.has('25,28'))
})

test('shuttles brake at intermediate stations, reverse at termini and ignore unused track tails', () => {
  const { g } = setup()
  assert(g.layTrack(p(26), p(18)))
  for (const x of [24, 20, 21]) station(g, x)
  const [line] = g.trams.lines
  assert(!line.loop)
  const stops = []
  for (let i = 0; i < 500; i++) {
    const { x, at, angle } = line.car
    assert(x >= 20 && x <= 24)
    assert.equal(angle, Math.PI / 2)
    if (at >= 0 && stops.at(-1) !== at) stops.push(at)
    stepTram(line, 0.05)
    assert(Math.abs(line.car.x - x) < 0.131)
  }
  assert.deepEqual(stops.slice(0, 6), [0, 1, 2, 1, 0, 1])
})

test('loops take all four bends smoothly, with separate service for each connected line', () => {
  const { g, a } = setup()
  const corners = [p(20), p(24), p(24, 29), p(20, 29)]
  for (let i = 0; i < 4; i++) assert(g.layTrack(corners[i], corners[(i + 1) % 4]))
  station(g, 21)
  station(g, 24, 29)
  station(g, 15)
  station(g, 16)
  const network = tramNetwork(a)
  assert.equal(network.lines.length, 2)
  const { line } = network.byStop.get('21,26')
  assert(line.loop)
  const covered = new Set()
  for (let i = 0; i < 400; i++) {
    const before = { ...line.car }
    stepTram(line, 0.05)
    assert(dist(before, line.car) < 0.131)
    assert(Math.cos(before.angle - line.car.angle) > 0.97)
    const { x, z } = cell(line.car)
    covered.add(key(x, z))
  }
  assert.equal(covered.size, 14)
})

test('ride and camera follow the car, saves and dismounts stay by the current track', () => {
  const { g, read } = setup()
  assert(g.layTrack(p(20), p(30)))
  station(g, 20)
  station(g, 30)
  g.finish()
  g.click(p(20))
  assert.equal(g.ui.activity.kind, 'tram')
  assert(!g.ui.activity.waiting)
  tick(g, 4)
  const car = g.trams.lines[0].car
  assert(car.x > 23)
  assert.equal(g.s.player.x, car.x)
  assert.equal(activityPose(g.ui.activity, g.activityItem()).x, car.x)
  g.openCamera()
  tick(g, 1)
  assert.equal(g.s.player.x, car.x)
  assert(car.x > 25)
  g.closeCamera()
  g.save(true)
  const saved = read()
  assert(dist(saved.player, car) < 1.2)
  assert(walkable(saved, saved.player.x, saved.player.z))
  g.action()
  assert(!g.ui.activity)
  assert.deepEqual(cell(g.s.player), cell(saved.player))
})

test('a lone stop explains the missing link, waiting auto-boards and can be skipped or cancelled', () => {
  const { g } = setup()
  station(g, 20)
  g.finish()
  g.action(p(20))
  assert(!g.ui.activity)
  assert.match(g.ui.toast, /还没通车/)
  g.build()
  g.tab('电车')
  g.layTrack(p(20), p(25))
  station(g, 25)
  g.finish()
  g.travel(p(25, 27))
  g.action()
  assert(g.ui.activity.waiting)
  g.jump()
  assert(!g.ui.activity)
  g.action()
  tick(g, 5.5)
  assert(!g.ui.activity.waiting)
  assert.equal(g.ui.activity.at, 1)
  assert.equal(g.s.player.x, 25)
  g.travel(p(20, 27))
  g.action()
  assert(g.ui.activity.waiting)
  g.action()
  tick(g, 0.5)
  assert.equal(g.s.player.x, 20)
  g.build()
  assert(!g.ui.activity)
})
