import { group, box, ball, cyl, rod, ring, turn, tau } from './shapes.js'

// Honey dessert house: cream, strawberry pink, honey and chocolate. Cakes, jars
// and sweets keep the silhouettes apart from the other sets.
const cream = '#fff6e6',
  pink = '#f7a8c0',
  pinkDeep = '#e8719a',
  honey = '#f6b93b',
  honeyLight = '#ffd97a',
  honeyWood = '#e2a95c',
  honeyWoodDark = '#c08a45',
  straw = '#e8c67a',
  choc = '#7a4a32',
  chocDark = '#5a3324',
  mint = '#9fe0c8',
  berry = '#e8505b',
  leaf = '#6fbf5a',
  vanilla = '#fff0c9',
  caramel = '#c98a4b',
  caramelDark = '#a56c36',
  sky = '#a9d8f5',
  lilac = '#c9a7e8',
  silver = '#d7dbe2',
  white = '#ffffff'
const sides = [-1, 1]
const candy = [pink, mint, sky, honeyLight, lilac, berry]

// A macaron lying flat, standing on y.
function macaron(p, x, y, z, c, s = 1) {
  ball(p, c, x, y + 0.018 * s, z, 0.06 * s, 0.022 * s, 0.06 * s, 10)
  cyl(p, cream, x, y + 0.04 * s, z, 0.054 * s, 0.014 * s, 0.054 * s, 12)
  ball(p, c, x, y + 0.062 * s, z, 0.06 * s, 0.022 * s, 0.06 * s, 10)
}

// A cupcake standing on y: a paper case and a swirl of frosting.
function cupcake(p, x, y, z, c, c2, s = 1) {
  cyl(p, c, x, y + 0.05 * s, z, 0.045 * s, 0.1 * s, 0.065 * s, 12)
  ball(p, c2, x, y + 0.115 * s, z, 0.07 * s, 0.035 * s, 0.07 * s, 10)
  ball(p, c2, x, y + 0.15 * s, z, 0.05 * s, 0.03 * s, 0.05 * s, 10)
  ball(p, c2, x, y + 0.18 * s, z, 0.03 * s, 0.025 * s, 0.03 * s, 8)
  ball(p, berry, x, y + 0.205 * s, z, 0.02 * s)
}

function strawberry(p, x, y, z, s = 1) {
  ball(p, berry, x, y + 0.03 * s, z, 0.035 * s, 0.04 * s, 0.035 * s, 8)
  ball(p, leaf, x, y + 0.066 * s, z, 0.03 * s, 0.01 * s, 0.03 * s, 6)
}

// A honey jar standing on y.
function honeyJar(p, x, y, z, s = 1) {
  cyl(p, honey, x, y + 0.1 * s, z, 0.085 * s, 0.2 * s, 0.085 * s, 14)
  cyl(p, honeyLight, x, y + 0.1 * s, z, 0.087 * s, 0.07 * s, 0.087 * s, 14)
  cyl(p, cream, x, y + 0.22 * s, z, 0.075 * s, 0.04 * s, 0.075 * s, 14)
  box(p, cream, x, y + 0.1 * s, z + 0.084 * s, 0.09 * s, 0.07 * s, 0.01 * s)
}

// A ring donut lying flat, standing on y.
function donut(p, x, y, z, c) {
  ring(p, caramel, x, y + 0.035, z, 0.06, 0.035, 14)
  ring(p, c, x, y + 0.048, z, 0.06, 0.03, 14)
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + x * 9
    box(p, candy[i % 6], x + Math.sin(a) * 0.06, y + 0.078, z + Math.cos(a) * 0.06, 0.03, 0.008, 0.01).rotation.y = a
  }
}

// A teacup on a saucer, standing on y.
function cup(p, x, y, z) {
  cyl(p, white, x, y + 0.006, z, 0.075, 0.012, 0.075, 14)
  cyl(p, white, x, y + 0.036, z, 0.035, 0.05, 0.05, 12)
  cyl(p, '#c98a55', x, y + 0.059, z, 0.042, 0.004, 0.042, 12)
}

