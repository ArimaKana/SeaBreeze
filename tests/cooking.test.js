import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, put, itemAt, loadWorld } from '../src/game/world.js'
import { names, furniture, isFish } from '../src/game/catalog.js'
import {
  DISHES,
  DISH_IDS,
  DISH_LIST,
  DISH_SURFACES,
  cookable,
  dishByName,
  dishIdByName,
  dishPrice,
  findDish,
  isCookIngredient,
  isDishName,
  isDishSurface,
  isDishSurfaceId,
  surfaceSpec,
} from '../src/game/cooking.js'
import {
  isFireItem,
  isCookStation,
  hasGenericInteraction,
  isClickInteractive,
  interactionLabel,
} from '../src/game/interactions.js'
import { price, recyclable } from '../src/game/journal.js'
import { RECIPES, isTeaName } from '../src/game/tea.js'
import { VISITOR_ROSTER, isFavoriteGift } from '../src/game/visitors.js'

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

test('oven is renamed to a stove cooking station and dish surfaces are labelled', () => {
  assert.equal(names.oven, '灶台')
  assert.equal(furniture['餐厨'].oven, '灶台')
  assert.equal(isFireItem('oven'), false)
  assert.equal(isCookStation('oven'), true)
  assert.equal(interactionLabel({ id: 'oven' }), '烹饪')
  assert(hasGenericInteraction({ id: 'oven' }))
  assert(isClickInteractive({ id: 'oven' }))
  assert.equal(interactionLabel({ id: 'fire' }), '熄火')

  for (const id of Object.keys(DISH_SURFACES)) {
    assert(names[id], `${id} has a display name`)
    assert(isDishSurfaceId(id), `${id} is a dish surface`)
    assert(isDishSurface({ id }), `${id} object is a dish surface`)
    assert.equal(interactionLabel({ id }), '摆盘', `${id} is labelled for dishes`)
    assert(hasGenericInteraction({ id }), `${id} stays interactive`)
  }
  assert.equal(isDishSurfaceId('closet'), false)
  assert.equal(surfaceSpec('table').slots.length, 4)
  for (const [id, spec] of Object.entries(DISH_SURFACES)) {
    assert(spec.y > 0, `${id} has a surface height`)
    assert(spec.slots.length >= 1, `${id} has slots`)
    assert(Number.isFinite(spec.slots[0][0]) && Number.isFinite(spec.slots[0][1]), `${id} slot coordinates`)
  }
})

test('dish recipes are unique, sellable, and use valid cooking ingredients', () => {
  assert(DISH_IDS.length >= 10)
  const seen = new Set()
  const kinds = new Set()
  for (const dish of DISH_LIST) {
    assert(!seen.has(dish.name), `duplicate dish name ${dish.name}`)
    seen.add(dish.name)
    assert.equal(dishIdByName(dish.name), dish.id)
    assert.equal(dishByName(dish.name).price, dish.price)
    assert.equal(dishPrice(dish.name), dish.price)
    assert(dish.price > 0)
    assert(isDishName(dish.name))
    assert.equal(isTeaName(dish.name), false, `${dish.name} must not collide with tea/treat names`)
    assert.equal(RECIPES[dish.id], undefined)
    assert.equal(price(dish.name), dish.price)
    assert.equal(recyclable(dish.name), true)
    assert(dish.note.length > 0)
    assert(['jam', 'soup', 'salad', 'plate'].includes(dish.look.kind))
    kinds.add(dish.look.kind)
    const ingredients = Object.entries(dish.cost || {})
    assert(ingredients.length > 0, `${dish.name} has ingredients`)
    for (const [name, n] of ingredients) {
      assert(Number.isInteger(n) && n > 0, `${dish.name} ingredient ${name} count`)
      assert(isCookIngredient(name), `${dish.name} uses cook ingredient ${name}`)
      assert(price(name) > 0, `${dish.name} ingredient ${name} has a price`)
    }
    if (dish.anyFish) assert(Number.isInteger(dish.anyFish) && dish.anyFish > 0)
  }
  assert(kinds.has('jam') && kinds.has('soup') && kinds.has('plate') && kinds.has('salad'))
  assert(isCookIngredient('草莓'))
  assert(isCookIngredient('鲫鱼'))
  assert(isCookIngredient('海鲈鱼'))
  assert.equal(isCookIngredient('木材'), false)
  assert.equal(isDishName('草莓'), false)
  assert.equal(isDishSurfaceId('table'), true)
})

