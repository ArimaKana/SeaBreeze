import { ball, box, group, cyl, ring, rod, tau, turn } from './shapes.js'
import { bloom, leafPair } from './nature.js'
import { islandHour } from '../game/clock.js'

const milk = '#fff3cf',
  sun = '#ffbc32',
  oak = '#b0683b',
  wood = '#e2a35c',
  mint = '#37b799',
  coral = '#e86146',
  navy = '#395e69'

function wheel(p) {
  for (let i = 0; i < 8; i++) {
    const g = group(p).setRotation(0, 0, (i * tau) / 8)
    ball(g, i % 2 ? sun : '#ffe45a', 0, 0.32, 0, 0.109, 0.235, 0.054, 14).rotation.y = 0.46
    rod(g, wood, [0, 0, 0.019], [0, 0.33, 0.047], 0.018)
  }
  cyl(p, '#944f2e', 0, 0, 0.042, 0.17, 0.117, 0.145, 24).rotation.x = turn
  ball(p, '#e9962e', 0, 0, 0.113, 0.075, 0.075, 0.04)
}
function windmill(p) {
  cyl(p, '#9b5537', 0, 0.083, 0, 0.396, 0.166, 0.431, 20)
  cyl(p, '#cb6a43', 0, 0.228, 0, 0.431, 0.196, 0.475, 20)
  cyl(p, '#925238', 0, 0.323, 0, 0.405, 0.026)
  cyl(p, oak, 0, 0.813, -0.057, 0.06, 1.42, 0.05)
  ball(p, wood, 0, 1.26, 0, 0.134, 0.136, 0.174)
  leafPair(p, 0, 0.704, -0.066, 1.75)
  for (let i = 0; i < 8; i++) {
    const g = group(p).setRotation(0, (i * tau) / 8, 0)
    ball(g, i % 2 ? '#6cb841' : '#3f9653', 0, 0.39, 0.216, 0.115, 0.148, 0.161).rotation.x = 0.38
    if (i % 2) bloom(g, 0, 0.511, 0.265, milk, 0.66)
  }
}
function juice(p) {
  box(p, oak, 0, 0.372, 0, 1.61, 0.68, 0.66, 0.05)
  for (let i = -4; i <= 4; i++)
    box(p, i % 2 ? wood : '#f2be71', i * 0.174, 0.392, 0.337, 0.166, 0.617, 0.048, 0.012)
  for (const d of [-1, 1]) {
    cyl(p, oak, d * 0.745, 1.142, -0.228, 0.045, 1.292)
    box(p, milk, 0, 0.39 + d * 0.303, 0.369, 1.63, 0.061, 0.051, 0.014)
  }
  box(p, milk, 0, 0.739, 0, 1.769, 0.094, 0.793, 0.037)
  box(p, mint, 0, 0.395, 0.4, 0.76, 0.384, 0.065, 0.06)
  ball(p, '#ff9124', 0, 0.39, 0.444, 0.142, 0.14, 0.051)
  ball(p, '#addb49', 0.058, 0.526, 0.496, 0.08, 0.038, 0.017).rotation.z = 0.39
  for (let i = -4; i <= 4; i++) {
    const col = i % 2 ? milk : '#ff9d37'
    box(p, col, i * 0.21, 1.658, 0, 0.214, 0.095, 1.006, 0.032).rotation.x = 0.247
    ball(p, col, i * 0.21, 1.508, 0.465, 0.106, 0.113, 0.061)
  }
  box(p, mint, -0.395, 0.867, 0, 0.643, 0.156, 0.55, 0.026)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 7
    ball(
      p,
      i % 2 ? sun : '#ff8127',
      -0.389 + Math.sin(a) * 0.196,
      0.963 + (i === 7 ? 0.112 : 0),
      Math.cos(a) * 0.144,
      0.105,
    )
  }
  for (let i = 0; i < 2; i++) {
    const x = 0.256 + i * 0.297
    cyl(p, i ? sun : '#ff702f', x, 0.926, 0, 0.078, 0.277, 0.114, 18)
    cyl(p, milk, x, 1.061, 0, 0.12, 0.048)
    rod(p, coral, [x, 1, 0], [x + 0.056, 1.25, 0], 0.014)
  }
}
function aquarium(p) {
  for (const d of [-1, 1]) box(p, oak, 0.666 * d, 0.255, 0, 0.154, 0.51, 0.623, 0.026)
  box(p, wood, 0, 0.314, 0, 1.43, 0.21, 0.541, 0.03)
  for (const y of [0.47, 1.274]) box(p, navy, 0, y, 0, 1.786, 0.119, 0.782, 0.04)
  box(p, '#59cbd3', 0, 0.878, -0.067, 1.649, 0.76, 0.55, 0.065)
  for (const s of [-1, 1]) box(p, '#a4e6df', 0.782 * s, 0.831, 0.235, 0.039, 0.44, 0.017, 0.007)
  for (let i = -4; i <= 4; i++) {
    ball(p, i % 2 ? '#ffce7b' : '#ffe7af', i * 0.171, 0.553, 0.24, 0.161, 0.071, 0.116)
    if (Math.abs(i) > 2)
      ball(p, i % 2 ? mint : '#659d42', i * 0.166, 0.681, 0.259, 0.049, 0.141, 0.033).rotation.z =
        Math.sin(i) * 0.55
  }
  for (let i = 0; i < 5; i++) ring(p, '#c9ffff', Math.sin(i * 4) * 0.595, 0.87 + i * 0.057, 0.287, 0.032, 0.008)
}
function shoal(p) {
  for (const d of [-1, 1]) {
    const g = group(p, d * 0.33, d * 0.089, 0)
    const tint = d === 1 ? sun : coral
    ball(g, tint, 0, 0, 0, 0.183, 0.114, 0.065, 16)
    for (const s of [-1, 1]) ball(g, tint, 0.183 * d, 0.041 * s, 0, 0.048, 0.076, 0.027).rotation.z = -s * d * 0.54
    ball(g, milk, 0.037 * d, 0, 0, 0.04, 0.112, 0.067)
    ball(g, '#493425', -0.094 * d, 0.021, 0.056, 0.022)
  }
}
function beacon(p) {
  cyl(p, navy, 0, 0.114, 0, 0.52, 0.229, 0.47, 24)
  for (let i = 0; i < 5; i++)
    cyl(p, i % 2 ? coral : milk, 0, 0.39 + i * 0.32, 0, 0.451 - i * 0.027, 0.324, 0.424 - i * 0.027, 24)
  for (let i = 0; i < 3; i++) {
    const g = group(p, 0, 0.74 + i * 0.327, 0).setRotation(0, (i - 1) * 1.63, 0)
    cyl(g, navy, 0, 0, 0.406 - i * 0.026, 0.096, 0.056).rotation.x = turn
    ring(g, sun, 0, 0, 0.441 - i * 0.026, 0.091, 0.015)
  }
  cyl(p, navy, 0, 1.876, 0, 0.364, 0.161, 0.536, 24)
  cyl(p, milk, 0, 1.977, 0, 0.537, 0.059, 0.533, 24)
  cyl(p, '#ffdd78', 0, 2.219, 0, 0.307, 0.463, 0.31, 24)
  for (let i = 0; i < 10; i++) {
    const g = group(p).setRotation(0, (i * tau) / 10, 0)
    cyl(g, navy, 0, 2.107, 0.485, 0.012, 0.21)
    if (i % 2) cyl(g, navy, 0, 2.24, 0.319, 0.026, 0.469)
  }
  ring(p, navy, 0, 2.216, 0, 0.484, 0.018, 32).rotation.x = turn
  cyl(p, navy, 0, 2.468, 0, 0.46, 0.078, 0.44, 24)
  cyl(p, coral, 0, 2.637, 0, 0.442, 0.304, 0.063, 24)
  ball(p, sun, 0, 2.841, 0, 0.082)
}
const bubbleTones = ['#e9fbff', '#bfeaf4', '#fff3c4', '#d5f5f8', '#ffe1dd', '#dcf7ff']

