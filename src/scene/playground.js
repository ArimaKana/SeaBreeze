// Procedural 3D models and synchronized animations for all playground facilities.
// Uses the shared geometry constants in interactions.js so seated/riding players
// stay in exact lock-step with moving ponies, gondolas, teacups, swings and seesaws.
import { group, box, ball, cyl, lathe, rod, ring, shape, turn, tau } from './shapes.js'
import { computeVertexNormals, lerp, DEG } from './geometry.js'
import { RIDE_SPEC, gondolaPose, rideTilt, slidePoint, trampolineDip } from '../game/interactions.js'
import { areaKey } from '../game/world.js'

const cream = '#fff5de',
  white = '#fffdf7',
  oak = '#c8834a',
  oakDark = '#8d5332',
  honey = '#eab062',
  coral = '#f06b57',
  peach = '#ffb38a',
  butter = '#ffd966',
  mint = '#54c3a8',
  mintDark = '#379883',
  sky = '#73c2e6',
  lilac = '#bfa0e8',
  blush = '#f7a5bd',
  brass = '#e8b443',
  ink = '#3b4a54',
  sand = '#f7d894',
  sandShade = '#e3bc70',
  litBulb = '#ffe896'

const CANDY = [coral, butter, sky, lilac, mint, blush]
const sides = [-1, 1]

// ── Shared charming sub-shapes ────────────────────────────────────────────────
// A sampled surface with shared edges. Adjacent stripes meet at the same
// coordinates without overlapping faces or gaps along a curved profile.
function panel(p, color, cols, rows, point) {
  const positions = [], indices = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const a = positions.length / 3
      positions.push(...point(i / cols, j / rows))
      if (i === cols || j === rows) continue
      const b = a + cols + 1
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  return shape(p, computeVertexNormals({
    positions: new Float32Array(positions),
    indices: new Uint16Array(indices),
  }), color)
}

function star(p, c, x, y, z, r = 0.08) {
  panel(p, c, 10, 4, (u, v) => {
    const a = u * tau + turn
    const radius = r * (Math.round(u * 10) % 2 ? 0.54 : 1) * Math.min(1, 3.65 * Math.min(v, 1 - v))
    return [x + Math.cos(a) * radius, y + Math.sin(a) * radius, z + (v - 0.5) * r * 0.56]
  })
}

function pony(p, bodyCol, maneCol, saddleCol) {
  // The local origin is the top of the seat on both kinds of horse.
  ball(p, bodyCol, 0, -0.145, 0, 0.145, 0.13, 0.29, 14)
  box(p, brass, 0, -0.049, -0.02, 0.28, 0.055, 0.27, 0.025)
  box(p, saddleCol, 0, -0.02, -0.02, 0.27, 0.04, 0.26, 0.019)
  // Arched neck & head
  rod(p, bodyCol, [0, -0.13, 0.18], [0, 0.22, 0.33], 0.1, 0.076, 12)
  ball(p, bodyCol, 0, 0.24, 0.37, 0.105, 0.105, 0.136, 14)
  ball(p, peach, 0, 0.202, 0.47, 0.084, 0.067, 0.076, 12)
  ring(p, saddleCol, 0, 0.221, 0.443, 0.088, 0.012, 14).rotation.x = -0.3
  // Ears, eyes, cheeks
  for (const s of sides) {
    ball(p, bodyCol, s * 0.052, 0.337, 0.32, 0.03, 0.057, 0.028, 8).rotation.z = -s * 0.25
    ball(p, ink, s * 0.095, 0.26, 0.398, 0.018, 0.023, 0.016, 8)
    ball(p, blush, s * 0.096, 0.222, 0.39, 0.014, 0.015, 0.024, 7)
    ball(p, oakDark, s * 0.036, 0.215, 0.534, 0.01)
    ball(p, saddleCol, s * 0.128, -0.118, -0.061, 0.024, 0.08, 0.105, 10)
    ball(p, brass, s * 0.15, -0.12, -0.06, 0.021)
  }
  // Flowing mane & tail
  for (let i = 0; i < 4; i++) {
    ball(p, maneCol, 0, 0.307 - i * 0.075, 0.275 - i * 0.033, 0.056, 0.064, 0.062, 10)
  }
  rod(p, maneCol, [0, -0.1, -0.24], [0, -0.24, -0.36], 0.05, 0.032, 8)
  ball(p, maneCol, 0, -0.265, -0.37, 0.052, 0.065, 0.052, 8)
  // Galloping legs
  for (const s of sides) {
    for (const end of sides) {
      rod(p, bodyCol, [s * 0.082, -0.18, end * 0.14], [s * 0.084, -0.367, end * 0.24], 0.043, 0.03, 8)
      ball(p, oakDark, s * 0.084, -0.372, end * 0.24, 0.038, 0.029, 0.043, 8)
    }
  }
}

function ridingGear(p) {
  // Reins and footrests are in rider space, independent of the pony's scale.
  rod(p, brass, [-0.25, -0.306, 0.113], [0.25, -0.306, 0.113], 0.018)
  for (const side of sides) {
    rod(p, oakDark, [side * 0.123, -0.07, 0.04], [side * 0.204, -0.306, 0.113], 0.015)
    box(p, mintDark, side * 0.245, -0.306, 0.113, 0.151, 0.036, 0.13, 0.017)
    rod(p, brass, [side * 0.065, 0.232, 0.311], [side * 0.119, 0.344, 0.313], 0.018)
    rod(p, brass, [side * 0.119, 0.344, 0.313], [side * 0.208, 0.344, 0.348], 0.021)
    ball(p, coral, side * 0.208, 0.344, 0.348, 0.034)
  }
}

function plushBear(p) {
  const fur = '#d48d4d',
    soft = '#ffe3b3'
  ball(p, fur, 0, 0.14, 0, 0.14, 0.14, 0.12, 12)
  ball(p, soft, 0, 0.13, 0.08, 0.08, 0.09, 0.05, 8)
  ball(p, fur, 0, 0.34, 0, 0.15, 0.14, 0.14, 12)
  ball(p, soft, 0, 0.31, 0.12, 0.065, 0.048, 0.05, 8)
  ball(p, oakDark, 0, 0.33, 0.165, 0.024)
  for (const s of sides) {
    ball(p, fur, s * 0.11, 0.45, 0, 0.055, 0.055, 0.04, 8)
    ball(p, ink, s * 0.052, 0.36, 0.125, 0.017)
    ball(p, blush, s * 0.09, 0.315, 0.11, 0.026, 0.018, 0.014, 7)
    ball(p, fur, s * 0.14, 0.17, 0.04, 0.05, 0.085, 0.05, 8).rotation.z = s * 0.55
    ball(p, fur, s * 0.09, 0.04, 0.1, 0.055, 0.055, 0.06, 8)
  }
}

