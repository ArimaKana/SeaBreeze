import { group, box, ball, cyl, rod, ring, turn, tau } from './shapes.js'

// Glass conservatory: white iron, pale glass and lush greens. Frames, tiers and
// potted plants keep the silhouettes apart from the other sets.
const iron = '#f4f6f2',
  ironShade = '#cdd4cf',
  glass = '#cfeaf2',
  glassDeep = '#a9d6e6',
  leaf = '#5fae5a',
  leafDark = '#3f8a4a',
  leafLight = '#9ad67a',
  soil = '#7a5238',
  pot = '#d98c62',
  potDark = '#b56f48',
  orchid = '#c77dd6',
  pink = '#f29bb5',
  yellow = '#ffd166',
  red = '#e2574c',
  blue = '#6aa9e9',
  wood = '#b98556',
  woodDark = '#8a5c3a',
  woodLight = '#d9ab7a',
  water = '#7fd0e6',
  stone = '#b9c0bd',
  stoneDark = '#979f9b',
  basket = '#c99a5b',
  brass = '#d9a441',
  steel = '#9aa3ad',
  ink = '#2b2b33',
  cream = '#fff6e6',
  white = '#ffffff'
const sides = [-1, 1]
const blooms = [pink, yellow, white, orchid, red, blue]

// A terracotta pot with a plant, standing on y. Pass a bloom for flowers.
function potPlant(p, x, y, z, c, s = 1, bloom = null, pc = pot) {
  cyl(p, pc, x, y + 0.07 * s, z, 0.07 * s, 0.14 * s, 0.095 * s, 12)
  cyl(p, pc === pot ? potDark : ironShade, x, y + 0.15 * s, z, 0.105 * s, 0.03 * s, 0.105 * s, 12)
  ball(p, c, x, y + 0.26 * s, z, 0.13 * s, 0.11 * s, 0.13 * s, 10)
  if (!bloom) return
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + x * 5,
      r = 0.08 * s
    ball(p, bloom, x + Math.sin(a) * r, y + 0.31 * s, z + Math.cos(a) * r, 0.04 * s, 0.03 * s, 0.04 * s, 6)
  }
}

// A five-petal flower facing +z.
function flower(p, x, y, z, c, r) {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.3
    ball(p, c, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, z, r * 0.6, r * 0.6, r * 0.25, 6)
  }
  ball(p, yellow, x, y, z + r * 0.15, r * 0.35)
}

// A watering can standing on y, spout to the right.
function can(p, x, y, z, c, s = 1) {
  const g = group(p, x, y, z).setScale(s)
  cyl(g, c, 0, 0.09, 0, 0.1, 0.18, 0.09, 14)
  rod(g, c, [0.07, 0.06, 0], [0.25, 0.19, 0], 0.022, 0.014)
  ball(g, c, 0.26, 0.2, 0, 0.03, 0.02, 0.03, 8)
  // The handle is a short arc behind the can.
  const grip = (t) => [-0.1 + Math.cos(t) * 0.09, 0.1 + Math.sin(t) * 0.09, 0]
  for (let i = 0; i < 6; i++) rod(g, c, grip(1.2 + (i * 2.6) / 6), grip(1.2 + ((i + 1) * 2.6) / 6), 0.014)
}

// A small bird standing on y, facing +x.
function bird(p, x, y, z, c) {
  ball(p, c, x, y + 0.06, z, 0.075, 0.065, 0.065, 12)
  ball(p, c, x + 0.055, y + 0.125, z, 0.048, 0.048, 0.048, 10)
  ball(p, '#ffb347', x + 0.105, y + 0.12, z, 0.022, 0.013, 0.013, 6)
  for (const s of sides) ball(p, ink, x + 0.075, y + 0.14, z + s * 0.037, 0.011)
  ball(p, c, x - 0.08, y + 0.045, z, 0.06, 0.018, 0.035, 8).rotation.z = 0.5
}

