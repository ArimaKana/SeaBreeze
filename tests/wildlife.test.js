import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/play.js'
import { freshWorld, itemAt, walkable, put } from '../src/game/world.js'
import {
  fish,
  seaFish,
  butterflies,
  beetles,
  bugs,
  species,
  fauna,
  displays,
  accepts,
  isDisplay,
  isFish,
  isBug,
  animalKinds,
  animalRoster,
  key,
  round,
  dist,
} from '../src/game/catalog.js'
import { spawnInsects, stepInsects, spawnAnimals, stepAnimals, isNight, bugFlies, reachOf, ledgeLift } from '../src/game/wildlife.js'
import { levelAt } from '../src/game/landform.js'
import { catchFish, FRIEND, price } from '../src/game/journal.js'
import { defaultLook } from '../src/game/look.js'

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
function clear(s, x0, z0, x1, z1) {
  for (let x = x0; x <= x1; x++)
    for (let z = z0; z <= z1; z++) {
      delete s.island.items[key(x, z)]
      s.island.ground[z * s.island.w + x] = 'grass'
      s.island.heights[z * s.island.w + x] = 0
    }
}

test('ten freshwater fish, nine sea fish, five butterflies and five other insects', () => {
  assert.equal(fish.length, 10)
  assert.equal(seaFish.length, 9)
  assert.equal(butterflies.length, 5)
  assert.equal(beetles.length, 5)
  assert.equal(species.length, 29)
  assert.equal(new Set(species).size, species.length)
  assert([...fish, ...seaFish].every(isFish) && bugs.every(isBug))
  assert(!isFish('柠檬蝶') && !isBug('鲫鱼') && !isFish('木材'))
  assert(fauna['锦鲤'].rare && fauna['红鲷鱼'].rare && !fauna['鲫鱼'].rare)
  assert.equal(fauna['萤火虫'].time, 'night')
  assert.equal(fauna['独角仙'].time, 'any')
  // The rarest catch of each water is still the original one.
  assert.equal(catchFish(false, 2000, () => 0).name, '锦鲤')
  assert.equal(catchFish(true, 2000, () => 0).name, '红鲷鱼')
  assert.equal(catchFish(false, 2000, () => 0.121).name, '鲫鱼')
  assert(bugFlies('蜜蜂') && bugFlies('蜻蜓') && !bugFlies('瓢虫') && !bugFlies('独角仙'))
})

test('showcases accept fish, insects or both', () => {
  assert.deepEqual(Object.keys(displays), ['bowl', 'frame', 'vivarium'])
  assert(accepts('bowl', '鲫鱼') && accepts('bowl', '小丑鱼') && !accepts('bowl', '柠檬蝶'))
  assert(accepts('vivarium', '独角仙') && !accepts('vivarium', '鲫鱼'))
  assert(accepts('frame', '鲫鱼') && accepts('frame', '独角仙') && !accepts('frame', '木材'))
  assert(isDisplay({ id: 'bowl' }) && !isDisplay({ id: 'sofa' }) && !isDisplay(null))
})

test('insects keep their old spots, sleep by day or night and reappear elsewhere after a catch', () => {
  const s = freshWorld()
  const list = spawnInsects(s)
  assert.equal(list.length, 27)
  assert.deepEqual(
    list.slice(0, 2).map((b) => b.home),
    [
      [24.68, 25.9],
      [19.9, 26.7],
    ],
  )
  assert.equal(list[0].name, bugs[0])
  for (const b of list) {
    assert(bugs.includes(b.name))
    const [x, z] = b.home
    assert(walkable(s, round(x), round(z)), b.name + ' at ' + b.home)
  }
  const firefly = list.find((b) => b.name === '萤火虫')
  const butterfly = list[0]
  stepInsects(list, 1.5, 12, s, 1000)
  assert(firefly.asleep && !butterfly.asleep)
  const moved = { x: butterfly.x, z: butterfly.z }
  stepInsects(list, 2.5, 22, s, 1000)
  assert(!firefly.asleep && butterfly.asleep)
  assert(butterfly.x !== moved.x && butterfly.y > 0.4)
  assert(isNight(22) && isNight(3) && !isNight(12))
  const before = butterfly.home
  butterfly.until = 500
  stepInsects(list, 3, 12, s, 1000, () => 0.37)
  assert.equal(butterfly.until, 0)
  assert.notDeepEqual(butterfly.home, before)
  assert(walkable(s, round(butterfly.home[0]), round(butterfly.home[1])))
})

