import { group, box, ball, cyl, rod, ring, turn, tau } from './shapes.js'

// Rose living room: ivory lacquer, rose velvet and gilding. Blooms, tufting and
// carved trim keep the silhouettes apart from the other sets.
const ivory = '#fff6e8',
  ivoryShade = '#eeddc6',
  pink = '#f08aa5',
  roseDeep = '#d8507a',
  roseDark = '#a2335c',
  blush = '#fbc9d4',
  gold = '#e7b54d',
  goldDark = '#b8862f',
  leaf = '#7fb36a',
  leafDark = '#4e8a4c',
  wood = '#c78f63',
  woodDark = '#8c583b',
  ink = '#3b2a31',
  white = '#ffffff'
const sides = [-1, 1]

// A rose bloom facing +z. Pass a thin d to paint one flat, as on a canvas.
function bloom(p, x, y, z, r, c = roseDeep, c2 = pink, d = r) {
  ball(p, c, x, y, z, r, r, d, 10)
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + 0.5
    ball(p, c2, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, z + d * 0.25, r * 0.62, r * 0.62, d * 0.6, 8)
  }
}

// A potted rose bush standing on y.
function pot(p, x, y, z, c, s = 1) {
  cyl(p, c, x, y + 0.075 * s, z, 0.07 * s, 0.15 * s, 0.095 * s, 12)
  cyl(p, c, x, y + 0.16 * s, z, 0.105 * s, 0.03 * s, 0.105 * s, 12)
  ball(p, leafDark, x, y + 0.29 * s, z, 0.15 * s, 0.12 * s, 0.14 * s, 10)
  ball(p, leaf, x + 0.05 * s, y + 0.33 * s, z + 0.03 * s, 0.1 * s, 0.08 * s, 0.1 * s, 8)
  bloom(p, x - 0.06 * s, y + 0.34 * s, z + 0.1 * s, 0.05 * s)
  bloom(p, x + 0.07 * s, y + 0.37 * s, z + 0.07 * s, 0.045 * s, pink)
  bloom(p, x, y + 0.42 * s, z + 0.01 * s, 0.045 * s)
}

function roseSofa(p) {
  const w = 1.86
  for (const i of sides) for (const j of sides) cyl(p, gold, i * 0.8, 0.08, j * 0.3, 0.045, 0.16, 0.06, 10)
  box(p, ivory, 0, 0.26, 0, w, 0.2, 0.8, 0.06)
  box(p, gold, 0, 0.19, 0.4, w - 0.3, 0.035, 0.02)
  for (const s of sides) box(p, pink, s * 0.375, 0.445, 0.07, 0.74, 0.17, 0.62, 0.08)
  box(p, pink, 0, 0.78, -0.31, w, 0.84, 0.22, 0.11)
  // A carved crest rail with a rose medallion.
  box(p, ivory, 0, 1.235, -0.31, 1.1, 0.13, 0.17, 0.06)
  ball(p, ivory, 0, 1.32, -0.31, 0.13, 0.09, 0.085, 12)
  bloom(p, 0, 1.32, -0.24, 0.06)
  for (const s of sides) {
    const x = s * 0.84
    box(p, pink, x, 0.5, 0.03, 0.18, 0.42, 0.74, 0.08)
    cyl(p, ivory, x, 0.71, 0.03, 0.11, 0.76, 0.11, 14).rotation.x = turn
    ball(p, gold, x, 0.71, 0.41, 0.045)
  }
  for (let i = -2; i <= 2; i++) for (const y of [0.64, 0.92]) ball(p, gold, i * 0.3, y, -0.2, 0.022)
  for (const [x, c, rz] of [
    [-0.42, blush, 0.16],
    [0.42, ivory, -0.16],
  ]) {
    const g = group(p, x, 0.68, -0.1).setRotation(-0.2, 0, rz)
    box(g, c, 0, 0, 0, 0.36, 0.34, 0.14, 0.07)
    bloom(g, 0, 0, 0.07, 0.055)
  }
}