// A half hoop in the XY plane, for hooks and chair backs.
function hoop(p, c, x, y, z, R, r, n = 10) {
  for (let i = 0; i < n; i++) {
    const t0 = (i * Math.PI) / n,
      t1 = ((i + 1) * Math.PI) / n
    rod(p, c, [x + Math.cos(t0) * R, y + Math.sin(t0) * R, z], [x + Math.cos(t1) * R, y + Math.sin(t1) * R, z], r)
  }
}

// A white iron greenhouse on a stone base. The roof is frame only, so the
// plants stay in view from above.
function glasshouse(p) {
  box(p, stone, 0, 0.15, 0, 1.76, 0.3, 1.66, 0.02)
  for (let i = 0; i < 4; i++) box(p, stoneDark, 0, 0.05 + i * 0.07, 0.832, 1.7, 0.012, 0.01)
  for (const i of sides) for (const j of sides) box(p, iron, i * 0.83, 0.75, j * 0.78, 0.05, 0.9, 0.05)
  box(p, glass, 0, 0.75, -0.78, 1.62, 0.88, 0.02)
  box(p, glassDeep, 0, 0.75, -0.765, 1.62, 0.03, 0.02)
  for (const i of sides) box(p, glass, i * 0.83, 0.75, 0, 0.02, 0.88, 1.52)
  for (const x of [-0.42, 0, 0.42]) box(p, iron, x, 0.75, -0.775, 0.03, 0.9, 0.03)
  for (const z of [-0.26, 0.26]) for (const i of sides) box(p, iron, i * 0.825, 0.75, z, 0.03, 0.9, 0.03)
  for (const i of sides) box(p, iron, i * 0.825, 0.75, 0, 0.03, 0.03, 1.56)
  // Eaves, rafters and the ridge.
  for (const i of sides) box(p, iron, i * 0.83, 1.2, 0, 0.05, 0.05, 1.62)
  for (const j of sides) box(p, iron, 0, 1.2, j * 0.78, 1.7, 0.05, 0.05)
  const slope = Math.atan2(0.42, 0.85),
    len = Math.hypot(0.42, 0.85)
  for (let k = 0; k < 5; k++)
    for (const i of sides) {
      const g = group(p, i * 0.425, 1.41, -0.78 + k * 0.39).setRotation(0, 0, -i * slope)
      box(g, iron, 0, 0, 0, len, 0.035, 0.035)
    }
  box(p, iron, 0, 1.63, 0, 0.05, 0.05, 1.64)
  for (const j of sides) box(p, iron, 0, 1.41, j * 0.78, 0.035, 0.42, 0.035)
  // Inside: a lemon tree, a plant bench, a fern and two hanging baskets.
  rod(p, woodDark, [0.25, 0.3, -0.35], [0.25, 0.85, -0.35], 0.04, 0.03)
  ball(p, leafDark, 0.25, 1.05, -0.35, 0.33, 0.28, 0.3, 14)
  ball(p, leaf, 0.33, 1.12, -0.28, 0.2, 0.17, 0.18, 10)
  for (const [x, y, z] of [
    [0.12, 1.0, -0.14],
    [0.42, 1.16, -0.3],
    [0.26, 0.92, -0.08],
    [0.08, 1.2, -0.42],
  ])
    ball(p, yellow, x, y, z, 0.045, 0.055, 0.045, 8)
  box(p, wood, -0.52, 0.5, 0.1, 0.34, 0.05, 1.1, 0.012)
  for (const z of [-0.38, 0.58]) box(p, woodDark, -0.52, 0.38, z, 0.28, 0.2, 0.05)
  for (const [z, c] of [
    [-0.3, pink],
    [0.08, red],
    [0.46, white],
  ])
    potPlant(p, -0.52, 0.525, z, leaf, 0.85, c)
  potPlant(p, 0.5, 0.3, 0.3, leafLight, 1.5, null)
  can(p, 0.15, 0.3, 0.5, blue, 1.1)
  for (const z of [-0.2, 0.35]) {
    rod(p, ironShade, [0, 1.6, z], [0, 1.3, z], 0.006)
    cyl(p, basket, 0, 1.26, z, 0.08, 0.09, 0.13, 12)
    ball(p, leaf, 0, 1.33, z, 0.14, 0.08, 0.14, 10)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257
      ball(p, blooms[(i + (z > 0 ? 2 : 0)) % 6], Math.sin(a) * 0.1, 1.38, z + Math.cos(a) * 0.1, 0.04, 0.03, 0.04, 6)
    }
  }
}