test('findDish matches unordered exact combinations including any fish', () => {
  assert.equal(findDish([]), '')
  assert.equal(findDish(['草莓', '草莓', '草莓', '柑橘']), 'strawberryJam')
  assert.equal(findDish(['柑橘', '草莓', '草莓', '草莓']), 'strawberryJam')
  assert.equal(findDish({ 柑橘: 1, 草莓: 3 }), 'strawberryJam')
  assert.equal(findDish(['草莓', '草莓', '草莓']), '')
  assert.equal(findDish(['草莓', '草莓', '草莓', '柑橘', '草莓']), '')

  for (const fish of ['鲫鱼', '海鲈鱼', '金枪鱼']) {
    assert(isFish(fish))
    assert.equal(findDish(['番茄', '番茄', fish]), 'tomatoFishSoup')
  }
  assert.equal(findDish(['番茄', '番茄', '鲫鱼', '鲤鱼']), '')
  assert.equal(findDish(['番茄', '番茄', '草莓']), '')
  assert.equal(findDish(['小麦', '柑橘', '鲫鱼']), 'panFriedFish')
  assert.equal(findDish(['柑橘', '小麦', '海鲈鱼']), 'panFriedFish')
  assert.equal(findDish(['柑橘', '小麦', '草莓']), '')

  assert.equal(cookable({ 草莓: 3, 柑橘: 1 }, 'strawberryJam'), true)
  assert.equal(cookable({ 草莓: 2, 柑橘: 1 }, 'strawberryJam'), false)
  assert.equal(cookable({ 番茄: 2, 鲫鱼: 1 }, 'tomatoFishSoup'), true)
  assert.equal(cookable({ 番茄: 2 }, 'tomatoFishSoup'), false)
  assert.equal(cookable({ 番茄: 2, 鲫鱼: 1 }, 'vegSoup'), false)
})

test('journal.cook consumes ingredients, records made dishes, and survives reloads', () => {
  const g = setup()
  const { s, journal } = g
  s.bag = { 草莓: 6, 柑橘: 3, 番茄: 2, 鲫鱼: 1, 鲤鱼: 1, 木材: 3 }

  assert.deepEqual(journal.cook([]), { ok: false, reason: 'empty' })
  assert.deepEqual(journal.cook(['草莓', '鲫鱼']), { ok: false, reason: 'recipe' })
  const before = JSON.stringify(s.bag)
  assert.deepEqual(journal.cook(['蜜桃', '蜜桃', '柑橘']), { ok: false, reason: 'missing' })
  assert.equal(JSON.stringify(s.bag), before, 'missing ingredients leave the bag untouched')

  const made = journal.cook(['柑橘', '草莓', '草莓', '草莓'])
  assert.deepEqual(made, { ok: true, id: 'strawberryJam', name: '草莓果酱' })
  assert.equal(s.bag['草莓'], 3)
  assert.equal(s.bag['柑橘'], 2)
  assert.equal(s.bag['草莓果酱'], 1)
  assert.deepEqual([...s.journal.cooking.made], ['strawberryJam'])

  // Any-fish recipes use the cheapest fish first and leave the rest alone.
  const fishMade = journal.cook({ 番茄: 2, 鲫鱼: 1 })
  assert.deepEqual(fishMade, { ok: true, id: 'tomatoFishSoup', name: '番茄鱼汤' })
  assert.equal(s.bag['番茄'], undefined)
  assert.equal(s.bag['鲫鱼'], undefined)
  assert.equal(s.bag['鲤鱼'], 1)
  assert.equal(s.bag['番茄鱼汤'], 1)
  assert.deepEqual([...s.journal.cooking.made], ['strawberryJam', 'tomatoFishSoup'])
  assert.equal(new Set(s.journal.cooking.made).size, s.journal.cooking.made.length)

  const restored = g.restore()
  assert.deepEqual(restored.journal.cooking.made, ['strawberryJam', 'tomatoFishSoup'])
  assert.equal(restored.bag['草莓果酱'], 1)
  assert.equal(restored.bag['番茄鱼汤'], 1)
  assert.equal(restored.bag['鲤鱼'], 1)
})