test('small animals keep their distance instead of stacking together', () => {
  const s = freshWorld()
  const list = spawnAnimals(s)
  const overlap = (a, b) => dist(a, b)
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      assert(overlap(list[i], list[j]) >= 0.8, `${list[i].id} and ${list[j].id} spawned together`)
      assert(overlap(list[i], list[j]) >= 4, `${list[i].id} and ${list[j].id} live too close`)
    }
  // All ten crowded on one spot with the player beside them: they spread out.
  clear(s, 8, 8, 36, 36)
  const spot = { x: 12, z: 12 }
  list.forEach((a) => {
    a.x = spot.x
    a.z = spot.z
    a.home = { ...spot }
  })
  const walker = { x: 13.4, z: 12 }
  for (let i = 0; i < 300; i++) stepAnimals(list, 0.05, s, walker, false, () => 0.5)
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++)
      assert(
        overlap(list[i], list[j]) >= 0.75,
        `${list[i].id} and ${list[j].id} still overlap at ${overlap(list[i], list[j])}`,
      )
})
test('animals are scattered across the island and stroll at a relaxed pace', () => {
  const s = freshWorld()
  const list = spawnAnimals(s)
  const xs = list.map((a) => a.x),
    zs = list.map((a) => a.z)
  assert(Math.max(...xs) - Math.min(...xs) >= 30, 'animals cluster in one part of the island')
  assert(Math.max(...zs) - Math.min(...zs) >= 28, 'animals cluster in one part of the island')
  // Every quarter of the island is home to someone.
  for (const [west, north] of [
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ])
    assert(
      list.filter((a) => (a.x < s.island.w / 2) === west && (a.z < s.island.h / 2) === north).length >= 2,
      'an empty quarter of the island',
    )
  // No one is faster than a slow walk beside the player any more.
  for (const [kind, cfg] of Object.entries(animalKinds)) assert(cfg.speed <= 1.6, kind + ' is still too fast')
})
test('animals spawn on open ground, shy ones flee a runner and friendly ones come over', () => {
  const s = freshWorld()
  const list = spawnAnimals(s)
  assert.equal(list.length, animalRoster.length)
  assert.equal(new Set(list.map((a) => a.id)).size, list.length)
  for (const a of list) {
    assert(walkable(s, round(a.x), round(a.z)), a.id)
    assert(!(Math.abs(a.x - s.house.x) <= 2 && Math.abs(a.z - s.house.z) <= 1), a.id + ' in the house')
  }
  const rabbit = list.find((a) => a.kind === 'rabbit')
  clear(s, round(rabbit.x) - 5, round(rabbit.z) - 5, round(rabbit.x) + 5, round(rabbit.z) + 5)
  const runner = { x: rabbit.x + 1, z: rabbit.z }
  for (let i = 0; i < 20; i++) stepAnimals([rabbit], 0.05, s, runner, false, () => 0.5)
  assert.equal(rabbit.run, 0)
  const start = dist(rabbit, runner)
  for (let i = 0; i < 30; i++) stepAnimals([rabbit], 0.05, s, runner, true, () => 0.5)
  assert(rabbit.run > 0)
  assert(dist(rabbit, runner) > start + 1)
  const cat = list.find((a) => a.kind === 'cat')
  clear(s, round(cat.x) - 5, round(cat.z) - 5, round(cat.x) + 5, round(cat.z) + 5)
  const walker = { x: cat.x + 2, z: cat.z }
  for (let i = 0; i < 60; i++) stepAnimals([cat], 0.05, s, walker, false, () => 0.5)
  // Friendly animals stop a step away instead of crowding the player.
  assert(dist(cat, walker) >= 1.3 && dist(cat, walker) < 1.8)
  // An animal never walks into the house or onto water, even while following.
  const door = { x: s.house.x, z: s.house.z + 2 }
  for (let i = 0; i < 80; i++) stepAnimals([cat], 0.05, s, door, false, () => 0.5)
  assert(!(Math.abs(cat.x - s.house.x) <= 2 && Math.abs(cat.z - s.house.z) <= 1))
})

