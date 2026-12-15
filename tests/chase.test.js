import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, entry, parseWorld, put } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'

const OPEN = { x: 17, z: 27 }

function play() {
  const saved = {}
  const s = freshWorld()
  s.sound = false
  s.look = defaultLook()
  // Clear a flat practice field around OPEN so movement in every direction
  // is unobstructed regardless of the island's original plants.
  for (let x = 13; x <= 22; x++)
    for (let z = 24; z <= 32; z++) {
      delete s.island.items[x + ',' + z]
      s.island.ground[z * 50 + x] = 'grass'
    }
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
  g.s.player.angle = 1.25
  assert.equal(g.toggleView(), true)
  assert.equal(g.ui.chase, true)
  assert.equal(g.s.chase, true)
  assert.equal(g.ui.camYaw, 1.25)
  assert.equal(g.ui.camPitch, 0)
  const stored = JSON.parse(g.saved['pomelo-isle-v1'])
  assert.equal(stored.chase, true)
  assert.equal(parseWorld(JSON.stringify(stored)).chase, true)
  const legacy = { ...g.s }
  delete legacy.chase
  assert.equal(parseWorld(JSON.stringify(legacy)).chase, false)
  assert.equal(g.toggleView(), true)
  assert.equal(g.ui.chase, false)
  assert.equal(g.look(120, 20), false, 'camera drag is ignored outside chase view')

  g.s.player.angle = 0.4
  assert.equal(g.toggleView(), true)
  assert.equal(g.ui.camYaw, 0.4, 'entering chase view starts behind the character')
  g.look(100, 40)
  assert(g.ui.camYaw !== 0.4 && g.ui.camPitch > 0)
  g.build()
  assert.equal(g.toggleView(), false)
  assert.equal(g.ui.chase, true)
  assert.match(g.ui.toast, /建造/)
  g.finish()
  assert.equal(g.ui.camYaw, 0.4, 'leaving build resets the camera behind the player')
  assert.equal(g.ui.camPitch, 0)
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
  Object.assign(g.s.player, { ...OPEN, angle: 0.3 })
  g.toggleView()
  g.look(-160, 60)
  assert(g.ui.camPitch > 0)
  Object.assign(g.s.player, entry(g.s))
  g.door()
  assert.equal(g.s.inside, true)
  assert.equal(g.ui.chase, true)
  assert.equal(g.s.chase, true)
  g.door()
  assert.equal(g.s.inside, false)
  assert.equal(g.ui.chase, true)
  assert.equal(g.ui.camYaw, g.s.player.angle, 'camera resets behind the character on return')
  assert.equal(g.ui.camPitch, 0)
})

test('WASD moves relative to the camera and the character faces its movement', () => {
  const g = play()
  Object.assign(g.s.player, { ...OPEN, angle: 0 })
  g.toggleView()
  assert.equal(g.ui.camYaw, 0)

  g.keys.add('KeyW')
  g.step(10)
  g.keys.clear()
  assert(Math.abs(g.s.player.x - OPEN.x) < 1e-9)
  assert(Math.abs(g.s.player.z - (OPEN.z + 2.8)) < 1e-6)
  assert(Math.abs(g.s.player.angle) < 1e-9)
  assert.equal(g.ui.camYaw, 0)

  Object.assign(g.s.player, { ...OPEN, angle: 0 })
  g.step()
  g.keys.add('KeyS')
  g.step(10)
  g.keys.clear()
  assert(Math.abs(g.s.player.x - OPEN.x) < 1e-9)
  assert(Math.abs(g.s.player.z - (OPEN.z - 2.8)) < 1e-6)
  assert(Math.abs(Math.abs(g.s.player.angle) - Math.PI) < 1e-9)

  Object.assign(g.s.player, { ...OPEN, angle: 0 })
  g.step()
  g.keys.add('KeyD')
  g.step(10)
  g.keys.clear()
  assert(Math.abs(g.s.player.x - (OPEN.x - 2.8)) < 1e-6)
  assert(Math.abs(g.s.player.z - OPEN.z) < 1e-9)
  assert(Math.abs(g.s.player.angle + Math.PI / 2) < 1e-9)
  assert.equal(g.ui.camYaw, 0, 'strafing does not turn the camera')

  Object.assign(g.s.player, { ...OPEN, angle: 0 })
  g.step()
  g.keys.add('KeyA')
  g.step(10)
  g.keys.clear()
  assert(Math.abs(g.s.player.x - (OPEN.x + 2.8)) < 1e-6)
  assert(Math.abs(g.s.player.z - OPEN.z) < 1e-9)
  assert(Math.abs(g.s.player.angle - Math.PI / 2) < 1e-9)

  Object.assign(g.s.player, { ...OPEN, angle: 0 })
  g.step()
  g.keys.add('KeyW')
  g.keys.add('KeyD')
  g.step(10)
  g.keys.clear()
  assert(Math.abs(g.s.player.x - (OPEN.x - 2.8 * Math.SQRT1_2)) < 1e-6)
  assert(Math.abs(g.s.player.z - (OPEN.z + 2.8 * Math.SQRT1_2)) < 1e-6)
  assert(Math.abs(g.s.player.angle + Math.PI / 4) < 1e-9)
})