test('dishes can be sold, gifted to visitors who like them, and old saves gain cooking fields', () => {
  const g = setup()
  const { s, journal } = g
  assert.deepEqual([...s.journal.cooking.made], [])
  s.bag = { 草莓果酱: 2 }
  const coins = s.journal.coins
  assert.equal(price('草莓果酱'), DISHES.strawberryJam.price)
  assert.equal(journal.sell('草莓果酱'), true)
  assert.equal(s.journal.coins, coins + DISHES.strawberryJam.price)
  assert.equal(s.bag['草莓果酱'], 1)
  assert.equal(journal.sell('草莓果酱', 2), false)

  const momo = VISITOR_ROSTER.find((p) => p.id === 'momo')
  assert(isFavoriteGift(momo, '草莓果酱'))
  assert(isFavoriteGift(VISITOR_ROSTER.find((p) => p.id === 'soda'), '西瓜果酱'))
  const res = journal.giveVisitorGift('momo', '春-1', '草莓果酱', true)
  assert(res.ok)
  assert.equal(s.bag['草莓果酱'], undefined)
  assert.equal(journal.visitorGivenToday('momo', '春-1'), 1)
  assert(journal.visitorAffinity('momo').points >= 2)

  // Old saves without cooking data migrate on load.
  const old = freshWorld()
  delete old.journal
  const loaded = setup(old)
  assert.deepEqual([...loaded.s.journal.cooking.made], [])
})

test('stove interaction, cooking panel, quick key and building shortcut work', () => {
  const prevWindow = globalThis.window
  globalThis.window = { matchMedia: () => ({ matches: false }) }
  try {
    const g = setup()
    const { s, ui } = g
    assert.equal(g.cookStation(), null)
    assert.equal(g.openCook(), true)
    assert.equal(ui.panel, 'cook')
    g.panel('')
    assert.deepEqual(g.cookDish(), { ok: false, reason: 'station' })
    assert.equal(g.cookAdd('草莓'), false)

    g.keydown({ code: 'KeyK', altKey: false, metaKey: false, repeat: false, target: null, preventDefault() {} })
    assert.equal(ui.panel, 'cook')
    g.panel('')

    assert.equal(g.buildCook(), true)
    assert.equal(ui.mode, 'build')
    assert.equal(ui.tab, '家具')
    assert.equal(ui.sub, '餐厨')
    assert.equal(ui.pick, 'oven')
    g.finish()

    g.door()
    assert.equal(s.inside, true)
    s.room.items = {}
    s.player = { x: 4, z: 4, angle: 0 }
    const oven = put(s.room, 'oven', 4, 3)
    g.tick(10, 0.05)
    assert.equal(g.cookStation(), oven)

    g.action({ x: 4, z: 3 })
    assert.equal(ui.panel, 'cook', 'interacting with the stove opens the cooking panel')
    g.panel('')

    s.bag = { 草莓: 6, 柑橘: 3, 番茄: 2, 小麦: 2, 鲫鱼: 2 }
    ui.cookPot.splice(0)
    assert.equal(g.cookAdd('木材'), false)
    assert.equal(g.cookFill('strawberryJam'), true)
    assert.deepEqual([...ui.cookPot], ['草莓', '草莓', '草莓', '柑橘'])
    const cooked = g.cookDish()
    assert.deepEqual(cooked, { ok: true, id: 'strawberryJam', name: '草莓果酱' })
    assert.equal(ui.cookPot.length, 0)
    assert.equal(s.bag['草莓'], 3)
    assert.equal(s.bag['柑橘'], 2)
    assert.equal(s.bag['草莓果酱'], 1)
    assert(ui.toast.includes('草莓果酱'))

    ui.cookPot.splice(0, ui.cookPot.length, '草莓', '鲫鱼')
    const snap = JSON.stringify(s.bag)
    assert.deepEqual(g.cookDish(), { ok: false, reason: 'recipe' })
    assert.equal(JSON.stringify(s.bag), snap, 'failed combinations consume nothing')
    assert.equal(ui.cookPot.length, 2)
    ui.cookPot.splice(0)
    assert.deepEqual(g.cookDish(), { ok: false, reason: 'empty' })

    assert.equal(g.cookFill('panFriedFish'), true)
    assert.equal(ui.cookPot.length, 3)
    assert(ui.cookPot.includes('鲫鱼'))
    assert.deepEqual(g.cookDish(), { ok: true, id: 'panFriedFish', name: '香煎鱼排' })
    assert.equal(s.bag['鲫鱼'], 1)
    assert(s.journal.cooking.made.includes('panFriedFish'))
  } finally {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  }
})

