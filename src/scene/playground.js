// Procedural 3D models and synchronized animations for all playground facilities.
// Uses the shared geometry constants in interactions.js so seated/riding players
// stay in exact lock-step with moving ponies, gondolas, teacups, swings and seesaws.
import { group, box, ball, cyl, lathe, rod, ring, turn, tau } from './shapes.js'
import { lerp, smooth } from './geometry.js'
import { RIDE_SPEC } from '../game/interactions.js'
import { areaKey } from '../game/world.js'

const DEG = 180 / Math.PI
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
function star(p, c, x, y, z, r = 0.08) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + turn
    ball(p, c, x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.52, z, r * 0.52, r * 0.22, r * 0.2, 7).rotation.z = a
  }
  ball(p, c, x, y, z, r * 0.36, r * 0.36, r * 0.22, 8)
}

function pony(p, bodyCol, maneCol, saddleCol, withPole = false) {
  if (withPole) cyl(p, brass, 0, 0.72, 0, 0.024, 2.05, 0.024, 10)
  // Rounded horse body facing +Z, saddle centered at local y = 0.
  ball(p, bodyCol, 0, -0.08, 0, 0.145, 0.13, 0.26, 14)
  // Saddle + gold trim
  box(p, saddleCol, 0, 0.025, -0.02, 0.26, 0.06, 0.24, 0.025)
  box(p, brass, 0, 0.055, -0.02, 0.22, 0.022, 0.2, 0.01)
  // Arched neck & head
  rod(p, bodyCol, [0, -0.03, 0.16], [0, 0.21, 0.26], 0.085, 0.065, 10)
  ball(p, bodyCol, 0, 0.24, 0.32, 0.085, 0.082, 0.135, 12)
  ball(p, peach, 0, 0.21, 0.43, 0.055, 0.052, 0.065, 10)
  // Ears, eyes, cheeks
  for (const s of sides) {
    ball(p, bodyCol, s * 0.052, 0.33, 0.27, 0.028, 0.052, 0.024, 8).rotation.z = -s * 0.25
    ball(p, ink, s * 0.065, 0.26, 0.36, 0.018, 0.02, 0.014, 7)
    ball(p, blush, s * 0.072, 0.225, 0.37, 0.022, 0.016, 0.012, 7)
  }
  // Flowing mane & tail
  for (let i = 0; i < 4; i++) {
    ball(p, maneCol, 0, 0.29 - i * 0.065, 0.21 - i * 0.03, 0.042, 0.048, 0.055, 8)
  }
  rod(p, maneCol, [0, -0.04, -0.24], [0, -0.2, -0.34], 0.042, 0.024, 8)
  ball(p, maneCol, 0, -0.22, -0.35, 0.045, 0.055, 0.045, 8)
  // Galloping legs
  for (const s of sides) {
    rod(p, bodyCol, [s * 0.085, -0.14, 0.14], [s * 0.09, -0.31, 0.24], 0.036, 0.026, 8)
    ball(p, oakDark, s * 0.09, -0.32, 0.25, 0.03, 0.026, 0.034, 7)
    rod(p, bodyCol, [s * 0.085, -0.14, -0.15], [s * 0.09, -0.32, -0.22], 0.036, 0.026, 8)
    ball(p, oakDark, s * 0.09, -0.33, -0.23, 0.03, 0.026, 0.034, 7)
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
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const x = x0 + (x1 - x0) * t
    const dy = -Math.sin(t * Math.PI) * sag
    cyl(p, CANDY[i % CANDY.length], x, y + dy - 0.06, z, 0.008, 0.13, 0.075, 4)
  }
  rod(p, cream, [x0, y, z], [x1, y, z], 0.01)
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
  // Striped circus canopy roof
  cyl(p, cream, 0, 2.86, 0, 1.44, 0.22, 1.44, 24)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    const col = i % 2 ? coral : cream
    const g = group(p, 0, 2.97, 0).setRotation(0, a, 0)
    rod(g, col, [0, 0.72, 0], [0, -0.02, 1.44], 0.08, 0.26, 6)
    // Scalloped drop & glowing bulb around outer rim
    ball(g, col, 0, -0.17, 1.42, 0.145, 0.12, 0.07, 10)
    if (i % 2 === 0) ball(g, litBulb, 0, -0.05, 1.47, 0.045, 0.045, 0.045, 8).material = 'lit'
  }
  ring(p, brass, 0, 2.98, 0, 1.45, 0.03, 32).rotation.x = turn
  // Crown finial + waving pennant
  cyl(p, brass, 0, 3.72, 0, 0.14, 0.22, 0.04, 16)
  ball(p, butter, 0, 3.86, 0, 0.11, 0.11, 0.11, 12)
  cyl(p, brass, 0, 4.02, 0, 0.018, 0.28, 0.018, 8)
  box(p, coral, 0.13, 4.08, 0, 0.24, 0.12, 0.025, 0.012)
}