function bubbleBall(p, color, r = 0.08) {
  ball(p, color, 0, 0, 0, r, r, r * 0.94, 12)
  ball(p, '#ffffff', -r * 0.32, r * 0.34, r * 0.68, r * 0.26, r * 0.26, r * 0.16, 7)
}
function bubbleParts(p) {
  return bubbleTones.map((c, i) => {
    const g = group(p)
    bubbleBall(g, c, 0.075 + (i % 3) * 0.018)
    return g
  })
}
function bubbleMachine(p) {
  cyl(p, oak, 0, 0.15, 0, 0.25, 0.3, 0.28, 18)
  cyl(p, coral, 0, 0.31, 0, 0.27, 0.07, 0.25, 18)
  ball(p, mint, 0, 0.55, 0, 0.3, 0.29, 0.27, 18)
  cyl(p, milk, 0, 0.55, 0, 0.305, 0.055, 0.305, 18)
  ball(p, milk, 0, 0.83, 0, 0.17, 0.1, 0.17, 16)
  cyl(p, sun, 0, 0.86, 0.2, 0.085, 0.14, 0.11, 14).rotation.x = 0.55
  ball(p, coral, 0, 0.61, 0.272, 0.065, 0.065, 0.045)
  ball(p, milk, -0.14, 0.63, 0.235, 0.038, 0.038, 0.03)
  ball(p, milk, 0.14, 0.63, 0.235, 0.038, 0.038, 0.03)
  rod(p, coral, [0.27, 0.6, 0], [0.42, 0.6, 0], 0.028)
  ball(p, sun, 0.42, 0.6, 0, 0.05, 0.05, 0.05)
}
function bubbleShow(p) {
  const parts = bubbleParts(p)
  parts.forEach((g, i) => {
    const t = (i + 0.6) / parts.length
    g.setPosition(Math.sin(i * 1.9) * (0.14 + t * 0.08), 0.96 + t * 0.62, 0.33 + Math.cos(i * 1.3) * 0.07)
    const sc = 0.7 + (i % 3) * 0.15
    g.setScale(sc, sc, sc)
  })
}
function baitBucket(p) {
  cyl(p, oak, 0, 0.3, 0, 0.25, 0.6, 0.2, 18)
  for (const y of [0.12, 0.46]) ring(p, navy, 0, y, 0, 0.235, 0.022, 20).rotation.x = turn
  rod(p, navy, [-0.24, 0.5, 0], [-0.2, 0.74, 0], 0.02)
  rod(p, navy, [0.24, 0.5, 0], [0.2, 0.74, 0], 0.02)
  rod(p, navy, [-0.2, 0.74, 0], [0.2, 0.74, 0], 0.02)
  ball(p, '#fff8ea', 0, 0.6, 0, 0.2, 0.07, 0.18, 14)
  ball(p, '#f1f6f4', 0.05, 0.64, -0.03, 0.09, 0.05, 0.08, 10)
  const tail = group(p, -0.06, 0.68, 0.06)
  ball(tail, '#ffb347', 0, 0, 0, 0.075, 0.12, 0.04, 10).rotation.z = -0.3
  for (const d of [-1, 1]) ball(tail, sun, 0.07, 0.1, 0.02 * d, 0.055, 0.08, 0.025, 8).rotation.z = d * 0.6
  rod(p, wood, [0.24, 0.05, 0.16], [0.33, 0.72, 0.14], 0.022)
  ball(p, wood, 0.24, 0.05, 0.16, 0.06, 0.035, 0.06, 10)
  box(p, mint, 0, 0.3, 0.222, 0.24, 0.14, 0.03, 0.012)
  ball(p, milk, 0, 0.3, 0.24, 0.05, 0.05, 0.018)
}
function flutter(p, color, accent) {
  ball(p, navy, 0, 0, 0, 0.032, 0.032, 0.085, 8)
  for (const d of [-1, 1]) {
    ball(p, color, d * 0.1, 0.02, 0.025, 0.11, 0.055, 0.085, 9).rotation.z = d * 0.35
    ball(p, accent, d * 0.085, 0.03, -0.045, 0.06, 0.045, 0.055, 8).rotation.z = d * 0.35
  }
}
function nectarStand(p) {
  cyl(p, oak, 0, 0.04, 0, 0.22, 0.08, 0.26, 16)
  cyl(p, wood, 0, 0.34, 0, 0.06, 0.6, 0.08, 12)
  cyl(p, mint, 0, 0.68, 0, 0.28, 0.09, 0.24, 18)
  cyl(p, milk, 0, 0.725, 0, 0.235, 0.025, 0.225, 18)
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + 0.5
    bloom(p, Math.sin(a) * 0.12, 0.77, Math.cos(a) * 0.1, i === 0 ? '#ff8fa3' : i === 1 ? sun : '#f6c6e0', 0.62)
    leafPair(p, Math.sin(a) * 0.12, 0.73, Math.cos(a) * 0.1, 0.45)
  }
}
function fountain(p) {
  cyl(p, '#b8c5be', 0, 0.14, 0, 0.88, 0.28, 0.82, 24)
  ring(p, '#9eb0a8', 0, 0.3, 0, 0.82, 0.07, 28).rotation.x = turn
  cyl(p, '#d3ddd6', 0, 0.3, 0, 0.74, 0.05, 0.74, 24)
  cyl(p, '#59cbd3', 0, 0.33, 0, 0.66, 0.035, 0.66, 24)
  cyl(p, '#aabbb3', 0, 0.52, 0, 0.16, 0.42, 0.22, 16)
  cyl(p, '#c3d0c8', 0, 0.74, 0, 0.4, 0.08, 0.22, 20)
  cyl(p, '#59cbd3', 0, 0.79, 0, 0.31, 0.025, 0.31, 18)
  cyl(p, '#b8c5be', 0, 0.92, 0, 0.07, 0.22, 0.11, 12)
  ball(p, '#bfeaf4', 0, 1.04, 0, 0.075, 0.09, 0.075, 10)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6 + 0.4
    ball(p, '#e7fbfd', Math.sin(a) * 0.52, 0.33, Math.cos(a) * 0.52, 0.07, 0.012, 0.07, 10)
  }
}
function waterDrop(p) {
  ball(p, '#bff1f7', 0, 0, 0, 0.06, 0.085, 0.06, 10)
  ball(p, '#ffffff', 0.018, 0.025, 0.03, 0.022, 0.022, 0.02, 6)
}
function gachaCap(p, color) {
  ball(p, color, 0, 0, 0, 0.07, 0.07, 0.065, 12)
  ball(p, milk, 0, 0.026, 0.018, 0.036, 0.03, 0.03, 8)
}
function gachaMachine(p) {
  box(p, coral, 0, 0.2, 0, 0.48, 0.4, 0.4, 0.05)
  box(p, milk, 0, 0.42, 0, 0.52, 0.07, 0.44, 0.02)
  box(p, navy, -0.06, 0.17, 0.205, 0.19, 0.12, 0.025, 0.02)
  cyl(p, sun, 0.21, 0.27, 0.17, 0.065, 0.05, 0.065, 12).rotation.x = turn
  ball(p, milk, 0.24, 0.31, 0.205, 0.035, 0.035, 0.035, 8)
  cyl(p, sun, 0, 0.48, 0, 0.26, 0.06, 0.26, 20)
  for (let i = 0; i < 3; i++) {
    const g = group(p, 0, 0.78, 0).setRotation(0, (i * Math.PI) / 3, 0)
    ring(g, milk, 0, 0, 0, 0.255, 0.02, 22).rotation.x = turn
  }
  ring(p, milk, 0, 0.78, 0, 0.255, 0.02, 22)
  cyl(p, sun, 0, 1.07, 0, 0.09, 0.07, 0.13, 14)
  ball(p, coral, 0, 1.13, 0, 0.055, 0.05, 0.055, 10)
  cyl(p, '#8fd7e6', 0, 0.53, 0, 0.2, 0.025, 0.2, 18)
}
function windChime(p) {
  cyl(p, oak, 0, -0.055, 0, 0.05, 0.11, 0.06, 10)
  for (let i = 0; i < 3; i++)
    cyl(p, i % 2 ? oak : '#8d5a36', 0, -0.19 - i * 0.105, 0, 0.065 + i * 0.025, 0.1, 0.03 + i * 0.012, 10)
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + 0.6
    const x = Math.sin(a) * 0.14,
      z = Math.cos(a) * 0.14,
      len = 0.24 + (i % 2) * 0.1
    rod(p, milk, [x, 0, z], [x, -len, z], 0.012)
    if (i % 2) {
      cyl(p, i === 1 ? mint : coral, x, -len - 0.06, z, 0.055, 0.1, 0.035, 12)
      ball(p, sun, x, -len - 0.115, z, 0.03, 0.03, 0.03, 8)
    } else {
      for (let j = 0; j < 3; j++)
        ball(p, oak, x, -len - 0.05 - j * 0.045, z, 0.045 + j * 0.012, 0.035, 0.045 + j * 0.012, 7)
    }
  }
}
function chimeStand(p) {
  cyl(p, oak, -0.34, 0.75, 0, 0.045, 1.5, 0.06, 10)
  cyl(p, oak, -0.34, 0.04, 0, 0.16, 0.08, 0.16, 12)
  rod(p, oak, [-0.34, 1.42, 0], [0.12, 1.56, 0], 0.04)
  rod(p, milk, [0.12, 1.56, 0], [0.12, 1.44, 0], 0.014)
  bloom(p, -0.34, 1.52, 0.04, '#ff8fa3', 0.5)
}
function musicBox(p) {
  box(p, oak, 0, 0.09, 0, 0.5, 0.18, 0.38, 0.03)
  box(p, wood, 0, 0.185, 0, 0.52, 0.035, 0.4, 0.015)
  box(p, coral, 0, 0.06, 0.196, 0.3, 0.07, 0.02, 0.008)
  ball(p, sun, 0, 0.06, 0.213, 0.03, 0.03, 0.02)
  const lid = group(p, 0, 0.21, -0.18)
  box(lid, oak, 0, 0.15, -0.02, 0.5, 0.29, 0.045, 0.02)
  box(lid, milk, 0, 0.15, 0.006, 0.36, 0.19, 0.02, 0.01)
  ball(lid, '#ffd37a', 0, 0.15, 0.018, 0.07, 0.09, 0.015)
  lid.rotation.x = 0.45
  rod(p, sun, [0.26, 0.11, 0], [0.34, 0.11, 0.03], 0.022)
  ball(p, coral, 0.34, 0.11, 0.03, 0.035, 0.035, 0.035, 8)
  cyl(p, navy, 0, 0.21, 0.02, 0.13, 0.025, 0.13, 16)
}
function musicShell(p) {
  cyl(p, sun, 0, 0.05, 0, 0.028, 0.1, 0.028, 8)
  const g = group(p, 0, 0.15, 0)
  for (let i = 0; i < 4; i++) {
    const a = i * 1.15
    ball(
      g,
      i % 2 ? '#ffe8f0' : '#ffc9d8',
      Math.cos(a) * 0.035,
      i * 0.028,
      Math.sin(a) * 0.035,
      0.085 - i * 0.015,
      0.075 - i * 0.012,
      0.055,
      10,
    )
  }
  ball(g, '#fff6ee', 0, 0.155, 0, 0.055, 0.06, 0.055, 10)
  ball(g, '#f7e8ff', 0, 0.21, 0, 0.035, 0.035, 0.035, 8)
}
function amberLantern(p) {
  cyl(p, navy, 0, 0.05, 0, 0.16, 0.1, 0.2, 12)
  cyl(p, '#4d6b73', 0, 0.12, 0, 0.08, 0.08, 0.1, 10)
  for (const [dx, dz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    rod(p, navy, [dx * 0.11, 0.16, dz * 0.11], [dx * 0.11, 0.54, dz * 0.11], 0.018)
  box(p, navy, 0, 0.16, 0, 0.27, 0.045, 0.27, 0.012)
  box(p, navy, 0, 0.54, 0, 0.27, 0.045, 0.27, 0.012)
  cyl(p, coral, 0, 0.61, 0, 0.05, 0.11, 0.2, 4)
  ball(p, sun, 0, 0.69, 0, 0.04, 0.04, 0.04, 8)
  ball(p, '#c98a3f', 0, 0.35, 0, 0.075, 0.13, 0.075, 10)
}
function lanternGlow(p) {
  ball(p, '#ffe07a', 0, 0, 0, 0.09, 0.15, 0.09, 12)
  ball(p, '#fff8d6', 0, 0, 0, 0.06, 0.1, 0.06, 10)
  for (let i = 0; i < 4; i++) {
    const a = i * turn + 0.4
    ball(p, '#ffe9a4', Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17, 0.035, 0.055, 0.035, 8)
  }
}
export function craftModel(p, id, preview = false) {
  if (id === 'mill') {
    windmill(p)
    if (preview) wheel(group(p, 0, 1.26, 0.174))
  } else if (id === 'juice') juice(p)
  else if (id === 'tank') {
    aquarium(p)
    if (preview) shoal(group(p, 0, 0.874, 0.27))
  } else if (id === 'lighthouse') beacon(p)
  else if (id === 'bubble') {
    bubbleMachine(p)
    if (preview) bubbleShow(p)
  } else if (id === 'bait') baitBucket(p)
  else if (id === 'nectar') {
    nectarStand(p)
    if (preview) flutter(group(p, 0.1, 0.86, 0.02), coral, milk)
  } else if (id === 'fountain') fountain(p)
  else if (id === 'gacha') {
    gachaMachine(p)
    if (preview)
      [
        [sun, -0.1, 0.65, 0.05],
        [mint, 0.11, 0.69, -0.02],
        [coral, 0.02, 0.8, 0.12],
        ['#ff8fa3', -0.06, 0.9, -0.07],
      ].forEach(([c, x, y, z]) => gachaCap(group(p, x, y, z), c))
  } else if (id === 'chime') {
    chimeStand(p)
    if (preview) windChime(group(p, 0.12, 1.42, 0))
  } else if (id === 'music') {
    musicBox(p)
    if (preview) musicShell(group(p, 0, 0.225, 0.02))
  } else if (id === 'lantern') {
    amberLantern(p)
    if (preview) lanternGlow(group(p, 0, 0.35, 0))
  }
}
export function movingPart(lib, entity, id, o, s) {
  if (id === 'mill') {
    const fan = lib.spawn(entity, 'petals', wheel)
    fan.transform.setPosition(0, 1.26, 0.174)
    let angle = 0
    return (time, dt, touch) => {
      angle += dt * (touch ? 620 : 54 + Math.sin(time) * 18)
      fan.transform.setRotation(0, 0, angle)
    }
  }
  if (id === 'tank') {
    const fish = lib.spawn(entity, 'goldfish', shoal)
    return (time) => fish.transform.setPosition(Math.sin(time) * 0.162, 0.87 + Math.sin(time * 2) * 0.036, 0.271)
  }
  if (id === 'lighthouse') {
    const lamp = lib.spawn(entity, 'reflector', (p) => ball(p, milk, 0, 0, 0.301, 0.132, 0.139, 0.063), false)
    lamp.transform.setPosition(0, 2.25, 0)
    return (time) => lamp.transform.setRotation(0, time * 62, 0)
  }
  if (id === 'bubble') {
    const parts = bubbleTones.map((color, i) =>
      lib.spawn(entity, 'bubble' + i, (p) => bubbleBall(p, color, 0.075 + (i % 3) * 0.018), false),
    )
    let phase = 0,
      burst = 0
    return (time, dt, touch) => {
      if (touch) burst = Math.max(burst, 0.9)
      burst = Math.max(0, burst - dt)
      phase += dt * (1 + burst * 2.4)
      parts.forEach((part, i) => {
        const t = (phase * 0.36 + i / parts.length) % 1
        const a = i * 1.7 + t * 1.6
        part.transform.setPosition(
          Math.sin(a) * (0.14 + t * 0.1) + 0.02,
          0.94 + t * 0.78,
          0.34 + Math.cos(a * 1.3) * 0.07,
        )
        const sc = Math.sin(t * Math.PI) * (0.72 + Math.min(0.5, burst * 0.45)) + 0.001
        part.transform.setScale(sc, sc, sc)
      })
    }
  }
  if (id === 'nectar') {
    const flies = [coral, sun].map((c, i) =>
      lib.spawn(entity, 'nectarFly' + i, (p) => flutter(p, c, milk), false),
    )
    let phase = 0,
      burst = 0
    return (time, dt, touch) => {
      if (touch) burst = Math.max(burst, 0.9)
      burst = Math.max(0, burst - dt)
      phase += dt * (1 + burst * 2.2)
      flies.forEach((f, i) => {
        const a = phase * (0.85 + i * 0.25) + i * 2.6
        const r = 0.3 + Math.sin(phase * 1.3 + i) * 0.06
        f.transform.setPosition(
          Math.sin(a) * r,
          0.98 + Math.sin(a * 2.1 + i) * 0.12 + burst * 0.15,
          Math.cos(a) * r,
        )
        f.transform.setRotation(0, a + turn, Math.sin(time * 7 + i) * 0.12)
      })
    }
  }
  if (id === 'fountain') {
    const drops = Array.from({ length: 8 }, () => lib.spawn(entity, 'fountainDrop', waterDrop, false))
    let phase = 0,
      burst = 0
    return (time, dt, touch) => {
      if (touch) burst = 1
      burst = Math.max(0, burst - dt * 0.7)
      phase += dt * (1 + burst * 0.9)
      drops.forEach((drop, i) => {
        const t = (phase * 0.55 + i / drops.length) % 1
        const a = (i * tau) / drops.length + 0.2
        const r = 0.08 + 0.62 * t
        drop.transform.setPosition(Math.sin(a) * r, 1.0 + 1.05 * t - 1.72 * t * t, Math.cos(a) * r)
        const sc = t > 0.86 ? Math.max(0.001, (1 - t) / 0.14) : Math.min(1, t * 6 + 0.3)
        drop.transform.setScale(sc, sc, sc)
      })
    }
  }
  if (id === 'gacha') {
    const caps = [
      ['gachaSun', sun],
      ['gachaMint', mint],
      ['gachaCoral', coral],
    ].map(([name, col], i) => ({ e: lib.spawn(entity, name, (p) => gachaCap(p, col), false), a: i * 2.1 }))
    let burst = 0,
      spin = 0
    return (time, dt, touch) => {
      if (touch) burst = 0.85
      burst = Math.max(0, burst - dt)
      spin += dt * (0.3 + burst * 5)
      caps.forEach(({ e: cap, a }, i) => {
        const ang = a + spin * (i % 2 ? 1 : -1)
        const y = 0.87 + Math.sin(time * 1.4 + i * 2.1) * 0.055 + Math.sin(burst * 9 + i) * 0.09 * Math.min(1, burst * 2)
        cap.transform.setPosition(Math.sin(ang) * 0.135, y, Math.cos(ang) * 0.135)
      })
    }
  }
  if (id === 'chime') {
    const piece = lib.spawn(entity, 'chimeHang', windChime, false)
    piece.transform.setPosition(0.12, 1.42, 0)
    let kick = 0
    return (time, dt, touch) => {
      if (touch) kick = 0.9
      kick = Math.max(0, kick - dt * 1.4)
      piece.transform.setRotation(
        Math.sin(time * 1.25) * 0.045 + Math.sin(time * 23) * 0.1 * kick,
        0,
        Math.cos(time * 1.05) * 0.055 + Math.sin(time * 19) * 0.12 * kick,
      )
    }
  }
  if (id === 'music') {
    const shell = lib.spawn(entity, 'musicShell', musicShell, false)
    shell.transform.setPosition(0, 0.225, 0.02)
    let play = 0,
      angle = 0
    return (time, dt, touch) => {
      if (touch) play = 2.4
      play = Math.max(0, play - dt)
      if (play > 0) angle += dt * 3.2
      shell.transform.setRotation(0, angle, 0)
      shell.transform.setPosition(0, 0.225 + (play > 0 ? Math.sin(time * 10) * 0.008 : 0), 0.02)
    }
  }
  if (id === 'lantern') {
    const glow = lib.spawn(entity, 'lanternGlow', lanternGlow, false)
    glow.transform.setPosition(0, 0.35, 0)
    return (time, dt) => {
      let lit = true
      if (o && s) {
        const h = islandHour(s)
        lit = o.lamp ?? (h < 5.5 || h >= 18.5)
      }
      const sc = lit ? 1 : 0.001
      glow.transform.setScale(sc, sc, sc)
      if (lit) glow.transform.setRotation(0, Math.sin(time * 0.7) * 0.35, 0)
    }
  }
}
// Both halves fan out from the hinge. The lower lip rests on the sand.
export function pearlShell(p) {
  for (const angle of [-0.38, turn - 0.06]) {
    const fan = group(p, 0, 0.05, -0.15).setRotation(angle, 0, 0)
    for (let i = -3; i <= 3; i++) {
      const rib = group(fan).setRotation(0, 0, i * 0.31)
      const length = 0.225 - i * i * 0.005
      ball(rib, '#e86183', 0, length, 0, 0.091, length, 0.05)
      ball(rib, i % 2 ? '#ff9d9c' : '#ffbba9', 0, length * 0.96, angle < 0 ? 0.034 : -0.034, 0.079, length * 0.92, 0.031)
    }
  }
  ball(p, '#d46788', 0, 0.11, 0.05, 0.172, 0.043, 0.151)
  ball(p, '#ede8ff', 0, 0.23, 0.05, 0.135, 0.135, 0.135, 18)
  ball(p, '#ffffff', -0.047, 0.313, 0.142, 0.03).material = 'lit'
}
export function digMark(p) {
  for (let i = 0; i < 5; i++) {
    const g = group(p).setRotation(0, (i * tau) / 5 + 0.41, 0)
    box(g, '#d69845', 0, 0.018, 0.146, 0.118, 0.019, 0.292, 0.008)
    box(g, '#78472d', 0, 0.031, 0.122, 0.065, 0.012, 0.284)
    box(g, '#78472d', 0.041, 0.032, 0.287, 0.043, 0.012, 0.115).rotation.y = 0.76
  }
}
export function gleam(p) {
  for (const i of [-1, 1]) {
    cyl(p, '#ffe253', 0, i * 0.094, 0, i > 0 ? 0.093 : 0, 0.19, i < 0 ? 0.093 : 0, 4)
    cyl(p, '#fff8ba', i * 0.06, 0, 0, i > 0 ? 0.053 : 0, 0.122, i < 0 ? 0.053 : 0, 4).rotation.z = -turn
  }
}
