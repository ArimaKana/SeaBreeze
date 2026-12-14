import { group, box, ball, cyl, rod, ring, turn, tau } from './shapes.js'

// Sea-salt cabin: navy, brass, teak and cream. Portholes, rope and barrels keep
// the silhouettes apart from the original set.
const navy = '#34527a',
  navyLight = '#5f87b3',
  cream = '#fff6e0',
  brass = '#e2a93b',
  teak = '#a56a43',
  teakDark = '#74472d',
  red = '#e2553f',
  sea = '#9fdbe4',
  ink = '#2c3f55',
  parchment = '#f4e6bd',
  shell = '#ffd3bd',
  shellDark = '#ffb99c'
const sides = [-1, 1]

function feet(p, w, d, h, c = teakDark) {
  for (const i of sides)
    for (const j of sides) box(p, c, i * (w * 0.5 - 0.093), h * 0.5, j * (d * 0.5 - 0.093), 0.091, h, 0.091, 0.021)
}

function sofa(p) {
  const w = 1.861
  feet(p, w, 0.791, 0.188)
  box(p, navy, 0, 0.288, 0, w, 0.272, 0.831, 0.102)
  box(p, navy, 0, 0.679, -0.32, w, 0.806, 0.241, 0.117)
  box(p, navyLight, 0, 0.476, 0.086, w - 0.246, 0.187, 0.654, 0.082)
  box(p, cream, 0, 0.4, 0.414, w - 0.3, 0.036, 0.022)
  for (const x of [-0.56, 0, 0.56]) ball(p, brass, x, 0.99, -0.196, 0.036)
  for (const s of sides) {
    const x = (s * (w - 0.168)) / 2
    box(p, navy, x, 0.545, 0.052, 0.178, 0.45, 0.771, 0.085)
    box(p, teak, x, 0.785, 0.052, 0.2, 0.04, 0.79, 0.016)
    box(p, s > 0 ? red : cream, s * 0.493, 0.742, -0.059, 0.447, 0.429, 0.199, 0.09).setRotation(
      -0.14,
      0.169 * s,
      0.21 * s,
    )
  }
}

function anchorRug(p) {
  cyl(p, navy, 0, 0.021, 0, 0.921, 0.042, undefined, 36)
  cyl(p, cream, 0, 0.026, 0, 0.845, 0.042, undefined, 36)
  cyl(p, navy, 0, 0.031, 0, 0.79, 0.042, undefined, 36)
  const y = 0.058
  ring(p, cream, 0, y, -0.4, 0.095, 0.03).rotation.x = turn
  box(p, cream, 0, y, 0.09, 0.075, 0.014, 0.8)
  box(p, cream, 0, y, -0.17, 0.42, 0.014, 0.07)
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const a = turn - i * 0.36,
        b = turn - (i + 1) * 0.36
      rod(
        p,
        cream,
        [s * Math.cos(a) * 0.36, y, 0.12 + Math.sin(a) * 0.36],
        [s * Math.cos(b) * 0.36, y, 0.12 + Math.sin(b) * 0.36],
        0.036,
      )
    }
    ball(p, cream, s * 0.375, y, 0.12, 0.11, 0.022, 0.062).rotation.y = s * 1.3
  }
}

function starfish(p, r, c = red) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + turn
    ball(p, c, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 0, r * 0.55, r * 0.2, 0.024, 7).rotation.z = a
  }
  ball(p, c, 0, 0, 0.008, r * 0.3, r * 0.3, 0.03, 7)
}

