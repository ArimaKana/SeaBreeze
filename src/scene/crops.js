// Field crops in four looks: 0 sprout, 1 leafy, 2 in flower, 3 ready to pick.
// A crop that bears again goes back to look 2 after a harvest.
import { group, ball, lathe, rod, cyl, tau } from './shapes.js'
import { tintHex } from './geometry.js'

const leaf = '#47974c',
  green = '#81bb3f',
  deep = '#357c42',
  soil = '#a16b43',
  wetSoil = '#684732',
  compost = '#5d4030',
  wood = '#b5783f'

function mound(p, { wet, fed }, r = 0.36) {
  ball(p, wet ? wetSoil : soil, 0, 0.012, 0, r, 0.068, r * 0.92, 12)
  if (fed)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4
      ball(p, compost, Math.sin(a) * r * 0.78, 0.048, Math.cos(a) * r * 0.72, 0.058, 0.034, 0.05, 6)
    }
}
// A flat leaf growing out from a point: `turn` around the stem, `lift` up.
function blade(p, c, x, y, z, turn, lift, len, w, bend = 0) {
  const g = group(group(p, x, y, z).setRotation(0, turn, 0)).setRotation(-lift, 0, 0)
  ball(g, c, 0, 0, len * 0.48, w, 0.018, len * 0.5, 7)
  if (bend) ball(group(g, 0, 0.004, len * 0.86).setRotation(bend, 0, 0), c, 0, 0, len * 0.26, w * 0.78, 0.016, len * 0.32, 7)
  return g
}
function sprout(p) {
  rod(p, leaf, [0, 0.04, 0], [0, 0.23, 0], 0.024, 0.018, 6)
  for (const d of [-1, 1]) blade(p, d > 0 ? leaf : green, 0, 0.2, 0, (d * tau) / 4, 0.5, 0.2, 0.066)
  blade(p, green, 0, 0.22, 0, 0.3, 0.95, 0.13, 0.045)
}
function flower(p, x, y, z, color, s = 1, core = '#ffc53a') {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    ball(p, color, x + Math.sin(a) * 0.036 * s, y, z + Math.cos(a) * 0.036 * s, 0.031 * s, 0.013 * s, 0.031 * s, 6)
  }
  ball(p, core, x, y + 0.011 * s, z, 0.024 * s, 0.017 * s, 0.024 * s, 6)
}

function strawberry(p, look) {
  const n = look === 1 ? 5 : 8
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + 0.3,
      out = i ? 0.15 + (i % 3) * 0.045 : 0.02,
      h = (look === 1 ? 0.15 : 0.21) + (i % 2) * 0.05 - out * 0.2
    const x = Math.sin(a) * out,
      z = Math.cos(a) * out
    rod(p, green, [x * 0.2, 0.04, z * 0.2], [x, h, z], 0.014, 0.011, 5)
    for (const d of [-0.95, 0, 0.95]) blade(p, i % 2 ? leaf : '#5aad4d', x, h, z, a + d, 0.2, 0.15, 0.062)
  }
  if (look === 2)
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + 1.1
      flower(p, Math.sin(a) * 0.26, 0.26, Math.cos(a) * 0.24, '#fffdf2', 1.25)
    }
  if (look === 3)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + 0.35
      const g = group(p, Math.sin(a) * 0.315, 0.142, Math.cos(a) * 0.3).setRotation(Math.cos(a) * -0.6, 0, Math.sin(a) * 0.6)
      lathe(
        g,
        i % 2 ? '#f5383f' : '#e82b3b',
        0,
        0,
        0,
        [
          [0, -0.118],
          [0.034, -0.1],
          [0.076, -0.034],
          [0.086, 0.02],
          [0.06, 0.06],
          [0, 0.068],
        ],
        10,
      )
      for (let k = 0; k < 5; k++) {
        const b = (k * tau) / 5
        ball(g, leaf, Math.sin(b) * 0.044, 0.07, Math.cos(b) * 0.044, 0.034, 0.012, 0.034, 5)
        ball(g, '#ffe08a', Math.sin(b + 0.4) * 0.076, -0.012, Math.cos(b + 0.4) * 0.076, 0.009, 0.014, 0.009, 5)
      }
    }
}