function pottingBench(p) {
  for (const i of sides) for (const j of sides) box(p, woodDark, i * 0.84, 0.37, j * 0.33, 0.08, 0.74, 0.08, 0.02)
  box(p, wood, 0, 0.76, 0, 1.84, 0.07, 0.8, 0.02)
  box(p, wood, 0, 0.25, 0, 1.72, 0.05, 0.7, 0.015)
  // A back board with a narrow shelf of herb pots.
  box(p, woodDark, 0, 1.1, -0.375, 1.84, 0.62, 0.05)
  box(p, wood, 0, 1.22, -0.27, 1.6, 0.04, 0.18, 0.012)
  for (const [x, c] of [
    [-0.6, leaf],
    [-0.25, leafLight],
    [0.15, leafDark],
    [0.5, leaf],
  ])
    potPlant(p, x, 1.24, -0.27, c, 0.7)
  // A tray of seedlings, potted plants, seed packets and a trowel.
  box(p, ink, -0.45, 0.825, 0.05, 0.66, 0.06, 0.44, 0.01)
  box(p, soil, -0.45, 0.85, 0.05, 0.6, 0.02, 0.38)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) {
      const x = -0.66 + i * 0.14,
        z = -0.04 + j * 0.18
      rod(p, leafLight, [x, 0.86, z], [x, 0.93, z], 0.006)
      ball(p, leaf, x, 0.95, z, 0.035, 0.03, 0.035, 6)
    }
  potPlant(p, 0.2, 0.795, 0.1, leaf, 1.1, pink)
  potPlant(p, 0.5, 0.795, -0.05, leafDark, 1)
  potPlant(p, 0.72, 0.795, 0.15, leafLight, 0.8, yellow)
  for (const [x, c] of [
    [0.1, yellow],
    [0.24, pink],
    [0.38, blue],
  ])
    box(p, c, x, 0.87, -0.3, 0.11, 0.15, 0.012).rotation.x = -0.25
  rod(p, woodDark, [0.02, 0.81, 0.3], [0.16, 0.81, 0.33], 0.016)
  box(p, steel, 0.24, 0.805, 0.345, 0.16, 0.012, 0.07, 0.005).rotation.y = 0.2
  // Lower shelf: a watering can, a sack of soil and stacked pots.
  can(p, -0.5, 0.275, 0, blue, 1.2)
  box(p, soil, 0.1, 0.4, 0, 0.36, 0.25, 0.3, 0.06)
  box(p, cream, 0.1, 0.42, 0.152, 0.2, 0.1, 0.006)
  for (let k = 0; k < 3; k++) cyl(p, pot, 0.58, 0.3 + k * 0.06, 0, 0.07, 0.14, 0.095, 12)
}

