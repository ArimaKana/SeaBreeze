import assert from 'node:assert/strict'
import test from 'node:test'
import { cell, isCoaster, key } from '../src/game/catalog.js'
import { coasterNetwork, coasterPoint, loopProblem, railOffset, SEAT, stepCoaster } from '../src/game/coaster.js'
import { activityPose } from '../src/game/interactions.js'
import { createGame } from '../src/game/play.js'
import { canBuild, freshWorld, loadWorld, paint, put, walkable } from '../src/game/world.js'

const p = (x, z = 28) => ({ x, z })
const station = '20,28'
function setup() {
  let raw
  const storage = { getItem: () => raw, setItem: (_, value) => { raw = value } }
  const s = freshWorld()
  s.island.items = {}
  s.island.ground.fill('grass')
  s.island.heights.fill(0)
  s.sound = false
  Object.assign(s.player, p(20, 29))
  const g = createGame(s, storage)
  g.animals.length = 0
  g.build()
  g.tab('过山车')
  return { g, s, read: () => loadWorld(storage) }
}
function draw(g) {
  for (const pt of [p(20), p(26), p(26, 24), p(18, 24), p(18)]) assert(g.buildAt(pt))
  assert(g.coaster.close())
  assert.equal(g.ui.coaster.path.length, 24)
}
function stunts(g, roll = 'left') {
  g.coaster.select(3)
  assert(g.coaster.stunt(roll))
  g.coaster.select(14)
  assert(g.coaster.stunt('loop'))
}
const near = (a, b) => assert(Math.abs(a - b) < 1e-6, a + ' != ' + b)
function samePoint(a, b) {
  for (const axis of ['x', 'y', 'z']) near(a[axis], b[axis])
}

test('ground planning is provisional, rejects collisions and requires an explicit closed circuit', () => {
  const { g, s, read } = setup()
  assert(g.categories().includes('过山车'))
  assert.match(g.problem(p(20, 23)), /门口/)
  assert.match(g.problem(p(20, 29)), /自己/)
  assert(!g.buildAt(p(-1)))
  assert(g.buildAt(p(20)))
  assert(!g.coaster.close())
  assert(!g.coaster.adjust(1))
  assert(!g.coaster.stunt('left'))
  paint(s.island, 22, 28, 'water')
  assert(!g.buildAt(p(24)))
  assert.match(g.ui.toast, /水面/)
  assert.equal(g.ui.coaster.path.length, 1)
  paint(s.island, 22, 28, 'grass')
  s.island.heights[28 * 50 + 22] = 1
  assert(!g.buildAt(p(24)))
  s.island.heights.fill(0)
  put(s.island, 'carousel', 22, 26)
  assert(!g.buildAt(p(24)))
  assert.equal(g.ui.coaster.path.length, 1)
  delete s.island.items['22,26']
  assert(g.buildAt(p(26)))
  assert(!g.buildAt(p(21)))
  assert(!g.coaster.close())
  g.finish()
  assert.equal(g.ui.mode, 'build')
  g.save(true)
  assert.deepEqual(read().island.items, {})
  g.undo()
  assert.equal(g.ui.coaster.path.length, 1)
  g.undo()
  assert.equal(g.ui.coaster, null)
  g.cancelBuild()
  g.door()
  assert(!g.categories().includes('过山车'))
  assert.match(canBuild(s, 'coasterStation', 1, 1), /室外/)
  assert.match(canBuild(s, 'coasterTrack', 1, 1), /室外/)
})

