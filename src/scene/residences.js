import { ball, box, cyl, group, lathe, ring, rod, shape, turn, tau } from './shapes.js'
import { computeVertexNormals } from './geometry.js'
import { bloom, leafPair } from './nature.js'
import { silkLamp } from './garden.js'

const ivory = '#fff1d3',
  plaster = '#fff8e8',
  slate = '#334354',
  tile = '#4c5e6c',
  wood = '#844028',
  timber = '#622f26',
  gold = '#f3b444',
  rose = '#c5496a',
  blush = '#fc9aa1',
  wine = '#863e57'
const sides = [-1, 1]
function glass(node) {
  node.material = 'lit'
  return node
}
function disk(p, c, x, y, z, r, d = 0.051) {
  const face = cyl(p, c, x, y, z, r, d, r, 32)
  face.rotation.x = turn
  return face
}
function arch(p, c, x, y, z, w, h, d) {
  const base = box(p, c, x, y + (h - w / 2) * 0.5, z, w, h - w / 2, d)
  const top = disk(p, c, x, y + h - w / 2, z, w / 2, d)
  return [base, top]
}
function archWindow(p, x, y, z, w, h) {
  const a = group(p, x, y, z)
  arch(a, wine, 0, -0.073, 0, w + 0.186, h + 0.154, 0.117)
  arch(a, ivory, 0, -0.047, 0.06, w + 0.119, h + 0.102, 0.075)
  for (const pane of arch(a, '#69b7c5', 0, 0, 0.108, w, h, 0.071)) glass(pane)
  box(a, ivory, 0, h * 0.497, 0.152, 0.051, h, 0.058, 0.016)
  box(a, ivory, 0, h - w / 2, 0.153, w, 0.051, 0.051, 0.016)
  box(a, ivory, 0, -0.03, 0.112, w + 0.262, 0.091, 0.214, 0.035)
}
function lattice(p, w, h) {
  box(p, timber, 0, 0, 0, w + 0.113, h + 0.121, 0.085)
  glass(box(p, '#7ca39b', 0, 0, 0.047, w, h, 0.038))
  for (const d of sides) {
    for (const x of [w * 0.22, w * 0.352]) box(p, wood, d * x, 0, 0.079, 0.031, h, 0.041)
    for (const y of [h * 0.25, h * 0.373]) box(p, wood, 0, d * y, 0.082, w, 0.031, 0.043)
  }
  box(p, timber, 0, 0, 0.086, 0.057, h, 0.053)
  box(p, timber, 0, -h / 2 - 0.052, 0.048, w + 0.208, 0.087, 0.194, 0.018)
}
function moonWindow(p, x, y, z) {
  disk(p, slate, x, y, z, 0.505, 0.161)
  glass(disk(p, '#77a59c', x, y, z + 0.091, 0.423))
  ring(p, timber, x, y, z + 0.141, 0.428, 0.047, 36)
  for (const a of [0, turn]) {
    const m = group(p, x, y, z + 0.146 + (a ? 0.009 : 0)).setRotation(0, 0, a)
    for (const d of sides) box(m, wood, d * 0.219, 0, 0, 0.031, 0.706, 0.035)
    box(m, wood, 0, 0, 0, 0.028, 0.441, 0.035)
  }
  box(p, slate, x, y - 0.495, z + 0.082, 1.039, 0.072, 0.251, 0.017)
}

