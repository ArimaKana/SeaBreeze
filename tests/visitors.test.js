import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, put, loadWorld } from '../src/game/world.js'
import { key } from '../src/game/catalog.js'
import { activityPose } from '../src/game/interactions.js'
import {
  MAX_VISITORS,
  VISITOR_TIP,
  VISITOR_ROSTER,
  GATE_SPAWNS,
  islandAttraction,
  syncVisitors,
  stepVisitors,
  visitorStatusText,
} from '../src/game/visitors.js'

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

function clearMeadow(s, x0 = 10, z0 = 24, w = 22, h = 16) {
  for (let x = x0; x < x0 + w; x++) {
    for (let z = z0; z < z0 + h; z++) {
      delete s.island.items[key(x, z)]
      s.island.ground[z * 50 + x] = 'grass'
      s.island.heights[z * 50 + x] = 0
    }
  }
}

test('visitor roster has 12 unique visitors with valid looks and lines', () => {
  assert.equal(VISITOR_ROSTER.length, MAX_VISITORS)
  const ids = new Set(VISITOR_ROSTER.map((v) => v.id))
  const names = new Set(VISITOR_ROSTER.map((v) => v.name))
  assert.equal(ids.size, MAX_VISITORS)
  assert.equal(names.size, MAX_VISITORS)
  for (const v of VISITOR_ROSTER) {
    assert(v.title && v.look?.hair && v.look?.top && v.look?.bottom)
    assert(Array.isArray(v.favorites) && v.favorites.length > 0)
    assert(Array.isArray(v.lines) && v.lines.length >= 2)
  }
})

test('islandAttraction scales monotonically from 0 on bare island up to MAX_VISITORS as facilities grow', () => {
  const s = freshWorld()
  // Bare island with no items at all -> 0 visitors
  s.island.items = {}
  const bare = islandAttraction(s)
  assert.equal(bare.targetCount, 0)
  assert.equal(bare.facilityCount, 0)

  // Starter island (bench + lamp + stump) -> at least 1 visitor
  const starter = islandAttraction(freshWorld())
  assert(starter.targetCount >= 1 && starter.targetCount <= 2, `starter target=${starter.targetCount}`)

  // Adding facilities monotonically grows targetCount up to MAX_VISITORS
  clearMeadow(s)
  const additions = [
    ['swing', 12, 26],
    ['carousel', 16, 26],
    ['ferrisWheel', 20, 26],
    ['teacupRide', 24, 26],
    ['slide', 27, 26],
    ['seesaw', 12, 30],
    ['trampoline', 16, 30],
    ['springHorse', 20, 30],
    ['sandbox', 22, 30],
    ['balloonCart', 26, 30],
  ]
  let prev = 0
  for (const [id, x, z] of additions) {
    put(s.island, id, x, z)
    const attr = islandAttraction(s)
    assert(attr.targetCount >= prev, `targetCount should not decrease after placing ${id}`)
    prev = attr.targetCount
  }
  const full = islandAttraction(s)
  assert.equal(full.facilityCount, additions.length)
  assert.equal(full.uniqueFacilities, additions.length)
  assert.equal(full.targetCount, MAX_VISITORS)
  assert.equal(full.tier, '梦幻海风游乐场')
})

test('variety of facilities scores higher than duplicates and favorite visitors are prioritized', () => {
  const sDup = freshWorld()
  sDup.island.items = {}
  clearMeadow(sDup)
  put(sDup.island, 'swing', 12, 26)
  put(sDup.island, 'swing', 16, 26)

  const sVar = freshWorld()
  sVar.island.items = {}
  clearMeadow(sVar)
  put(sVar.island, 'swing', 12, 26)
  put(sVar.island, 'seesaw', 16, 26)
  assert(islandAttraction(sVar).score > islandAttraction(sDup).score)

  // Carousel prioritizes momo (小桃)
  const sCar = freshWorld()
  sCar.island.items = {}
  clearMeadow(sCar)
  put(sCar.island, 'carousel', 16, 26)
  const list = []
  syncVisitors(list, sCar, { initial: true })
  assert(list.some((v) => v.id === 'momo'), 'carousel should attract favorite visitor momo')
})

test('building facilities spawns visitors at town gates, celebrates on finish, and demolition sends excess leaving', () => {
  const g = setup()
  clearMeadow(g.s)
  const before = g.ui.visitorCount

  g.build()
  g.tab('设施')
  g.ui.pick = 'carousel'
  assert(g.buildAt({ x: 14, z: 26 }))
  g.ui.pick = 'ferrisWheel'
  assert(g.buildAt({ x: 19, z: 26 }))
  g.ui.pick = 'teacupRide'
  assert(g.buildAt({ x: 24, z: 26 }))

  assert(g.ui.visitorCount > before, 'visitorCount grows immediately as facilities are built')
  // Newly spawned visitors start near town gates
  const spawned = g.visitors.filter((v) =>
    GATE_SPAWNS.some((gate) => Math.hypot(v.x - gate.x, v.z - gate.z) <= 3.5),
  )
  assert(spawned.length > 0, 'newly attracted visitors arrive from town gates')

  g.finish()
  assert(g.ui.toast.includes('访客') || g.ui.toast.includes('游玩'), `finish toast: ${g.ui.toast}`)
  const peakCount = g.ui.visitorCount

  // Demolish all three facilities
  g.build()
  g.tab('拆除')
  assert(g.buildAt({ x: 14, z: 26 }))
  assert(g.buildAt({ x: 19, z: 26 }))
  assert(g.buildAt({ x: 24, z: 26 }))
  g.finish()

  assert(g.ui.visitorCount < peakCount, 'live visitor count decreases when facilities are removed')
  const leaving = g.visitors.filter((v) => v.state === 'leaving')
  assert(leaving.length > 0, 'excess visitors enter leaving state gracefully instead of vanishing')

  // Stepping long enough lets leaving visitors walk out the gate and despawn cleanly
  g.tick(1800, 0.1)
  assert.equal(
    g.visitors.filter((v) => v.state === 'leaving').length,
    0,
    'leaving visitors reach a town gate and exit cleanly',
  )
})