test('dishes can be placed on table and shelf surfaces, retrieved, persisted and block demolition', () => {
  const g = setup()
  const { s, ui } = g
  g.door()
  s.room.items = {}
  const table = put(s.room, 'table', 4, 2)
  s.player = { x: 4, z: 3, angle: 0 }
  s.bag = { 草莓果酱: 2, 鲫鱼: 1 }
  g.tick(10, 0.05)
  g.action({ x: 4, z: 2 })
  assert.equal(ui.panel, 'surface', 'interacting with a dish surface opens the surface panel')
  g.panel('')

  const rev = ui.revision
  assert.equal(g.surfacePut('草莓果酱'), true)
  assert(ui.revision > rev, 'placing a dish refreshes the scene')
  assert.deepEqual(table.dishes, ['草莓果酱'])
  assert.equal(s.bag['草莓果酱'], 1)
  assert.equal(g.surfacePut('鲫鱼'), false)
  assert.equal(g.surfacePut('番茄鱼汤'), false)
  assert.equal(g.surfaceTake(0), true)
  assert.equal(table.dishes, undefined)
  assert.equal(s.bag['草莓果酱'], 2)
  assert.equal(g.surfaceTake(0), false)

  const spec = surfaceSpec('table')
  table.dishes = Array(spec.slots.length).fill('草莓果酱')
  assert.equal(g.surfacePut('草莓果酱'), false, 'a full surface rejects more dishes')
  assert.equal(g.surfaceTake(1), true)
  assert.equal(table.dishes.length, spec.slots.length - 1)
  assert.equal(g.surfacePut('草莓果酱'), true)
  g.save(true)
  const restored = g.restore()
  const savedTable = itemAt(restored.room, 4, 2)
  assert.equal(savedTable.id, 'table')
  assert.deepEqual(savedTable.dishes, table.dishes)

  g.panel('')
  g.build()
  g.tab('拆除')
  ui.brush = 1
  assert.equal(g.problem({ x: 4, z: 2 }), '先把摆好的菜品收起来吧')
  assert.equal(g.buildAt({ x: 4, z: 2 }), false)
  g.openSurface(table)
  while (table.dishes?.length) g.surfaceTake(0)
  g.panel('')
  assert.equal(g.problem({ x: 4, z: 2 }), '')
})

// Only Galacean's module initialization needs a window.
const prevWindow = globalThis.window
globalThis.window ??= {}
const { group } = await import('../src/scene/shapes.js')
const { homelyModel } = await import('../src/scene/homely.js')
const { dishModel, surfaceDishesModel } = await import('../src/scene/dishes.js')
const { propAnim } = await import('../src/scene/propsAnim.js')
if (prevWindow === undefined) delete globalThis.window