test('friendly animals play briefly, walk off on their own and rest before coming back', () => {
  const s = freshWorld()
  const list = spawnAnimals(s)
  const cat = list.find((a) => a.kind === 'cat')
  clear(s, round(cat.x) - 10, round(cat.z) - 10, round(cat.x) + 10, round(cat.z) + 10)
  const walker = { x: cat.x + 2, z: cat.z }
  const rand = () => 0.5
  stepAnimals([cat], 0.05, s, walker, false, rand)
  assert(cat.follow > 0 && cat.rest === 0)
  for (let i = 0; i < 60; i++) stepAnimals([cat], 0.05, s, walker, false, rand)
  assert(cat.follow > 0)
  // Playtime ends, the cat heads away and will not come straight back.
  for (let i = 0; i < 40; i++) stepAnimals([cat], 0.05, s, walker, false, rand)
  assert.equal(cat.follow, 0)
  assert(cat.rest > 0)
  for (let i = 0; i < 40; i++) stepAnimals([cat], 0.05, s, walker, false, rand)
  assert.equal(cat.follow, 0)
  assert(dist(cat, walker) > 2.4, 'cat stayed close: ' + dist(cat, walker))
  // Once the rest is over it will happily come over again.
  cat.rest = 0
  walker.x = cat.x + 2
  walker.z = cat.z
  stepAnimals([cat], 0.05, s, walker, false, rand)
  assert(cat.follow > 0)
})

test('only two friendly animals play at once and the friendly group rests together', () => {
  const s = freshWorld()
  const list = spawnAnimals(s)
  const friends = list.filter((a) => !animalKinds[a.kind].shy)
  assert(friends.length >= 4)
  clear(s, 8, 8, 36, 36)
  const walker = { x: 20, z: 20 }
  friends.forEach((a, i) => {
    const angle = (i / friends.length) * Math.PI * 2
    Object.assign(a, {
      x: walker.x + Math.cos(angle) * 2.2,
      z: walker.z + Math.sin(angle) * 2.2,
      home: { x: walker.x + Math.cos(angle) * 2.2, z: walker.z + Math.sin(angle) * 2.2 },
      goal: null,
      wait: 0,
    })
  })
  const rand = () => 0.5
  for (let i = 0; i < 20; i++) stepAnimals(friends, 0.05, s, walker, false, rand)
  assert.equal(friends.filter((a) => a.follow > 0).length, 2)
  for (let i = 0; i < 100; i++) stepAnimals(friends, 0.05, s, walker, false, rand)
  assert.equal(friends.filter((a) => a.follow > 0).length, 0)
  assert(friends.every((a) => a.rest > 0))
})

test('a nearby animal does not take over empty-hand picking from a plant', () => {
  const g = play()
  const s = g.s
  clear(s, 10, 36, 16, 42)
  put(s.island, 'daisy', 13, 39, 0)
  Object.assign(s.player, { x: 13, z: 40 })
  const cat = g.animals.find((a) => a.kind === 'cat')
  Object.assign(cat, { x: 12, z: 40, goal: null, wait: 4, follow: 0, rest: 999 })
  const now = performance.now() + 500
  g.tick(0.05, now)
  assert(dist(cat, s.player) < 1.3 && dist(cat, s.player) >= 0.9)
  assert.equal(g.ui.action, '采摘')
})

