import { group, box, ball, cyl, rod, ring, turn, tau } from './shapes.js'

// Rain-listening tea house: walnut, bamboo green, rice paper and indigo. Low
// tables, lattice and floor pieces keep the silhouettes apart from the other sets.
const walnut = '#7a5238',
  walnutDark = '#56372a',
  walnutLight = '#a2734f',
  bamboo = '#9bc26b',
  bambooDark = '#6f9f52',
  rice = '#f7f0dc',
  indigo = '#3f5f8a',
  indigoLight = '#6f8fb8',
  clay = '#b5674a',
  celadon = '#a9d3c0',
  brass = '#e2a93b',
  iron = '#4d4d57',
  ink = '#2f2a28',
  rush = '#cdd28c',
  rushDark = '#b4ba72'
const sides = [-1, 1]

function feet(p, w, d, h, c = walnutDark) {
  for (const i of sides)
    for (const j of sides) box(p, c, i * (w * 0.5 - 0.093), h * 0.5, j * (d * 0.5 - 0.093), 0.091, h, 0.091, 0.021)
}

// A small teapot standing on y, spout to the right.
function teapot(p, x, y, z, c = clay, s = 1) {
  const g = group(p, x, y, z).setScale(s)
  ball(g, c, 0, 0.095, 0, 0.135, 0.095, 0.135, 14)
  cyl(g, c, 0, 0.185, 0, 0.06, 0.02, 0.05, 12)
  ball(g, walnutDark, 0, 0.21, 0, 0.025)
  rod(g, c, [0.1, 0.08, 0], [0.22, 0.16, 0], 0.03, 0.014)
  ring(g, c, -0.15, 0.1, 0, 0.05, 0.014, 12)
}

// A celadon cup standing on y.
function cup(p, x, y, z, c = celadon) {
  cyl(p, c, x, y + 0.03, z, 0.032, 0.06, 0.045, 12)
}

function teaTable(p) {
  const w = 1.8
  feet(p, w, 0.7, 0.3)
  box(p, walnut, 0, 0.34, 0, w + 0.06, 0.08, 0.76, 0.03)
  for (const s of sides) box(p, walnutDark, 0, 0.27, s * 0.257, w - 0.2, 0.06, 0.04, 0.012)
  const y = 0.38
  box(p, '#86b065', -0.2, y + 0.015, 0, 0.96, 0.03, 0.48, 0.012)
  teapot(p, -0.42, y + 0.03, 0.02)
  for (const [x, z] of [
    [-0.08, 0.1],
    [0.06, 0.02],
    [-0.02, -0.1],
  ])
    cup(p, x, y + 0.03, z)
  cyl(p, bamboo, 0.17, y + 0.09, -0.11, 0.05, 0.12, 0.05, 12)
  cyl(p, walnutDark, 0.17, y + 0.155, -0.11, 0.052, 0.02, 0.052, 12)
  // A bud vase with a twig.
  cyl(p, celadon, 0.62, y + 0.07, -0.12, 0.04, 0.14, 0.028, 12)
  rod(p, walnutDark, [0.62, y + 0.14, -0.12], [0.7, y + 0.36, -0.1], 0.008)
  for (const [dx, dy] of [
    [0.03, 0.24],
    [0.06, 0.31],
  ])
    ball(p, bamboo, 0.66 + dx, y + dy, -0.1, 0.04, 0.012, 0.02, 8).rotation.z = 0.7
}

function tatami(p) {
  for (const i of sides)
    for (const j of sides) {
      const x = i * 0.48,
        z = j * 0.48
      box(p, rush, x, 0.025, z, 0.93, 0.05, 0.93, 0.01)
      for (const s of sides) box(p, indigo, x, 0.027, z + s * 0.44, 0.93, 0.054, 0.05)
      for (let k = -3; k <= 3; k++) box(p, rushDark, x, 0.051, z + k * 0.11, 0.9, 0.004, 0.012)
    }
}

