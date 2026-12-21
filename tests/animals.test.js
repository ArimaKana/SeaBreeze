import assert from 'node:assert/strict'
import test from 'node:test'
import { animalKinds, animalRoster } from '../src/game/catalog.js'

// The models import the renderer, which looks for a page as soon as it loads.
globalThis.window ??= globalThis
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }), addEventListener() {} }
const { Clay } = await import('../src/scene/sculpt.js')
const { animalHeight, animalMesh } = await import('../src/scene/animals.js')

const points = ({ positions }) => Array.from({ length: positions.length / 3 }, (_, i) => positions.slice(i * 3, i * 3 + 3))
function figure() {
  const clay = new Clay(0.02)
  clay.ball(0, '#ffffff', [0, 0.2, 0], [0.12, 0.1, 0.16])
  clay.limb(1, '#886644', [0, 0.2, 0.1], [0, 0.34, 0.2], 0.06, 0.05, { k: 0.05 })
  clay.tube(2, (t) => (t > 0.5 ? '#000000' : '#ffffff'), [[0, 0.2, -0.12], [0, 0.3, -0.2], [0, 0.42, -0.2]], [0.04, 0.03])
  return clay
}

test('clay melts into one closed skin that faces outwards', () => {
  const skin = figure().mesh(),
    at = points(skin),
    edges = new Map()
  let volume = 0
  for (let i = 0; i < skin.indices.length; i += 3) {
    const [a, b, c] = skin.indices.slice(i, i + 3)
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      edges.set(p + '>' + q, (edges.get(p + '>' + q) || 0) + 1)
    }
    const [p, q, r] = [at[a], at[b], at[c]]
    volume +=
      p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0])
  }
  assert(edges.size > 1000)
  for (const edge of edges.keys()) assert.equal(edges.get(edge.split('>').reverse().join('>')), edges.get(edge), edge)
  assert(volume / 6 > 0.008)
})

test('sculpting comes in many small steps so a phone can spread it over frames', () => {
  const work = figure().carve()
  let steps = 0,
    step
  while (!(step = work.next()).done) steps++
  assert(steps > 60, String(steps))
  assert.deepEqual(step.value.positions, figure().mesh().positions)
})

for (const { id, kind, look } of animalRoster) {
  test(`${id} stands on the ground in one skin held by its own bones`, () => {
    const { geom, boneIndices, boneWeights } = animalMesh(kind, look),
      at = points(geom)
    const legs = kind === 'bird' || kind === 'peacock' ? 2 : 4,
      used = new Set()
    assert.equal(boneIndices.length, at.length)
    assert.equal(boneWeights.length, at.length)
    assert.equal(geom.colors.length, at.length * 4)
    boneWeights.forEach((w, i) => {
      const hold = [w.x, w.y, w.z, w.w],
        bone = boneIndices[i]
      assert(Math.abs(hold.reduce((a, b) => a + b) - 1) < 1e-5)
      ;[bone.x, bone.y, bone.z, bone.w].forEach((b, n) => hold[n] && used.add(b))
    })
    // Body, head and thighs, then a tail, two ears and two wings for those that
    // can move theirs, then a shin and a foot for every leg. The hind legs of a
    // rabbit or squirrel and a rabbit's arms have no knee.
    for (let b = 0; b < legs + 2; b++) assert(used.has(b), 'bone ' + b)
    for (let i = 0; i < legs; i++) {
      const kneeless = kind === 'rabbit' || (kind === 'squirrel' && i > 1)
      assert.equal(used.has(legs + 7 + i), !kneeless, 'shin ' + i)
      assert(used.has(legs * 2 + 7 + i), 'foot ' + i)
    }
    assert.equal(used.has(legs + 2), kind !== 'rabbit' && kind !== 'bird')
    for (const b of [legs + 3, legs + 4]) assert.equal(used.has(b), legs === 4, 'ear ' + b)
    for (const b of [legs + 5, legs + 6]) assert.equal(used.has(b), kind === 'bird', 'wing ' + b)
    assert(Math.max(...used) < legs * 3 + 7)
    for (const list of [geom.positions, geom.normals, geom.colors]) assert(list.every(Number.isFinite))
    assert(geom.colors.every((v) => v >= 0 && v <= 1.001))
    const low = Math.min(...at.map((p) => p[1]))
    const high = Math.max(...at.map((p) => p[1]))
    const scale = animalKinds[kind].scale || 1
    assert(Math.abs(low) < 0.015, 'feet at ' + low)
    const top = high * scale
    assert(animalHeight(kind) >= top - 0.02 && animalHeight(kind) <= top + 0.14, `height ${animalHeight(kind)} vs ${top.toFixed(3)}`)
    // Side to side it keeps to the room it is given, a fanned train included,
    // and every kind stays narrow enough to cross a 1-tile bridge or gap.
    const reach = Math.max(...at.map((p) => Math.abs(p[0]))) * scale
    assert(reach <= (animalKinds[kind].show || animalKinds[kind].reach), 'reach ' + reach)
    assert(animalKinds[kind].reach < 0.5, 'bridge clearance ' + animalKinds[kind].reach)
    assert(geom.indices.length / 3 < 20000)
  })
}

test('larger animals are scaled up to read naturally beside smaller critters and the player', () => {
  assert(animalKinds.deer.scale >= 1.4)
  assert(animalKinds.sheep.scale >= 1.35)
  assert(animalKinds.alpaca.scale >= 1.35)
  assert(animalKinds.peacock.scale > 1.1)
  assert(animalKinds.dog.scale > 1.1)
  assert(animalHeight('deer') > animalHeight('dog'))
  assert(animalHeight('sheep') > animalHeight('cat'))
  assert(animalHeight('alpaca') > animalHeight('deer'))
  assert(animalHeight('alpaca') < 1.78, 'taller than the player')
  assert(animalHeight('deer', true) < animalHeight('deer'))
  assert(animalHeight('alpaca', true) < animalHeight('alpaca'))
})
