import test from 'node:test'
import assert from 'node:assert/strict'
import { clearestYaw, clutter, createTour, keepInView } from '../src/game/tour.js'
import { freshWorld, ground, put } from '../src/game/world.js'
import { spawnAnimals } from '../src/game/wildlife.js'
import { dist } from '../src/game/catalog.js'

function meadow() {
  const s = freshWorld()
  s.island.items = {}
  s.island.ground.fill('grass')
  s.island.heights.fill(0)
  return s
}

test('the start page shows the house first, then changes between places and animals', () => {
  const s = freshWorld(),
    animals = spawnAnimals(s),
    next = createTour(s, animals)
  const stops = Array.from({ length: 14 }, next)
  assert.deepEqual(
    stops.slice(0, 7).map((stop) => stop.kind),
    ['home', 'friend', 'garden', 'friend', 'shore', 'friend', 'brook'],
  )
  assert.equal(stops[0].at.x, s.house.x)
  const places = stops.slice(0, 7).filter((stop) => stop.kind !== 'friend')
  places.forEach((a, i) =>
    places.slice(i + 1).forEach((b) => assert(dist(a.at, b.at) > 6, a.kind + ' and ' + b.kind + ' show different places')),
  )
  const friends = stops.filter((stop) => stop.kind === 'friend').map((stop) => stop.at)
  assert(friends.every((pet) => animals.includes(pet)), 'the camera follows the living animal')
  assert.equal(new Set(friends.slice(0, 5)).size, 5, 'five different animals come by before one returns')
  assert(stops.every(({ yaw }) => Math.abs(yaw) <= 26), 'the sky stays behind the island')
})

test('the camera swings around whatever stands before the place it came for', () => {
  const s = meadow(),
    at = { x: 35, z: 35 }
  assert.equal(clearestYaw(s, at), 0)
  put(s.island, 'apple', 35, 38)
  const yaw = clearestYaw(s, at)
  assert.notEqual(yaw, 0)
  assert(clutter(s, at, yaw) < clutter(s, at, 0))
  put(s.island, 'daisy', 36, 37)
  assert.equal(clutter(s, at, yaw), clutter(s, at, clearestYaw(s, at)), 'flowers hide nothing')
})

test('an animal on camera does not set off for a place behind a tree', () => {
  const s = meadow()
  put(s.island, 'apple', 30, 38)
  const pet = { x: 35, z: 35, goal: { x: 30, z: 36 }, wait: 0 }
  const stop = { kind: 'friend', at: pet, yaw: 0 }
  keepInView(s, stop)
  assert.equal(pet.goal, null)
  assert(pet.wait > 0)
  pet.goal = { x: 37, z: 34 }
  keepInView(s, stop)
  assert.deepEqual(pet.goal, { x: 37, z: 34 })
})

test('an island without bridges, flowers or a free beach still has somewhere to look', () => {
  const s = meadow()
  for (let x = 0; x < 50; x++) for (let z = 0; z < 6; z++) s.island.ground[z * 50 + x] = 'water'
  assert.equal(ground(s.island, 10, 3), 'water')
  const next = createTour(s, spawnAnimals(s))
  const kinds = new Set(Array.from({ length: 12 }, () => next().kind))
  assert.deepEqual(kinds, new Set(['home', 'friend']))
})
