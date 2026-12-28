import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import {
  freshWorld,
  goNear,
  entry,
  ground,
  canBuild,
  extend,
  setSpace,
  itemAt,
  walkable,
  put,
  parseWorld,
  loadWorld,
  onStair,
  stairLanding,
  SAVE,
  mature,
} from '../src/game/world.js'
import {
  rooms,
  spaces,
  housePlan,
  fish,
  furniture,
  furnitureNames,
  sets,
  themes,
  displays,
  tools,
  tiles,
  bugs,
  key,
  floors,
} from '../src/game/catalog.js'
import { wallMask, wallPath } from '../src/game/walls.js'
import { outfits, currentOutfit, randomOutfit, outfitGroups, wearColors } from '../src/game/outfits.js'
import { defaultLook, randomLook } from '../src/game/look.js'

function play(storage = { setItem() {} }) {
  const s = freshWorld()
  s.sound = false
  s.look = defaultLook()
  const g = createGame(s, storage)
  g.step = (times = 1) => {
    for (let i = 0; i < times; i++) g.tick(0.05, performance.now())
  }
  return g
}
function areaFree(s, x, z, w, h) {
  for (let i = 0; i < w; i++)
    for (let j = 0; j < h; j++) {
      delete s.island.items[key(i + x, j + z)]
      s.island.ground[(z + j) * 50 + x + i] = 'grass'
    }
}