test('showcases take fish or insects from the bag, hand them back and block demolition while filled', () => {
  const g = play()
  const s = g.s
  clear(s, 4, 3, 7, 6)
  assert(g.categories().includes('家具'))
  assert(!g.categories().includes('陈列'))
  g.build()
  g.tab('家具', '陈列')
  assert.deepEqual(g.choices(), displays)
  assert.equal(g.ui.pick, 'bowl')
  assert(g.buildAt({ x: 5, z: 4 }))
  g.finish()
  const bowl = itemAt(s.island, 5, 4)
  assert(isDisplay(bowl) && !walkable(s, 5, 4) && !walkable(s, 6, 4))
  Object.assign(s.bag, { 鲫鱼: 2, 鲤鱼: 6, 柠檬蝶: 1 })
  // Nothing can be added before the showcase is opened.
  assert(!g.displayAdd('鲫鱼'))
  Object.assign(s.player, { x: 5, z: 5, angle: Math.PI })
  g.action({ x: 5, z: 4 })
  assert.equal(g.ui.panel, 'display')
  assert(g.displayAdd('鲫鱼'))
  assert.equal(s.bag['鲫鱼'], 1)
  assert.deepEqual(
    bowl.show.map((e) => e.name),
    ['鲫鱼'],
  )
  assert(bowl.show[0].size > 0)
  assert(!g.displayAdd('柠檬蝶'))
  assert(g.displayAdd('鲫鱼'))
  assert(!g.displayAdd('鲫鱼'))
  for (let i = 0; i < 4; i++) assert(g.displayAdd('鲤鱼'))
  assert.equal(bowl.show.length, 6)
  assert(!g.displayAdd('鲤鱼'))
  assert(g.displayTake(0))
  assert.equal(s.bag['鲫鱼'], 1)
  assert.equal(bowl.show.length, 5)
  assert(!g.displayTake(9))
  g.panel()
  g.build()
  g.tab('拆除')
  assert.equal(g.problem({ x: 5, z: 4 }), '先把里面的鱼虫取出来吧')
  assert(!g.buildAt({ x: 5, z: 4 }))
  assert(itemAt(s.island, 5, 4))
  // Moving a showcase keeps its contents; emptying it allows demolition.
  g.tab('移动')
  assert(g.buildAt({ x: 5, z: 4 }))
  g.ui.rot = 1
  assert(g.buildAt({ x: 6, z: 3 }))
  assert.equal(itemAt(s.island, 6, 4).show.length, 5)
  g.panel()
  g.ui.display = { area: 'island', x: 6, z: 3 }
  while (g.displayTake(0));
  g.tab('拆除')
  assert.equal(g.problem({ x: 6, z: 3 }), '')
  assert(g.buildAt({ x: 6, z: 3 }))
  assert(!itemAt(s.island, 6, 3))
  assert.equal(Object.keys(s.bag).length, 3)
})

