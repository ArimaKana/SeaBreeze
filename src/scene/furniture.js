import { group, box, ball, cyl, rod, ring, turn, tau } from './shapes.js'
import { tintHex } from './geometry.js'
import { fruitModel } from './nature.js'
import { bow } from './tailoring.js'
import { cabin, cabinModel } from './cabin.js'
import { teahouse, teahouseModel } from './teahouse.js'
import { rose, roseModel } from './rose.js'
import { starry, starryModel } from './starry.js'
import { camp, campModel } from './camp.js'
import { sweet, sweetModel } from './sweet.js'
import { greenhouse, greenhouseModel } from './greenhouse.js'
import { hearth, hearthModel } from './hearth.js'

// Themed sets live in their own files; the original set follows below.
const themed = [
  [cabin, cabinModel],
  [teahouse, teahouseModel],
  [rose, roseModel],
  [starry, starryModel],
  [camp, campModel],
  [sweet, sweetModel],
  [greenhouse, greenhouseModel],
  [hearth, hearthModel],
]

const oak = '#d78c48',
  dark = '#995634',
  wood = '#edb875',
  white = '#fff3d5',
  blue = '#498d9d',
  mint = '#77caaa',
  coral = '#ed785a',
  slate = '#3d5055',
  gold = '#ffbd3d',
  pink = '#ffafa4',
  glass = '#92d8e3',
  cream = '#fffbed',
  leaf = '#5fae5a'
