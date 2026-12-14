import { box, ball, group, cyl, rod, ring, turn, tau } from './shapes.js'
const slate = '#394956',
  ridge = '#647786',
  stone = '#b0b4a7',
  wood = '#a33c28',
  gold = '#f7b946',
  lime = '#f6f2db'
export function silkLamp(p, x, y, z, scale = 1) {
  const g = group(p, x, y, z).setScale(scale, scale, scale)
  ball(g, '#e8422b', 0, 0, 0, 0.17, 0.19, 0.17, 14).material = 'lit'
  for (const d of [-1, 1]) cyl(g, gold, 0, d * 0.175, 0, 0.087, 0.055)
  cyl(g, wood, 0, -0.27, 0, 0.05, 0.14, 0.023)
  cyl(g, gold, 0, 0.252, 0, 0.014, 0.126)
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    ball(g, '#fa5c30', Math.cos(a) * 0.097, 0, Math.sin(a) * 0.097, 0.079, 0.164, 0.079)
  }
}
// The roof corners sweep up along a quadratic arc, shared by the wall and eaves.
export function eaves(p, y, w, depth) {
  for (let i = -5; i <= 5; i++) {
    const x = (w * i) / 11,
      h = y + 0.139 * (i / 5) ** 4
    const g = group(p, x, h, 0).setRotation(0, 0, Math.sign(i) * 0.27 * (i / 5) ** 6)
    box(g, slate, 0, 0, 0, w / 11 + 0.025, 0.094, depth)
    cyl(g, ridge, 0, 0.045, 0, 0.044, depth + 0.031, 0.044, 8).rotation.x = turn
    cyl(g, slate, 0, 0.086, 0, 0.056, w / 11 + 0.04).rotation.z = turn
  }
}
export function waterLilies(p, flower) {
  for (const [x, z, r, c] of [
    [0, 0, 0.168, '#81b443'],
    [-0.203, 0.102, 0.117, '#a6cf48'],
    [0.183, -0.074, 0.108, '#538f40'],
    [0.201, 0.096, 0.062, '#9abf42'],
  ]) {
    cyl(p, c, x, 0.005 + r * 0.064, z, r, 0.013, r, 16)
    rod(p, '#c0db67', [x, 0.024, z], [x + r * 0.72, 0.025, z + 0.018], 0.007, 0.004)
  }
  if (!flower) return
  for (let i = 0; i < 8; i++) {
    const g = group(p, 0, 0.047, 0).setRotation(0, (i * tau) / 8, 0)
    ball(g, i % 2 ? '#ffadc2' : '#ffefdd', 0.05, 0.025, 0, 0.065, 0.021, 0.029, 8).rotation.z = 0.55
  }
  ball(p, gold, 0, 0.087, 0, 0.038)
}
function gardenRoof(p) {
  for (let j = 0; j < 8; j++) {
    const k = j / 8,
      w = 2.35 * (1 - 0.85 * k),
      y = 1.75 + 0.747 * k * k + 0.16 * k
    box(p, j % 2 ? slate : '#475e6c', 0, y, 0, w, 0.119 + 0.14 * k, w, 0.05)
    for (const d of [-1, 1])
      for (const m of [-1, 1]) {
        const a = 0.495 * w,
          b = a - 0.124
        rod(
          p,
          ridge,
          [a * d, y + 0.076 + 0.255 * (1 - k) ** 8, m * a],
          [b * d, y + 0.126 + 0.152 * (1 - k) ** 8, b * m],
          0.062,
        )
      }
  }
  for (const d of [-1, 1]) {
    eaves(group(p, 0, 0, d * 1.117), 1.744, 2.356, 0.147)
    eaves(group(p, d * 1.117, 0, 0).setRotation(0, turn, 0), 1.744, 2.356, 0.147)
  }
  cyl(p, slate, 0, 2.612, 0, 0.31, 0.338, 0.055)
  ball(p, gold, 0, 2.814, 0, 0.089)
}
export function gardenModel(p, id) {
  if (id === 'pavilion') {
    box(p, stone, 0, 0.112, 0, 1.985, 0.245, 1.985, 0.061)
    box(p, '#d0cbbb', 0, 0.213, 0, 2.072, 0.1, 2.072, 0.022)
    for (const x of [-0.79, 0.79])
      for (const z of [-0.79, 0.79]) {
        cyl(p, wood, x, 0.954, z, 0.093, 1.55)
        cyl(p, stone, x, 0.356, z, 0.139, 0.227, 0.11)
        for (const y of [0.512, 1.45]) cyl(p, gold, x, y, z, 0.099, 0.047)
        if (z > 0) silkLamp(p, x * 0.82, 1.382, 1.019, 0.85)
      }
    for (let i = 1; i < 4; i++) {
      const g = group(p).setRotation(0, turn * i, 0)
      for (const y of [0.36, 0.69, 1.603]) box(g, wood, 0, y, 0.791, 1.66, 0.089, 0.102, 0.022)
      for (let j = -3; j <= 3; j++) box(g, wood, 0.19 * j, 0.51, 0.791, 0.048, 0.319, 0.044)
    }
    gardenRoof(p)
  } else if (id === 'gardenWall' || id === 'moonGate') {
    const gate = id === 'moonGate',
      r = gate ? 0.779 : 0.462,
      cy = gate ? 0.823 : 0.992
    // Fill the wall up to the rim. The central opening remains transparent.
    for (let i = -20; i <= 20; i++) {
      const x = (i * 2) / 41,
        dy = Math.sqrt(Math.max(0, r * r - x * x))
      box(p, lime, x, (1.81 + cy + dy) / 2, 0, 2 / 41 + 0.001, 1.81 - cy - dy, 0.204)
      box(p, lime, x, (cy - dy) / 2, 0, 2 / 41 + 0.001, cy - dy, 0.204)
    }
    if (!gate) {
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.145,
          l = 2 * Math.sqrt(r * r - a * a)
        box(p, wood, a, cy, 0, 0.035, l, 0.044)
        box(p, wood, 0, cy + a, 0, l, 0.035, 0.044)
      }
    }
    for (const d of [-1, 1]) ring(p, slate, 0, cy, 0.082 * d, r, 0.073, 40)
    box(p, ridge, 0, 0.078, 0, 2, 0.158, 0.29)
    eaves(p, 1.823, 2.04, 0.405)
  } else if (id === 'bamboo') {
    for (let i = 0; i < 6; i++) {
      const g = group(p, Math.sin(i * 7) * 0.256, 0, Math.cos(i * 3) * 0.211).setRotation(
        0.084 * Math.cos(i),
        i * 3,
        0.103 * Math.sin(i),
      )
      for (let j = 0; j < 5 + (i % 3); j++) {
        cyl(g, i % 2 ? '#7cad46' : '#529343', 0, 0.18 + j * 0.358, 0, 0.041, 0.365, 0.039, 8)
        cyl(g, '#bbcb60', 0, 0.357 * (j + 1), 0, 0.045, 0.029, 0.045, 8)
        if (j < 2) continue
        const b = group(g, 0, 0.357 * j, 0).setRotation(0, j * 2.38, 0)
        rod(b, '#589b41', [0, 0, 0], [0.285, 0.214, 0], 0.016, 0.008)
        for (let k = -1; k <= 1; k++)
          ball(b, k ? '#87be38' : '#468844', 0.33, 0.196, 0.088 * k, 0.195, 0.023, 0.051, 7).setRotation(
            0,
            -0.58 * k,
            -0.32 + 0.2 * k,
          )
      }
    }
  } else if (id === 'rockery') {
    for (const [x, y, z, r, h] of [
      [0, 0.146, 0, 0.468, 0.227],
      [-0.224, 0.484, 0, 0.172, 0.416],
      [0.21, 0.377, 0.036, 0.155, 0.298],
      [0.06, 0.714, 0, 0.227, 0.106],
      [-0.089, 0.986, -0.036, 0.187, 0.369],
      [0.102, 1.217, -0.042, 0.176, 0.188],
    ]) {
      ball(p, y > 0.7 ? '#8d9e9b' : '#657d80', x, y, z, r, h, r * 0.746, 7).rotation.z = -0.27
      ball(p, '#8cad43', x, y + h * 0.87, z, r * 0.74, 0.045, r * 0.59, 7)
    }
  } else if (id === 'lotusBowl') {
    cyl(p, '#366a73', 0, 0.238, 0, 0.246, 0.475, 0.442, 24)
    ring(p, '#82b8a9', 0, 0.465, 0, 0.444, 0.036).rotation.x = turn
    cyl(p, '#53c4b2', 0, 0.447, 0, 0.429, 0.019)
    waterLilies(group(p, 0, 0.465, 0), true)
    rod(p, '#579d41', [-0.12, 0.45, 0], [-0.2, 0.741, -0.094], 0.018)
    cyl(p, '#9bc551', -0.206, 0.751, -0.1, 0.169, 0.021).rotation.z = 0.436
  } else if (id === 'stoneLantern') {
    for (const [y, r, h, t] of [
      [0.094, 0.311, 0.188, 0.245],
      [0.409, 0.134, 0.503, 0.108],
      [0.684, 0.154, 0.135, 0.301],
      [0.786, 0.316, 0.087, 0.314],
      [1.186, 0.408, 0.217, 0.116],
    ])
      cyl(p, stone, 0, y, 0, r, h, t, 8)
    box(p, '#ffe687', 0, 0.958, 0, 0.282, 0.32, 0.282).material = 'lit'
    for (const x of [-0.152, 0.152])
      for (const z of [-0.152, 0.152]) box(p, ridge, x, 0.958, z, 0.033, 0.355, 0.033)
    ball(p, stone, 0, 1.359, 0, 0.099, 0.126, 0.099)
  } else if (id === 'redLantern') {
    cyl(p, stone, -0.263, 0.131, 0, 0.192, 0.262, 0.131)
    cyl(p, wood, -0.263, 0.925, 0, 0.061, 1.646)
    box(p, wood, 0, 1.618, 0, 0.91, 0.076, 0.084, 0.016)
    rod(p, wood, [-0.264, 1.273, 0], [0.018, 1.598, 0], 0.031)
    silkLamp(p, 0.192, 1.168, 0, 1.411)
  }
}