test('petting and feeding build friendship, and a new friend sends a gift', () => {
  const g = play()
  const s = g.s
  assert(g.journal.tasks().some((t) => t.id === 'friends'))
  const dog = g.animals.find((a) => a.kind === 'dog')
  const rabbit = g.animals.find((a) => a.kind === 'rabbit')
  const cat = g.animals.find((a) => a.kind === 'cat')
  // Too far away to greet.
  Object.assign(s.player, { x: rabbit.x + 4, z: rabbit.z })
  g.action({ kind: 'animal', animal: rabbit })
  assert.equal(s.journal.friends[rabbit.id], undefined)
  Object.assign(s.player, { x: dog.x + 1, z: dog.z })
  s.bag['苹果'] = 2
  g.action({ kind: 'animal', animal: dog })
  assert.equal(s.journal.friends[dog.id], 2)
  assert.equal(s.bag['苹果'], 1)
  assert(g.ui.heart && g.ui.heart.x === dog.x)
  // A second greeting straight away only pets.
  g.step(12)
  g.action({ kind: 'animal', animal: dog })
  assert.equal(s.journal.friends[dog.id], 2)
  assert.equal(s.bag['苹果'], 1)
  dog.greeted = Date.now() - 21000
  g.step(12)
  g.action({ kind: 'animal', animal: dog })
  assert.equal(s.journal.friends[dog.id], FRIEND)
  assert.equal(s.bag[animalKinds.dog.gift], 1)
  assert(g.journal.tasks().find((t) => t.id === 'friends').n === 1)
  // A cat eats the cheapest fish in the bag.
  Object.assign(s.player, { x: cat.x + 1, z: cat.z })
  Object.assign(s.bag, { 鲫鱼: 1, 小丑鱼: 1 })
  assert(price('鲫鱼') < price('小丑鱼'))
  g.step(12)
  g.action({ kind: 'animal', animal: cat })
  assert.equal(s.bag['鲫鱼'], undefined)
  assert.equal(s.bag['小丑鱼'], 1)
  assert.equal(s.journal.friends[cat.id], 2)
  // Empty hands are needed: a tool in hand walks over without greeting.
  g.tool('axe')
  g.step(12)
  g.click(cat, 'animal')
  assert.equal(g.ui.gentle, false)
  g.step(40)
  assert.equal(s.journal.friends[cat.id], 2)
})

// Let the game run until the player has greeted an animal or given up.
function visit(g, id) {
  for (let i = 0; i < 1200 && !g.s.journal.friends[id] && g.ui.gentle; i++) g.step()
}
test('tapping an animal walks over on tiptoe and greets it on arrival', () => {
  const g = play()
  const s = g.s
  const cat = g.animals.find((a) => a.kind === 'cat')
  g.click(cat, 'animal')
  assert.equal(g.ui.gentle, true)
  assert.deepEqual(g.ui.go, { x: round(cat.x), z: round(cat.z) })
  visit(g, cat.id)
  assert.equal(g.ui.go, null)
  assert.equal(g.ui.gentle, false)
  assert.equal(s.journal.friends[cat.id], 1)
  assert.equal(s.journal.total.pet, 1)
})

// Open meadow with everyone but the named animals out of the way.
function meadow(...kinds) {
  const g = play()
  const s = g.s
  clear(s, 8, 8, 24, 24)
  Object.assign(s.player, { x: 10, z: 16 })
  const cast = kinds.map((kind) => g.animals.find((a) => a.kind === kind))
  g.animals.splice(0, Infinity, ...cast)
  for (const a of cast) Object.assign(a, { goal: null, wait: 60, rest: 60, follow: 0 })
  return { g, s, cast }
}
test('a tapped animal that strolls off is followed to where it goes', () => {
  const { g, s, cast } = meadow('sheep')
  const [sheep] = cast
  Object.assign(sheep, { x: 21, z: 12, home: { x: 21, z: 12 }, goal: { x: 21, z: 21 }, wait: 0 })
  g.click(sheep, 'animal')
  assert.deepEqual(g.ui.go, { x: 21, z: 12 })
  g.step(55)
  // The flag on the ground moves along with it.
  assert(g.ui.go && g.ui.go.z > 12, JSON.stringify(g.ui.go))
  visit(g, sheep.id)
  assert.equal(s.journal.friends[sheep.id], 1)
  assert(sheep.z > 14)
  assert(dist(sheep, s.player) < 2.6)
})