test('a stroke, auto-completed return leg, graded height edits and drive changes have separate undo steps', () => {
  const { g, s } = setup()
  g.click(p(20))
  g.stroke(true)
  g.click(p(26))
  g.click(p(26, 24))
  g.stroke(false)
  g.undo()
  assert.equal(g.ui.coaster, null)
  draw(g)
  g.undo()
  assert(!g.ui.coaster.course)
  assert.deepEqual(cell(g.ui.coaster.path.at(-1)), p(18))
  g.click(p(20))
  assert(g.ui.coaster.course)
  g.coaster.select(0)
  assert(!g.coaster.adjust(1))
  assert(!g.coaster.adjust(0, 'boost'))
  g.coaster.select(12)
  const before = g.ui.coaster.path[12].lift
  for (let i = 0; i < 4; i++) assert(g.coaster.adjust(1))
  assert.equal(loopProblem(g.ui.coaster.path), '')
  assert.equal(g.ui.coaster.path[12].lift, before + 4)
  assert(g.ui.coaster.path[11].lift >= before + 3)
  assert(g.coaster.adjust(0, 'boost'))
  g.undo()
  assert.equal(g.ui.coaster.path[12].drive, 'normal')
  g.coaster.redraw()
  assert(!g.ui.coaster.course)
  g.undo()
  assert(g.ui.coaster.course)
  assert(g.coaster.commit())
  assert.equal(g.ui.undo, 1)
  assert.equal(Object.keys(s.island.items).length, 24)
  g.undo()
  assert.equal(g.coaster.routes.size, 0)
  assert.deepEqual(s.island.items, {})
})

test('stunts reserve independent straights, never overlap a turn, the station or another feature', () => {
  const { g } = setup()
  draw(g)
  g.coaster.select(6)
  assert(!g.coaster.stunt('left'))
  g.coaster.select(8)
  assert(!g.coaster.stunt('loop'))
  assert.match(g.ui.toast, /5 格/)
  g.coaster.select(1)
  assert(g.coaster.stunt('loop'))
  assert.equal(g.ui.coaster.selected, 3)
  assert(g.ui.coaster.course.sections.slice(1, 6).every((s) => s.feature === 'loop'))
  g.coaster.select(5)
  assert(g.coaster.stunt(''))
  assert(!g.ui.coaster.path.some((s) => s.stunt))
  g.undo()
  assert.equal(g.ui.coaster.path[3].stunt, 'loop')
  g.coaster.select(13)
  assert(g.coaster.stunt('right'))
  g.coaster.select(15)
  assert(!g.coaster.stunt('loop'))
  assert.equal(loopProblem(g.ui.coaster.path), '')
  assert(loopProblem(g.ui.coaster.path.map((p, i) => i === 15 ? { ...p, stunt: 'loop' } : p)))
})

test('both rails and the seat meet at every seam, including inverted and wraparound sections', () => {
  const { g } = setup()
  draw(g)
  for (const roll of ['left', 'right']) {
    stunts(g, roll)
    const course = g.ui.coaster.course
    const { sections, points, length } = course
    assert(length > 34)
    for (const [i, section] of sections.entries()) {
      const a = section.samples.at(-1), b = sections[(i + 1) % sections.length].samples[0]
      samePoint(a, b)
      for (const side of [-0.23, 0, 0.23]) samePoint(railOffset(a, side, SEAT), railOffset(b, side, SEAT))
    }
    samePoint(coasterPoint(course, length), points[0])
    for (const index of [3, 14]) {
      const samples = sections[index].samples, top = samples[samples.length >> 1]
      const seat = railOffset(top, 0, SEAT)
      assert(seat.y < top.y - 0.32)
      assert(railOffset(top, 0, 2).y > 0.3)
      if (index === 3) near(top.roll, roll === 'left' ? -Math.PI : Math.PI)
      else {
        assert(top.y > 4)
        assert(Math.cos(top.pitch) < -0.99)
        const start = sections[13].samples[0], end = sections[15].samples.at(-1)
        assert(Math.hypot(start.x - end.x, start.z - end.z) > 0.9)
      }
    }
    for (let i = 1; i < points.length; i++) {
      assert(points[i].distance > points[i - 1].distance)
      const v = coasterPoint(course, (points[i].distance + points[i - 1].distance) / 2)
      const seat = railOffset(v, 0, SEAT), prev = railOffset(points[i - 1], 0, SEAT)
      assert(Math.hypot(seat.x - prev.x, seat.y - prev.y, seat.z - prev.z) < 0.25)
    }
  }
})

