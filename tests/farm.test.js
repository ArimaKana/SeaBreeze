import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, put, itemAt, loadWorld, mature } from '../src/game/world.js'
import { key, names, plants, passable } from '../src/game/catalog.js'
import { defaultLook } from '../src/game/look.js'
import { price, recyclable } from '../src/game/journal.js'
import {
  CROPS,
  CROP_IDS,
  COMPOST,
  BIN_SIZE,
  sprout,
  stageOf,
  growTime,
  water,
  feed,
  yieldOf,
  regrow,
  wantedOn,
  isProduce,
  binPrice,
  binCount,
} from '../src/game/farm.js'

function setup() {
  let saved
  const storage = { setItem: (_, text) => (saved = text), getItem: () => saved }
  const s = freshWorld()
  s.sound = false
  s.look = defaultLook()
  const g = createGame(s, storage)
  for (let z = 8; z < 20; z++)
    for (let x = 8; x < 20; x++) {
      delete s.island.items[key(x, z)]
      s.island.ground[z * 50 + x] = 'dirt'
      s.island.heights[z * 50 + x] = 0
    }
  g.stand = (x, z, angle = 0) => Object.assign(s.player, { x, z, angle })
  let clock = performance.now()
  g.wait = () => g.tick(1, (clock += 1000))
  g.load = () => loadWorld(storage)
  return g
}
// Let a crop finish growing without waiting for it.
const ripen = (s, o) => mature(s, o.ready + 1)

test('every crop has a name, a price, a season and can be walked through', () => {
  assert.equal(CROP_IDS.length, 9)
  for (const [id, crop] of Object.entries(CROPS)) {
    assert(plants[id], id)
    assert(price(plants[id]) > 7, id + ' has its own price')
    assert(['春', '夏', '秋', '冬'].includes(crop.season))
    assert(passable({ id }), id + ' never blocks the way')
  }
  for (const season of ['春', '夏', '秋', '冬']) assert(CROP_IDS.some((id) => CROPS[id].season === season), season)
  assert(growTime('corn', 'soil', '秋') < growTime('corn', 'dirt', '秋'))
  assert(growTime('corn', 'dirt', '秋') < growTime('corn', 'dirt', '春'))
  assert.equal(growTime('tulip', 'dirt', '春'), 35000)
  assert.equal(growTime('apple', 'dirt', '春'), 90000)
})

test('a crop grows through three stages and each one can be watered once', () => {
  const now = 1e6
  const o = { id: 'melon', ...sprout('watermelon', 'dirt', '春', now), id: 'watermelon' }
  assert.equal(o.ready - now, 75000)
  assert.equal(stageOf(o, now), 0)
  assert.equal(stageOf(o, now + 26000), 1)
  assert.equal(stageOf(o, now + 51000), 2)
  assert(water(o, now))
  assert.equal(o.ready - now, 60000)
  assert(!water(o, now + 100), 'the bed is still wet')
  const s = { island: { items: { a: o } }, inside: false, player: { x: 0, z: 0 } }
  assert(!mature(s, now + 5000))
  assert(mature(s, now + 12000), 'the next stage shows up')
  assert.equal(o.stage, 1)
  assert.equal(o.wet, undefined)
  assert(water(o, now + 12000))
  assert(mature(s, o.ready))
  assert.deepEqual(Object.keys(o), ['id'])
  // Seedlings from older saves have no stages and keep the old watering rule.
  const old = { id: 'carrot', ready: now + 30000 }
  assert(water(old, now))
  assert.equal(old.ready - now, 6400)
})

test('compost works once per harvest, adds one piece and speeds things up', () => {
  const now = 5e5
  const o = { id: 'strawberry', ...sprout('strawberry', 'dirt', '冬', now) }
  assert.equal(yieldOf(o), 2)
  assert(feed(o, now))
  assert(!feed(o, now))
  assert.equal(o.ready - now, 34000)
  assert.equal(yieldOf(o), 3)
  assert(!feed({ id: 'tulip', ready: now + 1 }, now))
  delete o.ready
  assert(regrow(o, 'dirt', '冬', now))
  assert.equal(o.ready - now, 30000)
  assert.equal(o.stage, 2)
  assert.equal(o.fed, undefined)
  assert(!regrow({ id: 'corn' }, 'dirt', '冬', now))
})

test('planting, watering, feeding and picking a strawberry bed', () => {
  const g = setup()
  const { s, ui } = g
  g.stand(12, 12)
  g.seed('strawberry')
  g.action({ x: 12, z: 13 })
  const o = itemAt(s.island, 12, 13)
  assert.equal(o.id, 'strawberry')
  assert(o.span > 0)
  g.wait()
  g.tool('can')
  g.action({ x: 12, z: 13 })
  assert(o.wet)
  g.wait()
  g.action({ x: 12, z: 13 })
  assert.match(ui.toast, /还湿着/)
  g.wait()
  s.bag[COMPOST] = 1
  g.tool('hand')
  g.wait()
  assert.equal(ui.action, '施肥')
  g.action({ x: 12, z: 13 })
  assert(o.fed)
  assert.equal(s.bag[COMPOST], undefined)
  ripen(s, o)
  g.wait()
  assert.equal(ui.action, '收获')
  g.action({ x: 12, z: 13 })
  assert.equal(s.bag['草莓'], 3)
  assert.match(ui.toast, /学会了/)
  assert.equal(itemAt(s.island, 12, 13), o, 'strawberries stay to bear again')
  assert(o.ready > Date.now() && o.stage === 2)
  assert.equal(s.journal.farm.strawberry, 1)
  assert.equal(s.journal.total.harvest, 1)
})

