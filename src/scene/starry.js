import { group, box, ball, cyl, rod, ring, turn, tau } from './shapes.js'

// Starry attic: night blues, moonlight and brass. Moons, constellations and
// glowing pieces keep the silhouettes apart from the other sets.
const night = '#2b3765',
  nightDeep = '#1c2348',
  nightLight = '#46578f',
  gold = '#f2c14e',
  goldDark = '#c9962f',
  moon = '#fff1bf',
  cream = '#fdf3dc',
  wood = '#a8714a',
  woodDark = '#7a4c33',
  woodLight = '#c9956a',
  brass = '#d9a441',
  red = '#e2574c',
  sea = '#4fa3c7',
  land = '#7fbf6a',
  ink = '#232842',
  white = '#ffffff'
const sides = [-1, 1]

// A crescent moon standing in the XY plane: tapered rods along an arc, thickest
// mid-arc. Pass lit to make it glow after dark.
function crescent(p, c, x, y, z, R, thick, a0, a1, n = 16, lit = false) {
  const at = (t) => {
    const a = a0 + (a1 - a0) * t
    return [x + Math.cos(a) * R, y + Math.sin(a) * R, z]
  }
  const rad = (t) => 0.008 + thick * Math.sin(Math.PI * t) ** 0.8
  const add = (node) => (lit ? (node.material = 'lit') : node)
  for (let i = 0; i < n; i++) {
    const t0 = i / n,
      t1 = (i + 1) / n
    add(rod(p, c, at(t0), at(t1), rad(t0), rad(t1), 10))
    add(ball(p, c, ...at(t0), rad(t0), rad(t0), rad(t0), 8))
  }
  add(ball(p, c, ...at(1), rad(1), rad(1), rad(1), 8))
}

// The same crescent lying flat, as an appliqué on a rug or a quilt.
function flatCrescent(p, c, x, y, z, R, thick, a0, a1, n = 22, h = 0.012) {
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = a0 + (a1 - a0) * t,
      r = 0.008 + thick * Math.sin(Math.PI * t) ** 0.8
    ball(p, c, x + Math.cos(a) * R, y, z + Math.sin(a) * R, r, h, r, 8)
  }
}

// A four-point twinkle lying flat.
function sparkle(p, c, x, y, z, r, h = 0.012, yaw = 0) {
  const g = group(p, x, y, z).setRotation(0, yaw, 0)
  box(g, c, 0, 0, 0, r * 2, h, r * 0.5)
  box(g, c, 0, 0, 0, r * 0.5, h, r * 2)
}

// A five-point star facing +z.
function star(p, c, x, y, z, r) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + turn
    ball(p, c, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, z, r * 0.55, r * 0.2, r * 0.18, 7).rotation.z = a
  }
  ball(p, c, x, y, z + r * 0.05, r * 0.38, r * 0.38, r * 0.2, 7)
}

// Dots joined by thin lines. Points are [u, v]; place maps them into the world.
function constellation(p, c, pts, lines, place, dot = 0.026, line = 0.006) {
  for (const [a, b] of lines) rod(p, c, place(pts[a]), place(pts[b]), line)
  for (const pt of pts) ball(p, c, ...place(pt), dot, dot, dot, 8)
}

