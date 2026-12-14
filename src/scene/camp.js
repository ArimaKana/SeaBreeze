import { group, box, ball, cyl, rod, ring, turn, tau } from './shapes.js'

// Pinecone camp: pine green, bark, canvas and a little orange. Tents, stumps and
// camp gear keep the silhouettes apart from the other sets.
const pine = '#3f7d4f',
  pineDark = '#2c5a3b',
  bark = '#8a5a3c',
  barkDark = '#5e3b28',
  woodPale = '#f0d2a4',
  pineWood = '#d8a56c',
  pineWoodDark = '#b98550',
  canvas = '#e9d9b4',
  canvasDark = '#cbb58a',
  basket = '#c99a5b',
  basketDark = '#a5783f',
  orange = '#f08a3c',
  orangeDark = '#d9742c',
  red = '#d9534a',
  redDark = '#b8423a',
  cream = '#fff4dc',
  steel = '#9aa3ad',
  iron = '#4a4f5a',
  ink = '#2b2b33',
  yellow = '#ffd166',
  white = '#ffffff'
const sides = [-1, 1]

// A pinecone standing on y: a dark egg wrapped in staggered scales.
function pinecone(p, x, y, z, s = 1) {
  ball(p, barkDark, x, y + 0.1 * s, z, 0.07 * s, 0.1 * s, 0.07 * s, 10)
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 4; k++) {
      const a = k * turn + i * 0.6,
        r = (0.062 - i * 0.012) * s,
        h = (0.045 + i * 0.055) * s
      ball(p, bark, x + Math.sin(a) * r, y + h, z + Math.cos(a) * r, 0.034 * s, 0.03 * s, 0.034 * s, 6)
    }
}

// A flat pine tree of three stacked diamonds, its tip along local +z.
function flatTree(g, c, z0, s = 1, y = 0) {
  for (const [dz, a] of [
    [0, 0.2],
    [0.08, 0.15],
    [0.15, 0.1],
  ])
    box(g, c, 0, y, z0 + dz * s, a * s, 0.012, a * s).rotation.y = turn
}

// A half hoop in the XY plane, for basket and lantern handles.
function hoop(p, c, x, y, z, R, r, n = 10) {
  for (let i = 0; i < n; i++) {
    const t0 = (i * Math.PI) / n,
      t1 = ((i + 1) * Math.PI) / n
    rod(p, c, [x + Math.cos(t0) * R, y + Math.sin(t0) * R, z], [x + Math.cos(t1) * R, y + Math.sin(t1) * R, z], r)
  }
}

// An enamel mug standing on y.
function mug(p, x, y, z) {
  cyl(p, cream, x, y + 0.05, z, 0.055, 0.1, 0.06, 12)
  ring(p, red, x, y + 0.1, z, 0.06, 0.008, 14).rotation.x = turn
  cyl(p, '#6b4a35', x, y + 0.098, z, 0.05, 0.004, 0.05, 12)
}

// A-frame canvas tent, open at the front, with a bedroll inside.
function tent(p) {
  const half = 0.85,
    h = 1.15,
    slope = Math.atan2(h, half),
    len = Math.hypot(half, h)
  box(p, pineDark, 0, 0.015, 0, 1.6, 0.03, 1.7)
  for (const s of sides) {
    const g = group(p, (s * half) / 2, h / 2, 0).setRotation(0, 0, -s * slope)
    box(g, canvas, 0, 0, 0, len, 0.03, 1.7)
    for (const x of [-0.35, 0.35]) box(g, orange, x, 0, 0, 0.1, 0.036, 1.7)
    box(g, canvasDark, s * (len / 2 - 0.06), 0, 0, 0.12, 0.04, 1.72)
  }
  // The back wall, stepped to follow the slope, so the inside reads as shade.
  for (let i = 0; i < 7; i++) box(p, canvasDark, 0, 0.085 + i * 0.16, -0.84, 1.66 * (1 - (i + 0.5) / 7), 0.16, 0.03)
  rod(p, bark, [0, h, -0.88], [0, h, 0.88], 0.03)
  rod(p, bark, [0, 0, 0.86], [0, h + 0.16, 0.86], 0.028)
  box(p, orange, 0.09, h + 0.1, 0.86, 0.16, 0.09, 0.01)
  box(p, red, -0.25, 0.07, 0.05, 0.62, 0.08, 1.4, 0.03)
  box(p, cream, -0.25, 0.14, -0.5, 0.42, 0.08, 0.26, 0.03)
  pinecone(p, 0.3, 0.03, 0.45, 1.1)
}