test('50 by 50 cells, no overlaps, connected entry and river crossings', () => {
  const s = freshWorld()
  assert.equal(s.island.ground.length, 2500)
  assert.equal(Object.keys(furnitureNames).length, 119)
  assert.equal(tools.length, 7)
  for (const area of [s.island, s.room]) {
    const cells = new Set()
    for (const o of Object.values(area.items))
      for (const t of tiles(o)) {
        assert(!cells.has(t.toString()), 'overlap ' + o.id + ' at ' + t)
        cells.add(t.toString())
        assert.equal(itemAt(area, ...t), o)
      }
  }
  assert(goNear(s, entry(s))?.length)
  assert(goNear(s, { x: 43, z: 24 }, 2)?.length)
  assert(!walkable(s, s.house.x, s.house.z))
  assert(!walkable(s, -1, 22))
})
test('all four original crossings run from bank to bank without a detour', () => {
  const g = play()
  for (const [z, west, east] of [
    [9, 29, 33],
    [23, 26, 29],
    [37, 23, 26],
    [37, 33, 39],
  ]) {
    for (let x = west + 1; x < east; x++) {
      assert.equal(ground(g.s.island, x, z), 'water')
      assert.equal(itemAt(g.s.island, x, z)?.id, 'bridge')
    }
    for (let x = west; x <= east; x++) assert.equal(g.s.island.heights[z * g.s.island.w + x], 0)
    assert(walkable(g.s, west, z) && walkable(g.s, east, z))
    Object.assign(g.s.player, { x: west, z })
    const dest = { x: east, z }
    assert.deepEqual(goNear(g.s, dest), Array.from({ length: east - west }, (_, i) => ({ x: west + i + 1, z })))
    g.click(dest)
    g.step(40)
    assert.equal(g.s.player.x, east)
    assert.equal(g.s.player.z, z)
  }
})
test('only the untouched legacy pond bridge is extended and demolition survives a reload', () => {
  const old = freshWorld()
  delete old.island.waterwaysUpdated
  for (const x of [37, 38]) delete old.island.items[key(x, 37)]
  const reload = (s) => parseWorld(JSON.stringify(s))
  const fixed = reload(old)
  for (const x of [37, 38]) {
    assert(walkable(fixed, x, 37))
    delete fixed.island.items[key(x, 37)]
  }
  assert.deepEqual(reload(fixed).island.items, old.island.items)
  for (const edit of [
    (a) => delete a.items[key(35, 37)],
    (a) => put(a, 'bridge', 37, 37, 1),
    (a) => (a.ground[37 * a.w + 38] = 'grass'),
    (a) => (a.heights[37 * a.w + 37] = 1),
    (a) => put(a, 'rocks', 39, 37),
  ]) {
    const edited = structuredClone(old)
    edit(edited.island)
    assert.deepEqual(reload(edited).island.items, edited.island.items)
  }
})
test('both mouths meet sea level and only the original raised northern river is lowered', () => {
  const old = freshWorld()
  const a = old.island
  for (const z of [0, a.h - 1])
    for (let x = 0; x < a.w; x++)
      if (ground(a, x, z) === 'water') assert.equal(a.heights[z * a.w + x], 0)
  assert.equal(a.heights[11 * a.w + 31], 1)
  const expected = a.heights.slice()
  delete a.waterwaysUpdated
  for (let i = 0; i < 11 * a.w; i++) if (a.ground[i] === 'water') a.heights[i] = 1
  const reload = () => parseWorld(JSON.stringify(old)).island.heights
  assert.deepEqual(reload(), expected)
  a.heights[24] = 2
  assert.deepEqual(reload(), a.heights)
  a.heights[24] = 1
  delete a.items[key(31, 9)]
  assert.deepEqual(reload(), a.heights)
})
test('walking by tap, automated entry, room exit and keyboard movement', () => {
  const g = play()
  g.click(entry(g.s))
  g.step(170)
  assert(g.s.inside)
  g.action()
  g.step(17)
  assert(!g.s.inside)
  const prev = g.s.player.z
  g.keys.add('KeyS')
  g.step(8)
  g.keys.clear()
  assert(g.s.player.z > prev + 0.2)
})
test('tree gives fruit, three axe strikes leave a stump, shovel digs and fills', () => {
  const g = play(),
    a = g.s.island,
    t = { x: 23, z: 27 }
  put(a, 'apple', 23, 27)
  g.action(t)
  g.step(10)
  g.action(t)
  assert.equal(g.s.bag['苹果'], 3)
  g.tool('axe')
  for (let i = 0; i < 3; i++) {
    g.step(10)
    g.action(t)
  }
  assert.equal(g.s.bag['木材'], 5)
  assert.equal(itemAt(a, 23, 27).id, 'stump')
  g.tool('shovel')
  g.step(10)
  g.action(t)
  assert.equal(itemAt(a, 23, 27), undefined)
  g.step(10)
  g.action(t)
  assert.equal(itemAt(a, 23, 27).id, 'hole')
  g.step(10)
  g.action(t)
  assert.equal(itemAt(a, 23, 27), undefined)
})
test('plants grow offline, watering reduces remaining time, mature crops are harvestable', () => {
  const g = play(),
    p = { x: 23, z: 27 }
  g.seed('pumpkin')
  g.action(p)
  const crop = itemAt(g.s.island, p.x, p.z),
    time = crop.ready
  assert(time > Date.now())
  g.step(10)
  g.tool('can')
  g.action(p)
  assert(crop.wet && crop.ready < time)
  assert(mature(g.s, time + 100))
  g.step(10)
  g.tool('hand')
  g.action(p)
  assert.equal(g.s.bag['南瓜'], 1)
  assert(!itemAt(g.s.island, p.x, p.z))
})
test('seedlings only sow on dirt or black soil', () => {
  const g = play(),
    s = g.s,
    a = s.island
  g.seed('pumpkin')
  for (const [x, z, soil] of [
    [24, 27, 'grass'],
    [22, 27, 'sand'],
  ]) {
    delete a.items[key(x, z)]
    a.ground[z * 50 + x] = soil
    g.action({ x, z })
    assert.equal(itemAt(a, x, z), undefined)
    assert.match(g.ui.toast, /泥土/)
    g.step(10)
  }
  // A hole on grass is still not soil.
  delete a.items[key(24, 27)]
  a.ground[27 * 50 + 24] = 'grass'
  put(a, 'hole', 24, 27)
  g.action({ x: 24, z: 27 })
  assert.equal(itemAt(a, 24, 27).id, 'hole')
  assert.match(g.ui.toast, /泥土/)
  g.step(10)
  g.action({ x: 23, z: 27 })
  assert.equal(itemAt(a, 23, 27).id, 'pumpkin')
  g.step(10)
  delete a.items[key(22, 27)]
  a.ground[27 * 50 + 22] = 'soil'
  g.action({ x: 22, z: 27 })
  assert.equal(itemAt(a, 22, 27).id, 'pumpkin')
  g.step(10)
  a.ground[27 * 50 + 24] = 'dirt'
  assert.equal(canBuild(s, 'tulip', 24, 27), '')
  a.ground[27 * 50 + 24] = 'grass'
  assert.match(canBuild(s, 'tulip', 24, 27), /泥土/)
  // Shovel holes follow the same rule.
  delete a.items[key(24, 27)]
  g.tool('shovel')
  g.action({ x: 24, z: 27 })
  assert.equal(itemAt(a, 24, 27), undefined)
  assert.match(g.ui.toast, /泥土/)
  g.step(10)
  a.ground[27 * 50 + 24] = 'dirt'
  g.action({ x: 24, z: 27 })
  assert.equal(itemAt(a, 24, 27).id, 'hole')
})
test('hammer yields minerals and replenishes, bug net catches nearby butterfly', () => {
  const g = play()
  const o = put(g.s.island, 'rocks', 23, 27)
  g.tool('hammer')
  for (let i = 0; i < 5; i++) {
    g.action()
    g.step(11)
  }
  assert(o.refill)
  assert.equal(
    Object.values(g.s.bag).reduce((a, b) => a + b, 0),
    4,
  )
  mature(g.s, Date.now() + 50000)
  assert(!o.refill)
  Object.assign(g.insects[0], { x: 24, z: 26 })
  g.tool('net')
  g.action()
  assert.equal(g.s.bag[bugs[0]], 1)
  assert(g.insects[0].until > Date.now())
})
test('casting is possible only by water and reeling requires a bite', () => {
  const g = play()
  g.tool('rod')
  g.action()
  assert.equal(g.ui.fishing, null)
  g.step(10)
  g.travel({ x: 26, z: 26 })
  g.action({ x: 27, z: 26 })
  assert(g.ui.fishing && !g.ui.fishing.bite)
  g.tick(0.5, g.ui.fishing.biteAt + 200)
  assert(g.ui.fishing.bite)
  g.action()
  assert(fish.some((id) => g.s.bag[id] === 1))
  assert.equal(g.ui.fishing, null)
})
test('theme tabs list each set flat, keep the rooms for the original set and place themed furniture', () => {
  const g = play()
  assert.deepEqual(
    themes.map((t) => t.name),
    ['奶油原木', ...sets.map((t) => t.name)],
  )
  for (const t of sets) {
    assert(Object.keys(t.items).length >= 8)
    assert.equal(t.short.length, 2)
    for (const id of Object.keys(t.items)) {
      assert.equal(furnitureNames[id], t.items[id])
      assert(
        !Object.values(furniture).some((room) => Object.hasOwn(room, id)),
        'themed id shadows the original set: ' + id,
      )
    }
  }
  g.build()
  g.tab('家具', '客厅')
  assert.equal(g.ui.theme, themes[0].name)
  assert.equal(g.choices().sofa, '蜜瓜沙发')
  assert(!g.choices().captainSofa)
  g.theme(sets[0].name)
  assert.deepEqual(Object.keys(g.choices()), Object.keys(sets[0].items))
  assert.equal(g.ui.pick, 'captainSofa')
  areaFree(g.s, 4, 3, 4, 5)
  assert(g.buildAt({ x: 4, z: 4 }))
  assert.equal(itemAt(g.s.island, 5, 4).id, 'captainSofa')
  assert(!walkable(g.s, 4, 4))
  g.ui.pick = 'anchorRug'
  assert(g.buildAt({ x: 6, z: 5 }))
  assert.equal(itemAt(g.s.island, 7, 6).id, 'anchorRug')
  assert(walkable(g.s, 6, 5))
  g.tab('地面')
  g.tab('家具')
  assert.equal(g.ui.theme, sets[0].name)
  g.tab('家具', '卧室')
  assert.equal(g.ui.theme, themes[0].name)
  assert.deepEqual(Object.keys(g.choices()), Object.keys(furniture.卧室))
})
test('showcases live under furniture and the courtyard splits furnishings from classical garden', () => {
  const g = play()
  g.build()
  for (const old of ['陈列', '园林', '设施']) assert(!g.categories().includes(old), old + ' is no longer a top-level tab')
  assert(g.categories().includes('游乐园'))
  g.tab('家具', '陈列')
  assert.equal(g.ui.sub, '陈列')
  assert.deepEqual(g.choices(), displays)
  g.tab('庭院')
  assert.equal(g.ui.sub, '庭院摆件')
  assert(g.choices().recycler)
  assert.equal(g.choices().pavilion, undefined)
  g.tab('庭院', '园林')
  assert(g.choices().pavilion === '听雨亭')
  assert.equal(g.choices().recycler, undefined)

  // Switching back without naming a subcategory picks a valid one for that tab.
  g.tab('家具', '陈列')
  g.tab('庭院')
  assert.equal(g.ui.sub, '庭院摆件')
  g.tab('家具')
  assert.equal(g.ui.sub, '客厅')
  assert(g.choices().sofa)
  g.finish()

  g.door()
  g.build()
  assert(g.categories().includes('家具'))
  assert(!g.categories().includes('陈列'))
  g.tab('家具', '陈列')
  assert.deepEqual(g.choices(), displays)
  g.finish()
})