function moonBed(p) {
  for (const i of sides) for (const j of sides) box(p, woodDark, i * 0.78, 0.06, j * 0.82, 0.14, 0.12, 0.14, 0.02)
  box(p, woodDark, 0, 0.2, 0, 1.74, 0.2, 1.84, 0.04)
  box(p, cream, 0, 0.39, 0, 1.58, 0.18, 1.72, 0.07)
  // The quilt, turned down at the fold, with a crescent and twinkles.
  box(p, night, 0, 0.47, 0.3, 1.62, 0.14, 1.16, 0.06)
  box(p, nightLight, 0, 0.5, -0.26, 1.62, 0.1, 0.18, 0.04)
  flatCrescent(p, moon, 0.3, 0.545, 0.45, 0.2, 0.075, 0.5, 4.7)
  for (const [x, z, r, yaw] of [
    [-0.5, 0.05, 0.07, 0.3],
    [-0.2, 0.6, 0.05, 0.8],
    [-0.55, 0.65, 0.045, 0.1],
    [0.42, 0.42, 0.04, 0.6],
    [0.55, 0.05, 0.05, 0.4],
    [0.55, 0.7, 0.04, 0.9],
    [-0.15, 0.3, 0.035, 0.2],
  ])
    sparkle(p, gold, x, 0.545, z, r, 0.012, yaw)
  for (const [x, z] of [
    [-0.35, 0.35],
    [0.2, 0.75],
    [0.62, 0.38],
    [-0.62, 0.3],
    [-0.05, 0.72],
  ])
    ball(p, moon, x, 0.545, z, 0.022, 0.01, 0.022, 6)
  for (const s of sides) box(p, white, s * 0.38, 0.55, -0.58, 0.62, 0.14, 0.38, 0.06)
  // The headboard: a brass ring with a crescent hanging inside.
  ring(p, brass, 0, 0.98, -0.88, 0.52, 0.045, 40).rotation.x = turn
  crescent(p, moon, 0, 1.0, -0.88, 0.3, 0.11, 0.9, 5.3, 18)
  rod(p, brass, [0, 1.47, -0.88], [0, 1.3, -0.88], 0.008)
  rod(p, brass, [0.36, 1.29, -0.88], [0.36, 1.12, -0.88], 0.006)
  star(p, gold, 0.36, 1.06, -0.88, 0.055)
}

function starRug(p) {
  cyl(p, nightDeep, 0, 0.021, 0, 0.921, 0.042, undefined, 40)
  cyl(p, night, 0, 0.026, 0, 0.86, 0.042, undefined, 40)
  ring(p, goldDark, 0, 0.05, 0, 0.8, 0.012, 48).rotation.x = turn
  // The dipper, a crescent and scattered twinkles.
  const pts = [
    [-0.55, -0.3],
    [-0.3, -0.4],
    [-0.08, -0.28],
    [0.1, -0.12],
    [0.14, 0.14],
    [0.44, 0.2],
    [0.5, -0.08],
  ]
  const lines = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 3],
  ]
  constellation(p, gold, pts, lines, ([u, v]) => [u, 0.05, v])
  flatCrescent(p, moon, -0.36, 0.05, 0.34, 0.2, 0.08, 0.6, 4.9, 24)
  for (const [x, z, r, yaw] of [
    [0.5, 0.52, 0.06, 0.3],
    [-0.08, 0.66, 0.045, 0.8],
    [0.3, -0.6, 0.05, 0.1],
    [-0.62, -0.02, 0.04, 0.6],
    [0.66, -0.36, 0.04, 0.4],
    [0.0, 0.32, 0.035, 0.9],
  ])
    sparkle(p, gold, x, 0.05, z, r, 0.012, yaw)
  for (const [x, z] of [
    [-0.2, -0.62],
    [0.6, 0.05],
    [0.05, 0.55],
    [0.2, 0.4],
    [-0.3, 0.05],
    [0.35, -0.3],
  ])
    ball(p, moon, x, 0.05, z, 0.02, 0.01, 0.02, 6)
}