function flowerCart(p) {
  box(p, woodDark, 0, 0.4, 0, 1.4, 0.05, 0.6)
  box(p, wood, 0, 0.44, 0, 1.5, 0.08, 0.74, 0.02)
  for (const s of sides) {
    cyl(p, ink, 0.25, 0.27, s * 0.4, 0.27, 0.05, 0.27, 20).rotation.x = turn
    cyl(p, woodLight, 0.25, 0.27, s * 0.43, 0.07, 0.03, 0.07, 12).rotation.x = turn
    rod(p, woodDark, [-0.68, 0.4, s * 0.3], [-0.72, 0, s * 0.32], 0.03)
    rod(p, woodDark, [-0.74, 0.46, s * 0.26], [-0.96, 0.72, s * 0.26], 0.025)
  }
  rod(p, woodDark, [-0.96, 0.72, -0.26], [-0.96, 0.72, 0.26], 0.03)
  // Three buckets of cut flowers and a back tier of small pots.
  for (const [x, c] of [
    [-0.45, pink],
    [0, yellow],
    [0.45, red],
  ]) {
    cyl(p, steel, x, 0.62, 0.1, 0.13, 0.28, 0.17, 14)
    ball(p, leafDark, x, 0.8, 0.1, 0.18, 0.12, 0.18, 10)
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9,
        r = i ? 0.12 : 0,
        c2 = i % 3 === 2 ? leafLight : c
      ball(p, c2, x + Math.sin(a) * r, 0.88 + (i % 2) * 0.05, 0.1 + Math.cos(a) * r, 0.055, 0.05, 0.055, 8)
    }
  }
  box(p, wood, 0, 0.9, -0.22, 1.4, 0.04, 0.26, 0.012)
  for (const s of sides) box(p, woodDark, s * 0.66, 0.67, -0.22, 0.05, 0.46, 0.05)
  for (const [x, c] of [
    [-0.5, white],
    [-0.17, orchid],
    [0.17, pink],
    [0.5, blue],
  ])
    potPlant(p, x, 0.92, -0.22, leaf, 0.75, c)
  // A chalkboard sign on the front board.
  box(p, woodDark, -0.3, 0.3, 0.385, 0.56, 0.24, 0.02)
  box(p, ink, -0.3, 0.3, 0.397, 0.5, 0.18, 0.01)
  flower(p, -0.42, 0.3, 0.405, pink, 0.05)
  flower(p, -0.22, 0.3, 0.405, yellow, 0.05)
}

function orchidStand(p) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5
    rod(p, iron, [0, 0.12, 0], [Math.sin(a) * 0.3, 0.02, Math.cos(a) * 0.3], 0.02)
  }
  cyl(p, iron, 0, 0.62, 0, 0.025, 1.2, 0.025, 8)
  ball(p, iron, 0, 1.24, 0, 0.04)
  for (const [y, a] of [
    [0.5, 0.3],
    [0.8, 2.4],
    [1.1, 4.5],
  ]) {
    const x = Math.sin(a) * 0.22,
      z = Math.cos(a) * 0.22
    rod(p, iron, [0, y - 0.04, 0], [x, y, z], 0.016)
    ring(p, iron, x, y, z, 0.09, 0.012, 16)
    cyl(p, white, x, y - 0.04, z, 0.075, 0.12, 0.09, 12)
    for (const s of sides) ball(p, leafDark, x + s * 0.07, y + 0.06, z, 0.09, 0.02, 0.04, 8).rotation.z = s * 0.5
    rod(p, leaf, [x, y + 0.02, z], [x + 0.03, y + 0.36, z + 0.02], 0.008)
    for (const [dy, dx] of [
      [0.2, 0.03],
      [0.28, -0.02],
      [0.35, 0.02],
    ])
      flower(p, x + 0.03 + dx, y + dy, z + 0.05, y > 0.9 ? white : orchid, 0.045)
  }
}

function plantTower(p) {
  cyl(p, iron, 0, 0.03, 0, 0.24, 0.06, 0.2, 18)
  cyl(p, iron, 0, 0.65, 0, 0.03, 1.2, 0.03, 8)
  for (const [y, r, n] of [
    [0.25, 0.4, 4],
    [0.68, 0.3, 3],
    [1.1, 0.2, 2],
  ]) {
    cyl(p, iron, 0, y, 0, r, 0.03, r, 24)
    ring(p, ironShade, 0, y + 0.02, 0, r, 0.012, 28).rotation.x = turn
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n + y * 3,
        d = r - 0.11,
        c = [leaf, leafDark, leafLight][i % 3]
      potPlant(p, Math.sin(a) * d, y + 0.015, Math.cos(a) * d, c, 0.8, blooms[(i + n) % 6])
    }
  }
  // A trailing plant on top.
  potPlant(p, 0, 1.25, 0, leafDark, 1)
  for (const [x, y, z] of [
    [0.13, 1.42, 0.04],
    [0.17, 1.3, 0.06],
    [-0.12, 1.4, -0.06],
    [-0.16, 1.27, -0.07],
  ])
    ball(p, leafLight, x, y, z, 0.045, 0.06, 0.045, 6)
}

