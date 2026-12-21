// How the small animals hold themselves: their gaits, what they do while they
// stand about and how each shows that it is happy. Free of the engine, so the
// tests can walk and seat every one of them.
//
// Everything adds onto a pose. Angles are in degrees, lengths in tiles; `x` is
// nose down, `hx` the same for the head, `tx` for the tail.
const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const { sin, cos, abs, max, min } = Math

export function rest(legs) {
  return {
    x: 0, y: 0, z: 0, yaw: 0, roll: 0,
    hx: 0, hy: 0, hr: 0, hz: 0,
    tx: 0, ty: 0,
    // Ears tipped forward and turned out, wings lifted off the body.
    ear: [0, 0], splay: [0, 0], wing: 0,
    // A foot moves from where it stands, or by `hold` to a place that goes
    // with the body, such as a paw at the mouth. `out` spreads the leg.
    feet: Array.from({ length: legs }, () => ({ y: 0, z: 0, pitch: 0, hold: 0, hy: 0, hz: 0, out: 0 })),
  }
}

// ---------- 步态 ----------
// `usual` is the speed an animal trots at. Strolling it keeps more feet down,
// in a hurry it spends longer in the air. `g.scale` converts model-space
// stride travel to world tiles so scaled animals never slide their feet.
export function paceOf(g, v, usual) {
  const scale = g.scale || 1
  const quick = v / usual,
    hurry = smooth(0.95, 1.8, quick)
  const travel = g.travel * (1 - Math.exp(-4 * quick)) * (1 + 0.2 * hurry)
  const duty = g.bound ? lerp(0.38, 0.3, hurry) : lerp(0.66, 0.42, smooth(0.5, 1.5, quick))
  return {
    travel,
    duty,
    rate: travel > 1e-5 ? min(g.quick || 4.6, (v * duty) / (travel * scale)) : 0,
    trot: smooth(0.7, 1.05, quick),
    hurry,
  }
}
// Where in the stride each foot is. A walk is four beats, hind foot first; a
// trot moves diagonal pairs; an alpaca keeps the legs of one side together.
function beats(g, trot) {
  if (g.at.legs.length === 2) return [0, 0.5]
  if (g.bound) return [0, 0.07, 0.4, 0.4]
  if (g.pace) return [0.1, 0.6, 0, 0.5]
  return [lerp(0.25, 0.5, trot), lerp(0.75, 1, trot), 0, 0.5]
}
// One foot over a stride that starts as it lands: planted while the ground
// passes under it, then picked up, folded back and swung forward.
export function pawOf(u, { duty, travel }, lift, curl) {
  if (u < duty) {
    const w = u / duty
    return { z: travel * (0.5 - w), y: 0, pitch: 0, air: 0 }
  }
  const r = (u - duty) / (1 - duty),
    drift = travel * 0.5
  return {
    z: travel * (3 * r * r - 2 * r ** 3 - 0.5) - drift * (r ** 3 - 2 * r * r + r + 0.4 * (r ** 3 - r * r)),
    y: lift * sin(Math.PI * r ** 0.85),
    pitch: curl * sin(Math.PI * min(1, r / 0.8)),
    air: sin(Math.PI * r),
  }
}
export function walkPose(p, g, pace, u, gait) {
  const { hurry, trot } = pace
  const turn = u * TAU
  let hop = 0
  if (g.bound) {
    // Gather, push off with both hind feet, stretch out and land in front.
    hop = sin(Math.PI * clamp(((u + 1 - 0.62) % 1) / 0.5, 0, 1)) ** 1.3 * g.bob * (1 + 0.35 * hurry) * gait
    p.x += g.rock * cos(turn - 0.75) * gait
    p.y += hop - 0.012 * gait
    p.hx -= g.rock * 0.55 * cos(turn - 0.95) * gait
    for (const i of [0, 1]) p.ear[i] -= (16 + 26 * hurry + 15 * sin(turn - 0.3)) * gait
    p.tx += (g.sway || 0) * 1.3 * cos(turn - 2.1) * gait
  } else {
    const two = g.at.legs.length === 2,
      beat = cos(2 * turn - TAU * pace.duty)
    // The legs take the weight, so the back stays almost level. Only a trot
    // has a spring in it.
    p.y -= g.travel * 0.07 * gait
    p.y += (lerp(0.006, 0.017, trot) + 0.012 * hurry) * (g.bob || 1) * (trot > 0.5 ? -beat : beat) * gait
    p.x += (g.lean || 0) * hurry * gait
    const side = two ? cos(turn - Math.PI * pace.duty) : sin(turn)
    p.roll += g.waddle * side * gait
    p.yaw += g.twist * (two ? sin(turn) : cos(turn)) * gait * 0.6
    p.hr -= g.waddle * 0.8 * side * gait
    p.hy -= g.twist * (two ? sin(turn) : cos(turn)) * gait * 0.6
    if (g.thrust) {
      // A bird keeps its head still in the world and then throws it forward.
      const w = (2 * u + 0.15) % 1
      p.hz += g.thrust * (w < 0.68 ? 0.5 - w / 0.68 : smooth(0.68, 1, w) - 0.5) * gait
      p.hx += 4 * cos(2 * turn) * gait
    } else p.hx += g.nod * lerp(1, 0.55, trot) * cos(2 * turn - 1.1) * gait
    p.tx -= 8 * hurry * gait
    p.ty += (g.sway || 0) * sin(turn * (g.wag || 1) - 0.6) * gait
    for (const i of [0, 1]) p.ear[i] -= (4 * cos(2 * turn - 1.6) + 20 * hurry) * gait
    p.wing += (two ? 10 : 0) * hurry * abs(sin(turn * 2)) * gait
  }
  const at = beats(g, trot)
  p.feet.forEach((f, i) => {
    const hind = i > 1
    const paw = pawOf((u + at[i]) % 1, pace, g.lift * (1 + 0.5 * hurry), (hind ? 34 : 42) * (g.curl ?? 1))
    f.z += paw.z * gait
    f.y += paw.y * gait + hop * (g.bound ? max(0.25, paw.air) : 0)
    f.pitch += paw.pitch * gait
  })
}

