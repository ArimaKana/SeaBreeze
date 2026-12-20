import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, put, itemAt, loadWorld } from '../src/game/world.js'
import { key, animalRoster, animalKinds } from '../src/game/catalog.js'
import { defaultLook } from '../src/game/look.js'
import { FRIEND, BEST, price } from '../src/game/journal.js'
import {
  TEAS,
  TREATS,
  RECIPES,
  TEA_IDS,
  TREAT_IDS,
  RECIPE_IDS,
  INITIAL_LEARNED,
  FAVORITES,
  VISITOR_FAVORITES,
  ALL_FAVORITES,
  VISITOR_TOPICS,
  VISITOR_RETURN_GIFTS,
  VISITOR_CHATS,
  RETURN_GIFTS,
  CHATS,
  SEATS,
  SEAT_HEIGHT,
  seatHeight,
  SEAT_RADIUS,
  isTeaTable,
  isStove,
  isTeaName,
  isVisitorId,
  guestProfile,
  favoriteOf,
  favoriteTopicOf,
  returnGiftOf,
  chatsOf,
  recipeIdByName,
  recipeName,
  anyFishCount,
  learnText,
  findSeats,
  comfort,
  startHeat,
  canStartParty,
  createParty,
  pickWish,
  stepParty,
  serveWish,
  TIERS,
  TIER_COINS,
  tierOf,
  settleParty,
  TOPICS,
  FAVORITE_TOPIC,
  COMBO_MS,
  CHEER_MS,
  CHEER_HEAT,
  ORDER_COINS,
  pourGrade,
  raiseCups,
  dailyOrders,
  orderText,
  orderMet,
} from '../src/game/tea.js'
import { VISITOR_ROSTER, VISITOR_MAX_AFFINITY } from '../src/game/visitors.js'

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
  state.look = defaultLook()
  const g = createGame(state, storage)
  // Keep the daily requests out of the exact coin totals below.
  state.journal.tea.orders = { day: state.journal.day, list: [], done: [] }
  g.step = (frames = 1) => {
    for (let i = 0; i < frames; i++) g.tick(0.05, performance.now())
  }
  g.saved = () => saved && JSON.parse(saved)
  g.restore = () => loadWorld(storage)
  return g
}
// Flat, empty grass away from the house and the shore.
function clear(s, x0, z0, x1, z1) {
  for (let x = x0; x <= x1; x++)
    for (let z = z0; z <= z1; z++) {
      delete s.island.items[key(x, z)]
      s.island.ground[z * 50 + x] = 'grass'
      s.island.heights[z * 50 + x] = 0
    }
}
// A tea table with four seats and everything for a 7-point comfortable corner.
function garden(g) {
  const s = g.s
  clear(s, 8, 8, 20, 20)
  const table = put(s.island, 'teaTable', 14, 14)
  put(s.island, 'cushion', 13, 14)
  put(s.island, 'cushion', 16, 14)
  put(s.island, 'stool', 14, 15)
  put(s.island, 'stool', 15, 15)
  put(s.island, 'pot', 12, 13)
  put(s.island, 'pot', 16, 12)
  put(s.island, 'lamp', 13, 12)
  put(s.island, 'chime', 11, 14)
  return table
}
const summary = (guests = [], extra = {}) => ({
  tea: 'daisy',
  treats: ['applePie', 'carrotCake'],
  comfort: 4,
  heat: 40,
  tier: 1,
  tierName: TIERS[1],
  coins: 10,
  season: '春',
  day: 1,
  guests,
  ...extra,
})

test('tea recipes, seasonal teas, treats and animal tastes are complete', () => {
  assert.equal(TEA_IDS.length, 12)
  assert.equal(TREAT_IDS.length, 10)
  assert.equal(RECIPE_IDS.length, 22)
  assert.equal(new Set(RECIPE_IDS.map(recipeName)).size, 22)
  assert.deepEqual([...INITIAL_LEARNED].sort(), ['applePie', 'carrotCake', 'daisy', 'peach'])
  assert.equal(Object.keys(FAVORITES).length, animalRoster.length)
  for (const a of animalRoster) {
    const fav = FAVORITES[a.id]
    assert(fav && TEAS[fav.tea] && TREATS[fav.treat], a.id + ' has a tea and a treat')
    assert(CHATS[a.kind]?.length, a.kind + ' has chat lines')
    assert(TOPICS[FAVORITE_TOPIC[a.kind]], a.kind + ' has a favourite topic')
  }
  assert.deepEqual(Object.keys(RETURN_GIFTS).sort(), Object.keys(animalKinds).sort())
  for (const id of RECIPE_IDS) assert(learnText(id), id + ' explains how to unlock')
  // Every ingredient has a price, so it can be found or grown on the island.
  for (const id of RECIPE_IDS) for (const name of Object.keys(RECIPES[id].cost)) assert(price(name) > 0, name)
  for (const season of ['spring', 'summer', 'autumn', 'winter']) assert.equal(TEAS[season].season, { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }[season])
  assert.equal(recipeIdByName('雏菊清茶'), 'daisy')
  assert(isTeaName('苹果派') && isTeaName('夏·海风冰茶') && !isTeaName('苹果') && !isTeaName('木材'))
  for (const id of ['cushion', 'stool', 'chair', 'bench']) assert(SEATS[id] > 0)
  // Every seat has a surface height so guests do not sit inside tall stools.
  for (const id of Object.keys(SEATS)) assert(seatHeight(id) > 0, id + ' has a seat height')
  assert.equal(seatHeight('stool'), SEAT_HEIGHT.stool)
  assert.equal(seatHeight('unknown'), 0)
  assert(isTeaTable('teaTable') && isTeaTable('tea') && isStove('teaStove'))
  assert.equal(anyFishCount({ 鲫鱼: 2, 锦鲤: 1, 木材: 4 }), 3)
})

test('seats stay near the table, comfort checks the corner and heat counts hour and season', () => {
  const g = setup()
  const s = g.s
  clear(s, 8, 8, 20, 20)
  const table = put(s.island, 'teaTable', 14, 14)
  assert.equal(findSeats(s, table).length, 0)
  put(s.island, 'cushion', 13, 14)
  put(s.island, 'cushion', 18, 14)
  const bench = put(s.island, 'bench', 12, 15)
  assert(bench)
  let seats = findSeats(s, table)
  assert.equal(seats.length, 3)
  assert.deepEqual([seats[0].x, seats[0].z], [13, 14])
  assert(seats.every((p) => Math.hypot(p.x - 14.5, p.z - 14) <= SEAT_RADIUS + 1))
  assert(seats.some((p) => p.seat === 'bench' && p.x === 12 && p.z === 15))
  // Hidden seats lose their walkable neighbour check, but plain grass is enough.
  put(s.island, 'stool', 14, 15)
  assert.equal(findSeats(s, table).length, 4)
  put(s.island, 'cushion', 16, 14)
  assert.equal(comfort(s, table).total, 1) // two cushions count as 听雨茶寮 style
  table.tea = 'daisy'
  table.treats = ['applePie', 'carrotCake', 'peachTart']
  put(s.island, 'pot', 12, 13)
  put(s.island, 'pot', 16, 12)
  put(s.island, 'lamp', 13, 12)
  put(s.island, 'chime', 11, 14)
  const c = comfort(s, table)
  assert.equal(c.total, 7)
  assert(c.items.every((i) => i.ok))
  assert.equal(c.music, true)
  table.treats = ['applePie']
  assert.equal(comfort(s, table).total, 5)
  assert.equal(comfort(s, table).items.find((i) => i.key === 'treat2').ok, false)

  assert.deepEqual(startHeat(7, 'daisy', 15, '春'), { base: 21, afternoon: 6, seasonal: 0, total: 27 })
  assert.deepEqual(startHeat(7, 'spring', 15, '春'), { base: 21, afternoon: 6, seasonal: 6, total: 33 })
  assert.equal(startHeat(7, 'spring', 17, '春').total, 27)
  assert.equal(startHeat(7, 'spring', 13, '夏').total, 21)
  assert.equal(startHeat(7, 'summer', 14, '夏').total, 33)
})