function carouselPreview(p) {
  const s = RIDE_SPEC.carousel
  for (let i = 0; i < 4; i++) {
    const theta = 0.35 + (i * tau) / 4
    const g = group(p, Math.sin(theta) * s.radius, s.saddleY + (i % 2 ? 0.08 : -0.08), Math.cos(theta) * s.radius)
      .setRotation(0, theta + turn, 0)
    pony(g, ...PONY_PALETTE[i], true)
  }
}

// ── 2. Ferris Wheel (海风摩天轮, 5×2) ─────────────────────────────────────────
const GONDOLA_COLORS = [coral, butter, sky, lilac, mint, blush, peach, '#8ed87c']

function gondola(p, color) {
  // Pivot is at (0, 0, 0); open-top scenic carnival basket hangs at -carDrop (-0.46)
  // so riders sit snugly inside with full headroom and panoramic visibility!
  const drop = RIDE_SPEC.ferrisWheel.carDrop
  cyl(p, brass, 0, 0, 0, 0.032, 0.54, 0.032, 10).rotation.x = turn
  for (const s of sides) {
    rod(p, brass, [0, 0, -0.21], [s * 0.27, -drop + 0.18, -0.21], 0.018, 0.018, 6)
    rod(p, brass, [0, 0, 0.21], [s * 0.27, -drop + 0.18, 0.21], 0.018, 0.018, 6)
  }
  // Open-top scenic basket: hull, cushioned bench, high back with brass trim, side walls & front rail
  box(p, color, 0, -drop - 0.045, 0, 0.62, 0.18, 0.46, 0.045)
  box(p, cream, 0, -drop + 0.055, -0.02, 0.52, 0.055, 0.32, 0.022)
  box(p, color, 0, -drop + 0.12, -0.21, 0.6, 0.26, 0.06, 0.024)
  box(p, brass, 0, -drop + 0.245, -0.21, 0.56, 0.026, 0.045, 0.01)
  for (const s of sides) box(p, cream, s * 0.28, -drop + 0.105, 0, 0.055, 0.21, 0.42, 0.02)
  box(p, brass, 0, -drop + 0.125, 0.21, 0.58, 0.034, 0.034, 0.014)
}

function ferrisBase(p) {
  const hubY = RIDE_SPEC.ferrisWheel.hubY
  // Grand boarding wooden platform (fits cleanly within 5×2 tiles)
  box(p, oak, 0, 0.08, 0, 4.64, 0.16, 1.68, 0.045)
  box(p, honey, 0, 0.17, 0, 4.52, 0.045, 1.56, 0.022)
  // Wide front boarding step on +Z
  box(p, oak, 0, 0.075, 0.88, 1.34, 0.15, 0.22, 0.03)
  box(p, cream, 0, 0.155, 0.87, 1.26, 0.03, 0.18, 0.012)
  // Decorative entry fence posts, warm corner bulbs, railings & sturdy twin A-frame towers
  for (const s of sides) {
    for (const z of [-0.68, 0.68]) {
      box(p, mint, s * 2.08, 0.48, z, 0.12, 0.58, 0.12, 0.024)
      const orb = ball(p, z > 0 ? litBulb : butter, s * 2.08, 0.81, z, 0.08)
      if (z > 0) orb.material = 'lit'
    }
    // Side & front safety rails leaving the central boarding steps wide open
    rod(p, cream, [s * 2.08, 0.54, -0.68], [s * 2.08, 0.54, 0.68], 0.032, 0.032, 8)
    rod(p, cream, [s * 2.08, 0.54, 0.68], [s * 0.84, 0.54, 0.68], 0.032, 0.032, 8)
    box(p, mint, s * 0.84, 0.44, 0.68, 0.1, 0.48, 0.1, 0.02)
    ball(p, butter, s * 0.84, 0.72, 0.68, 0.068)
    // Twin A-frame support legs front & back
    for (const z of [-0.56, 0.56]) {
      rod(p, cream, [s * 1.72, 0.17, z], [0, hubY, z * 0.84], 0.105, 0.086, 12)
      // Two tiers of horizontal mint cross-beams + diagonal X-braces
      rod(p, mint, [s * 1.32, 1.08, z * 0.96], [-s * 1.32, 1.08, z * 0.96], 0.048, 0.048, 8)
      rod(p, mint, [s * 0.84, 2.18, z * 0.91], [-s * 0.84, 2.18, z * 0.91], 0.042, 0.042, 8)
      rod(p, honey, [s * 1.24, 1.08, z * 0.96], [-s * 0.78, 2.18, z * 0.91], 0.028, 0.028, 6)
    }
    rod(p, mint, [s * 1.72, 0.22, -0.56], [s * 1.72, 0.22, 0.56], 0.065, 0.065, 8)
  }
  // Central golden hub, axle & twin star medallions
  cyl(p, brass, 0, hubY, 0, 0.18, 1.18, 0.18, 20).rotation.x = turn
  for (const z of [-0.5, 0.5]) {
    cyl(p, coral, 0, hubY, z, 0.32, 0.11, 0.32, 24).rotation.x = turn
    ring(p, brass, 0, hubY, z + Math.sign(z) * 0.04, 0.32, 0.032, 28)
    star(p, butter, 0, hubY, z + Math.sign(z) * 0.075, 0.2)
  }
}