test('floor brushes, wall placement, undo and removal are consistent', () => {
  const g = play(),
    p = { x: 5, z: 4 },
    k = '5,4'
  areaFree(g.s, 4, 3, 4, 4)
  g.build()
  for (const id of Object.keys(floors)) {
    g.ui.pick = id
    g.buildAt(p)
    assert.equal(ground(g.s.island, p.x, p.z), id)
  }
  g.ui.pick = 'stone'
  g.buildAt(p)
  g.tab('墙体')
  g.ui.pick = 'panel'
  g.ui.rot = 1
  g.buildAt(p)
  assert.equal(g.s.island.items[k].id, 'panel')
  assert.equal(g.s.island.items[k].rot, 1)
  assert(!walkable(g.s, 5, 4))
  g.tab('拆除')
  g.buildAt(p)
  assert(walkable(g.s, 5, 4))
  g.undo()
  assert(!walkable(g.s, 5, 4))
  g.undo()
  assert(walkable(g.s, 5, 4))
  g.undo()
  assert.equal(ground(g.s.island, 5, 4), 'water')
  assert(!walkable(g.s, 5, 4))
  g.tab('庭院')
  g.ui.pick = 'bridge'
  g.buildAt(p)
  assert(walkable(g.s, 5, 4))
})
test('cancelling build rolls back the island and room edits made during the session', () => {
  let saved
  const g = play({
      setItem(_, text) {
        saved = text
      },
    }),
    s = g.s,
    p = { x: 5, z: 4 }
  areaFree(s, 4, 3, 4, 4)
  const floor = ground(s.island, p.x, p.z)
  const islandItems = JSON.stringify(s.island.items)
  g.build()
  g.tab('地面')
  g.ui.pick = 'stone'
  assert(g.buildAt(p))
  g.tab('墙体')
  g.ui.pick = 'panel'
  assert(g.buildAt(p))
  assert.notEqual(ground(s.island, p.x, p.z), floor)
  assert(g.cancelBuild())
  assert.equal(g.ui.mode, 'walk')
  assert.equal(g.ui.undo, 0)
  assert.equal(ground(s.island, p.x, p.z), floor)
  assert.equal(JSON.stringify(s.island.items), islandItems)
  assert.equal(JSON.stringify(JSON.parse(saved).island.items), islandItems)
  assert.equal(g.cancelBuild(), false)

  g.door()
  assert(s.inside)
  const roomItems = JSON.stringify(s.room.items)
  g.build()
  g.tab('墙体')
  g.ui.pick = 'plaster'
  assert(g.buildAt({ x: 3, z: 3 }))
  assert(g.cancelBuild())
  assert.equal(JSON.stringify(s.room.items), roomItems)
})
test('moving home rejects blocked sites and preserves rooms, expansion retains partitions and furniture', () => {
  const g = play(),
    s = g.s
  areaFree(s, 3, 5, 6, 6)
  g.build(true)
  assert(!g.buildAt({ x: 0, z: 0 }))
  assert(!g.buildAt({ x: 23, z: 26 }))
  assert(g.buildAt({ x: 5, z: 6 }))
  assert.deepEqual(entry(s), { x: 5, z: 8 })
  g.door()
  g.build()
  const oldCount = Object.keys(s.room.items).length
  g.tab('墙体')
  g.ui.pick = 'plaster'
  assert(g.buildAt({ x: 3, z: 3 }))
  assert(canBuild(s, 'bed', 4, 5, 0))
  g.finish()
  for (let i = 1; i < rooms.length; i++) {
    assert(extend(s))
    assert.equal(s.room.w, rooms[i].w)
    assert.equal(s.room.h, rooms[i].h)
    assert.equal(Object.keys(s.room.items).length, oldCount + 1)
    assert(Object.values(s.room.items).some((o) => o.id === 'plaster'))
    assert(walkable(s, entry(s).x, entry(s).z))
  }
  assert(!extend(s))
})
test('interior size has three tiers and shrinking stashes then restores furniture in place', () => {
  assert.deepEqual(spaces.map((t) => t.id), ['small', 'medium', 'large'])
  assert.deepEqual(housePlan(4, 'small'), { w: 11, h: 9, loft: null })
  assert.deepEqual(housePlan(4, 'medium'), { w: 17, h: 13, loft: null })
  assert.deepEqual(housePlan(4, 'large'), { w: 22, h: 17, loft: null })
  assert.deepEqual(housePlan(5, 'small'), { w: 13, h: 10, loft: { w: 10, h: 8 } })
  assert.deepEqual(housePlan(5, 'medium'), { w: 20, h: 15, loft: { w: 15, h: 12 } })
  assert.deepEqual(housePlan(5, 'large'), { w: 26, h: 20, loft: { w: 20, h: 16 } })
  const s = freshWorld()
  for (let i = 1; i < rooms.length; i++) assert(extend(s))
  put(s.room, 'chair', 25, 19)
  put(s.room, 'stool', 13, 9) // lands on the smaller tier's doorstep
  put(s.loft, 'stool', 19, 15)
  const sortedItems = (area) => Object.values(area.items).map((o) => JSON.stringify(o)).sort()
  const original = sortedItems(s.room)
  const loftBefore = sortedItems(s.loft)
  assert(setSpace(s, 'small'))
  assert.deepEqual([s.room.w, s.room.h], [13, 10])
  assert.deepEqual([s.loft.w, s.loft.h], [10, 8])
  assert.equal(s.house.space, 'small')
  assert.equal(s.house.stash.room.length, 2)
  assert.equal(s.house.stash.loft.length, 1)
  assert.equal(itemAt(s.room, 25, 19), undefined)
  assert.equal(itemAt(s.room, Math.floor(s.room.w / 2), s.room.h - 1), undefined, 'the doorstep stays clear after shrinking')
  assert(!setSpace(s, 'huge'))
  assert(!setSpace(s, 'small'))
  assert(setSpace(s, 'medium'))
  assert.deepEqual([s.room.w, s.room.h], [20, 15])
  assert.equal(s.house.stash.room.length, 1)
  assert(setSpace(s, 'large'))
  assert.deepEqual(sortedItems(s.room), original)
  assert.deepEqual(sortedItems(s.loft), loftBefore)
  assert.deepEqual(s.house.stash, { room: [], loft: [] })
})
test('expanding under a smaller tier follows that tier and keeps the stash reversible', () => {
  const s = freshWorld()
  assert(setSpace(s, 'small'))
  for (let i = 1; i < rooms.length; i++) {
    assert(extend(s))
    const plan = housePlan(i, 'small')
    assert.deepEqual([s.room.w, s.room.h], [plan.w, plan.h])
    assert.equal(!!s.loft, !!plan.loft)
    if (plan.loft) assert.deepEqual([s.loft.w, s.loft.h], [plan.loft.w, plan.loft.h])
  }
  put(s.room, 'chair', 12, 8)
  assert(setSpace(s, 'medium'))
  assert.deepEqual([s.room.w, s.room.h], [20, 15])
  assert.equal(itemAt(s.room, 16, 8)?.id, 'chair')
  assert(setSpace(s, 'large'))
  assert.deepEqual([s.room.w, s.room.h], [26, 20])
  assert.equal(itemAt(s.room, 19, 8)?.id, 'chair')
})
test('the house panel switches tiers, keeps the player inside, and saves the choice', () => {
  const data = new Map()
  const storage = { setItem: (k, v) => data.set(k, v), getItem: (k) => data.get(k) }
  const g = play(storage)
  const s = g.s
  g.freeHousing()
  for (let i = 1; i < rooms.length; i++) assert(g.expand())
  g.door()
  assert(s.inside)
  s.player.x = 25
  s.player.z = 19
  assert(g.setSpace('small'))
  assert.equal(s.house.space, 'small')
  assert.deepEqual([s.room.w, s.room.h], [13, 10])
  assert.deepEqual([s.loft.w, s.loft.h], [10, 8])
  assert(walkable(s, Math.round(s.player.x), Math.round(s.player.z)), 'player is moved to a walkable cell')
  assert(!g.setSpace('huge'))
  g.save(true)
  const back = parseWorld(data.get(SAVE))
  assert.equal(back.house.space, 'small')
  assert.deepEqual([back.room.w, back.room.h], [13, 10])
  assert.deepEqual([back.loft.w, back.loft.h], [10, 8])
  // Legacy saves without the tier default to the original full footprint.
  const legacy = freshWorld()
  delete legacy.house.space
  delete legacy.house.stash
  const normalized = parseWorld(JSON.stringify(legacy))
  assert.equal(normalized.house.space, 'large')
  assert.deepEqual(normalized.house.stash, { room: [], loft: [] })
})
test('saving and restoring a custom look and placed objects', () => {
  const data = new Map()
  const storage = { setItem: (k, v) => data.set(k, v), getItem: (k) => data.get(k) }
  const g = play(storage)
  g.s.look.extra = 'hat'
  g.s.bag['石材'] = 8
  g.save(true)
  assert(data.has(SAVE))
  const after = loadWorld(storage)
  assert.equal(after.look.extra, 'hat')
  assert.equal(after.bag['石材'], 8)
  assert.equal(Object.keys(after.room.items).length, Object.keys(g.s.room.items).length)
})

