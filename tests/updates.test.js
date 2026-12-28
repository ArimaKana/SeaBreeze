import test from 'node:test'
import assert from 'node:assert/strict'
import { freshWorld, loadWorld, areaOf, entry, put, paint, ground, itemAt } from '../src/game/world.js'
import { islandHour, islandTime, formatHour, formatDate, skyLight, DAY_MS } from '../src/game/clock.js'
import { createGame } from '../src/game/play.js'
import { catchFish } from '../src/game/journal.js'
import { animalKinds, key } from '../src/game/catalog.js'
import { beachWidth } from '../src/game/town.js'
import { VISITOR_ROSTER } from '../src/game/visitors.js'
import { Horizon } from '../src/scene/curve.js'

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
  const tick = (frames = 21) => {
    for (let i = 0; i < frames; i++) g.tick(0.05, performance.now())
  }
  return { ...g, tick, restore: () => loadWorld(storage) }
}
test('keyboard or stick crosses thresholds with tools equipped without repeating', () => {
  for (const touch of [false, true]) {
    const g = setup()
    const { s } = g
    g.travel({ ...entry(s), z: s.house.z + 3 })
    g.tool('hammer')
    if (touch) g.stick.z = -1
    else g.keys.add('KeyW')
    g.tick(40)
    assert(s.inside)
    assert.equal(g.ui.tool, 'hand')
    assert.equal(g.restore().inside, true)
    if (touch) g.stick.z = 0.7
    else g.keys.add('ArrowDown')
    g.tick(40)
    assert(!s.inside)
    assert.equal(g.ui.crossing, null)
    assert.equal(g.ui.velocity, 0)
  }
})
test('standing on or moving sideways across the entrance does not trigger a scene change', () => {
  const g = setup()
  g.travel(entry(g.s))
  g.tick()
  assert(!g.s.inside)
  g.keys.add('KeyD')
  g.tick()
  assert(!g.s.inside)
  assert(!g.ui.moving)
})
test('door follows a relocated house and still works after expansion', () => {
  const g = setup()
  const s = g.s
  s.house = { x: 5, z: 5, level: 0 }
  for (let z = 6; z <= 9; z++) {
    delete s.island.items['5,' + z]
    paint(s.island, 5, z, 'grass')
  }
  g.travel({ x: 5, z: 9 })
  g.keys.add('KeyW')
  g.tick(38)
  assert(s.inside)
  g.freeHousing()
  assert(g.expand())
  g.keys.add('KeyS')
  g.tick(44)
  assert(!s.inside)
  assert.deepEqual(entry(s), { x: 5, z: 7 })
})
test('curved picking intersects the near branch from different angles and ignores the sky', () => {
  const h = new Horizon()
  h.follow(24, 26, 8.45, false)
  const origin = { x: 24, y: 10, z: 38 }
  for (const [x, z] of [
    [24, 26],
    [18, 20],
    [28, 27],
    [29, 29],
  ]) {
    const p = h.intersect({ origin, direction: { x: x - 24, y: h.height(x, z) - 10, z: z - 38 } })
    assert(Math.abs(x - p.x) + Math.abs(z - p.z) < 1e-7)
  }
  assert.equal(h.intersect({ origin, direction: { x: 0, y: -0.05, z: -1 } }), null)
  assert(h.height(24, 16) < -2)
  h.follow(24, 26, 8.45, true)
  assert.deepEqual(h.intersect({ origin, direction: { x: 0.1, y: -1, z: -1 } }), { x: 25, z: 28 })
})
test('excavation replaces each find immediately and keeps the daily reward claim across reloads', () => {
  const g = setup()
  const spots = g.journal.spots()
  assert.equal(new Set(spots.map((p) => p.x + ',' + p.z)).size, 5)
  for (const p of spots.slice(0, 2)) {
    g.travel(p)
    g.tool('shovel')
    g.action()
    assert.equal(g.s.bag[p.prize], 1)
    assert(!g.journal.spotAt(p.x, p.z))
    assert.equal(g.journal.spots().length, 5)
    g.tick()
  }
  assert(g.journal.claim('dig'))
  assert(!g.journal.claim('dig'))
  assert.equal(g.s.journal.coins, 75)
  const reload = setup(g.restore())
  assert.deepEqual(reload.journal.spots(), g.journal.spots())
  assert(!reload.journal.claim('dig'))
  const next = new Date(Date.now() + 86400000)
  assert(reload.journal.renew(next))
  assert.equal(reload.journal.spots().length, 5)
  assert(!reload.journal.claim('dig'))
  assert.equal(reload.s.journal.coins, 75)
})
test('building over treasure cannot overwrite placed objects or give accidental rewards', () => {
  const g = setup()
  const p = g.journal.spots()[0]
  put(g.s.island, 'rocks', p.x, p.z)
  assert(!g.journal.spotAt(p.x, p.z))
  assert.equal(g.journal.spots().length, 4)
})
test('southern beach shells replenish after pickup and persist at their new locations', () => {
  const g = setup()
  const shells = g.journal.shells()
  assert.equal(shells.length, 3)
  const a = g.s.island
  for (const p of shells) {
    assert(a.h - 1 - p.z < beachWidth(p.x))
    assert.equal(ground(a, p.x, p.z), 'sand')
    assert(!itemAt(a, p.x, p.z))
    assert(!g.journal.spotAt(p.x, p.z))
  }
  const first = shells[0]
  g.travel(first)
  g.tool('shovel')
  g.action(first)
  g.tick()
  assert(!g.s.bag.珍珠)
  g.tool('hand')
  g.action()
  assert.equal(g.s.bag.珍珠, 1)
  assert.match(g.ui.toast, /贝壳.*珍珠/)
  assert(!g.journal.shellAt(first.x, first.z))
  assert.equal(g.journal.shells().length, 3)
  g.tick()
  g.action(first)
  g.save()
  const reload = setup(g.restore())
  assert.equal(reload.s.bag.珍珠, 1)
  assert.deepEqual(reload.journal.shells(), g.journal.shells())
  assert(!reload.journal.shellAt(first.x, first.z))
  for (const p of shells.slice(1)) {
    reload.travel(p)
    reload.click(p)
    reload.tick()
  }
  assert.equal(reload.s.bag.珍珠, 3)
  assert.equal(reload.journal.shells().length, 3)
  assert(!reload.journal.renew())
  assert.equal(reload.journal.shells().length, 3)
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  assert(reload.journal.renew(tomorrow))
  assert.equal(reload.journal.shells().length, 3)
  assert.equal(reload.s.bag.珍珠, 3)
})
test('repeat gathering moves only the collected find and never grows the saved lists', () => {
  const g = setup()
  const a = g.s.island
  const finds = () => [...g.journal.spots(), ...g.journal.shells()]
  const position = (p) => key(p.x, p.z)
  for (const prize of ['珍珠', '星砂', '琥珀']) {
    const matches = (p) => (p.prize || '珍珠') === prize
    g.tool(prize === '珍珠' ? 'hand' : 'shovel')
    for (let n = 1; n <= 6; n++) {
      const before = finds()
      const p = before.find(matches)
      const old = new Set(before.map(position))
      g.travel(p)
      g.action(p)
      const after = finds()
      assert.equal(g.s.bag[prize], n)
      assert.equal(new Set(after.map(position)).size, 8)
      assert.equal(g.s.journal.shells.length, 3)
      assert.equal(g.s.journal.spots.length, 5)
      assert(!after.some((q) => position(q) === position(p)))
      for (const q of before) if (q !== p) assert(after.includes(q))
      const next = after.find((q) => !old.has(position(q)))
      assert(next && matches(next))
      assert(!itemAt(a, next.x, next.z))
      if (prize === '珍珠') {
        assert(a.h - 1 - next.z < beachWidth(next.x))
        assert.equal(ground(a, next.x, next.z), 'sand')
      }
      g.tick()
    }
  }
  assert.equal(g.s.journal.today.dig, 12)
})
test('depleted saves recover two of each find without resetting rewards or moving live finds', () => {
  const g = setup()
  const j = g.s.journal
  for (const p of j.spots) p.dug = true
  for (const p of j.shells.slice(1)) p.picked = true
  g.journal.record('dig', 5)
  g.s.bag.琥珀 = 2
  assert(g.journal.claim('dig'))
  const reload = setup(g.restore())
  assert.equal(reload.journal.shells().length, 2)
  assert.deepEqual(reload.journal.shellAt(j.shells[0].x, j.shells[0].z), j.shells[0])
  for (const prize of ['星砂', '琥珀'])
    assert.equal(reload.journal.spots().filter((p) => p.prize === prize).length, 2)
  assert.equal(reload.s.journal.today.dig, 5)
  assert(!reload.journal.claim('dig'))
  assert.equal(reload.s.journal.coins, 75)
  assert.equal(reload.s.bag.琥珀, 2)
})
test('finishing construction replenishes covered finds without changing the new paving', () => {
  const g = setup()
  const covered = [...g.journal.spots(), ...g.journal.shells()]
  g.build()
  g.ui.pick = 'brick'
  for (const p of covered) assert(g.buildAt(p))
  g.finish()
  for (const p of covered) assert.equal(ground(g.s.island, p.x, p.z), 'brick')
  assert.equal(g.journal.shells().length, 2)
  for (const prize of ['星砂', '琥珀'])
    assert.equal(g.journal.spots().filter((p) => p.prize === prize).length, 2)
  assert.deepEqual(g.s.bag, {})
})
test('a crowded island uses the last six free tiles and refills when more beach opens', () => {
  const s = freshWorld()
  s.island.ground.fill('brick')
  s.island.items = {}
  for (let x = 0; x < 4; x++) paint(s.island, x, 20, 'grass')
  for (let x = 0; x < 2; x++) paint(s.island, x, 49, 'sand')
  const g = setup(s)
  for (const p of g.s.journal.spots) p.dug = true
  for (const p of g.s.journal.shells) p.picked = true
  g.save(true)
  const reload = setup(g.restore())
  const { journal } = reload
  assert.equal(journal.shells().length, 2)
  for (const prize of ['星砂', '琥珀'])
    assert.equal(journal.spots().filter((p) => p.prize === prize).length, 2)
  const p = journal.shells()[0]
  reload.travel(p)
  reload.action(p)
  assert(!journal.shellAt(p.x, p.z))
  assert.equal(journal.shells().length, 1)
  reload.build()
  reload.ui.pick = 'sand'
  assert(reload.buildAt({ x: 2, z: 49 }))
  reload.finish()
  assert.equal(journal.shells().length, 2)
  assert.equal(reload.s.bag.珍珠, 1)
})
test('shells hide under buildings and paving, and a distant tap walks over before picking one up', () => {
  const g = setup()
  const a = g.s.island
  const p = { x: 14, z: 48 }
  g.s.journal.shells = [p]
  for (let x = 10; x <= 14; x++) {
    delete a.items[key(x, p.z)]
    paint(a, x, p.z, 'sand')
  }
  g.travel(p)
  put(a, 'rocks', p.x, p.z)
  assert.equal(g.journal.shells().length, 0)
  g.action(p)
  delete a.items[key(p.x, p.z)]
  paint(a, p.x, p.z, 'brick')
  g.tick()
  g.action(p)
  assert(!g.s.bag.珍珠)
  assert(!g.journal.shellAt(p.x, p.z))
  paint(a, p.x, p.z, 'sand')
  assert(g.journal.shellAt(p.x, p.z))
  g.travel({ x: 10, z: p.z })
  g.tick()
  g.click(p)
  assert(!g.s.bag.珍珠)
  assert(g.ui.go)
  g.tick(60)
  assert.equal(g.s.bag.珍珠, 1)
  assert(!g.journal.shellAt(p.x, p.z))
})
test('same-day legacy saves keep progress and possessions while moving pearl gathering to the beach', () => {
  const g = setup()
  g.s.bag.珍珠 = 7
  g.s.journal.spots[0].dug = true
  g.s.journal.spots[1].prize = '珍珠'
  g.journal.record('dig')
  delete g.s.journal.shells
  g.save(true)
  const { s, journal } = setup(g.restore())
  assert.equal(s.bag.珍珠, 7)
  assert.equal(s.journal.today.dig, 1)
  assert.equal(journal.spots().length, 4)
  assert(journal.spots().every((p) => ['星砂', '琥珀'].includes(p.prize)))
  assert.equal(journal.shells().length, 3)
  assert.notEqual(journal.gacha(new Date(), () => 0).name, '珍珠')
  assert(Object.values(animalKinds).every((a) => a.gift !== '珍珠'))
  assert(VISITOR_ROSTER.every((v) => v.giftPool.every((gift) => gift.name !== '珍珠')))
})
test('perfect fishing has a larger rare window, sea and freshwater have different pools', () => {
  const fixed = () => 0.29
  assert.deepEqual(catchFish(false, 800, fixed), { perfect: true, name: '锦鲤' })
  assert.deepEqual(catchFish(true, 300, fixed), { perfect: true, name: '红鲷鱼' })
  assert(!catchFish(false, 801, fixed).perfect)
  assert.notEqual(catchFish(true, 801, fixed).name, '红鲷鱼')
})
test('legacy catches migrate and survive selling, saving and reloading', () => {
  const s = freshWorld()
  s.bag = { 蓝闪蝶: 2, 锦鲤: 1 }
  const g = setup(s)
  assert(!g.journal.sell('蓝闪蝶', 3))
  assert(!g.journal.sell('蓝闪蝶', -3))
  assert(g.journal.sell('蓝闪蝶', 2))
  assert(!g.journal.sell('蓝闪蝶', 1))
  const reloaded = setup(g.restore())
  assert.equal(reloaded.s.journal.book.蓝闪蝶.count, 2)
  assert.equal(reloaded.s.journal.coins, 70)
  assert(!reloaded.s.bag.蓝闪蝶)
  reloaded.journal.discover('蓝闪蝶')
  assert.equal(reloaded.s.journal.book.蓝闪蝶.count, 3)
  assert(reloaded.s.journal.book.蓝闪蝶.best > 0)
})
test('recipes consume materials once, unlock placeable copies in the house and outdoors', () => {
  const g = setup()
  g.s.bag.木材 = 6
  assert(!g.journal.craft('mill'))
  assert.equal(g.s.bag.木材, 6)
  g.s.bag.向日葵 = 2
  assert(g.journal.craft('mill'))
  assert(!g.journal.craft('mill'))
  g.build()
  g.tab('庭院')
  assert.equal(g.choices().mill, '向日葵风车')
  g.finish()
  g.door()
  g.build()
  assert(g.choices().mill)
  assert.equal(g.s.bag.木材, 3)
  assert.equal(g.s.bag.向日葵, 1)
})
test('construction costs are applied atomically and free expansion is optional', () => {
  const g = setup()
  g.s.bag.木材 = 6
  g.s.bag.石材 = 3
  assert(!g.expand())
  assert.equal(g.s.bag.木材, 6)
  g.s.journal.coins = 123
  assert(g.expand())
  assert.equal(g.s.journal.coins, 23)
  assert.equal(g.s.bag.木材, 2)
  assert.equal(g.s.bag.石材, 1)
  g.freeHousing()
  assert(g.expand())
  assert.equal(g.s.journal.coins, 23)
  assert.equal(g.restore().room.w, 14)
  for (let i = 0; i < 3; i++) assert(g.expand())
  assert.equal(g.restore().room.w, 26)
  assert.equal(g.restore().loft.w, 20)
  assert(!g.expand())
})
test('30-minute day, lighting transitions and three-hour skips persist across midnight', () => {
  const g = setup(),
    { s } = g
  const start = s.dayStart
  assert.equal(DAY_MS, 1800000)
  assert.equal(islandHour(s, start + DAY_MS), 10)
  assert.equal(islandHour(s, start + DAY_MS / 2), 22)
  assert.equal(formatHour(islandHour(s, start + 7500)), '10:06')
  assert.equal(skyLight(0).day, 0)
  assert.equal(skyLight(12).day, 1)
  assert(skyLight(18).sunset > 0.9)
  for (let i = 1; i <= 8; i++) {
    g.advanceTime()
    assert.equal(islandHour(g.restore(), start), (10 + 3 * i) % 24)
    assert.equal(formatHour(g.ui.hour), formatHour(islandHour(s, start)))
  }
  assert.equal(s.fastForward, 24)
  assert.equal(s.dayStart, start)
  assert.equal(formatDate(g.ui), '春2日')
  assert.equal(formatDate(setup(g.restore()).ui), '春2日')
})
test('four 15-day seasons turn at island midnight and repeat without months or weekdays', () => {
  const state = { dayStart: 123456789 }
  const firstMidnight = state.dayStart - (10 * DAY_MS) / 24
  assert.deepEqual(islandTime(state, state.dayStart), { season: '春', day: 1, hour: 10 })
  const cycle = [...'春夏秋冬'].flatMap((season) => Array.from({ length: 15 }, (_, i) => season + (i + 1) + '日'))
  for (let i = 0; i < 2 * cycle.length; i++) {
    const midnight = firstMidnight + (i + 1) * DAY_MS
    const before = islandTime(state, midnight - 1)
    const after = islandTime(state, midnight)
    assert.equal(formatHour(before.hour), '23:59')
    assert.equal(formatDate(before), cycle[i % cycle.length])
    assert.equal(formatHour(after.hour), '00:00')
    assert.equal(formatDate(after), cycle[(i + 1) % cycle.length])
  }
})
test('a saved clock keeps its offset across a season change, reload and offline days', () => {
  const s = freshWorld()
  s.dayStart = Date.now() - 14 * DAY_MS
  s.fastForward = 12
  const g = setup(s)
  assert.equal(formatDate(g.ui), '春15日')
  g.journal.record('dig')
  g.advanceTime()
  assert.equal(formatDate(g.ui), '夏1日')
  assert.equal(g.s.journal.today.dig, 1)
  const saved = g.restore()
  assert.equal(formatDate(setup(saved).ui), '夏1日')
  saved.dayStart -= 30 * DAY_MS
  assert.equal(formatDate(setup(saved).ui), '冬1日')
})
test('garden, outdoor furniture, choice of facade and independent upstairs decoration survive save and undo', () => {
  const g = setup(),
    { s } = g
  g.setStyle('river')
  g.setStyle('invalid')
  g.freeHousing()
  while (g.expand()) {}
  assert.equal(s.house.style, 'river')
  s.island.items = {}
  s.island.ground.fill('grass')
  s.island.heights.fill(0)
  g.furnish()
  assert.equal(g.ui.tab, '家具')
  g.ui.pick = 'sofa'
  assert(g.buildAt({ x: 4, z: 4 }))
  g.tab('庭院', '园林')
  assert.equal(g.choices().moonGate, '月洞门')
  g.ui.pick = 'pavilion'
  assert(g.buildAt({ x: 6, z: 4 }))
  g.finish()
  g.door()
  assert.equal(s.upstairs, false)
  assert(g.stairs())
  assert.equal(s.upstairs, true)
  g.build()
  g.ui.pick = 'sofa'
  assert(!g.buildAt({ x: 1, z: s.loft.h - 2 }))
  assert(g.buildAt({ x: 3, z: 8 }))
  g.undo()
  assert.equal(Object.keys(s.loft.items).length, 0)
  assert(g.buildAt({ x: 3, z: 8 }))
  g.finish()
  const saved = g.restore()
  assert(saved.upstairs)
  assert.equal(Object.keys(saved.loft.items).length, 1)
  assert.equal(Object.keys(saved.island.items).length, 2)
  for (const upstairs of [false, true]) {
    g.tick(5)
    g.keys.add('KeyW')
    g.tick(8)
    assert.equal(s.upstairs, upstairs)
    g.keys.clear()
  }
  g.door()
  assert(!s.inside && !s.upstairs)
})