function blueberry(p, look) {
  const s = look === 1 ? 0.66 : 1
  const g = group(p).setScale(s)
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      r = i ? 0.2 : 0
    ball(g, ['#4f9a55', '#62ad57', '#438a50'][i % 3], Math.sin(a) * r, i ? 0.25 : 0.4, Math.cos(a) * r, 0.215, 0.2, 0.215, 9)
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      t = 0.25 + (i % 5) * 0.27
    const x = Math.sin(a) * 0.37 * Math.sin(t),
      z = Math.cos(a) * 0.37 * Math.sin(t)
    blade(g, i % 2 ? '#78bf5e' : '#5aa653', x, 0.26 + 0.3 * Math.cos(t), z, a, 0.75 - t * 0.4, 0.13, 0.045)
  }
  if (look < 2) return
  const colors = look === 3 ? ['#4b62cf', '#5d7ae4', '#3f50b2'] : ['#b9d98c', '#d6e7a4', '#e5b7c4']
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + 0.5,
      t = 0.5 + (i % 3) * 0.42
    const x = Math.sin(a) * 0.42 * Math.sin(t),
      y = 0.27 + 0.33 * Math.cos(t),
      z = Math.cos(a) * 0.42 * Math.sin(t)
    const r = look === 3 ? 0.066 : 0.043
    for (let k = 0; k < 3; k++) {
      const b = (k * tau) / 3 + a
      const bx = x + Math.sin(b) * r * 0.82,
        bz = z + Math.cos(b) * r * 0.82
      ball(g, colors[k], bx, y + (k % 2) * 0.03, bz, r, r, r, 8)
      if (look === 3) ball(g, '#2d3986', bx + Math.sin(a) * 0.02, y + (k % 2) * 0.03 + r * 0.9, bz + Math.cos(a) * 0.02, 0.02, 0.011, 0.02, 5)
    }
  }
}

function tomato(p, look) {
  const top = look === 1 ? 0.55 : 0.94
  for (const [x, z] of [
    [-0.2, 0.1],
    [0.2, 0.1],
    [0, -0.2],
  ])
    rod(p, wood, [x, 0, z], [x * 0.12, 1.02, z * 0.12], 0.021, 0.017, 6)
  rod(p, deep, [0, 0.03, 0], [0.02, top, 0.01], 0.026, 0.016, 6)
  const rows = look === 1 ? 2 : 4
  for (let i = 0; i < rows; i++)
    for (let k = 0; k < 4; k++) {
      const a = (k * tau) / 4 + i * 0.8
      blade(p, (i + k) % 2 ? leaf : '#5dab4c', 0, 0.2 + (i * (top - 0.22)) / Math.max(1, rows - 1), 0, a, 0.42, 0.29 - i * 0.034, 0.082, 0.7)
    }
  if (look === 2)
    for (let i = 0; i < 4; i++) {
      const a = i * 1.9 + 0.5
      flower(p, Math.sin(a) * 0.22, 0.42 + i * 0.13, Math.cos(a) * 0.22, '#ffe052', 1.1, '#f0a32e')
    }
  if (look >= 2)
    for (let i = 0; i < (look === 3 ? 7 : 3); i++) {
      const a = i * 2.4 + 0.4,
        r = look === 3 ? 0.094 : 0.055,
        y = 0.24 + (i % 4) * 0.175
      const x = Math.sin(a) * (0.27 - (i % 4) * 0.026),
        z = Math.cos(a) * (0.27 - (i % 4) * 0.026)
      ball(p, look === 3 ? (i % 3 ? '#f2432f' : '#fb6a3a') : '#a9cf5b', x, y, z, r, r * 0.88, r, 10)
      if (look === 3)
        for (let k = 0; k < 5; k++) {
          const b = (k * tau) / 5
          ball(p, deep, x + Math.sin(b) * 0.034, y + 0.078, z + Math.cos(b) * 0.034, 0.029, 0.011, 0.029, 5)
        }
    }
}