function cakeCounter(p) {
  box(p, chocDark, 0, 0.05, 0, 1.8, 0.1, 0.66)
  box(p, cream, 0, 0.4, 0, 1.84, 0.6, 0.72, 0.03)
  for (const x of [-0.6, 0, 0.6]) {
    box(p, pink, x, 0.4, 0.362, 0.52, 0.42, 0.02, 0.008)
    ball(p, honey, x, 0.52, 0.38, 0.025)
  }
  box(p, honey, 0, 0.66, 0.362, 1.8, 0.025, 0.02)
  box(p, white, 0, 0.73, 0, 1.9, 0.06, 0.8, 0.02)
  // A raised back shelf for the top row.
  box(p, cream, 0, 0.9, -0.22, 1.7, 0.28, 0.3, 0.02)
  box(p, white, 0, 1.06, -0.22, 1.74, 0.04, 0.34, 0.015)
  // Front row: a strawberry cake, cupcakes and a chocolate cake.
  cyl(p, vanilla, -0.55, 0.83, 0.1, 0.17, 0.14, 0.17, 20)
  cyl(p, pink, -0.55, 0.915, 0.1, 0.175, 0.03, 0.175, 20)
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047
    strawberry(p, -0.55 + Math.sin(a) * 0.11, 0.93, 0.1 + Math.cos(a) * 0.11, 0.9)
  }
  for (const [x, c] of [
    [-0.12, mint],
    [0.06, pink],
    [0.24, honeyLight],
  ])
    cupcake(p, x, 0.76, 0.14, caramel, c)
  cyl(p, choc, 0.62, 0.82, 0.1, 0.16, 0.12, 0.16, 20)
  cyl(p, chocDark, 0.62, 0.89, 0.1, 0.165, 0.02, 0.165, 20)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257
    ball(p, cream, 0.62 + Math.sin(a) * 0.09, 0.91, 0.1 + Math.cos(a) * 0.09, 0.025)
  }
  ball(p, berry, 0.62, 0.93, 0.1, 0.035)
  // Top row: macarons and a small cake on a stand.
  for (let i = 0; i < 5; i++) macaron(p, -0.62 + i * 0.14, 1.08, -0.2, candy[i], 1.1)
  cyl(p, white, 0.3, 1.1, -0.22, 0.07, 0.04, 0.07, 12)
  cyl(p, white, 0.3, 1.15, -0.22, 0.03, 0.06, 0.03, 8)
  cyl(p, white, 0.3, 1.19, -0.22, 0.15, 0.02, 0.15, 18)
  cyl(p, pink, 0.3, 1.27, -0.22, 0.12, 0.14, 0.12, 18)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257
    ball(p, cream, 0.3 + Math.sin(a) * 0.08, 1.35, -0.22 + Math.cos(a) * 0.08, 0.022)
  }
  strawberry(p, 0.3, 1.34, -0.22, 1.1)
  // A striped awning on brass posts.
  for (const s of sides) rod(p, honey, [s * 0.88, 0.76, -0.32], [s * 0.88, 1.62, -0.32], 0.02)
  const awning = group(p, 0, 1.6, -0.32).setRotation(0.22, 0, 0)
  for (let i = 0; i < 8; i++) {
    const x = -0.84 + i * 0.24,
      c = i % 2 ? cream : pink
    box(awning, c, x, 0, 0.38, 0.24, 0.03, 0.76)
    ball(awning, c, x, -0.02, 0.76, 0.12, 0.05, 0.03, 8)
  }
}

