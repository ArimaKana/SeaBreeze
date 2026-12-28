import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { createGame } from '../src/game/play.js'
import { freshWorld, put, itemAt, loadWorld, walkable, goNearItem } from '../src/game/world.js'
import { facilities, isFacility, largeItems, size, tiles, names, key, furnitureNames, garden, oriental } from '../src/game/catalog.js'
import {
  INTERACTIVE_CATALOG_IDS,
  RIDE_SPEC,
  RIDE_META,
  SEAT_SPECS,
  FLOOR_MATS,
  LIGHT_ITEMS,
  FIRE_ITEMS,
  TV_CHANNELS,
  hasGenericInteraction,
  isClickInteractive,
  isLightOn,
  isToggleOn,
  interactionLabel,
  isCookStation,
  activityPose,
  transitionPose,
  pickSeatIndex,
} from '../src/game/interactions.js'
import { isDishSurface } from '../src/game/cooking.js'

function setup(state = freshWorld()) {
  let saved
  const storage = {
    setItem(_, text) {
      saved = text
    },
    getItem() {
      return saved
    },
  }
  state.sound = false
  const g = createGame(state, storage)
  const tick = (frames = 1, dt = 0.05) => {
    for (let i = 0; i < frames; i++) g.tick(dt, performance.now())
  }
  return { ...g, tick, restore: () => loadWorld(storage) }
}

function clearMeadow(s, x0 = 14, z0 = 26, w = 14, h = 14) {
  for (let x = x0; x < x0 + w; x++) {
    for (let z = z0; z < z0 + h; z++) {
      delete s.island.items[key(x, z)]
      s.island.ground[z * 50 + x] = 'grass'
      s.island.heights[z * 50 + x] = 0
    }
  }
}

test('游乐园 category starts locked outdoors, exposes all 10 playground facilities once unlocked, and stays omitted indoors', () => {
  const g = setup()
  g.build()
  assert(g.categories().includes('游乐园'), 'outdoor build categories include 设施')
  g.tab('游乐园')
  assert.deepEqual(g.choices(), {}, 'facilities start locked before crafting in 手作')
  assert.equal(g.ui.pick, '', 'empty 游乐园 tab clears pick')

  // Unlock all 10 playground facilities via journal.known -> all appear with thumbnails.
  g.s.journal.known.push(...Object.keys(facilities))
  g.tab('游乐园')
  const list = g.choices()
  assert.deepEqual(Object.keys(list), Object.keys(facilities))
  assert.equal(Object.keys(list).length, 10)
  for (const [id, label] of Object.entries(facilities)) {
    assert.equal(names[id], label)
    assert(isFacility({ id }))
    const thumb = join(process.cwd(), 'src', 'assets', 'look', `object-${id}.webp`)
    assert(existsSync(thumb), `thumbnail exists for ${id}: ${thumb}`)
  }
  g.finish()

  // Indoor build mode should not show outdoor playground facilities tab.
  g.s.inside = true
  g.ui.inside = true
  g.build()
  assert(!g.categories().includes('游乐园'), 'indoor build categories omit 设施')
  g.finish()
})

