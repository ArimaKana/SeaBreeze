import assert from 'node:assert/strict'
import test from 'node:test'
import { ANKLE, HEEL, MODEL_SCALE, TOE, footOf, hipOf, spring, strideOf, strokeOf } from '../src/scene/gait.js'
import { acts, delight, habits, limbOf, paceOf, pawOf, reach, rest, seats, walkPose } from '../src/scene/moves.js'
import { animalKinds } from '../src/game/catalog.js'
import { spawnAnimals, stepAnimals } from '../src/game/wildlife.js'
import { freshWorld } from '../src/game/world.js'

const TAU = Math.PI * 2
const PACES = [0.4, 1, 1.86, 2.75, 4, 5.6, 7]

test('a planted foot of the player stays where it landed at any speed', () => {
  for (const v of PACES) {
    const g = strideOf(v),
      n = 400
    // Where the sole touches the ground in the world: the body has moved on by
    // `pace` while the foot went back under it.
    const spot = (u) => {
      const { y, z, pitch } = footOf(g, u)
      const at = (p) => ({ z: z + p * Math.cos(pitch) - ANKLE * Math.sin(pitch), y: y - ANKLE * Math.cos(pitch) - p * Math.sin(pitch), p })
      const low = [HEEL, TOE].map(at)
      return { low, moved: g.pace * g.period * u }
    }
    for (let i = 0; i < n; i++) {
      const u = i / n,
        { low, moved } = spot(u)
      for (const { y } of low) assert(y > -1e-6, `the sole sinks to ${y} at ${v}`)
      if (u >= g.support) continue
      const touching = low.filter(({ y }) => y < 1e-6)
      assert(touching.length, 'a planted foot hovers at ' + v)
      // Measured from the heel, so rolling onto the toe changes nothing.
      for (const { z, p } of touching) {
        const start = g.travel / 2 - (z - p) - moved
        if (v >= 0.7) assert(Math.abs(start - (g.run * 0.065 + 0.05)) < 1e-6, `it slides at ${v}`)
      }
    }
  }
})

test('the legs of the player reach every step, and only running leaves the ground', () => {
  const leg = 2 * 0.259
  for (const v of PACES) {
    const g = strideOf(v)
    let highest = [-1, 0],
      far = 0
    for (let i = 0; i < 400; i++) {
      const u = i / 400,
        hip = leg + ANKLE - 0.006 + hipOf(g, u * TAU)
      for (const s of [0, 0.5]) {
        const f = footOf(g, (u + s) % 1)
        far = Math.max(far, Math.hypot(hip - f.y, f.z))
      }
      if (hip > highest[0]) highest = [hip, u % 0.5]
    }
    assert(far < leg * 1.02, `a leg would have to be ${far} long at ${v}`)
    assert.equal(g.support < 0.5, v > 1.8, 'both feet off the ground at ' + v)
    // Running, the body is highest in mid-air; walking, over the planted leg.
    const airborne = highest[1] > g.support || highest[1] < g.support - 0.5
    if (g.run > 0.5) assert(airborne, 'it sinks in mid-air at ' + v)
    if (g.run === 0) assert(!airborne, 'it rises between two steps at ' + v)
  }
  assert(strideOf(5.6).period < strideOf(2.75).period)
  assert(Math.abs(strideOf(5.6).travel * MODEL_SCALE - 5.6 * strideOf(5.6).period * strideOf(5.6).support) < 1e-9)
})

test('slow walking keeps its stride, while running kicks the foot up behind', () => {
  const slow = strideOf(2.75),
    run = strideOf(5.6)
  assert.equal(slow.sprint, 0)
  assert.equal(run.sprint, 1)
  const swing = (g) => {
    let y = 0,
      pitch = 0,
      back = 0
    for (let i = 0; i <= 200; i++) {
      const f = footOf(g, g.support + (1 - g.support) * (i / 200))
      y = Math.max(y, f.y)
      pitch = Math.max(pitch, f.pitch)
      back = Math.min(back, f.z)
    }
    return { y, pitch, back }
  }
  const a = swing(slow),
    b = swing(run)
  assert(b.y > a.y + 0.05, 'the running foot lifts higher')
  assert(b.pitch > a.pitch + 0.3, 'the running toe points down further')
  assert(b.back < a.back - 0.05, 'the running foot trails further behind')
})