// ---------- 闲时动作 ----------
const rotate = ([y, z], deg) => {
  const a = (deg * Math.PI) / 180
  return [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)]
}
// Tip the body about the hips, lowering them by `drop`.
function tip(p, g, deg, drop = 0, ahead = 0) {
  const [, hy, hz] = g.at.legs.at(-1),
    arm = [g.at.body[1] - hy, g.at.body[2] - hz],
    [y, z] = rotate(arm, deg)
  p.x += deg
  p.y += y - arm[0] - drop
  p.z += z - arm[1] + ahead
}
const raise = (f, k, y, z, pitch = 0) => {
  f.hold = max(f.hold, k)
  f.hy = y
  f.hz = z
  f.pitch += pitch * k
}
const hipOf = (g) => g.at.legs.at(-1)[1]

// `e` is how far the animal is into the pose, `t` the seconds it has held it.
export const acts = {
  // Turning the head one way, waiting, then the other way.
  look(p, e, t) {
    const aim = sin(t * 1.5) > 0 ? 1 : -1
    p.hy += 34 * aim * smooth(0, 0.35, abs(sin(t * 1.5))) * e
    p.hr += 7 * aim * e
    p.ear[0] += 12 * max(0, sin(t * 9)) * smooth(0.6, 1, sin(t * 2.1)) * e
    p.ear[1] += 12 * max(0, sin(t * 9 + 1)) * smooth(0.6, 1, cos(t * 1.7)) * e
  },
  sit(p, e, t, g) {
    tip(p, g, -34 * e, hipOf(g) * 0.5 * e, 0.012 * e)
    p.hx += 30 * e
    p.hy += 14 * sin(t * 0.9) * e
    p.hr += 5 * sin(t * 0.6) * e
    p.tx += 30 * e
    p.ty += 16 * sin(t * 2.2) * e
    for (const i of [2, 3]) p.feet[i].z += hipOf(g) * 0.3 * e
  },
  // Down on the belly with the paws tucked away.
  lie(p, e, t, g) {
    p.y -= g.belly * e
    p.hx += 4 * sin(t * 1.1) * e
    p.hy += 16 * sin(t * 0.7) * e
    p.ty += 10 * sin(t * 1.6) * e
    p.feet.forEach((f, i) => (f.z += (i > 1 ? -0.1 : 0.45) * g.at.legs[i][1] * e))
  },
  // Licking a paw and drawing it over the ear.
  wash(p, e, t, g) {
    acts.sit(p, e, 0, g)
    const lick = 0.5 + 0.5 * sin(t * 7)
    p.hx += (10 + 9 * lick) * e
    p.hr += 14 * e
    p.hy += 10 * e
    raise(p.feet[1], e, g.at.head[1] + 0.02 + 0.04 * lick, g.at.head[2] + 0.2, 30)
  },
  // Both paws at the face, as rabbits and squirrels do.
  rub(p, e, t, g) {
    tip(p, g, -24 * e, 0.012 * e)
    const rubbing = sin(t * 11)
    p.hx += (26 + 7 * rubbing) * e
    p.hr += 8 * sin(t * 2.6) * e
    for (const i of [0, 1]) {
      raise(p.feet[i], e, g.at.head[1] + 0.03 + 0.018 * rubbing * (i ? 1 : -0.4), g.at.head[2] + 0.12, 40)
      p.ear[i] -= (10 + 8 * rubbing) * e
    }
  },
  nibble(p, e, t, g) {
    tip(p, g, -10 * e, 0)
    const bite = sin(t * 26) * smooth(-0.4, 0.2, sin(t * 2.4))
    p.hx += (12 + 4 * bite) * e
    for (const i of [0, 1]) raise(p.feet[i], e, g.at.head[1] + 0.028 + 0.006 * bite, g.at.head[2] + 0.1, 50)
    p.tx += 5 * sin(t * 1.7) * e
  },
  // Up on the hind feet for a look around.
  stand(p, e, t, g) {
    const up = g.upright || 58
    tip(p, g, -up * e, hipOf(g) * 0.12 * e, 0.02 * e)
    p.hx += up * 0.82 * e
    p.hy += 24 * sin(t * 1.4) * e
    p.tx += up * 0.75 * e
    const wave = g.hug ? 0.02 * sin(t * 6) : 0
    for (const i of [0, 1]) {
      const [, y, z] = g.at.legs[i]
      raise(p.feet[i], e, y + (g.hug ? 0.05 + wave * (i ? 1 : -1) : -0.02), z + (g.hug ? 0.115 : 0.085), -30)
      if (g.hug) p.feet[i].out += 48 * e
    }
  },
  sniff(p, e, t, g) {
    p.hx += (20 + 3.5 * sin(t * 23) * smooth(-0.3, 0.3, sin(t * 2.9))) * e
    p.hz += 0.014 * e
    p.hy += 18 * sin(t * 1.3) * e
    p.x += 5 * e
    p.y -= 0.008 * e
    p.ear[0] += (8 + 10 * max(0, sin(t * 4))) * e
    p.ear[1] += 8 * e
  },
  // A long stretch with the chest on the ground and the tail in the air.
  stretch(p, e, t, g) {
    tip(p, g, 23 * e, -0.008 * e, -0.015 * e)
    p.hx -= 26 * e
    p.tx += 8 * e
    for (const i of [0, 1]) p.feet[i].z += g.at.legs[0][1] * 0.5 * e
  },
  // The same bow, but as an invitation to play.
  bow(p, e, t, g) {
    acts.stretch(p, e, t, g)
    p.ty += 34 * sin(t * 19) * e
    p.yaw += 4 * sin(t * 19) * e
    p.y += 0.012 * abs(sin(t * 6)) * e
  },
  shake(p, e, t) {
    const burst = e * smooth(0.1, 0.35, t) * (1 - smooth(1.0, 1.5, t))
    const s = sin(t * 36)
    p.roll += 9 * s * burst
    p.hr -= 17 * sin(t * 36 - 0.8) * burst
    p.hx += 12 * burst
    p.ty += 18 * s * burst
    p.splay[0] += 30 * sin(t * 36 - 1.4) * burst
    p.splay[1] += 30 * sin(t * 36 - 1.4) * burst
  },
  graze(p, e, t, g) {
    tip(p, g, 9 * e, -0.012 * e)
    p.hx += (g.graze + 3 * sin(t * 8.5) * smooth(-0.2, 0.3, sin(t * 1.9))) * e
    p.hy += 10 * sin(t * 0.9) * e
    p.ty += 12 * sin(t * 5) * smooth(0.2, 0.7, sin(t * 1.3)) * e
    p.feet[0].z += 0.3 * g.at.legs[0][1] * e
    p.feet[1].z += 0.02 * g.at.legs[0][1] * e
  },
  toss(p, e, t) {
    const s = sin(t * 5.2)
    p.hx -= (10 + 13 * s) * e
    p.hr += 8 * sin(t * 2.6) * e
    for (const i of [0, 1]) p.ear[i] -= 16 * s * e
  },
  // Tap, tap, tap at a crumb, then up for a look.
  peck(p, e, t, g) {
    const down = smooth(-0.5, 0.1, sin(t * 1.9 + 0.6)) * e
    tip(p, g, 34 * down, 0.2 * hipOf(g) * down)
    p.hx += (24 + 17 * max(0, sin(t * 15))) * down
    p.tx += 16 * down
    p.hy += 26 * sin(t * 1.9) * (e - down)
  },
  preen(p, e, t, g) {
    const s = sin(t * 12)
    p.hy += (118 + 8 * s) * e
    p.hx += (24 + 7 * s) * e
    p.wing += 20 * e
    p.roll -= 5 * e
  },
  flutter(p, e, t) {
    const beat = 0.5 + 0.5 * sin(t * 30)
    p.wing += (34 + 66 * beat) * e
    p.x -= 12 * e
    p.y += (0.014 + 0.016 * beat) * e
    p.hx += 4 * e
    p.feet.forEach((f, i) => (f.y += 0.026 * max(0, sin(t * 9 + i * Math.PI)) * e))
  },
  // Rattling the raised train while turning to show it off.
  display(p, e, t) {
    p.ty += 2.6 * sin(t * 42) * e
    p.tx += 7 * e
    p.yaw += 17 * sin(t * 1.5) * e
    p.hx -= 8 * e
    p.hy -= 12 * sin(t * 1.5) * e
  },
  flick(p, e, t) {
    p.tx += 19 * sin(t * 15) * smooth(-0.1, 0.4, sin(t * 3.4)) * e
    p.hy += 22 * sin(t * 1.6) * e
    for (const i of [0, 1]) p.ear[i] += 9 * max(0, sin(t * 7 + i)) * e
  },
  // ---------- 高兴的样子 ----------
  // A rabbit's happy leap, twisting in the air.
  binky(p, e, t) {
    const s = max(0, sin(t * 8.4)) * e
    p.y += 0.13 * s
    p.yaw += 24 * sin(t * 4.2) * s
    p.roll += 13 * sin(t * 4.2) * s
    p.x -= 9 * s
    p.feet.forEach((f, i) => {
      f.y += 0.13 * s
      f.z += (i > 1 ? -0.05 : 0.03) * s
      f.pitch += (i > 1 ? 45 : -10) * s
    })
    for (const i of [0, 1]) p.ear[i] -= 28 * s
  },
  // Leaning into the hand and treading from paw to paw.
  nuzzle(p, e, t) {
    const s = sin(t * 4)
    p.roll += 5 * s * e
    p.hr += 20 * s * e
    p.hx -= 11 * e
    p.hy += 12 * cos(t * 4) * e
    p.tx += (10 + 2.5 * sin(t * 34)) * e
    for (const i of [0, 1]) p.feet[i].y += 0.022 * max(0, sin(t * 8 + i * Math.PI)) * e
  },
  // Wagging so hard that the whole dog wags.
  wiggle(p, e, t) {
    const s = sin(t * 20)
    p.ty += 40 * s * e
    p.yaw += 8 * sin(t * 20 - 0.5) * e
    p.hy -= 8 * sin(t * 20 - 0.5) * e
    p.hx -= 13 * e
    p.hr += 9 * sin(t * 5) * e
    for (const i of [0, 1]) {
      p.feet[i].y += 0.036 * max(0, sin(t * 10 + i * Math.PI)) * e
      p.ear[i] -= 10 * e
    }
  },
  // Pawing the ground with a tossed head.
  prance(p, e, t, g) {
    acts.toss(p, e * 0.7, t)
    for (const i of [0, 1]) {
      const s = max(0, sin(t * 7.5 + i * Math.PI)) * e
      p.feet[i].y += 0.28 * g.at.legs[0][1] * s
      p.feet[i].z += 0.08 * g.at.legs[0][1] * s
      p.feet[i].pitch += 45 * s
    }
    p.ty += 26 * sin(t * 17) * e
  },
}
// [what, seconds]. The first few of each are its most common habits.
export const habits = {
  rabbit: [['sniff', 3], ['rub', 3.2], ['stand', 3], ['look', 2.6]],
  bird: [['peck', 3.4], ['preen', 2.6], ['look', 2.2], ['flutter', 1.1]],
  cat: [['sit', 5.5], ['wash', 4.5], ['lie', 7], ['stretch', 2.4], ['look', 2.6]],
  dog: [['sit', 5], ['sniff', 2.8], ['bow', 2.2], ['shake', 1.6], ['look', 2.4]],
  redpanda: [['sit', 5], ['stand', 3.2], ['sniff', 2.8], ['shake', 1.6], ['look', 2.6]],
  deer: [['graze', 5], ['look', 2.8], ['toss', 1.8]],
  sheep: [['graze', 5], ['lie', 7], ['shake', 1.6], ['look', 2.6]],
  alpaca: [['lie', 8], ['graze', 4.5], ['look', 3], ['toss', 1.8]],
  peacock: [['display', 5], ['peck', 3.4], ['look', 2.4]],
  squirrel: [['nibble', 3.6], ['flick', 2.4], ['stand', 2.8], ['rub', 2.6]],
}
export const delight = {
  rabbit: 'binky',
  bird: 'flutter',
  cat: 'nuzzle',
  dog: 'wiggle',
  redpanda: 'stand',
  deer: 'prance',
  sheep: 'prance',
  alpaca: 'toss',
  peacock: 'display',
  squirrel: 'flick',
}
// How a guest settles on a tea cushion.
export const seats = { cat: 'sit', dog: 'sit', redpanda: 'sit', deer: 'lie', sheep: 'lie', alpaca: 'lie' }