test('3x3 carousel and 5x2 ferrisWheel support rotation, itemAt, goNearItem, undo, and persistence', () => {
  const g = setup()
  clearMeadow(g.s)
  assert.deepEqual(largeItems.carousel, [3, 3])
  assert.deepEqual(largeItems.ferrisWheel, [5, 2])
  assert.deepEqual(size('ferrisWheel', 0), [5, 2])
  assert.deepEqual(size('ferrisWheel', 1), [2, 5])
  // Enlarged Ferris wheel diameter is more than 2x the original 2.64m wheel with 8 gondolas.
  assert(RIDE_SPEC.ferrisWheel.radius * 2 > 5.28, `expected diameter > 5.28, got ${RIDE_SPEC.ferrisWheel.radius * 2}`)
  assert.equal(RIDE_SPEC.ferrisWheel.cars, 8)

  g.s.journal.known.push('carousel', 'ferrisWheel')
  g.build()
  g.tab('游乐园')
  g.ui.pick = 'carousel'
  g.ui.rot = 0
  assert(g.buildAt({ x: 16, z: 28 }))
  const c = g.s.island.items[key(16, 28)]
  assert.equal(c.id, 'carousel')

  // Every tile in the 3x3 footprint resolves back to the carousel origin.
  assert.equal(tiles(c).length, 9)
  for (const [tx, tz] of tiles(c)) {
    assert.equal(itemAt(g.s.island, tx, tz), c)
    assert.equal(walkable(g.s, tx, tz), false)
  }

  // Cannot place overlapping facility.
  g.ui.pick = 'ferrisWheel'
  assert.equal(g.buildAt({ x: 18, z: 29 }), false)

  // Place rotated 2x5 Ferris wheel adjacent with clearance.
  g.ui.rot = 1
  assert(g.buildAt({ x: 21, z: 28 }))
  const fw = g.s.island.items[key(21, 28)]
  assert.equal(tiles(fw).length, 10)
  for (const [tx, tz] of tiles(fw)) {
    assert.equal(itemAt(g.s.island, tx, tz), fw)
  }

  // Undo removes Ferris wheel cleanly.
  g.undo()
  assert.equal(g.s.island.items[key(21, 28)], undefined)
  assert(g.buildAt({ x: 21, z: 28 }))
  g.finish()

  // Pathfinding routes smoothly to nearest edge of 3x3 carousel.
  g.s.player = { x: 14, z: 29, angle: 0 }
  const route = goNearItem(g.s, c, 1.42)
  assert(Array.isArray(route))
  const last = route.at(-1) || g.s.player
  assert(walkable(g.s, Math.round(last.x), Math.round(last.z)))

  // Save and reload preserves facilities.
  g.save(true)
  const restored = g.restore()
  assert.equal(restored.island.items[key(16, 28)]?.id, 'carousel')
  assert.equal(restored.island.items[key(21, 28)]?.id, 'ferrisWheel')
})

test('all 8 rideable playground facilities board, animate, boost, dismount, and save safely', () => {
  const g = setup()
  clearMeadow(g.s)
  const rideIds = Object.keys(RIDE_META)
  assert.equal(rideIds.length, 8)

  for (const id of rideIds) {
    clearMeadow(g.s)
    const o = put(g.s.island, id, 18, 30)
    g.s.player = { x: 17, z: 30, angle: Math.PI / 2 }
    g.tick(1)

    // Press E to board
    g.action({ x: 18, z: 30 })
    assert(g.ui.activity, `${id} starts activity`)
    assert.equal(g.ui.activity.id, id)

    // Advance animation frames and verify valid pose
    g.tick(10, 0.05)
    const pose = activityPose(g.ui.activity, o)
    assert(pose && Number.isFinite(pose.x) && Number.isFinite(pose.y) && Number.isFinite(pose.z), `${id} pose is finite`)

    if (id === 'slide') {
      // Slide auto-finishes after ~2.15s and lands player safely at chute bottom.
      g.tick(50, 0.05)
      assert.equal(g.ui.activity, null, 'slide auto-exits on completion')
      assert(walkable(g.s, Math.round(g.s.player.x), Math.round(g.s.player.z)), 'slide lands on walkable tile')
      continue
    }

    // Pressing E while riding boosts speed/amplitude.
    g.action()
    assert(g.ui.activity.boost > 0.5, `${id} boosts when pressing E`)

    // Saving while riding records safe exit position, never trapped inside ride footprint.
    g.save(true)
    const reloaded = g.restore()
    assert.equal(itemAt(reloaded.island, Math.round(reloaded.player.x), Math.round(reloaded.player.z)), undefined)

    // Photo mode preserves active ride and keeps stepping ride phase.
    const phaseBefore = g.ui.activity.phase
    assert(g.openCamera())
    assert(g.ui.activity, `${id} stays mounted in photo mode`)
    g.tick(6, 0.05)
    assert(g.ui.activity.phase > phaseBefore, `${id} keeps animating during photo mode`)
    g.closeCamera()

    // Jump / Space dismounts safely.
    g.jump()
    assert.equal(g.ui.activity, null, `${id} dismounts on jump`)
    assert(walkable(g.s, Math.round(g.s.player.x), Math.round(g.s.player.z)), `${id} exits onto walkable tile`)
  }
})