test('dragging rotates the chase camera and movement follows the new heading', () => {
  const g = play()
  Object.assign(g.s.player, { ...OPEN, angle: 0 })
  g.toggleView()

  assert.equal(g.look(100, 25), true)
  const yaw = g.ui.camYaw
  assert(Math.abs(yaw + 0.55) < 1e-9, 'dragging right turns the view right (toward -x at yaw 0)')
  assert(Math.abs(g.ui.camPitch - 0.08) < 1e-9, 'dragging down tilts the view down')
  g.look(0, 100000)
  assert.equal(g.ui.camPitch, 0.34)
  g.look(0, -100000)
  assert.equal(g.ui.camPitch, -0.16)

  g.keys.add('KeyW')
  g.step(10)
  g.keys.clear()
  assert(Math.abs(g.s.player.x - (OPEN.x + Math.sin(yaw) * 2.8)) < 1e-6)
  assert(Math.abs(g.s.player.z - (OPEN.z + Math.cos(yaw) * 2.8)) < 1e-6)
  assert(Math.abs(g.s.player.angle - yaw) < 1e-9)
  assert(Math.abs(g.ui.camYaw - yaw) < 1e-9, 'the camera keeps its heading instead of recentering')
})

test('jumping follows the movement direction and tapping still walks the path', () => {
  const g = play()
  Object.assign(g.s.player, { ...OPEN, angle: 0 })
  g.toggleView()
  g.ui.camYaw = Math.PI / 2
  g.keys.add('KeyW')
  g.jump()
  assert(g.ui.air)
  assert(Math.abs(g.ui.air.vx - 5.35) < 1e-6)
  assert(Math.abs(g.ui.air.vz) < 1e-6)
  g.resetMove()

  Object.assign(g.s.player, { ...OPEN, angle: 0 })
  g.ui.camYaw = Math.PI / 2
  g.ui.tick++
  g.click({ x: 20, z: 27 })
  g.step(30)
  assert.equal(g.s.player.x, 20)
  assert.equal(g.s.player.z, 27)
  assert(Math.abs(g.s.player.angle - Math.PI / 2) < 1e-9)
  assert.equal(g.ui.chase, true)
  assert.equal(g.ui.camYaw, Math.PI / 2)
})

test('tools aim along the chase camera and turn the character to the target', () => {
  const g = play()
  Object.assign(g.s.player, { ...OPEN, angle: Math.PI / 2 })
  g.toggleView()
  put(g.s.island, 'apple', OPEN.x, OPEN.z + 1)
  g.tool('axe')
  g.ui.camYaw = 0
  g.s.player.angle = Math.PI / 2

  const area = g.toolArea()
  assert.deepEqual([area.x, area.z, area.valid], [OPEN.x, OPEN.z + 1, true])
  g.action()
  assert.equal(g.s.island.items[OPEN.x + ',' + (OPEN.z + 1)].cuts, 1)
  assert(Math.abs(g.s.player.angle) < 1e-9, 'acting turns the character toward the aimed tree')
  g.step(10)

  g.ui.camYaw = Math.PI
  g.s.player.angle = 0
  const away = g.toolArea()
  assert.deepEqual([away.x, away.z, away.valid], [OPEN.x, OPEN.z - 1, false])
  g.action()
  g.step(10)
  assert.equal(g.s.island.items[OPEN.x + ',' + (OPEN.z + 1)].cuts, 1, 'the tree behind the camera is ignored')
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