function curioShelf(p) {
  const w = 1.84,
    h = 1.8,
    d = 0.44
  for (const s of sides) box(p, walnut, s * (w / 2 - 0.04), h / 2, 0, 0.08, h, d, 0.02)
  box(p, walnut, 0, h - 0.04, 0, w + 0.04, 0.08, d + 0.04, 0.02)
  box(p, walnutDark, 0, 0.06, 0, w, 0.12, d, 0.02)
  box(p, rice, 0, h / 2 + 0.03, -d / 2 + 0.025, w - 0.12, h - 0.16, 0.03)
  for (const s of sides) {
    box(p, walnutLight, s * 0.44, 0.37, d / 2 - 0.015, 0.84, 0.42, 0.03, 0.012)
    cyl(p, brass, s * 0.07, 0.37, d / 2 + 0.004, 0.055, 0.012, 0.055, 16).rotation.x = turn
  }
  for (const y of [0.62, 1.02, 1.42]) box(p, walnut, 0, y, 0, w - 0.12, 0.05, d - 0.02, 0.012)
  for (const [x, y] of [
    [-0.3, 0.82],
    [0.35, 0.82],
    [-0.5, 1.22],
    [0.1, 1.22],
    [-0.1, 1.6],
    [0.45, 1.6],
  ])
    box(p, walnut, x, y, 0, 0.05, 0.35, d - 0.04, 0.012)
  // Bottom row: bound books, a teapot and a celadon vase.
  let y = 0.645
  for (let k = 0; k < 3; k++) {
    const x = -0.6 + (k - 1) * 0.012,
      dz = 0.24 - k * 0.015
    box(p, indigo, x, y + 0.025 + k * 0.05, 0.03, 0.32 - k * 0.02, 0.045, dz, 0.006)
    box(p, rice, x + 0.011, y + 0.025 + k * 0.05, 0.038, 0.3 - k * 0.02, 0.03, dz - 0.004, 0.004)
  }
  teapot(p, 0.02, y, 0.04, clay, 0.95)
  ball(p, celadon, 0.62, y + 0.1, 0.03, 0.085, 0.1, 0.085, 14)
  cyl(p, celadon, 0.62, y + 0.23, 0.03, 0.035, 0.1, 0.045, 12)
  // Middle row: a brush pot, a scholar's rock, an incense burner and a tea bowl.
  y = 1.045
  cyl(p, bamboo, -0.7, y + 0.07, 0.03, 0.06, 0.14, 0.06, 12)
  for (const dx of [-0.035, 0, 0.035]) {
    rod(p, walnutLight, [-0.7 + dx * 0.4, y + 0.08, 0.03], [-0.7 + dx, y + 0.26, 0.03], 0.01)
    ball(p, ink, -0.7 + dx, y + 0.275, 0.03, 0.014, 0.03, 0.014, 8)
  }
  for (const [x, dy, r] of [
    [-0.2, 0.07, 0.085],
    [-0.26, 0.16, 0.055],
    [-0.15, 0.2, 0.05],
  ])
    ball(p, '#8d9e9b', x, y + dy, 0.03, r, r * 1.2, r * 0.8, 8)
  cyl(p, '#8c6d46', 0.33, y + 0.04, 0.03, 0.065, 0.08, 0.085, 14)
  ball(p, '#a07f52', 0.33, y + 0.095, 0.03, 0.075, 0.045, 0.075, 12)
  ball(p, '#8c6d46', 0.33, y + 0.15, 0.03, 0.02)
  cyl(p, rice, 0.62, y + 0.035, 0.03, 0.04, 0.07, 0.078, 14)
  // Top row: rolled scrolls, a pine bonsai and a gourd.
  y = 1.425
  for (const [dy, dz] of [
    [0.04, 0.07],
    [0.105, 0.01],
  ]) {
    cyl(p, rice, -0.5, y + dy, dz, 0.04, 0.34).rotation.z = turn
    cyl(p, indigo, -0.5, y + dy, dz, 0.02, 0.4).rotation.z = turn
  }
  cyl(p, clay, 0.18, y + 0.035, 0.03, 0.08, 0.07, 0.1, 12)
  rod(p, walnutDark, [0.18, y + 0.07, 0.03], [0.2, y + 0.18, 0.03], 0.016, 0.01)
  for (const [x, dy, r] of [
    [0.2, 0.2, 0.06],
    [0.13, 0.16, 0.045],
    [0.26, 0.15, 0.045],
  ])
    ball(p, bambooDark, x, y + dy, 0.03, r, r * 0.8, r, 8)
  ball(p, '#d9a55a', 0.66, y + 0.07, 0.03, 0.075, 0.07, 0.075, 12)
  ball(p, '#d9a55a', 0.66, y + 0.165, 0.03, 0.048, 0.048, 0.048, 12)
  rod(p, walnutDark, [0.66, y + 0.21, 0.03], [0.675, y + 0.25, 0.03], 0.008)
}