test('starting a tea party validates the table, the spread, the guests and the seats', () => {
  const g = setup()
  const s = g.s
  clear(s, 8, 8, 20, 20)
  const table = put(s.island, 'teaTable', 14, 14)
  assert.equal(canStartParty(s, null, []), '先摆一张矮茶桌或茶具桌')
  assert.equal(canStartParty(s, table, ['rabbit-white', 'bird-blue']), '先煮一壶茶放上桌')
  table.tea = 'daisy'
  assert.equal(canStartParty(s, table, ['rabbit-white', 'bird-blue']), '还要再摆 1 款点心')
  table.treats = ['applePie', 'carrotCake']
  assert.equal(canStartParty(s, table, ['rabbit-white']), '至少邀请 2 位朋友')
  assert.equal(canStartParty(s, table, ['rabbit-white', 'rabbit-white']), '有重复的客人')
  assert.equal(canStartParty(s, table, ['rabbit-white', 'bird-blue']), '白兔还不够熟悉（至少 1 颗心）')
  s.journal.friends['rabbit-white'] = 1
  s.journal.friends['bird-blue'] = 1
  assert.equal(canStartParty(s, table, ['rabbit-white', 'bird-blue']), '座位不够：邀请 2 位需要 2 个座位')
  put(s.island, 'cushion', 13, 14)
  put(s.island, 'cushion', 16, 14)
  assert.equal(canStartParty(s, table, ['rabbit-white', 'bird-blue']), '')
  put(s.island, 'stool', 14, 15)
  put(s.island, 'stool', 15, 15)
  assert.equal(canStartParty(s, table, ['rabbit-white', 'bird-blue']), '')
  for (const a of animalRoster.slice(0, 4)) s.journal.friends[a.id] = 1
  assert.equal(canStartParty(s, table, animalRoster.slice(0, 4).map((a) => a.id)), '')
  assert.equal(canStartParty(s, table, animalRoster.slice(0, 5).map((a) => a.id)), '最多邀请 4 位朋友')
})

test('brewing spends ingredients, seasonal teas stay seasonal and fish cookies use the cheapest fish', () => {
  const g = setup()
  const { s, journal } = g
  const t = s.journal.tea
  assert.equal(journal.availableTea('daisy', '春'), true)
  assert.equal(journal.availableTea('citrus', '春'), false)
  assert.equal(journal.availableTea('spring', '春'), true)
  assert.equal(journal.availableTea('spring', '夏'), false)
  assert.deepEqual(journal.availableTea('carrotCake', '冬'), true)

  Object.assign(s.bag, { 白雏菊: 2 })
  assert(journal.affordableTea('daisy'))
  assert(journal.brew('daisy', '春'))
  assert.equal(s.bag['雏菊清茶'], 1)
  assert.equal(s.bag['白雏菊'], undefined)
  assert(t.made.includes('daisy'))
  assert(!journal.brew('daisy', '春'))

  // Seasonal tea never enters `learned` and only brews in its own season.
  Object.assign(s.bag, { 白雏菊: 2, 蜜桃: 1 })
  assert(!journal.brew('spring', '夏'))
  assert(journal.brew('spring', '春'))
  assert.equal(s.bag['春·花信茶'], 1)
  assert(!journal.availableTea('spring', '夏'))
  assert(!t.learned.includes('spring'))

  // Locked recipes refuse even with all ingredients; finishing parties unlocks them.
  Object.assign(s.bag, { 柑橘: 2 })
  assert(!journal.brew('citrus', '春'))
  journal.finishTea(summary())
  assert.equal(t.parties, 1)
  assert(journal.availableTea('citrus', '春'))
  assert(journal.brew('citrus', '春'))
  assert.equal(s.bag['柑橘果茶'], 1)
  journal.finishTea(summary())
  assert(journal.availableTea('fishCookie', '春'))
  journal.finishTea(summary())
  assert(journal.availableTea('wheat', '春') && journal.availableTea('pumpkinPie', '春'))

  // Fish cookies take the cheapest fish in the bag.
  assert(price('鲫鱼') < price('锦鲤'))
  Object.assign(s.bag, { 鲫鱼: 2, 锦鲤: 1, 小麦: 2 })
  assert(journal.affordableTea('fishCookie'))
  assert(journal.brew('fishCookie', '春'))
  assert.equal(s.bag['小鱼饼干'], 1)
  assert.equal(s.bag['鲫鱼'], 1)
  assert.equal(s.bag['锦鲤'], 1)
  assert.equal(s.bag['小麦'], undefined)
  assert(t.made.includes('fishCookie'))
})

test('a tea corner opens the panel, swaps tea and treats on the table, blocks demolition and survives moving', () => {
  const g = setup()
  const s = g.s
  const table = garden(g)
  Object.assign(s.bag, { 雏菊清茶: 1, 蜜桃甜茶: 1, 苹果派: 1, 胡萝卜蛋糕: 1 })
  Object.assign(s.player, { x: 13, z: 16 })
  g.action({ x: 14, z: 14 })
  assert.equal(g.ui.panel, 'party')
  assert.equal(g.ui.partyTab, '茶席')
  g.panel()
  put(s.island, 'teaStove', 10, 14)
  Object.assign(s.player, { x: 10, z: 15 })
  g.action({ x: 10, z: 14 })
  assert.equal(g.ui.panel, 'party')
  assert.equal(g.ui.partyTab, '煮茶')
  g.panel()

  g.openParty(table)
  assert(g.placeTea('daisy'))
  assert.equal(table.tea, 'daisy')
  assert.equal(s.bag['雏菊清茶'], undefined)
  // Swapping tea puts the old pot back in the bag.
  assert(g.placeTea('peach'))
  assert.equal(table.tea, 'peach')
  assert.equal(s.bag['蜜桃甜茶'], undefined)
  assert.equal(s.bag['雏菊清茶'], 1)
  assert(g.takeTea())
  assert.equal(table.tea, undefined)
  assert.equal(s.bag['蜜桃甜茶'], 1)
  assert(g.placeTea('daisy'))
  assert(!g.placeTea('citrus'))
  assert(g.placeTreat('applePie'))
  assert(!g.placeTreat('applePie'))
  assert(g.placeTreat('carrotCake'))
  assert(!g.placeTreat('peachTart'))
  assert.equal(g.takeTreat(0), true)
  assert.equal(s.bag['苹果派'], 1)
  assert.deepEqual(table.treats, ['carrotCake'])
  assert(g.placeTreat('applePie'))
  assert.equal(table.treats.length, 2)
  g.panel()

  g.build()
  g.tab('拆除')
  assert.equal(g.problem({ x: 14, z: 14 }), '先把桌上的茶点取下来吧')
  assert(!g.buildAt({ x: 14, z: 14 }))
  assert(itemAt(s.island, 14, 14))
  // Moving the table keeps the tea and treats on it.
  g.tab('移动')
  assert(g.buildAt({ x: 14, z: 14 }))
  assert(g.ui.lifted)
  assert(g.ui.lifted.tea === 'daisy')
  assert(g.buildAt({ x: 11, z: 11 }))
  g.finish()
  const moved = itemAt(s.island, 11, 11)
  assert.equal(moved.id, 'teaTable')
  assert.equal(moved.tea, 'daisy')
  assert.deepEqual(moved.treats, ['carrotCake', 'applePie'])
  const saved = g.saved()
  assert.equal(saved.island.items['11,11'].tea, 'daisy')
  assert.deepEqual(saved.island.items['11,11'].treats, ['carrotCake', 'applePie'])

  // Taking everything back allows demolition again.
  g.panel()
  g.ui.partyRef = { area: 'island', x: 11, z: 11 }
  assert(g.takeTea())
  assert(g.takeTreat(0))
  assert(g.takeTreat(0))
  g.build()
  g.tab('拆除')
  assert.equal(g.problem({ x: 11, z: 11 }), '')
  assert(g.buildAt({ x: 11, z: 11 }))
  assert(!itemAt(s.island, 11, 11))
})

