import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, put, itemAt, loadWorld } from '../src/game/world.js'
import { recipes, catchFish } from '../src/game/journal.js'
import { handmade, facilities, craftables, largeItems, names, species, key } from '../src/game/catalog.js'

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
  const tick = (frames = 1) => {
    for (let i = 0; i < frames; i++) g.tick(0.05, performance.now())
  }
  return { ...g, tick, restore: () => loadWorld(storage) }
}
// Flat, empty grass away from the house and the shore.
function meadow(s, x0, z0, w, h) {
  for (let x = x0; x < x0 + w; x++)
    for (let z = z0; z < z0 + h; z++) {
      delete s.island.items[key(x, z)]
      s.island.ground[z * 50 + x] = 'grass'
      s.island.heights[z * 50 + x] = 0
    }
}
function seq(values) {
  let i = 0
  return () => values[i++]
}

test('twenty-two craft recipes (12 handmade + 10 facilities) all have names, hints, costs and dimensions', () => {
  assert.equal(Object.keys(handmade).length, 12)
  assert.equal(Object.keys(facilities).length, 10)
  assert.equal(Object.keys(recipes).length, 22)
  assert.deepEqual(Object.keys(recipes).slice(0, 12), Object.keys(handmade))
  assert.deepEqual(new Set(Object.keys(recipes)), new Set(Object.keys(craftables)))
  for (const id of Object.keys(recipes)) {
    assert(craftables[id], id + ' has a display name')
    assert.equal(names[id], craftables[id])
    assert(recipes[id].cost && recipes[id].hint)
    assert(Object.keys(recipes[id].cost).length > 0)
  }
  assert.deepEqual(largeItems.fountain, [2, 2])
  assert.equal(recipes.music.species, 8)
  assert.equal(recipes.lantern.known, 3)
  assert.equal(recipes.teacupRide.known, 4)
  assert.equal(recipes.carousel.known, 5)
  assert.equal(recipes.ferrisWheel.known, 6)
})

test('new recipes consume materials once and unlock placeable copies', () => {
  const g = setup()
  g.s.bag.木材 = 1
  g.s.bag.黏土 = 3
  assert(!g.journal.craft('bubble'))
  assert.equal(g.s.bag.木材, 1)
  g.s.bag.木材 = 2
  assert(g.journal.craft('bubble'))
  assert(!g.journal.craft('bubble'))
  assert.equal(g.s.bag.木材, undefined)
  assert.equal(g.s.bag.黏土, 1)
  g.build()
  g.tab('庭院')
  assert.equal(g.choices().bubble, '海风泡泡机')
  g.finish()
})

test('music box needs eight catalog entries and the amber lamp needs three learned crafts', () => {
  const g = setup()
  Object.assign(g.s.bag, { 木材: 12, 珍珠: 1, 琥珀: 3, 铁矿石: 1, 向日葵: 1, 黏土: 4, 松果: 2 })
  g.s.journal.coins = 270
  assert(!g.journal.craft('music'))
  assert.equal(g.s.journal.coins, 270)
  assert(!g.journal.craft('lantern'))
  assert.equal(g.s.journal.coins, 270)
  for (const id of ['mill', 'bubble', 'chime']) assert(g.journal.craft(id))
  assert.equal(g.s.journal.known.length, 3)
  assert(g.journal.craft('lantern'))
  assert.equal(g.s.journal.coins, 150)
  for (const name of species.slice(0, 7)) g.s.journal.book[name] = { count: 1, best: 10 }
  assert(!g.journal.craft('music'))
  g.s.journal.book[species[7]] = { count: 1, best: 10 }
  assert(g.journal.craft('music'))
  assert.equal(g.s.journal.coins, 0)
  assert.equal(g.s.bag.珍珠, undefined)
  assert.equal(g.s.bag.琥珀, undefined)
  assert.deepEqual(g.s.journal.known.map((id) => handmade[id]), [
    '向日葵风车',
    '海风泡泡机',
    '松果风铃',
    '琥珀暖灯',
    '贝壳八音盒',
  ])
})

test('capsule machine gives one modest gift per local day and remembers it', () => {
  const g = setup()
  const day1 = new Date(2026, 11, 15)
  const day2 = new Date(2026, 11, 16)
  assert.deepEqual(g.journal.gacha(day1, seq([0.2, 0.5])), { name: '柚币', n: 30 })
  assert.equal(g.s.journal.coins, 30)
  assert.equal(g.journal.gacha(day1, seq([0.2, 0.5])), null)
  assert.equal(g.s.journal.coins, 30)
  assert.deepEqual(g.journal.gacha(day2, seq([0.05, 0.5])), { name: '琥珀', n: 1 })
  assert.deepEqual(g.journal.gacha(new Date(2026, 11, 17), seq([0.8, 0, 0.6])), { name: '苹果', n: 3 })
  assert.equal(g.s.bag.苹果, 3)
  assert.equal(g.restore().journal.gachaDay, 20261217)
})