function corn(p, look) {
  const tall = look === 1 ? 0.52 : 0.98
  for (const [i, x, z] of [
    [0, -0.2, 0.1],
    [1, 0.19, 0.13],
    [2, 0.01, -0.19],
  ]) {
    const h = tall * (1 - i * 0.06)
    rod(p, '#5a9c3f', [x, 0.02, z], [x, h, z], 0.035, 0.02, 7)
    const leaves = look === 1 ? 4 : 6
    for (let k = 0; k < leaves; k++)
      blade(p, k % 2 ? '#6db544' : leaf, x, 0.1 + (k * (h - 0.16)) / leaves, z, k * 2.5 + i * 2, 0.85, look === 1 ? 0.24 : 0.3, 0.043, 1.15)
    if (look < 2) continue
    // Tassel on top, then an ear leaning out of its husk.
    for (let k = 0; k < 4; k++) {
      const a = (k * tau) / 4 + 0.4
      rod(p, '#e9c46a', [x, h - 0.02, z], [x + Math.sin(a) * 0.07, h + 0.15, z + Math.cos(a) * 0.07], 0.011, 0.007, 5)
    }
    const a = Math.atan2(x, z),
      g = group(p, x + Math.sin(a) * 0.045, h * 0.5, z + Math.cos(a) * 0.045).setRotation(0, a, 0)
    const ear = group(g).setRotation(0.5, 0, 0)
    if (look === 3) {
      ball(ear, '#ffcf3d', 0, 0.16, 0, 0.073, 0.172, 0.073, 10)
      for (let k = 0; k < 10; k++) {
        const b = (k * tau) / 5 + (k > 4 ? 0.6 : 0)
        ball(ear, k % 2 ? '#ffe27a' : '#f7b92c', Math.sin(b) * 0.065, k > 4 ? 0.21 : 0.14, Math.cos(b) * 0.065, 0.019, 0.026, 0.019, 5)
      }
      for (const d of [-1, 1]) ball(ear, '#8cc756', d * 0.056, 0.075, -0.008, 0.038, 0.125, 0.062, 7).rotation.z = -d * 0.3
      ball(ear, '#7ab84b', 0, 0.07, -0.05, 0.06, 0.14, 0.03, 7)
    } else {
      ball(ear, '#8cc756', 0, 0.12, 0, 0.056, 0.15, 0.056, 8)
      ball(ear, '#e7a5a0', 0, 0.27, 0, 0.022, 0.048, 0.022, 6)
    }
  }
}