function chartDesk(p) {
  const w = 1.84
  for (const i of sides) for (const j of sides) box(p, woodDark, i * 0.84, 0.35, j * 0.32, 0.09, 0.7, 0.09, 0.02)
  box(p, wood, 0, 0.74, 0, w, 0.08, 0.8, 0.02)
  // A drawer pedestal on the right and a slim drawer on the left.
  box(p, woodDark, 0.56, 0.45, 0, 0.56, 0.5, 0.68, 0.02)
  for (const y of [0.33, 0.57]) {
    box(p, woodLight, 0.56, y, 0.342, 0.48, 0.19, 0.02, 0.008)
    ball(p, gold, 0.56, y, 0.36, 0.025)
  }
  box(p, woodDark, -0.5, 0.62, 0.342, 0.5, 0.12, 0.02, 0.008)
  ball(p, gold, -0.5, 0.62, 0.36, 0.025)
  const y = 0.78
  // A star chart with a compass rose, a celestial circle and a constellation.
  const g = group(p, -0.34, y, 0.07).setRotation(0, 0.08, 0)
  box(g, cream, 0, 0.008, 0, 0.9, 0.016, 0.54)
  ring(g, goldDark, -0.28, 0.02, 0.06, 0.07, 0.005, 20)
  sparkle(g, goldDark, -0.28, 0.02, 0.06, 0.065, 0.006)
  ring(g, goldDark, 0.14, 0.02, -0.03, 0.17, 0.005, 28)
  const pts = [
    [0.04, -0.08],
    [0.1, 0.0],
    [0.18, -0.05],
    [0.24, 0.04],
    [0.15, 0.09],
  ]
  const lines = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 1],
  ]
  constellation(g, ink, pts, lines, ([u, v]) => [u, 0.02, v], 0.014, 0.004)
  for (const [u, v] of [
    [-0.1, -0.15],
    [-0.05, 0.17],
    [0.33, 0.17],
    [-0.36, -0.16],
  ])
    ball(g, goldDark, u, 0.02, v, 0.012, 0.006, 0.012, 6)
  // A rolled map, a candle, a magnifier and an open book.
  cyl(p, cream, -0.3, y + 0.04, -0.31, 0.04, 0.56).rotation.z = turn
  cyl(p, goldDark, -0.3, y + 0.04, -0.31, 0.043, 0.05).rotation.z = turn
  cyl(p, brass, 0.2, y + 0.01, -0.26, 0.06, 0.02, 0.05, 14)
  cyl(p, cream, 0.2, y + 0.095, -0.26, 0.022, 0.15, 0.02, 8)
  ball(p, '#ffd27a', 0.2, y + 0.2, -0.26, 0.02, 0.04, 0.02, 8).material = 'lit'
  ring(p, brass, 0.22, y + 0.015, 0.26, 0.055, 0.01, 20)
  cyl(p, '#cfeaf5', 0.22, y + 0.015, 0.26, 0.05, 0.004, 0.05, 16)
  rod(p, woodDark, [0.27, y + 0.015, 0.26], [0.37, y + 0.015, 0.3], 0.012)
  box(p, night, 0.62, y + 0.007, 0.06, 0.44, 0.014, 0.3, 0.004)
  box(p, cream, 0.52, y + 0.028, 0.06, 0.2, 0.02, 0.27).rotation.z = 0.12
  box(p, cream, 0.72, y + 0.028, 0.06, 0.2, 0.02, 0.27).rotation.z = -0.12
}

function orrery(p) {
  cyl(p, woodDark, 0, 0.035, 0, 0.24, 0.07, 0.2, 20)
  cyl(p, brass, 0, 0.26, 0, 0.035, 0.38, 0.035, 10)
  cyl(p, brass, 0, 0.47, 0, 0.11, 0.05, 0.11, 20)
  cyl(p, goldDark, 0, 0.5, 0, 0.125, 0.02, 0.125, 24)
  rod(p, brass, [0, 0.5, 0], [0, 0.6, 0], 0.02)
  ball(p, gold, 0, 0.66, 0, 0.11, 0.11, 0.11, 14).material = 'lit'
  // Three planets on brass arms, the outer one ringed, and a little moon.
  const arms = [
    [0.24, 0.56, 0.5, sea, 0.05],
    [0.33, 0.6, 2.7, red, 0.045],
    [0.4, 0.64, 4.5, '#d9b27a', 0.06],
  ]
  for (const [r, y, a, c, s] of arms) {
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    rod(p, brass, [0, y - 0.03, 0], [x, y, z], 0.01)
    rod(p, brass, [x, y, z], [x, y + 0.1, z], 0.008)
    ball(p, c, x, y + 0.1 + s, z, s, s, s, 12)
    if (r > 0.35) ring(p, goldDark, x, y + 0.1 + s, z, 0.09, 0.01, 20)
    else if (r < 0.3) ball(p, cream, x + 0.09, y + 0.16, z + 0.04, 0.02)
  }
  rod(p, brass, [0.11, 0.47, 0], [0.2, 0.47, 0], 0.012)
  ball(p, woodDark, 0.21, 0.47, 0, 0.03)
}

function moonLamp(p) {
  cyl(p, woodDark, 0, 0.03, 0, 0.22, 0.06, 0.18, 20)
  cyl(p, brass, 0, 0.42, 0, 0.025, 0.72, 0.025, 10)
  ball(p, brass, 0, 0.3, 0, 0.05, 0.08, 0.05, 10)
  cyl(p, brass, 0, 0.78, 0, 0.06, 0.03, 0.04, 12)
  crescent(p, moon, 0.02, 1.08, 0, 0.27, 0.1, 0.7, 5.0, 20, true)
  // Stars dangling in the hollow of the moon.
  rod(p, goldDark, [0.227, 1.25, 0], [0.227, 1.1, 0], 0.005)
  star(p, gold, 0.227, 1.06, 0, 0.05)
  rod(p, goldDark, [0.118, 1.33, 0], [0.118, 1.2, 0], 0.005)
  star(p, gold, 0.118, 1.165, 0, 0.04)
}