test('moving an existing sofa by its second tile preserves it through rotation and undo', () => {
  const g = play()
  g.door()
  g.build()
  g.tab('移动')
  const count = Object.keys(g.s.room.items).length
  assert(g.buildAt({ x: 0, z: 4 }))
  assert.equal(g.ui.lifted.id, 'sofa')
  g.ui.rot = 2
  assert(!g.buildAt({ x: 0, z: 0 }))
  assert(g.buildAt({ x: 0, z: 3 }))
  assert.equal(itemAt(g.s.room, 1, 3).id, 'sofa')
  assert.equal(Object.keys(g.s.room.items).length, count)
  g.undo()
  assert.equal(itemAt(g.s.room, 0, 4).id, 'sofa')
  assert(!itemAt(g.s.room, 1, 3))
})

test('retired paintings keep source data and positions, with usable floors and walls after a second save', () => {
  const s = freshWorld()
  const images = { blue: Array(144).fill('#55aaee'), photo: 'data:image/png;base64,dGVzdA==' }
  s.designs = images
  s.lastDesign = 'blue'
  for (const a of [s.room, s.island]) {
    a.patterns = { '2,1': 'blue' }
    a.ground[a.w + 2] = 'art'
    put(a, 'wallart', 1, 1, 3, { design: 'photo' })
  }
  let raw = JSON.stringify(s)
  const storage = {
    getItem: () => raw,
    setItem: (key, value) => {
      raw = value
    },
  }
  const updated = loadWorld(storage)
  assert.equal(ground(updated.island, 2, 1), 'grass')
  assert.equal(ground(updated.room, 2, 1), 'oak')
  assert.equal(updated.designs, undefined)
  assert.equal(updated.lastDesign, undefined)
  assert.deepEqual(updated.retiredArtwork.images, images)
  for (const area of ['island', 'room']) {
    assert.equal(updated[area].patterns, undefined)
    assert.deepEqual(updated[area].items['1,1'], { id: 'plaster', x: 1, z: 1, rot: 3 })
    assert.deepEqual(updated.retiredArtwork[area], { tiles: { '2,1': 'blue' }, walls: { '1,1': 'photo' } })
  }
  const game = createGame(updated, storage)
  game.build()
  assert(!game.choices().art)
  game.tab('墙体')
  assert(!game.choices().wallart)
  game.save(true)
  assert.deepEqual(loadWorld(storage).retiredArtwork, updated.retiredArtwork)
})