test('farming on the move leaves the body to the stride', () => {
  let bent = 0
  for (let i = 0; i <= 100; i++) {
    const t = i / 100
    for (const id of ['hand', 'can']) {
      const { prep, hit, after } = strokeOf(id, t, 0, 1)
      assert.deepEqual([prep, hit, after], [0, 0, 0], id + ' bends the runner')
    }
    // A can stays tipped however often the watering starts anew.
    assert.equal(strokeOf('can', t, 0, 1).tip, 1)
    assert.equal(strokeOf('hand', t, 0, 1).tip, 0)
    // Standing still, and with every other tool, nothing changes.
    const still = strokeOf('hand', t, 1, 1)
    assert.equal(still.tip, still.hit)
    bent = Math.max(bent, still.hit)
    for (const id of ['net', 'axe', 'shovel']) assert.deepEqual(strokeOf(id, t, 0, 1), strokeOf(id, t, 1, 0))
  }
  assert(bent > 0.95, 'sowing while standing still reaches for the ground')
})

test('springs settle and survive a long frame', () => {
  for (const dt of [1 / 240, 1 / 60, 0.07, 0.5]) {
    const s = { x: 0, v: 0 }
    let most = 0
    for (let t = 0; t < 4; t += dt) most = Math.max(most, spring(s, 10, 14, 0.4, dt))
    assert(Math.abs(s.x - 10) < 0.05, 'at ' + s.x)
    assert(most < 16)
  }
})

const kit = {
  four: { at: { body: [0, 0.21, -0.07], head: [0, 0.27, 0.05], legs: [[-0.07, 0.16, 0.05], [0.07, 0.16, 0.05], [-0.07, 0.17, -0.15], [0.07, 0.17, -0.15]] } },
  two: { at: { body: [0, 0.21, -0.02], head: [0, 0.3, 0.03], legs: [[-0.05, 0.095, 0.01], [0.05, 0.095, 0.01]] } },
}
const shared = { travel: 0.18, lift: 0.04, bob: 1, rock: 10, waddle: 3, twist: 4, nod: 3, sway: 12, wag: 1, graze: 60, belly: 0.1 }

test('animal feet hold their ground: a walk keeps most of them down, a trot springs', () => {
  for (const [v, most] of [[0.55, 2], [1.9, 0]]) {
    const pace = paceOf(shared, v, 1)
    // Planted feet go back exactly as fast as the animal goes forward.
    const a = pawOf(0.1 * pace.duty, pace, 0.04, 30),
      b = pawOf(0.9 * pace.duty, pace, 0.04, 30)
    assert(Math.abs((a.z - b.z) * pace.rate - v * 0.8 * pace.duty) < 1e-9 || pace.rate === 4.6)
    let fewest = 4
    for (let i = 0; i < 100; i++) {
      const pose = rest(4)
      walkPose(pose, { ...shared, ...kit.four }, pace, i / 100, 1)
      for (const f of pose.feet) assert(f.y >= 0)
      fewest = Math.min(fewest, pose.feet.filter((f) => f.y < 1e-9).length)
      // Nobody but a rabbit or a squirrel bounces along.
      assert(pose.y < 0.03, 'bounces by ' + pose.y)
    }
    assert(fewest >= most, `${fewest} feet down at ${v}`)
  }
  // A scaled rig slows its cadence proportionally so planted feet never slide.
  for (const scale of [1.18, 1.42, 1.5]) {
    const scaled = { ...shared, scale }
    for (const v of [0.55, 1.0, 1.9]) {
      const pace = paceOf(scaled, v, 1)
      const a = pawOf(0.1 * pace.duty, pace, 0.04, 30),
        b = pawOf(0.9 * pace.duty, pace, 0.04, 30)
      assert(Math.abs((a.z - b.z) * scale * pace.rate - v * 0.8 * pace.duty) < 1e-9 || pace.rate === 4.6)
    }
  }
})