test('bait bucket widens the perfect window and raises rare odds', () => {
  const rareNames = new Set(['锦鲤', '鳜鱼'])
  assert.equal(catchFish(false, 1100, () => 0.5).perfect, false)
  assert.equal(catchFish(false, 1100, () => 0.5, true).perfect, true)
  assert.equal(catchFish(false, 1250, () => 0.5, true).perfect, false)
  assert(!rareNames.has(catchFish(false, 200, () => 0.5).name))
  assert(rareNames.has(catchFish(false, 200, () => 0.5, true).name))
  assert(!rareNames.has(catchFish(false, 2000, () => 0.25).name))
  assert(rareNames.has(catchFish(false, 2000, () => 0.25, true).name))
})

test('new handcrafted items respond with their own actions, timers and effects', () => {
  const g = setup()
  const s = g.s
  meadow(s, 10, 18, 14, 8)
  const stand = (x, z) => Object.assign(s.player, { x, z, angle: 0 })
  const press = (x, z) => {
    g.tick(10)
    g.action({ x, z })
  }

  // Bubble machine shakes and notes a burst; chime and music box play sounds.
  put(s.island, 'bubble', 11, 20)
  stand(12, 20)
  press(11, 20)
  assert.deepEqual(g.ui.shake, { x: 11, z: 20 })
  assert.match(g.ui.toast, /泡泡/)

  put(s.island, 'chime', 12, 20)
  stand(11, 20)
  press(12, 20)
  assert.match(g.ui.toast, /风铃/)

  put(s.island, 'music', 11, 20)
  stand(12, 20)
  press(11, 20)
  assert.match(g.ui.toast, /音乐盒响起/)
  press(11, 20)
  assert.match(g.ui.toast, /停下来/)

  // Bait bucket starts a 60 second fishing buff that ticks down.
  put(s.island, 'bait', 11, 20)
  stand(12, 20)
  press(11, 20)
  assert.equal(g.ui.bait, 60)
  g.tick(4)
  assert(g.ui.bait > 59 && g.ui.bait < 60)

  // Nectar stand lets the net reach an insect just outside the normal range.
  const bug = g.insects[0]
  stand(20, 20)
  g.tick(10)
  Object.assign(bug, { x: 20, z: 22.5, until: 0, asleep: false })
  g.tool('net')
  g.action()
  assert.equal(bug.until, 0)
  put(s.island, 'nectar', 21, 20)
  g.tool('hand')
  press(21, 20)
  assert.equal(g.ui.nectar, 60)
  g.tick(10)
  stand(20, 20)
  Object.assign(bug, { x: 20, z: 22.5, until: 0, asleep: false })
  g.tool('net')
  g.action()
  assert(bug.until > Date.now())
  g.tick(4)
  assert(g.ui.nectar > 58 && g.ui.nectar < 60)

  // The fountain waters every growing crop within about six cells once.
  meadow(s, 10, 18, 14, 8)
  put(s.island, 'fountain', 10, 20)
  const near = put(s.island, 'wheat', 12, 21, 0, { ready: Date.now() + 40000 })
  const far = put(s.island, 'wheat', 17, 20, 0, { ready: Date.now() + 40000 })
  stand(11, 20)
  g.tool('hand')
  const before = far.ready - Date.now()
  press(10, 20)
  const left = near.ready - Date.now()
  assert(left > 5000 && left < 15000, 'remaining growth shrinks like a watering can')
  assert.equal(near.wet, true)
  assert.equal(far.wet, undefined)
  assert(far.ready - Date.now() > before - 1000)
  assert.match(g.ui.toast, /1 株/)

  // The capsule machine awards once today, then explains itself.
  put(s.island, 'gacha', 14, 23)
  stand(15, 23)
  press(14, 23)
  assert.match(g.ui.toast, /扭蛋机掉出了/)
  const today = new Date()
  assert.equal(
    s.journal.gachaDay,
    today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate(),
  )
  press(14, 23)
  assert.match(g.ui.toast, /今天已经扭过了/)

  // The amber lamp starts in automatic night mode, and a tap flips it.
  const hour = 75000
  s.fastForward = 0
  s.dayStart = Date.now() - 2 * hour
  put(s.island, 'lantern', 16, 22)
  stand(17, 22)
  press(16, 22)
  assert.equal(itemAt(s.island, 16, 22).lamp, true)
  assert.match(g.ui.toast, /亮起来/)
  press(16, 22)
  assert.equal(itemAt(s.island, 16, 22).lamp, false)
  assert.match(g.ui.toast, /关上/)
  delete itemAt(s.island, 16, 22).lamp
  s.dayStart = Date.now() - 11 * hour
  press(16, 22)
  assert.equal(itemAt(s.island, 16, 22).lamp, false, 'night default is lit, so one tap turns it off')
  assert.match(g.ui.toast, /关上/)
})