test('the tapped animal is greeted even when another one stands closer', () => {
  const { g, s, cast } = meadow('deer', 'rabbit')
  const [deer, rabbit] = cast
  Object.assign(deer, { x: 17, z: 16 })
  Object.assign(rabbit, { x: 15, z: 17 })
  g.click(deer, 'animal')
  visit(g, deer.id)
  assert.equal(s.journal.friends[deer.id], 1)
  assert.equal(s.journal.friends[rabbit.id], undefined)
})

test('tapping a second animal right after a greeting waits for the hand and then greets it', () => {
  const { g, s, cast } = meadow('cat', 'dog')
  const [cat, dog] = cast
  Object.assign(cat, { x: 11, z: 16 })
  Object.assign(dog, { x: 10, z: 17 })
  g.click(cat, 'animal')
  visit(g, cat.id)
  assert.equal(s.journal.friends[cat.id], 1)
  g.click(dog, 'animal')
  assert.equal(s.journal.friends[dog.id], undefined)
  visit(g, dog.id)
  assert.equal(s.journal.friends[dog.id], 1)
})

test('moving by hand calls off a visit', () => {
  const { g, s, cast } = meadow('alpaca')
  const [alpaca] = cast
  Object.assign(alpaca, { x: 18, z: 16 })
  g.click(alpaca, 'animal')
  g.step(4)
  g.keys.add('KeyA')
  g.step(2)
  g.keys.delete('KeyA')
  assert.equal(g.ui.gentle, false)
  assert.equal(g.ui.go, null)
  g.step(200)
  assert.equal(s.journal.friends[alpaca.id], undefined)
})

// Every tile an animal's body reaches into, by the same circle the game uses.
function bodyTiles(a) {
  const r = reachOf(a)
  const list = []
  for (let cx = round(a.x - r); cx <= round(a.x + r); cx++)
    for (let cz = round(a.z - r); cz <= round(a.z + r); cz++) {
      const dx = Math.max(0, Math.abs(a.x - cx) - 0.5),
        dz = Math.max(0, Math.abs(a.z - cz) - 0.5)
      if (Math.hypot(dx, dz) < r - 1e-6) list.push([cx, cz])
    }
  return list
}
function assertClear(s, a) {
  for (const [cx, cz] of bodyTiles(a))
    assert(walkable(s, cx, cz), `${a.id} pokes into ${cx},${cz} from ${a.x.toFixed(2)},${a.z.toFixed(2)}`)
}
function assertOnOneLevel(s, a) {
  const level = levelAt(s.island, a.x, a.z)
  for (const [cx, cz] of bodyTiles(a))
    assert.equal(levelAt(s.island, cx, cz), level, `${a.id} overhangs a ledge at ${cx},${cz}`)
}
function lcg(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}

test('an animal keeps its whole body out of furniture, fences and water', () => {
  const s = freshWorld()
  const dog = spawnAnimals(s).find((a) => a.kind === 'dog')
  clear(s, 5, 5, 17, 17)
  put(s.island, 'table', 9, 9, 0)
  put(s.island, 'fence', 11, 9)
  put(s.island, 'rocks', 9, 12)
  put(s.island, 'bench', 12, 11, 0)
  for (const x of [6, 7, 8]) s.island.ground[13 * s.island.w + x] = 'water'
  Object.assign(dog, { x: 9, z: 10, home: { x: 9, z: 10 } })
  const random = lcg(11)
  let moved = 0
  // The player strolls a loop that drags the dog past every obstacle in turn.
  for (let i = 0; i < 1200; i++) {
    const t = i * 0.05
    const walker = { x: 10 + Math.sin(t * 0.8) * 3.4, z: 10 + Math.cos(t * 0.6) * 2.8 }
    const before = { x: dog.x, z: dog.z }
    stepAnimals([dog], 0.05, s, walker, false, random)
    moved += dist(dog, before)
    assertClear(s, dog)
  }
  assert(moved > 8, 'the dog barely moved: ' + moved)
})