test('the tea entry finds the nearest table, guides an empty area and jumps to furniture placement', () => {
  const g = setup()
  const s = g.s
  clear(s, 8, 8, 20, 20)
  // Nothing to sit at yet: the entry still opens and explains what is missing.
  assert(g.openTea())
  assert.equal(g.ui.panel, 'party')
  assert.equal(g.ui.partyRef, null)
  assert.equal(g.partySetup(), null)
  g.panel()

  const far = put(s.island, 'teaTable', 18, 18)
  const near = put(s.island, 'teaTable', 12, 12)
  Object.assign(s.player, { x: 12, z: 14 })
  assert(g.openTea())
  assert.deepEqual(g.ui.partyRef, { area: 'island', x: 12, z: 12 })
  assert.equal(g.ui.partyTab, '茶席')
  assert.equal(g.partySetup().table, near)
  assert.notEqual(g.partySetup().table, far)
  g.panel()

  // A stove opens the tea page and uses the nearest table instead of a blank panel.
  put(s.island, 'teaStove', 11, 12)
  Object.assign(s.player, { x: 11, z: 13 })
  g.action({ x: 11, z: 12 })
  assert.equal(g.ui.panel, 'party')
  assert.equal(g.ui.partyTab, '煮茶')
  assert.equal(g.partySetup().table, near)
  g.panel()

  // The guide's buttons enter build mode with the right furniture preselected.
  assert(g.buildTea())
  assert.equal(g.ui.mode, 'build')
  assert.equal(g.ui.tab, '家具')
  assert.equal(g.ui.theme, '听雨茶寮')
  assert.equal(g.ui.pick, 'teaTable')
  g.finish()
  assert(g.buildTea('cushion'))
  assert.equal(g.ui.pick, 'cushion')
  g.finish()
})

test('wishes are served once each, favorites add extra mood and heat, and the session ends on time or when everyone is happy', () => {
  const g = setup()
  const s = g.s
  const table = garden(g)
  delete s.island.items[key(15, 15)] // three seats at different distances
  table.tea = 'daisy'
  table.treats = ['applePie', 'carrotCake']
  s.journal.friends['cat-orange'] = 1
  s.journal.friends['rabbit-white'] = 1
  const party = createParty(s, table, ['rabbit-white', 'cat-orange'], { now: 1000, hour: 15, season: '春' })
  assert.equal(party.phase, 'gather')
  assert.equal(party.heat, startHeat(6, 'daisy', 15, '春').total)
  assert.equal(party.guests.length, 2)
  assert.equal(party.guests[0].id, 'cat-orange') // outgoing guests take the seats nearer the table
  const dc = Math.hypot(party.guests[0].seat.x - party.tx, party.guests[0].seat.z - party.tz)
  const dr = Math.hypot(party.guests[1].seat.x - party.tx, party.guests[1].seat.z - party.tz)
  assert(dc < dr)
  assert.equal(party.guests[0].seat.id, 'stool')
  assert.equal(party.guests[0].lift, SEAT_HEIGHT.stool)
  assert.equal(party.guests[1].lift, SEAT_HEIGHT.cushion)
  assert(party.guests[0].lift > party.guests[1].lift)
  assert.equal(stepParty(party, 1100).length, 0) // nothing happens while guests gather

  party.phase = 'hosting'
  party.guests.forEach((guest) => (guest.nextWishAt = 0))
  let events = stepParty(party, 5000, () => 0)
  assert.equal(events.filter((e) => e.type === 'wish').length, 2)
  assert(party.guests.every((guest) => guest.wish === 'tea' && guest.wishUntil === 23000))

  const bad = serveWish(party, 'rabbit-white', 'chat', '', 5100)
  assert.equal(bad.ok, false)
  assert.equal(bad.reason, '白兔现在更想喝茶')
  // Rabbit's favorite tea and treat each trigger a bonus once.
  const heat0 = party.heat
  let res = serveWish(party, 'rabbit-white', 'tea', '', 5200)
  assert(res.ok && res.fav && !res.done && res.kind === 'tea' && res.recipe === 'daisy')
  assert.equal(res.gain, 12)
  assert.equal(party.guests.find((x) => x.id === 'rabbit-white').mood, 2)
  assert.equal(party.heat, heat0 + 12)
  const rabbit = party.guests.find((x) => x.id === 'rabbit-white')
  rabbit.wish = 'treat'
  rabbit.wishUntil = 23000
  res = serveWish(party, 'rabbit-white', 'treat', 'pumpkinPie', 5300)
  assert.equal(res.ok, false)
  assert.equal(res.reason, '桌上没有这款点心')
  res = serveWish(party, 'rabbit-white', 'treat', 'carrotCake', 5300)
  assert(res.ok && res.fav && res.done && res.mood === 3)
  assert.equal(res.gain, 13, 'a second answer in a row adds one point of rapport')
  assert.equal(serveWish(party, 'rabbit-white', 'tea', '', 5400).reason, '白兔已经心满意足啦')

  const cat = party.guests.find((x) => x.id === 'cat-orange')
  res = serveWish(party, 'cat-orange', 'tea', '', 5500)
  assert(res.ok && !res.fav && res.mood === 1 && res.gain === 10 && res.combo === 3)
  cat.wish = 'chat'
  cat.wishUntil = 23000
  res = serveWish(party, 'cat-orange', 'chat', '', 5600)
  assert(res.ok && res.kind === 'chat' && res.recipe === '' && res.mood === 2)
  cat.wish = 'tea'
  cat.wishUntil = 23000
  res = serveWish(party, 'cat-orange', 'tea', '', 5700)
  assert(res.ok && res.done && res.mood === 3)

  events = stepParty(party, 5800)
  assert.equal(events[0].type, 'ending')
  assert.equal(party.phase, 'ending')
  assert.equal(party.endingAt, 7800)
  assert.equal(stepParty(party, 7000).length, 0)
  events = stepParty(party, 7801)
  assert.equal(events[0].type, 'finish')
  const bill = settleParty(party)
  assert.equal(bill.heat, party.heat)
  assert.equal(bill.tier, tierOf(party.heat, 2))
  assert.equal(bill.coins, TIER_COINS[bill.tier])
  assert.equal(bill.tierName, TIERS[bill.tier])
  assert.equal(bill.guests.length, 2)
  assert(bill.guests.every((x) => x.mood === 3 && x.done))
  assert.equal(bill.guests.find((x) => x.id === 'rabbit-white').favored.treat, true)

  // Wishes time out without penalty, never repeat, and the party has a 240 s cap.
  assert.equal(pickWish('tea', () => 0), 'treat')
  assert.equal(pickWish('treat', () => 0), 'tea')
  assert.equal(pickWish('', () => 0.99), 'chat')
  const p2 = createParty(s, table, ['cat-orange', 'rabbit-white'], { now: 0, hour: 10, season: '春' })
  p2.phase = 'hosting'
  p2.guests.forEach((guest) => (guest.nextWishAt = 0))
  stepParty(p2, 1000, () => 0)
  const first = p2.guests[0]
  const heatBefore = p2.heat
  first.wish = 'tea'
  first.wishUntil = 500
  events = stepParty(p2, 1000)
  assert.equal(first.wish, null)
  assert.equal(first.nextWishAt, 3500)
  assert.equal(p2.heat, heatBefore)
  p2.endsAt = 2000
  events = stepParty(p2, 2001)
  assert.equal(events[0].type, 'finish')
  assert.equal(tierOf(59, 2), 1)
  assert.equal(tierOf(60, 2), 2)
  assert.equal(tierOf(109, 2), 2)
  assert.equal(tierOf(110, 2), 3)
  // Four guests need more heat for the same stars.
  assert.equal(tierOf(160, 4), 2)
  assert.equal(tierOf(190, 4), 3)
  assert.deepEqual(TIER_COINS, [0, 30, 60, 100])
})