function ferrisWheelRing(p) {
  const R = RIDE_SPEC.ferrisWheel.radius
  for (const z of [-0.26, 0.26]) {
    ring(p, cream, 0, 0, z, R, 0.068, 48)
    ring(p, mint, 0, 0, z, R * 0.87, 0.042, 44)
    ring(p, brass, 0, 0, z, R * 0.52, 0.026, 36)
  }
  const spokes = RIDE_SPEC.ferrisWheel.cars * 2
  for (let i = 0; i < spokes; i++) {
    const a = (i * tau) / spokes
    const x = Math.cos(a) * R,
      y = Math.sin(a) * R
    for (const z of [-0.26, 0.26]) {
      rod(p, brass, [0, 0, z], [x, y, z], 0.026, 0.022, 6)
    }
    if (i % 2 === 0) {
      rod(p, brass, [x, y, -0.27], [x, y, 0.27], 0.03, 0.03, 8)
    }
    // Festive warm bulbs glowing all around both sides of the giant wheel rim
    for (const z of [-0.3, 0.3]) {
      ball(p, litBulb, x * 0.935, y * 0.935, z, 0.06, 0.06, 0.06, 8).material = 'lit'
    }
  }
}

function ferrisPreview(p) {
  const s = RIDE_SPEC.ferrisWheel
  ferrisWheelRing(group(p, 0, s.hubY, 0))
  for (let i = 0; i < s.cars; i++) {
    const a = (i * tau) / s.cars + 0.25
    gondola(group(p, Math.cos(a) * s.radius, s.hubY + Math.sin(a) * s.radius, 0), GONDOLA_COLORS[i % GONDOLA_COLORS.length])
  }
}

// ── 3. Teacup Ride (旋转咖啡杯, 3×3) ──────────────────────────────────────────
function bigTeacup(p, color, trim) {
  // Spacious curved porcelain saucer (r = 0.50) well within the 3×3 orbit radius (0.88).
  lathe(
    p,
    white,
    0,
    0,
    0,
    [
      [0, 0.005],
      [0.34, 0.006],
      [0.47, 0.036],
      [0.5, 0.052],
      [0.48, 0.06],
      [0.33, 0.032],
      [0, 0.028],
    ],
    28,
  )
  // Spacious genuine hollow open-top teacup shell (inner cavity r = 0.41 so full skirts sit cleanly inside!).
  lathe(
    p,
    color,
    0,
    0,
    0,
    [
      [0, 0.035],
      [0.29, 0.04],
      [0.38, 0.14],
      [0.44, 0.28],
      [0.46, 0.4],
      [0.448, 0.42],
      [0.42, 0.42],
      [0.408, 0.39],
      [0.382, 0.24],
      [0.325, 0.13],
      [0, 0.13],
    ],
    30,
  )
  // Decorative gilded lip rim
  ring(p, trim, 0, 0.415, 0, 0.436, 0.022, 30).rotation.x = turn
  // Cozy cream inner bench cushion resting on the hollow floor
  cyl(p, cream, 0, 0.15, 0, 0.33, 0.038, 0.33, 24)
  // Golden spin wheel positioned neatly ahead of the seated rider (+Z)
  cyl(p, brass, 0, 0.24, 0.21, 0.022, 0.18, 0.022, 10)
  ring(p, brass, 0, 0.335, 0.21, 0.082, 0.017, 18).rotation.x = turn
  // Porcelain cup handle on -Z backrest side (clears central pillar & adjacent cups with huge margin)
  ring(p, white, 0, 0.25, -0.45, 0.095, 0.028, 18).rotation.y = turn
  // Painted polka dots around curved outer wall
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    ball(p, cream, Math.sin(a) * 0.43, 0.27, Math.cos(a) * 0.43, 0.038, 0.038, 0.018, 8).rotation.y = a
  }
}