function forestRug(p) {
  cyl(p, pineDark, 0, 0.021, 0, 0.921, 0.042, undefined, 40)
  cyl(p, cream, 0, 0.026, 0, 0.86, 0.042, undefined, 40)
  // A wreath of pines around a pinecone.
  for (let i = 0; i < 10; i++) {
    const t = (i * tau) / 10
    const g = group(p, Math.sin(t) * 0.6, 0.052, Math.cos(t) * 0.6).setRotation(0, t, 0)
    flatTree(g, i % 2 ? pine : pineDark, -0.02)
  }
  ball(p, bark, 0, 0.052, 0, 0.2, 0.014, 0.26, 14)
  for (const [z, xs] of [
    [-0.12, [-0.07, 0.02, 0.11]],
    [0, [-0.11, -0.02, 0.07]],
    [0.12, [-0.07, 0.02, 0.11]],
  ])
    for (const x of xs) ball(p, barkDark, x, 0.06, z, 0.05, 0.012, 0.045, 6)
}

function pineShelf(p) {
  const w = 1.8,
    h = 1.5,
    d = 0.5
  for (const s of sides) box(p, pineWood, s * (w / 2 - 0.03), h / 2, 0, 0.06, h, d, 0.015)
  box(p, pineWoodDark, 0, h / 2, -d / 2 + 0.02, w - 0.06, h - 0.1, 0.03)
  for (const y of [0.1, 0.56, 1.02, 1.47]) box(p, pineWood, 0, y, 0, w - 0.06, 0.06, d - 0.02, 0.015)
  // Bottom row: hiking boots and a rolled blanket.
  let y = 0.13
  for (const x of [-0.62, -0.42]) {
    box(p, barkDark, x, y + 0.07, 0.04, 0.16, 0.14, 0.32, 0.04)
    box(p, bark, x, y + 0.2, -0.05, 0.14, 0.2, 0.15, 0.04)
    box(p, cream, x, y + 0.012, 0.04, 0.17, 0.024, 0.33)
  }
  cyl(p, red, 0.42, y + 0.12, 0, 0.12, 0.56).rotation.z = turn
  for (const x of [0.26, 0.58]) cyl(p, cream, x, y + 0.12, 0, 0.123, 0.05).rotation.z = turn
  // Second row: a canteen, a coil of rope and pinecones.
  y = 0.59
  ball(p, pine, -0.55, y + 0.16, 0.02, 0.13, 0.15, 0.07, 14)
  cyl(p, steel, -0.55, y + 0.32, 0.02, 0.035, 0.05, 0.035, 10)
  box(p, canvasDark, -0.55, y + 0.16, 0.02, 0.27, 0.03, 0.15)
  for (const dy of [0.03, 0.085]) ring(p, canvas, 0, y + dy, 0, 0.15, 0.03, 20)
  for (const [x, z, s] of [
    [0.38, 0.04, 1.1],
    [0.56, -0.04, 1.3],
    [0.7, 0.06, 1],
  ])
    pinecone(p, x, y, z, s)
  // Third row: mugs, a first-aid tin and a billy can.
  y = 1.05
  mug(p, -0.6, y, 0.04)
  mug(p, -0.42, y, -0.02)
  box(p, white, 0, y + 0.07, 0, 0.22, 0.14, 0.15, 0.02)
  box(p, red, 0, y + 0.07, 0.076, 0.1, 0.03, 0.004)
  box(p, red, 0, y + 0.07, 0.076, 0.03, 0.1, 0.004)
  cyl(p, steel, 0.52, y + 0.08, 0, 0.13, 0.16, 0.13, 16)
  hoop(p, steel, 0.52, y + 0.16, 0, 0.13, 0.008, 8)
  // Top: a pine bonsai and a row of pinecones.
  y = 1.5
  cyl(p, bark, -0.5, y + 0.06, 0, 0.1, 0.12, 0.12, 12)
  for (const [dy, r] of [
    [0.16, 0.16],
    [0.27, 0.12],
    [0.36, 0.08],
  ])
    cyl(p, pine, -0.5, y + dy, 0, r, 0.14, 0.02, 12)
  for (const [x, s] of [
    [0.1, 1.2],
    [0.32, 1],
    [0.52, 1.3],
  ])
    pinecone(p, x, y, 0, s)
}