test('fences form corners, tees and crosses on the same level, reconnect on move, erase and undo', () => {
  const g = play()
  areaFree(g.s, 3, 2, 6, 6)
  g.build()
  g.tab('墙体')
  const center = () => g.s.island.items['5,4']
  const mask = () => wallMask(g.s.island, center())
  for (const [x, z, id, bits] of [
    [5, 4, 'fence', 0],
    [4, 4, 'rails', 1],
    [5, 5, 'hedge', 9],
    [6, 4, 'stonewall', 11],
    [5, 3, 'fence', 15],
  ]) {
    g.ui.pick = id
    assert(g.buildAt({ x, z }))
    assert.equal(mask(), bits)
  }
  g.tab('移动')
  g.buildAt({ x: 5, z: 3 })
  assert.equal(wallMask(g.s.island, center(), g.ui.lifted), 11)
  assert(g.buildAt({ x: 7, z: 3 }))
  assert.equal(mask(), 11)
  g.tab('拆除')
  assert(g.buildAt({ x: 6, z: 4 }))
  assert.equal(mask(), 9)
  g.undo()
  assert.equal(mask(), 11)
  g.undo()
  assert.equal(mask(), 15)
  g.tab('地形')
  g.ui.pick = 'raise'
  assert(g.buildAt({ x: 5, z: 5 }))
  assert.equal(mask(), 7)
  g.undo()
  assert.equal(mask(), 15)
})

