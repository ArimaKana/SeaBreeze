import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CHEAT_QUERY,
  BACKDOOR_COINS,
  BACKDOOR_MATERIAL_STOCK,
  BACKDOOR_SPECIMEN_STOCK,
  BACKDOOR_TEA_STOCK,
  hasUnlockBackdoor,
  unlockAllContent,
} from '../src/game/backdoor.js'
import { createGame } from '../src/game/play.js'
import { freshWorld, loadWorld, put, SAVE } from '../src/game/world.js'
import { animalRoster, craftables, facilities, handmade, rooms, species } from '../src/game/catalog.js'
import { CROP_IDS } from '../src/game/farm.js'
import { BEST, recipes } from '../src/game/journal.js'
import { ALL_FAVORITES, RECIPES, RECIPE_IDS } from '../src/game/tea.js'
import { VISITOR_MAX_AFFINITY, VISITOR_ROSTER } from '../src/game/visitors.js'
import { connectToy, effectiveLook, packSave, unpackSave } from '../src/game/toy.js'
import { defaultLook } from '../src/game/look.js'

test('hasUnlockBackdoor matches cheat=1 cleanly and ignores unrelated URLs', () => {
  assert.equal(CHEAT_QUERY, 'cheat=1')
  const positive = [
    'https://example.com/?cheat=1',
    'https://example.com/SeaBreeze/?cheat=1',
    'https://example.com/SeaBreeze/?foo=1&cheat=1',
    'https://example.com/SeaBreeze/#cheat=1',
    'https://example.com/SeaBreeze/#?cheat=1',
    'https://example.com/SeaBreeze/#/cheat=1',
    { search: '?cheat=1', hash: '' },
    { search: '', hash: '#cheat=1' },
  ]
  for (const url of positive) {
    assert.equal(hasUnlockBackdoor(url), true, `expected match for ${JSON.stringify(url)}`)
  }

  const negative = [
    null,
    undefined,
    '',
    'https://example.com/',
    'https://example.com/?spm_id_from=123',
    'https://example.com/?cheat=0',
    'https://example.com/?cheat=false',
    'https://example.com/?cheat=2',
    'https://example.com/?cheat',
    'https://example.com/#home',
    'https://example.com/#cheat=0',
    { search: '', hash: '' },
  ]
  for (const url of negative) {
    assert.equal(hasUnlockBackdoor(url), false, `expected no match for ${JSON.stringify(url)}`)
  }
})