// Four sloping surfaces share the same ridge and curled hip curves. Ribs and
// the lifted tile ends follow the surface, including the side slopes.
function tiledRoof(p, y, width, depth, height, ridge) {
  const root = group(p, 0, y, 0)
  const a = width / 2,
    b = depth / 2
  const corners = [
    [-a, b],
    [a, b],
    [a, -b],
    [-a, -b],
  ]
  const at = (face, u, v) => {
    const [x0, z0] = corners[face],
      [x1, z1] = corners[(face + 1) % 4]
    const x = x0 + (x1 - x0) * u,
      z = z0 + (z1 - z0) * u
    const flare = Math.abs(u * 2 - 1) ** 4
    const rise = (0.29 * flare * (1 - v) ** 2 + 0.095 * flare * v ** 3) * Math.min(1, width * 0.31)
    return [x * (1 - v) + (x / a) * ridge * v, height * (0.28 * v + 0.72 * v * v) + rise, z * (1 - v)]
  }
  for (let f = 0; f < 4; f++) {
    const n = f % 2 ? 14 : 24,
      m = 7
    const positions = [],
      indices = [],
      uvs = []
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const a = positions.length / 3
        positions.push(...at(f, i / n, j / m))
        uvs.push(i / n, j / m)
        if (i < n && j < m) indices.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1)
      }
    const g = {
      positions: new Float32Array(positions),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
    }
    computeVertexNormals(g)
    shape(root, g, slate)
    for (let i = 0; i < n; i++) {
      const e = at(f, i / n, 0)
      rod(root, slate, e, at(f, (i + 1) / n, 0), 0.098, 0.098, 8)
      const r = i === 0 ? 0.084 : 0.038
      for (let j = 0; j < 4; j++) {
        const a = at(f, i / n, j / 4),
          b = at(f, i / n, (j + 1) / 4)
        rod(root, i % 3 ? tile : '#586d7c', a, b, r, r * 0.97, 7)
      }
      if (!i) {
        const tip = [e[0] * 1.056, e[1] + 0.183, e[2] * 1.074]
        rod(root, slate, e, tip, 0.101, 0.04)
        ball(root, tile, ...tip, 0.058)
      }
    }
  }
  rod(root, slate, [-ridge, height + 0.058, 0], [ridge, height + 0.058, 0], 0.126)
  for (const d of sides) {
    rod(root, slate, [d * ridge, height + 0.066, 0], [d * (ridge + 0.28), height + 0.281, 0], 0.119, 0.039)
    ball(root, gold, d * (ridge + 0.253), height + 0.284, 0, 0.059)
  }
}
function rail(p, w) {
  box(p, timber, 0, 0, 0, w + 0.148, 0.119, 0.53, 0.022)
  for (const y of [0.124, 0.469]) box(p, wood, 0, y, 0.19, w, 0.067, 0.066, 0.019)
  const n = Math.round(w / 0.211)
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * w
    box(p, wood, x, 0.246, 0.19, 0.044, 0.418, 0.047)
    if (i % 4 === 0) {
      box(p, timber, x, 0.27, 0.19, 0.089, 0.552, 0.099, 0.014)
      ball(p, gold, x, 0.568, 0.19, 0.046)
    }
  }
}
export function riverHouse(p, level) {
  const w = [3.88, 4.01, 4.06, 4.126, 4.17, 4.2][level]
  const y = [2.565, 2.664, 2.835, 3.365, 3.617, 4.346][level]
  const slateBase = '#849396'
  box(p, slate, 0, 0.158, 0, w + 0.119, 0.344, 2.967, 0.066)
  box(p, plaster, 0, y / 2 + 0.145, 0, w, y - 0.145, 2.783, 0.058)
  for (let i = 0; i < 12; i++)
    box(
      p,
      i % 3 ? slateBase : '#9ba6a4',
      w * ((i + 0.5) / 12 - 0.5),
      0.377,
      1.43,
      w / 12 - 0.012,
      0.292,
      0.174,
      0.022,
    )
  for (const d of sides) {
    box(p, timber, d * (w * 0.5 - 0.045), y / 2 + 0.182, 1.41, 0.134, y - 0.18, 0.174, 0.011)
    const side = group(p, d * (w / 2 + 0.01), 1.311, 0).setRotation(0, d * turn, 0)
    for (const z of [-0.66, 0.66]) lattice(group(side, z, 0, 0), 0.848, 0.968)
    if (level === 0 || level === 4) moonWindow(p, d * 1.272, 1.318, 1.43)
    else lattice(group(p, d * 1.319, 1.243, 1.419), 0.923, 1.078)
    if (level > 0) {
      const x = d * (w / 2 - 0.127)
      cyl(p, wood, x, 1.316, 1.785, 0.087, 2.303)
      cyl(p, slateBase, x, 0.275, 1.785, 0.147, 0.54, 0.124)
      for (const a of [0.575, 2.033]) cyl(p, gold, x, a, 1.785, 0.094, 0.043)
      box(p, timber, x, 2.161, 1.711, 0.298, 0.118, 0.383, 0.018)
    }
    if (level > 1) {
      box(p, slateBase, d * 1.279, 0.366, 1.672, 0.87, 0.352, 0.382, 0.035)
      for (let j = -2; j <= 2; j++) {
        const x = d * 1.279 + j * 0.149
        leafPair(p, x, 0.565, 1.685, 1.06)
        if (j % 2 === 0) bloom(p, x, 0.623, 1.736, '#ffbea9', 0.64)
      }
    }
    if (level === 1) {
      // Openwork kneel rail between the columns of the first veranda.
      const rail = group(p, d * 1.31, 0.41, 1.795)
      for (const y of [-0.112, 0.16]) box(rail, wood, 0, y, 0, 1.001, 0.072, 0.113, 0.016)
      for (let j = -2; j <= 2; j++) box(rail, timber, j * 0.178, 0, 0, 0.056, 0.302, 0.058)
    }
    silkLamp(p, d * 0.849, 1.845, 1.845, 1.211)
  }
  // Recessed lintel, carved brackets and a stone threshold.
  box(p, timber, 0, 1.177, 1.498, 1.386, 2.047, 0.165, 0.025)
  box(p, '#34242b', 0, 1.124, 1.608, 1.036, 1.819, 0.175)
  box(p, wood, 0, 2.231, 1.615, w + 0.037, 0.138, 0.299, 0.021)
  for (const x of [-1.686, -0.589, 0.589, 1.686]) box(p, timber, x, 2.174, 1.687, 0.191, 0.113, 0.48)
  for (let i = 0; i < 2; i++)
    box(
      p,
      i ? '#c0c3b6' : '#99a5a2',
      0,
      0.063 + i * 0.124,
      1.807 - i * 0.112,
      1.779 - 0.296 * i,
      0.14,
      0.729 - 0.153 * i,
      0.038,
    )
  if (level >= 3) {
    box(p, wood, 0, 2.391, 0, w + 0.297, 0.185, 3.473, 0.03)
    const h = y - 2.843
    if (level < 5) for (let i = -2; i <= 2; i++) lattice(group(p, 0.72 * i, 2.616 + h / 2, 1.409), 0.592, h)
    if (level === 5) {
      for (const d of sides) {
        lattice(group(p, 0.328 * d, 3.294, 1.409), 0.526, 1.316)
        moonWindow(p, d * 1.3, 3.351, 1.424)
        for (let i = -2; i <= 2; i++) {
          const x = d * 1.281 + i * 0.142
          leafPair(p, x, 2.93, 2.039, 0.941)
          if (!(i % 2)) bloom(p, x, 2.988, 2.109, i ? '#f79796' : ivory, 0.617, 6)
        }
      }
      rail(group(p, 0, 2.49, 1.719), w - 0.147)
      for (const d of sides) {
        box(p, timber, d * 1.891, 3.319, 1.762, 0.116, 1.742, 0.118)
        silkLamp(p, d * 1.669, 3.697, 1.811, 0.97)
        for (const z of [-0.65, 0.65])
          lattice(group(p, (d * w) / 2, 3.354, z).setRotation(0, d * turn, 0), 0.998, 1.222)
      }
    }
  }
  if (level >= 2) {
    const canopy = group(p, 0, 2.422, 1.533)
    for (let i = -10; i <= 10; i++) {
      const x = i * 0.202
      const a = [x, 0, 1.284 - 1.533],
        b = [x, 0.145 * (i / 10) ** 6 - 0.117, 0.548]
      rod(canopy, i % 2 ? slate : tile, a, b, 0.124, 0.118, 10)
      ball(canopy, i % 2 ? '#435667' : '#637883', ...b, 0.107, 0.106, 0.041, 10)
    }
  }
  box(p, timber, 0, y - 0.102, 0, w + 0.086, 0.235, 3.051, 0.024)
  tiledRoof(p, y, w + 0.687, 3.949, level === 4 ? 0.761 : 1.023, w * 0.354)
  if (level === 4) {
    box(p, plaster, 0, y + 0.753, 0, 1.958, 1.239, 1.509, 0.044)
    for (const x of [-0.541, 0, 0.541]) lattice(group(p, x, y + 1.013, 0.754), 0.434, 0.507)
    tiledRoof(p, y + 1.379, 2.589, 2.061, 0.575, 0.601)
  }
}