function logBench(p) {
  for (const s of sides) {
    cyl(p, bark, s * 0.55, 0.11, 0, 0.19, 0.22, 0.17, 14)
    cyl(p, woodPale, s * 0.856, 0.42, 0, 0.2, 0.012, 0.2, 16).rotation.z = turn
    ring(p, barkDark, s * 0.864, 0.42, 0, 0.12, 0.008, 20).rotation.z = turn
  }
  cyl(p, bark, 0, 0.42, 0, 0.22, 1.7, 0.22, 16).rotation.z = turn
  box(p, woodPale, 0, 0.64, 0, 1.74, 0.05, 0.3, 0.015)
  // A folded plaid blanket, a mug and a pinecone on the seat.
  box(p, red, 0.35, 0.695, 0, 0.5, 0.06, 0.3, 0.025)
  for (const x of [0.2, 0.35, 0.5]) box(p, cream, x, 0.697, 0, 0.04, 0.062, 0.3)
  mug(p, -0.4, 0.665, 0.02)
  pinecone(p, -0.1, 0.665, -0.03, 0.9)
}

function sleepingBag(p) {
  box(p, orange, 0, 0.07, 0, 0.82, 0.14, 1.82, 0.06)
  for (const z of [-0.1, 0.2, 0.5, 0.8]) box(p, orangeDark, 0, 0.142, z, 0.76, 0.008, 0.02)
  box(p, cream, 0, 0.1, -0.52, 0.8, 0.12, 0.5, 0.05)
  box(p, cream, 0, 0.17, -0.72, 0.5, 0.12, 0.3, 0.05)
  const g = group(p, 0, 0.145, 0.5).setRotation(0, Math.PI, 0)
  flatTree(g, pine, -0.05, 1.4)
}

function stumpTable(p) {
  cyl(p, bark, 0, 0.22, 0, 0.4, 0.44, 0.36, 20)
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + 0.3,
      x = Math.sin(a),
      z = Math.cos(a)
    rod(p, bark, [x * 0.3, 0.2, z * 0.3], [x * 0.46, 0.03, z * 0.46], 0.09, 0.04, 10)
  }
  cyl(p, woodPale, 0, 0.45, 0, 0.36, 0.02, 0.36, 24)
  for (const r of [0.12, 0.25]) ring(p, '#d9b27a', 0, 0.462, 0, r, 0.006, 28)
  mug(p, 0.16, 0.46, 0.08)
  pinecone(p, -0.14, 0.46, -0.08, 1.1)
  box(p, pine, -0.02, 0.475, 0.2, 0.22, 0.03, 0.16, 0.006).rotation.y = 0.4
  box(p, cream, -0.02, 0.475, 0.202, 0.2, 0.02, 0.162).rotation.y = 0.4
}