test('stairs change floors once per deliberate action: taps, a held stick and double clicks do not bounce', () => {
  const g = setup(),
    { s } = g
  g.freeHousing()
  while (g.expand()) {}
  g.door()
  const landing = () => ({ x: 2, z: areaOf(s).h - 1 })
  const tap = () => {
    g.keys.add('KeyW')
    g.tick(2)
    g.keys.clear()
    g.tick(4)
  }
  Object.assign(s.player, landing())
  for (let i = 0; i < 5; i++) tap()
  assert.equal(s.upstairs, false, 'taps alone never climb')
  assert.match(g.ui.toast, /按住/)
  g.click(landing(), 'stairs')
  assert.equal(s.upstairs, true, 'a click climbs')
  g.click(landing(), 'stairs')
  assert.equal(s.upstairs, true, 'a double click stays upstairs')
  g.keys.add('KeyW')
  g.tick(8)
  assert.equal(s.upstairs, false, 'a sustained push goes back down')
  // The stick stays held from the climb, with the small jitter of a thumb.
  for (let i = 0; i < 6; i++) {
    g.stick.z = -1
    g.tick(2)
    g.stick.z = 0
    g.tick(1)
  }
  assert.equal(s.upstairs, false, 'a held stick does not bounce')
  for (let i = 0; i < 5; i++) tap()
  assert.equal(s.upstairs, false, 'taps after arriving do not bounce')
  g.tick(5)
  g.keys.add('KeyW')
  g.tick(8)
  assert.equal(s.upstairs, true, 'letting go and pushing again climbs')
})