function starJar(p) {
  // A slatted crate with a glowing jar of stars, and a small jar beside it.
  box(p, wood, 0, 0.16, 0, 0.56, 0.32, 0.56, 0.02)
  for (const y of [0.09, 0.23])
    for (const s of sides) {
      box(p, woodLight, 0, y, s * 0.285, 0.5, 0.09, 0.012)
      box(p, woodLight, s * 0.285, y, 0, 0.012, 0.09, 0.5)
    }
  cyl(p, '#ffe9a8', 0, 0.55, 0, 0.2, 0.46, 0.2, 20).material = 'lit'
  cyl(p, '#ffe9a8', 0, 0.81, 0, 0.2, 0.06, 0.13, 20).material = 'lit'
  cyl(p, woodDark, 0, 0.87, 0, 0.14, 0.06, 0.14, 16)
  ball(p, woodDark, 0, 0.92, 0, 0.04)
  for (const [a, y, r] of [
    [-0.7, 0.5, 0.06],
    [0.1, 0.62, 0.07],
    [0.9, 0.46, 0.055],
    [-0.2, 0.4, 0.045],
    [0.5, 0.7, 0.045],
  ]) {
    const g = group(p, Math.sin(a) * 0.2, y, Math.cos(a) * 0.2).setRotation(0, a, 0)
    star(g, gold, 0, 0, 0.012, r)
  }
  cyl(p, '#ffe9a8', 0.4, 0.11, 0.22, 0.09, 0.22, 0.09, 14).material = 'lit'
  cyl(p, woodDark, 0.4, 0.235, 0.22, 0.07, 0.03, 0.07, 12)
  const small = group(p, 0.4, 0.12, 0.31).setRotation(0, 0.1, 0)
  star(small, gold, 0, 0, 0, 0.04)
}

function beanBag(p) {
  ball(p, night, 0, 0.3, 0, 0.44, 0.3, 0.44, 20)
  ball(p, night, 0, 0.52, -0.15, 0.36, 0.3, 0.3, 16)
  ball(p, nightLight, 0, 0.47, 0.1, 0.3, 0.12, 0.28, 16)
  star(p, gold, 0, 0.3, 0.43, 0.09)
  ball(p, cream, 0.2, 0.62, -0.02, 0.15, 0.13, 0.09, 14)
  for (const [x, y, z] of [
    [-0.3, 0.4, 0.28],
    [0.3, 0.33, 0.3],
  ])
    ball(p, moon, x, y, z, 0.025)
}

function rocket(p) {
  cyl(p, woodDark, 0, 0.03, 0, 0.24, 0.06, 0.2, 20)
  cyl(p, brass, 0, 0.14, 0, 0.025, 0.18, 0.025, 8)
  cyl(p, ink, 0, 0.25, 0, 0.1, 0.06, 0.07, 14)
  cyl(p, cream, 0, 0.55, 0, 0.14, 0.54, 0.14, 20)
  cyl(p, red, 0, 0.46, 0, 0.143, 0.05, 0.143, 20)
  cyl(p, red, 0, 0.94, 0, 0.14, 0.24, 0.012, 20)
  for (let i = 0; i < 3; i++) {
    const g = group(p, 0, 0, 0).setRotation(0, (i * tau) / 3 + 0.5, 0)
    box(g, red, 0, 0.38, 0.19, 0.03, 0.26, 0.16, 0.012)
  }
  cyl(p, night, 0, 0.66, 0.135, 0.055, 0.02, 0.055, 16).rotation.x = turn
  ring(p, gold, 0, 0.66, 0.14, 0.058, 0.012, 18).rotation.x = turn
  for (const [a, y] of [
    [-0.9, 0.74],
    [2.2, 0.6],
    [3.6, 0.76],
  ]) {
    const g = group(p, Math.sin(a) * 0.14, y, Math.cos(a) * 0.14).setRotation(0, a, 0)
    star(g, gold, 0, 0, 0.008, 0.04)
  }
  // Cotton puffs around the launch stand.
  for (const [x, z, r] of [
    [0.14, 0.1, 0.1],
    [-0.12, 0.12, 0.09],
    [0.02, -0.15, 0.09],
    [-0.02, 0.2, 0.07],
  ])
    ball(p, white, x, 0.1, z, r, r * 0.7, r, 10)
}