test('unlockAllContent unlocks house, loft, crafts, codex, animals, tea recipes, crops and bag non-destructively', async () => {
  let saved = null
  const storage = {
    getItem: () => saved,
    setItem: (_, v) => {
      saved = v
    },
  }
  const s = freshWorld()
  s.sound = false
  s.look = { ...defaultLook(), hair: 'twintails', eyes: 'cat' }
  s.bag['木材'] = 250
  s.journal = {
    coins: 120,
    book: { 锦鲤: { count: 4, best: 99.5 } },
    known: ['mill'],
    total: { fruit: 2 },
    claimed: [],
    free: false,
    friends: { 'rabbit-white': 2 },
    tea: {
      parties: 1,
      learned: ['daisy'],
      made: ['daisy'],
      tastes: {},
      memories: [{ season: '春', day: 1, tea: 'daisy', treats: ['applePie', 'carrotCake'], guests: ['rabbit-white'], tier: 2, comfort: 5, heat: 70 }],
      heartDay: {},
    },
  }
  // Place a custom island object and check it survives unlock.
  put(s.island, 'carousel', 12, 30)
  const game = createGame(s, storage)

  const res = unlockAllContent(s)
  assert.equal(res.expanded, true)
  assert.equal(s.backdoorUnlocked, true)

  // House upgraded to max level with 2nd floor loft and free housing enabled.
  assert.equal(s.house.level, rooms.length - 1)
  assert.ok(s.loft && s.loft.w === rooms.at(-1).loft.w && s.loft.h === rooms.at(-1).loft.h)
  assert.equal(s.journal.free, true)
  assert.equal(s.island.items['12,30']?.id, 'carousel')
  // Original starter bed shifted cleanly into expanded room.
  assert(Object.values(s.room.items).some((o) => o.id === 'bed'))

  // All 22 crafts (12 handmade + 10 facilities) unlocked; handmade in 庭院/客厅, facilities in outdoor 游乐园.
  assert.equal(s.journal.known.length, Object.keys(recipes).length)
  for (const id of Object.keys(craftables)) assert(s.journal.known.includes(id), `craft ${id}`)
  game.build()
  game.tab('庭院')
  for (const id of Object.keys(handmade)) assert(game.choices()[id], `garden choice ${id}`)
  for (const id of Object.keys(facilities)) assert(!game.choices()[id], `facility ${id} omitted from garden`)
  game.tab('家具', '客厅')
  for (const id of Object.keys(handmade)) assert(game.choices()[id], `living room choice ${id}`)
  for (const id of Object.keys(facilities)) assert(!game.choices()[id], `facility ${id} omitted from living room`)
  game.tab('游乐园')
  for (const id of Object.keys(facilities)) assert(game.choices()[id], `facility choice ${id}`)
  game.finish()

  // All 29 species discovered without downgrading existing personal records.
  assert.equal(Object.keys(s.journal.book).length, species.length)
  assert.equal(s.journal.book['锦鲤'].count, 4)
  assert.equal(s.journal.book['锦鲤'].best, 99.5)

  // All 15 animals at max 5 hearts (知己) with tea, treat and topic tastes discovered.
  for (const a of animalRoster) {
    assert.equal(s.journal.friends[a.id], BEST, `friend ${a.id}`)
    assert.equal(s.journal.tea.tastes[a.id]?.tea, true)
    assert.equal(s.journal.tea.tastes[a.id]?.treat, true)
    assert.equal(s.journal.tea.tastes[a.id]?.topic, true)
  }
  assert.equal(game.journal.tastesFound(), Object.keys(ALL_FAVORITES).length * 2)

  // All 9 crops harvested & all 22 tea/treat recipes (including seasonal) unlocked & brewable in any season.
  for (const id of CROP_IDS) assert(s.journal.farm[id] >= 1, `crop ${id}`)
  assert.equal(s.journal.tea.learned.length, RECIPE_IDS.length)
  assert.equal(s.journal.tea.made.length, RECIPE_IDS.length)
  for (const id of RECIPE_IDS) {
    assert.equal(game.journal.availableTea(id, '春'), true, `available in spring: ${id}`)
    assert.equal(game.journal.affordableTea(id), true, `affordable: ${id}`)
  }
  const winterBefore = s.bag['冬·暖阳麦茶']
  assert.equal(game.journal.brew('winter', '春'), true)
  assert.equal(s.bag['冬·暖阳麦茶'], winterBefore + 1)

  // All 12 seaside town visitors marked as met with max affinity and discovered tea tastes.
  assert.equal(s.journal.visitors.met.length, VISITOR_ROSTER.length)
  for (const v of VISITOR_ROSTER) {
    assert(s.journal.visitors.met.includes(v.id), `visitor ${v.id}`)
    assert.equal(s.journal.visitors.affinity[v.id], VISITOR_MAX_AFFINITY, `visitor affinity ${v.id}`)
    assert.equal(s.journal.tea.tastes[v.id]?.tea, true)
    assert.equal(s.journal.tea.tastes[v.id]?.treat, true)
    assert.equal(s.journal.tea.tastes[v.id]?.topic, true)
  }

  // Coins & bag stock preserved/topped up cleanly.
  assert(s.journal.coins >= BACKDOOR_COINS)
  assert.equal(s.bag['木材'], 250, 'higher existing stock is never reduced')
  assert(s.bag['星砂'] >= BACKDOOR_MATERIAL_STOCK)
  assert(s.bag['蓝闪蝶'] >= BACKDOOR_SPECIMEN_STOCK)
  assert(s.bag[RECIPES.strawberryCake.name] >= BACKDOOR_TEA_STOCK)
  assert.equal(s.journal.tea.memories.length, 1, 'existing memories preserved')

  // Idempotent on second invocation.
  const second = unlockAllContent(s)
  assert.equal(second.expanded, false)
  assert.equal(s.journal.known.length, Object.keys(recipes).length)
  assert.equal(s.journal.tea.learned.length, RECIPE_IDS.length)
  assert.equal(s.journal.tea.made.length, RECIPE_IDS.length)

  // Save/load roundtrip and Toy cloud packing both succeed.
  game.save(true)
  assert(saved)
  const reloaded = loadWorld(storage)
  assert.equal(reloaded.backdoorUnlocked, true)
  assert.equal(reloaded.house.level, rooms.length - 1)
  assert.ok(reloaded.loft)
  assert.equal(reloaded.journal.known.length, Object.keys(recipes).length)
  assert.equal(Object.keys(reloaded.journal.book).length, species.length)
  const packed = await packSave(saved)
  assert(Object.keys(packed).length <= 128)
  assert.equal(await unpackSave(packed), saved)
})

test('connectToy respects backdoor unlock option and runtime unlock across refresh calls', async () => {
  let stored = null
  const local = {
    getItem: () => stored,
    setItem: (_, v) => {
      stored = v
    },
  }
  const sdk = {
    isSupport: async () => true,
    getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: false } }),
  }

  // Booting with unlocked: true unlocks immediately and survives refresh().
  const unlockedToy = await connectToy(sdk, local, '', { unlocked: true })
  assert.equal(unlockedToy.user.following, true)
  assert.equal(await unlockedToy.refresh(), true)
  assert.equal(unlockedToy.user.following, true)

  // Normal boot stays locked until toy.unlock() is called.
  const normalToy = await connectToy(sdk, local)
  assert.equal(normalToy.user.following, false)
  const customLook = { ...defaultLook(), hair: 'twintails', eyes: 'cat' }
  assert.notEqual(effectiveLook(customLook, normalToy.user.following).hair, 'twintails')
  normalToy.unlock()
  assert.equal(normalToy.user.following, true)
  assert.equal(await normalToy.refresh(), true)
  assert.equal(effectiveLook(customLook, normalToy.user.following).hair, 'twintails')
  assert.equal(SAVE, 'pomelo-isle-v1')
})