test('each recipe builds a complete mesh with a flat base and room-scale proportions', () => {
  for (const dish of DISH_LIST) {
    const root = group()
    dishModel(root, dish.name)
    const parts = []
    root.collect(null, parts)
    assert(parts.length >= 4, `${dish.name} produces geometry`)
    for (const { geom } of parts) {
      assert(geom.positions.length > 0)
      assert(geom.positions.every(Number.isFinite), `${dish.name} has finite positions`)
      assert(geom.normals.every(Number.isFinite), `${dish.name} has finite normals`)
      // One broken triangle shifts the indices of every following dish in the batch.
      assert.equal(geom.indices.length % 3, 0, dish.name)
      assert(geom.indices.every((i) => i < geom.positions.length / 3), dish.name)
    }
    const { min, max } = root.computeBounds()
    assert(Math.abs(min.y) < 1e-6, dish.name)
    assert(max.x - min.x >= (dish.look.kind === 'jam' ? 0.22 : 0.37), dish.name)
    assert(surfaceSpec('table').y + max.y <= 1.05, 'dishes stay within a modest height')
  }
})

test('the widest plates leave space for each other, the centrepiece and the table edges', () => {
  for (const [id, spec] of Object.entries(DISH_SURFACES)) {
    for (let count = 1; count <= spec.slots.length; count++) {
      const root = group()
      surfaceDishesModel(root, { id, dishes: Array(count).fill('香煎鱼排') })
      assert.equal(root.children.length, count, id)
      for (const [i, plate] of root.children.entries()) {
        const { min, max } = plate.computeBounds()
        const { x, z } = plate.position
        const radius = (max.x - min.x) / 2
        assert(Math.abs(min.y - spec.y) < 1e-6, id)
        for (const other of root.children.slice(0, i))
          assert(Math.hypot(other.position.x - x, other.position.z - z) > radius * 2, id)
        if (id === 'table') {
          assert(Math.abs(x) + radius < 0.96 && Math.abs(z) + radius < 0.4)
          assert(Math.hypot(x, z) > radius + 0.1, 'clear the vase')
          if (count <= 2) assert(Math.abs(z) < 0.1, 'use the runner for the first two dishes')
        }
        if (id === 'lowtable' || id === 'roseTable')
          assert(Math.hypot(x, z) + radius < (id === 'lowtable' ? 0.454 : 0.42), id)
      }
    }
  }
})

test('steam rises only over soup and follows the bowl when the table fills up', () => {
  const lib = {
    _fxMats: { steam: 'steam' },
    spawn(parent, name, build) {
      const child = { transform: group() }
      build(child.transform)
      parent.children.push(child)
      return child
    },
  }
  for (const dishes of [['番茄鱼汤'], ['番茄鱼汤', '草莓果酱', '香煎鱼排'], ['缤纷水果沙拉']]) {
    const table = { id: 'table', dishes }
    const root = group()
    surfaceDishesModel(root, table)
    const entity = { children: [] }
    const tick = propAnim(lib, entity, table.id, table)
    const bowl = root.children[0].position
    const heights = new Set()
    for (const time of [0, 0.1, 0.2]) {
      tick(time, 0.1, false)
      for (const { isActive, transform } of entity.children) {
        if (!isActive) continue
        const { x, y, z } = transform.position
        assert(Math.hypot(x - bowl.x, z - bowl.z) < 0.1 && y > bowl.y + 0.15)
        heights.add(y)
      }
    }
    if (dishes[0] === '番茄鱼汤') assert(heights.size > 2)
    else assert.equal(heights.size, 0)
  }
})

test('the bare dining table keeps only its centrepiece', () => {
  const tableRoot = group()
  homelyModel(tableRoot, 'table')
  const tableParts = []
  tableRoot.collect(null, tableParts)
  assert.equal(tableParts.length, 72)
  for (const { geom } of tableParts) {
    const pos = geom.positions
    for (let i = 0; i < pos.length; i += 3) {
      if (pos[i + 1] > 0.79) {
        assert(Math.abs(pos[i]) <= 0.15, 'only the centrepiece rises above the table top')
        assert(Math.abs(pos[i + 2]) <= 0.1, 'only the centrepiece rises above the table top')
      }
    }
  }
})