// Flat, empty dirt for the planting tests, away from the house and the shore.
function meadow(s, x, z, w, h) {
  for (let i = 0; i < w; i++)
    for (let j = 0; j < h; j++) {
      delete s.island.items[key(x + i, z + j)]
      s.island.ground[(z + j) * 50 + x + i] = 'dirt'
      s.island.heights[(z + j) * 50 + x + i] = 0
    }
}
test('a seedling stays in hand: every press plants another cell until another tool is chosen', () => {
  const g = setup(),
    { s, ui } = g
  meadow(s, 21, 27, 5, 2)
  g.seed('pumpkin')
  g.action({ x: 23, z: 27 })
  assert.equal(ui.seed, 'pumpkin', 'the seedling stays selected after planting')
  assert.equal(itemAt(s.island, 23, 27).id, 'pumpkin')
  g.tick(9)
  g.action({ x: 24, z: 27 })
  assert.equal(itemAt(s.island, 24, 27).id, 'pumpkin', 'a second press plants without reopening the bag')
  assert.equal(s.journal.today.plant, 2)
  g.tool('hand')
  assert.equal(ui.seed, '')
  g.tick(9)
  g.action({ x: 25, z: 27 })
  assert.equal(itemAt(s.island, 25, 27), undefined, 'putting the seedling away stops the planting')
})
test('holding the action key sows the cell ahead as the player walks', () => {
  const g = setup(),
    { s, ui } = g
  meadow(s, 21, 26, 5, 10)
  Object.assign(s.player, { x: 23, z: 26, angle: 0 })
  g.seed('wheat')
  g.keys.add('KeyE')
  g.keys.add('KeyS')
  g.tick(16)
  g.keys.clear()
  const row = []
  for (let z = 26; z <= 35; z++) if (itemAt(s.island, 23, z)?.id === 'wheat') row.push(z)
  assert.deepEqual(row, [27, 28, 29, 30, 31], 'one sprout per cell walked, with no gaps')
  assert.equal(ui.seed, 'wheat')
  g.hold(true)
  g.tick(3)
  g.hold(false)
  assert.equal(itemAt(s.island, 23, 31).id, 'wheat', 'standing still sows nothing extra')
})
test('a plant brush stroke fills free cells, skips the rest and undoes in one step', () => {
  const g = setup(),
    { s, ui } = g
  meadow(s, 30, 30, 6, 3)
  put(s.island, 'rocks', 32, 31)
  g.build()
  g.tab('植物')
  ui.pick = 'tulip'
  for (const p of [
    { x: 30, z: 31 },
    { x: 31, z: 31 },
    { x: 32, z: 31 },
    { x: 33, z: 31 },
  ])
    if (g.plantAt(p)) g.stroke(true)
  g.stroke(false)
  assert.deepEqual(
    [30, 31, 32, 33].map((x) => itemAt(s.island, x, 31).id),
    ['tulip', 'tulip', 'rocks', 'tulip'],
  )
  assert.match(ui.toast, /种下 3 株，跳过 1 格/)
  g.undo()
  for (const x of [30, 31, 33]) assert.equal(itemAt(s.island, x, 31), undefined, 'one undo clears the whole stroke')
  assert.equal(itemAt(s.island, 32, 31).id, 'rocks')
})
test('range planting previews a rectangle, plants on the confirming tap and undoes in one step', () => {
  const g = setup(),
    { s, ui } = g
  meadow(s, 30, 30, 6, 6)
  put(s.island, 'rocks', 32, 32)
  const planted = () => Object.values(s.island.items).filter((o) => o.id === 'daisy' && o.x >= 30 && o.x <= 35 && o.z >= 30 && o.z <= 35).length
  g.build()
  g.tab('植物')
  ui.pick = 'daisy'
  g.range(true)
  g.click({ x: 30, z: 30 })
  assert.deepEqual([ui.plantFrom.x, ui.plantFrom.z], [30, 30])
  g.click({ x: 33, z: 33 })
  assert.deepEqual([ui.plantTo.x, ui.plantTo.z], [33, 33])
  assert.deepEqual({ ...ui.plantCount }, { planted: 15, skipped: 1 })
  assert.equal(planted(), 0, 'nothing is planted before the confirming tap')
  g.click({ x: 33, z: 33 })
  assert.equal(planted(), 15)
  assert.equal(itemAt(s.island, 32, 32).id, 'rocks')
  assert.equal(ui.range, false, 'the range mode ends with the planting')
  assert.match(ui.toast, /种下 15 株，跳过 1 格/)
  g.undo()
  assert.equal(planted(), 0, 'one undo clears the whole range')
  g.range(true)
  g.click({ x: 30, z: 30 })
  g.click({ x: 30, z: 30 })
  assert.equal(ui.range, false, 'tapping the start again cancels')
  assert.equal(planted(), 0)
})