export function riverDoor(p) {
  for (const d of sides) {
    const x = d * 0.239
    box(p, '#a3422a', x, 1.127, 1.709, 0.473, 1.762, 0.064, 0.018)
    box(p, timber, x, 0.638, 1.758, 0.36, 0.528, 0.049, 0.023)
    box(p, wood, x, 0.644, 1.784, 0.292, 0.443, 0.043, 0.014)
    lattice(group(p, x, 1.525, 1.762).setScale(0.699, 0.749, 0.61), 0.458, 1.017)
    ring(p, gold, d * 0.113, 1.004, 1.814, 0.068, 0.015)
    ball(p, gold, d * 0.113, 1.071, 1.819, 0.037)
  }
}
// Each course is a flared shingle with a rolled, scalloped lower lip.
// The dome is elliptical over the hall, circular on the two projecting bays.
function petalRoof(parent, y, r, depth, h, tower = false) {
  const roof = group(parent, 0, y, 0).setScale(r, h, depth)
  lathe(
    roof,
    wine,
    0,
    0,
    0,
    [
      [0, -0.053],
      [0.917, -0.053],
      [0.992, -0.006],
      [0.977, 0.037],
      [0, 0.111],
    ],
    40,
  )
  const rings = tower ? 4 : 6
  for (let j = 0; j < rings; j++) {
    const t = j / rings,
      next = (j + 1) / rings,
      n = (tower ? 12 : 24) * 6
    const radius = (v) => Math.pow(1 - v, tower ? 1.39 : 0.82)
    const a = radius(t),
      b = radius(next)
    const profile = [
      [a - 0.066, t - 0.017],
      [a, t - 0.038],
      [a + 0.016, t],
      [a - 0.012, t + 0.041],
      [b, next + 0.003],
    ]
    const points = [],
      idx = [],
      uv = []
    for (let i = 0; i <= n; i++) {
      const theta = (i / n) * tau
      const k = 0.5 + 0.5 * Math.cos(theta * (n / 6) + j * Math.PI)
      for (let m = 0; m < profile.length; m++) {
        const [rho, z] = profile[m],
          lip = m === 4 ? 0 : 1
        const rad = rho + 0.026 * k * lip
        points.push(rad * Math.sin(theta), z - 0.04 * k * lip, rad * Math.cos(theta))
        uv.push(i / n, m / 4)
        if (i < n && m < 4) {
          const q = i * 5 + m
          idx.push(q, q + 5, q + 1, q + 5, q + 6, q + 1)
        }
      }
    }
    const mesh = { positions: new Float32Array(points), uvs: new Float32Array(uv), indices: new Uint16Array(idx) }
    computeVertexNormals(mesh)
    shape(
      roof,
      mesh,
      (tower
        ? ['#a93861', '#bd4366', rose, '#eb7180']
        : ['#b93e63', rose, '#d55275', '#df6080', '#eb7787', blush])[j],
    )
  }
  cyl(parent, gold, 0, y + h, 0, 0.059, 0.312, 0.022)
  ball(parent, gold, 0, y + h + 0.146, 0, 0.078)
}