test('an animal that something was built on walks out to open ground', () => {
  const s = freshWorld()
  const dog = spawnAnimals(s).find((a) => a.kind === 'dog')
  clear(s, 5, 5, 17, 17)
  Object.assign(dog, { x: 9, z: 10, home: { x: 9, z: 10 } })
  put(s.island, 'table', 9, 10, 0)
  for (let i = 0; i < 120; i++) stepAnimals([dog], 0.05, s, { x: 16, z: 16 }, false, () => 0.5)
  assertClear(s, dog)
  assert(walkable(s, round(dog.x), round(dog.z)))
  assert(dist(dog, { x: 9, z: 10 }) >= 0.5 + reachOf(dog) - 1e-6)
})

test('animals step aside for the player instead of being walked through', () => {
  const s = freshWorld()
  const rabbit = spawnAnimals(s).find((a) => a.kind === 'rabbit')
  clear(s, 5, 5, 17, 17)
  const spot = { x: 9, z: 10 }
  Object.assign(rabbit, { ...spot, home: { ...spot }, goal: null, wait: 99 })
  const walker = { x: 12, z: 10 }
  let aside = 0
  for (let i = 0; i < 40; i++) {
    walker.x -= 0.1
    stepAnimals([rabbit], 0.05, s, walker, false, () => 0.5)
    assert(
      dist(rabbit, walker) >= reachOf(rabbit) + 0.3 - 1e-6,
      `the rabbit overlaps the player at ${dist(rabbit, walker)}`,
    )
    assertClear(s, rabbit)
    aside = Math.max(aside, dist(rabbit, spot))
  }
  assert(aside > 1, 'the rabbit never stepped aside: ' + aside)
})

test('two animals heading for each other stop short instead of walking through', () => {
  const s = freshWorld()
  const [a, b] = spawnAnimals(s).filter((x) => x.kind === 'dog')
  clear(s, 5, 5, 17, 17)
  Object.assign(a, { x: 8, z: 10, home: { x: 8, z: 10 }, goal: { x: 13, z: 10 }, wait: 9 })
  Object.assign(b, { x: 13, z: 10, home: { x: 13, z: 10 }, goal: { x: 8, z: 10 }, wait: 9 })
  for (let i = 0; i < 60; i++) {
    stepAnimals([a, b], 0.05, s, { x: 16, z: 16 }, false, () => 0.5)
    assert(dist(a, b) >= 0.8 - 1e-6, `the dogs overlap at ${dist(a, b)}`)
  }
})

test('a peacock folds its train near furniture and near the player, and spreads it in the open', () => {
  const s = freshWorld()
  const peacock = spawnAnimals(s).find((a) => a.kind === 'peacock')
  clear(s, 5, 5, 17, 17)
  Object.assign(peacock, { x: 7, z: 6, home: { x: 7, z: 6 }, goal: null, wait: 99 })
  const far = { x: 16, z: 16 }
  stepAnimals([peacock], 0.05, s, far, false, () => 0.5)
  assert.equal(peacock.tight, false)
  put(s.island, 'table', 8, 6, 0)
  stepAnimals([peacock], 0.05, s, far, false, () => 0.5)
  assert.equal(peacock.tight, true)
  delete s.island.items[key(8, 6)]
  stepAnimals([peacock], 0.05, s, far, false, () => 0.5)
  assert.equal(peacock.tight, false)
  stepAnimals([peacock], 0.05, s, { x: 7.9, z: 6 }, false, () => 0.5)
  assert.equal(peacock.tight, true)
  // Another animal close by is enough as well: the cat is nudged out of the
  // fan, and the train is never left reaching into it.
  const cat = spawnAnimals(s).find((a) => a.kind === 'cat')
  Object.assign(cat, { x: 7, z: 14, home: { x: 7, z: 14 }, goal: null, wait: 99 })
  stepAnimals([peacock, cat], 0.05, s, far, false, () => 0.5)
  assert.equal(peacock.tight, false)
  const fan = animalKinds.peacock.show + reachOf(cat)
  cat.x = 7.8
  cat.z = 6.4
  for (let i = 0; i < 12; i++) {
    stepAnimals([peacock, cat], 0.05, s, far, false, () => 0.5)
    assert(dist(peacock, cat) >= fan - 1e-6 || peacock.tight, `the train reaches the cat at ${dist(peacock, cat)}`)
  }
  assert(dist(peacock, cat) >= fan - 1e-6, `the cat stayed in the train at ${dist(peacock, cat)}`)
})