test('pouring, guessing and picking a topic reward skill, slips break the rapport', () => {
  const g = setup()
  const s = g.s
  const table = garden(g)
  table.tea = 'apple'
  table.treats = ['applePie', 'pumpkinPie']
  for (const id of ['cat-orange', 'dog-shiba']) s.journal.friends[id] = 1
  const party = createParty(s, table, ['cat-orange', 'dog-shiba'], { now: 0, hour: 10, season: '春' })
  party.phase = 'hosting'
  const cat = party.guests.find((x) => x.id === 'cat-orange')
  const dog = party.guests.find((x) => x.id === 'dog-shiba')
  const wish = (guest, kind, want = '') => Object.assign(guest, { wish: kind, want, wishUntil: 99000, mood: 0, done: false })
  assert.equal(pourGrade(0.7), 'perfect')
  assert.equal(pourGrade(0.4), 'plain')
  assert.equal(pourGrade(1), 'spill')
  assert.equal(pourGrade(undefined), '')

  wish(cat, 'tea')
  let res = serveWish(party, 'cat-orange', 'tea', 0.7, 1000)
  assert(res.skill && !res.slip && res.gain === 12 && res.combo === 1)
  // Guests ask for their favourite when it is on the table.
  dog.nextWishAt = 0
  dog.lastWish = 'tea'
  stepParty(party, 1100, () => 0)
  assert.equal(dog.wish, 'treat')
  assert.equal(dog.want, 'pumpkinPie')
  res = serveWish(party, 'dog-shiba', 'treat', 'pumpkinPie', 2000)
  assert(res.skill && res.fav && res.gain === 17 && res.combo === 2)
  // The wrong treat still feeds the guest but ends the streak.
  wish(cat, 'treat', 'applePie')
  res = serveWish(party, 'cat-orange', 'treat', 'pumpkinPie', 3000)
  assert(res.ok && res.slip && res.mood === 1 && res.gain === 5 && res.combo === 0)
  wish(cat, 'tea')
  res = serveWish(party, 'cat-orange', 'tea', 1, 4000)
  assert(res.slip && res.gain === 5)
  wish(cat, 'chat')
  res = serveWish(party, 'cat-orange', 'chat', FAVORITE_TOPIC.cat, 5000)
  assert(res.skill && res.gain === 12 && cat.favored.topic)
  // Too long a pause starts the streak over, and so does a wish that lapses.
  wish(cat, 'chat')
  assert.equal(serveWish(party, 'cat-orange', 'chat', 'weather', 5000 + COMBO_MS + 1).combo, 1)
  wish(cat, 'tea')
  cat.wishUntil = 20000
  stepParty(party, 20001)
  assert.equal(party.combo, 0)
  assert.deepEqual(party.stats, { combo: 2, pour: 1, guess: 1, topic: 1, cheer: 0 })
})

test('everyone raises their cups once, and only while the moment lasts', () => {
  const g = setup()
  const table = garden(g)
  table.tea = 'daisy'
  table.treats = ['applePie', 'carrotCake']
  for (const id of ['cat-orange', 'dog-shiba']) g.s.journal.friends[id] = 1
  const open = () => {
    const party = createParty(g.s, table, ['cat-orange', 'dog-shiba'], { now: 0, hour: 10, season: '春' })
    party.phase = 'hosting'
    assert.equal(raiseCups(party, 10), false, 'nobody has been served yet')
    for (const guest of party.guests) guest.mood = 1
    assert(stepParty(party, 1000).some((e) => e.type === 'cheer'))
    assert(!stepParty(party, 1100).some((e) => e.type === 'cheer'))
    return party
  }
  const party = open()
  const before = party.heat
  assert.equal(raiseCups(party, 2000), true)
  assert.equal(party.heat, before + CHEER_HEAT)
  assert.equal(raiseCups(party, 2100), false)
  assert.equal(raiseCups(open(), 1000 + CHEER_MS + 1), false)
})

test('a party started from afar brings the host to the table, facing it', () => {
  const g = setup()
  const { s } = g
  const table = garden(g)
  table.tea = 'daisy'
  table.treats = ['applePie', 'carrotCake']
  for (const id of ['cat-orange', 'dog-shiba']) s.journal.friends[id] = 1
  const begin = () => {
    g.openParty(table)
    g.toggleGuest('cat-orange')
    g.toggleGuest('dog-shiba')
    assert(g.startParty())
    return { ...s.player }
  }
  const beside = { x: table.x, z: table.z + 2 }
  Object.assign(s.player, beside)
  const still = begin()
  assert.deepEqual([still.x, still.z], [beside.x, beside.z], 'a host at the table stays put')
  g.endParty()
  g.closePartyResult()
  table.tea = 'daisy'
  table.treats = ['applePie', 'carrotCake']
  Object.assign(s.player, { x: table.x + 12, z: table.z })
  const host = begin()
  assert(Math.hypot(host.x - table.x - 0.5, host.z - table.z) <= 3.2)
  assert(!g.ui.party.guests.some((x) => Math.round(x.seat.x) === host.x && Math.round(x.seat.z) === host.z))
})

test('daily tea requests stay fixed for the day and pay once each', () => {
  const g = setup()
  const { s, journal } = g
  const t = s.journal.tea
  for (let day = 20260101; day < 20260140; day++)
    for (const id of dailyOrders(day, ['daisy', 'peach', 'carrotCake'])) assert(orderText(id), id)
  delete t.orders
  const list = journal.orders()
  assert.equal(list.length, 2)
  t.learned.push('citrus')
  assert.deepEqual(journal.orders(), list, 'learning a recipe does not change the request')
  t.orders = { day: s.journal.day, list: ['tea:daisy', 'pour'], done: [] }
  const coins = s.journal.coins
  const stats = { combo: 1, pour: 1, guess: 0, topic: 0, cheer: 0 }
  let res = journal.finishTea(summary([], { coins: 0, stats }))
  assert.deepEqual(res.orders.map((o) => o.id), ['tea:daisy'])
  res = journal.finishTea(summary([], { coins: 0, stats: { ...stats, pour: 2 } }))
  assert.deepEqual(res.orders.map((o) => o.id), ['pour'])
  assert.deepEqual(journal.finishTea(summary([], { coins: 0, stats: { ...stats, pour: 2 } })).orders, [])
  assert.equal(s.journal.coins, coins + 2 * ORDER_COINS)
  assert(journal.orders().every((o) => o.done))
})

test('growing a crop teaches the tea or treat made from it', () => {
  const g = setup()
  const { journal, s } = g
  assert(!journal.availableTea('strawberryCake', '春'))
  assert.match(learnText('strawberryCake'), /收获草莓/)
  assert.deepEqual(journal.harvested('strawberry').sort(), ['strawberry', 'strawberryCake'])
  assert.deepEqual(journal.harvested('strawberry'), [])
  assert(journal.availableTea('strawberryCake', '春'))
  assert.equal(s.journal.farm.strawberry, 2)
  assert.deepEqual(journal.harvested('tulip'), [])
})