function tapestry(p) {
  for (const s of sides) {
    box(p, woodDark, s * 0.44, 0.03, 0, 0.08, 0.06, 0.5, 0.02)
    box(p, woodDark, s * 0.44, 0.9, 0, 0.05, 1.74, 0.05, 0.015)
  }
  box(p, wood, 0, 1.76, 0, 0.98, 0.05, 0.06, 0.015)
  const z = 0.04
  box(p, night, 0, 1.07, z, 0.76, 1.32, 0.014)
  for (const y of [0.47, 1.67]) box(p, goldDark, 0, y, z, 0.76, 0.035, 0.018)
  const pts = [
    [-0.22, 1.42],
    [0.2, 1.4],
    [-0.08, 1.14],
    [0, 1.12],
    [0.08, 1.1],
    [-0.24, 0.78],
    [0.22, 0.8],
  ]
  const lines = [
    [0, 2],
    [1, 4],
    [2, 3],
    [3, 4],
    [2, 5],
    [4, 6],
    [0, 1],
  ]
  constellation(p, gold, pts, lines, ([u, v]) => [u, v, z + 0.012])
  crescent(p, moon, 0, 1.52, z + 0.012, 0.07, 0.026, 0.9, 5.2, 12)
  for (const [x, y] of [
    [-0.3, 1.55],
    [0.28, 1.56],
    [-0.3, 1.0],
    [0.3, 1.02],
    [0.0, 0.62],
    [-0.2, 0.6],
    [0.2, 0.62],
  ])
    ball(p, moon, x, y, z + 0.01, 0.016, 0.016, 0.008, 6)
  for (let i = -5; i <= 5; i++) box(p, gold, i * 0.068, 0.375, z, 0.02, 0.07, 0.012)
}

function globe(p) {
  cyl(p, woodDark, 0, 0.03, 0, 0.22, 0.06, 0.18, 20)
  cyl(p, wood, 0, 0.24, 0, 0.04, 0.36, 0.03, 12)
  ball(p, brass, 0, 0.42, 0, 0.06, 0.04, 0.06, 10)
  ring(p, brass, 0, 0.76, 0, 0.33, 0.016, 36).rotation.x = turn
  // The globe tilts on its axis inside the meridian ring.
  const g = group(p, 0, 0.76, 0).setRotation(0, 0, 0.41)
  ball(g, sea, 0, 0, 0, 0.28, 0.28, 0.28, 20)
  rod(g, brass, [0, -0.35, 0], [0, 0.35, 0], 0.012)
  for (const [x, y, z, a, b] of [
    [0.1, 0.1, 0.22, 0.12, 0.09],
    [-0.15, -0.05, 0.2, 0.1, 0.12],
    [0.05, -0.15, -0.23, 0.13, 0.08],
    [-0.12, 0.15, -0.19, 0.09, 0.1],
    [0.24, 0.0, -0.05, 0.08, 0.11],
    [-0.25, 0.02, 0.02, 0.07, 0.1],
  ])
    ball(g, land, x, y, z, a, b, a * 0.8, 8)
}

export const starry = new Set([
  'moonBed',
  'starRug',
  'chartDesk',
  'orrery',
  'moonLamp',
  'starJar',
  'beanBag',
  'rocket',
  'tapestry',
  'globe',
])
export function starryModel(p, id) {
  if (id === 'moonBed') moonBed(p)
  else if (id === 'starRug') starRug(p)
  else if (id === 'chartDesk') chartDesk(p)
  else if (id === 'orrery') orrery(p)
  else if (id === 'moonLamp') moonLamp(p)
  else if (id === 'starJar') starJar(p)
  else if (id === 'beanBag') beanBag(p)
  else if (id === 'rocket') rocket(p)
  else if (id === 'tapestry') tapestry(p)
  else if (id === 'globe') globe(p)
}