test('sandbox builds 3 sandcastle stages and balloonCart launches balloons', () => {
  const g = setup()
  clearMeadow(g.s)
  const sb = put(g.s.island, 'sandbox', 18, 30)
  g.s.player = { x: 17, z: 30, angle: Math.PI / 2 }
  const rev0 = g.ui.revision
  g.action({ x: 18, z: 30 })
  assert.equal(sb.stage, 1)
  assert(g.ui.revision > rev0)
  g.tick(10, 0.05)
  g.action({ x: 18, z: 30 })
  assert.equal(sb.stage, 2)
  g.tick(10, 0.05)
  g.action({ x: 18, z: 30 })
  assert.equal(sb.stage, 0)

  const cart = put(g.s.island, 'balloonCart', 22, 30)
  g.s.player = { x: 21, z: 30, angle: Math.PI / 2 }
  g.tick(10, 0.05)
  g.action({ x: 22, z: 30 })
  assert(cart.launchAt > 0, 'balloonCart sets launchAt timestamp')
})

test('100% of existing garden, oriental, furniture and themed set items are interactive', () => {
  const legacyHandled = new Set(['closet', 'recycler', 'teaTable', 'tea', 'teaStove', 'mailbox', 'sign', 'mushroom'])
  const missing = []
  for (const id of INTERACTIVE_CATALOG_IDS) {
    if (legacyHandled.has(id)) continue
    if (!hasGenericInteraction({ id }) || !interactionLabel({ id }, 12, false)) missing.push(id)
  }
  assert.deepEqual(missing, [], 'every buildable catalog item has an interaction & label')

  // Verify furnitureNames count invariant remains intact (119 items).
  assert.equal(Object.keys(furnitureNames).length, 119)
  assert(Object.keys(garden).length > 0 && Object.keys(oriental).length > 0)

  // Smoke-execute every generic interactive item in live game state.
  const g = setup()
  for (const id of INTERACTIVE_CATALOG_IDS) {
    if (legacyHandled.has(id)) continue
    clearMeadow(g.s)
    const o = put(g.s.island, id, 18, 30)
    g.ui.panel = ''
    g.ui.activity = null
    g.ui.camera = null
    g.ui.toast = ''
    // Stand next to item (or on top if it's a walkable floor mat).
    if (FLOOR_MATS.has(id)) {
      assert.equal(isClickInteractive(o), false, `${id} floor mat remains walkable on click`)
      g.s.player = { x: 18, z: 30, angle: 0 }
      g.tick(10, 0.05)
      g.action()
      assert.equal(g.ui.activity?.id, id, `${id} floor mat sits when pressing E`)
      g.jump()
      assert.equal(g.ui.activity, null)
      continue
    }
    assert.equal(isClickInteractive(o), true, `${id} is click-interactive`)
    g.s.player = { x: 17, z: 30, angle: Math.PI / 2 }
    g.tick(10, 0.05)
    g.action({ x: 18, z: 30 })
    if (RIDE_META[id] || SEAT_SPECS[id]) {
      assert.equal(g.ui.activity?.id, id, `${id} enters sit/lie/soak/ride activity`)
      g.jump()
    } else if (LIGHT_ITEMS.has(id)) {
      assert.equal(typeof o.lamp, 'boolean', `${id} toggles lamp boolean`)
    } else if (FIRE_ITEMS[id]) {
      assert.equal(typeof o.on, 'boolean', `${id} toggles fire boolean`)
    } else if (isCookStation(id)) {
      assert.equal(g.ui.panel, 'cook', `${id} opens cooking panel`)
      g.panel('')
    } else if (isDishSurface(o)) {
      assert.equal(g.ui.panel, 'surface', `${id} opens dish surface panel`)
      g.panel('')
    } else if (['dresser', 'mirror', 'porthole'].includes(id)) {
      assert.equal(g.ui.panel, 'wardrobe', `${id} opens wardrobe`)
      g.panel('')
    } else if (id === 'chartTable') {
      assert.equal(g.ui.panel, 'map', 'chartTable opens map')
      g.panel('')
    } else if (id === 'backpack') {
      assert.equal(g.ui.panel, 'bag', 'backpack opens bag')
      g.panel('')
    } else {
      assert(g.ui.toast.length > 0, `${id} displays interaction feedback`)
    }
  }
})