test('near guests walk to their seat while far guests follow the tea scent in', () => {
  const g = setup()
  const s = g.s
  const table = garden(g)
  Object.assign(s.bag, { 雏菊清茶: 1, 胡萝卜蛋糕: 1, 苹果派: 1 })
  s.journal.friends['rabbit-white'] = 1
  s.journal.friends['bird-blue'] = 1
  const rabbit = g.animals.find((a) => a.id === 'rabbit-white')
  const bird = g.animals.find((a) => a.id === 'bird-blue')
  Object.assign(rabbit, { x: 19, z: 17, home: { x: 19, z: 17 }, goal: null, wait: 99 })
  Object.assign(bird, { x: 8, z: 8, home: { x: 8, z: 8 }, goal: null, wait: 99 })
  g.openParty(table)
  assert(g.placeTea('daisy'))
  assert(g.placeTreat('applePie'))
  assert(g.placeTreat('carrotCake'))
  assert(g.toggleGuest('rabbit-white'))
  assert(g.toggleGuest('bird-blue'))
  const now = performance.now()
  assert(g.startParty())
  const p = g.ui.party
  const r = p.guests.find((x) => x.id === 'rabbit-white')
  const b = p.guests.find((x) => x.id === 'bird-blue')
  // The rabbit is near enough to walk over during the gather moment.
  assert(r.route && r.route.length > 0 && !r.scent && !r.arriveAt)
  // The bird is across the garden: it follows the tea's scent instead of
  // spending the gather moment walking and then popping in mid-route.
  assert(!b.route && b.scent && b.arriveAt > now && b.arriveAt <= p.gatherUntil)
})
test('serving finishes the party, writes hearts, tastes, gifts, coins, memory and unlocks atomically', () => {
  const g = setup()
  const s = g.s
  const table = garden(g)
  Object.assign(s.bag, { 雏菊清茶: 1, 胡萝卜蛋糕: 1, 苹果派: 1 })
  s.journal.friends['rabbit-white'] = 1
  s.journal.friends['bird-blue'] = 1
  g.openParty(table)
  assert(g.placeTea('daisy'))
  assert(g.placeTreat('applePie'))
  assert(g.placeTreat('carrotCake'))
  assert(g.toggleGuest('rabbit-white'))
  assert(g.toggleGuest('bird-blue'))
  assert.equal(g.toggleGuest('cat-orange'), false)
  assert.equal(g.ui.partyGuests.length, 2)
  const info = g.partySetup()
  assert.equal(info.error, '')
  assert.equal(info.comfort.total, 6)
  assert.equal(g.startParty(), true)
  assert.equal(g.ui.panel, '')
  const p = g.ui.party
  assert.equal(p.phase, 'gather')
  assert.equal(p.heat, info.heat.total)
  assert.equal(g.openParty(table), false) // cannot open a second party while one runs

  // Panel shortcuts are locked while hosting.
  g.panel('settings')
  assert.equal(g.ui.panel, '')
  g.build()
  assert.equal(g.ui.mode, 'walk')
  g.tool('rod')
  assert.equal(g.ui.tool, 'hand')
  assert.equal(g.door(), false)
  assert.equal(g.travel({ x: 5, z: 5 }), false)
  assert.equal(g.toggleView(), false)

  p.gatherUntil = performance.now() - 1
  g.step()
  assert.equal(p.phase, 'hosting')
  assert(p.guests.every((x) => x.arrived))
  assert(p.guests.every((x) => g.animals.find((a) => a.id === x.id).seated))
  // Glad to be there at first, then they calm down on their cushions.
  const seated = p.guests.map((x) => g.animals.find((a) => a.id === x.id))
  assert(seated.every((a) => a.joy > 0))
  g.step(20)
  assert(seated.every((a) => a.joy === 0 && a.seated))

  const rabbit = p.guests.find((x) => x.id === 'rabbit-white')
  const bird = p.guests.find((x) => x.id === 'bird-blue')
  const start = info.heat.total
  rabbit.wish = 'tea'
  rabbit.wishUntil = performance.now() + 18000
  // The first tap tilts the pot, the second stops it at seven tenths.
  assert(g.tapGuest('rabbit-white'))
  assert.equal(g.ui.partyPour.id, 'rabbit-white')
  assert.equal(rabbit.mood, 0)
  g.ui.partyPour.at = performance.now() - g.ui.partyPour.ms * 0.7
  assert(g.tapGuest('rabbit-white'))
  assert.equal(g.ui.partyPour, null)
  assert.equal(rabbit.mood, 2)
  assert(g.animals.find((a) => a.id === 'rabbit-white').joy > 0, 'a guest is glad of a good cup')
  assert.equal(p.heat, start + 16)
  rabbit.wish = 'treat'
  rabbit.wishUntil = performance.now() + 18000
  assert(g.tapGuest('rabbit-white'))
  assert.equal(g.ui.partyPick, 'rabbit-white')
  assert.deepEqual(g.partyOptions(), ['applePie', 'carrotCake'])
  assert(!g.partyChoose('peachTart'))
  assert(g.partyChoose('carrotCake'))
  assert.equal(g.ui.partyPick, null)
  assert.equal(rabbit.done, true)
  assert.equal(p.heat, start + 29)
  bird.wish = 'tea'
  bird.wishUntil = performance.now() + 18000
  g.serveParty('bird-blue', 'tea')
  assert.equal(bird.mood, 2)
  assert.equal(p.heat, start + 43)
  bird.wish = 'treat'
  bird.wishUntil = performance.now() + 18000
  // E opens the treat picker for the nearest guest with an open wish.
  Object.assign(s.player, { x: bird.seat.x, z: bird.seat.z + 1 })
  g.action()
  assert.equal(g.ui.partyPick, 'bird-blue')
  assert(g.serveParty('bird-blue', 'treat', 'applePie'))
  assert.equal(g.ui.partyPick, null)
  assert.equal(bird.done, true)
  assert.equal(p.heat, start + 54)

  g.step()
  assert.equal(p.phase, 'ending')
  p.endingAt = performance.now() - 1
  g.step()
  assert.equal(p.phase, 'result')
  const result = p.result
  assert.equal(result.tier, 2)
  assert.equal(result.coins, 60)
  assert.deepEqual(result.stats, { combo: 4, pour: 1, guess: 0, topic: 0, cheer: 0 })
  assert.equal(result.tierName, '热热闹闹的茶会')
  assert.equal(result.heat, start + 54)
  assert.equal(result.comfort, 6)
  assert.equal(result.newTastes.length, 3)
  assert.deepEqual(
    result.newTastes.map((x) => x.name + ':' + x.kind).sort(),
    ['小蓝鸟:tea', '白兔:tea', '白兔:treat'].sort(),
  )
  assert.deepEqual(result.newLearned, ['citrus', 'peachTart', 'apple', 'sunflowerCrisp'])
  assert.equal(result.hearts.length, 2)
  assert(result.hearts.every((h) => h.gain === 1 && h.hearts === 2 && h.became === false))
  assert.deepEqual(result.gifts, [
    { name: '胡萝卜', n: 1 },
    { name: '小麦', n: 1 },
  ])

  // The table is cleared and everything is recorded in the journal.
  assert.equal(table.tea, undefined)
  assert.equal(table.treats, undefined)
  assert.deepEqual(s.bag, { 胡萝卜: 1, 小麦: 1 })
  const j = s.journal
  assert.equal(j.friends['rabbit-white'], 2)
  assert.equal(j.friends['bird-blue'], 2)
  assert.equal(j.tea.parties, 1)
  assert.equal(j.tea.memories.length, 1)
  assert.deepEqual(j.tea.memories[0].guests.slice().sort(), ['bird-blue', 'rabbit-white'])
  assert.equal(j.tea.memories[0].tier, 2)
  assert.equal(j.tea.memories[0].tea, 'daisy')
  assert.equal(j.tea.tastes['rabbit-white'].tea, true)
  assert.equal(j.tea.tastes['rabbit-white'].treat, true)
  assert.equal(j.tea.tastes['bird-blue'].tea, true)
  assert.equal(j.tea.tastes['bird-blue'].treat, undefined)
  assert.equal(j.tea.learned.includes('citrus'), true)
  assert.equal(j.tea.learned.includes('apple'), true)
  assert.deepEqual(j.tea.made, [])
  assert.equal(j.today.tea, 1)
  assert.equal(j.coins, 60)
  assert.equal(g.journal.tastesFound(), 3)
  assert.equal(g.closePartyResult(), true)
  assert.equal(g.ui.party, null)

  // Claiming the achievement pays out once; the daily record already counts the party.
  const task = g.journal.tasks().find((x) => x.id === 'teaFirst')
  assert.equal(task.title, '茶会初主人')
  assert.equal(task.icon, 'tea')
  assert.equal(task.n, 1)
  assert.equal(task.goal, 1)
  assert.equal(g.journal.claim('teaFirst'), true)
  assert.equal(j.coins, 180)
  assert.equal(g.journal.claim('teaFirst'), false)
  for (const id of ['teaFive', 'teaStar', 'tasteAll', 'bestFriends', 'recipeAll'])
    assert(g.journal.tasks().some((x) => x.id === id && x.icon), id)

  // Reloading keeps the unlocked recipes, tastes and memory card.
  g.save(true)
  const s2 = g.restore()
  createGame(s2, { setItem() {}, getItem() {} })
  assert.equal(s2.journal.tea.parties, 1)
  assert.deepEqual(s2.journal.tea.learned.includes('citrus'), true)
  assert.deepEqual(s2.journal.tea.memories[0].guests.slice().sort(), ['bird-blue', 'rabbit-white'])
  assert.equal(s2.journal.friends['rabbit-white'], 2)
})

