const TAU = Math.PI * 2,
  DEG = 180 / Math.PI
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// The player's stride, free of the engine so that tests can walk it. Lengths
// are in model units with the hip above z = 0 and the ground at y = 0.
export const MODEL_SCALE = 0.804
export const ANKLE = 0.105
// Where the sole touches the ground, seen from the ankle.
export const HEEL = -0.105
export const TOE = 0.185

// Legs this short cover ground by stepping faster and, past a brisk walk, by
// leaving the ground between steps. `support` is the part of a stride one foot
// stays planted and `travel` how far the ground passes under it meanwhile.
export function strideOf(v) {
  const pace = v / MODEL_SCALE
  const period = 0.28 + 0.8 / (1 + 0.9 * v)
  const wish = 0.68 * (1 - Math.exp(-v / 0.6))
  const support = pace > 1e-4 ? clamp(wish / (pace * period), 0.18, 0.66) : 0.66
  const run = smooth(0.5, 0.27, support)
  return {
    period,
    support,
    travel: pace * period * support,
    run,
    // 0 through a slow walk, 1 once the player is properly running.
    sprint: smooth(0.58, 0.9, run),
    // Standing still the feet rest side by side, whatever the phase.
    step: smooth(0, 0.7, v),
    pace,
  }
}

// The ankle with the sole tilted by `pitch` (toes down) about its heel or toe.
function rolled(z, pitch) {
  const pivot = pitch < 0 ? HEEL : TOE,
    c = Math.cos(pitch),
    s = Math.sin(pitch)
  return { z: z + pivot - pivot * c + ANKLE * s, y: ANKLE * c + pivot * s, pitch }
}
function planted({ travel, run, step }, w) {
  const strike = lerp(19, 7, run),
    push = lerp(38, 50, run)
  const pitch =
    step * (push * clamp((w - 0.45) / 0.55, 0, 1) ** 1.5 - strike * (1 - smooth(0, 0.24, w)))
  return rolled(travel * (0.5 - w) - lerp(0.05, 0.115, run) * step, pitch / DEG)
}
// The ankle of one foot at `u` of its stride, which starts as the heel lands.
// The sole rolls from heel to toe over a spot that stays put on the ground,
// then the foot swings forward to the next one.
export function footOf(stride, u) {
  const { support, run, sprint = 0, step, pace, period } = stride
  if (u < support) return { ...planted(stride, u / support), air: 0 }
  const from = planted(stride, 1),
    to = planted(stride, 0),
    r = (u - support) / (1 - support)
  // It leaves and arrives with the ground, so it trails behind for a moment
  // and is already on its way back when it lands.
  const drift = Math.min(pace * period * (1 - support), lerp(0.5, 0.95, run))
  // Running, the foot follows through behind the body before coming forward.
  const back = 0.065 * sprint * Math.sin(Math.PI * Math.min(1, r * 1.8))
  const z =
    from.z * (2 * r ** 3 - 3 * r * r + 1) +
    to.z * (3 * r * r - 2 * r ** 3) -
    drift * (r ** 3 - 2 * r * r + r + 0.35 * (r ** 3 - r * r)) -
    back
  const lift = step * (lerp(0.055, 0.17, run) + 0.035 * sprint) * Math.sin(Math.PI * r ** 0.82)
  const curl = step * (lerp(4, 24, run) + 19 * sprint) * Math.sin(Math.PI * Math.min(1, r / 0.7)) ** 2
  const pitch = lerp(from.pitch, to.pitch, smooth(0.05, 0.86, r)) + curl / DEG
  // A curled toe may point down further than the ankle has risen: keep the
  // sole above the ground while it is in the air.
  const sole = pitch < 0 ? ANKLE * Math.cos(pitch) + HEEL * Math.sin(pitch) : ANKLE * Math.cos(pitch) + TOE * Math.sin(pitch)
  return {
    z,
    y: Math.max(lerp(from.y, to.y, smooth(0.1, 1, r)) + lift, sole),
    pitch,
    air: Math.sin(Math.PI * r),
  }
}
// Walking, the body vaults over the straight leg. Running, it sinks into the
// landing and is highest while both feet are off the ground.
export function hipOf({ support, run, step }, phase) {
  const beat = Math.cos(2 * phase - TAU * support)
  return step * (lerp(-0.012, -0.048, Math.sqrt(run)) + lerp(0.013, -0.047, run) * beat)
}
// One use of a tool, `t` running from 0 to 1. `hit` moves the body and `tip`
// the arm with whatever it holds. Crops are sown, picked and watered on the
// move, a cell several times a second. Bending down for each would make the
// player limp, so `calm` falls to 0 and the stride is left alone, with a can
// held out and pouring for as long as `pour` says.
export function strokeOf(id, t, calm, pour) {
  const whole = id === 'hand' || id === 'can' ? calm : 1
  const prep = smooth(0, 0.26, t) * (1 - smooth(0.26, 0.49, t)) * whole
  const full = smooth(0.26, 0.53, t) * (1 - smooth(id === 'can' ? 0.81 : 0.6, 1, t))
  const after = smooth(0.54, 0.72, t) * (1 - smooth(0.72, 1, t)) * whole
  const hit = full * whole
  return { prep, hit, after, tip: id === 'can' ? lerp(pour, full, whole) : hit }
}
// A damped spring that stays stable however long a frame takes.
export function spring(state, target, speed, damping, dt) {
  const h = dt * speed * speed,
    f = 1 + 2 * dt * damping * speed,
    d = 1 / (f + dt * h)
  const x = (f * state.x + dt * state.v + dt * h * target) * d
  state.v = (state.v + h * (target - state.x)) * d
  return (state.x = x)
}
