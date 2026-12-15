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
import { spawnInsects, stepInsects, spawnAnimals, stepAnimals, isNight, bugFlies } from '../src/game/wildlife.js'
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
    for (let j = i + 1; j < list.length; j++)
      assert(overlap(list[i], list[j]) >= 0.8, `${list[i].id} and ${list[j].id} spawned together`)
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
  assert(g.categories().includes('陈列'))
  g.build()
  g.tab('陈列')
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

test('tapping an animal walks over on tiptoe and greets it on arrival', () => {
  const g = play()
  const s = g.s
  const cat = g.animals.find((a) => a.kind === 'cat')
  g.click(cat, 'animal')
  assert.equal(g.ui.gentle, true)
  assert.deepEqual(g.ui.go, { x: round(cat.x), z: round(cat.z) })
  g.step(200)
  assert.equal(g.ui.go, null)
  assert(s.journal.friends[cat.id] >= 1)
  assert.equal(s.journal.total.pet >= 1, true)
})