test('ending early awards the lowest tier and clears the table', () => {
  const g = setup()
  const s = g.s
  const table = garden(g)
  Object.assign(s.bag, { 雏菊清茶: 1, 胡萝卜蛋糕: 1, 苹果派: 1 })
  s.journal.friends['rabbit-white'] = 1
  s.journal.friends['bird-blue'] = 1
  g.openParty(table)
  g.placeTea('daisy')
  g.placeTreat('applePie')
  g.placeTreat('carrotCake')
  g.toggleGuest('rabbit-white')
  g.toggleGuest('bird-blue')
  assert(g.startParty())
  const p = g.ui.party
  p.gatherUntil = performance.now() - 1
  g.step()
  assert(g.endParty())
  assert.equal(p.phase, 'result')
  assert.equal(p.result.tier, 1)
  assert.equal(p.result.coins, 30)
  assert.equal(p.result.tierName, '暖融融的午后')
  assert.equal(table.tea, undefined)
  assert.equal(table.treats, undefined)
  assert.equal(s.journal.tea.parties, 1)
  assert.equal(s.journal.friends['rabbit-white'], 1)
  assert.deepEqual(p.result.gifts, [])
  assert.equal(g.closePartyResult(), true)
  assert.equal(g.closePartyResult(), false)
})

test('tea parties raise at most one heart per animal per day, favor mood 2 and cap friendship at BEST', () => {
  const g = setup()
  const { s, journal } = g
  const j = s.journal
  const rabbit = (mood, favored = { tea: false, treat: false }) => ({
    id: 'rabbit-white',
    name: '白兔',
    kind: 'rabbit',
    mood,
    done: mood >= 3,
    favored,
  })
  assert.equal(FRIEND, 3)
  assert.equal(BEST, 5)
  // Mood 1 is not enough for a heart.
  j.friends['rabbit-white'] = 2
  const quiet = journal.finishTea(summary([rabbit(1)]))
  assert.deepEqual(quiet.hearts, [])
  assert.equal(j.friends['rabbit-white'], 2)
  // Mood 2 gives a heart once per day and crosses into friendship at FRIEND.
  const first = journal.finishTea(summary([rabbit(2)]))
  assert.equal(first.hearts.length, 1)
  assert.equal(first.hearts[0].hearts, 3)
  assert.equal(first.hearts[0].became, true)
  assert.equal(first.hearts[0].gift, animalKinds.rabbit.gift)
  assert.equal(s.bag[animalKinds.rabbit.gift], 1)
  const again = journal.finishTea(summary([rabbit(3)]))
  assert.deepEqual(again.hearts, [])
  assert.equal(j.friends['rabbit-white'], 3)
  // A new day can add another heart up to BEST, but never beyond.
  j.day = 'another-day'
  j.tea.heartDay['rabbit-white'] = 'old-day'
  j.friends['rabbit-white'] = 4
  const up = journal.finishTea(summary([rabbit(2)]))
  assert.equal(up.hearts[0].hearts, 5)
  assert.equal(up.hearts[0].gain, 1)
  j.day = 'another-day-2'
  j.tea.heartDay['rabbit-white'] = 'old-day'
  const capped = journal.finishTea(summary([rabbit(3)]))
  assert.deepEqual(capped.hearts, [])
  assert.equal(j.friends['rabbit-white'], 5)
  // Petting stops at FRIEND while tea parties only reach BEST.
  assert.equal(journal.befriend('cat-orange', 2).hearts, 2)
  assert.equal(journal.befriend('cat-orange', 2, BEST).hearts, 4)
  assert.equal(journal.befriend('cat-orange', 9, BEST).hearts, 5)
  assert.equal(journal.befriend('cat-orange', 9, BEST).hearts, 5)
  // Return gifts come from every guest who reached mood 3.
  const gifts = journal.finishTea(
    summary([
      { id: 'rabbit-white', name: '白兔', kind: 'rabbit', mood: 3, done: true, favored: {} },
      { id: 'cat-orange', name: '橘猫', kind: 'cat', mood: 3, done: true, favored: {} },
      { id: 'dog-shiba', name: '柴犬', kind: 'dog', mood: 3, done: true, favored: {} },
    ]),
  )
  assert.deepEqual(
    gifts.gifts.map((x) => x.name).sort(),
    ['苹果', '胡萝卜', '鲫鱼'].sort(),
  )
  // Memory cards are capped at 30.
  for (let i = 0; i < 32; i++) journal.finishTea(summary([]))
  assert.equal(j.tea.memories.length, 30)
})

test('three discovered tastes unlock the apple tea and sunflower crisp', () => {
  const g = setup()
  const { s, journal } = g
  const res = journal.finishTea(
    summary([
      {
        id: 'rabbit-white',
        name: '白兔',
        kind: 'rabbit',
        mood: 2,
        done: false,
        favored: { tea: true, treat: true },
      },
      {
        id: 'bird-blue',
        name: '小蓝鸟',
        kind: 'bird',
        mood: 2,
        done: false,
        favored: { tea: true, treat: false },
      },
    ]),
  )
  assert.equal(res.newTastes.length, 3)
  assert.equal(journal.tastesFound(), 3)
  assert(res.newTastes.every((x) => x.recipeName === RECIPES[x.recipe].name))
  assert(res.newLearned.includes('apple'))
  assert(res.newLearned.includes('sunflowerCrisp'))
  assert.equal(s.journal.tea.tastes['rabbit-white'].treat, true)
  assert.equal(s.journal.tea.tastes['bird-blue'].treat, undefined)
  // Tastes are only recorded once.
  const second = journal.finishTea(
    summary([
      {
        id: 'rabbit-white',
        name: '白兔',
        kind: 'rabbit',
        mood: 2,
        done: false,
        favored: { tea: true, treat: true },
      },
    ]),
  )
  assert.deepEqual(second.newTastes, [])
  assert.equal(journal.tastesFound(), 3)
})

