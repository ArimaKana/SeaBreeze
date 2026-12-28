import { box, ball, cyl, group, rod, ring, turn, PI, tau } from './shapes.js'
import { tintHex } from './geometry.js'
import { directions, isPartition } from '../game/walls.js'
import { riverHouse, riverDoor, roseHouse, roseDoor } from './residences.js'
import { rooms } from '../game/catalog.js'
import { bloom, leafPair } from './nature.js'

const white = '#fff3cc',
  cream = '#ffe5ac',
  oak = '#b56938',
  honey = '#d99a58',
  dark = '#81402b',
  teal = '#339989',
  glass = '#5897a9',
  gold = '#ffb532'
function pane(p, x, y, z, w, h, shutters = false) {
  const g = group(p, x, y, z)
  box(g, dark, 0, 0, 0, w + 0.19, h + 0.174, 0.137, 0.044)
  box(g, white, 0, 0, 0.055, w + 0.125, h + 0.109, 0.113, 0.034)
  box(g, glass, 0, 0, 0.122, w, h, 0.04)
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      box(
        g,
        b === 1 ? '#87cccf' : '#64abb5',
        a * w * 0.244,
        b * h * 0.246,
        0.148,
        w * 0.428,
        h * 0.43,
        0.023,
      ).material = 'lit'
  box(g, white, 0, 0, 0.178, 0.056, h, 0.05)
  box(g, white, 0, 0, 0.176, w, 0.062, 0.05)
  box(g, white, 0, -h / 2 - 0.041, 0.15, w + 0.232, 0.102, 0.238, 0.022)
  if (shutters)
    for (const s of [-1, 1]) {
      const e = group(g, s * (w / 2 + 0.161), 0, 0.043)
      box(e, teal, 0, 0, 0, 0.189, h + 0.086, 0.088, 0.026)
      for (let j = -2; j < 3; j++) box(e, '#5bb9a0', 0, (j * h) / 5, 0.055, 0.171, 0.083, 0.04, 0.012)
    }
}
function roundPane(p, x, y, z, r) {
  cyl(p, dark, x, y, z, r * 1.24, 0.11).rotation.x = turn
  const window = cyl(p, '#5997a3', x, y, z + 0.057, r, 0.079)
  window.rotation.x = turn
  window.material = 'lit'
  ring(p, white, x, y, z + 0.109, r, 0.048, 32)
  for (const a of [0, turn]) box(p, white, x, y, z + 0.115, r * 1.94, 0.056, 0.056, 0.012).rotation.z = a
}
function windowBox(p, x) {
  box(p, dark, x, 0.675, 1.552, 0.95, 0.23, 0.34, 0.035)
  for (let i = -3; i <= 3; i++) {
    box(p, oak, x + i * 0.131, 0.679, 1.732, 0.117, 0.205, 0.025, 0.012)
    ball(p, i % 2 ? '#418b43' : '#82c443', x + i * 0.125, 0.81, 1.623, 0.129, 0.11, 0.13, 8)
    if (i % 2 === 0)
      bloom(p, x + i * 0.121, 0.889 + Math.cos(i) * 0.039, 1.704, i ? '#ff675b' : '#fff8dc', 0.746, 6)
  }
  box(p, '#dd8853', x, 0.751, 1.763, 0.982, 0.059, 0.061, 0.016)
}
export function doorLeaf(p, style = 'classic') {
  if (style === 'river') return riverDoor(p)
  if (style === 'rose') return roseDoor(p)
  for (let i = -3; i <= 3; i++) {
    const h = 1.27 + Math.sqrt(0.483 ** 2 - (i * 0.134) ** 2)
    box(p, i % 2 ? teal : '#44ab97', 0.136 * i, h / 2 + 0.252, 1.703, 0.13, h, 0.053, 0.014)
  }
  roundPane(p, 0, 1.547, 1.748, 0.219)
  box(p, '#e59a37', 0.335, 0.898, 1.777, 0.091, 0.201, 0.086, 0.024)
  ball(p, gold, 0.333, 0.933, 1.825, 0.073)
}