function campLantern(p) {
  cyl(p, bark, 0, 0.1, 0, 0.26, 0.2, 0.24, 18)
  cyl(p, woodPale, 0, 0.205, 0, 0.235, 0.012, 0.235, 18)
  const y = 0.21
  cyl(p, red, 0, y + 0.045, 0, 0.16, 0.09, 0.15, 18)
  cyl(p, '#ffe9a8', 0, y + 0.24, 0, 0.1, 0.3, 0.12, 16).material = 'lit'
  for (let i = 0; i < 4; i++) {
    const a = i * turn + 0.4,
      x = Math.sin(a) * 0.125,
      z = Math.cos(a) * 0.125
    rod(p, steel, [x, y + 0.09, z], [x, y + 0.39, z], 0.006)
  }
  cyl(p, red, 0, y + 0.42, 0, 0.14, 0.06, 0.1, 16)
  cyl(p, steel, 0, y + 0.47, 0, 0.05, 0.05, 0.05, 12)
  hoop(p, steel, 0, y + 0.44, 0, 0.17, 0.007, 10)
  // A pine sprig resting on the stump.
  rod(p, pine, [0.12, y + 0.01, 0.14], [0.26, y + 0.05, 0.2], 0.012)
  for (const t of [0.3, 0.6, 0.9])
    ball(p, pine, 0.12 + 0.14 * t, y + 0.03 + 0.02 * t, 0.14 + 0.06 * t, 0.035, 0.015, 0.02, 6)
}

function campStove(p) {
  for (const i of sides) for (const j of sides) rod(p, steel, [i * 0.34, 0.14, j * 0.2], [i * 0.38, 0, j * 0.24], 0.012)
  box(p, pine, 0, 0.2, 0, 0.84, 0.14, 0.52, 0.03)
  box(p, pineDark, 0, 0.275, 0, 0.8, 0.012, 0.48)
  // The lid stands open as a wind guard.
  const lid = group(p, 0, 0.27, -0.26).setRotation(-0.18, 0, 0)
  box(lid, pine, 0, 0.24, 0, 0.84, 0.48, 0.03, 0.012)
  box(lid, cream, 0, 0.3, 0.018, 0.26, 0.1, 0.006)
  for (const s of sides) {
    cyl(p, iron, s * 0.2, 0.29, 0.03, 0.12, 0.02, 0.12, 16)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6,
        dx = Math.sin(a),
        dz = Math.cos(a),
        cx = s * 0.2,
        cz = 0.03
      rod(p, iron, [cx + dx * 0.05, 0.3, cz + dz * 0.05], [cx + dx * 0.13, 0.3, cz + dz * 0.13], 0.008)
    }
  }
  // A kettle on the left burner, a pan with an egg on the right.
  ball(p, steel, -0.2, 0.4, 0.03, 0.14, 0.11, 0.14, 14)
  cyl(p, steel, -0.2, 0.5, 0.03, 0.06, 0.02, 0.05, 12)
  ball(p, ink, -0.2, 0.52, 0.03, 0.022)
  rod(p, steel, [-0.09, 0.38, 0.03], [0.02, 0.47, 0.03], 0.03, 0.014)
  ring(p, ink, -0.2, 0.5, 0.03, 0.09, 0.01, 16).rotation.x = turn
  cyl(p, iron, 0.2, 0.315, 0.03, 0.13, 0.04, 0.15, 16)
  rod(p, iron, [0.32, 0.32, 0.03], [0.47, 0.33, 0.05], 0.014)
  ball(p, white, 0.19, 0.338, 0.03, 0.085, 0.008, 0.075, 10)
  ball(p, yellow, 0.2, 0.345, 0.035, 0.03, 0.012, 0.03, 8)
  // A fuel canister in front.
  cyl(p, red, 0.28, 0.1, 0.36, 0.07, 0.2, 0.07, 12)
  cyl(p, steel, 0.28, 0.215, 0.36, 0.03, 0.03, 0.03, 8)
}