function shellShelf(p) {
  const h = 1.5
  box(p, navy, 0, h / 2, -0.29, 1.84, h, 0.09)
  for (const s of sides) box(p, navy, s * 0.875, h / 2, 0, 0.1, h + 0.02, 0.66, 0.03)
  for (const y of [0.07, 0.52, 0.97, 1.45]) box(p, teak, 0, y, 0, 1.9, 0.085, 0.7, 0.02)
  box(p, teakDark, 0, 1.52, 0, 1.97, 0.06, 0.75, 0.02)
  // Bottom row: conch, towels and a keepsake box.
  let y = 0.1125
  ball(p, shell, -0.62, y + 0.085, 0, 0.13, 0.085, 0.1)
  cyl(p, shellDark, -0.5, y + 0.11, 0, 0.065, 0.17, 0.012).rotation.z = -turn + 0.35
  ball(p, shellDark, -0.64, y + 0.07, 0.085, 0.07, 0.05, 0.03)
  for (const [c, dy, w] of [
    [cream, 0.03, 0.3],
    [navyLight, 0.085, 0.29],
    [red, 0.13, 0.28],
  ])
    box(p, c, -0.05, y + dy, 0, w, 0.05, w - 0.04, 0.022)
  box(p, teak, 0.56, y + 0.08, 0, 0.28, 0.16, 0.2, 0.02)
  box(p, brass, 0.56, y + 0.165, 0, 0.29, 0.022, 0.21)
  ball(p, brass, 0.56, y + 0.09, 0.105, 0.024)
  // Middle row: coral, scallop, message bottle and a model boat.
  y = 0.5625
  cyl(p, '#f08a7a', -0.62, y + 0.03, 0, 0.09, 0.06, 0.07)
  for (const [dx, dz, len, lean] of [
    [0, 0, 0.25, 0],
    [-0.09, 0.02, 0.19, -0.3],
    [0.1, -0.02, 0.21, 0.3],
    [-0.04, -0.05, 0.15, -0.15],
    [0.05, 0.05, 0.17, 0.2],
  ]) {
    rod(p, '#ee6f5f', [-0.62 + dx * 0.3, y + 0.04, dz], [-0.62 + dx + lean * 0.1, y + 0.04 + len, dz * 1.5], 0.03, 0.02)
    ball(p, '#f59a8b', -0.62 + dx + lean * 0.1, y + 0.04 + len, dz * 1.5, 0.027)
  }
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.3
    rod(
      p,
      i % 2 ? shell : shellDark,
      [-0.2, y + 0.03, 0.02],
      [-0.2 + Math.sin(a) * 0.18, y + 0.03 + Math.cos(a) * 0.18, 0.02],
      0.03,
      0.046,
    )
  }
  ball(p, shellDark, -0.2, y + 0.04, 0.04, 0.055, 0.04, 0.04)
  const bottle = group(p, 0.22, y + 0.068, 0).setRotation(0, 0, turn - 0.12)
  cyl(bottle, sea, 0, 0, 0, 0.066, 0.2)
  cyl(bottle, sea, 0, 0.135, 0, 0.066, 0.07, 0.028)
  cyl(bottle, sea, 0, 0.195, 0, 0.028, 0.06)
  cyl(bottle, teak, 0, 0.24, 0, 0.03, 0.04)
  box(bottle, parchment, 0, 0, 0.066, 0.11, 0.07, 0.012)
  box(p, teakDark, 0.64, y + 0.04, 0, 0.3, 0.08, 0.11, 0.035)
  rod(p, teakDark, [0.64, y + 0.06, 0], [0.64, y + 0.31, 0], 0.012)
  box(p, cream, 0.65, y + 0.2, 0.012, 0.17, 0.2, 0.014)
  box(p, red, 0.555, y + 0.17, 0.012, 0.06, 0.12, 0.012).rotation.z = 0.2
  // Top row: glass float, pearl shell, starfish and a ship's lantern.
  y = 1.0125
  ball(p, sea, -0.62, y + 0.12, 0, 0.12)
  ring(p, '#d9bb8c', -0.62, y + 0.12, 0, 0.122, 0.014).rotation.x = turn
  ring(p, '#d9bb8c', -0.62, y + 0.12, 0, 0.122, 0.014)
  cyl(p, '#d9bb8c', -0.62, y + 0.25, 0, 0.022, 0.03)
  ball(p, shell, -0.2, y + 0.035, 0.03, 0.13, 0.035, 0.1)
  ball(p, shellDark, -0.2, y + 0.14, -0.04, 0.13, 0.11, 0.03).rotation.x = -0.35
  ball(p, '#fffdf5', -0.2, y + 0.078, 0.04, 0.046)
  starfish(group(p, 0.22, y + 0.15, -0.15).setRotation(-0.26, 0, 0), 0.15)
  cyl(p, brass, 0.62, y + 0.025, 0, 0.075, 0.05)
  cyl(p, '#ffe9a8', 0.62, y + 0.13, 0, 0.06, 0.16).material = 'lit'
  cyl(p, brass, 0.62, y + 0.23, 0, 0.075, 0.04, 0.03)
  ring(p, brass, 0.62, y + 0.275, 0, 0.035, 0.01)
}