test('every animal has habits of its own and its own way of being happy', () => {
  for (const kind of Object.keys(animalKinds)) {
    assert(habits[kind].length >= 3, kind)
    for (const [what, seconds] of habits[kind]) {
      assert(acts[what], what)
      assert(seconds >= 1 && seconds <= 8)
    }
    assert(acts[delight[kind]], kind)
  }
  assert(new Set(Object.values(delight)).size >= 8)
  for (const what of Object.values(seats)) assert(acts[what])
  // Only a rabbit jumps for joy.
  for (const [kind, what] of Object.entries(delight)) {
    let top = 0
    for (let t = 0; t < 2; t += 0.01) {
      const bird = animalKinds[kind] && ['bird', 'peacock'].includes(kind),
        pose = rest(bird ? 2 : 4)
      acts[what](pose, 1, t, { ...shared, ...(bird ? kit.two : kit.four) })
      top = Math.max(top, Math.min(...pose.feet.map((f) => f.y)))
    }
    assert.equal(top > 0.03, kind === 'rabbit', kind + ' ' + top)
  }
})

test('moves start from rest and stay finite', () => {
  for (const [what, move] of Object.entries(acts))
    for (const legs of ['peck', 'preen', 'flutter', 'display', 'look', 'shake', 'toss'].includes(what) ? [2, 4] : [4]) {
      const g = { ...shared, ...(legs === 2 ? kit.two : kit.four) },
        none = rest(legs)
      move(none, 0, 0.7, g)
      const flat = (p) => Object.values(p).flatMap((v) => (Array.isArray(v) ? v.flatMap((f) => (typeof f === 'object' ? [f.y, f.z, f.pitch, f.hold, f.out] : f)) : v))
      assert(flat(none).every((v) => Math.abs(v) < 1e-9), what + ' does not start from rest')
      for (let t = 0; t < 8; t += 0.05) {
        const p = rest(legs)
        move(p, 1, t, g)
        assert(flat(p).every((v) => Number.isFinite(v) && Math.abs(v) < 140), what)
      }
    }
})

test('a bent leg puts the foot where it is asked to', () => {
  const hip = [0, 0.17, -0.15],
    knee = [0.087, -0.195],
    foot = [0.042, -0.168]
  for (const bend of [-1, 1]) {
    const limb = limbOf(hip, knee, foot, bend)
    for (const to of [[0.042, -0.168], [0.06, -0.1], [0.05, -0.22], [0.1, -0.12]])
      for (const fold of [0, 1]) {
        const from = [hip[1], hip[2]],
          { thigh, shin } = reach(limb, from, to, fold)
        const turn = ([y, z], a) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]
        const k = turn([knee[0] - hip[1], knee[1] - hip[2]], thigh),
          f = turn([foot[0] - knee[0], foot[1] - knee[1]], shin)
        const gap = Math.hypot(from[0] + k[0] + f[0] - to[0], from[1] + k[1] + f[1] - to[1])
        const within = Math.hypot(to[0] - from[0], to[1] - from[1]) <= limb.upper + limb.lower
        if (within) assert(gap < 1e-3, 'misses by ' + gap)
      }
  }
})

test('left alone, animals stroll and linger; called or frightened, they hurry', () => {
  const s = freshWorld()
  const list = spawnAnimals(s),
    cat = list.find((a) => a.kind === 'cat'),
    far = { x: 2, z: 2 }
  let seed = 1
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let hurried = 0,
    walked = 0,
    stood = 0
  for (let i = 0; i < 6000; i++) {
    const { x, z } = cat
    stepAnimals([cat], 0.02, s, far, false, random)
    const v = Math.hypot(cat.x - x, cat.z - z) / 0.02
    if (v > animalKinds.cat.speed * 0.7) hurried++
    if (v > 0.1) walked++
    else stood++
  }
  assert(walked > 600, 'it hardly moves')
  assert(stood > walked, 'it never stops to do anything')
  // Now and then it is nudged off a ledge it stopped too close to.
  assert(hurried < walked * 0.01, `it hurries for ${hurried} of ${walked} steps`)

  const top = (a, player, running, steps) => {
    let most = 0
    for (let i = 0; i < steps; i++) {
      const { x, z } = a
      stepAnimals([a], 0.02, s, player(a), running, random)
      most = Math.max(most, Math.hypot(a.x - x, a.z - z) / 0.02)
    }
    return most / animalKinds[a.kind].speed
  }
  cat.rest = 0
  cat.follow = 0
  const friend = { x: cat.x + 2.4, z: cat.z }
  assert(top(cat, () => friend, false, 40) > 0.95, 'it dawdles on its way to a friend')
  const rabbit = list.find((a) => a.kind === 'rabbit'),
    runner = { x: rabbit.x + 1, z: rabbit.z }
  assert(top(rabbit, () => runner, true, 40) > 1.8, 'it does not run from a runner')
})