function stripes(m, dark, count) {
  const { positions: v, colors } = m.geom
  for (let i = 0; i < v.length; i += 3) {
    const a = Math.atan2(v[i + 1], v[i + 2])
    if (Math.cos(a * count + Math.sin(v[i] * 9) * 0.5) > 0.25) colors.set(dark, (i / 3) * 4)
  }
}
function melonVines(p, look, color = leaf) {
  for (let i = 0; i < (look === 1 ? 4 : 7); i++) {
    const a = i * 2.4 + 0.5,
      d = look === 1 ? 0.18 : 0.31
    const x = Math.sin(a) * d,
      z = Math.cos(a) * d
    rod(p, green, [0, 0.07, 0], [x, 0.1, z], 0.016, 0.012, 5)
    for (const t of [-0.8, 0, 0.8]) blade(p, i % 2 ? color : tintHex(color, 0.13), x, 0.1, z, a + t, 0.2, 0.15, 0.068)
  }
}
function watermelon(p, look) {
  melonVines(p, look)
  if (look === 2) {
    flower(p, 0.2, 0.2, 0.17, '#ffdf4f', 1.35, '#f3a530')
    flower(p, -0.23, 0.19, -0.06, '#ffdf4f', 1.2, '#f3a530')
  }
  if (look < 2) return
  const r = look === 3 ? 0.29 : 0.11
  const m = ball(p, '#79c454', 0, r * 0.82, 0, r * 1.14, r * 0.92, r, 26)
  stripes(m, [0.045, 0.185, 0.062, 1], 7)
  rod(p, '#7a8f3c', [r * 1.08, r * 0.86, 0], [r * 1.08 + 0.08, r * 0.86 + 0.07, 0.02], 0.017, 0.012, 5)
}
function pumpkin(p, look) {
  if (look < 3) {
    melonVines(p, look, '#57a045')
    if (look === 2) {
      flower(p, 0.22, 0.2, 0.15, '#ffad3b', 1.5, '#ffe27b')
      for (let i = 0; i < 6; i++) ball(p, '#a5c853', 0.05 * Math.sin((i * tau) / 6) - 0.1, 0.1, 0.05 * Math.cos((i * tau) / 6) - 0.06, 0.06, 0.08, 0.06, 7)
    }
    return
  }
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9
    ball(p, i % 2 ? '#ff9129' : '#fb8220', 0.176 * Math.sin(a), 0.207, 0.176 * Math.cos(a), 0.142, 0.2, 0.142, 10)
  }
  cyl(p, '#5f8b3a', 0, 0.42, 0, 0.062, 0.15, 0.036, 8).rotation.z = 0.2
  for (const [t, d] of [
    [0.6, 0.3],
    [2.2, 0.28],
    [4, 0.29],
  ])
    for (const k of [-0.8, 0, 0.8]) blade(p, k ? leaf : green, Math.sin(t) * d, 0.1, Math.cos(t) * d, t + k, 0.25, 0.16, 0.068)
  blade(p, leaf, 0, 0.42, 0, 1.2, 0.2, 0.22, 0.083)
  blade(p, green, 0, 0.42, 0, -1.5, 0.3, 0.17, 0.067)
}

function grape(p, look) {
  for (const x of [-0.4, 0.4]) {
    rod(p, wood, [x, 0, 0], [x, 0.99, 0], 0.037, 0.032, 8)
    ball(p, '#d89a55', x, 1, 0, 0.046, 0.026, 0.046, 8)
  }
  for (const y of [0.9, 0.52]) rod(p, '#c98a4b', [-0.43, y, 0], [0.43, y, 0], 0.022, 0.022, 6)
  if (!look) return
  rod(p, '#8a6038', [0, 0, 0.02], [-0.05, 0.55, 0.02], 0.034, 0.025, 7)
  rod(p, '#8a6038', [-0.05, 0.55, 0.02], [0.05, 0.9, 0.02], 0.025, 0.02, 7)
  const list = look === 1 ? 7 : 15
  for (let i = 0; i < list; i++) {
    const x = -0.36 + (i * 0.72) / (list - 1),
      y = i % 3 === 1 && look > 1 ? 0.6 : 0.93 - (i % 2) * 0.035
    const side = i % 2 ? 1 : -1
    for (const t of [-0.7, 0.7])
      blade(p, ['#59a648', leaf, '#79bd50'][i % 3], x, y, side * 0.03, (side > 0 ? 0 : tau / 2) + t, 0.1, 0.17, 0.078, 0.6)
  }
  if (look < 2) return
  for (const [x, y, z] of [
    [-0.24, 0.78, 0.1],
    [0.04, 0.83, 0.12],
    [0.27, 0.76, 0.09],
    [-0.1, 0.78, -0.12],
    [0.2, 0.8, -0.11],
  ]) {
    const big = look === 3,
      r = big ? 0.05 : 0.03
    for (let row = 0; row < 4; row++) {
      const n = [4, 4, 3, 1][row]
      for (let k = 0; k < n; k++) {
        const a = (k * tau) / n + row * 0.7,
          d = n === 1 ? 0 : r * [1.18, 1.1, 0.72][row]
        ball(
          p,
          big ? ['#8a52c4', '#7240ad', '#a06cdc'][(k + row) % 3] : '#b7d972',
          x + Math.sin(a) * d,
          y - row * r * 1.5,
          z + Math.cos(a) * d,
          r,
          r,
          r,
          7,
        )
      }
    }
  }
}