function teaCabinet(p) {
  const w = 1.84
  feet(p, w, 0.62, 0.14)
  box(p, walnut, 0, 0.49, 0, w, 0.7, 0.62, 0.03)
  box(p, walnutLight, 0, 0.87, 0, w + 0.06, 0.06, 0.68, 0.02)
  for (const s of sides) {
    box(p, walnutLight, s * 0.61, 0.49, 0.312, 0.56, 0.58, 0.03, 0.012)
    cyl(p, brass, s * 0.38, 0.49, 0.33, 0.05, 0.012, 0.05, 16).rotation.x = turn
  }
  for (const y of [0.27, 0.49, 0.71]) {
    box(p, walnutLight, 0, y, 0.312, 0.56, 0.19, 0.03, 0.012)
    rod(p, brass, [-0.08, y, 0.34], [0.08, y, 0.34], 0.014)
  }
  const y = 0.9
  // An iron kettle on a tray, two caddies, stacked cups and a wrapped tea cake.
  box(p, walnutDark, -0.45, y + 0.015, 0, 0.7, 0.03, 0.42, 0.012)
  ball(p, iron, -0.5, y + 0.13, 0, 0.15, 0.115, 0.15, 14)
  cyl(p, iron, -0.5, y + 0.245, 0, 0.07, 0.02, 0.06, 12)
  ball(p, walnutDark, -0.5, y + 0.265, 0, 0.025)
  rod(p, iron, [-0.38, y + 0.11, 0], [-0.24, y + 0.2, 0], 0.03, 0.014)
  ring(p, iron, -0.5, y + 0.3, 0, 0.09, 0.012, 16)
  for (const [x, z, c] of [
    [0.2, -0.12, bamboo],
    [0.36, -0.12, bambooDark],
  ]) {
    cyl(p, c, x, y + 0.08, z, 0.06, 0.16, 0.06, 12)
    cyl(p, walnutDark, x, y + 0.17, z, 0.062, 0.02, 0.062, 12)
  }
  for (let k = 0; k < 3; k++) cup(p, 0.62, y + k * 0.045, 0.08)
  cyl(p, rice, 0.3, y + 0.02, 0.14, 0.12, 0.04, 0.12, 18)
  cyl(p, indigo, 0.3, y + 0.021, 0.14, 0.045, 0.042, 0.045, 12)
}

// Four leaves folded in a zigzag, each a paper field behind bamboo slats.
function bambooScreen(p) {
  const n = 4,
    pw = 0.46,
    a = 0.3
  for (let i = 0; i < n; i++) {
    const g = group(p, (i - (n - 1) / 2) * pw * Math.cos(a), 0, 0).setRotation(0, i % 2 ? a : -a, 0)
    box(g, rice, 0, 0.86, 0, pw - 0.06, 1.6, 0.016)
    for (const s of sides) {
      box(g, walnutDark, s * (pw / 2 - 0.02), 0.86, 0, 0.04, 1.72, 0.05, 0.012)
      box(g, walnutDark, 0, 0.86 + s * 0.83, 0, pw, 0.06, 0.05, 0.012)
    }
    for (let k = -3; k <= 3; k++)
      for (const s of sides) box(g, k % 2 ? bamboo : bambooDark, k * 0.055, 0.86, s * 0.016, 0.036, 1.6, 0.016)
  }
}

function cushion(p) {
  cyl(p, indigo, 0, 0.06, 0, 0.37, 0.12, 0.34, 24)
  ball(p, indigoLight, 0, 0.12, 0, 0.33, 0.05, 0.33, 20)
  ring(p, rice, 0, 0.065, 0, 0.365, 0.012, 28).rotation.x = turn
  ball(p, rice, 0, 0.165, 0, 0.045, 0.02, 0.045)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    rod(
      p,
      indigo,
      [Math.cos(a) * 0.05, 0.168, Math.sin(a) * 0.05],
      [Math.cos(a) * 0.3, 0.135, Math.sin(a) * 0.3],
      0.006,
    )
  }
}

function teaStove(p) {
  cyl(p, clay, 0, 0.16, 0, 0.25, 0.32, 0.22, 18)
  cyl(p, '#8f4d38', 0, 0.33, 0, 0.225, 0.03, 0.225, 18)
  box(p, ink, 0, 0.11, 0.225, 0.16, 0.14, 0.06, 0.03)
  ball(p, '#ffb347', 0, 0.09, 0.25, 0.055, 0.045, 0.02).material = 'lit'
  ball(p, iron, 0, 0.45, 0, 0.17, 0.12, 0.17, 14)
  cyl(p, iron, 0, 0.565, 0, 0.075, 0.02, 0.065, 12)
  ball(p, walnutDark, 0, 0.585, 0, 0.026)
  rod(p, iron, [0.13, 0.43, 0], [0.29, 0.53, 0], 0.032, 0.015)
  ring(p, iron, 0, 0.63, 0, 0.1, 0.013, 16)
  for (const [x, z, r] of [
    [0.33, 0.2, 0.15],
    [0.38, 0.08, -0.4],
    [0.27, 0.3, 0.8],
  ]) {
    const dx = Math.cos(r) * 0.07,
      dz = Math.sin(r) * 0.07
    rod(p, ink, [x - dx, 0.03, z - dz], [x + dx, 0.03, z + dz], 0.03)
  }
}