function pennantLine(p, y, x0, x1, z = 0, sag = 0.08) {
  const n = 7
  const point = (t) => [lerp(x0, x1, t), y - Math.sin(t * Math.PI) * sag, z]
  for (let i = 0; i < n; i++) {
    const left = point(i / n), right = point((i + 1) / n)
    rod(p, cream, left, right, 0.012)
    const flag = group(p, (left[0] + right[0]) / 2, (left[1] + right[1]) / 2, z)
    flag.rotation.z = Math.atan2(right[1] - left[1], right[0] - left[0])
    cyl(flag, CANDY[i % CANDY.length], 0, -0.075, 0, 0.006, 0.15, 0.103, 4).scale.z = 0.15
  }
}

// ── 1. Carousel (旋转木马, 3×3) ───────────────────────────────────────────────
const PONY_PALETTE = [
  [white, coral, mint],
  [blush, butter, sky],
  [mint, cream, coral],
  [butter, lilac, blush],
]

function carouselBase(p) {
  // Tiered octagonal/circular deck
  cyl(p, oak, 0, 0.07, 0, 1.42, 0.14, 1.38, 28)
  cyl(p, cream, 0, 0.21, 0, 1.34, 0.15, 1.32, 28)
  cyl(p, honey, 0, 0.295, 0, 1.28, 0.03, 1.28, 28)
  ring(p, brass, 0, 0.3, 0, 1.32, 0.025, 32).rotation.x = turn
  // Front boarding step on +Z
  box(p, oak, 0, 0.075, 1.38, 0.62, 0.15, 0.22, 0.03)
  box(p, cream, 0, 0.155, 1.37, 0.58, 0.03, 0.18, 0.012)
  // Central column with decorative fluted bands (tall enough for full rider headroom)
  cyl(p, cream, 0, 1.57, 0, 0.25, 2.54, 0.22, 20)
  for (const y of [0.46, 1.25, 2.05, 2.72]) ring(p, brass, 0, y, 0, 0.255, 0.026, 22).rotation.x = turn
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    box(p, i % 2 ? coral : mint, Math.sin(a) * 0.23, 1.57, Math.cos(a) * 0.23, 0.06, 2.08, 0.04, 0.012).rotation.y = a
  }
  // Bowed fabric panels flow into a continuous scalloped valance.
  cyl(p, mintDark, 0, 2.85, 0, 1.41, 0.14, 1.42, 48)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    const col = i % 2 ? coral : cream
    const g = group(p, 0, 2.95, 0).setRotation(0, a, 0)
    panel(g, col, 6, 6, (u, v) => {
      const angle = (u - 0.5) * tau / 16
      const r = 1.44 - v * 1.36
      const y = v * (0.38 + v * 0.34) + Math.sin(u * Math.PI) * (1 - v) * 0.04
      return [r * Math.sin(angle), y, r * Math.cos(angle)]
    })
    panel(g, col, 6, 1, (u, v) => {
      const angle = (u - 0.5) * tau / 16
      const y = v ? Math.sin(u * Math.PI) * 0.04 : -0.15 - Math.sin(u * Math.PI) * 0.13
      return [1.44 * Math.sin(angle), y, 1.44 * Math.cos(angle)]
    })
    ball(g, litBulb, 0, -0.12, 1.447, 0.054, 0.054, 0.046, 8).material = 'lit'
    if (i) ball(g, i % 2 ? coral : mint, 0, -2.74, 1.324, 0.054, 0.05, 0.022, 8)
  }
  ring(p, brass, 0, 2.971, 0, 1.436, 0.033, 64).rotation.x = turn
  ring(p, mint, 0, 2.76, 0, 1.37, 0.055, 48).rotation.x = turn
  ring(p, brass, 0, 0.315, 0, 0.57, 0.015, 36).rotation.x = turn
  // Crown finial + waving pennant
  cyl(p, brass, 0, 3.72, 0, 0.14, 0.22, 0.04, 16)
  ball(p, butter, 0, 3.86, 0, 0.11, 0.11, 0.11, 12)
  cyl(p, brass, 0, 4.02, 0, 0.018, 0.28, 0.018, 8)
  box(p, coral, 0.13, 4.08, 0, 0.24, 0.12, 0.025, 0.012)
}

function carouselPony(p, palette) {
  pony(group(p).setScale(1.18), ...palette)
  ridingGear(p)
  // A piston slides into the deck throughout the bob. Nothing crosses the rider.
  const s = RIDE_SPEC.carousel
  const bottom = s.deckY - s.saddleY - s.bob - 0.02
  rod(p, brass, [0, bottom, 0], [0, -0.24, 0], 0.047, 0.047, 12)
  cyl(p, mintDark, 0, -0.325, 0, 0.082, 0.072, 0.11, 12)
}

function carouselPosts(p) {
  for (let i = 0; i < 4; i++) {
    // Canopy supports turn between neighboring horses, clear of heads and hats.
    const g = group(p).setRotation(0, (i + 0.5) * turn, 0)
    cyl(g, brass, 0, 1.55, 1.12, 0.027, 2.52, 0.027, 10)
    for (const end of sides) {
      cyl(g, mint, 0, 1.55 + end * 1.16, 1.12, 0.059, 0.175, 0.059, 10)
      ball(g, butter, 0, 1.55 + end * 1.07, 1.12, 0.058)
    }
  }
}

function carouselPreview(p) {
  const s = RIDE_SPEC.carousel
  const phase = 0.23
  carouselPosts(group(p).setRotation(0, phase, 0))
  for (let i = 0; i < 4; i++) {
    const theta = phase + i * turn
    const y = s.saddleY + Math.sin(phase * 2 + i * Math.PI) * s.bob
    const g = group(p, Math.sin(theta) * s.radius, y, Math.cos(theta) * s.radius).setRotation(0, theta + turn, 0)
    carouselPony(g, PONY_PALETTE[i])
  }
}

// ── 2. Ferris Wheel (海风摩天轮, 5×2) ─────────────────────────────────────────
const GONDOLA_COLORS = [coral, butter, sky, lilac, mint, blush, peach, '#8ed87c']
const wheelZ = -0.565