// Every upgrade keeps the front door and the 5 × 3 foundation in place.
function canopy(p, x, y, w, col, striped) {
  const g = group(p, x, y, 1.7).setRotation(0.28, 0, 0)
  const n = striped ? 9 : 7
  for (let i = 0; i < n; i++) {
    const c = striped && i % 2 ? white : tintHex(col, i % 2 ? 0.06 : 0)
    const dx = ((i - (n - 1) / 2) * w) / n
    box(g, c, dx, 0, 0, w / n + 0.018, 0.116, 0.76, 0.04)
    ball(g, c, dx, -0.043, 0.363, (w / n) * 0.55, 0.113, 0.068, 10)
  }
}
function balcony(p, y, w) {
  box(p, dark, 0, y, 1.738, w + 0.12, 0.126, 0.69, 0.047)
  box(p, white, 0, y + 0.09, 1.774, w + 0.176, 0.105, 0.723, 0.032)
  for (let j = 0; j <= 14; j++) {
    const x = w * (j / 14 - 0.5)
    box(p, j % 7 === 0 ? oak : white, x, y + 0.429, 2.065, j % 7 === 0 ? 0.141 : 0.072, 0.67, 0.088, 0.016)
    if (j % 7 === 0) ball(p, gold, x, y + 0.817, 2.065, 0.095)
  }
  box(p, oak, 0, y + 0.721, 2.065, w + 0.146, 0.109, 0.13, 0.036)
  for (const d of [-1, 1]) {
    box(p, white, d * w * 0.5, y + 0.721, 1.776, 0.11, 0.098, 0.621, 0.023)
    box(p, white, d * w * 0.5, y * 0.5, 1.926, 0.121, y, 0.131, 0.024)
    box(p, oak, d * w * 0.5, 0.245, 1.926, 0.209, 0.49, 0.224, 0.018)
  }
}
function tower(p, x, h, col, plaster) {
  const g = group(p, x, 0, 1.01)
  cyl(g, plaster, 0, h / 2, 0, 0.627, h, 0.627, 12)
  for (const y of [0.32, 2.05, h - 0.19]) cyl(g, white, 0, y, 0, 0.678, 0.143, 0.683, 12)
  for (const y of [1.17, h - 0.828]) {
    roundPane(g, 0, y, 0.592, 0.286)
    const side = group(g, 0, y, 0).setRotation(0, Math.sign(x) * turn, 0)
    roundPane(side, 0, 0, 0.592, 0.258)
  }
  for (let j = 0; j < 5; j++) {
    const r = 0.817 - j * 0.141
    cyl(g, tintHex(col, 0.025 * j), 0, h + 0.106 + j * 0.248, 0, r, 0.316, r - 0.208, 16)
  }
  cyl(g, oak, 0, h + 1.433, 0, 0.039, 0.597)
  ball(g, gold, 0, h + 1.733, 0, 0.105)
  box(g, '#f9904e', 0.19, h + 1.534, 0, 0.349, 0.199, 0.062, 0.043)
}
function facade(p, level, lift, roof, color) {
  if (!level) return
  if (level === 1) {
    canopy(p, 0, 2.36, 1.944, roof, true)
    for (const side of [-1, 1]) {
      box(p, teal, side * 0.81, 1.155, 1.932, 0.091, 2.165, 0.106, 0.022)
      box(p, white, side * 0.81, 0.286, 1.932, 0.162, 0.519, 0.176, 0.037)
    }
    return
  }
  const top = 2.235 + lift
  for (const s of [-1, 1]) box(p, oak, s * 1.986, 2.34 + lift / 2, 1.391, 0.149, Math.max(0.08, lift - 0.01), 0.184, 0.025)
  box(p, white, 0, 2.226, 1.437, 4.197, 0.154, 0.189, 0.03)
  if (level === 2) {
    canopy(p, 0, 2.49, 4.434, roof, false)
    for (const d of [-1, 1]) {
      box(p, white, d * 1.92, 1.165, 1.94, 0.14, 2.333, 0.128, 0.041)
      roundPane(p, d * 0.877, top + 0.372, 1.443, 0.204)
    }
  } else if (level === 3) {
    for (const d of [-1, 1]) {
      box(p, dark, d * 0.627, top + 0.199, 1.46, 0.105, 1.519, 0.124)
      box(p, dark, d * 1.24, top + 0.059, 1.46, 0.116, 1.153, 0.122).rotation.z = d * 0.842
      pane(p, d * 1.305, top - 0.211, 1.455, 0.598, 0.391)
    }
    box(p, dark, 0, top - 0.552, 1.466, 4.077, 0.121, 0.124)
    canopy(p, 0, 2.46, 1.72, dark, false)
  } else if (level === 4) {
    tower(p, -1.83, 3.96, roof, color)
    canopy(p, 0, 2.46, 1.878, roof, true)
    pane(p, 1.164, top - 0.39, 1.424, 0.667, 0.627, true)
    box(p, white, 0, top + 0.076, 1.494, 3.8, 0.111, 0.113)
  } else {
    balcony(p, 2.318, 3.82)
    for (const x of [-1.222, 0, 1.222]) pane(p, x, 3.17, 1.419, 0.752, 1.048)
    for (const side of [-1, 1]) {
      for (const z of [-0.633, 0.633])
        pane(group(p, side * 2.026, 3.129, z).setRotation(0, side * turn, 0), 0, 0, 0, 0.65, 0.888)
      for (let i = -2; i <= 2; i++) {
        const x = side * 1.277 + i * 0.126
        ball(p, '#62a446', x, 3.024, 2.079, 0.139, 0.11, 0.131)
        if (i % 2 === 0) bloom(p, x, 3.138, 2.099, i ? '#ff8073' : white, 0.682, 6)
      }
    }
    box(p, white, 0, top - 0.066, 1.436, 4.235, 0.145, 0.188, 0.024)
  }
}