test('visitors autonomously ride placed facilities in sync and yield slots when player boards', () => {
  const g = setup()
  clearMeadow(g.s)
  const placements = [
    ['carousel', 14, 26],
    ['ferrisWheel', 19, 26],
    ['teacupRide', 24, 26],
    ['swing', 14, 31],
    ['seesaw', 18, 31],
    ['trampoline', 22, 31],
    ['springHorse', 26, 31],
  ]
  for (const [id, x, z] of placements) put(g.s.island, id, x, z)
  g.change(true)
  // Place visitors right near the park so they immediately engage rides
  g.visitors.forEach((v, i) => {
    v.x = 14 + (i % 5) * 3
    v.z = 29
    v.state = 'idle'
    v.timer = 0.05
    v.route = []
  })

  // Step simulation so visitors pick facilities, walk up, and ride
  let sawRider = false
  let sawValidPose = false
  for (let step = 0; step < 320; step++) {
    stepVisitors(g.visitors, g.s, 0.1, {
      player: g.s.player,
      playerActivity: g.ui.activity,
      rides: g.rides,
    })
    for (const v of g.visitors) {
      if (v.state === 'play' && v.activity) {
        sawRider = true
        const o = g.s.island.items[key(v.activity.x, v.activity.z)]
        const pose = activityPose(v.activity, o)
        assert(pose && Number.isFinite(pose.x) && Number.isFinite(pose.y) && Number.isFinite(pose.z))
        assert(visitorStatusText(v).length > 0)
        sawValidPose = true
      }
    }
    if (sawRider && sawValidPose) break
  }
  assert(sawRider, 'visitors autonomously board and ride playground facilities')
  assert(sawValidPose, 'riding visitors produce valid 3D activity poses')

  // Eviction test: put a visitor on the single-seat swing, then let player board the swing
  const swing = g.s.island.items[key(14, 31)]
  const v0 = g.visitors[0]
  v0.state = 'play'
  v0.timer = 12
  v0.activity = {
    kind: 'swing',
    area: 'island',
    id: 'swing',
    x: swing.x,
    z: swing.z,
    rot: 0,
    seatIndex: 0,
    age: 1,
    phase: 0.5,
    boost: 0,
    exit: { x: 14, z: 32 },
  }
  g.s.player.x = 14
  g.s.player.z = 32
  g.s.player.angle = Math.PI
  g.action()
  assert.equal(g.ui.activity?.id, 'swing', 'player boards the swing')
  assert.equal(v0.activity, null, 'visitor gracefully yields single-seat swing to the player')
})

test('greeting visitors awards daily tip once per island day, persists in journal, and visitVisitor/buildFacilities work', () => {
  const g = setup()
  clearMeadow(g.s)
  put(g.s.island, 'carousel', 15, 27)
  put(g.s.island, 'swing', 20, 27)
  g.change(true)

  const summary = g.visitorSummary()
  assert(summary.count >= 2)
  const target = g.visitors.find((v) => v.state !== 'leaving')
  assert(target)

  // visitVisitor teleports player right next to the visitor
  assert(g.visitVisitor(target.id))
  assert(Math.hypot(g.s.player.x - target.x, g.s.player.z - target.z) <= 2.5)

  // Greet via E action -> +VISITOR_TIP coins on first greeting today
  const coinsBefore = g.s.journal.coins
  g.action()
  assert.equal(g.s.journal.coins, coinsBefore + VISITOR_TIP)
  assert(g.ui.toast.includes(target.name))
  assert(target.wave > 0)
  assert.equal(g.visitorSummary().list.find((x) => x.id === target.id)?.greeted, true)

  // Greeting same visitor again on same island day does not double-award coins
  g.tick(10, 0.1) // let swing cooldown clear
  g.s.player.x = target.x
  g.s.player.z = target.z + 1
  g.s.player.angle = Math.PI
  g.action()
  assert.equal(g.s.journal.coins, coinsBefore + VISITOR_TIP)

  // Save & reload preserves met visitors & peak
  g.save(true)
  const reloaded = g.restore()
  assert(reloaded.journal.visitors.met.includes(target.id))
  assert(reloaded.journal.visitors.peak >= summary.count)

  // Next island day resets daily greeting bonus (8 * 3h = 24h = +1 island day)
  const g2 = setup(reloaded)
  for (let i = 0; i < 8; i++) g2.advanceTime()
  const vAgain = g2.visitors.find((v) => v.id === target.id)
  if (vAgain) {
    g2.visitVisitor(vAgain.id)
    const c2 = g2.s.journal.coins
    g2.action()
    assert.equal(g2.s.journal.coins, c2 + VISITOR_TIP, 'new island day grants visitor greeting tip again')
  }

  // buildFacilities jumps directly to outdoor build mode on 设施 tab
  assert(g.buildFacilities())
  assert.equal(g.ui.mode, 'build')
  assert.equal(g.ui.tab, '设施')
  g.finish()
})