function gondola(p, color) {
  const { carDrop, carZ } = RIDE_SPEC.ferrisWheel
  // A rear bearing leaves the entire passenger compartment open.
  rod(p, brass, [0, 0, wheelZ - carZ], [0, 0, -0.365], 0.056, 0.056, 12)
  for (const side of sides) {
    rod(p, brass, [0, 0, -0.38], [side * 0.32, -carDrop + 0.16, -0.38], 0.036, 0.032)
  }
  const seat = group(p, 0, -carDrop, 0)
  box(seat, color, 0, -0.275, 0.044, 0.9, 0.11, 0.84, 0.052)
  box(seat, cream, 0, -0.11, -0.118, 0.75, 0.22, 0.39, 0.05)
  box(seat, color, 0, 0.035, -0.34, 0.9, 0.54, 0.09, 0.04)
  for (const side of sides) {
    box(seat, color, side * 0.41, -0.065, 0.04, 0.085, 0.41, 0.84, 0.04)
    box(seat, cream, side * 0.41, 0.145, 0.04, 0.094, 0.067, 0.84, 0.032)
  }
  box(seat, color, 0, -0.063, 0.424, 0.89, 0.41, 0.084, 0.04)
  box(seat, cream, 0, 0.145, 0.424, 0.91, 0.07, 0.094, 0.032)
  box(seat, brass, 0, -0.21, 0.466, 0.82, 0.032, 0.022, 0.01)
  ball(seat, cream, 0, -0.042, 0.463, 0.143, 0.143, 0.023, 14)
  star(seat, color === butter ? coral : brass, 0, -0.04, 0.488, 0.118)
}

function ferrisBase(p) {
  const { hubY } = RIDE_SPEC.ferrisWheel
  box(p, oak, 0, 0.08, 0, 4.64, 0.16, 1.8, 0.045)
  box(p, honey, 0, 0.17, 0, 4.52, 0.045, 1.74, 0.022)
  box(p, oak, 0, 0.065, 0.9, 1.34, 0.13, 0.19, 0.03)
  box(p, cream, 0, 0.135, 0.9, 1.26, 0.03, 0.18, 0.012)
  // Cantilever the wheel from a braced rear tower. Keep the boarding
  // platform, handrails and every diagonal out of the moving baskets.
  const rear = -0.795
  for (const side of sides) {
    for (const x of [0.84, 2.08]) {
      box(p, mint, side * x, 0.46, 0.78, 0.11, 0.56, 0.11, 0.024)
      ball(p, litBulb, side * x, 0.78, 0.78, 0.085).material = 'lit'
    }
    rod(p, cream, [side * 2.08, 0.56, 0.78], [side * 0.84, 0.56, 0.78], 0.033)
    box(p, mintDark, side * 1.72, 0.28, -0.65, 0.49, 0.19, 0.52, 0.04)
    rod(p, cream, [side * 1.72, 0.18, rear], [0, hubY, rear], 0.127, 0.094, 12)
    rod(p, mint, [side * 1.42, 0.19, rear], [0, hubY - 0.45, rear], 0.061, 0.049, 10)
    rod(p, honey, [side * 1.26, 1.08, rear], [-side * 0.78, 2.18, rear], 0.032)
  }
  for (const y of [1.08, 2.18]) {
    const x = 1.72 * (hubY - y) / (hubY - 0.18)
    rod(p, mint, [-x, y, rear], [x, y, rear], 0.065)
  }
  rod(p, brass, [0, hubY, -0.863], [0, hubY, -0.36], 0.19, 0.19, 20)
  for (const z of [-0.82, -0.345]) {
    const sign = z < rear ? -1 : 1
    cyl(p, coral, 0, hubY, z, 0.396, 0.115, 0.396, 28).rotation.x = turn
    ring(p, brass, 0, hubY, z + sign * 0.048, 0.392, 0.04, 28)
    star(p, butter, 0, hubY, z + sign * 0.08, 0.317)
  }
}

function ferrisWheelRing(p) {
  const { radius: r, cars } = RIDE_SPEC.ferrisWheel
  ring(p, cream, 0, 0, wheelZ, r, 0.075, 64)
  ring(p, mint, 0, 0, wheelZ, r * 0.88, 0.054, 64)
  ring(p, brass, 0, 0, wheelZ, r * 0.52, 0.032, 48)
  for (let i = 0; i < cars * 2; i++) {
    const a = i * tau / (cars * 2)
    const x = Math.cos(a) * r, y = Math.sin(a) * r
    rod(p, i % 2 ? brass : mint, [0, 0, wheelZ], [x, y, wheelZ], 0.043, 0.024, 8)
    if (i % 2 === 0) {
      cyl(p, brass, x, y, wheelZ, 0.11, 0.17, 0.11, 12).rotation.x = turn
    }
    ball(p, litBulb, x * 0.94, y * 0.94, wheelZ + 0.035, 0.077, 0.077, 0.062, 8).material = 'lit'
  }
}

function ferrisPreview(p) {
  const s = RIDE_SPEC.ferrisWheel
  const phase = 0.15
  ferrisWheelRing(group(p, 0, s.hubY, 0).setRotation(0, 0, phase))
  for (let i = 0; i < s.cars; i++) {
    const car = gondolaPose(phase, i)
    gondola(group(p, car.x, car.y, s.carZ).setRotation(0, 0, car.roll / DEG), GONDOLA_COLORS[i])
  }
}

// ── 3. Teacup Ride (旋转咖啡杯, 3×3) ──────────────────────────────────────────
const CUP_PALETTE = [
  [blush, brass],
  [sky, brass],
  [butter, coral],
]

function bigTeacup(p, color, trim) {
  const s = RIDE_SPEC.teacupRide
  const seat = s.seatY - s.deckY
  lathe(p, white, 0, 0, 0, [
    [0, 0], [0.34, 0], [0.485, 0.032], [0.5, 0.056], [0.48, 0.068], [0.33, 0.035], [0, 0.035],
  ], 32)
  // Low porcelain floor around a raised bench gives the passenger a footwell.
  lathe(p, color, 0, 0, 0, [
    [0, 0.03], [0.335, 0.03], [0.395, 0.07], [0.445, 0.18], [0.47, 0.45],
    [0.46, 0.465], [0.43, 0.465], [0.42, 0.43], [0.409, 0.18], [0.369, 0.072], [0, 0.072],
  ], 32)
  ring(p, trim, 0, 0.46, 0, 0.447, 0.023, 32).rotation.x = turn
  ring(p, cream, 0, 0.178, 0, 0.444, 0.014, 32).rotation.x = turn
  box(p, cream, 0, (seat + 0.07) / 2, -0.13, 0.553, seat - 0.07, 0.32, 0.061)
  // A rim bracket supports the wheel from the front, clear of knees and skirts.
  rod(p, brass, [0, 0.45, 0.44], [0, 0.591, 0.298], 0.02)
  ring(p, brass, 0, 0.591, 0.298, 0.133, 0.017, 20).rotation.x = turn
  for (let i = 0; i < 3; i++) {
    const a = i * tau / 3
    rod(p, trim, [0, 0.591, 0.298], [Math.sin(a) * 0.13, 0.591, 0.298 + Math.cos(a) * 0.13], 0.011)
  }
  // Only the outer half of the handle is present, with both ends in the wall.
  panel(p, white, 14, 8, (u, v) => {
    const a = u * Math.PI
    const r = 0.119 + 0.029 * Math.cos(v * tau)
    return [0.029 * Math.sin(v * tau), 0.3 + r * Math.cos(a), -0.432 - 0.016 * Math.cos(a) - r * Math.sin(a)]
  })
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.5) * tau / 10
    ball(p, cream, Math.sin(a) * 0.456, 0.31, Math.cos(a) * 0.456, 0.046, 0.046, 0.014, 8).rotation.y = a
  }
}