function petalRug(p) {
  cyl(p, roseDark, 0, 0.021, 0, 0.921, 0.042, undefined, 40)
  cyl(p, ivory, 0, 0.026, 0, 0.86, 0.042, undefined, 40)
  // Three rings of petals, each ring smaller, deeper and a little higher.
  const petals = (n, r, a, b, y, c, off) => {
    for (let i = 0; i < n; i++) {
      const t = (i * tau) / n + off
      ball(p, c, Math.sin(t) * r, y, Math.cos(t) * r, a, 0.014, b, 12).rotation.y = t
    }
  }
  petals(10, 0.6, 0.2, 0.27, 0.052, blush, 0)
  petals(8, 0.4, 0.17, 0.21, 0.058, pink, 0.39)
  petals(6, 0.21, 0.12, 0.15, 0.064, roseDeep, 0.2)
  ball(p, gold, 0, 0.07, 0, 0.1, 0.016, 0.1, 14)
}

function piano(p) {
  const w = 1.84
  box(p, ivoryShade, 0, 0.05, -0.12, w + 0.04, 0.1, 0.56, 0.02)
  box(p, ivory, 0, 0.7, -0.12, w, 1.24, 0.5, 0.03)
  box(p, ivory, 0, 1.35, -0.12, w + 0.06, 0.06, 0.56, 0.02)
  // Keyboard shelf, keys and the fallboard.
  box(p, ivory, 0, 0.66, 0.27, w, 0.08, 0.3, 0.02)
  box(p, white, 0, 0.71, 0.29, 1.5, 0.03, 0.2, 0.008)
  const kw = 1.5 / 21
  for (let k = 0; k < 20; k++) {
    if (k % 7 === 2 || k % 7 === 6) continue
    box(p, ink, -0.75 + (k + 1) * kw, 0.73, 0.245, 0.034, 0.03, 0.11, 0.006)
  }
  box(p, ivoryShade, 0, 0.8, 0.14, w - 0.1, 0.2, 0.03)
  ball(p, gold, 0, 0.82, 0.158, 0.03, 0.03, 0.012)
  for (const s of sides) {
    box(p, ivory, s * 0.82, 0.31, 0.33, 0.1, 0.62, 0.1, 0.02)
    box(p, ivory, s * 0.82, 0.03, 0.31, 0.15, 0.06, 0.2, 0.02)
    box(p, gold, s * 0.07, 0.045, 0.2, 0.05, 0.025, 0.14)
  }
  // Music desk with a sheet.
  box(p, ivory, 0, 1.03, 0.15, 0.8, 0.3, 0.03, 0.01)
  box(p, white, 0, 1.04, 0.172, 0.46, 0.28, 0.012)
  for (const y of [0.97, 1.01, 1.05, 1.09]) box(p, ink, 0, y, 0.18, 0.36, 0.008, 0.004)
  // Painted roses and candle sconces.
  for (const x of [-0.56, 0, 0.56]) bloom(p, x, x ? 1.17 : 1.25, 0.134, 0.07, roseDeep, pink, 0.012)
  for (const s of sides) {
    ball(p, leaf, s * 0.28, 1.22, 0.134, 0.09, 0.035, 0.01, 8).rotation.z = s * 0.4
    rod(p, gold, [s * 0.8, 1.02, 0.13], [s * 0.8, 1.02, 0.24], 0.014)
    cyl(p, gold, s * 0.8, 1.035, 0.24, 0.045, 0.02, 0.05, 12)
    cyl(p, ivory, s * 0.8, 1.11, 0.24, 0.022, 0.13, 0.02, 8)
    ball(p, '#ffd27a', s * 0.8, 1.2, 0.24, 0.02, 0.04, 0.02, 8).material = 'lit'
  }
  // A vase of roses and a stack of scores on the lid.
  cyl(p, blush, -0.55, 1.46, -0.12, 0.06, 0.16, 0.085, 12)
  ball(p, leafDark, -0.55, 1.6, -0.12, 0.13, 0.09, 0.12, 10)
  bloom(p, -0.62, 1.64, -0.03, 0.055)
  bloom(p, -0.49, 1.67, -0.05, 0.05, pink)
  bloom(p, -0.55, 1.7, -0.1, 0.05)
  box(p, white, 0.45, 1.395, -0.12, 0.34, 0.03, 0.24).rotation.y = 0.25
  box(p, blush, 0.46, 1.42, -0.11, 0.3, 0.02, 0.22).rotation.y = -0.1
}