function scroll(p) {
  for (const s of sides) {
    box(p, walnutDark, s * 0.4, 0.03, 0, 0.08, 0.06, 0.5, 0.02)
    box(p, walnut, s * 0.4, 0.89, 0, 0.05, 1.72, 0.05, 0.015)
  }
  box(p, walnut, 0, 1.72, 0, 0.92, 0.05, 0.06, 0.015)
  box(p, walnutDark, 0, 0.3, 0, 0.8, 0.035, 0.035, 0.01)
  // The hanging scroll, with an ink bamboo and a seal.
  box(p, rice, 0, 1.03, 0.035, 0.56, 1.2, 0.014)
  for (const y of [0.5, 1.56]) box(p, indigo, 0, y, 0.037, 0.6, 0.14, 0.016)
  cyl(p, walnutDark, 0, 1.66, 0.04, 0.022, 0.68).rotation.z = turn
  cyl(p, walnutDark, 0, 0.41, 0.04, 0.03, 0.7).rotation.z = turn
  for (const s of sides) cyl(p, walnut, s * 0.36, 0.41, 0.04, 0.036, 0.03).rotation.z = turn
  rod(p, '#4f6b4a', [-0.1, 0.62, 0.045], [-0.04, 1.42, 0.045], 0.012)
  rod(p, '#4f6b4a', [-0.03, 0.95, 0.045], [0.1, 1.2, 0.045], 0.008)
  for (const [x, y, r] of [
    [0.02, 1.3, -0.7],
    [0.12, 1.24, -0.3],
    [-0.02, 1.05, 0.6],
    [0.1, 1.12, 0.2],
    [0, 0.8, -0.5],
    [0.1, 0.76, -0.2],
  ])
    ball(p, ink, x, y, 0.045, 0.075, 0.016, 0.006, 8).rotation.z = r
  box(p, '#c8402f', 0.2, 0.64, 0.045, 0.05, 0.05, 0.006)
}

function paperLantern(p) {
  const w = 0.4
  for (const i of sides) for (const j of sides) box(p, walnut, (i * w) / 2, 0.6, (j * w) / 2, 0.045, 1.2, 0.045, 0.012)
  box(p, '#ffe9b0', 0, 0.68, 0, w - 0.03, 0.84, w - 0.03).material = 'lit'
  box(p, walnutDark, 0, 0.25, 0, w + 0.06, 0.05, w + 0.06, 0.015)
  box(p, walnutDark, 0, 1.12, 0, w + 0.1, 0.06, w + 0.1, 0.015)
  box(p, walnut, 0, 1.2, 0, w - 0.1, 0.05, w - 0.1, 0.015)
  ring(p, walnutDark, 0, 1.28, 0, 0.05, 0.012, 12)
  for (const s of sides) {
    box(p, walnut, 0, 0.68, s * (w / 2 - 0.005), 0.03, 0.84, 0.02)
    box(p, walnut, s * (w / 2 - 0.005), 0.68, 0, 0.02, 0.84, 0.03)
    for (const y of [0.47, 0.89]) {
      box(p, walnut, 0, y, s * (w / 2 - 0.005), w, 0.025, 0.02)
      box(p, walnut, s * (w / 2 - 0.005), y, 0, 0.02, 0.025, w)
    }
  }
}

export const teahouse = new Set([
  'teaTable',
  'tatami',
  'curioShelf',
  'teaCabinet',
  'bambooScreen',
  'cushion',
  'teaStove',
  'scroll',
  'paperLantern',
])
export function teahouseModel(p, id) {
  if (id === 'teaTable') teaTable(p)
  else if (id === 'tatami') tatami(p)
  else if (id === 'curioShelf') curioShelf(p)
  else if (id === 'teaCabinet') teaCabinet(p)
  else if (id === 'bambooScreen') bambooScreen(p)
  else if (id === 'cushion') cushion(p)
  else if (id === 'teaStove') teaStove(p)
  else if (id === 'scroll') scroll(p)
  else if (id === 'paperLantern') paperLantern(p)
}