function teacupBase(p) {
  // Grand 3×3 circular carnival turntable platform (matching carousel scale)
  cyl(p, mint, 0, 0.06, 0, 1.46, 0.12, 1.43, 40)
  cyl(p, cream, 0, 0.15, 0, 1.4, 0.06, 1.4, 40)
  ring(p, brass, 0, 0.184, 0, 1.415, 0.026, 40).rotation.x = turn
  ring(p, white, 0, 0.18, 0, 0.881, 0.016, 40).rotation.x = turn
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24
    ball(p, i % 2 ? cream : butter, Math.sin(a) * 1.445, 0.069, Math.cos(a) * 1.445, 0.037, 0.037, 0.026, 8).rotation.y = a
  }
  cyl(p, mint, 0, 0.215, 0, 0.23, 0.07, 0.19, 22)
  cyl(p, cream, 0, 0.47, 0, 0.155, 0.48, 0.165, 20)
  cyl(p, brass, 0, 0.735, 0, 0.17, 0.081, 0.2, 22)
  ring(p, brass, 0, 0.255, 0, 0.19, 0.02, 22).rotation.x = turn
  ball(p, cream, 0, 0.98, 0, 0.3, 0.26, 0.3, 22)
  ring(p, coral, 0, 0.98, 0, 0.302, 0.028, 26).rotation.x = turn
  ring(p, butter, 0, 1.12, 0, 0.24, 0.022, 26).rotation.x = turn
  cyl(p, coral, 0, 1.25, 0, 0.18, 0.065, 0.12, 20)
  ball(p, brass, 0, 1.34, 0, 0.068, 0.068, 0.068, 12)
  // Spout & handle high up on the teapot belly
  rod(p, cream, [0.22, 0.96, 0], [0.43, 1.18, 0], 0.058, 0.032, 12)
  ring(p, cream, -0.3, 1.0, 0, 0.13, 0.032, 20)
}

function teacupPreview(p) {
  const s = RIDE_SPEC.teacupRide
  for (let i = 0; i < s.cups; i++) {
    const a = (i * tau) / s.cups + 0.35
    bigTeacup(group(p, Math.sin(a) * s.radius, s.deckY, Math.cos(a) * s.radius).setRotation(0, a, 0), ...CUP_PALETTE[i])
  }
}

// ── 4. Swing (彩虹秋千, 2×1) ──────────────────────────────────────────────────
function swingFrame(p) {
  const topY = RIDE_SPEC.swing.pivotY
  for (const s of sides) {
    const x = s * 0.82
    rod(p, honey, [x + s * 0.04, 0.82, -0.279], [x + s * 0.04, 0.82, 0.279], 0.034, 0.034, 8)
    cyl(p, mint, x, topY, 0, 0.09, 0.15, 0.09, 12).rotation.z = turn
    cyl(p, mint, x, topY + 0.14, 0, 0.037, 0.28, 0.037, 10)
    ball(p, butter, x, topY + 0.31, 0, 0.067)
    for (const z of sides) {
      rod(p, oak, [x + s * 0.06, 0.04, z * 0.4], [x, topY, 0], 0.052, 0.044, 10)
      rod(p, mint, [x + s * 0.06, 0.01, z * 0.4], [x + s * 0.055, 0.235, z * 0.364], 0.079, 0.069)
      cyl(p, butter, x + s * 0.06, 0.032, z * 0.4, 0.095, 0.062, 0.091, 12)
    }
  }
  rod(p, oak, [-0.94, topY, 0], [0.94, topY, 0], 0.062, 0.062, 12)
  for (const s of sides) ball(p, butter, s * 0.94, topY, 0, 0.058)
  pennantLine(p, topY + 0.29, -0.82, 0.82, 0, 0.058)
}

function swingSeat(p) {
  const L = RIDE_SPEC.swing.ropeLen
  for (const s of sides) {
    // Flare the ropes above the grips to leave room for braids and hats.
    ring(p, brass, s * 0.68, 0, 0, 0.077, 0.018, 14).rotation.y = turn
    const joint = [s * 0.47, -L + 0.616, 0.157]
    rod(p, cream, [s * 0.68, -0.07, 0], joint, 0.019)
    ball(p, brass, ...joint, 0.034)
    rod(p, cream, joint, [s * 0.39, -L, -0.12], 0.015)
    rod(p, cream, joint, [s * 0.37, -L + 0.53, 0.21], 0.019)
    rod(p, cream, [s * 0.37, -L + 0.34, 0.21], [s * 0.39, -L, 0.11], 0.019)
    cyl(p, mint, s * 0.37, -L + 0.43, 0.21, 0.033, 0.21, 0.033, 10)
    for (const z of [-0.12, 0.11]) ball(p, brass, s * 0.39, -L + 0.037, z, 0.036)
  }
  box(p, honey, 0, -L - 0.02, 0, 0.94, 0.07, 0.36, 0.032)
  box(p, coral, 0, -L + RIDE_SPEC.swing.seatPad - 0.022, 0, 0.69, 0.044, 0.3, 0.02)
}