function teacupBase(p) {
  // Grand 3×3 circular carnival turntable platform (matching carousel scale)
  cyl(p, mint, 0, 0.06, 0, 1.46, 0.12, 1.43, 40)
  cyl(p, cream, 0, 0.15, 0, 1.4, 0.06, 1.4, 40)
  ring(p, brass, 0, 0.184, 0, 1.415, 0.026, 40).rotation.x = turn
  // Slender central pedestal lifting the striped teapot clear above all teacup rims!
  cyl(p, mint, 0, 0.215, 0, 0.23, 0.07, 0.19, 22)
  cyl(p, cream, 0, 0.47, 0, 0.145, 0.48, 0.135, 20)
  ring(p, brass, 0, 0.255, 0, 0.19, 0.02, 22).rotation.x = turn
  ring(p, brass, 0, 0.71, 0, 0.17, 0.022, 22).rotation.x = turn
  // Elevated centerpiece striped teapot (y = 0.72..1.36, zero overlap with cups below y = 0.60)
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
  const tones = [
    [blush, brass],
    [sky, brass],
    [butter, coral],
  ]
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + 0.35
    bigTeacup(group(p, Math.sin(a) * s.radius, s.deckY, Math.cos(a) * s.radius).setRotation(0, a, 0), ...tones[i])
  }
}

// ── 4. Swing (彩虹秋千, 2×1) ──────────────────────────────────────────────────
function swingFrame(p) {
  const topY = RIDE_SPEC.swing.pivotY
  for (const s of sides) {
    const x = s * 0.82
    rod(p, oak, [x + s * 0.06, 0, -0.4], [x, topY, 0], 0.052, 0.044, 10)
    rod(p, oak, [x + s * 0.06, 0, 0.4], [x, topY, 0], 0.052, 0.044, 10)
    rod(p, honey, [x + s * 0.03, 0.82, -0.24], [x + s * 0.03, 0.82, 0.24], 0.034, 0.034, 8)
    cyl(p, mint, x, topY, 0, 0.072, 0.12, 0.072, 12).rotation.z = turn
  }
  rod(p, oak, [-0.94, topY, 0], [0.94, topY, 0], 0.056, 0.056, 12)
  for (const s of sides) ball(p, butter, s * 0.96, topY, 0, 0.072)
  pennantLine(p, topY - 0.03, -0.76, 0.76, 0.05, 0.06)
}

function swingSeat(p) {
  // Pivot is at (0, 0, 0); seat hangs at y = -RIDE_SPEC.swing.ropeLen.
  // Ropes are spaced cleanly outside seated skirts and line up with the rider's hands.
  const L = RIDE_SPEC.swing.ropeLen
  for (const s of sides) {
    ring(p, brass, s * 0.32, 0, 0, 0.05, 0.015, 14).rotation.y = turn
    rod(p, cream, [s * 0.32, -0.02, 0], [s * 0.32, -L, 0], 0.016, 0.016, 8)
    box(p, brass, s * 0.32, -L + 0.05, 0, 0.045, 0.06, 0.045, 0.01)
  }
  box(p, honey, 0, -L - 0.02, 0, 0.78, 0.07, 0.34, 0.025)
  box(p, coral, 0, -L + 0.025, 0, 0.62, 0.045, 0.28, 0.02)
}

// ── 5. Slide (彩虹滑梯, 1×2) ──────────────────────────────────────────────────
function slideModel(p, preview = false) {
  // Back play tower centered around z = -0.48
  const deckY = 1.06
  for (const x of [-0.36, 0.36]) {
    for (const z of [-0.74, -0.22]) {
      cyl(p, oak, x, 0.82, z, 0.048, 1.64, 0.044, 10)
    }
    // Side safety rails on deck
    box(p, mint, x, deckY + 0.26, -0.48, 0.05, 0.26, 0.54, 0.015)
  }
  // Top deck floor
  box(p, honey, 0, deckY, -0.48, 0.78, 0.08, 0.58, 0.025)
  // Striped mini roof awning
  for (let i = 0; i < 5; i++) {
    const x = -0.32 + i * 0.16
    box(p, i % 2 ? cream : coral, x, 1.66, -0.48, 0.165, 0.07, 0.74, 0.02)
  }
  // Rear ladder steps leading up to deck
  for (const s of sides) rod(p, oak, [s * 0.24, 0, -0.92], [s * 0.24, deckY, -0.74], 0.032, 0.03, 8)
  for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4
    box(p, butter, 0, t * deckY, -0.92 + t * 0.18, 0.48, 0.055, 0.09, 0.018)
  }
  // Smooth rainbow slide chute from (0, 1.04, -0.20) down to (0, 0.20, +0.86)
  const steps = 12
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1)
    const z = -0.2 + t * 1.06
    const y = 1.02 - 0.84 * t + Math.sin(t * Math.PI) * 0.06
    const col = CANDY[Math.min(5, Math.floor(t * 5.99))]
    box(p, col, 0, y, z, 0.56, 0.06, 0.2, 0.02).rotation.x = 0.64 - t * 0.28
    for (const s of sides) {
      box(p, cream, s * 0.3, y + 0.09, z, 0.06, 0.16, 0.2, 0.02).rotation.x = 0.64 - t * 0.28
    }
  }
  // Front support legs under bottom of chute
  for (const s of sides) rod(p, mint, [s * 0.26, 0, 0.76], [s * 0.26, 0.26, 0.76], 0.036, 0.036, 8)
  if (preview) star(p, butter, 0, 1.84, -0.48, 0.14)
}