test('indoor walls join in both directions without joining fences or diagonals', () => {
  const room = freshWorld().room
  room.items = {}
  const o = put(room, 'plaster', 2, 2, 1)
  put(room, 'rails', 2, 1)
  put(room, 'panel', 1, 1)
  assert.equal(wallMask(room, o), 0)
  put(room, 'panel', 2, 3)
  put(room, 'screen', 3, 2)
  assert.equal(wallMask(room, o), 10)
  assert.equal(wallMask(room, room.items['2,3']), 4)
  assert.equal(wallMask(room, room.items['3,2']), 1)
  assert.equal(o.rot, 1)
})

test('fast diagonal strokes include every orthogonal step and one undo rolls back the entire wall', () => {
  const g = play()
  areaFree(g.s, 3, 2, 6, 6)
  g.build()
  g.tab('墙体')
  const start = { x: 7, z: 2 },
    end = { x: 3, z: 5 }
  let last = start
  assert(g.buildAt(start))
  g.stroke(true)
  for (const next of wallPath(start, end)) {
    assert.equal(Math.abs(next.x - last.x) + Math.abs(next.z - last.z), 1)
    assert(g.buildAt(next))
    last = next
  }
  g.stroke(false)
  assert.deepEqual(last, end)
  assert.equal(g.ui.undo, 1)
  g.undo()
  assert.equal(g.s.island.items['7,2'], undefined)
  assert.equal(g.s.island.items['3,5'], undefined)
})