function dessertTable(p) {
  for (const i of sides) for (const j of sides) cyl(p, white, i * 0.8, 0.35, j * 0.33, 0.05, 0.7, 0.065, 10)
  box(p, cream, 0, 0.72, 0, 1.84, 0.07, 0.86, 0.03)
  box(p, pink, 0, 0.765, 0, 1.88, 0.03, 0.9, 0.012)
  for (let i = 0; i < 13; i++) ball(p, pink, -0.84 + i * 0.14, 0.75, 0.45, 0.07, 0.05, 0.02, 8)
  const y = 0.78
  // A layer cake on a stand.
  cyl(p, white, 0, y + 0.02, -0.05, 0.1, 0.04, 0.07, 14)
  cyl(p, white, 0, y + 0.09, -0.05, 0.03, 0.1, 0.03, 8)
  cyl(p, white, 0, y + 0.15, -0.05, 0.25, 0.02, 0.25, 24)
  cyl(p, vanilla, 0, y + 0.24, -0.05, 0.2, 0.16, 0.2, 24)
  cyl(p, pink, 0, y + 0.27, -0.05, 0.204, 0.03, 0.204, 24)
  cyl(p, pink, 0, y + 0.335, -0.05, 0.205, 0.03, 0.205, 24)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    ball(p, pink, Math.sin(a) * 0.2, y + 0.3, -0.05 + Math.cos(a) * 0.2, 0.03, 0.045, 0.03, 8)
    strawberry(p, Math.sin(a) * 0.12, y + 0.35, -0.05 + Math.cos(a) * 0.12, 0.9)
  }
  // A teapot with two cups.
  ball(p, pinkDeep, -0.58, y + 0.1, 0, 0.13, 0.1, 0.13, 14)
  cyl(p, pinkDeep, -0.58, y + 0.19, 0, 0.05, 0.02, 0.04, 12)
  ball(p, honey, -0.58, y + 0.21, 0, 0.022)
  rod(p, pinkDeep, [-0.47, y + 0.09, 0], [-0.35, y + 0.17, 0], 0.03, 0.014)
  ring(p, pinkDeep, -0.72, y + 0.1, 0, 0.045, 0.013, 12).rotation.x = turn
  cup(p, -0.36, y, 0.24)
  cup(p, -0.56, y, 0.27)
  // A plate of cookies and a cupcake.
  cyl(p, white, 0.6, y + 0.006, 0.14, 0.15, 0.012, 0.15, 18)
  for (const [dx, dz] of [
    [-0.06, -0.03],
    [0.06, -0.02],
    [0, 0.07],
  ]) {
    cyl(p, caramel, 0.6 + dx, y + 0.022, 0.14 + dz, 0.05, 0.02, 0.05, 12)
    ball(p, choc, 0.6 + dx + 0.015, y + 0.034, 0.14 + dz, 0.012)
  }
  cupcake(p, 0.48, y, -0.2, pink, vanilla, 1.2)
}