function velvetChair(p) {
  for (const i of sides) for (const j of sides) cyl(p, gold, i * 0.31, 0.08, j * 0.3, 0.04, 0.16, 0.055, 10)
  box(p, roseDark, 0, 0.27, 0.02, 0.82, 0.22, 0.78, 0.07)
  box(p, pink, 0, 0.45, 0.08, 0.56, 0.15, 0.56, 0.07)
  box(p, roseDark, 0, 0.84, -0.29, 0.82, 0.94, 0.2, 0.09)
  for (const s of sides) {
    box(p, roseDark, s * 0.37, 0.46, 0.07, 0.13, 0.32, 0.64, 0.05)
    cyl(p, pink, s * 0.37, 0.64, 0.08, 0.095, 0.66, 0.095, 14).rotation.x = turn
    ball(p, gold, s * 0.37, 0.64, 0.41, 0.035)
    box(p, roseDark, s * 0.37, 1.0, -0.09, 0.1, 0.5, 0.26, 0.045)
  }
  for (const x of [-0.14, 0.14]) for (const y of [0.78, 1.02]) ball(p, gold, x, y, -0.19, 0.022)
  ball(p, blush, 0, 0.63, -0.06, 0.17, 0.15, 0.08, 14)
  bloom(p, 0, 0.63, 0.02, 0.06)
}

function roseTable(p) {
  cyl(p, ivory, 0, 0.035, 0, 0.27, 0.07, 0.2, 20)
  cyl(p, gold, 0, 0.085, 0, 0.14, 0.03, 0.09, 16)
  cyl(p, ivory, 0, 0.27, 0, 0.055, 0.34, 0.055, 12)
  ball(p, ivory, 0, 0.25, 0, 0.1, 0.13, 0.1, 12)
  cyl(p, ivory, 0, 0.475, 0, 0.42, 0.06, 0.42, 28)
  ring(p, gold, 0, 0.475, 0, 0.42, 0.022, 36).rotation.x = turn
  cyl(p, blush, 0, 0.509, 0, 0.22, 0.008, 0.22, 20)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    ball(p, blush, Math.sin(a) * 0.22, 0.509, Math.cos(a) * 0.22, 0.032, 0.006, 0.032, 6)
  }
  // A vase of roses.
  ball(p, ivoryShade, -0.08, 0.61, -0.05, 0.09, 0.1, 0.09, 14)
  cyl(p, ivoryShade, -0.08, 0.73, -0.05, 0.045, 0.08, 0.062, 12)
  rod(p, leafDark, [-0.08, 0.75, -0.05], [-0.08, 0.9, -0.05], 0.012)
  ball(p, leaf, -0.15, 0.82, -0.03, 0.07, 0.022, 0.035, 8).rotation.z = 0.6
  ball(p, leaf, -0.01, 0.8, -0.03, 0.07, 0.022, 0.035, 8).rotation.z = -0.6
  bloom(p, -0.08, 0.95, -0.04, 0.07)
  bloom(p, -0.17, 0.87, -0.02, 0.05, pink)
  bloom(p, 0.01, 0.86, -0.03, 0.05)
  // A cup of tea and a book.
  cyl(p, white, 0.2, 0.511, 0.12, 0.09, 0.012, 0.09, 16)
  cyl(p, white, 0.2, 0.547, 0.12, 0.04, 0.06, 0.055, 12)
  cyl(p, '#c98a55', 0.2, 0.578, 0.12, 0.045, 0.004, 0.045, 12)
  box(p, roseDeep, -0.1, 0.52, 0.24, 0.24, 0.035, 0.17, 0.008).rotation.y = 0.3
  box(p, ivory, -0.1, 0.52, 0.243, 0.22, 0.025, 0.172).rotation.y = 0.3
}