// ── 5. Slide (彩虹滑梯, 1×2) ──────────────────────────────────────────────────
function slideModel(p, preview = false) {
  const { topY, startZ, endY, endZ, rungs } = RIDE_SPEC.slide
  // Open tower with low rails. Tall posts or a roof would cross the rider's
  // head as they climb from the rear ladder and sit down on the platform.
  box(p, honey, 0, topY - 0.045, -0.56, 0.88, 0.09, 0.48, 0.022)
  for (const s of sides) {
    const x = s * 0.413
    for (const z of [-0.76, startZ]) {
      cyl(p, oak, x, 0.74, z, 0.052, 1.48, 0.048, 12)
      cyl(p, mint, x, 0.087, z, 0.075, 0.174, 0.069, 12)
      ball(p, butter, x, 1.503, z, 0.064)
    }
    box(p, mint, x, topY + 0.15, -0.54, 0.055, 0.24, 0.45, 0.022)
    box(p, cream, x, topY + 0.29, -0.54, 0.074, 0.054, 0.46, 0.024)
    rod(p, oak, [s * 0.272, 0.006, -0.94], [s * 0.272, topY - 0.04, -0.764], 0.035)
    cyl(p, mint, s * 0.34, 0.096, endZ - 0.088, 0.058, 0.192, 0.05, 10)
  }
  for (let i = 0; i < rungs; i++) {
    const t = (i + 0.54) / rungs
    box(p, i % 2 ? honey : butter, 0, t * (topY - 0.04), lerp(-0.94, -0.764, t), 0.56, 0.054, 0.094, 0.02)
  }
  // Rainbow surface and a single continuous underside with rolled edge rails.
  for (let i = 0; i < CANDY.length; i++) {
    panel(p, CANDY[i], 5, 1, (u, v) => {
      const { y, z } = slidePoint((i + u) / CANDY.length)
      return [(v - 0.5) * 0.736, y, z]
    })
  }
  panel(p, mintDark, 30, 1, (u, v) => {
    const { y, z } = slidePoint(u)
    return [(0.5 - v) * 0.736, y - 0.072, z]
  })
  for (const side of sides) {
    panel(p, cream, 30, 10, (u, v) => {
      const { y, z } = slidePoint(u)
      const a = v * tau
      return [side * 0.376 + Math.cos(a) * 0.053, y + 0.034 + Math.sin(a) * 0.119, z]
    })
    for (const { y, z } of [slidePoint(0), slidePoint(1)]) {
      ball(p, cream, side * 0.376, y + 0.034, z, 0.053, 0.119, 0.052, 12)
    }
  }
  box(p, blush, 0, endY - 0.036, endZ, 0.744, 0.072, 0.074, 0.035)
  box(p, mint, 0, topY - 0.19, -0.357, 0.82, 0.284, 0.074, 0.032)
  if (preview) slideStars(group(p, 0, topY + 0.15, -0.54))
}

function slideStars(p) {
  for (const side of sides) {
    const badge = group(p, side * 0.452, 0, 0).setRotation(0, side * turn, 0)
    star(badge, butter, 0, 0, 0, 0.124)
  }
}

// ── 6. Seesaw (跷跷板, 2×1) ───────────────────────────────────────────────────
function seesawBase(p) {
  const py = RIDE_SPEC.seesaw.pivotY
  box(p, oak, 0, 0.04, 0, 0.54, 0.08, 0.46, 0.025)
  for (const s of sides) {
    rod(p, mint, [s * 0.14, 0.06, -0.18], [0, py, -0.18], 0.042, 0.036, 8)
    rod(p, mint, [s * 0.14, 0.06, 0.18], [0, py, 0.18], 0.042, 0.036, 8)
    // Rubber landing cushions under each end
    cyl(p, coral, s * 0.775, 0.05, 0, 0.12, 0.1, 0.104, 14)
  }
  cyl(p, brass, 0, py, 0, 0.051, 0.46, 0.051, 12).rotation.x = turn
  for (const s of sides) {
    cyl(p, mintDark, 0, py, s * 0.219, 0.097, 0.048, 0.097, 16).rotation.x = turn
    star(p, butter, 0, py, s * 0.247, 0.079)
  }
}

function seesawPlank(p) {
  const sx = RIDE_SPEC.seesaw.seatX
  box(p, cream, 0, 0, 0, 1.74, 0.075, 0.245, 0.025)
  for (let i = -2; i <= 2; i++) {
    box(p, CANDY[i + 2], i * 0.19, 0.038, 0, 0.17, 0.015, 0.212, 0.006)
  }
  for (const s of sides) {
    box(p, s < 0 ? coral : mint, s * sx, RIDE_SPEC.seesaw.seatPad - 0.028, 0, 0.346, 0.056, 0.373, 0.027)
    const hx = s * (sx - (s < 0 ? 0.345 : 0.24))
    const grip = s < 0 ? 0.35 : 0.27
    for (const z of sides) {
      rod(p, brass, [hx, 0.04, z * 0.08], [hx, grip, z * 0.08], 0.021)
      ball(p, coral, hx, grip, z * 0.183, 0.032)
    }
    rod(p, butter, [hx, grip, -0.18], [hx, grip, 0.18], 0.029)
  }
  // Cute teddy sitting on the right seat facing the player (-X)!
  plushBear(group(p, sx, 0.085, 0).setRotation(0, -turn, 0))
}

// ── 7. Trampoline (弹跳蹦床, 2×2) ─────────────────────────────────────────────
function trampolineFrame(p) {
  const y = RIDE_SPEC.trampoline.matY
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6 + 0.26
    const x = Math.sin(a),
      z = Math.cos(a)
    rod(p, mintDark, [x * 0.82, y, z * 0.82], [x * 0.88, 0.044, z * 0.88], 0.038, 0.034, 8)
    ball(p, butter, x * 0.88, 0.044, z * 0.88, 0.044)
  }
  // Connected cushion segments overlap the mat even at maximum compression.
  for (let i = 0; i < 12; i++) {
    panel(p, CANDY[i % 6], 5, 12, (u, v) => {
      const a = (i + u) * tau / 12
      const r = 0.805 + 0.119 * Math.cos(v * tau)
      return [Math.sin(a) * r, y + 0.1 * Math.sin(v * tau), Math.cos(a) * r]
    })
  }
  ring(p, cream, 0, y - 0.062, 0, 0.896, 0.019, 48).rotation.x = turn
  // Three festive corner flag poles on the back rim
  for (const a of [-0.65, 0, 0.65]) {
    const x = Math.sin(a) * 0.86,
      z = -Math.cos(a) * 0.86
    rod(p, cream, [x, y, z], [x, y + 0.65, z], 0.016, 0.014, 6)
    box(p, a === 0 ? coral : butter, x + 0.09, y + 0.58, z, 0.18, 0.1, 0.018, 0.008)
  }
}

function trampolineMat(p) {
  cyl(p, sky, 0, -0.018, 0, 0.745, 0.036, 0.745, 48)
  ring(p, cream, 0, 0.004, 0, 0.56, 0.014, 36).rotation.x = turn
  const st = group(p, 0, 0.004, 0).setRotation(-turn, 0, 0).setScale(1, 1, 0.075)
  star(st, butter, 0, 0, 0, 0.316)
}

// ── 8. Spring Horse (摇摇木马, 1×1) ───────────────────────────────────────────
function springHorseBase(p) {
  cyl(p, oak, 0, 0.035, 0, 0.34, 0.07, 0.32, 20)
  cyl(p, mint, 0, 0.075, 0, 0.22, 0.03, 0.2, 18)
  const pivot = RIDE_SPEC.springHorse.pivotY
  panel(p, coral, 64, 8, (u, v) => {
    const a = u * tau * 3.5
    const r = 0.111 + Math.cos(v * tau) * 0.026
    return [Math.sin(a) * r, lerp(0.086, pivot - 0.02, u) + Math.sin(v * tau) * 0.026, Math.cos(a) * r]
  })
  cyl(p, butter, 0, pivot - 0.019, 0, 0.15, 0.052, 0.143, 18)
  ball(p, brass, 0, pivot, 0, 0.092)
}