function honeyShelf(p) {
  const w = 1.8,
    h = 1.5,
    d = 0.5
  for (const s of sides) box(p, honeyWood, s * (w / 2 - 0.03), h / 2, 0, 0.06, h, d, 0.015)
  box(p, honeyWoodDark, 0, h / 2, -d / 2 + 0.02, w - 0.06, h - 0.1, 0.03)
  for (const y of [0.1, 0.56, 1.02, 1.47]) box(p, honeyWood, 0, y, 0, w - 0.06, 0.06, d - 0.02, 0.015)
  // Bottom row: honey jars and a dipper pot.
  let y = 0.13
  for (const [x, s] of [
    [-0.66, 1],
    [-0.42, 1.15],
    [-0.17, 1],
    [0.1, 1.1],
  ])
    honeyJar(p, x, y, 0.02, s)
  cyl(p, honeyWoodDark, 0.52, y + 0.08, 0.02, 0.1, 0.16, 0.11, 14)
  rod(p, honeyWood, [0.52, y + 0.1, 0.02], [0.64, y + 0.34, 0.06], 0.014)
  ball(p, honeyWood, 0.65, y + 0.36, 0.06, 0.04, 0.05, 0.04, 10)
  // Second row: a honey bear, a honeycomb and a small jar.
  y = 0.59
  ball(p, caramel, -0.58, y + 0.11, 0.02, 0.1, 0.11, 0.09, 12)
  ball(p, caramel, -0.58, y + 0.26, 0.02, 0.075, 0.07, 0.07, 12)
  ball(p, caramel, -0.58, y + 0.25, 0.08, 0.035, 0.03, 0.03, 8)
  for (const s of sides) {
    ball(p, caramel, -0.58 + s * 0.055, y + 0.32, 0.02, 0.028)
    ball(p, choc, -0.58 + s * 0.03, y + 0.28, 0.08, 0.01)
  }
  cyl(p, white, 0, y + 0.008, 0.02, 0.2, 0.016, 0.2, 20)
  for (const [dx, dz] of [
    [0, 0],
    [0.09, 0],
    [-0.09, 0],
    [0.045, 0.078],
    [-0.045, 0.078],
  ])
    cyl(p, honey, dx, y + 0.04, 0.02 + dz, 0.05, 0.05, 0.05, 6)
  honeyJar(p, 0.55, y, 0.02, 0.9)
  // Third row: a straw skep hive, jars and a dipper.
  y = 1.05
  for (let k = 0; k < 5; k++) ring(p, straw, 0.45, y + 0.04 + k * 0.06, 0, 0.16 - k * 0.026, 0.036, 20)
  ball(p, straw, 0.45, y + 0.34, 0, 0.05)
  ball(p, chocDark, 0.45, y + 0.05, 0.17, 0.035, 0.03, 0.02)
  honeyJar(p, -0.6, y, 0.02, 1)
  honeyJar(p, -0.36, y, 0.02, 0.85)
  cyl(p, honeyWoodDark, -0.1, y + 0.07, 0.02, 0.09, 0.14, 0.1, 14)
  // Top: a big jar with a dipper and a pot of daisies.
  y = 1.5
  honeyJar(p, -0.5, y, 0, 1.5)
  rod(p, honeyWood, [-0.5, y + 0.3, 0], [-0.38, y + 0.52, 0.03], 0.016)
  cyl(p, white, 0.3, y + 0.07, 0, 0.1, 0.14, 0.12, 14)
  for (const [x, h] of [
    [0.22, 0.2],
    [0.3, 0.27],
    [0.38, 0.21],
  ]) {
    rod(p, leaf, [x, y + 0.12, 0], [x, y + 0.12 + h, 0], 0.008)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      ball(p, white, x + Math.sin(a) * 0.04, y + 0.13 + h, Math.cos(a) * 0.04, 0.03, 0.012, 0.03, 6)
    }
    ball(p, honey, x, y + 0.14 + h, 0, 0.025)
  }
}

function macaronTower(p) {
  cyl(p, white, 0, 0.03, 0, 0.22, 0.06, 0.18, 18)
  cyl(p, white, 0, 0.17, 0, 0.04, 0.22, 0.04, 10)
  cyl(p, white, 0, 0.29, 0, 0.33, 0.03, 0.33, 28)
  // A paper cone carries five rings of macarons.
  cyl(p, cream, 0, 0.56, 0, 0.2, 0.5, 0.04, 16)
  for (let k = 0; k < 5; k++) {
    const r = 0.25 - k * 0.045,
      y = 0.31 + k * 0.095,
      n = 9 - k
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n + k * 0.4
      macaron(p, Math.sin(a) * r, y, Math.cos(a) * r, candy[(i + k) % 6], 1.1)
    }
  }
  macaron(p, 0, 0.31 + 5 * 0.095, 0, pinkDeep, 1.3)
}

function donutRack(p) {
  cyl(p, white, 0, 0.02, 0, 0.2, 0.04, 0.18, 18)
  cyl(p, silver, 0, 0.5, 0, 0.02, 0.96, 0.02, 8)
  ring(p, silver, 0, 1.0, 0, 0.04, 0.012, 12).rotation.x = turn
  for (const [y, r, n, off] of [
    [0.3, 0.34, 5, 0],
    [0.58, 0.26, 4, 0.5],
    [0.84, 0.2, 3, 0.9],
  ]) {
    cyl(p, white, 0, y, 0, r, 0.025, r, 24)
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n + off
      donut(p, Math.sin(a) * (r - 0.1), y + 0.012, Math.cos(a) * (r - 0.1), candy[(i + n) % 6])
    }
  }
}