function longClock(p) {
  box(p, woodDark, 0, 0.16, 0, 0.62, 0.32, 0.46, 0.02)
  box(p, gold, 0, 0.335, 0, 0.5, 0.03, 0.38)
  box(p, wood, 0, 0.74, 0, 0.44, 0.8, 0.32, 0.02)
  box(p, ink, 0, 0.75, 0.155, 0.24, 0.6, 0.02)
  rod(p, goldDark, [0, 1.1, 0.172], [0.03, 0.62, 0.172], 0.008)
  ball(p, gold, 0.03, 0.58, 0.172, 0.075, 0.075, 0.02, 16)
  box(p, woodDark, 0, 1.37, 0, 0.64, 0.46, 0.44, 0.03)
  cyl(p, ivory, 0, 1.37, 0.225, 0.19, 0.02, 0.19, 24).rotation.x = turn
  ring(p, gold, 0, 1.37, 0.232, 0.19, 0.02, 28).rotation.x = turn
  rod(p, ink, [0, 1.37, 0.242], [0, 1.5, 0.242], 0.012)
  rod(p, ink, [0, 1.37, 0.242], [0.09, 1.33, 0.242], 0.014)
  box(p, woodDark, 0, 1.64, 0, 0.7, 0.08, 0.5, 0.03)
  for (const s of sides) ball(p, woodDark, s * 0.24, 1.71, 0.14, 0.11, 0.07, 0.1, 12)
  ball(p, gold, 0, 1.78, 0.14, 0.05, 0.075, 0.05, 10)
  for (const x of [-0.15, 0.15]) bloom(p, x, 0.17, 0.232, 0.06)
}

// Three steps, each with a pair of potted roses.
function roseStand(p) {
  for (const [y, z, c] of [
    [0.3, 0.3, roseDeep],
    [0.66, 0, white],
    [1.02, -0.3, blush],
  ]) {
    box(p, ivory, 0, y, z, 0.84, 0.04, 0.32, 0.015)
    for (const s of sides) box(p, ivory, s * 0.4, y / 2, z, 0.04, y, 0.3)
    pot(p, -0.2, y + 0.02, z, c)
    pot(p, 0.2, y + 0.02, z, c, 0.9)
  }
}

function easel(p) {
  for (const s of sides) rod(p, wood, [s * 0.34, 0, 0.16], [s * 0.1, 1.5, -0.06], 0.03, 0.025)
  rod(p, woodDark, [0, 0, -0.4], [0, 1.46, -0.08], 0.03, 0.025)
  // The canvas leans back with the front legs.
  const g = group(p, 0, 0, 0.16).setRotation(-0.146, 0, 0)
  box(g, wood, 0, 0.55, 0.05, 0.8, 0.05, 0.12, 0.015)
  box(g, gold, 0, 1.02, 0.03, 0.78, 0.92, 0.04, 0.01)
  box(g, white, 0, 1.02, 0.045, 0.68, 0.82, 0.03)
  rod(g, leafDark, [0.03, 0.68, 0.064], [-0.03, 1.02, 0.064], 0.012)
  rod(g, leafDark, [0.03, 0.68, 0.064], [0.16, 0.74, 0.064], 0.01)
  ball(g, leaf, -0.1, 0.8, 0.064, 0.1, 0.045, 0.006, 8).rotation.z = -0.5
  ball(g, leaf, 0.1, 0.9, 0.064, 0.1, 0.045, 0.006, 8).rotation.z = 0.5
  bloom(g, -0.04, 1.12, 0.064, 0.15, roseDeep, pink, 0.008)
  bloom(g, 0.16, 0.78, 0.064, 0.06, pink, blush, 0.006)
}