test('animals cross a one-step terrace but never rest on its ledge', () => {
  const s = freshWorld()
  const dog = spawnAnimals(s).find((a) => a.kind === 'dog')
  clear(s, 5, 5, 17, 17)
  for (let z = 5; z <= 9; z++) for (let x = 5; x <= 17; x++) s.island.heights[z * s.island.w + x] = 1
  const far = { x: 16, z: 16 }
  // Straight up the step, then up at an angle, which takes a slide along it.
  for (const [from, to] of [
    [{ x: 9, z: 12 }, { x: 9, z: 7 }],
    [{ x: 7, z: 13 }, { x: 11, z: 7 }],
  ]) {
    Object.assign(dog, { ...from, home: from, goal: to, wait: 99 })
    let arrived = false
    for (let i = 0; i < 200 && !arrived; i++) {
      stepAnimals([dog], 0.05, s, far, false, () => 0.5)
      if (!dog.moving) assertOnOneLevel(s, dog)
      arrived = dist(dog, to) < 0.07
    }
    assert(arrived, `the dog stopped at ${dog.x.toFixed(2)},${dog.z.toFixed(2)}`)
    assert.equal(levelAt(s.island, dog.x, dog.z), 1)
  }
  // A path along the foot of the terrace is refused while the body would hang
  // over the ledge: the dog is pushed back onto its own tile first and only
  // then walks past, a whole body clear of the wall.
  Object.assign(dog, { x: 7, z: 9.8, home: { x: 7, z: 10 }, goal: { x: 13, z: 9.8 }, wait: 99 })
  stepAnimals([dog], 0.05, s, far, false, () => 0.5)
  assert(dog.x === 7 && dog.z >= 9.85 - 1e-6, `the dog stayed in the wall at ${dog.x.toFixed(2)},${dog.z.toFixed(2)}`)
  // With its body clear of the wall the same walk is allowed, and it never
  // hangs over the ledge on the way.
  dog.goal = { x: 13, z: 9.8 }
  for (let i = 0; i < 60; i++) {
    stepAnimals([dog], 0.05, s, far, false, () => 0.5)
    assertOnOneLevel(s, dog)
  }
  assert(dog.x > 11, `the dog never walked past the ledge: ${dog.x.toFixed(2)}`)
})

test('an animal stepping onto a terrace rises clear of the wall', () => {
  const s = freshWorld()
  const dog = spawnAnimals(s).find((a) => a.kind === 'dog')
  clear(s, 5, 5, 17, 17)
  for (let z = 5; z <= 9; z++) for (let x = 5; x <= 17; x++) s.island.heights[z * s.island.w + x] = 1
  Object.assign(dog, { x: 9, z: 9.85 })
  assert.equal(ledgeLift(dog, s.island), 0, 'a body-width from the wall it stands on the ground')
  let last = 0
  for (let i = 1; i <= 7; i++) {
    dog.z = 9.85 - i * 0.05
    const lift = ledgeLift(dog, s.island)
    assert(lift >= last && lift <= 1, `the lift went backwards at ${dog.z.toFixed(2)}`)
    last = lift
  }
  assert.equal(last, 1, 'the body is a whole step up by the time its centre reaches the wall')
  dog.z = 9.45
  assert.equal(ledgeLift(dog, s.island), 0, 'on the terrace it needs no lift')
})