// ── 6. Seesaw (跷跷板, 2×1) ───────────────────────────────────────────────────
function seesawBase(p) {
  const py = RIDE_SPEC.seesaw.pivotY
  box(p, oak, 0, 0.04, 0, 0.54, 0.08, 0.46, 0.025)
  for (const s of sides) {
    rod(p, mint, [s * 0.14, 0.06, -0.18], [0, py, -0.18], 0.042, 0.036, 8)
    rod(p, mint, [s * 0.14, 0.06, 0.18], [0, py, 0.18], 0.042, 0.036, 8)
    // Rubber landing cushions under each end
    cyl(p, coral, s * 0.72, 0.045, 0, 0.12, 0.09, 0.1, 14)
  }
  cyl(p, brass, 0, py, 0, 0.045, 0.46, 0.045, 12).rotation.x = turn
}

function seesawPlank(p) {
  const sx = RIDE_SPEC.seesaw.seatX
  box(p, cream, 0, 0, 0, 1.74, 0.075, 0.34, 0.025)
  for (let i = -3; i <= 3; i++) {
    box(p, CANDY[(i + 6) % 6], i * 0.22, 0.038, 0, 0.19, 0.015, 0.31, 0.006)
  }
  // Left seat (player) & right seat (plush bear partner!)
  box(p, coral, -sx, 0.06, 0, 0.32, 0.055, 0.32, 0.024)
  box(p, mint, sx, 0.06, 0, 0.32, 0.055, 0.32, 0.024)
  // Curved grab handles
  for (const s of sides) {
    const hx = s * (sx - 0.24)
    rod(p, butter, [hx, 0.04, -0.1], [hx, 0.26, -0.1], 0.018, 0.018, 7)
    rod(p, butter, [hx, 0.04, 0.1], [hx, 0.26, 0.1], 0.018, 0.018, 7)
    rod(p, butter, [hx, 0.26, -0.11], [hx, 0.26, 0.11], 0.02, 0.02, 7)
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
    rod(p, mintDark, [x * 0.82, y, z * 0.82], [x * 0.88, 0, z * 0.88], 0.038, 0.034, 8)
    ball(p, butter, x * 0.88, 0.025, z * 0.88, 0.044)
  }
  // Colorful padded ring around perimeter
  ring(p, coral, 0, y, 0, 0.81, 0.095, 32).rotation.x = turn
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    box(p, CANDY[i % 6], Math.sin(a) * 0.81, y + 0.02, Math.cos(a) * 0.81, 0.26, 0.12, 0.2, 0.04).rotation.y = a
  }
  // Three festive corner flag poles on the back rim
  for (const a of [-0.65, 0, 0.65]) {
    const x = Math.sin(a) * 0.86,
      z = -Math.cos(a) * 0.86
    rod(p, cream, [x, y, z], [x, y + 0.65, z], 0.016, 0.014, 6)
    box(p, a === 0 ? coral : butter, x + 0.09, y + 0.58, z, 0.18, 0.1, 0.018, 0.008)
  }
}

function trampolineMat(p) {
  cyl(p, sky, 0, 0, 0, 0.72, 0.035, 0.72, 32)
  ring(p, cream, 0, 0.02, 0, 0.56, 0.014, 28).rotation.x = turn
  const st = group(p, 0, 0.024, 0).setRotation(-turn, 0, 0)
  star(st, butter, 0, 0, 0, 0.22)
}

// ── 8. Spring Horse (摇摇木马, 1×1) ───────────────────────────────────────────
function springHorseBase(p) {
  cyl(p, oak, 0, 0.035, 0, 0.34, 0.07, 0.32, 20)
  cyl(p, mint, 0, 0.075, 0, 0.22, 0.03, 0.2, 18)
  // Coiled coral-gold spring
  for (let i = 0; i < 4; i++) {
    ring(p, i % 2 ? coral : butter, 0, 0.12 + i * 0.055, 0, 0.105, 0.024, 18).setRotation(turn + 0.14, 0, 0)
  }
}