test('outfit presets use selectable pieces and colors and survive a face change', () => {
  const face = defaultLook()
  assert(Object.hasOwn(outfits, currentOutfit(face)))
  for (const [id, outfit] of Object.entries(outfits)) {
    assert(outfitGroups[0].choices[id])
    const look = { ...face, ...outfit }
    assert.equal(currentOutfit(look), id)
    assert.equal(currentOutfit(randomLook(look)), id)
    assert.notEqual(currentOutfit(randomOutfit(look)), id)
    for (const part of outfitGroups.slice(1)) {
      assert(part.choices[outfit[part.id]])
      assert(wearColors[part.color].includes(outfit[part.color]))
    }
  }
  assert.equal(currentOutfit({ ...face, bag: 'frog' }), undefined)
})

test('a closet can be used from either occupied cell indoors', () => {
  const g = play()
  g.door()
  g.s.room.items = {}
  put(g.s.room, 'closet', 2, 1)
  Object.assign(g.s.player, { x: 3, z: 2, angle: Math.PI })
  g.step(4)
  g.action()
  assert.equal(g.ui.panel, 'wardrobe')
  g.panel()
  g.click({ x: 2, z: 1 })
  assert.equal(g.ui.panel, 'wardrobe')
})

test('stairs can be lifted, rotated, placed, undone and saved from the indoor move tab', () => {
  const data = new Map()
  const storage = { setItem: (k, v) => data.set(k, v), getItem: (k) => data.get(k) }
  const g = play(storage),
    { s, ui } = g
  g.freeHousing()
  while (g.expand()) {}
  g.door()
  s.room.items = {}
  s.loft.items = {}
  assert(s.inside)
  assert(onStair(s, 1, s.room.h - 3))
  assert.deepEqual(stairLanding(s), { x: 2, z: s.room.h - 1 })
  g.build()
  g.tab('移动')
  assert(g.buildAt({ x: 2, z: s.room.h - 1 }))
  assert.equal(ui.lifted?.id, 'stairs')
  assert.equal(ui.pick, 'stairs')
  assert.deepEqual(ui.target, { x: 1, z: s.room.h - 3 })
  // A stool on the target footprint blocks the move until the stairs turn.
  put(s.room, 'stool', 4, 6)
  assert(!g.buildAt({ x: 4, z: 4 }))
  assert.match(ui.toast, /已经有东西/)
  // The front doorstep stays clear.
  assert(!g.buildAt({ x: Math.floor(s.room.w / 2), z: s.room.h - 3 }))
  assert.match(ui.toast, /家门口/)
  ui.rot = 1
  Object.assign(s.player, { x: 4, z: 4 })
  assert(!g.buildAt({ x: 4, z: 4 }))
  assert.match(ui.toast, /自己/)
  Object.assign(s.player, { x: 2, z: s.room.h - 1 })
  assert(g.buildAt({ x: 4, z: 4 }))
  assert.deepEqual(s.room.stairs, { x: 4, z: 4, rot: 1 })
  assert.equal(ui.lifted, null)
  assert.deepEqual(stairLanding(s), { x: 6, z: 4 })
  assert(onStair(s, 4, 4) && onStair(s, 5, 5))
  assert(onStair(s, 6, 4, true) && !onStair(s, 6, 4))
  assert(!walkable(s, 4, 4) && walkable(s, 6, 4))
  assert.notEqual(canBuild(s, 'stool', 4, 4), '')
  g.undo()
  assert.equal(s.room.stairs, undefined)
  assert.deepEqual(stairLanding(s), { x: 2, z: s.room.h - 1 })
  assert(g.buildAt({ x: 1, z: s.room.h - 3 }))
  assert.equal(ui.lifted?.id, 'stairs')
  ui.rot = 1
  Object.assign(s.player, { x: 2, z: s.room.h - 1 })
  assert(g.buildAt({ x: 4, z: 4 }))
  g.finish()
  const saved = parseWorld(data.get(SAVE))
  assert.deepEqual(saved.room.stairs, { x: 4, z: 4, rot: 1 })
  assert.equal(saved.loft.stairs, undefined)
  // The rotated stairs still climb west from their east landing.
  Object.assign(s.player, { x: 6, z: 4, angle: 0 })
  g.keys.add('KeyA')
  g.step(12)
  g.keys.clear()
  assert.equal(s.upstairs, true)
  g.step(5)
  g.keys.add('KeyW')
  g.step(12)
  g.keys.clear()
  assert.equal(s.upstairs, false)
  assert.deepEqual([Math.round(s.player.x), Math.round(s.player.z)], [6, 4])
})