test('all 10 playground facilities require unlocking in 手作 before building, enforce prerequisites, and stay outdoors', () => {
  const g = setup()
  const s = g.s
  meadow(s, 12, 26, 16, 12)

  // Locked by default: 游乐园 tab is empty, empty pick cannot place anything, and forced picks are rejected.
  g.build()
  g.tab('游乐园')
  assert.deepEqual(g.choices(), {})
  assert.equal(g.ui.pick, '')
  assert.equal(g.buildAt({ x: 14, z: 28 }), false)
  assert.equal(itemAt(s.island, 14, 28), undefined)
  for (const id of Object.keys(facilities)) {
    g.ui.pick = id
    assert.equal(g.buildAt({ x: 14, z: 28 }), false, `locked facility ${id} cannot be placed`)
  }
  g.finish()
  assert.equal(g.placeCraft('sandbox'), false, 'placeCraft refuses locked facility')

  // Crafting sandbox consumes materials & coins once and unlocks it only in outdoor 游乐园 tab (not 庭院 / 客厅).
  s.bag.木材 = 5
  s.bag.黏土 = 3
  s.journal.coins = 50
  assert.equal(g.journal.craft('sandbox'), false, 'not enough coins')
  assert.equal(s.bag.木材, 5, 'failed craft is atomic')
  s.journal.coins = 60
  assert.equal(g.journal.craft('sandbox'), true)
  assert.equal(g.journal.craft('sandbox'), false, 'cannot craft twice')
  assert.equal(s.bag.木材, 1)
  assert.equal(s.bag.黏土, undefined)
  assert.equal(s.journal.coins, 0)

  g.build()
  g.tab('游乐园')
  assert.deepEqual(g.choices(), { sandbox: '海星沙坑' })
  assert.equal(g.ui.pick, 'sandbox')
  assert.equal(g.buildAt({ x: 14, z: 28 }), true)
  assert.equal(itemAt(s.island, 14, 28)?.id, 'sandbox')
  g.tab('庭院')
  assert.equal(g.choices().sandbox, undefined, 'facilities do not leak into 庭院')
  g.tab('家具', '客厅')
  assert.equal(g.choices().sandbox, undefined, 'facilities do not leak into 客厅')
  g.finish()

  // Facilities cannot be placed indoors even after unlocking; placeCraft exits indoors cleanly to outdoor 游乐园 tab.
  g.s.inside = true
  g.ui.inside = true
  g.build()
  g.ui.pick = 'sandbox'
  assert.equal(g.buildAt({ x: 2, z: 2 }), false, 'unlocked facility cannot be placed indoors')
  g.finish()
  assert.equal(g.placeCraft('sandbox'), true)
  assert.equal(g.s.inside, false, 'placeCraft exits indoors for outdoor facilities')
  assert.equal(g.ui.mode, 'build')
  assert.equal(g.ui.tab, '游乐园')
  assert.equal(g.ui.pick, 'sandbox')
  g.finish()

  // Grand attractions enforce `known` prerequisites (4 / 5 / 6) alongside material & coin costs.
  Object.assign(s.bag, { 木材: 60, 石材: 30, 铁矿石: 30, 黏土: 30, 郁金香: 10, 绣球花: 10, 琥珀: 5, 珍珠: 5, 星砂: 5 })
  s.journal.coins = 5000
  assert.equal(g.journal.craft('teacupRide'), false, 'teacupRide needs 4 learned crafts')
  assert.equal(g.journal.craft('carousel'), false, 'carousel needs 5 learned crafts')
  assert.equal(g.journal.craft('ferrisWheel'), false, 'ferrisWheel needs 6 learned crafts')

  assert(g.journal.craft('springHorse'))
  assert(g.journal.craft('seesaw'))
  assert(g.journal.craft('swing'))
  assert.equal(s.journal.known.length, 4)
  assert.equal(g.journal.craft('carousel'), false, 'carousel still needs 5 learned crafts')
  assert.equal(g.journal.craft('teacupRide'), true)
  assert.equal(s.journal.known.length, 5)
  assert.equal(g.journal.craft('ferrisWheel'), false, 'ferrisWheel still needs 6 learned crafts')
  assert.equal(g.journal.craft('carousel'), true)
  assert.equal(s.journal.known.length, 6)
  assert.equal(g.journal.craft('ferrisWheel'), true)

  // Moving an already-placed facility from an existing save still works even if its recipe is locked.
  const legacy = setup()
  meadow(legacy.s, 12, 26, 16, 12)
  put(legacy.s.island, 'slide', 14, 28)
  legacy.build()
  legacy.tab('移动')
  assert.equal(legacy.buildAt({ x: 14, z: 28 }), true, 'lifting legacy placed facility succeeds')
  assert.equal(legacy.buildAt({ x: 18, z: 28 }), true, 'putting down lifted legacy facility succeeds')
  assert.equal(itemAt(legacy.s.island, 18, 28)?.id, 'slide')
  legacy.finish()
})