test('TV cycles channels, lights/fires toggle labels, moonGate passes through across all 4 rotations, well waters crops', () => {
  const g = setup()
  clearMeadow(g.s)

  // TV channel cycling
  const tv = put(g.s.island, 'tv', 18, 30)
  g.s.player = { x: 17, z: 30, angle: Math.PI / 2 }
  for (let ch = 1; ch < TV_CHANNELS.length; ch++) {
    g.tick(10, 0.05)
    g.action({ x: 18, z: 30 })
    assert.equal(tv.channel, ch)
  }
  g.tick(10, 0.05)
  g.action({ x: 18, z: 30 })
  assert.equal(tv.channel, 0)

  // Light toggling & label flipping
  const lamp = put(g.s.island, 'lamp', 21, 30)
  g.s.player = { x: 20, z: 30, angle: Math.PI / 2 }
  const beforeLit = isLightOn(lamp, 12, false)
  g.tick(10, 0.05)
  g.action({ x: 21, z: 30 })
  assert.equal(isLightOn(lamp, 12, false), !beforeLit)
  assert.equal(interactionLabel(lamp, 12, false), beforeLit ? '开灯' : '关灯')

  // Fire toggling
  const fp = put(g.s.island, 'fireplace', 24, 30)
  g.s.player = { x: 23, z: 30, angle: Math.PI / 2 }
  assert.equal(isToggleOn(fp), true)
  g.tick(10, 0.05)
  g.action({ x: 24, z: 30 })
  assert.equal(isToggleOn(fp), false)
  assert.equal(interactionLabel(fp), '生火')

  // MoonGate pass-through in all 4 rotations
  for (let rot = 0; rot < 4; rot++) {
    clearMeadow(g.s)
    const gate = put(g.s.island, 'moonGate', 20, 30)
    gate.rot = rot
    const yaw = (rot * Math.PI) / 2
    const nz = Math.cos(yaw),
      nx = Math.sin(yaw)
    // Stand on +Z local side of gate
    g.s.player = { x: 20.5 + nx * 1.15, z: 30 + nz * 1.15, angle: 0 }
    g.tick(10, 0.05)
    g.action({ x: 20, z: 30 })
    // Player should now be on the opposite (-Z local) side!
    const sideAfter = (g.s.player.x - 20.5) * nx + (g.s.player.z - 30) * nz
    assert(sideAfter < -0.5, `moonGate rot=${rot} moves player to opposite side (side=${sideAfter})`)
  }

  // Well waters nearby growing saplings
  clearMeadow(g.s)
  put(g.s.island, 'well', 20, 30)
  const sap = put(g.s.island, 'tulip', 22, 30)
  sap.ready = Date.now() + 30000
  g.s.player = { x: 19, z: 30, angle: Math.PI / 2 }
  g.tick(10, 0.05)
  g.action({ x: 20, z: 30 })
  assert(sap.wet, 'well waters nearby sapling')
})