function springHorseBody(p) {
  const { saddleY, pivotY } = RIDE_SPEC.springHorse
  const lift = saddleY - pivotY
  cyl(p, mintDark, 0, lift / 2 - 0.09, 0, 0.061, lift - 0.18, 0.077, 12)
  const g = group(p, 0, lift, 0)
  pony(group(g).setScale(1, 1, 0.91), cream, honey, coral)
  ridingGear(g)
}

// ── 9. Starfish Sandbox (海星沙坑, 2×2, 3 buildable sandcastle stages) ────────
function sandboxModel(p, stage = 0) {
  // Timber square sandbox frame with colorful corner seats
  for (const s of sides) {
    box(p, oak, 0, 0.11, s * 0.87, 1.88, 0.22, 0.14, 0.03)
    box(p, oak, s * 0.87, 0.11, 0, 0.14, 0.22, 1.615, 0.022)
    box(p, honey, 0, 0.212, s * 0.87, 1.42, 0.038, 0.139, 0.017)
    box(p, honey, s * 0.87, 0.212, 0, 0.139, 0.038, 1.42, 0.017)
  }
  const corners = [
    [-0.78, -0.78, coral],
    [0.78, -0.78, butter],
    [-0.78, 0.78, mint],
    [0.78, 0.78, sky],
  ]
  for (const [x, z, c] of corners) box(p, c, x, 0.235, z, 0.34, 0.05, 0.34, 0.02)
  // Golden sand bed
  box(p, sand, 0, 0.08, 0, 1.64, 0.14, 1.64, 0.02)
  for (const [x, z, r] of [
    [-0.45, 0.35, 0.22],
    [0.48, -0.32, 0.18],
    [0.4, 0.42, 0.16],
  ])
    ball(p, sandShade, x, 0.14, z, r, 0.04, r * 0.9, 10)
  // Sand bucket & shovel in front-left corner
  lathe(p, coral, -0.52, 0, 0.48, [
    [0, 0.146], [0.096, 0.146], [0.13, 0.34], [0.113, 0.34], [0.083, 0.168], [0, 0.168],
  ], 16)
  ball(p, sand, -0.52, 0.273, 0.48, 0.107, 0.044, 0.107, 14)
  ring(p, brass, -0.52, 0.319, 0.48, 0.134, 0.01, 18).rotation.x = 0.38
  ring(p, cream, -0.52, 0.34, 0.48, 0.125, 0.014, 16).rotation.x = turn
  rod(p, butter, [-0.34, 0.18, 0.56], [-0.22, 0.38, 0.5], 0.016, 0.016, 6)
  ball(p, sky, -0.36, 0.17, 0.58, 0.055, 0.022, 0.07, 8)
  ring(p, sky, -0.21, 0.395, 0.495, 0.04, 0.012, 12).rotation.z = -0.48
  star(group(p, 0.5, 0.174, 0.523).setRotation(-turn, 0, 0.4), coral, 0, 0, 0, 0.118)
  for (const [x, z] of [[0.32, 0.59], [-0.56, -0.33], [0.63, -0.09]]) {
    ball(p, cream, x, 0.153, z, 0.065, 0.037, 0.052, 9)
    ball(p, peach, x + 0.085, 0.155, z + 0.06, 0.043, 0.028, 0.033, 9)
  }

  // Sandcastle grows through 3 stages!
  if (stage === 0) {
    ball(p, sand, 0, 0.21, -0.05, 0.36, 0.18, 0.34, 14)
    cyl(p, sandShade, 0, 0.34, -0.05, 0.16, 0.22, 0.14, 14)
    cyl(p, peach, 0, 0.47, -0.05, 0.15, 0.08, 0.02, 12)
  } else if (stage === 1) {
    box(p, sand, 0, 0.28, -0.06, 0.72, 0.28, 0.54, 0.03)
    for (const s of sides) {
      cyl(p, sandShade, s * 0.34, 0.39, -0.06, 0.16, 0.49, 0.14, 14)
      cyl(p, coral, s * 0.34, 0.68, -0.06, 0.17, 0.18, 0.02, 14)
    }
    box(p, oakDark, 0, 0.24, 0.22, 0.14, 0.18, 0.03, 0.02)
  } else {
    box(p, sand, 0, 0.3, -0.06, 0.84, 0.32, 0.66, 0.03)
    for (const x of [-0.38, 0.38])
      for (const z of [-0.32, 0.2]) {
        cyl(p, sandShade, x, 0.41, z, 0.14, 0.538, 0.12, 12)
        ring(p, sand, x, 0.604, z, 0.124, 0.018, 14).rotation.x = turn
        ball(p, oakDark, x, 0.512, z + Math.sign(z) * 0.123, 0.036, 0.061, 0.015, 8)
        cyl(p, x < 0 ? sky : mint, x, 0.72, z, 0.15, 0.16, 0.02, 12)
      }
    cyl(p, sand, 0, 0.58, -0.06, 0.2, 0.56, 0.17, 16)
    cyl(p, coral, 0, 0.94, -0.06, 0.22, 0.24, 0.02, 16)
    rod(p, cream, [0, 1.04, -0.06], [0, 1.26, -0.06], 0.012, 0.012, 6)
    box(p, butter, 0.09, 1.2, -0.06, 0.18, 0.09, 0.018, 0.008)
    box(p, oakDark, 0, 0.25, 0.28, 0.16, 0.2, 0.03, 0.02)
    ball(p, oakDark, 0, 0.336, 0.279, 0.079, 0.07, 0.017, 10)
    for (const s of sides) {
      box(p, sand, s * 0.17, 0.49, 0.218, 0.087, 0.09, 0.106, 0.015)
      ball(p, oakDark, s * 0.064, 0.657, 0.109, 0.03, 0.054, 0.018, 9)
    }
    star(p, coral, 0, 0.434, 0.284, 0.056)
  }
}

// ── 10. Balloon Cart (气球小车, 2×1) ──────────────────────────────────────────
function balloonOrb(p, color, r = 0.14) {
  ball(p, color, 0, 0, 0, r, r * 1.14, r, 14)
  ball(p, white, -r * 0.33, r * 0.42, r * 0.844, r * 0.158, r * 0.236, r * 0.072, 8).setRotation(-0.39, -0.36, 0)
  cyl(p, color, 0, -r * 1.16, 0, 0.026, 0.04, 0.012, 8)
}