function wheat(p, look) {
  const ripe = look === 3,
    stem = ripe ? '#d0a03b' : '#86b24a',
    grain = ripe ? '#ffcd47' : '#b5cf62'
  for (const [i, x] of [-0.24, 0.01, 0.25].entries())
    for (const [j, z] of [-0.2, 0.02, 0.22].entries()) {
      const h = (look === 1 ? 0.26 : 0.43) + ((i + j) % 2) * 0.05,
        lean = (i - 1) * 0.045
      rod(p, stem, [x, 0.02, z], [x + lean, h, z], 0.017, 0.013, 5)
      blade(p, ripe ? '#dcb451' : '#79b04a', x, h * 0.35, z, i * 2 + j, 0.9, 0.17, 0.027, 0.9)
      if (look === 1) {
        blade(p, '#8fc257', x, h * 0.6, z, i * 2 + j + 2.6, 1, 0.16, 0.026, 0.7)
        continue
      }
      for (let k = 0; k < 4; k++)
        ball(p, grain, x + lean + (k % 2 ? -0.026 : 0.026), h + k * 0.05, z, 0.039, 0.062, 0.042, 6).rotation.z = (k % 2 ? 1 : -1) * 0.4
      ball(p, grain, x + lean, h + 0.21, z, 0.027, 0.058, 0.027, 6)
    }
}
function carrot(p, look) {
  for (const x of [-0.23, 0.02, 0.25])
    for (const z of [-0.19, 0.17]) {
      const tall = look === 1 ? 0.62 : 1
      if (look === 3) {
        cyl(p, '#ff7a2e', x, 0.06, z, 0.07, 0.1, 0.078, 10)
        ball(p, '#ff8b3d', x, 0.11, z, 0.078, 0.032, 0.078, 9)
      }
      for (let k = 0; k < 5; k++)
        blade(p, k % 2 ? green : leaf, x, look === 3 ? 0.12 : 0.05, z, (k * tau) / 5 + x * 5, 0.95, 0.23 * tall, 0.034, 0.5)
      blade(p, green, x, look === 3 ? 0.12 : 0.05, z, 0, 1.45, 0.25 * tall, 0.03)
    }
}

const models = { strawberry, blueberry, tomato, corn, watermelon, pumpkin, grape, wheat, carrot }
// Keyed by what is visible, so beds in the same state share one mesh.
export const cropLook = (o) => (o.ready ? Math.min(2, o.stage || 0) : 3)
export const cropForm = (o) => o.id + '-' + cropLook(o) + (o.ready && o.wet ? '-wet' : '') + (o.fed ? '-fed' : '')
export function cropModel(p, o) {
  const look = cropLook(o)
  mound(p, o, look ? 0.4 : 0.32)
  if (!look) {
    if (o.id === 'grape') grape(p, 0)
    sprout(p)
  } else models[o.id](p, look)
}
// A single picked piece, for the bin and the tea table.
export function cropPiece(p, id, x, y, z, s = 1) {
  const g = group(p, x, y, z).setScale(s)
  if (id === 'watermelon') stripes(ball(g, '#79c454', 0, 0, 0, 0.17, 0.15, 0.15, 22), [0.045, 0.185, 0.062, 1], 7)
  else if (id === 'tomato') {
    ball(g, '#f2432f', 0, 0, 0, 0.1, 0.088, 0.1, 10)
    ball(g, deep, 0, 0.084, 0, 0.044, 0.014, 0.044, 6)
  } else if (id === 'corn') {
    ball(g, '#ffcf3d', 0, 0.04, 0, 0.062, 0.17, 0.062, 9)
    for (const d of [-1, 1]) ball(g, '#8cc756', d * 0.045, -0.05, 0, 0.04, 0.12, 0.055, 7).rotation.z = -d * 0.3
  } else if (id === 'carrot') {
    rod(g, '#ff7a2e', [0, -0.15, 0], [0, 0.1, 0], 0.018, 0.062, 9)
    for (const d of [-1, 0, 1]) blade(g, d ? leaf : green, 0, 0.1, 0, d * 1.4, 1.2, 0.16, 0.034)
  }
  return g
}