function chartTable(p) {
  const w = 1.827,
    h = 0.724
  feet(p, w, 0.684, h)
  box(p, teak, 0, h, 0, w + 0.091, 0.129, 0.783, 0.031)
  box(p, teakDark, 0, h + 0.1, -0.365, w + 0.091, 0.14, 0.05, 0.02)
  box(p, teakDark, 0.55, 0.44, 0, 0.62, 0.44, 0.66, 0.03)
  for (const y of [0.34, 0.53]) {
    box(p, teak, 0.55, y, 0.332, 0.54, 0.15, 0.03, 0.012)
    ball(p, brass, 0.55, y, 0.356, 0.03)
  }
  const y = h + 0.0725,
    t = y + 0.011
  box(p, parchment, -0.25, y, 0.02, 1.02, 0.016, 0.56)
  ball(p, '#a5d08c', -0.52, t, -0.06, 0.12, 0.006, 0.085)
  ball(p, '#a5d08c', -0.38, t, 0.07, 0.06, 0.006, 0.05)
  for (const [a, b] of [
    [[-0.3, 0.14], [-0.14, 0.09]],
    [[-0.08, 0.06], [0.06, -0.02]],
    [[0.11, -0.06], [0.17, -0.11]],
  ])
    rod(p, red, [a[0], t, a[1]], [b[0], t, b[1]], 0.009)
  for (const s of sides) rod(p, ink, [0.14 - 0.04, t, -0.16 - 0.04 * s], [0.14 + 0.04, t, -0.16 + 0.04 * s], 0.009)
  cyl(p, brass, -0.05, t + 0.012, -0.15, 0.075, 0.024, 0.075, 18)
  cyl(p, cream, -0.05, t + 0.026, -0.15, 0.06, 0.008, 0.06, 18)
  box(p, red, -0.05, t + 0.033, -0.15, 0.09, 0.006, 0.014).rotation.y = 0.6
  const roll = group(p, 0.64, y + 0.045, 0.11).setRotation(turn, 0, 0)
  cyl(roll, parchment, 0, 0, 0, 0.045, 0.5)
  cyl(roll, red, 0, 0, 0, 0.049, 0.05)
  box(p, teakDark, 0.56, y + 0.04, -0.22, 0.3, 0.08, 0.1, 0.035)
  rod(p, teakDark, [0.56, y + 0.06, -0.22], [0.56, y + 0.3, -0.22], 0.012)
  box(p, cream, 0.57, y + 0.19, -0.208, 0.17, 0.19, 0.014)
  box(p, red, 0.475, y + 0.16, -0.208, 0.06, 0.11, 0.012).rotation.z = 0.2
}

function porthole(p) {
  cyl(p, teak, 0, 0.06, 0, 0.3, 0.12, 0.26)
  cyl(p, teakDark, 0, 0.4, 0, 0.04, 0.62)
  const y = 1.08,
    r = 0.37
  cyl(p, '#c9eef2', 0, y, 0, r, 0.05, r, 26).rotation.x = turn
  ring(p, brass, 0, y, 0.012, r, 0.055, 32)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8 + 0.39
    ball(p, teakDark, Math.cos(a) * r, y + Math.sin(a) * r, 0.06, 0.027)
  }
  for (const d of sides) box(p, brass, -r - 0.035, y + 0.13 * d, 0.03, 0.08, 0.1, 0.08, 0.02)
  box(p, brass, r + 0.035, y, 0.03, 0.09, 0.13, 0.08, 0.02)
}

function treasure(p) {
  const w = 0.8,
    d = 0.52
  box(p, teak, 0, 0.2, 0, w, 0.4, d, 0.03)
  cyl(p, teak, 0, 0.4, 0, d / 2, w - 0.02, d / 2, 18).rotation.z = turn
  for (const x of [-0.25, 0.25]) {
    box(p, brass, x, 0.2, 0, 0.075, 0.42, d + 0.02, 0.02)
    cyl(p, brass, x, 0.4, 0, d / 2 + 0.012, 0.075, d / 2 + 0.012, 18).rotation.z = turn
  }
  box(p, brass, 0, 0.38, d / 2 + 0.01, 0.13, 0.17, 0.05, 0.02)
  ball(p, ink, 0, 0.37, d / 2 + 0.04, 0.028, 0.036, 0.02)
  for (const [x, z, r] of [
    [0.31, 0.36, 0.07],
    [0.19, 0.42, 0.06],
    [-0.33, 0.38, 0.065],
  ])
    cyl(p, brass, x, 0.012, z, r, 0.024)
}