test('old saves gain tea fields and prepared tea and treats cannot be sold', () => {
  const state = freshWorld()
  state.journal = {
    coins: 10,
    book: {},
    known: [],
    total: {},
    claimed: [],
    free: false,
    friends: { 'cat-orange': 2 },
  }
  const g = setup(state)
  const j = g.s.journal
  assert.equal(j.friends['cat-orange'], 2)
  assert.deepEqual(j.tea.learned, ['daisy', 'peach', 'carrotCake', 'applePie'])
  assert.equal(j.tea.parties, 0)
  assert.deepEqual(j.tea.made, [])
  assert.deepEqual(j.tea.tastes, {})
  assert.deepEqual(j.tea.memories, [])
  assert.deepEqual(j.tea.heartDay, {})
  g.s.bag['雏菊清茶'] = 2
  g.s.bag['苹果派'] = 1
  g.s.bag['鲫鱼'] = 1
  assert.equal(g.journal.sell('雏菊清茶', 1), false)
  assert.equal(g.journal.sell('苹果派', 1), false)
  assert.equal(g.s.bag['雏菊清茶'], 2)
  assert.equal(g.s.bag['苹果派'], 1)
  assert.equal(g.journal.sell('鲫鱼', 1), true)
  assert.equal(g.s.journal.coins, 10 + price('鲫鱼'))
  // The tea page in the journal reads the saved state without throwing.
  const tasks = g.journal.tasks()
  assert(tasks.some((t) => t.id === 'teaFirst' && t.icon === 'tea'))
  assert.equal(g.journal.tastesFound(), 0)
})

test('seaside town visitors have complete tea tastes, topics, chats and return gifts', () => {
  assert.equal(Object.keys(VISITOR_FAVORITES).length, VISITOR_ROSTER.length)
  assert.equal(Object.keys(ALL_FAVORITES).length, animalRoster.length + VISITOR_ROSTER.length)
  for (const v of VISITOR_ROSTER) {
    assert.equal(isVisitorId(v.id), true)
    const prof = guestProfile(v.id)
    assert.equal(prof?.type, 'visitor')
    assert.equal(prof?.name, v.name)
    const fav = favoriteOf(v.id)
    assert(fav && TEAS[fav.tea] && !TEAS[fav.tea].season && TREATS[fav.treat], v.id + ' has non-seasonal favorite tea & treat')
    assert(TOPICS[VISITOR_TOPICS[v.id]], v.id + ' has a favorite topic')
    assert.equal(favoriteTopicOf(v.id), VISITOR_TOPICS[v.id])
    assert(VISITOR_RETURN_GIFTS[v.id] && price(VISITOR_RETURN_GIFTS[v.id]) > 0, v.id + ' has valid return gift')
    assert.equal(returnGiftOf({ id: v.id, type: 'visitor', kind: 'visitor' }), VISITOR_RETURN_GIFTS[v.id])
    assert(VISITOR_CHATS[v.id]?.length >= 3, v.id + ' has tea chat lines')
    assert.deepEqual(chatsOf({ id: v.id, type: 'visitor', kind: 'visitor' }), VISITOR_CHATS[v.id])
  }
})