function hangingBasket(p) {
  cyl(p, stone, 0, 0.04, 0, 0.24, 0.08, 0.2, 18)
  cyl(p, iron, 0, 0.8, 0, 0.025, 1.52, 0.025, 8)
  hoop(p, iron, 0.16, 1.56, 0, 0.16, 0.022, 8)
  const x = 0.32,
    y = 1.12
  for (const a of [0.5, 2.6, 4.7]) rod(p, ironShade, [x, 1.55, 0], [x + Math.sin(a) * 0.2, y, Math.cos(a) * 0.2], 0.006)
  cyl(p, basket, x, y - 0.07, 0, 0.1, 0.14, 0.21, 16)
  ball(p, leafDark, x, y + 0.04, 0, 0.22, 0.1, 0.22, 12)
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9,
      r = i ? 0.15 : 0,
      c = blooms[i % 3 ? pink : orchid]
    ball(p, c, x + Math.sin(a) * r, y + 0.11 + (i % 2) * 0.03, Math.cos(a) * r, 0.05, 0.04, 0.05, 8)
  }
  for (const [a, len] of [
    [1.2, 3],
    [3.4, 2],
    [5.3, 3],
  ])
    for (let k = 0; k < len; k++) {
      const c = k % 2 ? leafLight : leaf
      ball(p, c, x + Math.sin(a) * 0.21, y - 0.02 - k * 0.08, Math.cos(a) * 0.21, 0.04, 0.05, 0.04, 6)
    }
}

function succulentTable(p) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5
    rod(p, iron, [Math.sin(a) * 0.18, 0.4, Math.cos(a) * 0.18], [Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32], 0.022)
  }
  cyl(p, wood, 0, 0.42, 0, 0.42, 0.05, 0.42, 28)
  box(p, woodDark, 0, 0.475, 0, 0.6, 0.06, 0.42, 0.012)
  box(p, soil, 0, 0.5, 0, 0.54, 0.02, 0.36)
  const y = 0.51
  for (const [x, z, c, r] of [
    [-0.17, -0.08, '#8fc7a0', 0.07],
    [0.0, -0.1, '#b7d99a', 0.06],
    [0.17, -0.06, '#e59aa8', 0.065],
    [-0.08, 0.08, '#7fb8b0', 0.06],
    [0.1, 0.09, '#a8d6a0', 0.07],
  ]) {
    ball(p, c, x, y + 0.02, z, r, r * 0.55, r, 10)
    ball(p, c, x, y + 0.05, z, r * 0.68, r * 0.5, r * 0.68, 8)
    ball(p, c, x, y + 0.075, z, r * 0.36, r * 0.4, r * 0.36, 6)
  }
  ball(p, leaf, 0.22, y + 0.07, 0.1, 0.04, 0.08, 0.04, 8)
  ball(p, pink, 0.22, y + 0.16, 0.1, 0.025)
  ball(p, stone, -0.21, y + 0.02, 0.12, 0.04, 0.025, 0.03, 8)
}