test('the train traverses both inversions, brakes at the station, repeats and dismounts safely', () => {
  const { g, s, read } = setup()
  draw(g)
  stunts(g)
  g.finish(true)
  const act = g.ui.activity
  assert.equal(act.kind, 'coaster')
  const seen = new Set()
  const inverted = new Set()
  for (let i = 0; i < 900 && !act.laps; i++) {
    g.tick(0.04, performance.now())
    seen.add(act.car.index)
    const pose = activityPose(act, g.activityItem())
    if (pose.y < act.car.y - 0.25) {
      inverted.add(act.course.sections[act.car.index].feature)
      samePoint(pose, railOffset(act.car, 0, SEAT))
      assert.deepEqual(g.ui.pos, cell(act.car))
      if (inverted.size === 2 && !g.ui.camera) {
        g.save(true)
        assert.deepEqual(cell(read().player), p(20, 29))
        assert(g.openCamera())
      }
    }
  }
  assert.equal(seen.size, 24)
  assert.deepEqual(inverted, new Set(['left', 'loop']))
  assert.equal(act.laps, 1)
  assert.equal(act.speed, 0)
  samePoint(act.car, act.course.points[0])
  g.closeCamera()
  for (let i = 0; i < 40; i++) g.tick(0.05, performance.now())
  assert(act.speed > 0)
  g.action()
  assert.equal(g.ui.activity, null)
  assert.deepEqual(cell(s.player), p(20, 29))
  assert(walkable(s, 20, 29))
  g.click(p(20))
  assert.equal(g.ui.activity.phase, 0)
  assert(g.jump())
  assert.equal(g.ui.activity, null)
})

test('brakes and boosters change speed and malformed saves never produce an open ride', () => {
  const { g, read } = setup()
  draw(g)
  function speed(drive) {
    g.coaster.select(1)
    g.coaster.adjust(0, drive)
    const course = g.ui.coaster.course
    const car = course.points.find((q) => q.index === 1)
    const act = { course, phase: car.distance, car, speed: 3, dwell: 0 }
    stepCoaster(act, 0.1)
    return act.speed
  }
  assert(speed('brake') < speed('normal'))
  assert(speed('boost') > speed('normal'))
  stunts(g)
  g.finish()
  const { island } = read()
  assert.equal(coasterNetwork(island).size, 1)
  delete island.items['22,28']
  assert.equal(coasterNetwork(island).size, 0)
  const broken = read()
  broken.island.items['23,28'].stunt = 'missing'
  const game = createGame(broken, { setItem() {} })
  game.click(p(20))
  assert.equal(game.ui.activity, null)
  assert.match(game.ui.toast, /未闭环/)
})

test('multiple circuits can be re-edited and erased as a unit without damaging another line', () => {
  const { g, s, read } = setup()
  draw(g)
  stunts(g)
  assert(g.coaster.commit())
  for (const pt of [p(27), p(30), p(30, 26), p(27, 26), p(27)]) assert(g.buildAt(pt))
  g.finish()
  const saved = read()
  assert.equal(coasterNetwork(saved.island).size, 2)
  assert.equal(saved.island.items['23,28'].stunt, 'left')
  g.build()
  g.tab('过山车')
  g.click(p(23))
  assert.equal(g.ui.coaster.editing, station)
  assert(g.coaster.stunt('right'))
  g.save(true)
  assert.equal(read().island.items['23,28'].stunt, 'left')
  assert(g.coaster.commit())
  assert.equal(s.island.items['23,28'].stunt, 'right')
  g.tab('地形')
  assert(!g.buildAt(p(23)))
  assert.equal(s.island.heights[28 * 50 + 23], 0)
  g.tab('移动')
  assert(!g.buildAt(p(23)))
  g.tab('地面')
  g.ui.pick = 'water'
  assert(!g.buildAt(p(23)))
  g.tab('拆除')
  g.ui.brush = 3
  assert(g.buildAt(p(23)))
  assert.equal(g.coaster.routes.size, 1)
  assert(Object.values(s.island.items).every((o) => !isCoaster(o) || o.station === key(27, 28)))
  g.undo()
  assert.equal(g.coaster.routes.size, 2)
  assert.equal(s.island.items['23,28'].stunt, 'right')
  g.cancelBuild()
  assert.deepEqual(s.island.items, saved.island.items)
  g.build()
  g.tab('过山车')
  g.click(p(23))
  g.coaster.redraw()
  for (const pt of [p(22), p(22, 26), p(20, 26), p(20)]) assert(g.buildAt(pt))
  g.finish()
  assert.equal(coasterNetwork(read().island).get(station).sections.length, 8)
  assert(!s.island.items['23,28'])
})
