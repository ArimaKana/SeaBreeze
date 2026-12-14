import { ball, box, group, cyl, ring, rod, tau, turn } from './shapes.js'
import { bloom, leafPair } from './nature.js'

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
export function craftModel(p, id, preview = false) {
  if (id === 'mill') {
    windmill(p)
    if (preview) wheel(group(p, 0, 1.26, 0.174))
  } else if (id === 'juice') juice(p)
  else if (id === 'tank') {
    aquarium(p)
    if (preview) shoal(group(p, 0, 0.874, 0.27))
  } else if (id === 'lighthouse') beacon(p)
}
export function movingPart(lib, entity, id) {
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