const sides = [-1, 1]
function feet(p, w, d, h, c = dark) {
  for (const i of sides)
    for (const j of sides) box(p, c, i * (w * 0.5 - 0.093), h * 0.5, j * (d * 0.5 - 0.093), 0.091, h, 0.091, 0.021)
}
function drawers(p, w, h, n, c = wood) {
  for (let j = 0; j < n; j++) {
    const y = 0.139 + ((j + 0.5) * (h - 0.213)) / n
    box(p, c, 0, y, 0.351, w - 0.095, (h - 0.213) / n - 0.032, 0.061, 0.02)
    ball(p, dark, 0, y, 0.403, 0.044, 0.039, 0.046)
  }
}
function cabinet(p, w, h, n = 0, c = oak) {
  feet(p, w, 0.68, 0.191)
  box(p, c, 0, 0.075 + h / 2, 0, w, h - 0.143, 0.681, 0.035)
  box(p, wood, 0, h, 0, w + 0.052, 0.091, 0.728, 0.023)
  if (n) drawers(p, w, h, n)
}
function mirror(p, y, z, r) {
  cyl(p, glass, 0, y, z, r, 0.059, r, 26).rotation.x = turn
  ring(p, oak, 0, y, z + 0.032, r, 0.044)
}
function plants(p, large) {
  const g = group(p).setScale(large ? 1.19 : 0.865)
  cyl(g, '#c2582f', 0, 0.02, 0, 0.25, 0.04, 0.285, 20)
  cyl(g, '#d7663c', 0, 0.196, 0, 0.206, 0.389, 0.279, 20)
  cyl(g, white, 0, 0.2, 0, 0.243, 0.05, 0.253, 20)
  cyl(g, '#ed8753', 0, 0.379, 0, 0.293, 0.091, 0.293, 20)
  cyl(g, '#643d2a', 0, 0.422, 0, 0.251, 0.031, 0.251, 20)
  if (large) cyl(g, dark, 0, 0.766, 0, 0.029, 0.836)
  for (let i = 0; i < 10; i++) {
    const angle = i * 2.399,
      y = large ? 0.48 + i * 0.083 : 0.398 + i * 0.032
    const v = group(g, 0, y, 0).setRotation(0, angle, 0)
    ball(v, ['#399058', '#87c045', '#54ac5c'][i % 3], 0.154, 0.113, 0, 0.236, 0.054, 0.121).rotation.z =
      0.32 + i * 0.068
  }
}
function faucet(p) {
  cyl(p, slate, 0, 0.987, -0.202, 0.028, 0.367)
  rod(p, slate, [0, 1.154, -0.202], [0, 1.154, 0.032], 0.031)
  cyl(p, slate, 0, 1.119, 0.029, 0.034, 0.083)
}
// A daisy facing the viewer.
function daisy(p, x, y, z, petals = white, s = 1) {
  const g = group(p, x, y, z).setScale(s)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    ball(g, petals, 0.034 * Math.sin(a), 0.034 * Math.cos(a), 0, 0.02, 0.033, 0.012, 8).rotation.z = -a
  }
  ball(g, gold, 0, 0, 0.008, 0.022, 0.022, 0.014, 8)
}
// A bud vase with one daisy, standing on y.
function vase(p, x, y, z, c = glass, petals = white, s = 1) {
  const g = group(p, x, y, z).setScale(s)
  cyl(g, c, 0, 0.06, 0, 0.05, 0.12, 0.03, 12)
  cyl(g, c, 0, 0.132, 0, 0.03, 0.03, 0.042, 12)
  rod(g, leaf, [0, 0.13, 0], [0.01, 0.27, 0.012], 0.008)
  ball(g, leaf, 0.035, 0.2, 0, 0.036, 0.012, 0.018, 8).rotation.z = 0.6
  daisy(g, 0.01, 0.285, 0.02, petals)
}
// A closed book lying flat on y, spine to the left, page block showing.
function book(p, x, y, z, w, h, d, c, yaw = 0) {
  const g = group(p, x, y + h / 2, z).setRotation(0, yaw, 0)
  box(g, c, 0, 0, 0, w, h, d, 0.006)
  box(g, cream, 0.011, 0, 0.006, w - 0.014, h - 0.016, d - 0.004, 0.003)
}
function mug(p, x, y, z, c = white) {
  cyl(p, c, x, y + 0.045, z, 0.036, 0.09, 0.044, 14)
  cyl(p, '#7a4a33', x, y + 0.089, z, 0.034, 0.006, 0.034, 14)
  ring(p, c, x + 0.05, y + 0.045, z, 0.022, 0.009, 12)
}
// A four-point sparkle lying flat.
function sparkle(p, c, x, y, z) {
  for (const a of [0.785, -0.785]) box(p, c, x, y, z, 0.1, 0.008, 0.026).rotation.y = a
}
// A cloud in low relief, facing +z.
function cloud(p, x, y, z) {
  ball(p, white, x - 0.13, y - 0.01, z, 0.095, 0.08, 0.02)
  ball(p, white, x, y + 0.03, z, 0.125, 0.11, 0.02)
  ball(p, white, x + 0.135, y - 0.015, z, 0.1, 0.08, 0.02)
  box(p, white, x, y - 0.05, z, 0.36, 0.07, 0.03, 0.014)
}
// One small piece per shelf row, in the gap left between the books.
function curio(p, i, x, y) {
  if (i === 0) {
    for (let k = 0; k < 3; k++)
      book(p, x, y + k * 0.05, 0.02, 0.2 - k * 0.015, 0.05, 0.3 - k * 0.02, [coral, blue, gold][k], (k - 1) * 0.12)
  } else if (i === 1) {
    cyl(p, coral, x, y + 0.05, 0.03, 0.055, 0.1, 0.075, 12)
    for (let k = 0; k < 5; k++) {
      const v = group(p, x, y + 0.11 + k * 0.02, 0.03).setRotation(0, k * 2.4, 0)
      ball(v, k % 2 ? '#87c045' : '#399058', 0.035, 0.05, 0, 0.028, 0.075, 0.02, 8).rotation.z = -0.45
    }
  } else if (i === 2) {
    cyl(p, gold, x, y + 0.015, 0.03, 0.06, 0.03, 0.04, 12)
    cyl(p, gold, x, y + 0.05, 0.03, 0.012, 0.05)
    ball(p, blue, x, y + 0.16, 0.03, 0.09, 0.09, 0.09, 14)
    ball(p, '#87c045', x - 0.035, y + 0.18, 0.085, 0.04, 0.035, 0.03, 8)
    ball(p, '#87c045', x + 0.045, y + 0.14, 0.08, 0.03, 0.04, 0.03, 8)
    ring(p, gold, x, y + 0.16, 0.03, 0.1, 0.008, 20).rotation.y = 0.5
  } else {
    const frame = group(p, x, y + 0.115, 0.07).setRotation(-0.14, 0, 0)
    box(frame, gold, 0, 0, 0, 0.17, 0.21, 0.024, 0.008)
    box(frame, cream, 0, 0, 0.01, 0.125, 0.165, 0.01, 0.003)
    ball(frame, coral, 0, 0.02, 0.016, 0.035, 0.035, 0.006, 8)
    box(frame, leaf, 0, -0.045, 0.016, 0.125, 0.05, 0.006)
  }
}
export function furnitureModel(p, id) {
  for (const [ids, model] of themed) if (ids.has(id)) return model(p, id)
  if (id === 'pot' || id === 'plantstand') plants(p, id === 'plantstand')
  if (id === 'sofa' || id === 'seat') {
    const sofa = id === 'sofa',
      w = sofa ? 1.861 : 0.953,
      c = sofa ? mint : coral,
      pad = sofa ? '#abe6bd' : pink,
      arm = (w - 0.168) / 2
    feet(p, w, 0.791, 0.188)
    box(p, c, 0, 0.288, 0, w, 0.272, 0.831, 0.102)
    box(p, c, 0, 0.679, -0.32, w, 0.806, 0.241, 0.117)
    // The sofa seat is two cushions meeting at a seam.
    for (const s of sofa ? sides : [0])
      box(
        p,
        pad,
        (s * (w - 0.246)) / 4,
        0.476,
        0.086,
        (w - 0.246) / (sofa ? 2 : 1) - (sofa ? 0.012 : 0),
        0.187,
        0.654,
        0.082,
      )
    for (const s of sides) {
      box(p, c, s * arm, 0.545, 0.052, 0.178, 0.45, 0.771, 0.085)
      if (!sofa) continue
      const pillow = group(p, s * 0.493, 0.742, -0.059).setRotation(-0.14, 0.169 * s, 0.21 * s)
      box(pillow, s > 0 ? gold : white, 0, 0, 0, 0.447, 0.429, 0.199, 0.09)
      ball(pillow, s > 0 ? '#f29a2e' : gold, 0, 0, 0.095, 0.04, 0.04, 0.022)
    }
    if (sofa) {
      // A folded throw over the right arm.
      box(p, cream, arm, 0.782, 0.13, 0.214, 0.024, 0.36, 0.01)
      box(p, cream, arm + 0.098, 0.655, 0.13, 0.024, 0.27, 0.36, 0.01)
      box(p, cream, arm - 0.098, 0.715, 0.13, 0.024, 0.15, 0.36, 0.01)
      for (const y of [0.565, 0.605]) box(p, coral, arm + 0.109, y, 0.13, 0.008, 0.018, 0.36)
    } else {
      const pillow = group(p, 0, 0.76, -0.13).setRotation(-0.22, 0, 0.12)
      ball(pillow, gold, 0, 0, 0, 0.19, 0.19, 0.085, 16)
      ball(pillow, '#f29a2e', 0, 0, 0.08, 0.04, 0.04, 0.022)
    }
  } else if (['lowtable', 'stool', 'fruitbowl', 'tea', 'cake'].includes(id)) {
    const h = id === 'lowtable' ? 0.458 : id === 'stool' ? 0.423 : 0.708,
      top = id === 'stool' ? 0.301 : 0.471
    cyl(p, dark, 0, h / 2, 0, 0.098, h)
    cyl(p, oak, 0, 0.065, 0, 0.29, 0.107, 0.256, 20)
    cyl(p, oak, 0, h - 0.062, 0, top - 0.09, 0.03, top - 0.05, 24)
    cyl(p, wood, 0, h, 0, top, 0.102, top, 28)
    if (id === 'lowtable') {
      cyl(p, cream, 0, h + 0.055, 0, 0.19, 0.008, 0.19, 20)
      for (let i = 0; i < 12; i++)
        ball(p, cream, Math.sin(i * 0.524) * 0.19, h + 0.055, Math.cos(i * 0.524) * 0.19, 0.03, 0.006, 0.03, 6)
      vase(p, -0.06, h + 0.059, -0.04, glass, white)
      book(p, 0.1, h + 0.059, 0.09, 0.22, 0.04, 0.16, coral, 0.35)
      book(p, 0.095, h + 0.099, 0.085, 0.19, 0.035, 0.14, blue, -0.15)
    } else if (id === 'stool') {
      cyl(p, coral, 0, h + 0.076, 0, 0.262, 0.056, 0.232, 20)
      ball(p, cream, 0, h + 0.104, 0, 0.04, 0.014, 0.04)
      ring(p, dark, 0, 0.2, 0, 0.2, 0.017).rotation.x = turn
      for (let i = 0; i < 3; i++)
        rod(p, dark, [0, 0.2, 0], [Math.sin(i * 2.094 + 0.5) * 0.2, 0.2, Math.cos(i * 2.094 + 0.5) * 0.2], 0.014)
    } else if (id === 'tea') {
      cyl(p, '#c98a55', 0, h + 0.059, 0, 0.39, 0.016, 0.4, 24)
      ring(p, '#b9764a', 0, h + 0.071, 0, 0.39, 0.012, 28).rotation.x = turn
      ball(p, mint, 0.092, h + 0.217, 0, 0.184, 0.151, 0.175, 16)
      ball(p, gold, 0.095, h + 0.381, 0, 0.039)
      ring(p, mint, 0.269, h + 0.219, 0, 0.092, 0.027)
      rod(p, mint, [0.036, h + 0.192, 0], [-0.189, h + 0.324, 0], 0.083, 0.038)
      for (const s of sides) cyl(p, white, -0.206, h + 0.124, 0.152 * s, 0.068, 0.151, 0.085)
      cyl(p, cream, 0.15, h + 0.076, 0.25, 0.08, 0.014, 0.098, 16)
      for (const [x, z] of [
        [0.125, 0.235],
        [0.185, 0.255],
        [0.145, 0.285],
      ])
        ball(p, '#e2a55a', x, h + 0.092, z, 0.032, 0.014, 0.032, 8)
    } else if (id === 'cake') {
      const g = group(p, 0, 0.05, 0)
      cyl(p, white, 0, h + 0.078, 0, 0.15, 0.054, 0.1, 18)
      cyl(g, white, 0, h + 0.078, 0, 0.38, 0.046, 0.38, 28)
      cyl(g, pink, 0, h + 0.238, 0, 0.291, 0.29, 0.291, 28)
      cyl(g, white, 0, h + 0.367, 0, 0.302, 0.084, 0.302, 28)
      for (let i = 0; i < 6; i++)
        ball(g, coral, Math.sin((i * tau) / 6) * 0.196, h + 0.443, Math.cos((i * tau) / 6) * 0.196, 0.058)
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) * tau) / 12
        ball(g, white, Math.sin(a) * 0.296, h + 0.325 - (i % 3) * 0.012, Math.cos(a) * 0.296, 0.03, 0.04 + (i % 3) * 0.014, 0.03, 8)
      }
      for (let i = 0; i < 14; i++) {
        const a = (i * tau) / 14
        ball(g, cream, Math.sin(a) * 0.3, h + 0.125, Math.cos(a) * 0.3, 0.042, 0.034, 0.042, 8)
      }
      ball(g, coral, 0, h + 0.47, 0, 0.075, 0.085, 0.075, 12)
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5
        ball(g, leaf, Math.sin(a) * 0.03, h + 0.545, Math.cos(a) * 0.03, 0.03, 0.008, 0.016, 6).rotation.y = a
      }
    } else if (id === 'fruitbowl') {
      cyl(p, pink, 0, h + 0.055, 0, 0.33, 0.008, 0.33, 24)
      for (let i = 0; i < 16; i++)
        ball(p, pink, Math.sin(i * 0.393) * 0.33, h + 0.055, Math.cos(i * 0.393) * 0.33, 0.035, 0.006, 0.035, 6)
      cyl(p, white, 0, h + 0.132, 0, 0.17, 0.154, 0.327, 20)
      for (let i = 0; i < 3; i++)
        fruitModel(
          p,
          ['apple', 'peach', 'orange'][i],
          Math.sin(i * 2.094) * 0.15,
          h + 0.272,
          Math.cos(i * 2.094) * 0.15,
          0.693,
        )
      for (const [x, y, z] of [
        [0, 0, 0],
        [0.06, -0.01, 0.01],
        [-0.055, -0.012, 0.02],
        [0.02, -0.015, -0.058],
        [-0.03, 0.01, 0.06],
        [0.01, -0.05, 0.03],
        [0.05, -0.05, -0.03],
        [-0.045, -0.055, -0.03],
      ])
        ball(p, '#8b80c9', x, h + 0.39 + y, z, 0.048)
    }
  } else if (['table', 'chair', 'desk', 'bar', 'dresser'].includes(id)) {
    const w = id === 'chair' ? 0.587 : 1.827,
      h = id === 'chair' ? 0.428 : id === 'bar' ? 0.976 : 0.724
    feet(p, w, 0.684, h)
    if (id !== 'bar') box(p, oak, 0, h - 0.085, 0, w - 0.07, 0.05, 0.57, 0.012)
    box(p, wood, 0, h, 0, w + 0.091, 0.129, 0.783, 0.031)
    if (id === 'chair') {
      for (const s of sides) {
        box(p, dark, s * 0.228, 0.809, -0.303, 0.087, 0.824, 0.078, 0.021)
        rod(p, dark, [s * 0.2, 0.17, -0.249], [s * 0.2, 0.17, 0.249], 0.02)
      }
      rod(p, dark, [-0.2, 0.24, 0.249], [0.2, 0.24, 0.249], 0.02)
      box(p, oak, 0, 1.056, -0.303, 0.609, 0.203, 0.088, 0.037)
      box(p, oak, 0, 0.8, -0.303, 0.47, 0.07, 0.06, 0.02)
      box(p, mint, 0, h + 0.078, 0.03, 0.5, 0.05, 0.56, 0.024)
    } else if (id === 'table') {
      box(p, cream, 0, h + 0.068, 0, w + 0.095, 0.008, 0.26, 0.003)
      for (const s of sides) {
        box(p, cream, s * (w / 2 + 0.05), h - 0.02, 0, 0.01, 0.17, 0.26, 0.003)
        box(p, coral, s * (w / 2 + 0.056), h - 0.07, 0, 0.006, 0.022, 0.26)
        for (const x of [0.72, 0.8]) box(p, coral, s * x, h + 0.0725, 0, 0.02, 0.004, 0.26)
      }
      vase(p, 0, h + 0.072, 0, blue, white, 1.15)
    } else if (id === 'desk' || id === 'dresser') {
      cabinet(group(p, 0.61, 0, 0), 0.599, h - 0.097, 2)
      if (id === 'dresser') {
        mirror(p, 1.253, -0.281, 0.421)
        box(p, oak, 0, h + 0.075, -0.281, 0.34, 0.03, 0.12, 0.012)
        cyl(p, oak, 0, h + 0.12, -0.3, 0.03, 0.1)
        cyl(p, pink, -0.5, h + 0.125, -0.08, 0.05, 0.12, 0.035, 10)
        ball(p, gold, -0.5, h + 0.205, -0.08, 0.026)
        cyl(p, mint, -0.27, h + 0.09, 0.12, 0.07, 0.05, 0.07, 14)
        ball(p, gold, -0.27, h + 0.12, 0.12, 0.02, 0.012, 0.02)
      } else {
        box(p, white, -0.246, 0.806, 0.009, 0.442, 0.035, 0.292)
        for (let i = 0; i < 4; i++) box(p, '#b9c7d6', -0.2, 0.8245, 0.009 + (i - 1.5) * 0.055, 0.3, 0.004, 0.012)
        box(p, blue, -0.457, 0.834, 0.01, 0.043, 0.024, 0.307)
        cyl(p, coral, 0.55, 0.926, 0, 0.09, 0.271)
        for (const d of sides) cyl(p, gold, 0.55 + d * 0.03, 1.12, 0, 0.015, 0.251).rotation.z = d * 0.125
        book(p, -0.68, h + 0.065, -0.12, 0.24, 0.045, 0.18, blue, 0.15)
        book(p, -0.67, h + 0.11, -0.12, 0.21, 0.04, 0.16, gold, -0.1)
        mug(p, -0.02, h + 0.065, -0.2, coral)
      }
    } else {
      box(p, oak, 0, h / 2, 0, 1.721, h - 0.028, 0.633)
      for (const x of [-0.56, 0, 0.56]) box(p, wood, x, 0.5, 0.318, 0.46, 0.62, 0.02, 0.01)
      rod(p, gold, [-0.8, 0.17, 0.39], [0.8, 0.17, 0.39], 0.022)
      for (const x of [-0.7, 0, 0.7]) rod(p, gold, [x, 0.17, 0.31], [x, 0.17, 0.39], 0.016)
      cyl(p, glass, 0.52, h + 0.15, 0.02, 0.05, 0.17, 0.062, 14)
      cyl(p, '#ffe36e', 0.52, h + 0.158, 0.02, 0.047, 0.156, 0.055, 14)
      rod(p, coral, [0.53, h + 0.1, 0.02], [0.57, h + 0.3, 0.02], 0.008)
      cyl(p, white, -0.45, h + 0.1, 0, 0.09, 0.07, 0.15, 16)
      for (const [x, z] of [
        [-0.48, 0.03],
        [-0.41, -0.02],
        [-0.45, -0.05],
      ])
        ball(p, '#ffd84a', x, h + 0.15, z, 0.055, 0.048, 0.055)
    }
  } else if (id === 'bed' || id === 'double') {
    const double = id === 'double',
      w = double ? 1.814 : 0.973
    feet(p, w, 1.871, 0.233)
    box(p, oak, 0, 0.254, 0, w, 0.23, 1.906, 0.059)
    box(p, wood, 0, 0.523, -0.912, w, 0.934, 0.106, 0.053)
    box(p, white, 0, 0.444, 0, w, 0.22, 1.828, 0.092)
    for (const x of double ? [-0.414, 0.414] : [0])
      box(p, cream, x, 0.609, -0.552, 0.691, 0.173, 0.396, 0.083)
    box(p, double ? coral : mint, 0, 0.56, 0.32, w + 0.022, 0.191, 1.227, 0.091)
    box(p, white, 0, 0.618, -0.154, w + 0.034, 0.159, 0.222, 0.062)
    for (const z of [0.681, 0.78]) box(p, gold, 0, 0.659, z, w - 0.143, 0.012, 0.049)
    for (const s of sides) ball(p, wood, s * (w / 2 - 0.075), 0.995, -0.912, 0.066)
    for (const x of double ? [-0.414, 0.414] : [0]) cloud(p, x, 0.83, -0.857)
    ball(p, double ? cream : coral, 0, 0.685, 0.13, 0.15, 0.055, 0.15, 16)
    ball(p, gold, 0, 0.74, 0.13, 0.03, 0.012, 0.03)
    for (const [x, z] of double
      ? [
          [-0.62, 0.3],
          [-0.21, 0.5],
          [0.21, 0.3],
          [0.62, 0.5],
        ]
      : [
          [-0.2, 0.34],
          [0.2, 0.34],
          [0, 0.5],
        ])
      sparkle(p, cream, x, 0.658, z)
  } else if (id === 'shelf') {
    box(p, dark, 0, 1, -0.274, 1.837, 2, 0.137)
    for (const s of sides) box(p, oak, s * 0.876, 1, 0, 0.108, 2.018, 0.676, 0.03)
    for (let i = 0; i < 5; i++) {
      box(p, wood, 0, 0.097 + i * 0.479, 0, 1.911, 0.093, 0.694, 0.016)
      if (i === 4) break
      for (let j = 0; j < 11; j++) {
        if (j === [3, 8, 5, 1][i]) continue
        const h = 0.26 + ((i * 73 + j * 29) % 146) / 1000
        box(
          p,
          [blue, gold, mint, white, dark, coral][(i * 13 + j * 5) % 6],
          j * 0.137 - 0.72,
          0.14 + i * 0.479 + h / 2,
          0.006,
          0.116,
          h,
          0.392,
          0.01,
        )
        box(p, white, j * 0.137 - 0.72, 0.211 + i * 0.479, 0.207, 0.106, 0.021, 0.014)
      }
      curio(p, i, [3, 8, 5, 1][i] * 0.137 - 0.72, 0.1435 + i * 0.479)
    }
  } else if (['side', 'closet', 'cupboard', 'tv'].includes(id)) {
    const w = id === 'tv' || id === 'closet' ? 1.841 : 0.864,
      h = { side: 0.676, tv: 0.517, closet: 1.924, cupboard: 1.588 }[id]
    cabinet(p, w, h, id === 'closet' ? 0 : id === 'cupboard' ? 4 : 2)
    if (id === 'closet') {
      box(p, oak, 0, h + 0.062, 0, w + 0.1, 0.036, 0.77, 0.014)
      for (const s of sides) {
        box(p, wood, s * 0.445, 1, 0.349, 0.83, 1.709, 0.057, 0.042)
        ball(p, dark, s * 0.092, 1, 0.398, 0.051)
        box(p, '#f6cb8e', s * 0.445, 1.37, 0.379, 0.62, 0.74, 0.012, 0.01)
        box(p, '#f6cb8e', s * 0.445, 0.53, 0.379, 0.62, 0.56, 0.012, 0.01)
      }
    } else if (id === 'side') {
      // An alarm clock and a bedtime book.
      cyl(p, gold, 0.16, h + 0.145, -0.08, 0.085, 0.06, 0.085, 18).rotation.x = turn
      cyl(p, cream, 0.16, h + 0.145, -0.046, 0.066, 0.01, 0.066, 18).rotation.x = turn
      for (const s of sides) {
        ball(p, coral, 0.16 + s * 0.055, h + 0.235, -0.08, 0.032)
        rod(p, slate, [0.16 + s * 0.05, h + 0.085, -0.08], [0.16 + s * 0.075, h + 0.05, -0.08], 0.01)
      }
      rod(p, slate, [0.16, h + 0.145, -0.04], [0.16, h + 0.185, -0.04], 0.006)
      rod(p, slate, [0.16, h + 0.145, -0.04], [0.19, h + 0.135, -0.04], 0.006)
      book(p, -0.17, h + 0.046, 0.06, 0.26, 0.045, 0.19, coral, -0.25)
    } else if (id === 'cupboard') {
      for (const [x, c, t] of [
        [-0.25, white, 0.2],
        [0, coral, 0.26],
        [0.25, mint, 0.16],
      ]) {
        cyl(p, c, x, h + 0.046 + t / 2, -0.05, 0.085, t, 0.085, 16)
        cyl(p, wood, x, h + 0.058 + t, -0.05, 0.09, 0.026, 0.09, 16)
        ball(p, wood, x, h + 0.085 + t, -0.05, 0.022)
      }
      rod(p, slate, [0.468, 1.25, -0.2], [0.468, 1.25, 0.2], 0.012)
      for (const z of [-0.2, 0.2]) rod(p, slate, [0.43, 1.25, z], [0.468, 1.25, z], 0.01)
      box(p, coral, 0.476, 1.02, 0, 0.022, 0.46, 0.3, 0.008)
      for (const y of [0.86, 0.9]) box(p, white, 0.488, y, 0, 0.006, 0.018, 0.3)
    } else {
      box(p, slate, 0, 0.572, 0, 0.62, 0.03, 0.3, 0.012)
      cyl(p, slate, 0, 0.675, 0, 0.1, 0.272)
      box(p, slate, 0, 1.095, 0, 1.632, 0.854, 0.152, 0.049)
      box(p, '#405c75', 0, 1.116, 0.083, 1.52, 0.738, 0.031, 0.026)
      box(p, '#587a97', -0.47, 1.19, 0.0995, 0.1, 0.5, 0.006).rotation.z = 0.55
      box(p, '#587a97', -0.32, 1.16, 0.0995, 0.04, 0.36, 0.006).rotation.z = 0.55
      ball(p, coral, 0.7, 0.712, 0.077, 0.014)
      box(p, slate, 0.55, 0.572, 0.2, 0.07, 0.022, 0.17, 0.01).rotation.y = 0.3
      ball(p, coral, 0.547, 0.585, 0.16, 0.014)
    }
  } else if (id === 'clock' || id === 'radio' || id === 'gramophone') {
    cabinet(p, 0.78, 0.598, 1)
    if (id === 'clock') {
      box(p, dark, 0, 1.003, 0, 0.702, 0.803, 0.482, 0.076)
      box(p, '#6b3d2a', 0, 1.43, 0, 0.5, 0.07, 0.4, 0.03)
      cyl(p, white, 0, 1.117, 0.247, 0.273, 0.06, 0.273, 26).rotation.x = turn
      ring(p, gold, 0, 1.117, 0.281, 0.28, 0.029)
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12,
          major = i % 3 === 0
        box(p, dark, Math.sin(a) * 0.2, 1.117 + Math.cos(a) * 0.2, 0.279, major ? 0.024 : 0.014, major ? 0.06 : 0.04, 0.008).rotation.z = -a
      }
      rod(p, dark, [0, 1.117, 0.29], [0, 1.336, 0.29], 0.016)
      rod(p, dark, [0, 1.117, 0.29], [0.114, 1.05, 0.29], 0.017)
      ball(p, gold, 0, 1.117, 0.292, 0.026)
      box(p, '#6b3d2a', 0, 0.735, 0.241, 0.34, 0.12, 0.012, 0.02)
      rod(p, gold, [0, 0.79, 0.248], [0.03, 0.71, 0.248], 0.006)
      cyl(p, gold, 0.03, 0.705, 0.249, 0.036, 0.012).rotation.x = turn
    } else if (id === 'radio') {
      box(p, mint, 0, 0.888, 0, 0.712, 0.477, 0.45, 0.09)
      cyl(p, dark, -0.124, 0.886, 0.219, 0.153, 0.061).rotation.x = turn
      for (let i = 0; i < 4; i++) box(p, wood, -0.124, 0.797 + i * 0.06, 0.255, 0.231, 0.021, 0.013)
      for (const y of [0.813, 0.949]) cyl(p, gold, 0.194, y, 0.252, 0.05, 0.059).rotation.x = turn
      box(p, cream, 0.194, 1.04, 0.226, 0.16, 0.06, 0.012, 0.01)
      box(p, coral, 0.17, 1.04, 0.233, 0.012, 0.044, 0.006)
      for (const s of sides) cyl(p, dark, s * 0.2, 1.15, 0.04, 0.02, 0.08)
      box(p, dark, 0, 1.19, 0.04, 0.46, 0.04, 0.045, 0.018)
      rod(p, slate, [-0.2, 1.1, -0.14], [0.011, 1.465, -0.14], 0.017)
      ball(p, slate, 0.011, 1.465, -0.14, 0.026)
    } else {
      cyl(p, slate, 0, 0.684, 0, 0.295, 0.061, 0.295, 28)
      ring(p, '#566b76', 0, 0.716, 0, 0.2, 0.008, 28).rotation.x = turn
      cyl(p, coral, 0, 0.717, 0, 0.09, 0.008, 0.09, 16)
      cyl(p, cream, 0, 0.722, 0, 0.014, 0.006)
      rod(p, gold, [-0.241, 0.659, -0.186], [-0.241, 1.111, -0.186], 0.044)
      rod(p, gold, [-0.241, 1.111, -0.186], [0.153, 1.33, 0.189], 0.055, 0.284, 18)
      rod(p, gold, [0.15, 1.33, 0.188], [0.159, 1.335, 0.196], 0.252, 0.252, 22)
      rod(p, oak, [0.15, 1.33, 0.188], [0.162, 1.337, 0.199], 0.233)
      rod(p, '#8a5530', [0.16, 1.336, 0.197], [0.1635, 1.338, 0.2005], 0.18, 0.18, 20)
      rod(p, gold, [-0.2, 0.93, -0.15], [0.03, 0.745, 0.04], 0.012)
      box(p, slate, 0.04, 0.735, 0.05, 0.05, 0.03, 0.07, 0.01)
      rod(p, gold, [0.385, 0.4, 0.1], [0.46, 0.4, 0.1], 0.014)
      rod(p, gold, [0.46, 0.4, 0.1], [0.46, 0.5, 0.1], 0.014)
      ball(p, wood, 0.46, 0.52, 0.1, 0.03)
    }
  } else if (id === 'lampstand' || id === 'lampdesk') {
    const h = id === 'lampdesk' ? 0.55 : 1.482,
      edge = id === 'lampdesk' ? '#f6a48c' : '#ffc95a'
    cyl(p, oak, 0, 0.059, 0, 0.269, 0.099, 0.269, 20)
    cyl(p, dark, 0, h * 0.5, 0, 0.028, h)
    cyl(p, id === 'lampdesk' ? coral : '#ffda7e', 0, h, 0, 0.344, 0.41, 0.178, 22)
    ring(p, edge, 0, h - 0.2, 0, 0.338, 0.017, 28).rotation.x = turn
    ring(p, edge, 0, h + 0.2, 0, 0.178, 0.015, 22).rotation.x = turn
    ball(p, white, 0, h - 0.208, 0, 0.093)
    ball(p, gold, 0, h + 0.235, 0, 0.04, 0.045, 0.04)
    rod(p, gold, [0.1, h - 0.2, 0.25], [0.1, h - 0.33, 0.25], 0.006)
    ball(p, gold, 0.1, h - 0.345, 0.25, 0.02)
  } else if (id === 'mirror') {
    feet(p, 0.597, 0.379, 0.296)
    box(p, oak, 0, 0.998, 0, 0.742, 1.694, 0.121, 0.06)
    box(p, wood, 0, 1.0, 0.058, 0.684, 1.625, 0.03, 0.012)
    box(p, glass, 0, 1, 0.07, 0.632, 1.569, 0.03, 0.018)
    box(p, oak, 0, 1.868, 0, 0.44, 0.075, 0.1, 0.03)
    ball(p, gold, 0, 1.925, 0, 0.04)
    box(p, '#c4eef4', -0.14, 1.38, 0.0865, 0.09, 0.5, 0.004).rotation.z = 0.5
    box(p, '#c4eef4', 0.02, 1.32, 0.0865, 0.035, 0.34, 0.004).rotation.z = 0.5
    rod(p, dark, [0, 1.35, -0.05], [0, 0.02, -0.33], 0.022)
  } else if (id === 'carpet') {
    box(p, pink, 0, 0.02, 0, 1.91, 0.036, 1.878, 0.026)
    for (let i = 0; i < 5; i++) box(p, white, 0, 0.043, (i - 2) * 0.366, 1.89, 0.009, 0.097)
    for (const s of sides) {
      box(p, coral, 0, 0.041, s * 0.875, 1.8, 0.006, 0.03)
      for (let i = 0; i < 15; i++) box(p, cream, s * 0.972, 0.014, (i - 7) * 0.118, 0.05, 0.014, 0.05, 0.006)
    }
  } else if (id === 'rug') {
    for (let i = 0; i < 7; i++)
      cyl(p, [oak, wood, white][i % 3], 0, 0.021 + i * 0.004, 0, 0.921 - 0.123 * i, 0.042, undefined, 36)
    for (let i = 0; i < 28; i++) {
      const a = (i * tau) / 28
      ball(p, cream, Math.sin(a) * 0.94, 0.018, Math.cos(a) * 0.94, 0.03, 0.016, 0.05, 6).rotation.y = a
    }
  } else if (['fridge', 'sink', 'basin', 'oven', 'laundry'].includes(id)) {
    const fridge = id === 'fridge',
      h = fridge ? 1.827 : 0.852
    box(p, fridge ? mint : white, 0, h / 2, 0, 0.837, h, 0.759, 0.071)
    if (id === 'sink' || id === 'basin') {
      for (const s of sides) {
        box(p, white, 0, h + 0.006, s * 0.262, 0.74, 0.055, 0.036, 0.012)
        box(p, white, s * 0.352, h + 0.006, 0, 0.036, 0.055, 0.488, 0.012)
      }
      box(p, glass, 0, h, 0, 0.664, 0.039, 0.482, 0.026)
      drawers(p, 0.824, h, 2)
      faucet(p)
      if (id === 'basin') {
        mirror(p, 1.55, -0.329, 0.343)
        rod(p, slate, [0, h, -0.345], [0, 1.3, -0.345], 0.022)
        cyl(p, white, 0.3, h + 0.08, -0.262, 0.036, 0.09, 0.042, 12)
        rod(p, coral, [0.29, h + 0.07, -0.262], [0.27, h + 0.2, -0.25], 0.008)
        rod(p, blue, [0.31, h + 0.07, -0.262], [0.335, h + 0.19, -0.275], 0.008)
      } else {
        cyl(p, coral, -0.352, h + 0.083, -0.262, 0.036, 0.1, 0.03, 12)
        cyl(p, white, -0.352, h + 0.145, -0.262, 0.012, 0.03)
        box(p, white, -0.34, h + 0.163, -0.262, 0.045, 0.012, 0.016, 0.005)
        box(p, gold, 0.352, h + 0.047, 0.12, 0.04, 0.03, 0.1, 0.01)
        box(p, mint, 0.352, h + 0.065, 0.12, 0.04, 0.01, 0.1, 0.004)
        rod(p, slate, [0.44, 0.7, -0.16], [0.44, 0.7, 0.16], 0.012)
        for (const z of [-0.16, 0.16]) rod(p, slate, [0.41, 0.7, z], [0.44, 0.7, z], 0.01)
        box(p, coral, 0.447, 0.56, 0, 0.022, 0.3, 0.24, 0.008)
        for (const y of [0.45, 0.49]) box(p, white, 0.459, y, 0, 0.006, 0.018, 0.24)
      }
    } else if (fridge) {
      box(p, blue, 0, 1.16, 0, 0.843, 0.042, 0.761)
      for (const y of [0.878, 1.452]) box(p, white, 0.303, y, 0.394, 0.067, 0.352, 0.092, 0.032)
      box(p, white, -0.133, 1.368, 0.39, 0.25, 0.28, 0.023).rotation.z = 0.19
      ball(p, coral, -0.125, 1.458, 0.42, 0.049)
      box(p, cream, 0.09, 1.37, 0.39, 0.2, 0.16, 0.02).rotation.z = -0.1
      ball(p, gold, 0.09, 1.425, 0.41, 0.036)
      ball(p, coral, 0.07, 1.36, 0.402, 0.03, 0.03, 0.008)
      ball(p, mint, -0.27, 1.31, 0.395, 0.04, 0.04, 0.02)
      box(p, tintHex(mint, -0.2), 0, 0.07, 0.372, 0.76, 0.1, 0.03, 0.01)
    } else {
      if (id === 'oven') {
        box(p, slate, 0, 0.367, 0.388, 0.648, 0.462, 0.027, 0.051)
        box(p, '#5b7789', 0, 0.335, 0.402, 0.44, 0.27, 0.012, 0.02)
        box(p, '#7fa0b3', -0.1, 0.36, 0.409, 0.05, 0.2, 0.004).rotation.z = 0.5
        rod(p, gold, [-0.27, 0.555, 0.43], [0.27, 0.555, 0.43], 0.018)
        for (const s of sides) rod(p, gold, [s * 0.25, 0.555, 0.39], [s * 0.25, 0.555, 0.43], 0.014)
        for (const s of sides) {
          cyl(p, slate, s * 0.19, h, 0.023, 0.149, 0.041, 0.149, 20)
          ring(p, '#5b6f7c', s * 0.19, h + 0.021, 0.023, 0.085, 0.012, 20).rotation.x = turn
        }
        cyl(p, coral, -0.19, h + 0.075, 0.023, 0.105, 0.105, 0.115, 18)
        cyl(p, white, -0.19, h + 0.135, 0.023, 0.12, 0.016, 0.1, 18)
        ball(p, gold, -0.19, h + 0.155, 0.023, 0.022)
        for (const s of sides) box(p, coral, -0.19 + s * 0.125, h + 0.1, 0.023, 0.05, 0.02, 0.06, 0.008)
      } else {
        box(p, '#f3e6c8', 0, 0.735, 0.378, 0.78, 0.09, 0.014, 0.01)
        box(p, white, -0.26, 0.735, 0.386, 0.2, 0.06, 0.012, 0.008)
        box(p, slate, -0.26, 0.735, 0.394, 0.1, 0.018, 0.006, 0.003)
        cyl(p, slate, 0, 0.36, 0.395, 0.249, 0.035, 0.249, 24).rotation.x = turn
        ring(p, blue, 0, 0.367, 0.413, 0.234, 0.036)
        cyl(p, '#5b7789', -0.06, 0.42, 0.414, 0.07, 0.006, 0.07, 16).rotation.x = turn
        box(p, white, 0.25, 0.367, 0.43, 0.05, 0.11, 0.03, 0.012)
        box(p, mint, -0.12, h + 0.035, 0, 0.4, 0.07, 0.42, 0.03)
        box(p, cream, -0.12, h + 0.095, 0, 0.36, 0.05, 0.38, 0.022)
        cyl(p, blue, 0.26, h + 0.1, -0.1, 0.07, 0.2, 0.055, 12)
        cyl(p, white, 0.26, h + 0.22, -0.1, 0.03, 0.05)
      }
      for (let i = 0; i < 3; i++)
        cyl(p, i === 0 ? coral : slate, i * 0.159 - 0.16, 0.735, 0.392, 0.047, 0.055).rotation.x = turn
    }
  } else if (id === 'tub') {
    box(p, white, 0, 0.311, 0, 1.729, 0.613, 0.91, 0.21)
    box(p, glass, 0, 0.612, 0, 1.455, 0.042, 0.647, 0.082)
    faucet(group(p, -0.637, -0.236, 0))
    for (let i = 0; i < 8; i++)
      ball(p, white, 0.367 + Math.sin(i * 2.3) * 0.213, 0.667, Math.cos(i * 2.31) * 0.148, 0.086)
    for (const [x, y, z, r] of [
      [0.29, 0.79, 0.05, 0.04],
      [0.44, 0.86, -0.04, 0.03],
      [0.38, 0.93, 0.03, 0.022],
    ])
      ball(p, white, x, y, z, r)
    box(p, coral, 0.65, 0.655, 0, 0.14, 0.045, 0.5, 0.02)
    for (const z of [-0.15, 0.15]) box(p, white, 0.65, 0.679, z, 0.14, 0.006, 0.035)
    box(p, white, -0.66, 0.64, 0.12, 0.13, 0.014, 0.1, 0.006)
    box(p, mint, -0.66, 0.662, 0.12, 0.09, 0.032, 0.06, 0.014)
  } else if (id === 'rack') {
    for (const s of sides) cyl(p, dark, s * 0.34, 0.622, 0, 0.038, 1.228)
    box(p, oak, 0, 1.208, 0, 0.791, 0.074, 0.069, 0.021)
    box(p, blue, 0, 0.88, 0.069, 0.536, 0.769, 0.126, 0.024)
    box(p, blue, 0, 1.0, -0.052, 0.536, 0.53, 0.03, 0.012)
    box(p, blue, 0, 1.257, 0, 0.536, 0.03, 0.2, 0.012)
    box(p, white, 0, 0.59, 0.14, 0.535, 0.069, 0.017)
    box(p, white, 0, 0.79, -0.069, 0.535, 0.05, 0.01)
    for (const z of [-0.11, 0, 0.11]) box(p, oak, 0, 0.24, z, 0.72, 0.03, 0.07, 0.01)
    for (const s of sides) box(p, oak, s * 0.3, 0.215, 0, 0.05, 0.03, 0.3, 0.01)
    box(p, coral, -0.08, 0.3, 0, 0.3, 0.09, 0.24, 0.03)
    box(p, cream, -0.08, 0.365, 0, 0.27, 0.04, 0.21, 0.015)
  } else if (id === 'wc') {
    box(p, white, 0, 0.528, -0.24, 0.59, 0.934, 0.259, 0.071)
    box(p, white, 0, 0.99, -0.24, 0.64, 0.06, 0.31, 0.025)
    cyl(p, gold, 0, 1.025, -0.24, 0.045, 0.016)
    ball(p, white, 0, 0.335, 0.094, 0.333, 0.322, 0.352, 16)
    cyl(p, '#deeaea', 0, 0.57, 0.094, 0.342, 0.09, 0.342, 24)
    ring(p, white, 0, 0.615, 0.094, 0.285, 0.03, 28).rotation.x = turn
    rod(p, slate, [0.29, 0.62, -0.24], [0.36, 0.62, -0.24], 0.012)
    rod(p, slate, [0.36, 0.62, -0.33], [0.36, 0.62, -0.15], 0.012)
    cyl(p, cream, 0.36, 0.56, -0.24, 0.06, 0.14).rotation.x = turn
    box(p, cream, 0.36, 0.47, -0.165, 0.1, 0.13, 0.008)
  } else if (id === 'bear' || id === 'rubber') {
    const duck = id === 'rubber',
      c = duck ? gold : oak,
      soft = duck ? '#ffe08a' : '#ffe1ae'
    ball(p, c, 0, 0.291, 0, 0.321, 0.311, 0.294, 16)
    ball(p, c, 0, 0.734, 0, 0.341, 0.314, 0.316, 16)
    for (const s of sides) {
      if (!duck) {
        ball(p, c, s * 0.258, 0.979, 0, 0.129)
        ball(p, soft, s * 0.258, 0.979, 0.06, 0.075, 0.075, 0.06)
        ball(p, c, s * 0.206, 0.147, 0.221, 0.142)
        ball(p, soft, s * 0.206, 0.147, 0.325, 0.08, 0.08, 0.045)
      }
      ball(p, c, s * 0.319, 0.362, 0, 0.115, 0.211, 0.111).rotation.z = s * 0.681
      ball(p, slate, s * 0.114, 0.769, 0.294, 0.037)
      ball(p, white, s * 0.114 + 0.012, 0.781, 0.322, 0.012)
    }
    ball(p, duck ? coral : soft, 0, 0.65, 0.299, 0.147, 0.088, 0.108)
    ball(p, soft, 0, 0.27, 0.2, 0.19, 0.2, 0.12)
    if (!duck) {
      ball(p, dark, 0, 0.697, 0.391, 0.057)
      bow(group(p, 0, 0.515, 0.262).setScale(1.7), coral, false)
    } else {
      for (let i = -1; i <= 1; i++) ball(p, c, i * 0.05, 1.05 - Math.abs(i) * 0.02, 0.02, 0.04, 0.06, 0.04)
      for (const s of sides) ball(p, coral, s * 0.12, 0.03, 0.24, 0.08, 0.03, 0.11)
    }
  } else if (id === 'basket') {
    cyl(p, wood, 0, 0.246, 0, 0.273, 0.48, 0.401, 20)
    for (let i = 0; i < 5; i++) ring(p, oak, 0, 0.083 + i * 0.101, 0, 0.293 + i * 0.026, 0.028).rotation.x = turn
    ring(p, oak, 0, 0.493, 0, 0.357, 0.027)
    ring(p, cream, 0, 0.478, 0, 0.398, 0.04, 28).rotation.x = turn
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      ball(p, cream, Math.sin(a) * 0.405, 0.445, Math.cos(a) * 0.405, 0.07, 0.05, 0.03, 8).rotation.y = a
    }
    ball(p, coral, -0.1, 0.53, 0.05, 0.14, 0.13, 0.14, 14)
    ball(p, mint, 0.13, 0.5, -0.04, 0.12, 0.11, 0.12, 14)
    ball(p, gold, 0.02, 0.5, 0.17, 0.09, 0.085, 0.09, 12)
    rod(p, slate, [-0.3, 0.62, -0.1], [0.12, 0.74, 0.06], 0.008)
    rod(p, slate, [-0.28, 0.66, 0.02], [0.1, 0.7, -0.12], 0.008)
  }
}