test('tool preview follows facing, matches the next action and closes on panels', () => {
  const g = setup()
  const a = g.s.island
  a.items = {}
  a.ground.fill('grass')
  a.ground[21 * 50 + 9] = 'dirt'
  a.heights.fill(0)
  Object.assign(g.s.player, { x: 9, z: 20, angle: 0 })
  assert.equal(g.toolArea(), null)
  const oak = put(a, 'orange', 9, 19)
  g.tool('axe')
  assert.deepEqual(g.toolArea(), { x: 9, z: 21, valid: false, round: false, sea: false })
  g.s.player.angle = Math.PI
  assert.deepEqual(g.toolArea(), { x: 9, z: 19, valid: true, round: false, sea: false })
  g.action()
  assert.equal(oak.cuts, 1)
  g.tick()
  g.tool('shovel')
  g.s.player.angle = 0
  assert.equal(g.toolArea().valid, true)
  g.action()
  assert.equal(a.items['9,21']?.id, 'hole')
  g.panel('home')
  assert.equal(g.toolArea(), null)
  g.panel()
  g.tool('rod')
  g.s.player.z = 49
  assert.equal(g.toolArea().sea, true)
  assert.equal(g.toolArea().round, true)
  assert.equal(g.toolArea().valid, true)
  g.tick()
  g.action()
  assert.equal(g.ui.fishing.sea, true)
  assert.equal(g.toolArea(), null)
})
test('the net catches the highlighted insect, never one behind the player', () => {
  const g = setup()
  Object.assign(g.s.player, { x: 9, z: 20, angle: 0 })
  const bug = g.insects[0]
  Object.assign(bug, { x: 9, z: 19.75 })
  g.tool('net')
  assert.equal(g.toolArea().valid, false)
  g.action()
  assert.equal(bug.until, 0)
  g.tick()
  Object.assign(bug, { x: 9.35, z: 21 })
  assert.deepEqual(g.toolArea(), { x: 9.35, z: 21, valid: true, round: true, sea: false })
  g.action()
  assert(bug.until > Date.now())
})