function backpack(p) {
  const g = group(p, 0, 0, 0).setRotation(0, 0.25, 0)
  box(g, barkDark, 0, 0.07, 0, 0.52, 0.14, 0.34, 0.04)
  box(g, red, 0, 0.42, 0, 0.5, 0.62, 0.32, 0.1)
  box(g, redDark, 0, 0.78, 0.01, 0.54, 0.16, 0.36, 0.07)
  box(g, orange, 0, 0.33, 0.18, 0.34, 0.3, 0.08, 0.035)
  box(g, cream, 0, 0.78, 0.192, 0.12, 0.12, 0.008).rotation.z = turn
  for (const s of sides) {
    box(g, cream, s * 0.13, 0.6, 0.165, 0.035, 0.3, 0.012)
    box(g, ink, s * 0.13, 0.47, 0.172, 0.05, 0.04, 0.012)
    box(g, barkDark, s * 0.14, 0.45, -0.2, 0.07, 0.5, 0.03, 0.012)
  }
  cyl(g, cream, 0.3, 0.34, 0, 0.065, 0.26, 0.065, 12)
  cyl(g, pine, 0.3, 0.49, 0, 0.035, 0.04, 0.035, 10)
  box(g, pineDark, -0.29, 0.3, 0, 0.08, 0.24, 0.2, 0.03)
  // A bedroll strapped on top.
  cyl(g, pine, 0, 0.93, 0, 0.09, 0.56, 0.09, 14).rotation.z = turn
  for (const s of sides) cyl(g, cream, s * 0.16, 0.93, 0, 0.094, 0.035, 0.094, 14).rotation.z = turn
}

function pineconeBasket(p) {
  cyl(p, basket, 0, 0.16, 0, 0.27, 0.32, 0.34, 20)
  for (const y of [0.07, 0.16, 0.25]) ring(p, basketDark, 0, y, 0, 0.27 + y * 0.22, 0.014, 28).rotation.x = turn
  ring(p, basketDark, 0, 0.32, 0, 0.34, 0.022, 28).rotation.x = turn
  hoop(p, basketDark, 0, 0.32, 0, 0.33, 0.018, 10)
  for (const [x, z, s] of [
    [0, 0.02, 1.3],
    [-0.16, 0.08, 1.1],
    [0.16, 0.06, 1.1],
    [-0.08, -0.14, 1.1],
    [0.1, -0.13, 1],
    [0, 0.2, 1],
  ])
    pinecone(p, x, 0.3, z, s)
  // Two pine sprigs tucked in among the cones.
  for (const s of sides) {
    rod(p, pine, [s * 0.18, 0.34, -0.04], [s * 0.34, 0.6, -0.08], 0.012)
    for (const t of [0.35, 0.6, 0.85, 1])
      ball(p, pine, s * (0.18 + 0.16 * t), 0.34 + 0.26 * t, -0.04 - 0.04 * t, 0.04, 0.04, 0.025, 6)
  }
}

export const camp = new Set([
  'tent',
  'forestRug',
  'pineShelf',
  'logBench',
  'sleepingBag',
  'stumpTable',
  'campLantern',
  'campStove',
  'backpack',
  'pineconeBasket',
])
export function campModel(p, id) {
  if (id === 'tent') tent(p)
  else if (id === 'forestRug') forestRug(p)
  else if (id === 'pineShelf') pineShelf(p)
  else if (id === 'logBench') logBench(p)
  else if (id === 'sleepingBag') sleepingBag(p)
  else if (id === 'stumpTable') stumpTable(p)
  else if (id === 'campLantern') campLantern(p)
  else if (id === 'campStove') campStove(p)
  else if (id === 'backpack') backpack(p)
  else if (id === 'pineconeBasket') pineconeBasket(p)
}