test('holding the action key picks or waters a whole row', () => {
  const g = setup()
  const { s, keys } = g
  for (let z = 11; z <= 16; z++) put(s.island, 'wheat', 12, z)
  g.stand(12, 10)
  keys.add('KeyE')
  g.action()
  assert.equal(s.bag['小麦'], 1)
  keys.add('KeyS')
  for (let i = 0; i < 60; i++) g.tick(0.03, performance.now())
  assert.equal(s.bag['小麦'], 6)
  keys.clear()
  g.tick(0.03, performance.now())

  // The same for watering, which never touches a wet bed twice.
  for (let z = 11; z <= 14; z++) put(s.island, 'corn', 12, z, 0, sprout('corn', 'dirt', '春'))
  g.stand(12, 10)
  g.tool('can')
  g.wait()
  keys.add('KeyE')
  g.action()
  keys.add('KeyS')
  for (let i = 0; i < 45; i++) g.tick(0.03, performance.now())
  for (let z = 11; z <= 14; z++) assert(itemAt(s.island, 12, z).wet, 'row ' + z)
})

test('crops placed from the build tray start as seedlings, flowers arrive in bloom', () => {
  const g = setup()
  const { s, ui } = g
  g.build()
  g.tab('植物')
  ui.pick = 'watermelon'
  assert(g.plantAt({ x: 10, z: 10 }))
  assert(itemAt(s.island, 10, 10).ready > Date.now())
  ui.pick = 'tulip'
  assert(g.plantAt({ x: 11, z: 10 }))
  assert.equal(itemAt(s.island, 11, 10).ready, undefined)
  g.finish()
})

test('the recycling bin is built from the garden tab, holds items and pays for them', () => {
  const g = setup()
  const { s, ui, journal } = g
  g.stand(12, 12)
  g.build()
  g.tab('庭院')
  assert.equal(g.choices().recycler, '回收箱')
  ui.pick = 'recycler'
  assert(g.buildAt({ x: 12, z: 14 }))
  g.finish()
  Object.assign(s.bag, { 草莓: 5, 木材: 3, 雏菊清茶: 1, [COMPOST]: 1 })
  g.stand(12, 13)
  g.wait()
  assert.equal(ui.action, '回收')
  g.action({ x: 12, z: 14 })
  assert.equal(ui.panel, 'bin')
  const bin = g.binItem()
  assert.equal(g.binPut('草莓', 4), 4)
  assert.equal(g.binPut('木材', 9), 3)
  assert.equal(g.binPut('雏菊清茶', 1), 0, 'tea is kept for parties')
  assert.equal(g.binPut(COMPOST, 1), 0)
  assert.equal(g.binPut('没有的东西', 1), 0)
  assert.deepEqual({ ...bin.bin }, { 草莓: 4, 木材: 3 })
  assert.equal(g.binTake('木材', 1), 1)
  assert.deepEqual([s.bag['草莓'], s.bag['木材']], [1, 1])

  // What is inside survives a reload and protects the bin from demolition.
  assert.deepEqual(g.load().island.items['12,14'].bin, { 草莓: 4, 木材: 2 })
  g.panel()
  g.build()
  g.tab('拆除')
  assert.match(g.problem({ x: 12, z: 14 }), /回收箱/)
  g.finish()

  g.action({ x: 12, z: 14 })
  const wanted = journal.wanted()
  const expected = 4 * binPrice('草莓', price, wanted) + 2 * price('木材')
  const coins = s.journal.coins
  assert.deepEqual(journal.quote(bin.bin), { count: 6, coins: expected, compost: 1 })
  assert.deepEqual(g.recycle(), { count: 6, coins: expected, compost: 1 })
  assert.equal(s.journal.coins, coins + expected)
  assert.equal(s.bag[COMPOST], 2)
  assert.equal(bin.bin, undefined)
  assert.equal(g.recycle(), null)
  assert.equal(s.journal.total.recycle, 6)
})

test('the bin has a limit, pays more for produce and doubles the item in demand', () => {
  const g = setup()
  const { s } = g
  put(s.island, 'recycler', 12, 14)
  s.bag['木材'] = BIN_SIZE + 8
  g.ui.bin = { area: 'island', x: 12, z: 14 }
  assert.equal(g.binPut('木材', BIN_SIZE + 8), BIN_SIZE)
  assert.equal(binCount(g.binItem().bin), BIN_SIZE)
  assert.equal(g.binPut('木材', 1), 0)
  assert.equal(s.bag['木材'], 8)
  assert.equal(binPrice('西瓜', price, ''), Math.round(price('西瓜') * 1.2))
  assert.equal(binPrice('西瓜', price, '西瓜'), price('西瓜') * 2)
  assert.equal(binPrice('木材', price, '西瓜'), price('木材'))
  const seen = new Set()
  for (let day = 20260101; day < 20260131; day++) seen.add(wantedOn(day))
  assert(seen.size >= 10 && [...seen].every(isProduce))
  assert(recyclable('鲫鱼') && recyclable('草莓幼苗') && !recyclable('苹果派'))
  assert.equal(names.recycler, '回收箱')
})

test('farm milestones count plants, kinds of crops and recycled items', () => {
  const g = setup()
  const { journal, s } = g
  const task = (id, daily = false) => journal.tasks().find((t) => t.id === id && t.daily === daily)
  for (const id of CROP_IDS) journal.harvested(id)
  assert.equal(task('harvest').n, 5)
  assert.equal(task('cropAll').n, CROP_IDS.length)
  assert(journal.claim('cropAll'))
  journal.recycle({ 木材: 30 })
  assert.equal(task('recycle').n, 30)
  assert(s.journal.coins > 0)
})