test('custom stairs follow size changes, stash what they cover, and stay separate per floor', () => {
  const g = play(),
    { s, ui } = g
  g.freeHousing()
  while (g.expand()) {}
  g.door()
  s.room.items = {}
  s.loft.items = {}
  g.build()
  g.tab('移动')
  assert(g.buildAt({ x: 1, z: s.room.h - 3 }))
  assert(g.buildAt({ x: s.room.w - 2, z: s.room.h - 3 }))
  assert.deepEqual(s.room.stairs, { x: s.room.w - 2, z: s.room.h - 3, rot: 0 })
  g.finish()
  put(s.room, 'stool', 19, 8)
  assert(g.setSpace('small'))
  assert.deepEqual([s.room.w, s.room.h], [13, 10])
  assert.deepEqual(s.room.stairs, { x: 11, z: 7, rot: 0 })
  assert(onStair(s, 11, 7) && onStair(s, 12, 9, true))
  assert.equal(s.house.stash.room.length, 1)
  assert(g.setSpace('large'))
  assert.deepEqual([s.room.w, s.room.h], [26, 20])
  assert.deepEqual(s.room.stairs, { x: 18, z: 7, rot: 0 })
  assert.equal(itemAt(s.room, 19, 8), undefined)
  assert.equal(s.house.stash.room.length, 1)
  // Upstairs keeps its own staircase position.
  assert(g.stairs())
  assert.equal(s.upstairs, true)
  g.build()
  g.tab('移动')
  assert(g.buildAt({ x: 1, z: s.loft.h - 3 }))
  ui.rot = 2
  assert(g.buildAt({ x: 2, z: 1 }))
  assert.deepEqual(s.loft.stairs, { x: 2, z: 1, rot: 2 })
  assert.deepEqual(s.room.stairs, { x: 18, z: 7, rot: 0 })
  assert.deepEqual(stairLanding(s), { x: 2, z: 1 })
  g.finish()
  const saved = parseWorld(JSON.stringify(s))
  assert.deepEqual(saved.loft.stairs, { x: 2, z: 1, rot: 2 })
  assert.deepEqual(saved.room.stairs, { x: 18, z: 7, rot: 0 })
})
