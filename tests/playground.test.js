import assert from 'node:assert/strict'
import test from 'node:test'
import { Quaternion, Vector3 } from '@galacean/engine-math'
import { center, facilities } from '../src/game/catalog.js'
import { activityPose, localToWorld, RIDE_SPEC, slidePoint, transitionPose } from '../src/game/interactions.js'
import { Horizon } from '../src/scene/curve.js'

// Galacean reads window on import. The mesh builders themselves need no WebGL.
const prevWindow = globalThis.window
globalThis.window ??= {}
const { group } = await import('../src/scene/shapes.js')
const { playgroundModel, playgroundAnim } = await import('../src/scene/playground.js')
const { place, placeRider } = await import('../src/scene/terrain.js')
if (prevWindow === undefined) delete globalThis.window

const rad = Math.PI / 180
const near = (a, b) => assert(Math.abs(a - b) < 1e-5, `${a} should be close to ${b}`)

function riderPosition(curve, base, pose) {
  const position = new Vector3(pose.x, curve.height(pose.x, pose.z) + pose.y, pose.z)
  const transform = { position, setPosition: (...v) => position.set(...v), rotationQuaternion: new Quaternion() }
  placeRider(curve, { transform }, base, pose)
  return position
}

// Keep real model geometry and apply the runtime driver's degree rotations to it.
function ride(id, visitor = false) {
  const o = { id, x: 12, z: 24, rot: 0 }
  const act = { ...o, area: 'island', phase: 0, seatIndex: 0, age: 2, boost: 1 }
  const game = visitor ? { visitors: [{ activity: act }] } : { ui: { activity: act } }
  const parts = {}
  const lib = {
    spawn(parent, name, build) {
      const part = parts[name] = group()
      build(part)
      return {
        transform: {
          setPosition: (...args) => part.setPosition(...args),
          setRotation: (x, y, z) => part.setRotation(x * rad, y * rad, z * rad),
        },
      }
    },
  }
  const tick = playgroundAnim(lib, null, id, o, {}, game)
  return { o, act, parts, tick }
}

test('all playground previews have finite meshes, including every sandbox stage', () => {
  for (const id of Object.keys(facilities)) {
    for (const stage of id === 'sandbox' ? [0, 1, 2] : [0]) {
      const root = group(), parts = []
      playgroundModel(root, id, { stage }, true)
      root.collect(null, parts)
      assert(parts.length, id)
      for (const { geom } of parts) {
        assert(geom.positions.every(Number.isFinite), id)
        assert(geom.normals.every(Number.isFinite), id)
        assert(geom.indices.every((i) => i < geom.positions.length / 3), id)
      }
    }
  }
})

test('active riders follow the moving seat at every orientation and at full boost', () => {
  const { ferrisWheel, swing, seesaw, springHorse, teacupRide } = RIDE_SPEC
  for (const [id, part, offset, index = 0] of [
    ['ferrisWheel', 'ferris-car-5', [0, -ferrisWheel.carDrop, 0], 5],
    ['carousel', 'carousel-pony-2', [0, 0, 0], 2],
    ['teacupRide', 'teacup-car-1', [0, teacupRide.seatY - teacupRide.deckY, -teacupRide.seatBack], 1],
    ['seesaw', 'seesaw-plank', [-seesaw.seatX, seesaw.seatPad, 0]],
    ['springHorse', 'spring-horse-body', [0, springHorse.saddleY - springHorse.pivotY, 0]],
    ['swing', 'swing-pendulum', [0, swing.seatPad - swing.ropeLen, 0]],
  ]) {
    const { o, act, parts, tick } = ride(id, id === 'seesaw' || id === 'ferrisWheel')
    act.seatIndex = index
    for (o.rot = 0; o.rot < 4; o.rot++) {
      for (let i = 0; i < 32; i++) {
        act.phase = i * Math.PI / 16
        tick(i / 60, 1 / 60)
        const seat = new Vector3(...offset).transformCoordinate(parts[part].localMatrix())
        const expected = localToWorld(o, seat.x, seat.z)
        const pose = activityPose(act, o)
        near(pose.x, expected.x)
        near(pose.y, seat.y)
        near(pose.z, expected.z)
      }
    }
  }
})