test('sitting, rides, and moonGate smoothly transition in and out without instant teleporting', () => {
  const g = setup()
  const targets = ['chair', 'bench', 'bed', 'tub', 'rug', 'swing', 'carousel', 'ferrisWheel', 'teacupRide', 'seesaw', 'trampoline', 'springHorse']
  for (const id of targets) {
    clearMeadow(g.s)
    const o = put(g.s.island, id, 18, 30)
    const start = id === 'rug' ? { x: 18, z: 30, angle: 0 } : { x: 17, z: 30, angle: Math.PI / 2 }
    g.s.player = { ...start }
    g.ui.transition = null
    g.ui.activity = null
    g.tick(2, 0.05)

    // Enter activity: starts at standing position (poseBlend = 0), never snaps on frame 0
    g.action({ x: 18, z: 30 })
    assert(g.ui.activity, `${id} enters activity`)
    assert(g.ui.activity.mount, `${id} starts with a mount transition`)
    const p0 = activityPose(g.ui.activity, o)
    assert.equal(p0.poseBlend, 0, `${id} mount starts at poseBlend 0`)
    assert(Math.hypot(p0.x - start.x, p0.z - start.z) < 1e-4, `${id} mount begins at player standing spot`)

    // Mid-mount: poseBlend strictly between 0 and 1
    g.tick(3, 0.05)
    const pMid = activityPose(g.ui.activity, o)
    assert(pMid.poseBlend > 0.05 && pMid.poseBlend < 0.99, `${id} mount blends smoothly (${pMid.poseBlend})`)

    // Finish mount: poseBlend reaches 1 and mount clears
    g.tick(15, 0.05)
    assert.equal(g.ui.activity.mount, null, `${id} mount finishes cleanly`)
    const pFull = activityPose(g.ui.activity, o)
    assert.equal(pFull.poseBlend, 1)

    // Dismount: creates smooth dismount transition with poseBlend easing from 1 -> 0
    g.jump()
    assert.equal(g.ui.activity, null)
    assert.equal(g.ui.transition?.kind, 'dismount', `${id} creates dismount transition`)
    const d0 = transitionPose(g.ui.transition, { x: g.s.player.x, y: 0, z: g.s.player.z, angle: g.s.player.angle })
    assert(Math.abs(d0.poseBlend - 1) < 1e-4, `${id} dismount starts from full seated pose`)
    assert(Math.hypot(d0.x - pFull.x, d0.z - pFull.z) < 0.08, `${id} dismount begins at exact seat position`)
    g.tick(3, 0.05)
    if (g.ui.transition) {
      const dMid = transitionPose(g.ui.transition, { x: g.s.player.x, y: 0, z: g.s.player.z, angle: g.s.player.angle })
      assert(dMid.poseBlend > 0 && dMid.poseBlend < 1, `${id} dismount blends smoothly`)
    }
    g.tick(20, 0.05)
    assert.equal(g.ui.transition, null, `${id} dismount finishes cleanly`)
  }

  // MoonGate plays a smooth walk-through transition across the arch
  clearMeadow(g.s)
  put(g.s.island, 'moonGate', 20, 30)
  g.s.player = { x: 20.5, z: 31.15, angle: Math.PI }
  g.tick(5, 0.05)
  g.action({ x: 20, z: 30 })
  assert.equal(g.ui.transition?.kind, 'walk', 'moonGate plays smooth walk-through transition')
  const w0 = transitionPose(g.ui.transition)
  assert(Math.hypot(w0.x - 20.5, w0.z - 31.15) < 0.02, 'moonGate walk starts on entry side')
  g.tick(15, 0.05)
  assert.equal(g.ui.transition, null, 'moonGate walk finishes cleanly')

  // Carousel & teacup pick the nearest seat rather than always seat 0
  clearMeadow(g.s)
  const car = put(g.s.island, 'carousel', 18, 30)
  const seatSouth = pickSeatIndex(car, { x: 19, z: 33 }, 0)
  const seatNorth = pickSeatIndex(car, { x: 19, z: 29 }, 0)
  assert.notEqual(seatSouth, seatNorth, 'carousel picks pony closest to the player')
})