function rosette(p, y, z, r) {
  disk(p, wine, 0, y, z, r + 0.083, 0.165)
  disk(p, ivory, 0, y, z + 0.074, r + 0.042, 0.102)
  glass(disk(p, '#65adba', 0, y, z + 0.132, r))
  for (let i = 0; i < 6; i++) {
    const petal = group(p, 0, y, z + 0.159).setRotation(0, 0, (tau * i) / 6)
    ring(petal, ivory, 0, r * 0.596, 0, r * 0.303, 0.019, 14).scale.y = 1.278
  }
  disk(p, gold, 0, y, z + 0.167, r * 0.213)
}

function bowWindow(p, d, y, tall) {
  const bay = group(p, d * 1.476, 0, 0.718)
  lathe(
    bay,
    '#ffe2cd',
    0,
    0,
    0,
    [
      [0, 0.021],
      [0.654, 0.031],
      [0.655, y],
      [0, y],
    ],
    28,
  )
  for (const h of [0.214, y - 0.107]) {
    cyl(bay, ivory, 0, h, 0, 0.706, 0.152, 0.709, 28)
    cyl(bay, '#d9897f', 0, h - 0.088, 0, 0.713, 0.052, 0.713, 28)
  }
  for (const a of [0, d * 1.305]) {
    const side = group(bay).setRotation(0, a, 0)
    archWindow(side, 0, 0.709, 0.641, 0.544, 1.027)
    const planter = group(side, 0, 0.574, 0.802)
    box(planter, '#64a69c', 0, 0, 0, 0.754, 0.236, 0.276, 0.042)
    box(planter, '#8dc4ac', 0, 0.106, 0.015, 0.794, 0.074, 0.302, 0.021)
    for (let m = -2; m <= 2; m++) {
      leafPair(planter, 0.148 * m, 0.156, 0.062, 0.821)
      if (m % 2 === 0) bloom(planter, 0.14 * m, 0.217, 0.124, m ? rose : ivory, 0.702, 6)
    }
    if (tall) archWindow(side, 0, y - 1.169, 0.643, 0.482, 0.863)
  }
  if (tall) {
    cyl(bay, wine, 0, 2.166, 0, 0.702, 0.112, 0.726, 28)
    cyl(bay, ivory, 0, 2.249, 0, 0.738, 0.107, 0.723, 28)
  }
  petalRoof(bay, y, 0.827, 0.825, tall ? 1.203 : 0.722, true)
}