function balloonCartBase(p) {
  // Cart body
  box(p, cream, 0, 0.44, 0, 1.38, 0.54, 0.66, 0.06)
  box(p, mint, 0, 0.44, 0.335, 1.22, 0.4, 0.03, 0.02)
  star(p, butter, 0, 0.44, 0.36, 0.12)
  box(p, honey, 0, 0.74, 0, 1.5, 0.07, 0.76, 0.025)
  for (const s of sides) {
    const x = s * 0.536
    rod(p, brass, [x, 0.236, -0.41], [x, 0.236, 0.41], 0.032)
    for (const z of [-0.41, 0.41]) {
      ring(p, oak, x, 0.236, z, 0.2, 0.036, 20)
      ball(p, brass, x, 0.236, z, 0.052)
      for (let i = 0; i < 4; i++) {
        const a = (i * tau) / 8
        box(p, honey, x, 0.236, z, 0.38, 0.022, 0.022).rotation.z = a
      }
    }
    for (const z of [-0.26, 0.26]) {
      cyl(p, brass, s * 0.64, 1.15, z, 0.022, 0.81, 0.022, 10)
      cyl(p, mint, s * 0.64, 0.847, z, 0.041, 0.155, 0.039, 10)
    }
    ball(p, cream, s * 0.222, 0.44, 0.352, 0.038, 0.038, 0.016)
  }
  // Push handle on left side
  for (const z of [-0.22, 0.22]) rod(p, oak, [-0.68, 0.66, z], [-0.9, 0.84, z], 0.024, 0.024, 7)
  rod(p, coral, [-0.9, 0.84, -0.24], [-0.9, 0.84, 0.24], 0.026, 0.026, 8)
  // Barrel-vaulted canvas, with a scalloped fringe front and back.
  for (let i = 0; i < 7; i++) {
    const col = i % 2 ? cream : coral
    panel(p, col, 10, 1, (u, v) => {
      const z = (u - 0.5) * 0.864
      return [(i + v - 3.5) * 0.212, 1.636 - z * z * 0.885, z]
    })
    for (const s of sides) {
      ball(p, col, (i - 3) * 0.212, 1.44, s * 0.422, 0.112, 0.102, 0.053, 12)
    }
  }
  for (const s of sides) {
    panel(p, cream, 10, 1, (u, v) => {
      const z = (u - 0.5) * 0.864
      return [s * 0.742, lerp(1.45, 1.636 - z * z * 0.885, v), z]
    })
    rod(p, brass, [-0.75, 1.47, s * 0.424], [0.75, 1.47, s * 0.424], 0.019)
  }
  box(p, mint, 0, 1.463, 0, 1.49, 0.042, 0.85, 0.019)
  cyl(p, brass, 0.47, 1.66, 0, 0.037, 0.122, 0.03, 10)
  ball(p, butter, ...bouquetTie, 0.057)
  // Open candy bowl and two ribbon spools.
  lathe(p, sky, -0.325, 0.773, 0.06, [
    [0, 0], [0.08, 0], [0.143, 0.075], [0.157, 0.14], [0.14, 0.14], [0.127, 0.082], [0, 0.051],
  ], 16)
  for (let i = 0; i < 5; i++) {
    const a = i * tau / 5
    ball(p, CANDY[i], -0.325 + Math.sin(a) * 0.085, 0.922, 0.06 + Math.cos(a) * 0.085, 0.053)
  }
  ball(p, blush, -0.325, 0.98, 0.06, 0.062)
  for (const s of sides) {
    cyl(p, s < 0 ? blush : mint, s * 0.083 + 0.075, 0.862, 0.052, 0.056, 0.156, 0.056, 10)
    for (const y of [0.786, 0.942]) cyl(p, cream, s * 0.083 + 0.075, y, 0.052, 0.071, 0.023, 0.071, 10)
  }
  // Helium tank on right corner
  cyl(p, sky, 0.45, 0.956, 0.04, 0.095, 0.365, 0.095, 16)
  cyl(p, brass, 0.45, 1.17, 0.04, 0.032, 0.08, 0.032, 10)
}

const bouquetTie = [0.47, 1.723, 0]

function balloonBouquet(p) {
  // Two staggered tiers share a single fixed knot. Strings turn with the
  // balloons as a unit, so they never slide off the cart as the breeze blows.
  for (let i = 0; i < 6; i++) {
    const a = i * tau / 6
    const x = Math.sin(a) * 0.29, z = Math.cos(a) * 0.29
    const y = i % 2 ? 0.75 : 0.459
    const r = i % 2 ? 0.169 : 0.158
    rod(p, cream, [0, 0, 0], [x, y - r * 1.16, z], 0.008, 0.008, 6)
    balloonOrb(group(p, x, y, z), CANDY[i], r)
  }
}

// ── Public model builder ──────────────────────────────────────────────────────
export function playgroundModel(p, id, o = null, preview = false) {
  if (id === 'carousel') {
    carouselBase(p)
    if (preview) carouselPreview(p)
  } else if (id === 'ferrisWheel') {
    ferrisBase(p)
    if (preview) ferrisPreview(p)
  } else if (id === 'teacupRide') {
    teacupBase(p)
    if (preview) teacupPreview(p)
  } else if (id === 'swing') {
    swingFrame(p)
    if (preview) swingSeat(group(p, 0, RIDE_SPEC.swing.pivotY, 0))
  } else if (id === 'slide') {
    slideModel(p, preview)
  } else if (id === 'seesaw') {
    seesawBase(p)
    if (preview) seesawPlank(group(p, 0, RIDE_SPEC.seesaw.pivotY, 0).setRotation(0, 0, RIDE_SPEC.seesaw.idleTilt))
  } else if (id === 'trampoline') {
    trampolineFrame(p)
    if (preview) trampolineMat(group(p, 0, RIDE_SPEC.trampoline.matY, 0))
  } else if (id === 'springHorse') {
    springHorseBase(p)
    if (preview) springHorseBody(group(p, 0, RIDE_SPEC.springHorse.pivotY, 0))
  } else if (id === 'sandbox') {
    sandboxModel(p, o?.stage || 0)
  } else if (id === 'balloonCart') {
    balloonCartBase(p)
    if (preview) balloonBouquet(group(p, ...bouquetTie))
  }
}