test('visitors can be invited alone or alongside animals, walk or arrive by scent, and gain tastes, affinity, mood and return gifts', () => {
  const g = setup()
  const { s, journal } = g
  const table = garden(g)
  // Attract multiple live visitors by placing playground facilities nearby.
  put(s.island, 'carousel', 10, 10)
  put(s.island, 'swing', 18, 10)
  g.change(true)
  for (let i = 0; i < 30; i++) g.tick(1, Date.now())
  assert(g.visitors.length >= 2, 'live visitors are present on the island')

  const liveV = g.visitors.find((v) => v.id === 'momo') || g.visitors[0]
  const otherLiveV = g.visitors.find((v) => v.id !== liveV.id && v.state !== 'leaving')
  assert(liveV && otherLiveV)
  const unvisited = VISITOR_ROSTER.find(
    (p) => !g.visitors.some((v) => v.id === p.id) && !s.journal.visitors.met.includes(p.id),
  )
  assert(unvisited, 'at least one visitor has not visited yet')

  // Prepare tea & treats matching liveV's favorite tea & treat.
  const fav = favoriteOf(liveV.id)
  table.tea = fav.tea
  table.treats = [fav.treat, fav.treat === 'applePie' ? 'carrotCake' : 'applePie']
  s.journal.friends['rabbit-white'] = 1

  // Unvisited & unmet visitor cannot be invited yet; live visitor or met visitor can.
  assert.match(canStartParty(s, table, [unvisited.id, 'rabbit-white'], { visitors: g.visitors }), /还没来岛上做客/)
  assert.equal(canStartParty(s, table, [liveV.id, otherLiveV.id], { visitors: g.visitors }), '')
  assert.equal(canStartParty(s, table, [liveV.id, 'rabbit-white'], { visitors: g.visitors }), '')

  // Mark a non-island visitor as met -> invitable too!
  s.journal.visitors.met.push(unvisited.id)
  assert.equal(canStartParty(s, table, [liveV.id, unvisited.id], { visitors: g.visitors }), '')

  // Verify partyVisitors() exposes status & ordering cleanly.
  const pVisitors = g.partyVisitors()
  assert.equal(pVisitors.length, VISITOR_ROSTER.length)
  assert.equal(pVisitors.find((x) => x.id === liveV.id)?.onIsland, true)
  assert.equal(pVisitors.find((x) => x.id === liveV.id)?.invitable, true)
  assert.equal(pVisitors.find((x) => x.id === unvisited.id)?.met, true)
  assert.equal(pVisitors.find((x) => x.id === unvisited.id)?.invitable, true)

  // Place liveV near the tea table (3 tiles away) so they walk in; place otherLiveV sitting on a party stool so they get evicted!
  liveV.x = 13
  liveV.z = 18
  liveV.state = 'idle'
  liveV.activity = null
  const moodBefore = (liveV.mood = 55)
  otherLiveV.state = 'play'
  otherLiveV.activity = {
    kind: 'sit',
    area: 'island',
    x: 14,
    z: 15,
    id: 'stool',
    rot: 0,
    seatIndex: 0,
    age: 1,
    phase: 0,
    boost: 0,
    exit: { x: 14, z: 16 },
  }

  // Enable the 'visitor' daily tea order to verify it completes.
  s.journal.tea.orders = { day: s.journal.day, list: ['visitor'], done: [] }
  assert(orderText('visitor').length > 0)

  g.openParty(table)
  assert(g.toggleGuest(liveV.id))
  assert(g.toggleGuest(unvisited.id))
  assert(g.toggleGuest('rabbit-white'))
  assert.equal(g.ui.partyGuests.length, 3)
  assert.equal(g.partySetup().error, '')
  assert(g.startParty())

  const p = g.ui.party
  assert.equal(p.guests.length, 3)
  // Non-invited visitor on the party stool was evicted immediately.
  assert.equal(otherLiveV.activity, null)
  assert.equal(liveV.state, 'party')

  const gLive = p.guests.find((x) => x.id === liveV.id)
  const gMet = p.guests.find((x) => x.id === unvisited.id)
  const gAnimal = p.guests.find((x) => x.id === 'rabbit-white')
  assert.equal(gLive.type, 'visitor')
  assert.equal(gMet.type, 'visitor')
  assert.equal(gAnimal.type, 'animal')
  // Live near visitor walks over; met non-island visitor arrives by scent with temporary actor.
  assert(gLive.route && gLive.route.length > 0 && !gLive.scent)
  assert(gMet.scent && gMet.actor && !gMet.route)

  // Complete gather phase.
  p.gatherUntil = performance.now() - 1
  g.step()
  assert.equal(p.phase, 'hosting')
  assert.equal(gLive.arrived, true)
  assert.equal(liveV.seated, true)
  assert.equal(gMet.arrived, true)
  assert.equal(gMet.actor.seated, true)

  // Serve liveV favorite tea (perfect pour), favorite treat, and favorite topic.
  gLive.wish = 'tea'
  gLive.wishUntil = performance.now() + 18000
  assert(g.tapGuest(liveV.id))
  g.ui.partyPour.at = performance.now() - g.ui.partyPour.ms * 0.7
  assert(g.stopPour())
  assert.equal(gLive.favored.tea, true)
  assert.equal(gLive.mood, 2)
  assert(liveV.cheer > 0, 'delighted visitor cheers while seated')

  // Clicking a visitor guest directly opens the treat/topic picker.
  gLive.wish = 'chat'
  gLive.wishUntil = performance.now() + 18000
  g.click(gLive, 'visitor')
  assert.equal(g.ui.partyPick, liveV.id)
  assert(g.partyChoose(favoriteTopicOf(gLive)))
  assert.equal(gLive.favored.topic, true)
  assert.equal(gLive.done, true)
  assert.equal(gLive.mood, 3)

  // Serve met visitor favorite treat via serveParty.
  const metFav = favoriteOf(unvisited.id)
  gMet.wish = 'treat'
  gMet.wishUntil = performance.now() + 18000
  assert(g.serveParty(unvisited.id, 'treat', table.treats[0]))
  gMet.wish = 'chat'
  gMet.wishUntil = performance.now() + 18000
  assert(g.serveParty(unvisited.id, 'chat', 'weather'))
  assert(g.ui.toast.length > 0)

  // Serve rabbit so everyone has mood >= 1, then test cheer()!
  gAnimal.mood = 1
  g.step()
  assert(p.cheer && !p.cheer.done)
  assert(g.cheer())
  assert(liveV.cheer > 0 && gMet.actor.cheer > 0)

  // Finish the party and inspect rewards & persistence.
  assert(g.endParty())
  assert.equal(p.phase, 'result')
  const res = p.result
  assert(res.orders.some((o) => o.id === 'visitor'), 'visitor daily tea order completed')
  assert(orderMet('visitor', res))
  assert(res.newTastes.some((t) => t.animal === liveV.id && t.kind === 'tea'))
  assert(res.newTastes.some((t) => t.animal === liveV.id && t.kind === 'topic'))
  assert.equal(s.journal.tea.tastes[liveV.id].tea, true)
  assert.equal(s.journal.tea.tastes[liveV.id].topic, true)

  // Visitor affinity increased (+2 = 1 heart) in j.visitors.affinity, NOT in animal j.friends!
  assert.equal(s.journal.friends[liveV.id], undefined)
  assert.equal(s.journal.visitors.affinity[liveV.id], 2)
  assert.equal(journal.visitorAffinity(liveV.id).hearts, 1)
  assert(s.journal.visitors.met.includes(liveV.id))
  assert(res.hearts.some((h) => h.id === liveV.id && h.type === 'visitor' && h.gain === 1 && h.hearts === 1))

  // Visitor mood 3 awards return gift into bag.
  const expectedGift = VISITOR_RETURN_GIFTS[liveV.id]
  assert(res.gifts.some((x) => x.name === expectedGift), 'mood-3 visitor gave return gift')
  assert((s.bag[expectedGift] || 0) >= 1)

  // Live visitor is restored to idle outdoor state with boosted mood.
  assert.equal(liveV.state, 'idle')
  assert.equal(liveV.seated, false)
  assert(liveV.mood > moodBefore, 'attending a tea party lifts live visitor mood')
  assert.equal(gMet.actor.seated, false)

  // Memory card records both visitor and animal IDs and survives save/reload.
  const mem = s.journal.tea.memories.at(-1)
  assert(mem.guests.includes(liveV.id) && mem.guests.includes(unvisited.id) && mem.guests.includes('rabbit-white'))
  g.save(true)
  const reloaded = g.restore()
  assert.equal(reloaded.journal.visitors.affinity[liveV.id], 2)
  assert.equal(reloaded.journal.tea.tastes[liveV.id].tea, true)
  assert(reloaded.journal.tea.memories.at(-1).guests.includes(liveV.id))

  // Reaching 3 hearts with a visitor via tea party awards friendship gift and caps at VISITOR_MAX_AFFINITY.
  s.journal.visitors.affinity[liveV.id] = 4 // 2 hearts
  s.journal.day = 20261221
  const friendRes = journal.finishTea(
    summary([{ id: liveV.id, type: 'visitor', name: liveV.name, kind: 'visitor', mood: 2, done: false, favored: {} }]),
  )
  assert.equal(s.journal.visitors.affinity[liveV.id], 6)
  assert.equal(friendRes.hearts[0]?.became, true)
  assert.equal(friendRes.hearts[0]?.gift, VISITOR_RETURN_GIFTS[liveV.id])
  s.journal.visitors.affinity[liveV.id] = VISITOR_MAX_AFFINITY
  s.journal.day = 20261222
  const cappedRes = journal.finishTea(
    summary([{ id: liveV.id, type: 'visitor', name: liveV.name, kind: 'visitor', mood: 3, done: true, favored: {} }]),
  )
  assert.deepEqual(cappedRes.hearts, [])
  assert.equal(s.journal.visitors.affinity[liveV.id], VISITOR_MAX_AFFINITY)
})

test('visitors can attend indoor tea parties and live outdoor visitors restore their outdoor coordinates afterward', () => {
  const g = setup()
  const { s } = g
  put(s.island, 'carousel', 14, 28)
  g.change(true)
  const liveV = g.visitors.find((v) => v.state !== 'leaving')
  assert(liveV)
  liveV.x = 16
  liveV.z = 30
  liveV.angle = 1.2
  liveV.state = 'idle'
  liveV.activity = null

  const metOnly = VISITOR_ROSTER.find((p) => !g.visitors.some((v) => v.id === p.id))
  s.journal.visitors.met.push(metOnly.id)

  // Go indoors and set up a tea table + 2 cushions in the room.
  g.door()
  assert.equal(s.inside, true)
  s.room.items = {}
  const table = put(s.room, 'teaTable', 3, 2)
  put(s.room, 'cushion', 2, 2)
  put(s.room, 'cushion', 5, 2)
  table.tea = 'daisy'
  table.treats = ['applePie', 'carrotCake']

  g.openParty(table)
  assert(g.toggleGuest(liveV.id))
  assert(g.toggleGuest(metOnly.id))
  assert(g.startParty())
  const p = g.ui.party
  assert.equal(p.area, 'room')
  p.gatherUntil = performance.now() - 1
  g.step()
  assert.equal(p.phase, 'hosting')
  assert(p.guests.every((x) => x.arrived))
  assert.equal(liveV.seated, true)

  // Ending the indoor party restores liveV back to their saved outdoor island coordinates!
  assert(g.endParty())
  assert.equal(liveV.seated, false)
  assert.equal(liveV.state, 'idle')
  assert.equal(liveV.x, 16)
  assert.equal(liveV.z, 30)
  assert.equal(g.visitors.some((v) => v.id === metOnly.id), false, 'met-only guest does not leak into live outdoor visitors')
})
