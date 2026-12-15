import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, entry, parseWorld } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'

const OPEN = { x: 17, z: 27 }

function play() {
  const saved = {}
  const s = freshWorld()
  s.sound = false
  s.look = defaultLook()
  const g = createGame(s, { setItem: (key, value) => (saved[key] = value) })
  g.saved = saved
  g.step = (times = 1) => {
    for (let i = 0; i < times; i++) g.tick(0.05, performance.now())
  }
  return g
}

test('chase view toggles, persists, and is refused while building, inside or crossing', () => {
  const g = play()
  assert.equal(g.ui.chase, false)
  assert.equal(g.s.chase, false)
  assert.equal(g.toggleView(), true)
  assert.equal(g.ui.chase, true)
  assert.equal(g.s.chase, true)
  const stored = JSON.parse(g.saved['pomelo-isle-v1'])
  assert.equal(stored.chase, true)
  assert.equal(parseWorld(JSON.stringify(stored)).chase, true)
  const legacy = { ...g.s }
  delete legacy.chase
  assert.equal(parseWorld(JSON.stringify(legacy)).chase, false)
  assert.equal(g.toggleView(), true)
  assert.equal(g.ui.chase, false)

  g.toggleView()
  g.build()
  assert.equal(g.toggleView(), false)
  assert.equal(g.ui.chase, true)
  assert.match(g.ui.toast, /建造/)
  g.finish()
  g.ui.crossing = { elapsed: 0, start: { ...g.s.player }, switched: false }
  assert.equal(g.toggleView(), false)
  g.ui.crossing = null

  g.s.inside = g.ui.inside = true
  assert.equal(g.toggleView(), false)
  assert.equal(g.ui.chase, true)
  assert.match(g.ui.toast, /出门后/)
  assert.equal(g.toggleView(), false)
  g.s.inside = g.ui.inside = false
  assert.equal(g.toggleView(), true)
  assert.equal(g.ui.chase, false)
})

test('entering the cottage keeps the preference and leaving resumes chase controls', () => {
  const g = play()
  g.toggleView()
  Object.assign(g.s.player, entry(g.s))
  g.door()
  assert.equal(g.s.inside, true)
  assert.equal(g.ui.chase, true)
  assert.equal(g.s.chase, true)
  g.door()
  assert.equal(g.s.inside, false)
  assert.equal(g.ui.chase, true)
  assert.equal(g.ui.backing, false)
})

test('W drives forward, S backs up along the heading, A/D steer in place', () => {
  const g = play()
  Object.assign(g.s.player, { ...OPEN, angle: Math.PI / 2 })
  g.toggleView()

  g.keys.add('KeyW')
  g.step(10)
  g.keys.clear()
  assert(Math.abs(g.s.player.x - (OPEN.x + 2.8)) < 0.001)
  assert.equal(g.s.player.z, OPEN.z)
  assert(Math.abs(g.s.player.angle - Math.PI / 2) < 1e-9)
  assert.equal(g.ui.backing, false)

  Object.assign(g.s.player, { ...OPEN, angle: Math.PI / 2 })
  g.keys.add('KeyS')
  g.step(10)
  assert.equal(g.ui.backing, true)
  assert(Math.abs(g.s.player.x - (OPEN.x - 5.6 * 0.62 * 0.5)) < 0.001)
  assert(Math.abs(g.s.player.angle - Math.PI / 2) < 1e-9)
  g.keys.clear()
  g.step()
  assert.equal(g.ui.backing, false)

  Object.assign(g.s.player, { ...OPEN, angle: 0 })
  g.step()
  g.keys.add('KeyD')
  g.step(6)
  g.keys.clear()
  assert(Math.abs(g.s.player.x - OPEN.x) < 1e-9)
  assert(Math.abs(g.s.player.z - OPEN.z) < 1e-9)
  assert(Math.abs(g.s.player.angle + 2.85 * 0.3) < 1e-9)

  g.keys.add('KeyW')
  g.keys.add('KeyA')
  const before = g.s.player.angle
  g.step(4)
  g.keys.clear()
  assert(g.s.player.angle > before, 'A turns while driving forward')
  assert(g.s.player.x !== OPEN.x || g.s.player.z !== OPEN.z)
})

test('jumping follows the character heading and tapping still walks the path', () => {
  const g = play()
  Object.assign(g.s.player, { ...OPEN, angle: Math.PI / 2 })
  g.toggleView()
  g.keys.add('KeyW')
  g.jump()
  assert(g.ui.air)
  assert(Math.abs(g.ui.air.vx - 5.35) < 1e-6)
  assert(Math.abs(g.ui.air.vz) < 1e-6)
  g.resetMove()
  assert.equal(g.ui.backing, false)

  Object.assign(g.s.player, { ...OPEN, angle: 0 })
  g.ui.tick++
  g.click({ x: 21, z: 27 })
  g.step(30)
  assert.equal(g.s.player.x, 21)
  assert.equal(g.s.player.z, 27)
  assert(Math.abs(g.s.player.angle - Math.PI / 2) < 1e-9)
  assert.equal(g.ui.chase, true)
})

test('V switches views from the keyboard', () => {
  const previous = globalThis.window
  globalThis.window = { matchMedia: () => ({ matches: false }) }
  try {
    const g = play()
    g.keydown({ code: 'KeyV', altKey: false, metaKey: false, repeat: false, target: null, preventDefault() {} })
    assert.equal(g.ui.chase, true)
    assert.equal(g.s.chase, true)
    g.keydown({ code: 'KeyV', altKey: false, metaKey: false, repeat: false, target: null, preventDefault() {} })
    assert.equal(g.ui.chase, false)
  } finally {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  }
})