export function cottage(p, level, withDoor = true, style = 'classic') {
  if (style === 'river' || style === 'rose') {
    if (style === 'river') riverHouse(p, level)
    else roseHouse(p, level)
    if (withDoor) doorLeaf(p, style)
    return
  }
  const roof = rooms[level].roof
  const lift = [0, 0, 0.467, 0.985, 1.103, 1.694][level]
  const color = [cream, '#f9edca', '#f5f0da', '#ffc888', '#f8ddd6', '#fff0ba'][level]
  const attic = group(p, 0, lift, 0)
  box(p, '#bb8763', 0, 0.156, 0, 4.23, 0.38, 2.955, 0.104)
  box(p, color, 0, 1.229 + lift / 2, 0, 4.063, 2.137 + lift, 2.827, 0.077)
  for (let i = 0; i < 16; i++) {
    const h = i / 16
    box(attic, color, 0, 2.285 + h * 1.56, 0, 4.005 * (1 - h), 0.116, 2.817 - (i % 2) * 0.008)
  }
  for (let j = 0; j < 2; j++)
    for (let i = -4; i <= 4; i++)
      box(
        p,
        [oak, '#d99965', '#dd9d61'][(i + 4 + j) % 3],
        i * 0.476,
        0.213 + j * 0.173,
        1.452,
        0.456,
        0.158,
        0.182,
        0.033,
      )
  for (const s of [-1, 1]) {
    box(p, '#b96939', s * 1.987, 1.265, 1.389, 0.134, 2.19, 0.184, 0.025)
    pane(p, s * 1.321, 1.292, 1.409, 0.636, 0.835, true)
    windowBox(p, s * 1.321)
    for (const z of [-0.633, 0.633]) {
      const side = group(p, s * 2.026, 1.294, z).setRotation(0, s * turn, 0)
      pane(side, 0, 0, 0, 0.73, 0.889)
    }
    const g = group(attic, 0, 3.915, 0).setRotation(0, 0, -s * 0.649)
    box(g, dark, s * 1.53, -0.092, 0, 3.194, 0.245, 3.447, 0.066)
    box(g, roof, s * 1.53, 0.014, 0, 3.18, 0.17, 3.578, 0.065)
    for (let row = 0; row < 6; row++)
      for (let j = 0; j < 9; j++) {
        const z = (j - 4) * 0.39
        const col = tintHex(roof, (((j * 53 + row * 37) % 9) - 4) * 0.012)
        box(g, col, s * (row * 0.508 + 0.31), 0.166, z, 0.645, 0.185, 0.397, 0.075).rotation.z = -s * 0.13
      }
    box(g, white, s * 1.53, 0.026, 1.805, 3.304, 0.218, 0.169, 0.055)
    box(g, oak, s * 1.547, -0.12, 1.787, 3.25, 0.079, 0.079, 0.024)
    box(g, '#fff1bf', s * 1.59, 0.005, -1.802, 3.203, 0.19, 0.166, 0.028)
  }
  for (let i = -4; i <= 4; i++) cyl(attic, roof, 0, 4.106, i * 0.402, 0.165, 0.434, 0.148).rotation.x = turn
  // Chimney with brick courses and a hollow cap.
  box(attic, '#cc6440', 1.25, 3.374, -0.686, 0.556, 1.466, 0.573, 0.03)
  for (let i = 0; i < 5; i++) {
    const y = 3.36 + i * 0.156
    box(attic, '#ed9565', 1.25, y, -0.686, 0.572, 0.023, 0.59)
    box(attic, '#ed9565', 1.25 + (i % 2 ? -0.132 : 0.105), y + 0.078, -0.396, 0.023, 0.151, 0.009)
  }
  box(attic, '#ffd597', 1.25, 4.109, -0.686, 0.735, 0.173, 0.721, 0.039)
  box(attic, '#874633', 1.25, 4.199, -0.686, 0.451, 0.027, 0.443, 0.012)
  roundPane(attic, 0, 2.888, 1.451, 0.344)
  facade(p, level, lift, roof, color)
  // Arched doorway with painted tongue-and-groove boards.
  for (const [r, z, c] of [
    [0.66, 1.502, oak],
    [0.577, 1.568, white],
    [0.507, 1.621, '#372c31'],
  ]) {
    box(p, c, 0, 0.881, z, r * 2, 1.355, 0.127, 0.024)
    cyl(p, c, 0, 1.544, z, r, 0.126, r, 36).rotation.x = turn
  }
  if (withDoor) doorLeaf(p)
  for (let j = 0; j < 2; j++)
    box(
      p,
      j ? white : '#d99a64',
      0,
      0.068 + j * 0.131,
      1.833 - j * 0.102,
      1.69 - 0.224 * j,
      0.143,
      0.781 - 0.201 * j,
      0.047,
    )
  for (const s of [-1, 1]) {
    box(p, dark, s * 0.728, 1.863, 1.569, 0.05, 0.18, 0.235)
    lantern(p, s * 0.745, 1.704, 1.692, 0.701)
  }
}
function lantern(p, x, y, z, s = 1) {
  const g = group(p, x, y, z).setScale(s)
  cyl(g, '#ffdc79', 0, 0, 0, 0.147, 0.366, 0.212, 6).material = 'lit'
  for (let j = 0; j < 6; j++)
    rod(
      g,
      '#465952',
      [Math.sin((j * tau) / 6) * 0.15, -0.185, Math.cos((j * tau) / 6) * 0.15],
      [Math.sin((j * tau) / 6) * 0.217, 0.189, Math.cos((j * tau) / 6) * 0.217],
      0.015,
    )
  cyl(g, '#375452', 0, 0.241, 0, 0.285, 0.151, 0.06, 6)
  ball(g, '#375452', 0, 0.341, 0, 0.06)
  cyl(g, '#375452', 0, -0.189, 0, 0.188, 0.076, 0.178, 6)
}
export function outdoor(p, id, width = 1) {
  if (id === 'fence' || id === 'rails') {
    const col = id === 'fence' ? '#fff6d9' : '#b77440'
    for (const x of width === 1 ? [-0.25, 0.25] : [0]) {
      box(p, col, x, 0.4, 0, 0.156, 0.777, 0.143, 0.027)
      box(p, col, x, 0.78, 0, 0.108, 0.108, 0.119, 0.019).rotation.z = PI / 4
    }
    for (const y of [0.291, 0.601]) box(p, col, 0, y, -0.069, width + 0.003, 0.115, 0.086, 0.016)
  } else if (id === 'hedge') {
    box(p, '#5ea84b', 0, 0.432, 0, width + 0.01, 0.852, 0.6, 0.139)
    for (let i = 0; i < width * 4 + 1; i++)
      ball(p, '#7fc847', (i - width * 2) * 0.208, 0.798, 0, 0.131, 0.111, 0.253)
  } else if (id === 'stonewall') {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < width * 2; i++)
        box(
          p,
          ['#8e9d9c', '#b7c0b5', '#a6b4ae'][i + (j % 2)],
          i * 0.5 - width / 2 + 0.25,
          0.12 + j * 0.23,
          0,
          0.489,
          0.229,
          0.412,
          0.048,
        )
  } else if (id === 'lamp') {
    cyl(p, '#41615b', 0, 0.792, 0, 0.068, 1.58, 0.042)
    cyl(p, '#365650', 0, 0.159, 0, 0.168, 0.318, 0.099)
    cyl(p, gold, 0, 1.444, 0, 0.076, 0.092)
    lantern(p, 0, 1.758, 0)
  } else if (id === 'mailbox') {
    box(p, oak, 0, 0.459, 0, 0.124, 0.919, 0.142, 0.026)
    box(p, dark, 0, 0.879, 0, 0.633, 0.104, 0.561, 0.029)
    box(p, '#df4939', 0, 1.06, 0, 0.54, 0.34, 0.507, 0.059)
    cyl(p, '#f35b42', 0, 1.202, 0, 0.271, 0.518, 0.271, 22).rotation.x = turn
    box(p, dark, 0, 1.174, 0.264, 0.375, 0.066, 0.033, 0.014)
    box(p, white, 0, 1.045, 0.27, 0.182, 0.092, 0.028, 0.01)
    box(p, gold, 0.273, 1.24, 0.071, 0.04, 0.497, 0.039)
    box(p, '#e15535', 0.279, 1.421, 0.124, 0.035, 0.156, 0.166)
  } else if (id === 'sign') {
    box(p, oak, 0, 0.478, 0, 0.142, 0.956, 0.151, 0.024)
    box(p, '#d58b46', 0, 0.808, 0, 0.813, 0.436, 0.136, 0.041)
    box(p, cream, -0.025, 0.803, 0.078, 0.375, 0.081, 0.024, 0.02)
    for (const d of [-1, 1])
      box(p, cream, 0.113, 0.804 + d * 0.055, 0.077, 0.198, 0.072, 0.031, 0.02).rotation.z = -0.734 * d
    for (const d of [-1, 1]) ball(p, dark, 0.342 * d, 0.814, 0.08, 0.026)
  } else if (id === 'bridge') {
    for (let j = 0; j < 4; j++)
      box(p, j % 2 ? '#cf8144' : '#e39b52', j * 0.25 - 0.375, 0.068, 0, 0.244, 0.136, 1.163, 0.018)
    for (const s of [-1, 1]) {
      box(p, oak, 0, 0.435, s * 0.527, 1.012, 0.072, 0.074, 0.021)
      cyl(p, oak, 0, 0.247, s * 0.539, 0.076, 0.598)
      cyl(p, cream, 0, 0.549, s * 0.539, 0.077, 0.038)
    }
  } else if (id === 'bench') {
    for (const x of [-0.702, 0.702]) {
      box(p, dark, x, 0.275, 0, 0.145, 0.55, 0.625, 0.033)
      box(p, dark, x, 0.68, -0.285, 0.094, 0.743, 0.11, 0.029)
    }
    for (let j = 0; j < 3; j++) box(p, '#e29750', 0, 0.489, j * 0.217 - 0.217, 1.879, 0.117, 0.201, 0.025)
    for (const y of [0.787, 1.007]) box(p, '#dd8844', 0, y, -0.247, 1.878, 0.181, 0.111, 0.025)
  } else if (id === 'fire') {
    for (let i = 0; i < 8; i++)
      ball(p, '#a29485', 0.38 * Math.sin((i * PI) / 4), 0.085, 0.38 * Math.cos((i * PI) / 4), 0.143, 0.108, 0.138)
    for (let i = 0; i < 5; i++)
      cyl(
        p,
        i % 2 ? '#ff9a25' : '#ffdb51',
        0.145 * Math.sin(i * 2.4),
        0.328,
        0.144 * Math.cos(i * 2.4),
        0.141,
        0.48,
        0.014,
        8,
      )
  } else if (id === 'well') {
    cyl(p, '#a78c7a', 0, 0.273, 0, 0.458, 0.546)
    cyl(p, '#468c9f', 0, 0.55, 0, 0.362, 0.015)
    for (const s of [-1, 1]) {
      box(p, oak, s * 0.381, 0.881, 0, 0.092, 0.928, 0.119)
      box(p, '#eb694b', s * 0.25, 1.396, 0, 0.642, 0.099, 0.884, 0.03).rotation.z = -s * 0.51
    }
    rod(p, dark, [-0.429, 1, 0], [0.429, 1, 0], 0.054)
  }
}
const PARTITION_HEIGHT = { plaster: 2.04, panel: 2.04, screen: 1.49 }
// Room dividers repeat every half tile, so corners and crossings line up, and
// look the same from both sides.
export function partition(p, id, width = 1) {
  const h = PARTITION_HEIGHT[id],
    bays = Math.round(width * 2)
  const each = (draw) => {
    for (let i = 0; i < bays; i++) draw((i + 0.5) / 2 - width / 2)
  }
  if (id === 'screen') {
    // Cane woven over and under inside a light frame.
    box(p, '#e7c893', 0, h / 2, 0, width, h - 0.1, 0.02)
    each((x) => {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 11; j++) {
          const over = (i + j) % 2 ? 0.014 : -0.014,
            at = [x + (i - 1.5) * 0.125, 0.19 + j * 0.111]
          box(p, '#c9975a', ...at, over, 0.074, 0.111, 0.034)
          box(p, '#f0d6a4', ...at, -over, 0.125, 0.07, 0.034)
        }
      box(p, honey, x, 0.745, 0, 0.5, 0.07, 0.092, 0.02)
    })
    for (let i = 0; i <= bays; i++) {
      // Posts on a tile's edge are shared with the section next door.
      const edge = i === 0 ? 0.0235 : i === bays ? -0.0235 : 0
      box(p, honey, i / 2 - width / 2 + edge, h / 2, 0, edge ? 0.047 : 0.066, h - 0.06, 0.1, 0.016)
    }
  } else {
    const wood = id === 'panel'
    box(p, wood ? '#bfe0cc' : '#fff4d8', 0, h / 2, 0, width, h, 0.12)
    for (const s of [-1, 1])
      if (wood) {
        // Raised panels under a chair rail, painted wall with sprigs above.
        box(p, '#dca469', 0, 0.52, s * 0.061, width, 0.86, 0.014)
        each((x) => {
          box(p, '#c18548', x, 0.52, s * 0.07, 0.41, 0.66, 0.008)
          box(p, '#eebd84', x, 0.52, s * 0.072, 0.35, 0.6, 0.026, 0.012)
          box(p, '#e3ab6d', x, 0.52, s * 0.085, 0.25, 0.5, 0.012, 0.005)
          for (const [dx, y] of [
            [-0.125, 1.22],
            [0.125, 1.44],
            [-0.125, 1.66],
          ])
            sprigPrint(p, x + dx, y, s, '#fff6e0', '#7dbf9d')
        })
        box(p, '#f0c48e', 0, 0.97, s * 0.078, width, 0.07, 0.05, 0.016)
        box(p, honey, 0, 0.925, s * 0.07, width, 0.03, 0.03, 0.01)
      } else
        each((x) => {
          // Pale stripes with a flower between each pair.
          for (const dx of [-0.125, 0.125]) box(p, '#ffe9bf', x + dx, 1.09, s * 0.0605, 0.085, 1.72, 0.004)
          for (let j = 0; j < 5; j++) sprigPrint(p, x + (j % 2 ? 0.125 : -0.125), 0.48 + j * 0.31, s, '#f7a894', '#9cc98a')
        })
  }
  const top = id === 'screen' ? '#f0c48e' : '#e9b677'
  box(p, honey, 0, 0.075, 0, width, 0.15, id === 'screen' ? 0.12 : 0.165, 0.018)
  box(p, honey, 0, h - 0.045, 0, width, 0.09, id === 'screen' ? 0.12 : 0.155, 0.018)
  box(p, top, 0, h + 0.005, 0, width, 0.05, id === 'screen' ? 0.15 : 0.2, 0.018)
}
// A tiny printed flower with two leaves, flat on a partition's face.
function sprigPrint(p, x, y, side, petal, green) {
  const z = side * 0.063
  ball(p, petal, x, y + 0.02, z, 0.024, 0.024, 0.006, 6)
  for (const d of [-1, 1]) ball(p, green, x + d * 0.022, y - 0.018, z, 0.022, 0.011, 0.005, 5).rotation.z = d * 0.6
}
export function wallModel(p, id, mask) {
  const draw = isPartition(id) ? partition : outdoor
  // An isolated section keeps the player's rotation. End sections run all
  // the way to the far edge of their tile, just like straight sections.
  if (!(mask & 3) || !(mask & 12)) {
    draw(mask & 12 ? group(p).setRotation(0, turn, 0) : p, id)
    return
  }
  for (const [dx, dz, bit] of directions) {
    if (mask & bit) draw(group(p, dx * 0.25, 0, dz * 0.25).setRotation(0, dz ? turn : 0, 0), id, 0.5)
  }
  if (isPartition(id)) {
    const h = PARTITION_HEIGHT[id]
    box(p, honey, 0, h / 2, 0, 0.194, h + 0.04, 0.194, 0.03)
    box(p, '#c98a4e', 0, 0.08, 0, 0.23, 0.16, 0.23, 0.02)
    box(p, '#f0c48e', 0, h + 0.038, 0, 0.25, 0.07, 0.25, 0.024)
    ball(p, honey, 0, h + 0.115, 0, 0.072, 0.066, 0.072, 12)
  } else if (id === 'stonewall') {
    box(p, '#a7b4ad', 0, 0.354, 0, 0.444, 0.717, 0.444, 0.054)
  } else if (id === 'hedge') {
    ball(p, '#7fc847', 0, 0.723, 0, 0.31, 0.215, 0.31)
  } else {
    const col = id === 'fence' ? '#fff6d9' : '#b77440'
    box(p, col, 0, 0.425, 0, 0.212, 0.85, 0.212, 0.023)
    box(p, col, 0, 0.85, 0, 0.248, 0.088, 0.248, 0.027)
  }
}
// Centred on the step block and facing south (landing on +z); the room
// renderer places and rotates each flight to match its saved stair pose.
export function stairsModel(p, upper) {
  box(p, dark, 0, 0.029, 0, 1.976, 0.052, 1.988, 0.025)
  for (let i = 0; i < 8; i++) {
    const y = upper ? 0.057 + i * 0.007 : 0.175 * (i + 1)
    const z = 0.872 - 0.25 * i
    box(p, upper ? '#573e3c' : oak, 0, y / 2, z, 1.719, y, 0.25)
    box(
      p,
      upper
        ? ['#cf9764', '#b97f54', '#a86c4e', '#945840', '#865035', '#764530', '#643b30', '#573c35'][i]
        : '#e9aa66',
      0,
      y + 0.024,
      z,
      1.734,
      0.061,
      0.257,
      0.013,
    )
    for (const d of [-1, 1])
      if (i % 2 === 0 || i === 7) box(p, dark, d * 0.87, y + 0.288, z, 0.088, 0.554, 0.088, 0.017)
  }
  for (const d of [-1, 1]) {
    const x = d * 0.87
    rod(p, oak, [x, upper ? 0.61 : 0.725, 0.997], [x, upper ? 0.664 : 2.031, -0.991], 0.069)
    ball(p, gold, x, upper ? 0.637 : 0.778, 0.871, 0.082)
  }
  box(p, teal, 0, 0.021, 1.462, 1.665, 0.033, 0.75, 0.015)
  for (const d of [-1, 1])
    box(p, white, d * 0.113, 0.047, 1.441, 0.297, 0.015, 0.071).rotation.y = (upper ? 1 : -1) * d * 0.688
}
export function interior(p, w, h, floor = 0) {
  const cx = (w - 1) / 2,
    cz = (h - 1) / 2
  box(p, '#845036', cx, -0.193, cz, w + 0.359, 0.351, h + 0.44, 0.084)
  box(p, '#e7ad6b', cx, -0.091, cz, w + 0.382, 0.151, h + 0.466, 0.047)
  const back = group(p, cx, 0, -0.566)
  box(back, floor === 2 ? '#bde3e1' : '#ffe7be', 0, 1.305, 0, w + 0.188, 2.608, 0.18, 0.04)
  for (let i = 0; i < w * 3; i++) {
    const x = -w / 2 + (i + 0.5) / 3
    box(back, i % 2 ? '#d79559' : '#e6ab70', x, 0.351, 0.113, 0.332, 0.702, 0.113, 0.017)
    if (i % 2 === 0) for (let j = 0; j < 3; j++) leafPair(back, x, 1 + j * 0.58, 0.104, 0.52)
  }
  for (const y of [0.133, 0.729, 2.55]) box(back, oak, 0, y, 0.117, w + 0.232, 0.112, 0.19, 0.022)
  for (const s of [-1, 1]) {
    pane(back, s * w * 0.239, 1.675, 0.083, 1.147, 1.102, true)
    box(p, '#ffe7be', cx + s * (w / 2 + 0.056), 0.533, cz, 0.168, 1.061, h + 0.08, 0.043)
    box(p, oak, cx + s * (w / 2 + 0.056), 1.062, cz, 0.201, 0.084, h + 0.08, 0.031)
  }
  if (floor === 2) return
  box(p, '#61a991', Math.floor(w / 2), 0.018, h - 0.795, 1.493, 0.031, 0.523, 0.042)
  for (const s of [-1, 1])
    box(p, cream, Math.floor(w / 2) + 0.064 * s, 0.045, h - 0.782, 0.216, 0.018, 0.052).rotation.y = 0.666 * s
}