function springHorseBody(p) {
  // Pivot is at (0, 0, 0) = world y 0.32; saddle rests at local y = 0.32 (world 0.64).
  const g = group(p, 0, 0.32, 0)
  pony(g, cream, honey, coral, false)
  // Side handlebars & footrests
  rod(g, brass, [-0.16, 0.2, 0.23], [0.16, 0.2, 0.23], 0.018, 0.018, 8)
  for (const s of sides) {
    ball(g, coral, s * 0.17, 0.2, 0.23, 0.026)
    rod(g, oak, [s * 0.1, -0.22, 0.02], [s * 0.2, -0.22, 0.02], 0.018, 0.018, 6)
  }
}

// ── 9. Starfish Sandbox (海星沙坑, 2×2, 3 buildable sandcastle stages) ────────
function sandboxModel(p, stage = 0) {
  // Timber square sandbox frame with colorful corner seats
  for (const s of sides) {
    box(p, oak, 0, 0.11, s * 0.87, 1.88, 0.22, 0.14, 0.03)
    box(p, oak, s * 0.87, 0.11, 0, 0.14, 0.22, 1.88, 0.03)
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
  cyl(p, coral, -0.52, 0.25, 0.48, 0.1, 0.18, 0.13, 14)
  ring(p, cream, -0.52, 0.34, 0.48, 0.125, 0.014, 16).rotation.x = turn
  rod(p, butter, [-0.34, 0.18, 0.56], [-0.22, 0.38, 0.5], 0.016, 0.016, 6)
  ball(p, sky, -0.36, 0.17, 0.58, 0.055, 0.022, 0.07, 8)
  // Cute starfish on corner
  star(group(p, 0.54, 0.17, 0.52).setRotation(-turn, 0.4, 0), coral, 0, 0, 0, 0.11)

  // Sandcastle grows through 3 stages!
  if (stage === 0) {
    ball(p, sand, 0, 0.21, -0.05, 0.36, 0.18, 0.34, 14)
    cyl(p, sandShade, 0, 0.34, -0.05, 0.16, 0.22, 0.14, 14)
    cyl(p, peach, 0, 0.47, -0.05, 0.15, 0.08, 0.02, 12)
  } else if (stage === 1) {
    box(p, sand, 0, 0.28, -0.06, 0.72, 0.28, 0.54, 0.03)
    for (const s of sides) {
      cyl(p, sandShade, s * 0.34, 0.4, -0.06, 0.16, 0.48, 0.14, 14)
      cyl(p, coral, s * 0.34, 0.68, -0.06, 0.17, 0.18, 0.02, 14)
    }
    box(p, oakDark, 0, 0.24, 0.22, 0.14, 0.18, 0.03, 0.02)
  } else {
    box(p, sand, 0, 0.3, -0.06, 0.84, 0.32, 0.66, 0.03)
    for (const x of [-0.38, 0.38])
      for (const z of [-0.32, 0.2]) {
        cyl(p, sandShade, x, 0.42, z, 0.14, 0.52, 0.12, 12)
        cyl(p, x < 0 ? sky : mint, x, 0.72, z, 0.15, 0.16, 0.02, 12)
      }
    cyl(p, sand, 0, 0.58, -0.06, 0.2, 0.56, 0.17, 16)
    cyl(p, coral, 0, 0.94, -0.06, 0.22, 0.24, 0.02, 16)
    rod(p, cream, [0, 1.04, -0.06], [0, 1.26, -0.06], 0.012, 0.012, 6)
    box(p, butter, 0.09, 1.2, -0.06, 0.18, 0.09, 0.018, 0.008)
    box(p, oakDark, 0, 0.25, 0.28, 0.16, 0.2, 0.03, 0.02)
    star(p, coral, 0, 0.5, 0.28, 0.075)
  }
}

// ── 10. Balloon Cart (气球小车, 2×1) ──────────────────────────────────────────
function balloonOrb(p, color, r = 0.14) {
  ball(p, color, 0, 0, 0, r, r * 1.14, r, 14)
  ball(p, white, -r * 0.32, r * 0.35, r * 0.62, r * 0.24, r * 0.28, r * 0.14, 7)
  cyl(p, color, 0, -r * 1.16, 0, 0.026, 0.04, 0.012, 8)
}

function balloonCartBase(p) {
  // Cart body
  box(p, cream, 0, 0.44, 0, 1.38, 0.54, 0.66, 0.06)
  box(p, mint, 0, 0.44, 0.335, 1.22, 0.4, 0.03, 0.02)
  star(p, butter, 0, 0.44, 0.36, 0.12)
  box(p, honey, 0, 0.74, 0, 1.5, 0.07, 0.76, 0.025)
  // Two big spoked carnival wheels
  for (const s of sides) {
    const x = s * 0.56
    for (const z of [-0.36, 0.36]) {
      ring(p, oak, x, 0.22, z, 0.2, 0.036, 20)
      ball(p, brass, x, 0.22, z, 0.05)
      for (let i = 0; i < 4; i++) {
        const a = (i * tau) / 8
        box(p, honey, x, 0.22, z, 0.38, 0.022, 0.022).rotation.z = a
      }
    }
    // Awning posts
    cyl(p, brass, s * 0.64, 1.14, -0.24, 0.024, 0.82, 0.024, 8)
  }
  // Push handle on left side
  for (const z of [-0.22, 0.22]) rod(p, oak, [-0.68, 0.66, z], [-0.9, 0.84, z], 0.024, 0.024, 7)
  rod(p, coral, [-0.9, 0.84, -0.24], [-0.9, 0.84, 0.24], 0.026, 0.026, 8)
  // Striped candy awning
  const awning = group(p, 0, 1.56, 0).setRotation(0.18, 0, 0)
  for (let i = -3; i <= 3; i++) {
    const col = i % 2 ? cream : coral
    box(awning, col, i * 0.21, 0, 0, 0.215, 0.06, 0.86, 0.02)
    ball(awning, col, i * 0.21, -0.05, 0.41, 0.105, 0.09, 0.05, 8)
  }
  // Candy jar & ribbon spools on counter
  cyl(p, '#d8f4f8', -0.32, 0.9, 0.06, 0.12, 0.24, 0.12, 16)
  for (let i = 0; i < 5; i++)
    ball(p, CANDY[i], -0.32 + Math.sin(i * 2) * 0.05, 0.84 + (i % 3) * 0.05, 0.06 + Math.cos(i * 2) * 0.05, 0.042)
  cyl(p, coral, -0.32, 1.03, 0.06, 0.11, 0.04, 0.09, 14)
  // Helium tank on right corner
  cyl(p, sky, 0.45, 0.96, 0.04, 0.095, 0.36, 0.095, 16)
  cyl(p, brass, 0.45, 1.17, 0.04, 0.032, 0.08, 0.032, 10)
}

const BOUQUET_OFFSETS = [
  [0.54, 1.98, 0.16, coral, 0.15],
  [0.78, 2.1, -0.02, butter, 0.16],
  [0.94, 1.92, 0.14, sky, 0.145],
  [0.68, 2.26, 0.16, blush, 0.155],
  [0.86, 2.2, -0.08, mint, 0.15],
  [0.5, 2.16, -0.08, lilac, 0.14],
]

function balloonPreview(p) {
  for (const [x, y, z, c, r] of BOUQUET_OFFSETS) {
    rod(p, cream, [0.64, 1.54, 0.02], [x, y - r, z], 0.007, 0.007, 5)
    balloonOrb(group(p, x, y, z), c, r)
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
    if (preview) balloonPreview(p)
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
    const ponies = PONY_PALETTE.map((pal, i) =>
      lib.spawn(entity, 'carousel-pony-' + i, (p) => pony(p, ...pal, true)),
    )
    let phase = (rKey && game?.rides?.get(rKey)) || 0
    return (time, dt) => {
      const act = activeRider()
      if (act) phase = act.phase
      else {
        phase += dt * spec.idleSpeed
        if (rKey && game?.rides) game.rides.set(rKey, phase)
      }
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
        const a = phase + (i * tau) / spec.cars
        cars[i].transform.setPosition(Math.cos(a) * spec.radius, spec.hubY + Math.sin(a) * spec.radius, 0)
        cars[i].transform.setRotation(0, 0, Math.sin(phase * 2 + i) * 2.5)
      }
    }
  }

  if (id === 'teacupRide') {
    const spec = RIDE_SPEC.teacupRide
    const tones = [
      [blush, brass],
      [sky, brass],
      [butter, coral],
    ]
    const cups = tones.map((t, i) => lib.spawn(entity, 'teacup-car-' + i, (p) => bigTeacup(p, ...t)))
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

  if (id === 'swing') {
    const spec = RIDE_SPEC.swing
    const seat = lib.spawn(entity, 'swing-pendulum', swingSeat)
    seat.transform.setPosition(0, spec.pivotY, 0)
    let phase = (rKey && game?.rides?.get(rKey)) || 0
    let amp = spec.idleAmp
    return (time, dt) => {
      const act = activeRider()
      if (act) {
        const rideAge = act.mount ? 0 : Math.max(0, (act.age || 0) - (act.mountDuration || 0))
        phase = act.phase
        amp = lerp(spec.idleAmp, spec.rideAmp, smooth(0, 0.45, rideAge)) + (act.boost || 0) * spec.boostAmp
      } else {
        phase += dt * spec.idleSpeed
        amp += (spec.idleAmp - amp) * Math.min(1, dt * 3)
        if (rKey && game?.rides) game.rides.set(rKey, phase)
      }
      const theta = Math.sin(phase) * amp
      seat.transform.setRotation(-theta * DEG, 0, 0)
    }
  }

  if (id === 'slide') {
    const topper = lib.spawn(entity, 'slide-star', (p) => star(p, butter, 0, 0, 0, 0.14), false)
    topper.transform.setPosition(0, 1.84, -0.48)
    let ang = 0
    return (time, dt) => {
      ang += dt * (activeRider() ? 320 : 48)
      topper.transform.setRotation(0, ang, 0)
    }
  }

  if (id === 'seesaw') {
    const spec = RIDE_SPEC.seesaw
    const plank = lib.spawn(entity, 'seesaw-plank', seesawPlank)
    plank.transform.setPosition(0, spec.pivotY, 0)
    let tilt = spec.idleTilt
    return (time, dt) => {
      let target = spec.idleTilt
      const act = activeRider()
      if (act) {
        const rideAge = act.mount ? 0 : Math.max(0, (act.age || 0) - (act.mountDuration || 0))
        const ramp = smooth(0, 0.35, rideAge)
        tilt = lerp(spec.idleTilt, Math.sin(act.phase) * (spec.rideAmp + (act.boost || 0) * spec.boostAmp), ramp)
      } else {
        tilt += (target - tilt) * Math.min(1, dt * 5)
      }
      plank.transform.setRotation(0, 0, tilt * DEG)
    }
  }

  if (id === 'trampoline') {
    const spec = RIDE_SPEC.trampoline
    const mat = lib.spawn(entity, 'trampoline-mat', trampolineMat)
    mat.transform.setPosition(0, spec.matY, 0)
    return () => {
      let dip = 0
      const act = activeRider()
      if (act) {
        const raw = Math.abs(Math.sin(act.phase))
        dip = raw < 0.2 ? (1 - raw / 0.2) * 0.065 : 0
      }
      mat.transform.setPosition(0, spec.matY - dip, 0)
    }
  }

  if (id === 'springHorse') {
    const spec = RIDE_SPEC.springHorse
    const body = lib.spawn(entity, 'spring-horse-body', springHorseBody)
    body.transform.setPosition(0, spec.pivotY, 0)
    let phase = (rKey && game?.rides?.get(rKey)) || 0
    let amp = spec.idleAmp
    return (time, dt) => {
      const act = activeRider()
      if (act) {
        const rideAge = act.mount ? 0 : Math.max(0, (act.age || 0) - (act.mountDuration || 0))
        phase = act.phase
        amp = lerp(spec.idleAmp, spec.rideAmp, smooth(0, 0.38, rideAge)) + (act.boost || 0) * spec.boostAmp
      } else {
        phase += dt * spec.idleSpeed
        amp += (spec.idleAmp - amp) * Math.min(1, dt * 3)
        if (rKey && game?.rides) game.rides.set(rKey, phase)
      }
      body.transform.setRotation(Math.sin(phase) * amp * DEG, 0, 0)
    }
  }

  if (id === 'balloonCart') {
    const bouquet = BOUQUET_OFFSETS.map(([x, y, z, c, r], i) => {
      const e = lib.spawn(entity, 'balloon-orb-' + i, (p) => {
        balloonOrb(p, c, r)
        rod(p, cream, [0, -r * 1.15, 0], [0.64 - x, 1.54 - y, 0.02 - z], 0.006, 0.006, 5)
      })
      return { e, x, y, z, i }
    })
    const flyers = CANDY.slice(0, 5).map((c, i) => {
      const e = lib.spawn(entity, 'balloon-fly-' + i, (p) => balloonOrb(p, c, 0.13), false)
      e.isActive = false
      return e
    })
    return (time) => {
      for (const b of bouquet) {
        const bob = Math.sin(time * 2.2 + b.i * 1.3) * 0.06
        const swayX = Math.cos(time * 1.7 + b.i) * 0.035
        b.e.transform.setPosition(b.x + swayX, b.y + bob, b.z)
        b.e.transform.setRotation(0, 0, Math.sin(time * 1.9 + b.i) * 6)
      }
      const launchAt = o?.launchAt || 0
      const age = launchAt ? (Date.now() - launchAt) / 1000 : 99
      flyers.forEach((f, i) => {
        const t = (age - i * 0.16) / 2.8
        f.isActive = t > 0 && t < 1
        if (!f.isActive) return
        const ang = i * 1.3 + t * 3
        f.transform.setPosition(Math.sin(ang) * (0.2 + t * 0.45), 1.55 + t * 2.9, Math.cos(ang) * (0.15 + t * 0.35))
        const sc = Math.sin(Math.min(1, t * 5) * (Math.PI / 2)) * (t > 0.78 ? (1 - t) / 0.22 : 1)
        f.transform.setScale(sc, sc, sc)
      })
    }
  }
}
