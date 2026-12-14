import { group, ball, lathe, rod, cyl, box, PI, tau, turn, shape } from './shapes.js'
import { sphereGeom, tintHex } from './geometry.js'
import { rand, isTree } from '../game/catalog.js'
import { seasonColors } from './seasons.js'

const bark = '#996038',
  leaf = '#47974c',
  green = '#81bb3f',
  honey = '#ffaf25',
  cream = '#fff7d9'
const petals = { daisy: '#fffbed', tulip: '#ff6165', sunflower: '#ffcd35', poppy: '#ff8d47', hydrangea: '#b096ee' }
export function bloom(p, x, y, z, color, scale = 1, count = 7, core = honey, angle = -0.66) {
  const g = group(p, x, y, z).setRotation(angle, 0.12, 0.3).setScale(scale)
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count
    ball(g, color, 0.078 * Math.sin(a), 0.078 * Math.cos(a), 0, 0.043, 0.076, 0.031, 7).rotation.z = -a
  }
  ball(g, core, 0, 0, 0.026, 0.064, 0.064, 0.037, 8)
}
export function leafPair(p, x, y, z, s = 1) {
  for (const dir of [-1, 1])
    ball(
      p,
      dir === 1 ? leaf : green,
      x + dir * 0.076 * s,
      y,
      z - dir * 0.009,
      0.112 * s,
      0.044 * s,
      0.058 * s,
      7,
    ).rotation.z = 0.58 * dir
}
function flowers(p, id) {
  const sun = id === 'sunflower',
    rose = id === 'tulip'
  for (const [x, z, h] of [
    [-0.21, 0.082, 0.36],
    [0.08, -0.155, 0.469],
    [0.204, 0.173, 0.31],
  ]) {
    const y = h * (sun ? 1.54 : rose ? 1.16 : 0.83)
    rod(p, leaf, [x, 0, z], [x, y, z], 0.019, 0.016, 6)
    leafPair(p, x, y * 0.43, z, 1.13)
    if (rose) {
      ball(p, petals[id], x, y, z, 0.104, 0.129, 0.102)
      for (let i = 0; i < 3; i++)
        ball(
          p,
          i === 0 ? '#ff9294' : '#ff5064',
          x + 0.062 * Math.sin(i * 2.09),
          y + 0.036,
          z + 0.061 * Math.cos(i * 2.09),
          0.062,
          0.117,
          0.064,
          7,
        )
    } else
      bloom(p, x, y, z, petals[id], sun ? 1.32 : 0.88, sun ? 10 : 7, sun ? '#994827' : honey, sun ? -0.45 : -0.8)
  }
}
function bush(p, id, colors) {
  const random = rand(34781)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = i === 0 ? 0 : 0.29
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r
    ball(p, colors[i % 3], x, i === 0 ? 0.35 : 0.231, z, 0.302, 0.259, 0.32)
  }
  for (let i = 0; i < 25; i++) {
    const a = 2.4 * i,
      t = random() * 1.3 + 0.13
    const x = Math.cos(a) * 0.56 * Math.sin(t),
      z = Math.sin(a) * 0.56 * Math.sin(t)
    const y = 0.182 + 0.397 * Math.cos(t)
    ball(p, i % 2 ? colors[3] : colors[4], x, y, z, 0.111, 0.053, 0.068, 7).setRotation(-z, -a, x * -0.7)
  }
  if (id === 'hydrangea')
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4
      bloom(
        p,
        Math.sin(a) * 0.36,
        0.499 + Math.cos(a * 2) * 0.066,
        Math.cos(a) * 0.36,
        i % 2 ? '#bbaaf8' : '#9a9af2',
        1.12,
        5,
        '#fff8da',
        -1,
      )
    }
}
export function fruitModel(p, id, x, y, z, s = 1) {
  const g = group(p, x, y, z).setScale(s)
  const c = { apple: '#ef4035', orange: '#ff9826', peach: '#ff9182' }[id]
  ball(g, c, 0, 0, 0, 0.186, 0.184, 0.18, 14)
  if (id !== 'orange') for (const v of [-1, 1]) ball(g, c, 0.056 * v, 0.044, 0, 0.136, 0.144, 0.156, 10)
  rod(g, bark, [0, 0.129, 0], [0.036, 0.259, 0.005], 0.021, 0.017)
  ball(g, '#387a3d', 0.106, 0.222, 0, 0.109, 0.039, 0.061).rotation.z = 0.45
  ball(g, '#fff0bb', -0.08, 0.106, 0.124, 0.035, 0.043, 0.017, 8).setRotation(-0.45, -0.21, -0.41)
}
// A wavy lathed profile gives the crowns a rounded, scalloped outline.
function crown(p, color, y, r, h, seed, pine = false) {
  const m = lathe(
    p,
    color,
    0,
    y,
    0,
    pine
      ? [
          [0, -0.05],
          [r * 0.84, -0.05],
          [r, 0.056],
          [r * 0.96, 0.14],
          [r * 0.74, h * 0.37],
          [r * 0.53, h * 0.64],
          [r * 0.21, h * 0.95],
          [0, h],
        ]
      : [
          [0, -h * 0.43],
          [r * 0.69, -h * 0.43],
          [r * 0.93, -h * 0.28],
          [r, -h * 0.035],
          [r * 0.957, h * 0.191],
          [r * 0.8, h * 0.39],
          [r * 0.55, h * 0.53],
          [0, h * 0.594],
        ],
    40,
  )
  const pos = m.geom.positions,
    colors = m.geom.colors
  for (let i = 0; i < pos.length; i += 3) {
    const a = Math.atan2(pos[i], pos[i + 2])
    const s = Math.sin(a * 10 + seed) + 0.36 * Math.sin(5 * a)
    const radial = Math.hypot(pos[i], pos[i + 2]) / r
    pos[i] *= 1 + 0.045 * s
    pos[i + 2] *= 1 + 0.045 * s
    pos[i + 1] -= 0.058 * s * radial
    const k = Math.min(1.19, (pine ? 0.88 : 0.925) + (pos[i + 1] / h) * 0.66 + s * 0.037)
    const j = (i / 3) * 4
    colors[j] *= k
    colors[j + 1] *= k
    colors[j + 2] *= k
  }
  if (!pine) return
  const random = rand(seed)
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + seed,
      t = random() * 0.32
    const d = r * (0.93 - t * 0.85) + 0.02
    const g = group(p, Math.sin(a) * d, y + t * h, Math.cos(a) * d).setRotation(0, a, 0)
    const c = i % 3 === 0 ? tintHex(color, 0.22) : tintHex(color, 0.089)
    ball(g, c, 0, 0, 0, 0.104, 0.051, 0.043, 7).setRotation(-0.24, 0, (i % 2 ? 1 : -1) * 0.53)
  }
}
function trunk(p) {
  lathe(
    p,
    bark,
    0,
    0,
    0,
    [
      [0.365, 0],
      [0.293, 0.18],
      [0.23, 0.65],
      [0.218, 1.11],
      [0.15, 1.7],
      [0, 1.8],
    ],
    12,
  )
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    rod(p, bark, [Math.cos(a) * 0.392, 0.034, Math.sin(a) * 0.392], [0, 0.62, 0], 0.11, 0.136)
  }
  for (const d of [-1, 1]) {
    rod(p, bark, [0, 0.715, 0], [0.69 * d, 1.469, 0.07], 0.162, 0.106)
    ball(p, '#78452e', d * 0.114, 0.53 + d * 0.17, 0.202, 0.028, 0.117, 0.014, 7)
  }
}
function foliage(p, id, bare, season) {
  const shade = seasonColors[season][id]
  if (id === 'pine') {
    for (let i = 0; i < 3; i++)
      crown(p, shade[i], 0.93 + i * 0.69, 1.02 - i * 0.143, 1.48, i + 1, true)
    return
  }
  crown(p, shade[0], 1.59, 1.169, 1.18, 137)
  crown(p, shade[1], 2.19, 1.07, 1.235, 256)
  crown(p, shade[2], 2.781, 0.79, 1.113, 325)
  if (season === '春' && id !== 'orange') {
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4
      const g = group(p).setRotation(0, a, 0)
      const top = i % 2 === 0
      bloom(g, 0, top ? 3.05 : 2.34, top ? 0.72 : 1.06, i % 3 ? '#fff7ee' : '#ffcad4', 0.78, 5)
    }
  }
  if (!bare)
    for (const [a, y, r] of [
      [-0.68, 1.69, 1.172],
      [0.54, 1.85, 1.16],
      [0.02, 2.46, 1.014],
      [1.67, 2.23, 1.08],
      [-1.97, 2.07, 1.06],
      [2.77, 1.712, 1.17],
      [3.48, 2.54, 0.96],
    ]) {
      fruitModel(p, id, Math.sin(a) * r, y, Math.cos(a) * r)
    }
}
export function stones(p) {
  const random = rand(323)
  for (const [x, z, s] of [
    [0, -0.083, 0.465],
    [0.286, 0.157, 0.249],
    [-0.278, 0.21, 0.18],
  ]) {
    const g = sphereGeom(1, 8, 5),
      v = g.positions
    for (let i = 0; i < v.length; i += 3) {
      v[i + 1] = Math.min(0.72, v[i + 1]) + v[i] * 0.138 + random() * 0.054
      v[i] *= 1 + 0.09 * Math.sin(v[i + 1] * 5)
    }
    shape(p, g, '#9faaa9', x, s * 0.32, z).setScale(s, s * 1.19, s * 0.96)
  }
}
function crops(p, id) {
  if (id === 'pumpkin') {
    for (let i = 0; i < 8; i++)
      ball(
        p,
        '#ff9129',
        0.177 * Math.sin((i * PI) / 4),
        0.207,
        0.177 * Math.cos((i * PI) / 4),
        0.148,
        0.204,
        0.148,
      )
    cyl(p, leaf, 0, 0.424, 0, 0.062, 0.155, 0.037)
    leafPair(p, 0, 0.456, 0, 1.5)
  } else
    for (const x of [-0.216, 0.028, 0.238])
      for (const z of [-0.185, 0.16]) {
        if (id === 'wheat') {
          cyl(p, '#bf8b32', x, 0.249, z, 0.021, 0.5)
          for (let i = 0; i < 5; i++)
            ball(
              p,
              '#ffcd47',
              x + (i % 2 ? -0.034 : 0.034),
              0.407 + i * 0.062,
              z,
              0.057,
              0.109,
              0.056,
              7,
            ).rotation.z = (i % 2 ? 1 : -1) * 0.39
        } else {
          ball(p, '#ff752c', x, 0.039, z, 0.119, 0.096, 0.119)
          leafPair(p, x, 0.188, z)
        }
      }
}
export function nature(p, o, season = '春') {
  const { id } = o
  if (o.ready) {
    ball(p, o.wet ? '#684732' : '#a16b43', 0, 0.013, 0, 0.31, 0.071, 0.283)
    rod(p, leaf, [0, 0.05, 0], [0, 0.286, 0], 0.025)
    leafPair(p, 0, 0.245, 0, 1.27)
    if (o.wet) ball(p, '#6addeb', 0.114, 0.319, 0.043, 0.038, 0.046, 0.038)
  } else if (isTree(o)) {
    trunk(p)
    foliage(p, id, o.refill, season)
  } else if (id === 'bush' || id === 'hydrangea') bush(p, id, seasonColors[season].bush)
  else if (petals[id]) flowers(p, id)
  else if (['wheat', 'pumpkin', 'carrot'].includes(id)) crops(p, id)
  else if (id === 'stump') {
    cyl(p, bark, 0, 0.171, 0, 0.367, 0.342, 0.295)
    cyl(p, '#ffca7b', 0, 0.348, 0, 0.258, 0.023)
    for (const r of [0.085, 0.181]) ringForStump(p, r)
  } else if (id === 'mushroom') {
    for (const [x, z, s] of [
      [-0.12, 0, 0.7],
      [0.102, -0.06, 1],
    ]) {
      const g = group(p, x, 0, z).setScale(s)
      cyl(g, cream, 0, 0.127, 0, 0.064, 0.248, 0.05)
      ball(g, '#e7553d', 0, 0.241, 0, 0.163, 0.127, 0.163)
      for (let i = 0; i < 4; i++)
        ball(g, cream, Math.sin(i * 1.57) * 0.087, 0.338, Math.cos(i * 1.57) * 0.087, 0.036, 0.02, 0.036, 7)
    }
  } else if (id === 'rocks') stones(p)
  else if (id === 'hole') {
    ball(p, '#935b36', 0, 0.026, 0, 0.396, 0.078, 0.383)
    ball(p, '#53352a', 0, 0.074, 0, 0.3, 0.039, 0.288)
  }
}
function ringForStump(p, r) {
  cyl(p, '#ca844a', 0, 0.362 - r * 0.013, 0, r, 0.006)
  cyl(p, '#f4bf77', 0, 0.363 - r * 0.013, 0, r - 0.013, 0.006)
}
export function butterfly(p, i) {
  const c = ['#ffbd21', '#51beff', '#ff70a3'][i]
  for (const s of [-1, 1]) {
    const g = group(p).setRotation(0, 0, s * 0.57)
    for (const [x, z, r] of [
      [0.14, -0.07, 0.131],
      [0.094, 0.099, 0.084],
    ]) {
      ball(g, '#593949', s * x, 0, z, r, 0.026, r * 1.12)
      ball(g, c, s * x, 0.009, z, r * 0.834, 0.028, r * 0.94)
      ball(g, '#ffefb5', s * (x + 0.047), 0.034, z, 0.029, 0.016, 0.034, 7)
    }
  }
  ball(p, '#563a2d', 0, 0, 0, 0.029, 0.03, 0.147)
}