function roseBalcony(p) {
  const balcony = group(p, 0, 2.458, 1.486)
  box(balcony, wine, 0, 0, 0, 2.221, 0.145, 0.894, 0.113)
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.202
    rod(balcony, ivory, [x, 0, 0.362], [x, 0.495, 0.362], 0.036)
    if (i % 5 === 0) ball(balcony, gold, x, 0.563, 0.362, 0.068)
  }
  for (const y of [0.109, 0.497]) box(balcony, ivory, 0, y, 0.362, 2.171, 0.066, 0.091, 0.026)
  for (const d of sides) box(balcony, ivory, d * 1.019, 0.497, 0.081, 0.081, 0.071, 0.611, 0.029)
}

export function roseHouse(p, level) {
  const y = [2.487, 2.696, 2.859, 3.026, 3.514, 4.206][level]
  const radius = level < 2 ? 1.982 : 1.846
  const hall = group(p).setScale(radius, 1, 1.49)
  lathe(
    hall,
    '#fff0d5',
    0,
    0,
    0,
    [
      [0, 0.014],
      [1, 0.014],
      [1, y],
      [0, y],
    ],
    48,
  )
  for (const [a, b, c] of [
    [0.173, 0.335, '#cf7868'],
    [0.372, 0.093, ivory],
    [y - 0.157, 0.112, blush],
    [y - 0.081, 0.084, wine],
  ])
    cyl(hall, c, 0, a, 0, 1.024, b, 1.024, 48)
  petalRoof(p, y, radius + 0.222, 1.707, level > 3 ? 1.285 : 1.541)
  for (const d of sides) {
    const hasBay = level >= 3 || (level === 2 && d === -1)
    const flank = group(p).setRotation(0, d * 1.48, 0)
    archWindow(flank, 0, 0.697, radius - 0.023, 0.692, 1.15)
    if (hasBay) {
      const tall = level === 5 || (level === 4 && d === -1)
      bowWindow(p, d, tall ? y + 0.108 : 2.165, tall)
    } else {
      const window = group(p, d * 1.304, 0, 1.137).setRotation(0, d * 0.536, 0)
      archWindow(window, 0, 0.718, 0.011, 0.691, 1.138)
      for (const a of sides) {
        const shutter = group(window, a * 0.532, 1.191, -0.023).setRotation(0, a * 0.182, 0)
        box(shutter, '#388d8b', 0, 0, 0, 0.225, 0.923, 0.094, 0.052)
        for (let i = -3; i <= 3; i++) box(shutter, '#72b5a1', 0, i * 0.11, 0.051, 0.178, 0.074, 0.055, 0.014)
      }
      if (level > 0) {
        box(window, '#a75049', 0, 0.493, 0.071, 0.883, 0.27, 0.308, 0.048)
        for (let k = -2; k <= 2; k++) {
          leafPair(window, k * 0.174, 0.676, 0.096, 0.944)
          bloom(window, k * 0.174, 0.733, 0.137, k % 2 ? rose : blush, 0.727, 6)
        }
      }
    }
  }
  if (level > 0) {
    const high = level >= 4
    const atticY = high ? y - 0.801 : y + 0.384
    if (!high) {
      arch(p, '#ffebcb', 0, y - 0.146, 1.397, 1.051, 1.02, 0.52)
      arch(p, wine, 0, y - 0.038, 1.361, 1.154, 1.014, 0.461)
    }
    if (level === 5) {
      for (const d of sides) archWindow(p, d * 0.403, 2.622, 1.468, 0.547, 1.267)
      roseBalcony(p)
    } else rosette(p, atticY, high ? 1.48 : 1.663, 0.34)
  }
  // Recessed door, ivory moulding and a rose climbing up the round reveal.
  arch(p, wine, 0, 0.108, 1.467, 1.505, 2.163, 0.241)
  arch(p, ivory, 0, 0.16, 1.581, 1.318, 2.041, 0.126)
  arch(p, '#4c283b', 0, 0.221, 1.642, 1.041, 1.849, 0.07)
  for (const d of sides) {
    for (let i = 0; i < 10; i++) {
      const a = Math.max(0, i - 3) * 0.245
      const x = d * 0.717 * Math.cos(a),
        h = 1.539 + 0.702 * Math.sin(a) + Math.min(0, i - 3) * 0.206
      ball(p, i % 2 ? '#418761' : '#6ca24c', x, h, 1.674, 0.121, 0.151, 0.117, 8).rotation.z = d * a
      if (i % 2 === 1) bloom(p, x, h, 1.768, i % 4 === 1 ? rose : blush, 1.014, 6)
    }
  }
  for (let i = 0; i < 2; i++)
    box(
      p,
      i ? ivory : '#d58d73',
      0,
      0.068 + i * 0.123,
      1.807 - i * 0.084,
      1.694 - 0.292 * i,
      0.139,
      0.705 - 0.129 * i,
      0.079,
    )
}

export function roseDoor(p) {
  arch(p, '#58a8a1', 0, 0.249, 1.706, 0.951, 1.772, 0.068)
  arch(p, '#418983', 0, 0.357, 1.749, 0.744, 1.491, 0.028)
  arch(p, '#83c2af', 0, 0.402, 1.773, 0.634, 1.398, 0.028)
  rosette(p, 1.509, 1.773, 0.232)
  box(p, wine, 0, 0.922, 1.798, 0.329, 0.109, 0.047, 0.031)
  box(p, gold, 0, 0.951, 1.824, 0.346, 0.067, 0.039, 0.014)
  disk(p, wine, 0.341, 0.803, 1.82, 0.081)
  ball(p, gold, 0.341, 0.804, 1.89, 0.074)
}
