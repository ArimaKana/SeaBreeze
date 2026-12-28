import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, put, paint, ground, itemAt } from '../src/game/world.js'

function setup() {
  const s = freshWorld(),
    a = s.island
  s.sound = false
  a.items = {}
  a.ground.fill('grass')
  a.heights.fill(0)
  s.player = { x: 4, z: 4, angle: 0 }
  const g = createGame(s, { setItem() {} })
  g.build()
  return { g, s, a }
}

test('demolition brush removes a block of objects and restores bare ground in one undo', () => {
  const { g, a } = setup()
  put(a, 'bench', 9, 35)
  put(a, 'rocks', 11, 35)
  put(a, 'fence', 11, 37)
  put(a, 'teaTable', 9, 36, 0, { tea: 'daisy' })
  paint(a, 11, 36, 'stone')
  g.tab('拆除')
  g.ui.brush = 3
  assert.equal(g.problem({ x: 10, z: 36 }), '')
  assert(g.buildAt({ x: 10, z: 36 }))
  assert.equal(itemAt(a, 9, 35), undefined)
  assert.equal(itemAt(a, 11, 35), undefined)
  assert.equal(itemAt(a, 11, 37), undefined)
  assert.equal(itemAt(a, 9, 36).id, 'teaTable')
  assert.equal(ground(a, 11, 36), 'grass')
  assert.equal(g.ui.undo, 1)
  g.undo()
  const restored = g.s.island
  assert.equal(itemAt(restored, 9, 35).id, 'bench')
  assert.equal(itemAt(restored, 11, 35).id, 'rocks')
  assert.equal(itemAt(restored, 11, 37).id, 'fence')
  assert.equal(ground(restored, 11, 36), 'stone')
  assert.equal(itemAt(restored, 9, 36).id, 'teaTable')
  g.ui.brush = 1
  assert.equal(g.problem({ x: 9, z: 36 }), '先把桌上的茶点取下来吧')
  assert(!g.buildAt({ x: 9, z: 36 }))
  assert.equal(itemAt(a, 9, 36).id, 'teaTable')
})

test('one demolition brush stroke skips cells it already cleared and undoes as one step', () => {
  const { g, a } = setup()
  paint(a, 12, 36, 'water')
  put(a, 'bridge', 12, 36)
  put(a, 'rocks', 14, 36)
  paint(a, 14, 36, 'stone')
  g.tab('拆除')
  g.ui.brush = 3
  assert(g.buildAt({ x: 11, z: 36 }))
  g.stroke(true)
  assert(!g.buildAt({ x: 12, z: 36 }))
  assert.equal(ground(a, 12, 36), 'water')
  assert(g.buildAt({ x: 13, z: 36 }))
  assert.equal(itemAt(a, 14, 36), undefined)
  assert.equal(ground(a, 14, 36), 'stone')
  g.stroke(false)
  assert.equal(g.ui.undo, 1)
  g.undo()
  const restored = g.s.island
  assert.equal(itemAt(restored, 12, 36).id, 'bridge')
  assert.equal(ground(restored, 12, 36), 'water')
  assert.equal(itemAt(restored, 14, 36).id, 'rocks')
  assert.equal(ground(restored, 14, 36), 'stone')
})

test('a brush stroke turns a stop into track once instead of erasing the new rail too', () => {
  const { g, a } = setup()
  put(a, 'tramStop', 16, 36)
  g.tab('拆除')
  g.ui.brush = 3
  assert(g.buildAt({ x: 15, z: 36 }))
  g.stroke(true)
  assert(!g.buildAt({ x: 16, z: 36 }))
  g.stroke(false)
  assert.equal(a.items['16,36'].id, 'tramTrack')
})

test('demolition brush clears indoor furniture and keeps the room floor', () => {
  const { g, s } = setup()
  g.door()
  g.build()
  const room = s.room
  put(room, 'lowtable', 2, 3)
  put(room, 'stool', 3, 3)
  g.tab('拆除')
  g.ui.brush = 3
  assert(g.buildAt({ x: 2, z: 3 }))
  assert.equal(itemAt(room, 2, 3), undefined)
  assert.equal(itemAt(room, 3, 3), undefined)
})