function chocFountain(p) {
  cyl(p, silver, 0, 0.05, 0, 0.3, 0.1, 0.28, 24)
  cyl(p, silver, 0, 0.17, 0, 0.28, 0.14, 0.34, 24)
  cyl(p, choc, 0, 0.245, 0, 0.31, 0.012, 0.31, 24)
  cyl(p, choc, 0, 0.6, 0, 0.06, 0.7, 0.06, 12)
  // Three tiers, each spilling chocolate onto the one below.
  for (const [y, r] of [
    [0.45, 0.25],
    [0.66, 0.19],
    [0.86, 0.13],
  ]) {
    cyl(p, choc, 0, y, 0, r, 0.1, r - 0.14, 20)
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + y,
        dx = Math.sin(a),
        dz = Math.cos(a)
      rod(p, choc, [dx * r, y - 0.04, dz * r], [dx * (r + 0.02), y - 0.2, dz * (r + 0.02)], 0.012)
    }
  }
  ball(p, choc, 0, 0.99, 0, 0.075, 0.06, 0.075, 12)
  for (const [x, z] of [
    [0.2, 0.12],
    [-0.18, 0.14],
    [0.02, -0.22],
  ])
    strawberry(p, x, 0.245, z, 1.2)
}

function cupcakeStool(p) {
  cyl(p, pink, 0, 0.2, 0, 0.3, 0.4, 0.39, 24)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16,
      dx = Math.sin(a),
      dz = Math.cos(a)
    rod(p, pinkDeep, [dx * 0.31, 0.02, dz * 0.31], [dx * 0.395, 0.39, dz * 0.395], 0.02)
  }
  ball(p, vanilla, 0, 0.47, 0, 0.42, 0.14, 0.42, 20)
  ball(p, vanilla, 0, 0.6, 0, 0.32, 0.12, 0.32, 18)
  ball(p, vanilla, 0, 0.71, 0, 0.2, 0.09, 0.2, 14)
  ball(p, berry, 0, 0.82, 0, 0.075)
  rod(p, leaf, [0, 0.88, 0], [0.04, 0.95, 0.01], 0.008)
  for (const [x, y, z, i] of [
    [0.25, 0.55, 0.2, 0],
    [-0.2, 0.58, 0.22, 3],
    [0.05, 0.66, 0.26, 4],
    [-0.28, 0.52, -0.1, 2],
    [0.3, 0.53, -0.05, 5],
    [0.12, 0.74, 0.1, 1],
  ])
    box(p, candy[i], x, y, z, 0.05, 0.014, 0.016).rotation.y = x * 7
}

function gumball(p) {
  cyl(p, berry, 0, 0.05, 0, 0.26, 0.1, 0.24, 20)
  cyl(p, berry, 0, 0.24, 0, 0.2, 0.28, 0.15, 20)
  box(p, silver, 0, 0.2, 0.2, 0.1, 0.08, 0.04, 0.01)
  cyl(p, silver, 0, 0.4, 0, 0.17, 0.04, 0.17, 20)
  // The globe is a ball of gumballs around a pink core.
  ball(p, pink, 0, 0.64, 0, 0.2, 0.2, 0.2, 14)
  for (let i = 0; i < 48; i++) {
    const t = (i + 0.5) / 48,
      y = 1 - 2 * t,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996
    if (y < -0.75) continue
    ball(p, candy[i % 6], Math.sin(a) * r * 0.21, 0.64 + y * 0.21, Math.cos(a) * r * 0.21, 0.06)
  }
  cyl(p, berry, 0, 0.87, 0, 0.1, 0.05, 0.07, 14)
  ball(p, silver, 0, 0.92, 0, 0.035)
}

function lollipopTree(p) {
  cyl(p, white, 0, 0.03, 0, 0.22, 0.06, 0.18, 18)
  cyl(p, white, 0, 0.5, 0, 0.025, 0.9, 0.025, 8)
  for (const [a, y, c] of [
    [0.3, 0.55, pink],
    [1.6, 0.62, honey],
    [2.9, 0.5, mint],
    [4.2, 0.66, sky],
    [5.4, 0.56, lilac],
  ]) {
    const g = group(p, Math.sin(a) * 0.06, y, Math.cos(a) * 0.06).setRotation(0, a, 0)
    rod(g, white, [0, -0.12, 0], [0, 0.1, 0.14], 0.012)
    cyl(g, c, 0, 0.12, 0.16, 0.1, 0.035, 0.1, 20).rotation.x = turn
    ring(g, white, 0, 0.12, 0.18, 0.055, 0.012, 20).rotation.x = turn
    ball(g, white, 0, 0.12, 0.18, 0.02)
  }
  cyl(p, berry, 0, 1.08, 0, 0.15, 0.04, 0.15, 24).rotation.x = turn
  ring(p, white, 0, 1.08, 0.022, 0.09, 0.016, 24).rotation.x = turn
  ball(p, white, 0, 1.08, 0.022, 0.03)
}