function wheelClock(p) {
  cyl(p, teak, 0, 0.06, 0, 0.3, 0.12, 0.26)
  cyl(p, teakDark, 0, 0.55, 0, 0.045, 0.88)
  const y = 1.0,
    r = 0.34
  ring(p, teak, 0, y, 0.05, r, 0.05, 28)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8 + 0.39
    rod(
      p,
      teakDark,
      [Math.cos(a) * 0.08, y + Math.sin(a) * 0.08, 0.05],
      [Math.cos(a) * 0.48, y + Math.sin(a) * 0.48, 0.05],
      0.03,
      0.022,
    )
  }
  cyl(p, brass, 0, y, 0.05, 0.15, 0.09, 0.15, 20).rotation.x = turn
  cyl(p, cream, 0, y, 0.1, 0.125, 0.03, 0.125, 20).rotation.x = turn
  rod(p, ink, [0, y, 0.125], [0, y + 0.09, 0.125], 0.012)
  rod(p, ink, [0, y, 0.125], [0.06, y - 0.035, 0.125], 0.012)
}

function barrelStool(p) {
  cyl(p, teak, 0, 0.075, 0, 0.27, 0.15, 0.318, 18)
  cyl(p, teak, 0, 0.3, 0, 0.318, 0.3, 0.318, 18)
  cyl(p, teak, 0, 0.525, 0, 0.318, 0.15, 0.27, 18)
  cyl(p, ink, 0, 0.12, 0, 0.308, 0.05, 0.324, 18)
  cyl(p, ink, 0, 0.48, 0, 0.324, 0.05, 0.308, 18)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      c = Math.cos(a),
      s = Math.sin(a)
    rod(p, teakDark, [c * 0.272, 0.012, s * 0.272], [c * 0.319, 0.15, s * 0.319], 0.007)
    rod(p, teakDark, [c * 0.319, 0.15, s * 0.319], [c * 0.319, 0.45, s * 0.319], 0.007)
    rod(p, teakDark, [c * 0.319, 0.45, s * 0.319], [c * 0.272, 0.588, s * 0.272], 0.007)
  }
  cyl(p, cream, 0, 0.635, 0, 0.265, 0.07, 0.25, 18)
  ball(p, red, 0, 0.672, 0, 0.045, 0.02, 0.045)
}

function lifeRing(p) {
  cyl(p, teak, 0, 0.05, -0.12, 0.17, 0.1, 0.15)
  cyl(p, teakDark, 0, 0.55, -0.12, 0.06, 1.1)
  ball(p, teakDark, 0, 1.11, -0.12, 0.085)
  rod(p, teakDark, [0, 0.9, -0.12], [0, 0.9, 0.11], 0.03)
  const y = 0.7,
    r = 0.3
  ring(p, cream, 0, y, 0.02, r, 0.085, 28)
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + turn
    cyl(p, red, Math.cos(a) * r, y + Math.sin(a) * r, 0.02, 0.094, 0.13, 0.094, 14).rotation.z = a
  }
}

function spyglass(p) {
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + turn
    rod(p, teakDark, [Math.cos(a) * 0.38, 0.01, Math.sin(a) * 0.38], [0, 0.96, 0], 0.034, 0.026)
  }
  cyl(p, brass, 0, 0.99, 0, 0.065, 0.1, 0.05)
  rod(p, brass, [0, 0.97, -0.3], [0, 1.11, 0.03], 0.046)
  rod(p, brass, [0, 1.11, 0.03], [0, 1.25, 0.38], 0.064)
  rod(p, red, [0, 1.12, 0.055], [0, 1.135, 0.09], 0.068)
  rod(p, teakDark, [0, 0.945, -0.4], [0, 0.97, -0.3], 0.03)
  ball(p, sea, 0, 1.256, 0.388, 0.052, 0.052, 0.02)
}

export const cabin = new Set([
  'captainSofa',
  'anchorRug',
  'shellShelf',
  'chartTable',
  'porthole',
  'treasure',
  'wheelClock',
  'barrelStool',
  'lifeRing',
  'spyglass',
])
export function cabinModel(p, id) {
  if (id === 'captainSofa') sofa(p)
  else if (id === 'anchorRug') anchorRug(p)
  else if (id === 'shellShelf') shellShelf(p)
  else if (id === 'chartTable') chartTable(p)
  else if (id === 'porthole') porthole(p)
  else if (id === 'treasure') treasure(p)
  else if (id === 'wheelClock') wheelClock(p)
  else if (id === 'barrelStool') barrelStool(p)
  else if (id === 'lifeRing') lifeRing(p)
  else if (id === 'spyglass') spyglass(p)
}
