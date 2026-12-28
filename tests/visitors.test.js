import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, put, loadWorld } from '../src/game/world.js'
import { key, animalRoster } from '../src/game/catalog.js'
import { activityPose } from '../src/game/interactions.js'
import { computePhotoCameraPose, createCameraState, CAMERA_PRESETS } from '../src/game/camera.js'
import {
  MAX_VISITORS,
  VISITOR_TIP,
  VISITOR_MOOD_GIFT,
  VISITOR_ROSTER,
  VISITOR_ARRIVAL_FIRST,
  VISITOR_ARRIVAL_INTERVAL,
  VISITOR_STAY_MIN,
  VISITOR_STAY_MAX,
  VISITOR_INTERACT_EXTEND,
  VISITOR_QUIET_MIN,
  VISITOR_QUIET_MAX,
  FACILITY_GRACE_SECONDS,
  RIDE_BOARD_COOLDOWN,
  VISITOR_NAMETAG_RANGE,
  GATE_SPAWNS,
  islandAttraction,
  syncVisitors,
  stepVisitors,
  pickSelfieSlots,
  nearbyVisitors,
  visitorStatusText,
  moodTier,
  isFavoriteGift,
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

test('visitor roster has 12 unique visitors while concurrent cap is 5 with zero duplicate names', () => {
  assert.equal(MAX_VISITORS, 5)
  assert.equal(VISITOR_ROSTER.length, 12)
  const ids = new Set(VISITOR_ROSTER.map((v) => v.id))
  const names = new Set(VISITOR_ROSTER.map((v) => v.name))
  assert.equal(ids.size, VISITOR_ROSTER.length)
  assert.equal(names.size, VISITOR_ROSTER.length)
  const animalNames = new Set(animalRoster.map((a) => a.name))
  for (const v of VISITOR_ROSTER) {
    assert(!animalNames.has(v.name), `visitor name ${v.name} does not collide with animal names`)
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
    ['carousel', 15, 26],
    ['ferrisWheel', 19, 26],
    ['teacupRide', 25, 26],
    ['slide', 29, 26],
    ['seesaw', 12, 31],
    ['trampoline', 16, 31],
    ['springHorse', 20, 31],
    ['sandbox', 22, 31],
    ['balloonCart', 26, 31],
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

test('building facilities attracts visitors gradually from town gates up to 5 and demolition sends excess leaving', () => {
  const g = setup()
  clearMeadow(g.s)
  g.s.player = { x: 11, z: 26, angle: 0 }
  const before = g.ui.visitorCount

  g.s.journal.known.push('carousel', 'ferrisWheel', 'teacupRide')
  g.build()
  g.tab('游乐园')
  g.ui.pick = 'carousel'
  assert(g.buildAt({ x: 13, z: 26 }))
  g.ui.pick = 'ferrisWheel'
  assert(g.buildAt({ x: 18, z: 26 }))
  g.ui.pick = 'teacupRide'
  assert(g.buildAt({ x: 25, z: 26 }))

  // Building does NOT instantly burst-spawn visitors mid-build or right on finish.
  assert.equal(g.ui.visitorCount, before, 'visitorCount does not burst-spawn during build mode')

  g.finish()
  assert.equal(g.ui.visitorCount, before, 'visitorCount stays gradual immediately after finish()')
  assert(g.ui.visitorTarget > before && g.ui.visitorTarget <= MAX_VISITORS, `target=${g.ui.visitorTarget}`)
  assert(g.ui.toast.includes('访客') || g.ui.toast.includes('陆续'), `finish toast: ${g.ui.toast}`)

  // First newcomer arrives after VISITOR_ARRIVAL_FIRST seconds (1 at a time, near a town gate)
  g.tick(Math.ceil((VISITOR_ARRIVAL_FIRST + 0.5) / 0.1), 0.1)
  assert.equal(g.ui.visitorCount, before + 1, 'exactly one new visitor arrives on the first arrival wave')
  const newest = g.visitors[g.visitors.length - 1]
  assert(
    GATE_SPAWNS.some((gate) => Math.hypot(newest.x - gate.x, newest.z - gate.z) <= 5.5),
    'newly attracted visitor arrives from a town gate',
  )

  // Additional newcomers arrive gradually over subsequent intervals up to visitorTarget (<= 5)
  g.tick(Math.ceil((VISITOR_ARRIVAL_INTERVAL * 4) / 0.1), 0.1)
  assert.equal(g.ui.visitorCount, g.ui.visitorTarget, 'gradual arrival reaches attraction target')
  assert(g.ui.visitorCount <= MAX_VISITORS, 'concurrent visitors never exceed MAX_VISITORS')
  const peakCount = g.ui.visitorCount

  // Demolish all three facilities
  g.build()
  g.tab('拆除')
  assert(g.buildAt({ x: 13, z: 26 }))
  assert(g.buildAt({ x: 18, z: 26 }))
  assert(g.buildAt({ x: 25, z: 26 }))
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
    ['carousel', 13, 26],
    ['ferrisWheel', 18, 26],
    ['teacupRide', 25, 26],
    ['swing', 14, 31],
    ['seesaw', 18, 31],
    ['trampoline', 22, 31],
    ['springHorse', 26, 31],
  ]
  for (const [id, x, z] of placements) put(g.s.island, id, x, z)
  syncVisitors(g.visitors, g.s, { initial: false, gradual: false })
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
  g.tick(Math.ceil((VISITOR_ARRIVAL_FIRST + VISITOR_ARRIVAL_INTERVAL + 2) / 0.2), 0.2)

  const summary = g.visitorSummary()
  assert(summary.count >= 2)
  assert.equal(summary.maxVisitors, MAX_VISITORS)
  assert.equal(summary.rosterCount, VISITOR_ROSTER.length)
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

  // buildFacilities opens 手账 -> 手作 (游乐设施) when none are unlocked, and outdoor 建造 -> 设施 once unlocked
  assert(g.buildFacilities())
  assert.equal(g.ui.mode, 'walk')
  assert.equal(g.ui.panel, 'journal')
  assert.equal(g.ui.journalTab, '手作')
  assert.equal(g.ui.craftTab, '设施')
  g.panel('')

  g.s.journal.known.push('carousel')
  assert(g.buildFacilities())
  assert.equal(g.ui.mode, 'build')
  assert.equal(g.ui.tab, '游乐园')
  g.finish()
})

test('visitors support interactive dialogue, mood growth, good-mood return gifts, and player-to-visitor gifting', () => {
  const g = setup()
  clearMeadow(g.s)
  put(g.s.island, 'carousel', 15, 27)
  put(g.s.island, 'swing', 20, 27)
  g.change(true)

  // Every roster visitor defines curated gift likes, hint and return gift pool
  for (const p of VISITOR_ROSTER) {
    assert(Array.isArray(p.giftLikes) && p.giftLikes.length >= 3, `${p.id} has giftLikes`)
    assert(typeof p.giftHint === 'string' && p.giftHint.length > 0, `${p.id} has giftHint`)
    assert(Array.isArray(p.giftPool) && p.giftPool.length >= 2, `${p.id} has giftPool`)
  }

  const target = g.visitors.find((v) => v.state !== 'leaving')
  assert(target)
  target.mood = 50 // start well below VISITOR_MOOD_GIFT so we can test greet -> chat -> gift threshold cleanly
  g.visitVisitor(target.id)

  // First greeting opens live visitor dialogue card without blocking tick
  g.action()
  assert(g.ui.visitorChat, 'greeting opens visitorChat')
  assert.equal(g.ui.visitorChat.id, target.id)
  assert(g.ui.visitorChat.line.length > 0)
  assert.equal(g.ui.visitorChat.tipAwarded, VISITOR_TIP)
  assert(target.mood > 50, 'greeting raises visitor mood')
  assert.equal(g.ui.visitorChat.receivedGift, null, 'no return gift yet while mood < VISITOR_MOOD_GIFT')

  // Chatting raises mood further and produces fresh dialogue (still below 75: 50 + 12 + 8 = 70)
  g.tick(10, 0.1)
  const moodBeforeChat = target.mood
  const chatRes = g.chatWithVisitor(target.id)
  assert(chatRes.ok)
  assert(target.mood > moodBeforeChat && target.mood < VISITOR_MOOD_GIFT, 'chatting lifts visitor mood cleanly')
  assert(moodTier(target.mood).label.length > 0)

  // Give a favorite gift from player's bag -> deducts item, boosts affinity +2, pushes mood >= threshold, triggers return gift!
  const favItem = target.giftLikes[0]
  g.s.bag[favItem] = (g.s.bag[favItem] || 0) + 2
  const bagBefore = g.s.bag[favItem]
  assert.equal(isFavoriteGift(target, favItem), true)
  const options = g.visitorGiftOptions(target.id)
  assert(options.some((o) => o.name === favItem && o.liked))

  const giftRes = g.giveGiftToVisitor(favItem, target.id)
  assert(giftRes.ok)
  assert.equal(giftRes.liked, true)
  assert.equal(g.s.bag[favItem], bagBefore - 1, 'giving gift consumes 1 item from bag')
  assert(target.mood >= VISITOR_MOOD_GIFT, `favorite gift lifts mood to >= ${VISITOR_MOOD_GIFT} (got ${target.mood})`)
  assert(giftRes.affinity >= 2 && giftRes.hearts >= 1, 'favorite gift builds visitor affinity & heart')
  assert(giftRes.receivedGift && giftRes.receivedGift.name, 'happy visitor gives a return gift into player bag')
  assert((g.s.bag[giftRes.receivedGift.name] || 0) >= giftRes.receivedGift.n, 'return gift added to bag')

  // Giving a second normal gift on same day still raises affinity & deducts item, without duplicating daily return gift
  g.s.bag['木材'] = (g.s.bag['木材'] || 0) + 3
  const res2 = g.giveGiftToVisitor('木材', target.id)
  assert(res2.ok)
  assert.equal(res2.liked, false)
  assert.equal(res2.receivedGift, null, 'good-mood return gift is awarded once per visitor per island day')
  assert.equal(res2.affinity, giftRes.affinity + 1)

  // Persistence across save & reload
  g.save(true)
  const restored = g.restore()
  assert.equal(restored.journal.visitors.affinity[target.id], res2.affinity)
  assert(restored.journal.visitors.giftsReceived >= 1)
  assert(restored.journal.visitors.giftsGiven >= 2)

  // Closing dialogue cleanly clears visitorChat
  assert(g.closeVisitorChat())
  assert.equal(g.ui.visitorChat, null)

  // Next island day allows receiving another good-mood gift when talking to a happy visitor
  const g2 = setup(restored)
  for (let i = 0; i < 8; i++) g2.advanceTime()
  const v2 = g2.visitors.find((v) => v.id === target.id && v.state !== 'leaving')
  if (v2) {
    v2.mood = 90
    g2.visitVisitor(v2.id)
    g2.action()
    assert(g2.ui.visitorChat?.receivedGift?.name, 'happy visitor gives a fresh gift on a new island day')
  }

  // Regression: visitVisitor + action() always greets the focused visitor even next to flowers or the house door
  const g3 = setup()
  for (let i = 0; i < 120; i++) g3.tick(0.2)
  const benchVisitor = g3.visitors.find((v) => v.state !== 'leaving')
  assert(benchVisitor)
  g3.visitVisitor(benchVisitor.id)
  assert.equal(g3.ui.action, '打招呼')
  g3.action()
  assert(g3.ui.visitorChat && g3.ui.visitorChat.id === benchVisitor.id, 'action() greets focused visitor instead of nearby plant/door')
})

test('blocked visitors steer around oncoming walkers, standing blockers, and 1-tile bottlenecks without getting stuck', () => {
  const g = setup()
  clearMeadow(g.s, 10, 24, 22, 14)
  put(g.s.island, 'carousel', 14, 26)
  put(g.s.island, 'swing', 20, 26)
  put(g.s.island, 'seesaw', 24, 26)
  syncVisitors(g.visitors, g.s, { initial: false, gradual: false })
  assert(g.visitors.length >= 2)

  // 1. Head-on collision test: two visitors walking straight toward each other's positions must pass and arrive!
  const [a, b] = g.visitors
  g.s.player = { x: 11, z: 36, angle: 0 }
  a.activity = b.activity = null
  a.x = 14
  a.z = 32
  a.state = 'walk'
  a.targetItem = null
  a.route = [
    { x: 15, z: 32 },
    { x: 16, z: 32 },
    { x: 17, z: 32 },
    { x: 18, z: 32 },
    { x: 19, z: 32 },
  ]
  b.x = 19
  b.z = 32
  b.state = 'walk'
  b.targetItem = null
  b.route = [
    { x: 18, z: 32 },
    { x: 17, z: 32 },
    { x: 16, z: 32 },
    { x: 15, z: 32 },
    { x: 14, z: 32 },
  ]
  let reachedA = false
  let reachedB = false
  for (let i = 0; i < 90; i++) {
    stepVisitors([a, b], g.s, 0.05, { player: g.s.player, rides: g.rides, elapsed: i * 0.05 })
    if (a.x >= 18.6) reachedA = true
    if (b.x <= 14.4) reachedB = true
    if (reachedA && reachedB) break
  }
  assert(reachedA, `visitor A should pass oncoming visitor B and reach east side (a.x=${a.x})`)
  assert(reachedB, `visitor B should pass oncoming visitor A and reach west side (b.x=${b.x})`)

  // 2. Stationary player standing directly on a narrow 1-tile corridor waypoint: visitor recovers & passes!
  for (let x = 14; x <= 20; x++) {
    put(g.s.island, 'fence', x, 34)
    put(g.s.island, 'fence', x, 36)
  }
  g.s.player = { x: 17, z: 35, angle: 0 }
  a.x = 14.5
  a.z = 35
  a.state = 'walk'
  a.targetItem = null
  a.stuckTime = 0
  a.stuckCount = 0
  a.yieldTimer = 0
  a.progressX = a.x
  a.progressZ = a.z
  a.route = [
    { x: 15, z: 35 },
    { x: 16, z: 35 },
    { x: 17, z: 35 },
    { x: 18, z: 35 },
    { x: 19, z: 35 },
    { x: 20, z: 35 },
  ]
  let passedPlayer = false
  for (let i = 0; i < 180; i++) {
    stepVisitors([a], g.s, 0.05, { player: g.s.player, rides: g.rides, elapsed: i * 0.05 })
    if (a.x >= 18.5) {
      passedPlayer = true
      break
    }
  }
  assert(passedPlayer || a.state !== 'walk', `visitor should not freeze forever behind stationary player (a.x=${a.x}, state=${a.state})`)
})

test('newly built facilities do not immediately fill with riders and cap concurrent visitors at 5', () => {
  const g = setup()
  clearMeadow(g.s, 10, 24, 24, 16)
  g.s.player = { x: 11, z: 36, angle: 0 }
  g.s.journal.known.push('carousel', 'ferrisWheel', 'teacupRide', 'swing', 'slide', 'seesaw', 'trampoline', 'springHorse', 'sandbox', 'balloonCart')

  // Build 10 facilities via build mode
  g.build()
  g.tab('游乐园')
  const layout = [
    ['carousel', 12, 26],
    ['ferrisWheel', 17, 26],
    ['teacupRide', 24, 26],
    ['swing', 29, 26],
    ['slide', 12, 31],
    ['seesaw', 15, 31],
    ['trampoline', 19, 31],
    ['springHorse', 23, 31],
    ['sandbox', 25, 31],
    ['balloonCart', 29, 31],
  ]
  for (const [id, x, z] of layout) {
    g.ui.pick = id
    assert(g.buildAt({ x, z }), `place ${id} at ${x},${z}`)
  }
  g.finish()

  // Right after finish: place existing visitor next to brand-new carousel & tick during grace window
  const v0 = g.visitors[0]
  assert(v0)
  v0.x = 12
  v0.z = 29
  v0.state = 'idle'
  v0.timer = 0.05
  v0.route = []
  g.tick(Math.floor((FACILITY_GRACE_SECONDS - 2) / 0.1), 0.1)
  const ridersDuringGrace = g.visitors.filter((v) => v.state === 'play' && v.activity?.id === 'carousel')
  assert.equal(ridersDuringGrace.length, 0, 'newly built carousel stays open during initial grace window instead of filling immediately')

  // Advance full gradual arrival time -> reaches 5 concurrent visitors and NEVER exceeds 5!
  let peakLive = 0
  const arrivalFrames = Math.ceil((VISITOR_ARRIVAL_FIRST + VISITOR_ARRIVAL_INTERVAL * 4) / 0.2)
  for (let i = 0; i < arrivalFrames; i++) {
    g.tick(1, 0.2)
    const curLive = g.visitors.filter((v) => v.state !== 'leaving').length
    assert(curLive <= MAX_VISITORS, `concurrent visitors must never exceed ${MAX_VISITORS} (got ${curLive})`)
    if (curLive > peakLive) peakLive = curLive
  }
  const live = g.visitors.filter((v) => v.state !== 'leaving')
  assert.equal(peakLive, MAX_VISITORS, 'concurrent visitors reach cap of 5')
  assert.equal(live.length, MAX_VISITORS, 'all 5 visitors are present together at wave peak')
  assert.equal(g.ui.visitorCount, MAX_VISITORS)
  assert.equal(new Set(live.map((v) => v.name)).size, live.length, 'all concurrent visitor names are unique')

  // Multi-seat boarding cooldown prevents all visitors from boarding the exact same carousel on the same tick.
  const carousel = g.s.island.items[key(12, 26)]
  const rideBoardedAt = new Map()
  for (const v of live) {
    v.activity = null
    v.state = 'walk'
    v.targetItem = { x: carousel.x, z: carousel.z, id: 'carousel' }
    v.route = []
    v.x = 12
    v.z = 29
  }
  stepVisitors(live, g.s, 0.1, {
    player: g.s.player,
    rides: g.rides,
    elapsed: 100,
    rideBoardedAt,
  })
  const mountedNow = live.filter((v) => v.state === 'play' && v.activity?.id === 'carousel')
  assert.equal(mountedNow.length, 1, 'at most one visitor boards a multi-seat ride at a time')
  assert(RIDE_BOARD_COOLDOWN > 0)
})

test('nearbyVisitors filters visitors within overhead nametag range and sorts nearest first', () => {
  const g = setup()
  clearMeadow(g.s)
  put(g.s.island, 'carousel', 13, 26)
  put(g.s.island, 'swing', 20, 26)
  put(g.s.island, 'seesaw', 24, 26)
  syncVisitors(g.visitors, g.s, { initial: false, gradual: false })
  assert(g.visitors.length >= 3)

  g.s.player = { x: 20, z: 30, angle: 0 }
  const [vNear, vMid, vFar] = g.visitors
  vNear.x = 20.5
  vNear.z = 31.2
  vMid.x = 20
  vMid.z = 33.4
  vFar.x = 20
  vFar.z = 39.5

  const near = nearbyVisitors(g.visitors, g.s.player, VISITOR_NAMETAG_RANGE)
  assert.deepEqual(
    near.map((entry) => entry.visitor.id),
    [vNear.id, vMid.id],
    'only visitors within nametag range are returned, ordered nearest first',
  )
  assert(!near.some((entry) => entry.visitor.id === vFar.id), 'far visitor does not display overhead nametag')
})

test('visitors never get stuck at 60fps/120fps head-on or when gathering for a selfie near stumps and rocks', () => {
  // 1. High-framerate (60fps & 120fps) head-on passing + stationary-player corridor
  for (const fps of [60, 120]) {
    const dt = 1 / fps
    const g = setup()
    clearMeadow(g.s, 10, 24, 22, 16)
    put(g.s.island, 'carousel', 14, 26)
    put(g.s.island, 'swing', 20, 26)
    syncVisitors(g.visitors, g.s, { initial: false, gradual: false })
    assert(g.visitors.length >= 2)
    const [a, b] = g.visitors
    g.s.player = { x: 11, z: 38, angle: 0 }
    a.activity = b.activity = null
    a.x = 14
    a.z = 32
    a.state = 'walk'
    a.targetItem = null
    a.route = [15, 16, 17, 18, 19].map((x) => ({ x, z: 32 }))
    b.x = 19
    b.z = 32
    b.state = 'walk'
    b.targetItem = null
    b.route = [18, 17, 16, 15, 14].map((x) => ({ x, z: 32 }))
    let reachedA = false
    let reachedB = false
    for (let i = 0; i < fps * 4; i++) {
      stepVisitors([a, b], g.s, dt, { player: g.s.player, rides: g.rides, elapsed: i * dt })
      if (a.x >= 18.6) reachedA = true
      if (b.x <= 14.4) reachedB = true
      if (reachedA && reachedB) break
    }
    assert(reachedA && reachedB, `head-on walkers must pass cleanly at ${fps}fps (a.x=${a.x}, b.x=${b.x})`)
  }

  // 2. Cluttered front-selfie gathering: 4 visitors + stumps & rocks packed behind player at 60fps
  const g = setup()
  clearMeadow(g.s, 10, 22, 24, 18)
  put(g.s.island, 'carousel', 12, 23)
  put(g.s.island, 'ferrisWheel', 16, 23)
  put(g.s.island, 'teacupRide', 22, 23)
  put(g.s.island, 'swing', 26, 23)
  put(g.s.island, 'seesaw', 29, 23)
  // Place stumps and rocks tightly around the player's selfie backdrop (replicating crowded park corner)
  put(g.s.island, 'stump', 21, 30)
  put(g.s.island, 'rocks', 22, 30)
  put(g.s.island, 'stump', 19, 29)
  put(g.s.island, 'rocks', 20, 29)
  syncVisitors(g.visitors, g.s, { initial: false, gradual: false })
  assert(g.visitors.length >= 4)

  g.s.player = { x: 20, z: 31, angle: Math.PI }
  const squad = g.visitors.slice(0, 4)
  squad.forEach((v, idx) => {
    v.activity = null
    v.transition = null
    v.state = 'idle'
    v.route = []
    v.timer = 99
    v.x = 18.5 + idx * 1.1
    v.z = 27.5 + (idx % 2) * 0.8
  })

  assert.equal(g.openCamera(), true)
  assert.equal(g.setCameraLens('front'), true)
  const dt = 1 / 60
  for (let i = 0; i < 60 * 6; i++) {
    g.tick(dt, Date.now())
  }
  const photoGuests = g.visitors.filter((v) => v.state === 'photo')
  assert(photoGuests.length >= 3, `expected >= 3 selfie visitors, got ${photoGuests.length}`)
  for (const v of photoGuests) {
    assert.equal(v.photoReady, true, `${v.name} should finish settling instead of running in place`)
    assert.equal(v.moving, false, `${v.name} should stop moving once posed`)
    const itemUnder = g.s.island.items[key(Math.round(v.x), Math.round(v.z))]
    assert(!itemUnder || itemUnder.id === 'bridge', `${v.name} should not clip inside obstacle ${itemUnder?.id}`)
  }
  for (let i = 0; i < photoGuests.length; i++) {
    for (let j = i + 1; j < photoGuests.length; j++) {
      const d = Math.hypot(photoGuests[i].x - photoGuests[j].x, photoGuests[i].z - photoGuests[j].z)
      assert(d >= 0.65, `${photoGuests[i].name} and ${photoGuests[j].name} should not stack on same slot (d=${d})`)
    }
  }
  g.closeCamera()
})

test('front selfie fills the viewport, fills open gaps around trees, staggers front/back rows, and re-staggers on preset change', () => {
  const projectNdcX = (pose, pt) => {
    const vx = pt.x - pose.cx
    const vy = 0.92 - pose.cy
    const vz = pt.z - pose.cz
    const depth = vx * pose.fx + vy * pose.fy + vz * pose.fz
    const tanH = Math.tan((pose.fov * Math.PI) / 360) * pose.aspect
    return { ndcX: (vx * pose.rx + vz * pose.rz) / (depth * tanH), depth }
  }

  // 1. Full 5-visitor group selfie on open meadow (including visitors detouring around facilities)
  const g = setup()
  clearMeadow(g.s, 10, 22, 24, 18)
  put(g.s.island, 'carousel', 17, 26)
  put(g.s.island, 'ferrisWheel', 18, 23)
  put(g.s.island, 'teacupRide', 22, 26)
  put(g.s.island, 'swing', 18, 29)
  put(g.s.island, 'seesaw', 22, 29)
  put(g.s.island, 'trampoline', 20, 29)
  g.s.player = { x: 20, z: 34, angle: Math.PI }
  syncVisitors(g.visitors, g.s, { initial: false, gradual: false })
  assert.equal(g.visitors.length, MAX_VISITORS)
  g.visitors.forEach((v, idx) => {
    v.activity = null
    v.transition = null
    v.state = 'idle'
    v.route = []
    v.timer = 99
    v.x = 17.5 + idx * 1.4
    v.z = idx === 4 ? 25.5 : 30.5
  })

  assert.equal(g.openCamera('rear'), true)
  assert.equal(g.setCameraLens('front'), true)
  g.tick(60 * 9, 1 / 60)

  const pose = computePhotoCameraPose(
    g.ui.camera,
    { x: g.s.player.x, z: g.s.player.z, groundY: 0 },
    { inside: false, aspect: 16 / 9 },
  )
  const pProj = projectNdcX(pose, g.s.player)
  const guests = g.visitors.filter((v) => v.state === 'photo')
  assert.equal(guests.length, MAX_VISITORS, 'all 5 in-lens visitors should join the group selfie')
  for (const v of guests) {
    assert.equal(v.photoReady, true, `${v.name} should finish posing`)
    assert.equal(v.photoUnreachable, false, `${v.name} should reach their assigned slot (even after A* detour)`)
  }
  const allProjected = [
    { name: 'player', ...pProj },
    ...guests.map((v) => ({ name: v.name, ...projectNdcX(pose, v) })),
  ].sort((a, b) => a.ndcX - b.ndcX)
  const span = allProjected[allProjected.length - 1].ndcX - allProjected[0].ndcX
  assert(span >= 1.25, `group selfie should spread broadly across viewport (span=${span.toFixed(2)})`)
  for (const v of allProjected) {
    if (v.name === 'player') continue
    assert(v.depth >= pProj.depth - 0.08, `${v.name} should not crowd in front of player (depth=${v.depth.toFixed(2)})`)
    assert(Math.abs(v.ndcX) <= 0.88, `${v.name} should stay cleanly inside horizontal frame (ndcX=${v.ndcX.toFixed(2)})`)
  }
  for (let i = 1; i < allProjected.length; i++) {
    const gap = allProjected[i].ndcX - allProjected[i - 1].ndcX
    assert(
      gap >= 0.2,
      `${allProjected[i - 1].name} and ${allProjected[i].name} should stagger without overlapping (gap=${gap.toFixed(2)})`,
    )
    const depthDiff = Math.abs(allProjected[i].depth - allProjected[i - 1].depth)
    assert(
      depthDiff >= 0.65,
      `adjacent selfie neighbors ${allProjected[i - 1].name} & ${allProjected[i].name} should stagger front/back (Δdepth=${depthDiff.toFixed(2)})`,
    )
  }

  // 2. Switching preset from selfie -> closeup re-aligns visitors to the narrower frustum without occlusion
  assert.equal(g.setCameraPreset('closeup'), true)
  g.tick(60 * 5, 1 / 60)
  const closePose = computePhotoCameraPose(
    g.ui.camera,
    { x: g.s.player.x, z: g.s.player.z, groundY: 0 },
    { inside: false, aspect: 16 / 9 },
  )
  const closeAll = [
    { name: 'player', ...projectNdcX(closePose, g.s.player) },
    ...guests.map((v) => ({ name: v.name, ...projectNdcX(closePose, v) })),
  ].sort((a, b) => a.ndcX - b.ndcX)
  for (let i = 1; i < closeAll.length; i++) {
    const gap = closeAll[i].ndcX - closeAll[i - 1].ndcX
    assert(
      gap >= 0.18,
      `closeup neighbors ${closeAll[i - 1].name} & ${closeAll[i].name} should remain staggered after FOV switch (gap=${gap.toFixed(2)})`,
    )
  }
  g.closeCamera()

  // 3. Obstacle gap-filling: apple trees blocking right wing cause slots to fill remaining open gaps without stacking behind front row
  const g2 = setup()
  clearMeadow(g2.s, 10, 22, 24, 18)
  g2.s.player = { x: 20, z: 34, angle: Math.PI }
  put(g2.s.island, 'apple', 22, 33)
  put(g2.s.island, 'apple', 23, 33)
  const cam2 = createCameraState(g2.s.player, false, { lens: 'front', yaw: 0 })
  Object.assign(cam2, CAMERA_PRESETS.selfie)
  const pose2 = computePhotoCameraPose(cam2, { x: 20, z: 34, groundY: 0 }, { inside: false, aspect: 16 / 9 })
  const slots2 = pickSelfieSlots(g2.s, g2.s.player, pose2, MAX_VISITORS)
  assert.equal(slots2.length, MAX_VISITORS, 'should find 5 staggered slots even with apple trees blocking the right wing')
  const obsAll = [
    { name: 'player', ...projectNdcX(pose2, g2.s.player) },
    ...slots2.map((sl, i) => ({ name: `#${i + 1}`, ndcX: sl.ndcX, depth: sl.depth })),
  ].sort((a, b) => a.ndcX - b.ndcX)
  for (let i = 1; i < obsAll.length; i++) {
    const gap = obsAll[i].ndcX - obsAll[i - 1].ndcX
    assert(gap >= 0.16, `obstacle gap-fill slots ${obsAll[i - 1].name} & ${obsAll[i].name} should stay staggered (gap=${gap.toFixed(2)})`)
  }
})

test('visitors stay for a while, depart through town gates without immediate backfill, leave quiet alone time, and rotate fresh faces next wave', () => {
  const g = setup()
  clearMeadow(g.s, 10, 22, 24, 18)
  g.s.player = { x: 11, z: 36, angle: 0 }
  put(g.s.island, 'carousel', 14, 26)
  put(g.s.island, 'swing', 20, 26)
  g.change(true)

  // Let wave 1 fill completely (starter + 2 facilities -> target >= 2).
  g.tick(Math.ceil((VISITOR_ARRIVAL_FIRST + VISITOR_ARRIVAL_INTERVAL * 3) / 0.2), 0.2)
  const wave1 = g.visitors.filter((v) => v.state !== 'leaving')
  const wave1Ids = new Set(wave1.map((v) => v.id))
  assert(wave1.length >= 2, `wave 1 should have >= 2 visitors (got ${wave1.length})`)
  assert.equal(g.visitorSummary().phase, 'visiting')
  for (const v of wave1) {
    assert(v.stayLeft > 0 && v.stayLeft <= VISITOR_STAY_MAX, `${v.name} has finite stayLeft=${v.stayLeft}`)
  }

  // Advance until all wave 1 visitors finish their stay and walk out to town gates -> enters quiet alone time!
  let sawLeaving = false
  let enteredQuietAt = -1
  for (let step = 1; step <= 1100; step++) {
    g.tick(1, 0.2)
    if (g.visitors.some((v) => v.state === 'leaving' && v.leaveReason === 'done')) sawLeaving = true
    if (g.visitorCycle.phase === 'quiet') {
      enteredQuietAt = step * 0.2
      break
    }
  }
  assert(sawLeaving, 'visitors naturally enter leaving state when their stay finishes')
  assert(enteredQuietAt > 0, 'island transitions into quiet alone time after wave 1 exits')
  assert.equal(g.visitors.length, 0, 'no visitors remain during quiet alone time')
  assert.equal(g.ui.visitorCount, 0)
  assert.equal(g.ui.visitorPhase, 'quiet')

  const quietSummary = g.visitorSummary()
  assert.equal(quietSummary.phase, 'quiet')
  assert.equal(quietSummary.pending, 0, 'no newcomers are pending during quiet alone time')
  assert(
    quietSummary.quietLeft >= VISITOR_QUIET_MIN - 2 && quietSummary.quietLeft <= VISITOR_QUIET_MAX + 1,
    `quiet window (${quietSummary.quietLeft}s) stays within [${VISITOR_QUIET_MIN}, ${VISITOR_QUIET_MAX}]`,
  )

  // Ordinary island updates (e.g. crops maturing or gardening) and non-facility build edits must NOT interrupt quiet time!
  g.change(false)
  assert.equal(g.visitorCycle.phase, 'quiet', 'maturing crops/garden changes do not break quiet alone time')
  g.build()
  g.finish()
  assert.equal(g.visitorCycle.phase, 'quiet', 'closing build mode without adding new attractions keeps quiet alone time')

  // Stay completely alone for at least VISITOR_QUIET_MIN - 2 seconds.
  const quietCheckSteps = Math.floor((VISITOR_QUIET_MIN - 3) / 0.2)
  for (let i = 0; i < quietCheckSteps; i++) {
    g.tick(1, 0.2)
    assert.equal(g.visitors.length, 0, 'island stays visitor-free throughout quiet alone time')
    assert.equal(g.visitorCycle.phase, 'quiet')
  }

  // Advance past remaining quiet time + next wave's gradual arrival window -> fresh wave arrives!
  const remainingQuiet = Math.ceil((VISITOR_QUIET_MAX - VISITOR_QUIET_MIN + VISITOR_ARRIVAL_FIRST + VISITOR_ARRIVAL_INTERVAL * 4 + 8) / 0.2)
  g.tick(remainingQuiet, 0.2)
  assert.equal(g.visitorCycle.phase, 'visiting', 'new visiting wave starts after quiet alone time finishes')
  const wave2 = g.visitors.filter((v) => v.state !== 'leaving')
  assert.equal(wave2.length, g.ui.visitorTarget, 'wave 2 fills back up to attraction target')
  const freshFaces = wave2.filter((v) => !wave1Ids.has(v.id))
  assert.equal(freshFaces.length, wave2.length, 'wave 2 rotates in fresh visitors who were not in wave 1')
})

test('visitors do not abruptly leave mid-ride, mid-chat, or mid-selfie, and player interactions extend stay; new facilities wake quiet time', () => {
  const g = setup()
  clearMeadow(g.s, 10, 22, 24, 18)
  g.s.player = { x: 20, z: 32, angle: Math.PI }
  put(g.s.island, 'swing', 18, 28)
  g.change(true)
  g.tick(Math.ceil((VISITOR_ARRIVAL_FIRST + 2) / 0.2), 0.2)

  const v = g.visitors.find((x) => x.state !== 'leaving')
  assert(v)

  // 1. Mid-ride protection: stayLeft hits 0 while riding swing -> finishes ride before leaving.
  const swing = g.s.island.items[key(18, 28)]
  v.state = 'play'
  v.timer = 2.0
  v.stayLeft = 0.2
  v.activity = {
    kind: 'swing',
    area: 'island',
    id: 'swing',
    x: swing.x,
    z: swing.z,
    rot: 0,
    seatIndex: 0,
    age: 1,
    phase: 0.4,
    boost: 0,
    exit: { x: 18, z: 29 },
  }
  g.tick(5, 0.1) // 0.5s: stayLeft is 0, but ride timer still has 1.5s left
  assert.equal(v.state, 'play', 'visitor stays on ride until current ride finishes')
  assert.notEqual(v.activity, null)

  // Once ride & dismount transition finish, visitor politely heads home.
  g.tick(30, 0.1) // +3.0s
  assert.equal(v.state, 'leaving', 'visitor begins leaving cleanly after dismounting')
  assert.equal(v.leaveReason, 'done')

  // 2. Chat & selfie protection + interaction stay extension:
  v.state = 'idle'
  v.leaveReason = ''
  v.activity = null
  v.transition = null
  v.route = []
  v.x = 20
  v.z = 30.8
  v.stayLeft = 1.0

  // Greeting extends stayLeft and holds visitor while chat dialog is open.
  g.greetVisitor(v)
  assert(g.ui.visitorChat && g.ui.visitorChat.id === v.id)
  assert(v.stayLeft >= VISITOR_INTERACT_EXTEND, `greeting extends stayLeft to >= ${VISITOR_INTERACT_EXTEND}s (got ${v.stayLeft})`)
  v.stayLeft = 0.05
  g.tick(20, 0.1)
  assert.notEqual(v.state, 'leaving', 'visitor never walks away while chatting with player')
  g.closeVisitorChat()

  // Front selfie pauses stay countdown so posing friends never walk off mid-photo.
  g.s.player = { x: 20, z: 32, angle: Math.PI }
  v.x = 20
  v.z = 29.5
  v.state = 'idle'
  v.stayLeft = 0.5
  assert.equal(g.openCamera('rear'), true)
  assert.equal(g.setCameraLens('front'), true)
  g.tick(20, 0.1)
  assert.equal(v.state, 'photo')
  assert.notEqual(v.state, 'leaving', 'visitor stays posed during front selfie')
  g.closeCamera()
  assert(v.stayLeft >= 7, 'closing selfie grants a short linger buffer before leaving')

  // 3. Building a brand-new facility during quiet alone time wakes a fresh visiting wave!
  g.visitors.length = 0
  g.visitorCycle.phase = 'quiet'
  g.visitorCycle.quietLeft = 80
  g.visitorCycle.quietDuration = 80
  g.visitorCycle.waveQuota = 0
  g.visitorCycle.waveSpawned = 0
  g.visitorCycle.cooldown = Infinity
  g.s.journal.known.push('carousel')

  g.build()
  g.tab('游乐园')
  g.ui.pick = 'carousel'
  assert(g.buildAt({ x: 14, z: 26 }))
  g.finish()

  assert.equal(g.visitorCycle.phase, 'visiting', 'building a new facility wakes the island from quiet alone time')
  assert(g.visitorSummary().pending > 0, 'newly built facility queues visitors to arrive')
  g.tick(Math.ceil((VISITOR_ARRIVAL_FIRST + 1) / 0.1), 0.1)
  assert(g.ui.visitorCount >= 1, 'visitors start arriving after building a new facility during quiet time')
})