// ---------- 腿 ----------
// Angle of a joint seen from the side: 0 hangs straight down, positive is
// forward. Points are [y, z].
const slant = (a, b) => Math.atan2(b[1] - a[1], a[0] - b[0])
export function limbOf(hip, knee, foot, bend) {
  const a = [hip[1], hip[2]],
    c = foot
  if (!knee) return { length: Math.hypot(c[0] - a[0], c[1] - a[1]), slant: slant(a, c) }
  return {
    upper: Math.hypot(knee[0] - a[0], knee[1] - a[1]),
    lower: Math.hypot(c[0] - knee[0], c[1] - knee[1]),
    a: slant(a, knee),
    b: slant(knee, c),
    bend,
  }
}
// Turns of the thigh and the shin, in radians nose-down, that bring the foot
// to `to`. A paw held up folds the other way, like an elbow.
export function reach(limb, from, to, fold = 0) {
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]),
    way = slant(from, to)
  if (limb.length) return { thigh: limb.slant - way, shin: 0, stretch: clamp(d / limb.length, 0.55, 1.3) }
  const { upper, lower, a, b, bend } = limb
  const far = clamp(d, abs(upper - lower) + 1e-4, upper + lower - 1e-5)
  const open = Math.acos(clamp((upper * upper + far * far - lower * lower) / (2 * upper * far), -1, 1))
  const solve = (side) => {
    const first = way + side * open
    const knee = [from[0] - upper * cos(first), from[1] + upper * sin(first)],
      end = [from[0] - far * cos(way), from[1] + far * sin(way)]
    return [a - first, b - slant(knee, end)]
  }
  const near = (v) => Math.atan2(sin(v), cos(v))
  const [p, q] = solve(bend)
  if (!fold) return { thigh: near(p), shin: near(q), stretch: 1 }
  const [r, s] = solve(-bend)
  const mix = (m, n) => near(m) + near(n - m) * fold
  return { thigh: mix(p, r), shin: mix(q, s), stretch: 1 }
}
export const turnOf = rotate