test('Ferris wheel and rider share a rigid transform on the rolling island', () => {
  const curve = new Horizon()
  curve.follow(14, 30, 8, false)
  const { o, act, parts, tick } = ride('ferrisWheel')
  const base = { transform: { setPosition() {} } }
  for (o.rot = 0; o.rot < 4; o.rot++) {
    const c = center(o)
    place(curve, base, c.x, c.z, o.rot * 90)
    const orientation = base.transform.rotationQuaternion.clone()
    for (const phase of [0, 0.7, 1.5, 3.5]) {
      act.phase = phase
      tick(1, 0)
      const pose = activityPose(act, o)
      const position = riderPosition(curve, c, pose)
      const seat = new Vector3(0, -RIDE_SPEC.ferrisWheel.carDrop, 0)
        .transformCoordinate(parts['ferris-car-0'].localMatrix())
        .transformByQuat(orientation)
        .add(new Vector3(c.x, curve.surface(c.x, c.z), c.z))
      near(Vector3.distance(position, seat), 0)
    }
  }
})

test('no pole through the saddle, no axle through the cabin, and no board below its bump stops', () => {
  const pony = ride('carousel').parts['carousel-pony-0']
  assert(pony.computeBounds().max.y < 0.5, 'keep the mast out of the torso and head')
  const wheel = ride('ferrisWheel')
  wheel.act.phase = -Math.PI / 2
  wheel.tick(0, 0)
  const car = wheel.parts['ferris-car-0']
  const seat = activityPose(wheel.act, wheel.o)
  assert(car.computeBounds().min.y > 0.19, 'bottom cabin above boarding platform')
  assert(wheel.parts['ferris-ring'].computeBounds().max.z < RIDE_SPEC.ferrisWheel.carZ - 0.6)
  const parts = []
  car.collect(null, parts)
  for (const { geom } of parts) {
    for (let i = 0; i < geom.positions.length; i += 3) {
      const [x, y, z] = geom.positions.subarray(i, i + 3)
      assert(y < seat.y + 0.32 || z < -0.14 || Math.abs(x) > 0.3, 'open passenger space')
    }
  }
  const board = ride('seesaw')
  for (const sign of [-1, 1]) {
    board.act.phase = sign * Math.PI / 2
    board.tick(0, 0)
    assert(board.parts['seesaw-plank'].computeBounds().min.y >= 0.1)
  }
})

test('slide surface, entry and exit meet continuously and stay clear of overhead geometry', () => {
  const o = { id: 'slide', x: 0, z: 0 }
  const root = group()
  playgroundModel(root, o.id, o, true)
  assert(root.computeBounds().max.y < RIDE_SPEC.slide.topY + 0.5)
  const pose = (age) => activityPose({ id: o.id, age }, o)
  for (const age of [0.85, 1.7]) {
    const a = pose(age - 1e-6), b = pose(age + 1e-6)
    near(a.y, b.y)
    near(a.z, b.z)
    near(a.pitch, b.pitch)
  }
  for (let i = 0; i <= 40; i++) {
    const p = pose(0.85 + 0.85 * i / 40)
    const s = RIDE_SPEC.slide
    const t = (p.z - center(o).z - s.startZ) / (s.endZ - s.startZ)
    near(p.y, slidePoint(t).y)
  }
  assert.equal(pose(RIDE_SPEC.slide.duration).poseBlend, 0)
})

test('standing up on the slide does not snap the rider between the ladder and curved ground', () => {
  const curve = new Horizon()
  curve.follow(14, 30, 8, false)
  const o = { id: 'slide', x: 12, z: 26 }
  const positionOf = (pose) => riderPosition(curve, center(o), pose)
  const mount = { fromX: 12, fromZ: 25, elapsed: 1 - 1e-7, duration: 1 }
  const entry = activityPose({ age: 0 }, o)
  near(Vector3.distance(positionOf(activityPose({ age: 0, mount }, o)), positionOf(entry)), 0)
  const landing = activityPose({ age: RIDE_SPEC.slide.duration }, o)
  near(positionOf(landing).y, curve.surface(landing.x, landing.z))
  const exit = transitionPose({
    kind: 'dismount', elapsed: 0, duration: 0.18,
    fromX: landing.x, fromZ: landing.z, fromY: landing.y, fromRideBlend: landing.rideBlend,
    toX: 12, toZ: 28,
  })
  near(Vector3.distance(positionOf(exit), positionOf(landing)), 0)
})

test('the trampoline and feet use the same compression on takeoff and landing', () => {
  const { o, act, parts, tick } = ride('trampoline')
  for (const phase of [0, 0.05, 0.14, 0.21, Math.PI]) {
    act.phase = phase
    tick(1, 0)
    const { y, airFrac } = activityPose(act, o)
    const { bounceH, boostH } = RIDE_SPEC.trampoline
    near(y - airFrac * (bounceH + boostH), parts['trampoline-mat'].position.y)
  }
})