function gingerbread(p) {
  cyl(p, cream, 0, 0.015, 0, 0.44, 0.03, 0.44, 28)
  box(p, caramel, 0, 0.21, 0, 0.52, 0.36, 0.44)
  for (const s of sides)
    for (const [y, w] of [
      [0.43, 0.44],
      [0.51, 0.26],
      [0.59, 0.1],
    ])
      box(p, caramel, 0, y, s * 0.2, w, 0.08, 0.04)
  // Iced roof with drips along the eaves and gumdrops on the ridge.
  const slope = Math.atan2(0.27, 0.3)
  for (const s of sides) {
    const g = group(p, s * 0.15, 0.525, 0).setRotation(0, 0, -s * slope)
    box(g, caramelDark, 0, 0, 0, 0.42, 0.04, 0.52)
    box(g, white, 0, 0.03, 0, 0.4, 0.02, 0.5)
    for (const z of [-0.2, -0.1, 0, 0.1, 0.2]) ball(g, white, s * 0.2, -0.01, z, 0.03, 0.05, 0.045, 8)
  }
  for (const [z, c] of [
    [-0.18, pink],
    [-0.06, mint],
    [0.06, honey],
    [0.18, sky],
  ])
    ball(p, c, 0, 0.71, z, 0.04)
  box(p, caramel, 0.13, 0.6, -0.1, 0.09, 0.16, 0.09)
  box(p, white, 0.13, 0.69, -0.1, 0.11, 0.03, 0.11)
  // Door, windows and a peppermint on the gable.
  box(p, chocDark, 0, 0.14, 0.225, 0.13, 0.22, 0.02)
  box(p, white, 0, 0.26, 0.225, 0.17, 0.025, 0.02)
  ball(p, honey, 0.04, 0.14, 0.24, 0.015)
  for (const s of sides) {
    box(p, white, s * 0.17, 0.24, 0.222, 0.13, 0.13, 0.015)
    box(p, sky, s * 0.17, 0.24, 0.225, 0.1, 0.1, 0.02)
    box(p, white, s * 0.17, 0.24, 0.236, 0.012, 0.1, 0.004)
    box(p, white, s * 0.17, 0.24, 0.236, 0.1, 0.012, 0.004)
  }
  cyl(p, white, 0, 0.5, 0.225, 0.06, 0.02, 0.06, 16).rotation.x = turn
  ring(p, berry, 0, 0.5, 0.236, 0.035, 0.012, 16).rotation.x = turn
  for (let i = -3; i <= 3; i++) if (i) ball(p, candy[(i + 6) % 6], i * 0.1, 0.06, 0.26, 0.035)
}

export const sweet = new Set([
  'cakeCounter',
  'dessertTable',
  'honeyShelf',
  'macaronTower',
  'donutRack',
  'chocFountain',
  'cupcakeStool',
  'gumball',
  'lollipopTree',
  'gingerbread',
])
export function sweetModel(p, id) {
  if (id === 'cakeCounter') cakeCounter(p)
  else if (id === 'dessertTable') dessertTable(p)
  else if (id === 'honeyShelf') honeyShelf(p)
  else if (id === 'macaronTower') macaronTower(p)
  else if (id === 'donutRack') donutRack(p)
  else if (id === 'chocFountain') chocFountain(p)
  else if (id === 'cupcakeStool') cupcakeStool(p)
  else if (id === 'gumball') gumball(p)
  else if (id === 'lollipopTree') lollipopTree(p)
  else if (id === 'gingerbread') gingerbread(p)
}