function terrarium(p) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5
    rod(p, woodDark, [Math.sin(a) * 0.2, 0.48, Math.cos(a) * 0.2], [Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3], 0.03)
  }
  cyl(p, wood, 0, 0.5, 0, 0.3, 0.05, 0.3, 24)
  // A brass frame: a hexagonal prism with a pyramid top.
  const R = 0.27,
    y0 = 0.53,
    y1 = 0.86,
    top = 1.14
  const at = (a, y) => [Math.sin(a) * R, y, Math.cos(a) * R]
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047,
      b = (i + 1) * 1.047
    rod(p, brass, at(a, y0), at(b, y0), 0.012)
    rod(p, brass, at(a, y1), at(b, y1), 0.012)
    rod(p, brass, at(a, y0), at(a, y1), 0.012)
    rod(p, brass, at(a, y1), [0, top, 0], 0.012)
  }
  ring(p, brass, 0, top + 0.03, 0, 0.03, 0.01, 12).rotation.x = turn
  // Moss, a fern, a mushroom and a pebble.
  ball(p, leafDark, 0, y0 + 0.04, 0, 0.24, 0.06, 0.24, 14)
  ball(p, leaf, -0.06, y0 + 0.14, -0.03, 0.1, 0.09, 0.09, 10)
  ball(p, leafLight, 0.05, y0 + 0.18, -0.05, 0.08, 0.08, 0.08, 8)
  cyl(p, cream, 0.1, y0 + 0.09, 0.08, 0.02, 0.08, 0.016, 8)
  ball(p, red, 0.1, y0 + 0.14, 0.08, 0.055, 0.035, 0.055, 10)
  ball(p, stone, -0.12, y0 + 0.07, 0.1, 0.05, 0.035, 0.04, 8)
}

function ironChair(p) {
  for (const i of sides) for (const j of sides) rod(p, iron, [i * 0.17, 0.44, j * 0.17], [i * 0.24, 0, j * 0.24], 0.016)
  ring(p, iron, 0, 0.2, 0, 0.21, 0.012, 20)
  cyl(p, iron, 0, 0.45, 0, 0.27, 0.03, 0.27, 20)
  cyl(p, leafLight, 0, 0.49, 0, 0.24, 0.06, 0.23, 20)
  // A tall arched back with bars and a leaf.
  for (const s of sides) rod(p, iron, [s * 0.25, 0.47, -0.24], [s * 0.25, 0.8, -0.24], 0.018)
  hoop(p, iron, 0, 0.8, -0.24, 0.25, 0.018, 10)
  for (const x of [-0.12, 0, 0.12]) rod(p, iron, [x, 0.47, -0.24], [x, 0.8 + Math.sqrt(0.0625 - x * x), -0.24], 0.01)
  ball(p, ironShade, 0, 0.68, -0.24, 0.05, 0.1, 0.012, 8)
}

function birdBath(p) {
  cyl(p, stone, 0, 0.05, 0, 0.24, 0.1, 0.2, 18)
  cyl(p, stone, 0, 0.36, 0, 0.09, 0.52, 0.07, 12)
  ball(p, stone, 0, 0.2, 0, 0.13, 0.08, 0.13, 12)
  ball(p, stone, 0, 0.58, 0, 0.12, 0.06, 0.12, 12)
  cyl(p, stone, 0, 0.7, 0, 0.18, 0.12, 0.38, 24)
  cyl(p, water, 0, 0.765, 0, 0.33, 0.012, 0.33, 24)
  bird(p, 0.27, 0.76, 0.1, blue)
  ball(p, leafLight, -0.12, 0.775, -0.08, 0.06, 0.008, 0.035, 6).rotation.y = 0.6
}

export const greenhouse = new Set([
  'glasshouse',
  'pottingBench',
  'flowerCart',
  'orchidStand',
  'plantTower',
  'hangingBasket',
  'succulentTable',
  'terrarium',
  'ironChair',
  'birdBath',
])
export function greenhouseModel(p, id) {
  if (id === 'glasshouse') glasshouse(p)
  else if (id === 'pottingBench') pottingBench(p)
  else if (id === 'flowerCart') flowerCart(p)
  else if (id === 'orchidStand') orchidStand(p)
  else if (id === 'plantTower') plantTower(p)
  else if (id === 'hangingBasket') hangingBasket(p)
  else if (id === 'succulentTable') succulentTable(p)
  else if (id === 'terrarium') terrarium(p)
  else if (id === 'ironChair') ironChair(p)
  else if (id === 'birdBath') birdBath(p)
}