function birdcage(p) {
  cyl(p, woodDark, 0, 0.03, 0, 0.24, 0.06, 0.2, 18)
  cyl(p, gold, 0, 0.42, 0, 0.03, 0.72, 0.03, 10)
  ball(p, gold, 0, 0.42, 0, 0.06, 0.09, 0.06, 10)
  cyl(p, gold, 0, 0.8, 0, 0.3, 0.05, 0.3, 24)
  const r = 0.27,
    y0 = 0.82,
    y1 = 1.24
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    rod(p, gold, [x, y0, z], [x, y1, z], 0.009)
    rod(p, gold, [x, y1, z], [0, y1 + 0.2, 0], 0.009)
  }
  ring(p, gold, 0, y1, 0, r, 0.014, 28)
  ring(p, gold, 0, 1.03, 0, r, 0.009, 28)
  ball(p, gold, 0, y1 + 0.21, 0, 0.04)
  ring(p, gold, 0, y1 + 0.28, 0, 0.045, 0.012, 12).rotation.x = turn
  // A perch and a small bird.
  rod(p, wood, [-r + 0.02, 1.0, 0], [r - 0.02, 1.0, 0], 0.014)
  ball(p, '#8fc9ea', 0.02, 1.07, 0, 0.08, 0.07, 0.07, 12)
  ball(p, '#8fc9ea', 0.08, 1.14, 0, 0.052, 0.052, 0.052, 10)
  ball(p, '#ffb347', 0.135, 1.135, 0, 0.024, 0.014, 0.014, 6)
  for (const s of sides) ball(p, ink, 0.1, 1.158, s * 0.04, 0.012, 0.012, 0.012, 6)
  ball(p, '#6fa9d0', -0.07, 1.05, 0, 0.07, 0.02, 0.04, 8).rotation.z = 0.5
  // A garland of roses on the cage floor.
  for (const x of [-0.17, 0, 0.17]) bloom(p, x, 0.8, 0.28, 0.055)
  for (const x of [-0.09, 0.09]) ball(p, leaf, x, 0.8, 0.29, 0.05, 0.03, 0.02, 6)
}

function laceLamp(p) {
  cyl(p, ivory, 0, 0.03, 0, 0.22, 0.06, 0.17, 18)
  cyl(p, gold, 0, 0.35, 0, 0.028, 0.58, 0.028, 10)
  ball(p, gold, 0, 0.3, 0, 0.055, 0.085, 0.055, 10)
  cyl(p, ivory, 0, 0.66, 0, 0.28, 0.045, 0.28, 24)
  ring(p, gold, 0, 0.66, 0, 0.28, 0.018, 32).rotation.x = turn
  // The lamp and its lace shade.
  cyl(p, gold, 0, 0.7, 0, 0.085, 0.035, 0.06, 14)
  cyl(p, gold, 0, 0.83, 0, 0.02, 0.24, 0.02, 8)
  cyl(p, '#ffe4ec', 0, 1.02, 0, 0.2, 0.26, 0.13, 20).material = 'lit'
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14
    ball(p, blush, Math.sin(a) * 0.2, 0.89, Math.cos(a) * 0.2, 0.036, 0.03, 0.036, 6)
  }
  ring(p, gold, 0, 1.15, 0, 0.13, 0.012, 24).rotation.x = turn
  // A bud vase beside it.
  cyl(p, blush, -0.14, 0.735, 0.06, 0.03, 0.1, 0.022, 10)
  rod(p, leafDark, [-0.14, 0.78, 0.06], [-0.14, 0.86, 0.06], 0.008)
  bloom(p, -0.14, 0.89, 0.07, 0.045)
}

export const rose = new Set([
  'roseSofa',
  'petalRug',
  'piano',
  'velvetChair',
  'roseTable',
  'longClock',
  'roseStand',
  'easel',
  'birdcage',
  'laceLamp',
])
export function roseModel(p, id) {
  if (id === 'roseSofa') roseSofa(p)
  else if (id === 'petalRug') petalRug(p)
  else if (id === 'piano') piano(p)
  else if (id === 'velvetChair') velvetChair(p)
  else if (id === 'roseTable') roseTable(p)
  else if (id === 'longClock') longClock(p)
  else if (id === 'roseStand') roseStand(p)
  else if (id === 'easel') easel(p)
  else if (id === 'birdcage') birdcage(p)
  else if (id === 'laceLamp') laceLamp(p)
}