// ── Synchronized runtime animation drivers ────────────────────────────────────
export function playgroundAnim(lib, entity, id, o, s, game) {
  const activeRider = () => {
    const area = areaKey(s)
    const act = game?.ui?.activity
    if (act && o && act.id === id && act.x === o.x && act.z === o.z && act.area === area) return act
    if (area === 'island' && o && game?.visitors?.length) {
      for (const v of game.visitors) {
        const va = v.activity
        if (va && va.id === id && va.x === o.x && va.z === o.z) return va
      }
    }
    return null
  }
  const rKey = o && s ? areaKey(s) + ':' + o.x + ',' + o.z : ''

  if (id === 'carousel') {
    const spec = RIDE_SPEC.carousel
    const posts = lib.spawn(entity, 'carousel-posts', carouselPosts)
    const ponies = PONY_PALETTE.map((pal, i) =>
      lib.spawn(entity, 'carousel-pony-' + i, (p) => carouselPony(p, pal)),
    )
    let phase = (rKey && game?.rides?.get(rKey)) || 0
    return (time, dt) => {
      const act = activeRider()
      if (act) phase = act.phase
      else {
        phase += dt * spec.idleSpeed
        if (rKey && game?.rides) game.rides.set(rKey, phase)
      }
      posts.transform.setRotation(0, phase * DEG, 0)
      for (let i = 0; i < 4; i++) {
        const theta = phase + (i * tau) / 4
        const y = spec.saddleY + Math.sin(phase * 2 + i * Math.PI) * spec.bob
        ponies[i].transform.setPosition(Math.sin(theta) * spec.radius, y, Math.cos(theta) * spec.radius)
        ponies[i].transform.setRotation(0, (theta + turn) * DEG, 0)
      }
    }
  }

  if (id === 'ferrisWheel') {
    const spec = RIDE_SPEC.ferrisWheel
    const wheel = lib.spawn(entity, 'ferris-ring', ferrisWheelRing)
    wheel.transform.setPosition(0, spec.hubY, 0)
    const cars = Array.from({ length: spec.cars }, (_, i) =>
      lib.spawn(entity, 'ferris-car-' + i, (p) => gondola(p, GONDOLA_COLORS[i % GONDOLA_COLORS.length])),
    )
    let phase = (rKey && game?.rides?.get(rKey)) || 0
    return (time, dt) => {
      const act = activeRider()
      if (act) phase = act.phase
      else {
        phase += dt * spec.idleSpeed
        if (rKey && game?.rides) game.rides.set(rKey, phase)
      }
      wheel.transform.setRotation(0, 0, phase * DEG)
      for (let i = 0; i < spec.cars; i++) {
        const car = gondolaPose(phase, i)
        cars[i].transform.setPosition(car.x, car.y, spec.carZ)
        cars[i].transform.setRotation(0, 0, car.roll)
      }
    }
  }

  if (id === 'teacupRide') {
    const spec = RIDE_SPEC.teacupRide
    const cups = CUP_PALETTE.map((t, i) => lib.spawn(entity, 'teacup-car-' + i, (p) => bigTeacup(p, ...t)))
    let phase = (rKey && game?.rides?.get(rKey)) || 0
    return (time, dt) => {
      const act = activeRider()
      if (act) phase = act.phase
      else {
        phase += dt * spec.idleSpeed
        if (rKey && game?.rides) game.rides.set(rKey, phase)
      }
      for (let i = 0; i < spec.cups; i++) {
        const orb = phase + (i * tau) / spec.cups
        const spin = phase * spec.selfSpin + i * 2
        cups[i].transform.setPosition(Math.sin(orb) * spec.radius, spec.deckY, Math.cos(orb) * spec.radius)
        cups[i].transform.setRotation(0, (orb + spin) * DEG, 0)
      }
    }
  }

  if (id === 'swing' || id === 'springHorse') {
    const swing = id === 'swing'
    const spec = RIDE_SPEC[id]
    const moving = swing
      ? lib.spawn(entity, 'swing-pendulum', swingSeat)
      : lib.spawn(entity, 'spring-horse-body', springHorseBody)
    moving.transform.setPosition(0, spec.pivotY, 0)
    let phase = (rKey && game?.rides?.get(rKey)) || 0
    let tilt = Math.sin(phase) * spec.idleAmp
    return (time, dt) => {
      const act = activeRider()
      if (act) {
        phase = act.phase
        tilt = rideTilt(id, act)
      } else {
        phase += dt * spec.idleSpeed
        tilt = lerp(tilt, Math.sin(phase) * spec.idleAmp, Math.min(1, dt * 5))
        if (rKey && game?.rides) game.rides.set(rKey, phase)
      }
      moving.transform.setRotation((swing ? -tilt : tilt) * DEG, 0, 0)
    }
  }

  if (id === 'slide') {
    const topper = lib.spawn(entity, 'slide-star', slideStars, false)
    topper.transform.setPosition(0, RIDE_SPEC.slide.topY + 0.15, -0.54)
    let ang = 0
    return (time, dt) => {
      ang += dt * (activeRider() ? 320 : 48)
      topper.transform.setRotation(ang, 0, 0)
    }
  }

  if (id === 'seesaw') {
    const spec = RIDE_SPEC.seesaw
    const plank = lib.spawn(entity, 'seesaw-plank', seesawPlank)
    plank.transform.setPosition(0, spec.pivotY, 0)
    let tilt = spec.idleTilt
    return (time, dt) => {
      const act = activeRider()
      tilt = act ? rideTilt(id, act) : lerp(tilt, spec.idleTilt, Math.min(1, dt * 5))
      plank.transform.setRotation(0, 0, tilt * DEG)
    }
  }

  if (id === 'trampoline') {
    const spec = RIDE_SPEC.trampoline
    const mat = lib.spawn(entity, 'trampoline-mat', trampolineMat)
    mat.transform.setPosition(0, spec.matY, 0)
    return () => {
      const act = activeRider()
      const dip = act ? trampolineDip(act.phase) : 0
      mat.transform.setPosition(0, spec.matY - dip, 0)
    }
  }

  if (id === 'balloonCart') {
    const bouquet = lib.spawn(entity, 'balloon-bouquet', balloonBouquet)
    bouquet.transform.setPosition(...bouquetTie)
    const flyers = CANDY.slice(0, 5).map((c, i) => {
      const e = lib.spawn(entity, 'balloon-fly-' + i, (p) => balloonOrb(p, c, 0.13), false)
      e.isActive = false
      return e
    })
    return (time) => {
      bouquet.transform.setRotation(Math.sin(time * 1.6) * 3.1, Math.sin(time * 0.8) * 9, Math.cos(time * 1.7) * 4)
      const launchAt = o?.launchAt || 0
      const age = launchAt ? (Date.now() - launchAt) / 1000 : 99
      flyers.forEach((f, i) => {
        const t = (age - i * 0.16) / 2.8
        f.isActive = t > 0 && t < 1
        if (!f.isActive) return
        const ang = i * 1.3 + t * 3
        f.transform.setPosition(-0.42 + Math.sin(ang) * (0.11 + t * 0.44), 1.736 + t * 2.9, Math.cos(ang) * (0.15 + t * 0.35))
        const sc = Math.sin(Math.min(1, t * 5) * (Math.PI / 2)) * (t > 0.78 ? (1 - t) / 0.22 : 1)
        f.transform.setScale(sc, sc, sc)
      })
    }
  }
}
