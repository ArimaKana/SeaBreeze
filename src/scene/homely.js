// The original "奶油原木" set: cream-painted bodies, honey-coloured tops, turned
// legs and brass fittings. Every piece faces +z and stands on y = 0.
import { group, box, ball, cyl, rod, ring, lathe, turn, tau } from './shapes.js'
import { tintHex } from './geometry.js'
import { fruitModel } from './nature.js'
import { bow } from './tailoring.js'

const honey = '#dfa05c',
  light = '#f2cb92',
  deep = '#b8723e',
  walnut = '#8d5736',
  cream = '#fff6e2',
  ivory = '#f5e4c3',
  linen = '#fffbef',
  brass = '#e8b548',
  mint = '#86cfb0',
  sage = '#5fae92',
  coral = '#ef7d62',
  blush = '#fbc0b1',
  butter = '#ffd680',
  blue = '#4f93a6',
  ink = '#43555c',
  glass = '#a3dde6',
  shine = '#d9f4f6',
  leaf = '#5fae5a'
const sides = [-1, 1]

// ── Joinery ───────────────────────────────────────────────────────
// Four turned legs, leaning outwards a little, with brass shoes.
function legs(p, w, d, h, lean = 0.05, r = 0.052, c = deep) {
  for (const i of sides)
    for (const j of sides) {
      const x = i * (w / 2 - r),
        z = j * (d / 2 - r)
      const foot = [x + i * lean, 0.045, z + j * lean]
      rod(p, c, foot, [x, h, z], r * 0.6, r, 10)
      rod(p, brass, [x + i * lean * 1.1, 0, z + j * lean * 1.1], foot, r * 0.56, r * 0.66, 10)
    }
}
// A table top glued up from boards of slightly different tones.
function boards(p, y, w, d, t = 0.075, n = 3) {
  box(p, honey, 0, y - t * 0.2, 0, w, t * 0.8, d, 0.03)
  const each = (d - 0.02) / n
  for (let i = 0; i < n; i++)
    box(
      p,
      [light, tintHex(light, -0.06), tintHex(light, 0.12)][i % 3],
      0,
      y + t * 0.22,
      (i - (n - 1) / 2) * each,
      w - 0.012,
      t * 0.56,
      each - 0.008,
      0.016,
    )
}
function knob(p, x, y, z, s = 1) {
  cyl(p, brass, x, y, z + 0.012, 0.017 * s, 0.03, 0.017 * s, 8).rotation.x = turn
  ball(p, brass, x, y, z + 0.034, 0.03 * s, 0.03 * s, 0.022 * s, 8)
}
function pull(p, x, y, z, w = 0.16) {
  rod(p, brass, [x - w / 2, y, z + 0.034], [x + w / 2, y, z + 0.034], 0.013, 0.013, 8)
  for (const s of sides) rod(p, brass, [x + (s * w) / 2, y, z], [x + (s * w) / 2, y, z + 0.034], 0.012, 0.012, 7)
}
// A framed door or drawer front with a recessed panel.
function front(p, x, y, z, w, h, c = cream, inset = ivory) {
  box(p, c, x, y, z, w, h, 0.045, 0.014)
  box(p, tintHex(inset, -0.1), x, y, z + 0.019, w - 0.1, h - 0.1, 0.014, 0.006)
  box(p, inset, x, y, z + 0.022, w - 0.124, h - 0.124, 0.014, 0.006)
}
function drawer(p, x, y, z, w, h, wide = false) {
  box(p, light, x, y, z, w, h, 0.045, 0.018)
  box(p, tintHex(light, -0.1), x, y - h / 2 + 0.02, z + 0.02, w - 0.05, 0.01, 0.012)
  if (wide) pull(p, x, y, z + 0.022, Math.min(0.24, w * 0.42))
  else knob(p, x, y, z + 0.016)
}
// Painted body between legs and a wooden top. `h` is the height of the top.
function body(p, w, h, d = 0.66, foot = 0.17) {
  legs(p, w - 0.08, d - 0.05, foot + 0.02, 0.028)
  box(p, cream, 0, foot + (h - foot) / 2, 0, w, h - foot, d, 0.045)
  box(p, honey, 0, foot + 0.02, 0, w + 0.02, 0.045, d + 0.02, 0.016)
  boards(p, h, w + 0.07, d + 0.07, 0.075, 2)
}
// Round table on three splayed legs with a small lower shelf.
function roundTable(p, h, r, shelf = 0.2) {
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + 0.52,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    rod(p, deep, [x * 0.86, 0.04, z * 0.86], [x * 0.46, h - 0.04, z * 0.46], 0.032, 0.05, 10)
    ball(p, brass, x * 0.87, 0.03, z * 0.87, 0.04, 0.032, 0.04, 8)
  }
  cyl(p, honey, 0, shelf, 0, r * 0.68, 0.036, r * 0.68, 26)
  cyl(p, honey, 0, h - 0.02, 0, r, 0.05, r, 32)
  cyl(p, light, 0, h + 0.018, 0, r - 0.006, 0.036, r - 0.016, 32)
  for (const z of [-0.36, 0, 0.36])
    box(p, tintHex(light, -0.12), 0, h + 0.0365, z * r, 2 * r * Math.sqrt(1 - z * z * 1.05) - 0.07, 0.003, 0.009)
}

// ── Things that live on furniture ─────────────────────────────────
// A daisy facing +z.
function daisy(p, x, y, z, petals = linen, s = 1) {
  const g = group(p, x, y, z).setScale(s)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    ball(g, petals, 0.034 * Math.sin(a), 0.034 * Math.cos(a), 0, 0.02, 0.033, 0.012, 7).rotation.z = -a
  }
  ball(g, brass, 0, 0, 0.008, 0.022, 0.022, 0.014, 7)
}
const VASE = [
  [0, 0],
  [0.045, 0],
  [0.062, 0.045],
  [0.05, 0.1],
  [0.026, 0.135],
  [0.036, 0.16],
  [0, 0.155],
]
function bouquet(p, x, y, z, c = blue, s = 1) {
  const g = group(p, x, y, z).setScale(s)
  lathe(g, c, 0, 0, 0, VASE, 14)
  for (const [i, col] of [coral, linen, butter, blush, linen].entries()) {
    const a = i * 1.257,
      r = i ? 0.055 : 0.01,
      h = 0.29 + (i % 2) * 0.035
    rod(g, leaf, [0, 0.14, 0], [Math.sin(a) * r, h - 0.01, Math.cos(a) * r], 0.006, 0.006, 5)
    daisy(g, Math.sin(a) * r, h, Math.cos(a) * r + 0.012, col, 0.92)
  }
  for (const d of sides) ball(g, leaf, d * 0.05, 0.2, 0.01, 0.042, 0.013, 0.02, 7).rotation.z = d * 0.6
}
// A closed book lying flat on y, spine to the left, page block showing.
function book(p, x, y, z, w, h, d, c, yaw = 0) {
  const g = group(p, x, y + h / 2, z).setRotation(0, yaw, 0)
  box(g, c, 0, 0, 0, w, h, d, 0.006)
  box(g, linen, 0.011, 0, 0.006, w - 0.014, h - 0.016, d - 0.004, 0.003)
}
function mug(p, x, y, z, c = linen) {
  cyl(p, c, x, y + 0.045, z, 0.036, 0.09, 0.044, 14)
  cyl(p, '#7a4a33', x, y + 0.089, z, 0.034, 0.006, 0.034, 14)
  ring(p, c, x + 0.05, y + 0.045, z, 0.022, 0.009, 12)
}
function doily(p, y, r, c = linen, n = 14) {
  cyl(p, c, 0, y, 0, r, 0.008, r, 24)
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n
    ball(p, c, Math.sin(a) * r, y, Math.cos(a) * r, r * 0.16, 0.006, r * 0.16, 6)
  }
}
// A tuft of leaves growing out of whatever stands at y.
function sprig(p, x, y, z, n = 7, s = 1.1) {
  for (let k = 0; k < n; k++) {
    const v = group(p, x, y + k * 0.018 * s, z).setRotation(0, k * 2.4, 0)
    ball(v, k % 2 ? '#8cc653' : '#469a5c', 0.04 * s, 0.05 * s, 0, 0.03 * s, 0.08 * s, 0.022 * s, 7).rotation.z = -0.5
  }
}
function plate(p, x, y, z, r, c, rim) {
  cyl(p, rim, x, y + 0.008, z, r * 0.92, 0.014, r, 20)
  cyl(p, c, x, y + 0.016, z, r * 0.8, 0.008, r * 0.8, 20)
}
// A pleated lamp shade, wider at the bottom.
function shade(p, y, r1, r2, h, c, rib) {
  cyl(p, c, 0, y, 0, r1, h, r2, 28)
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18,
      x = Math.sin(a),
      z = Math.cos(a)
    rod(p, rib, [x * r1, y - h / 2, z * r1], [x * r2, y + h / 2, z * r2], 0.011, 0.008, 5)
  }
  ring(p, rib, 0, y - h / 2, 0, r1, 0.016, 26).rotation.x = turn
  ring(p, rib, 0, y + h / 2, 0, r2, 0.016, 26).rotation.x = turn
}
// Brass mixer tap standing on y, spout towards +z.
function tap(p, x, y, z, h = 0.3) {
  const neck = [x, y + h, z],
    bend = [x, y + h + 0.05, z + 0.08]
  cyl(p, brass, x, y + 0.02, z, 0.045, 0.04, 0.034, 12)
  rod(p, brass, [x, y, z], neck, 0.022, 0.02, 9)
  rod(p, brass, neck, bend, 0.02, 0.02, 9)
  rod(p, brass, bend, [x, y + h - 0.02, z + 0.17], 0.02, 0.02, 9)
  ball(p, brass, ...neck, 0.022, 0.022, 0.022, 8)
  ball(p, brass, ...bend, 0.021, 0.021, 0.021, 8)
  for (const s of sides) {
    cyl(p, brass, x + s * 0.11, y + 0.035, z, 0.018, 0.07, 0.018, 8)
    rod(p, linen, [x + s * 0.11 - 0.03, y + 0.075, z], [x + s * 0.11 + 0.03, y + 0.075, z], 0.013, 0.013, 7)
  }
}
function glint(p, x, y, z, s = 1) {
  box(p, shine, x, y, z, 0.05 * s, 0.26 * s, 0.004).rotation.z = 0.5
  box(p, shine, x + 0.09 * s, y - 0.03 * s, z, 0.022 * s, 0.17 * s, 0.004).rotation.z = 0.5
}

// ── Living room ───────────────────────────────────────────────────
function couch(p, w, n, c, pad, dark) {
  legs(p, w - 0.2, 0.62, 0.17, 0.045, 0.056)
  box(p, c, 0, 0.28, 0, w - 0.1, 0.24, 0.78, 0.09)
  box(p, c, 0, 0.64, -0.315, w - 0.12, 0.76, 0.2, 0.1)
  const each = (w - 0.42) / n
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * each
    box(p, pad, x, 0.452, 0.07, each - 0.014, 0.19, 0.66, 0.085)
    const back = group(p, x, 0.742, -0.175).setRotation(-0.16, 0, 0)
    box(back, pad, 0, 0, 0, each - 0.02, 0.47, 0.19, 0.092)
    for (const a of sides)
      for (const b of sides) ball(back, dark, a * each * 0.2, b * 0.085, 0.094, 0.022, 0.022, 0.012, 7)
  }
  // Rolled arms, with a round button on the front of each.
  for (const s of sides) {
    const x = s * (w / 2 - 0.115)
    box(p, c, x, 0.39, 0.04, 0.19, 0.4, 0.74, 0.07)
    cyl(p, c, x, 0.6, 0.04, 0.128, 0.72, 0.128, 18).rotation.x = turn
    for (const z of [-0.32, 0.4]) ball(p, c, x, 0.6, z, 0.128, 0.128, 0.03, 14)
    ring(p, dark, x, 0.6, 0.424, 0.082, 0.011, 20)
    ball(p, dark, x, 0.6, 0.428, 0.024, 0.024, 0.012, 8)
  }
}
// Big split leaves on arching stems.
function monstera(g, y, n, len) {
  const lobes = [
    [0.09, 0, 0.13],
    [0.05, 0.075, 0.085],
    [0.05, -0.075, 0.085],
    [0.15, 0.05, 0.075],
    [0.15, -0.05, 0.075],
  ]
  for (let i = 0; i < n; i++) {
    const up = 0.5 + (i / n) * 0.75,
      v = group(g, 0, y, 0).setRotation(0, i * 2.4, 0),
      tip = [Math.cos(up) * len * 0.62, Math.sin(up) * len * 0.95 + 0.05, 0]
    rod(v, '#5da64c', [0, 0, 0], tip, 0.014, 0.01, 5)
    const pad = group(v, ...tip).setRotation(0, 0, up - 0.85)
    for (const [dx, dz, r] of lobes)
      ball(pad, ['#3f9159', '#68b34e', '#4fa257'][i % 3], dx, 0, dz, r, 0.018, r * 0.72, 8)
    ball(pad, '#a6d66b', 0.09, 0.015, 0, 0.12, 0.007, 0.01, 6)
  }
}
const living = {
  sofa(p) {
    couch(p, 1.88, 2, sage, '#a9e0c6', '#3f8d74')
    for (const [x, c, d, lean] of [
      [-0.5, linen, butter, 0.26],
      [0.48, butter, coral, -0.22],
    ]) {
      const pillow = group(p, x, 0.69, 0.02).setRotation(-0.24, -lean * 0.5, lean)
      box(pillow, c, 0, 0, 0, 0.37, 0.36, 0.17, 0.08)
      daisy(pillow, 0, 0, 0.088, d, 1.7)
    }
    // A knitted throw with a fringe over one arm.
    box(p, linen, 0.825, 0.735, 0.12, 0.2, 0.03, 0.34, 0.014)
    box(p, linen, 0.955, 0.53, 0.12, 0.026, 0.42, 0.34, 0.012)
    for (const y of [0.42, 0.5]) box(p, coral, 0.971, y, 0.12, 0.008, 0.028, 0.34)
    for (let i = 0; i < 6; i++) {
      const z = -0.02 + i * 0.056
      rod(p, linen, [0.957, 0.33, z], [0.96, 0.26, z], 0.011, 0.014, 5)
    }
  },
  seat(p) {
    couch(p, 0.97, 1, coral, blush, '#c9563f')
    const pillow = group(p, 0.02, 0.67, 0.04).setRotation(-0.25, 0.1, 0.1)
    ball(pillow, butter, 0, 0, 0, 0.17, 0.17, 0.08, 16)
    ring(pillow, '#f0a43a', 0, 0, 0.012, 0.162, 0.012, 22)
    ball(pillow, '#f0a43a', 0, 0, 0.076, 0.03, 0.03, 0.018, 8)
  },
  lowtable(p) {
    roundTable(p, 0.43, 0.47, 0.17)
    doily(p, 0.472, 0.17)
    bouquet(p, -0.07, 0.474, -0.06, blue, 0.95)
    book(p, 0.17, 0.468, 0.15, 0.24, 0.04, 0.17, coral, 0.35)
    book(p, 0.165, 0.508, 0.145, 0.2, 0.035, 0.15, blue, -0.12)
    mug(p, -0.24, 0.468, 0.18, butter)
    book(p, 0.04, 0.188, 0.08, 0.3, 0.035, 0.22, mint, 0.2)
  },
  shelf(p) {
    legs(p, 1.76, 0.56, 0.16, 0.02)
    box(p, ivory, 0, 1.03, -0.27, 1.78, 1.76, 0.06)
    for (const s of sides) box(p, honey, s * 0.885, 1.02, 0, 0.09, 1.78, 0.62, 0.024)
    for (const y of [0.15, 0.62, 1.07, 1.51]) box(p, light, 0, y, 0, 1.74, 0.062, 0.6, 0.014)
    // Crown with a scalloped valance.
    boards(p, 1.93, 1.94, 0.7, 0.08, 2)
    for (let i = 0; i < 9; i++) cyl(p, cream, (i - 4) * 0.19, 1.865, 0.29, 0.094, 0.026, 0.094, 14).rotation.x = turn
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.43
      front(p, x, 0.385, 0.29, 0.415, 0.4)
      knob(p, x + (i % 2 ? -0.15 : 0.15), 0.4, 0.31)
    }
    // Books in loose groups, broken up by small keepsakes.
    const rows = [
      [0.651, [-0.78, 7], [0.36, 4]],
      [1.101, [-0.42, 5], [0.42, 4]],
      [1.541, [-0.78, 4], [0.06, 6]],
    ]
    for (const [r, [y, ...runs]] of rows.entries())
      for (const [x0, n] of runs)
        for (let j = 0; j < n; j++) {
          const h = 0.24 + ((r * 73 + j * 37) % 90) / 1000,
            c = [blue, butter, mint, linen, walnut, coral][(r * 5 + j * 5) % 6],
            g = group(p, x0 + j * 0.107, y, 0.03)
          // The last book of a run leans against the others.
          if (j === n - 1) g.setRotation(0, 0, 0.2)
          box(g, c, 0, h / 2, 0, 0.094, h, 0.34, 0.01)
          box(g, c === linen ? coral : linen, 0, h * 0.74, 0.171, 0.095, 0.022, 0.006)
        }
    cyl(p, coral, 0.15, 0.71, 0.08, 0.06, 0.11, 0.08, 14)
    sprig(p, 0.15, 0.76, 0.08, 8, 1.3)
    cyl(p, brass, -0.68, 1.115, 0.05, 0.07, 0.03, 0.05, 12)
    ball(p, blue, -0.68, 1.26, 0.05, 0.1, 0.1, 0.1, 14)
    ball(p, '#87c045', -0.71, 1.29, 0.13, 0.042, 0.04, 0.026, 7)
    ball(p, '#87c045', -0.64, 1.23, 0.13, 0.042, 0.04, 0.026, 7)
    ring(p, brass, -0.68, 1.26, 0.05, 0.112, 0.008, 20).rotation.y = 0.5
    const frame = group(p, 0.25, 1.23, 0.1).setRotation(-0.14, 0, 0)
    box(frame, brass, 0, 0, 0, 0.19, 0.23, 0.026, 0.01)
    box(frame, glass, 0, 0, 0.012, 0.14, 0.18, 0.01, 0.003)
    ball(frame, butter, 0.02, 0.035, 0.018, 0.03, 0.03, 0.006, 8)
    box(frame, leaf, 0, -0.06, 0.018, 0.14, 0.06, 0.006)
    ball(p, honey, -0.2, 1.625, 0.08, 0.085, 0.085, 0.085, 12)
    ball(p, honey, -0.2, 1.735, 0.1, 0.07, 0.066, 0.066, 12)
    for (const s of sides) ball(p, honey, -0.2 + s * 0.052, 1.79, 0.09, 0.026, 0.026, 0.018, 8)
    ball(p, butter, -0.2, 1.72, 0.162, 0.03, 0.022, 0.016, 7)
  },
  tv(p) {
    body(p, 1.82, 0.5, 0.66, 0.15)
    for (const s of sides) {
      for (let i = 0; i < 9; i++)
        box(p, i % 2 ? light : tintHex(light, -0.05), s * 0.6 + (i - 4) * 0.057, 0.315, 0.335, 0.05, 0.24, 0.03, 0.012)
      knob(p, s * 0.33, 0.32, 0.335)
    }
    box(p, '#d9c39a', 0, 0.315, 0.332, 0.5, 0.24, 0.012)
    box(p, ink, 0, 0.27, 0.31, 0.34, 0.07, 0.09, 0.016)
    for (const x of [-0.1, -0.05]) ball(p, butter, x, 0.275, 0.357, 0.01, 0.01, 0.006, 6)
    // A round-cornered wooden set with a rabbit-ear aerial.
    for (const s of sides) box(p, walnut, s * 0.42, 0.565, 0, 0.1, 0.06, 0.34, 0.02)
    box(p, honey, 0, 0.97, 0, 1.26, 0.78, 0.42, 0.12)
    box(p, cream, 0, 0.97, 0.19, 1.16, 0.68, 0.06, 0.09)
    box(p, walnut, -0.14, 0.97, 0.212, 0.82, 0.58, 0.04, 0.07)
    box(p, '#35525f', -0.14, 0.97, 0.222, 0.76, 0.52, 0.05, 0.1)
    box(p, '#6f97a5', -0.37, 1.07, 0.249, 0.07, 0.2, 0.005).rotation.z = 0.6
    box(p, '#6f97a5', -0.28, 1.04, 0.249, 0.028, 0.15, 0.005).rotation.z = 0.6
    for (const y of [1.16, 1.02]) {
      cyl(p, brass, 0.43, y, 0.235, 0.056, 0.05, 0.05, 16).rotation.x = turn
      box(p, walnut, 0.43, y, 0.265, 0.012, 0.07, 0.01)
    }
    for (let i = 0; i < 4; i++) box(p, tintHex(ivory, -0.25), 0.43, 0.75 + i * 0.045, 0.222, 0.15, 0.016, 0.01, 0.004)
    ball(p, walnut, 0, 1.37, -0.02, 0.09, 0.05, 0.07, 10)
    for (const s of sides) {
      rod(p, brass, [0, 1.38, -0.02], [s * 0.26, 1.72, -0.06], 0.01, 0.007, 6)
      ball(p, coral, s * 0.263, 1.725, -0.06, 0.024, 0.024, 0.024, 8)
    }
    cyl(p, coral, 0.78, 0.585, 0.02, 0.06, 0.1, 0.078, 14)
    sprig(p, 0.78, 0.63, 0.02, 8, 1.25)
  },
  radio(p) {
    body(p, 0.78, 0.585, 0.64)
    drawer(p, 0, 0.385, 0.33, 0.66, 0.3, true)
    box(p, mint, 0, 0.87, 0, 0.72, 0.46, 0.42, 0.13)
    box(p, cream, 0, 0.87, 0.196, 0.64, 0.38, 0.05, 0.09)
    cyl(p, walnut, -0.13, 0.87, 0.212, 0.143, 0.05, 0.143, 22).rotation.x = turn
    ring(p, brass, -0.13, 0.87, 0.24, 0.143, 0.014, 24)
    for (let i = 0; i < 4; i++)
      box(p, light, -0.13, 0.795 + i * 0.05, 0.24, [0.17, 0.23, 0.23, 0.17][i], 0.017, 0.012, 0.005)
    for (const y of [0.78, 0.89]) {
      cyl(p, brass, 0.19, y, 0.235, 0.045, 0.05, 0.04, 14).rotation.x = turn
      box(p, walnut, 0.19, y, 0.264, 0.01, 0.055, 0.008)
    }
    box(p, glass, 0.19, 0.99, 0.222, 0.17, 0.06, 0.014, 0.006)
    box(p, coral, 0.165, 0.99, 0.231, 0.012, 0.05, 0.006)
    for (const s of sides) cyl(p, brass, s * 0.2, 1.11, 0, 0.018, 0.09, 0.018, 8)
    rod(p, walnut, [-0.22, 1.16, 0], [0.22, 1.16, 0], 0.028, 0.028, 10)
    rod(p, ink, [-0.24, 1.07, -0.14], [0.03, 1.45, -0.14], 0.013, 0.009, 6)
    ball(p, coral, 0.03, 1.455, -0.14, 0.024, 0.024, 0.024, 8)
  },
  gramophone(p) {
    body(p, 0.78, 0.585, 0.64)
    for (const s of sides) {
      front(p, s * 0.172, 0.385, 0.32, 0.33, 0.33)
      knob(p, s * 0.045, 0.39, 0.34)
    }
    box(p, walnut, 0, 0.69, 0, 0.64, 0.14, 0.56, 0.03)
    box(p, honey, 0, 0.762, 0, 0.6, 0.02, 0.52, 0.01)
    cyl(p, ink, 0.02, 0.785, 0.03, 0.232, 0.026, 0.232, 30)
    for (const r of [0.2, 0.16, 0.12]) ring(p, '#5f747c', 0.02, 0.799, 0.03, r, 0.004, 28).rotation.x = turn
    cyl(p, coral, 0.02, 0.8, 0.03, 0.078, 0.008, 0.078, 18)
    ball(p, brass, 0.02, 0.81, 0.03, 0.013, 0.013, 0.013, 7)
    rod(p, brass, [-0.24, 0.77, -0.2], [-0.24, 1.06, -0.2], 0.026, 0.024, 10)
    rod(p, brass, [-0.24, 1.06, -0.2], [-0.15, 1.17, -0.11], 0.03, 0.044, 12)
    // The horn opens like a flower, petal by petal.
    const horn = group(p, -0.15, 1.17, -0.11).setRotation(1.02, 0.75, 0)
    const bell = [
      [0.044, 0],
      [0.06, 0.12],
      [0.1, 0.25],
      [0.18, 0.36],
      [0.27, 0.42],
    ]
    lathe(horn, brass, 0, 0, 0, bell, 24)
    lathe(
      horn,
      '#c98b34',
      0,
      0.006,
      0,
      bell.map(([r, y]) => [r - 0.009, y + 0.006]),
      24,
    )
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      ball(horn, '#f3c65a', Math.sin(a) * 0.262, 0.425, Math.cos(a) * 0.262, 0.118, 0.018, 0.062, 10).rotation.y = a
    }
    rod(p, brass, [-0.22, 0.95, -0.18], [0.1, 0.815, 0.12], 0.011, 0.011, 6)
    box(p, brass, 0.105, 0.812, 0.125, 0.04, 0.026, 0.06, 0.008)
    rod(p, brass, [0.32, 0.69, 0.08], [0.4, 0.69, 0.08], 0.012, 0.012, 6)
    rod(p, brass, [0.4, 0.69, 0.08], [0.4, 0.78, 0.08], 0.012, 0.012, 6)
    ball(p, coral, 0.4, 0.79, 0.08, 0.026, 0.026, 0.026, 8)
  },
  lampstand(p) {
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3 + 0.5,
        x = Math.sin(a),
        z = Math.cos(a)
      rod(p, deep, [x * 0.3, 0.02, z * 0.3], [x * 0.02, 1.02, z * 0.02], 0.022, 0.028, 9)
      ball(p, brass, x * 0.3, 0.022, z * 0.3, 0.03, 0.022, 0.03, 8)
    }
    ball(p, brass, 0, 1.02, 0, 0.06, 0.05, 0.06, 12)
    cyl(p, brass, 0, 1.18, 0, 0.018, 0.34, 0.018, 8)
    shade(p, 1.49, 0.35, 0.2, 0.38, '#ffe3a0', '#f3bd5b')
    ball(p, linen, 0, 1.31, 0, 0.09, 0.09, 0.09, 12)
    ball(p, brass, 0, 1.71, 0, 0.032, 0.036, 0.032, 8)
    rod(p, brass, [0.1, 1.31, 0.2], [0.1, 1.13, 0.2], 0.006, 0.006, 5)
    ball(p, coral, 0.1, 1.12, 0.2, 0.022, 0.028, 0.022, 8)
  },
  pot(p) {
    const g = group(p).setScale(0.88)
    cyl(g, honey, 0, 0.025, 0, 0.27, 0.05, 0.3, 22)
    const urn = [
      [0, 0],
      [0.2, 0],
      [0.265, 0.13],
      [0.275, 0.27],
      [0.25, 0.35],
      [0, 0.35],
    ]
    lathe(g, '#e9775a', 0, 0.05, 0, urn, 26)
    cyl(g, '#f59074', 0, 0.395, 0, 0.282, 0.075, 0.292, 26)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      ball(g, cream, Math.sin(a) * 0.272, 0.235, Math.cos(a) * 0.272, 0.034, 0.034, 0.014, 7).rotation.y = a
    }
    cyl(g, '#643d2a', 0, 0.426, 0, 0.25, 0.03, 0.25, 20)
    monstera(g, 0.43, 8, 0.36)
  },
  plantstand(p) {
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4 + 0.785,
        x = Math.sin(a),
        z = Math.cos(a)
      rod(p, deep, [x * 0.29, 0, z * 0.29], [x * 0.23, 0.42, z * 0.23], 0.022, 0.028, 8)
    }
    ring(p, honey, 0, 0.2, 0, 0.255, 0.018, 24).rotation.x = turn
    const pot = [
      [0, 0],
      [0.18, 0],
      [0.235, 0.1],
      [0.25, 0.22],
      [0.235, 0.32],
      [0, 0.32],
    ]
    lathe(p, sage, 0, 0.16, 0, pot, 24)
    for (const [y, r] of [
      [0.3, 0.244],
      [0.35, 0.249],
      [0.478, 0.23],
    ])
      ring(p, cream, 0, y, 0, r, 0.013, 26).rotation.x = turn
    cyl(p, '#643d2a', 0, 0.475, 0, 0.215, 0.02, 0.215, 20)
    rod(p, walnut, [0, 0.46, 0], [0.03, 1.4, 0], 0.03, 0.018, 8)
    for (let i = 0; i < 13; i++) {
      const s = 1 - Math.max(0, i - 8) * 0.1,
        v = group(p, 0.02, 0.72 + i * 0.056, 0).setRotation(0, i * 2.4, 0),
        blade = group(v, 0.045, 0, 0).setRotation(0, 0, 0.42 + i * 0.05)
      ball(blade, ['#3f9159', '#57a951', '#7cbd4a'][i % 3], 0.15 * s, 0, 0, 0.165 * s, 0.02, 0.105 * s, 9)
      ball(blade, '#a6d66b', 0.14 * s, 0.017, 0, 0.13 * s, 0.006, 0.01, 6)
    }
  },
  rug(p) {
    const tones = [linen, '#f7c98c', mint, linen, coral, linen, '#f7c98c', mint]
    cyl(p, '#f0dcb6', 0, 0.012, 0, 0.92, 0.024, 0.92, 40)
    for (const [i, c] of tones.entries())
      ring(p, c, 0, 0.024, 0, 0.885 - i * 0.112, 0.058, 40).setScale(1, 1, 0.36).rotation.x = turn
    ball(p, coral, 0, 0.028, 0, 0.055, 0.02, 0.055, 12)
    for (let i = 0; i < 28; i++) {
      const a = (i * tau) / 28
      ball(p, linen, Math.sin(a) * 0.955, 0.014, Math.cos(a) * 0.955, 0.022, 0.012, 0.045, 6).rotation.y = a
    }
  },
  carpet(p) {
    box(p, '#f39a86', 0, 0.018, 0, 1.92, 0.034, 1.86, 0.026)
    box(p, linen, 0, 0.034, 0, 1.76, 0.012, 1.7, 0.02)
    box(p, '#ffd3c4', 0, 0.039, 0, 1.64, 0.012, 1.58, 0.02)
    // Stripes with a row of diamonds running between them.
    for (const z of [-0.6, -0.2, 0.2, 0.6]) box(p, linen, 0, 0.045, z, 1.62, 0.008, 0.1)
    for (const z of [-0.4, 0, 0.4])
      for (let i = 0; i < 6; i++) {
        box(p, z ? coral : sage, (i - 2.5) * 0.27, 0.046, z, 0.1, 0.008, 0.1).rotation.y = 0.785
        box(p, linen, (i - 2.5) * 0.27, 0.049, z, 0.042, 0.008, 0.042).rotation.y = 0.785
      }
    for (const s of sides)
      for (let i = 0; i < 16; i++) box(p, linen, s * 0.96, 0.012, (i - 7.5) * 0.114, 0.07, 0.014, 0.034, 0.006)
  },
}

// ── Bedroom ───────────────────────────────────────────────────────
function mattress(p, w, quilt, trim) {
  legs(p, w - 0.06, 1.8, 0.2, 0.01, 0.06)
  box(p, honey, 0, 0.26, 0.01, w, 0.17, 1.86, 0.05)
  box(p, linen, 0, 0.42, 0.01, w - 0.04, 0.21, 1.78, 0.09)
  box(p, light, 0, 0.36, 0.925, w + 0.01, 0.36, 0.085, 0.04)
  // Quilt, turned back at the top to show its lining.
  box(p, quilt, 0, 0.515, 0.315, w + 0.03, 0.2, 1.14, 0.1)
  box(p, linen, 0, 0.575, -0.2, w + 0.045, 0.14, 0.24, 0.068)
  box(p, trim, 0, 0.583, -0.095, w + 0.04, 0.125, 0.035, 0.016)
}
const bedroom = {
  bed(p) {
    mattress(p, 0.93, mint, sage)
    // The headboard is a cloud.
    for (const [x, y, r] of [
      [-0.31, 0.72, 0.2],
      [0.31, 0.7, 0.19],
      [-0.1, 0.89, 0.25],
      [0.16, 0.86, 0.22],
      [0, 0.68, 0.28],
    ])
      ball(p, linen, x, y, -0.9, r, r, 0.075, 18)
    box(p, linen, 0, 0.5, -0.9, 0.9, 0.34, 0.13, 0.06)
    // It is fast asleep.
    for (const s of sides) {
      rod(p, ink, [s * 0.15, 0.86, -0.818], [s * 0.11, 0.838, -0.816], 0.009, 0.009, 6)
      rod(p, ink, [s * 0.07, 0.86, -0.816], [s * 0.11, 0.838, -0.816], 0.009, 0.009, 6)
      ball(p, blush, s * 0.19, 0.8, -0.822, 0.042, 0.028, 0.012, 9)
    }
    box(p, linen, 0, 0.595, -0.6, 0.66, 0.16, 0.38, 0.078)
    box(p, butter, 0.02, 0.655, -0.46, 0.4, 0.13, 0.24, 0.062).setRotation(-0.5, 0.05, 0)
    for (const [x, z] of [
      [-0.27, 0.1],
      [0.22, 0.22],
      [-0.14, 0.45],
      [0.3, 0.6],
      [-0.31, 0.75],
    ]) {
      ball(p, linen, x - 0.045, 0.612, z, 0.05, 0.012, 0.036, 8)
      ball(p, linen, x + 0.012, 0.613, z - 0.016, 0.06, 0.013, 0.044, 8)
      ball(p, linen, x + 0.066, 0.612, z + 0.004, 0.043, 0.011, 0.032, 8)
    }
  },
  double(p) {
    const w = 1.82
    mattress(p, w, '#f08a70', butter)
    // Upholstered headboard with upright channels under a gentle arch.
    for (let i = 0; i < 9; i++) {
      const h = 0.62 + 0.2 * Math.cos((i - 4) * 0.36)
      box(p, i % 2 ? '#fcd0bf' : blush, (i - 4) * 0.19, 0.34 + h / 2, -0.88, 0.196, h, 0.15, 0.07)
    }
    for (const s of sides) {
      rod(p, deep, [s * 0.92, 0, -0.9], [s * 0.92, 0.95, -0.9], 0.04, 0.034, 10)
      ball(p, brass, s * 0.92, 0.98, -0.9, 0.05, 0.05, 0.05, 10)
      box(p, linen, s * 0.43, 0.6, -0.6, 0.72, 0.17, 0.4, 0.084)
      box(p, s < 0 ? butter : mint, s * 0.31, 0.665, -0.44, 0.4, 0.14, 0.25, 0.066).setRotation(-0.5, 0, 0)
    }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5 - (j % 2); i++) {
        const x = (i - 2 + (j % 2) / 2) * 0.35
        daisy(group(p, x, 0.617, 0.12 + j * 0.2).setRotation(-turn, 0, 0), 0, 0, 0, linen, 1.15)
      }
    box(p, linen, 0, 0.6, 0.755, w + 0.06, 0.06, 0.26, 0.028)
    for (const z of [0.68, 0.83]) box(p, butter, 0, 0.633, z, w + 0.05, 0.008, 0.03)
  },
  closet(p) {
    legs(p, 1.78, 0.58, 0.16, 0.015, 0.06)
    box(p, cream, 0, 0.99, 0, 1.82, 1.68, 0.64, 0.05)
    box(p, honey, 0, 0.17, 0, 1.85, 0.06, 0.67, 0.02)
    boards(p, 1.855, 1.95, 0.76, 0.085, 2)
    const inner = tintHex(light, -0.12)
    for (const s of sides) {
      const x = s * 0.45
      // Arched door with slats above and a plain panel below.
      box(p, light, x, 1.15, 0.328, 0.85, 1.24, 0.05, 0.022)
      box(p, inner, x, 1.17, 0.35, 0.64, 0.64, 0.018, 0.008)
      cyl(p, inner, x, 1.42, 0.35, 0.32, 0.018, 0.32, 26).rotation.x = turn
      for (let i = 0; i < 9; i++) {
        const y = 0.9 + i * 0.087,
          half = y > 1.42 ? Math.sqrt(Math.max(0, 0.3 ** 2 - (y - 1.42) ** 2)) : 0.3
        if (half > 0.06) box(p, cream, x, y, 0.366, half * 2, 0.056, 0.022, 0.008).rotation.x = 0.3
      }
      box(p, cream, x, 0.695, 0.355, 0.64, 0.2, 0.016, 0.006)
      daisy(p, x, 0.695, 0.37, coral, 1.5)
      pull(group(p, s * 0.075, 1.12, 0.352).setRotation(0, 0, turn), 0, 0, 0, 0.2)
      drawer(p, x, 0.365, 0.332, 0.85, 0.27, true)
    }
    // Hat box and suitcase on top.
    cyl(p, blush, -0.52, 2.0, -0.02, 0.22, 0.2, 0.22, 24)
    cyl(p, coral, -0.52, 2.1, -0.02, 0.235, 0.06, 0.235, 24)
    bow(group(p, -0.52, 2.15, -0.02).setRotation(-1.1, 0.3, 0).setScale(1.3), linen, false)
    box(p, walnut, 0.4, 2.01, -0.04, 0.66, 0.22, 0.4, 0.05)
    for (const x of [0.2, 0.6]) box(p, butter, x, 2.01, -0.04, 0.05, 0.228, 0.41, 0.01)
    rod(p, brass, [0.33, 2.02, 0.185], [0.47, 2.02, 0.185], 0.014, 0.014, 7)
  },
  side(p) {
    body(p, 0.8, 0.64, 0.64)
    for (const y of [0.49, 0.3]) drawer(p, 0, y, 0.325, 0.68, 0.17)
    // Alarm clock, bedtime books and a small vase.
    cyl(p, coral, 0.19, 0.775, -0.04, 0.09, 0.07, 0.09, 20).rotation.x = turn
    cyl(p, linen, 0.19, 0.775, 0, 0.07, 0.01, 0.07, 20).rotation.x = turn
    for (const s of sides) {
      ball(p, brass, 0.19 + s * 0.058, 0.868, -0.04, 0.035, 0.03, 0.035, 8)
      rod(p, brass, [0.19 + s * 0.05, 0.72, -0.04], [0.19 + s * 0.075, 0.68, -0.04], 0.011, 0.011, 5)
    }
    rod(p, ink, [0.19, 0.775, 0.008], [0.19, 0.82, 0.008], 0.006, 0.006, 5)
    rod(p, ink, [0.19, 0.775, 0.008], [0.222, 0.764, 0.008], 0.006, 0.006, 5)
    book(p, -0.14, 0.682, 0.13, 0.26, 0.045, 0.19, blue, -0.25)
    book(p, -0.135, 0.727, 0.13, 0.22, 0.035, 0.16, butter, 0.1)
    bouquet(p, -0.2, 0.68, -0.16, blush, 0.8)
  },
  dresser(p) {
    legs(p, 1.74, 0.58, 0.46, 0.02)
    for (const s of sides) {
      box(p, cream, s * 0.62, 0.5, 0, 0.54, 0.38, 0.6, 0.04)
      for (const y of [0.59, 0.42]) drawer(p, s * 0.62, y, 0.302, 0.46, 0.145)
    }
    box(p, cream, 0, 0.62, -0.02, 0.8, 0.14, 0.54, 0.03)
    drawer(p, 0, 0.62, 0.25, 0.62, 0.1)
    boards(p, 0.72, 1.9, 0.72, 0.075, 3)
    const face = group(p, 0, 1.22, -0.25)
    cyl(face, honey, 0, 0, 0, 0.4, 0.07, 0.4, 34).setScale(0.88, 1, 1.12).rotation.x = turn
    cyl(face, glass, 0, 0, 0.026, 0.345, 0.04, 0.345, 34).setScale(0.88, 1, 1.12).rotation.x = turn
    glint(face, -0.1, 0.06, 0.05, 1.2)
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.42
      ball(face, i % 2 ? blush : coral, Math.sin(a) * 0.35, Math.cos(a) * 0.445, 0.04, 0.045, 0.045, 0.03, 8)
      for (const s of sides) {
        const b = a + s * 0.1
        ball(face, leaf, Math.sin(b) * 0.35, Math.cos(b) * 0.445 - 0.01, 0.034, 0.035, 0.016, 0.014, 6)
      }
    }
    for (const s of sides) rod(p, deep, [s * 0.3, 0.74, -0.27], [s * 0.36, 1.2, -0.27], 0.022, 0.018, 8)
    // Perfume, a powder puff and a string of pearls.
    const flask = [
      [0, 0],
      [0.07, 0],
      [0.075, 0.06],
      [0.03, 0.12],
      [0.02, 0.15],
      [0, 0.15],
    ]
    lathe(p, blush, -0.62, 0.758, -0.06, flask, 14)
    ball(p, brass, -0.62, 0.93, -0.06, 0.028, 0.028, 0.028, 8)
    cyl(p, mint, -0.42, 0.785, 0.12, 0.08, 0.055, 0.08, 18)
    ball(p, linen, -0.42, 0.825, 0.12, 0.06, 0.03, 0.06, 10)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      ball(p, linen, 0.45 + Math.sin(a) * 0.1, 0.768, 0.12 + Math.cos(a) * 0.065, 0.016, 0.016, 0.016, 6)
    }
    book(p, 0.7, 0.758, -0.12, 0.24, 0.045, 0.18, coral, 0.2)
  },
  mirror(p) {
    for (const s of sides) {
      rod(p, deep, [s * 0.34, 0, 0.1], [s * 0.3, 0.5, 0], 0.028, 0.034, 9)
      ball(p, brass, s * 0.34, 0.02, 0.1, 0.034, 0.026, 0.034, 8)
    }
    rod(p, deep, [0, 1.3, -0.05], [0, 0.02, -0.34], 0.026, 0.024, 8)
    // Frame, bevel and glass share one outline: a box under a half circle.
    for (const [c, grow, z, t] of [
      [honey, 0.055, 0, 0.07],
      [light, 0.02, 0.026, 0.04],
      [glass, 0, 0.04, 0.03],
    ]) {
      box(p, c, 0, 0.91 - grow / 2, z, 0.6 + grow * 2, 1.3 + grow, t, 0.008)
      cyl(p, c, 0, 1.56, z, 0.3 + grow, t, 0.3 + grow, 30).rotation.x = turn
    }
    glint(p, -0.09, 1.3, 0.057, 1.7)
    for (let i = 0; i < 7; i++)
      for (const s of sides) {
        const a = (i - 3) * 0.32 + s * 0.07
        ball(
          p,
          i % 2 ? '#7fbd56' : leaf,
          Math.sin(a) * 0.35,
          1.56 + Math.cos(a) * 0.35,
          0.06,
          0.05,
          0.02,
          0.018,
          7,
        ).rotation.z = -a + s * 0.5
      }
    for (const [a, c] of [
      [-0.5, coral],
      [0, linen],
      [0.5, butter],
    ])
      daisy(p, Math.sin(a) * 0.35, 1.56 + Math.cos(a) * 0.35, 0.085, c, 1.1)
  },
  lampdesk(p) {
    // A mushroom night light with a speckled cap.
    cyl(p, honey, 0, 0.035, 0, 0.27, 0.07, 0.25, 26)
    cyl(p, light, 0, 0.076, 0, 0.235, 0.02, 0.225, 26)
    const stem = [
      [0, 0],
      [0.145, 0],
      [0.12, 0.1],
      [0.1, 0.24],
      [0.125, 0.36],
      [0, 0.38],
    ]
    const cap = [
      [0.35, 0],
      [0.36, 0.05],
      [0.31, 0.17],
      [0.2, 0.265],
      [0.08, 0.31],
      [0, 0.315],
    ]
    lathe(p, linen, 0, 0.08, 0, stem, 20)
    cyl(p, butter, 0, 0.42, 0, 0.32, 0.03, 0.345, 30)
    lathe(p, coral, 0, 0.42, 0, cap, 32)
    // Speckles sit on the cap: angle around it, angle from the top, size.
    for (const [a, t, r] of [
      [0.1, 0.72, 0.052],
      [1.3, 0.9, 0.042],
      [2.6, 0.72, 0.05],
      [3.9, 0.88, 0.044],
      [5.1, 0.76, 0.05],
      [0.8, 1.25, 0.036],
      [4.4, 1.25, 0.036],
      [5.7, 1.28, 0.034],
      [2, 1.25, 0.034],
      [3.2, 1.25, 0.032],
      [0, 0.06, 0.05],
    ]) {
      const out = Math.sin(t) * 0.35
      ball(p, linen, Math.sin(a) * out, 0.425 + Math.cos(t) * 0.305, Math.cos(a) * out, r, r * 0.7, r, 8)
    }
    for (const [x, z, s] of [
      [0.19, 0.11, 1],
      [-0.18, 0.13, 0.8],
    ]) {
      cyl(p, linen, x, 0.1 + 0.03 * s, z, 0.02 * s, 0.07 * s, 0.018 * s, 8)
      ball(p, butter, x, 0.1 + 0.07 * s, z, 0.05 * s, 0.035 * s, 0.05 * s, 9)
    }
  },
  desk(p) {
    for (const z of sides) {
      rod(p, deep, [-0.88, 0, z * 0.3], [-0.82, 0.68, z * 0.27], 0.03, 0.044, 10)
      ball(p, brass, -0.88, 0.02, z * 0.3, 0.036, 0.026, 0.036, 8)
    }
    rod(p, deep, [-0.85, 0.3, -0.28], [-0.85, 0.3, 0.28], 0.018, 0.018, 7)
    const chest = group(p, 0.6, 0, 0)
    legs(chest, 0.52, 0.56, 0.13, 0.015)
    box(chest, cream, 0, 0.4, 0, 0.58, 0.56, 0.62, 0.04)
    for (const y of [0.59, 0.42, 0.25]) drawer(chest, 0, y, 0.312, 0.5, 0.15)
    boards(p, 0.72, 1.92, 0.76, 0.075, 3)
    // A low shelf at the back for books and a plant.
    for (const x of [-0.86, 0.1, 0.86]) box(p, honey, x, 0.89, -0.26, 0.05, 0.27, 0.2, 0.014)
    box(p, light, 0, 1.035, -0.26, 1.8, 0.04, 0.23, 0.014)
    for (const [i, c] of [coral, butter, mint, blue, linen].entries())
      box(p, c, -0.76 + i * 0.075, 0.868 - (i % 2) * 0.015, -0.26, 0.062, 0.21 - (i % 2) * 0.03, 0.15, 0.008)
    cyl(p, coral, 0.62, 1.1, -0.26, 0.055, 0.09, 0.07, 12)
    sprig(p, 0.62, 1.14, -0.26)
    // Work in progress.
    box(p, linen, -0.22, 0.766, 0.12, 0.42, 0.016, 0.28, 0.006)
    box(p, ivory, -0.22, 0.774, 0.12, 0.008, 0.006, 0.28)
    for (let i = 0; i < 4; i++)
      for (const s of sides) box(p, '#b9c7d6', -0.22 + s * 0.105, 0.775, 0.04 + i * 0.055, 0.14, 0.004, 0.01)
    rod(p, coral, [-0.02, 0.787, 0.2], [0.04, 0.787, 0.02], 0.009, 0.009, 6)
    cyl(p, sage, 0.36, 0.815, -0.02, 0.05, 0.12, 0.056, 14)
    for (const [d, c] of [
      [-0.6, butter],
      [0.1, coral],
      [0.8, blue],
    ])
      rod(p, c, [0.36, 0.82, -0.02], [0.36 + d * 0.06, 0.98, -0.03], 0.009, 0.009, 5)
    mug(p, 0.56, 0.758, 0.16, coral)
    // Desk lamp.
    const elbow = [-0.76, 1.12, 0.03]
    cyl(p, sage, -0.7, 0.775, 0.08, 0.085, 0.035, 0.07, 18)
    rod(p, brass, [-0.7, 0.78, 0.08], elbow, 0.012, 0.012, 7)
    rod(p, brass, elbow, [-0.6, 1.25, 0.1], 0.012, 0.012, 7)
    ball(p, brass, ...elbow, 0.022, 0.022, 0.022, 8)
    rod(p, sage, [-0.62, 1.25, 0.1], [-0.54, 1.15, 0.14], 0.035, 0.1, 16)
  },
  stool(p) {
    legs(p, 0.4, 0.4, 0.43, 0.085, 0.044)
    ring(p, honey, 0, 0.2, 0, 0.222, 0.017, 26).rotation.x = turn
    cyl(p, honey, 0, 0.425, 0, 0.27, 0.05, 0.285, 28)
    cyl(p, light, 0, 0.452, 0, 0.285, 0.02, 0.28, 28)
    const cushion = [
      [0.2, 0],
      [0.272, 0.012],
      [0.285, 0.035],
      [0.262, 0.06],
      [0.12, 0.069],
      [0, 0.066],
    ]
    lathe(p, coral, 0, 0.455, 0, cushion, 28)
    ring(p, '#c9563f', 0, 0.472, 0, 0.278, 0.01, 28).rotation.x = turn
    ball(p, linen, 0, 0.522, 0, 0.034, 0.012, 0.034, 8)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      ball(p, '#f79c84', Math.sin(a) * 0.16, 0.521, Math.cos(a) * 0.16, 0.024, 0.008, 0.024, 6)
    }
  },
  clock(p) {
    // A slim longcase clock: base, waist with a pendulum, and an arched hood.
    box(p, walnut, 0, 0.05, 0, 0.66, 0.1, 0.46, 0.03)
    box(p, honey, 0, 0.25, 0, 0.58, 0.34, 0.4, 0.03)
    front(p, 0, 0.255, 0.2, 0.44, 0.24, light, cream)
    box(p, honey, 0, 0.75, 0, 0.44, 0.7, 0.33, 0.025)
    box(p, walnut, 0, 0.75, 0.158, 0.31, 0.56, 0.03, 0.012)
    box(p, '#5c3a2a', 0, 0.75, 0.168, 0.26, 0.5, 0.02, 0.008)
    rod(p, brass, [0, 1, 0.188], [0.035, 0.64, 0.188], 0.009, 0.009, 6)
    cyl(p, brass, 0.038, 0.61, 0.19, 0.066, 0.018, 0.066, 20).rotation.x = turn
    ball(p, butter, 0.038, 0.61, 0.2, 0.036, 0.036, 0.01, 10)
    box(p, honey, 0, 1.3, 0, 0.62, 0.46, 0.42, 0.04)
    cyl(p, honey, 0, 1.5, 0, 0.31, 0.42, 0.31, 28).rotation.x = turn
    box(p, light, 0, 1.085, 0, 0.68, 0.05, 0.48, 0.018)
    cyl(p, walnut, 0, 1.4, 0.2, 0.262, 0.04, 0.262, 30).rotation.x = turn
    cyl(p, linen, 0, 1.4, 0.212, 0.235, 0.03, 0.235, 30).rotation.x = turn
    ring(p, brass, 0, 1.4, 0.226, 0.243, 0.015, 30)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12,
        major = i % 3 === 0
      box(
        p,
        walnut,
        Math.sin(a) * 0.188,
        1.4 + Math.cos(a) * 0.188,
        0.23,
        major ? 0.022 : 0.012,
        major ? 0.05 : 0.032,
        0.008,
      ).rotation.z = -a
    }
    rod(p, ink, [0, 1.4, 0.238], [0, 1.56, 0.238], 0.011, 0.006, 6)
    rod(p, ink, [0, 1.4, 0.238], [0.1, 1.35, 0.238], 0.012, 0.008, 6)
    ball(p, coral, 0, 1.4, 0.24, 0.022, 0.022, 0.012, 8)
    ball(p, brass, 0, 1.84, 0, 0.036, 0.042, 0.036, 8)
    for (const s of sides) ball(p, brass, s * 0.27, 1.56, 0.1, 0.03, 0.036, 0.03, 8)
  },
  bear(p) {
    toy(p, false)
  },
  basket(p) {
    const side = [
      [0, 0],
      [0.26, 0],
      [0.32, 0.14],
      [0.375, 0.32],
      [0.385, 0.46],
      [0, 0.44],
    ]
    lathe(p, light, 0, 0, 0, side, 28)
    for (let i = 0; i < 5; i++)
      ring(
        p,
        i % 2 ? honey : tintHex(honey, 0.25),
        0,
        0.06 + i * 0.09,
        0,
        [0.287, 0.32, 0.349, 0.374, 0.385][i],
        0.026,
        30,
      ).rotation.x = turn
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14
      ball(p, linen, Math.sin(a) * 0.385, 0.44, Math.cos(a) * 0.385, 0.075, 0.055, 0.032, 8).rotation.y = a
    }
    ring(p, honey, 0, 0.47, 0, 0.365, 0.026, 28)
    bow(group(p, 0, 0.36, 0.41).setScale(1.5), coral, false)
    for (const [x, y, z, r, c] of [
      [-0.12, 0.53, 0.05, 0.145, coral],
      [0.14, 0.51, -0.06, 0.125, mint],
      [0.04, 0.5, 0.18, 0.095, butter],
    ]) {
      ball(p, c, x, y, z, r, r * 0.95, r, 14)
      for (const t of [-0.5, 0.1, 0.7])
        ring(p, tintHex(c, -0.12), x, y, z, r * 0.99, 0.006, 22).setRotation(t, t * 1.4, 0)
    }
    for (const [a, b] of [
      [
        [-0.3, 0.64, -0.1],
        [0.14, 0.74, 0.06],
      ],
      [
        [-0.28, 0.68, 0.02],
        [0.12, 0.7, -0.12],
      ],
    ]) {
      rod(p, deep, a, b, 0.009, 0.009, 6)
      ball(p, brass, ...a, 0.02, 0.02, 0.02, 7)
    }
  },
}

// ── Dining room and kitchen ───────────────────────────────────────
function burner(p, x, y, z) {
  cyl(p, ink, x, y, z, 0.14, 0.03, 0.14, 20)
  ring(p, '#6c8089', x, y + 0.018, z, 0.08, 0.012, 18).rotation.x = turn
  for (const a of [0, turn]) box(p, '#6c8089', x, y + 0.022, z, 0.26, 0.016, 0.02, 0.006).rotation.y = a
}
const LEG = [
  [0, 0],
  [0.04, 0],
  [0.034, 0.1],
  [0.052, 0.3],
  [0.062, 0.46],
  [0.04, 0.52],
  [0.062, 0.56],
  [0.06, 0.68],
  [0, 0.68],
]
const dining = {
  table(p) {
    for (const i of sides) for (const j of sides) lathe(p, deep, i * 0.79, 0, j * 0.255, LEG, 12)
    box(p, honey, 0, 0.625, 0, 1.6, 0.09, 0.54, 0.02)
    boards(p, 0.73, 1.92, 0.8, 0.085, 3)
    // Checked runner with a scalloped end, and two places laid.
    const check = '#f6a08d'
    box(p, linen, 0, 0.778, 0, 1.94, 0.008, 0.28, 0.003)
    for (let i = 0; i < 11; i++)
      box(p, check, (i - 5) * 0.172, 0.783, i % 2 ? -0.07 : 0.07, 0.172, 0.005, 0.14)
    for (const s of sides) {
      box(p, linen, s * 0.966, 0.69, 0, 0.012, 0.18, 0.28, 0.004)
      for (const z of [-0.093, 0, 0.093]) ball(p, check, s * 0.967, 0.6, z, 0.01, 0.045, 0.047, 8)
    }
    bouquet(p, 0, 0.783, 0, blue, 1.15)
    for (const s of sides) {
      const x = s * 0.52
      plate(p, x, 0.78, 0.22, 0.14, linen, s > 0 ? mint : blush)
      rod(p, brass, [x + 0.18, 0.785, 0.14], [x + 0.18, 0.785, 0.3], 0.008, 0.008, 5)
      ball(p, brass, x + 0.18, 0.786, 0.13, 0.018, 0.006, 0.026, 7)
      cyl(p, glass, s * 0.68, 0.82, -0.2, 0.034, 0.09, 0.042, 14)
    }
    // A bread roll for whoever sits down first.
    ball(p, '#eab468', -0.52, 0.825, 0.22, 0.085, 0.045, 0.06, 10)
    for (const d of [-0.03, 0.03]) box(p, '#c98743', -0.52 + d, 0.866, 0.22, 0.012, 0.008, 0.08).rotation.y = 0.5
  },
  chair(p) {
    legs(p, 0.5, 0.5, 0.43, 0.055, 0.044)
    for (const s of sides) rod(p, deep, [s * 0.24, 0.19, -0.24], [s * 0.24, 0.19, 0.24], 0.017, 0.017, 7)
    rod(p, deep, [-0.24, 0.19, 0], [0.24, 0.19, 0], 0.017, 0.017, 7)
    box(p, honey, 0, 0.445, 0, 0.6, 0.07, 0.58, 0.034)
    box(p, light, 0, 0.472, 0, 0.57, 0.03, 0.55, 0.014)
    box(p, mint, 0, 0.5, 0.02, 0.49, 0.056, 0.46, 0.027)
    ball(p, sage, 0, 0.529, 0.02, 0.022, 0.008, 0.022, 7)
    // Spindle back under a bent rail with a heart on it.
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.1,
        z = -0.3 + Math.abs(i - 2) * 0.014
      rod(p, deep, [x * 0.95, 0.47, z + 0.05], [x * 1.08, 1.01, z - 0.03], 0.014, 0.013, 7)
    }
    for (const s of sides) {
      rod(p, deep, [s * 0.25, 0.46, -0.23], [s * 0.285, 1.02, -0.29], 0.024, 0.022, 8)
      box(p, light, s * 0.2, 1.055, -0.31, 0.24, 0.16, 0.05, 0.024).rotation.y = -s * 0.2
      ball(p, coral, s * 0.026, 1.077, -0.306, 0.032, 0.032, 0.01, 8)
    }
    box(p, light, 0, 1.065, -0.334, 0.24, 0.175, 0.05, 0.024)
    box(p, coral, 0, 1.05, -0.307, 0.044, 0.044, 0.014, 0.004).rotation.z = 0.785
  },
  fridge(p) {
    for (const x of sides) for (const z of sides) cyl(p, ink, x * 0.28, 0.04, z * 0.24, 0.045, 0.08, 0.05, 10)
    const door = tintHex(mint, 0.16)
    box(p, mint, 0, 0.94, 0, 0.84, 1.76, 0.72, 0.17)
    box(p, door, 0, 1.45, 0.335, 0.78, 0.62, 0.08, 0.05)
    box(p, door, 0, 0.6, 0.335, 0.78, 0.98, 0.08, 0.05)
    for (const [y, h] of [
      [1.36, 0.28],
      [0.88, 0.3],
    ]) {
      rod(p, brass, [-0.28, y - h / 2, 0.41], [-0.28, y + h / 2, 0.41], 0.022, 0.022, 9)
      for (const s of sides) ball(p, brass, -0.28, y + (s * h) / 2, 0.39, 0.028, 0.028, 0.034, 8)
    }
    box(p, brass, 0.2, 1.66, 0.378, 0.22, 0.04, 0.014, 0.006)
    // A drawing and a shopping list held up by magnets.
    box(p, linen, 0.1, 1.42, 0.38, 0.24, 0.28, 0.01).rotation.z = 0.1
    ball(p, butter, 0.06, 1.47, 0.388, 0.04, 0.04, 0.006, 10)
    box(p, leaf, 0.11, 1.35, 0.387, 0.18, 0.05, 0.006).rotation.z = 0.1
    ball(p, coral, 0.12, 1.555, 0.392, 0.026, 0.026, 0.016, 8)
    box(p, butter, 0.16, 0.8, 0.38, 0.15, 0.15, 0.01).rotation.z = -0.12
    for (const d of [0, 0.035, 0.07]) box(p, walnut, 0.16, 0.765 + d, 0.387, 0.09, 0.008, 0.004).rotation.z = -0.12
    ball(p, blue, 0.165, 0.87, 0.392, 0.024, 0.024, 0.014, 8)
    cyl(p, light, 0, 1.87, 0.02, 0.2, 0.11, 0.25, 22)
    for (let i = 0; i < 3; i++)
      ring(p, honey, 0, 1.835 + i * 0.035, 0.02, 0.212 + i * 0.018, 0.013, 24).rotation.x = turn
    fruitModel(p, 'apple', -0.09, 1.97, 0.05, 0.55)
    fruitModel(p, 'orange', 0.1, 1.965, 0.02, 0.55)
    fruitModel(p, 'peach', 0, 1.965, -0.09, 0.5)
  },
  sink(p) {
    legs(p, 0.78, 0.6, 0.14, 0.015)
    box(p, cream, 0, 0.46, 0, 0.84, 0.68, 0.66, 0.04)
    for (const s of sides) {
      front(p, s * 0.2, 0.34, 0.325, 0.38, 0.4)
      knob(p, s * 0.06, 0.37, 0.345)
      box(p, light, s * 0.385, 0.83, 0, 0.13, 0.07, 0.74, 0.02)
    }
    box(p, light, 0, 0.83, -0.29, 0.88, 0.07, 0.16, 0.02)
    // Apron-front basin.
    box(p, linen, 0, 0.71, 0.1, 0.66, 0.28, 0.58, 0.045)
    box(p, '#d7e9e8', 0, 0.835, 0.1, 0.56, 0.05, 0.46, 0.02)
    box(p, glass, 0, 0.848, 0.1, 0.52, 0.03, 0.42, 0.012)
    for (const [x, z, r] of [
      [-0.12, 0.17, 0.045],
      [-0.05, 0.21, 0.032],
      [-0.17, 0.1, 0.03],
    ])
      ball(p, linen, x, 0.865, z, r, r * 0.7, r, 8)
    tap(p, 0, 0.86, -0.25, 0.24)
    cyl(p, coral, -0.34, 0.92, -0.27, 0.036, 0.11, 0.03, 12)
    rod(p, linen, [-0.34, 0.97, -0.27], [-0.34, 1.02, -0.25], 0.01, 0.01, 6)
    for (let i = 0; i < 3; i++)
      cyl(p, i === 1 ? blush : linen, 0.36, 0.955, -0.3 + i * 0.07, 0.1, 0.014, 0.1, 18).rotation.x = turn - 0.1
    box(p, butter, 0.385, 0.885, 0.14, 0.07, 0.035, 0.1, 0.012)
    rod(p, brass, [-0.3, 0.56, 0.4], [0.3, 0.56, 0.4], 0.012, 0.012, 7)
    for (const s of sides) rod(p, brass, [s * 0.3, 0.56, 0.36], [s * 0.3, 0.56, 0.4], 0.012, 0.012, 6)
    box(p, coral, -0.14, 0.45, 0.405, 0.2, 0.24, 0.02, 0.008)
    for (const y of [0.37, 0.41]) box(p, linen, -0.14, y, 0.417, 0.2, 0.016, 0.004)
  },
  oven(p) {
    for (const x of sides) for (const z of sides) cyl(p, ink, x * 0.3, 0.04, z * 0.24, 0.04, 0.08, 0.046, 10)
    box(p, cream, 0, 0.45, 0, 0.84, 0.76, 0.68, 0.08)
    box(p, tintHex(cream, -0.06), 0, 0.845, 0, 0.87, 0.05, 0.72, 0.02)
    box(p, cream, 0, 0.98, -0.31, 0.84, 0.26, 0.09, 0.04)
    cyl(p, linen, 0, 0.99, -0.258, 0.075, 0.02, 0.075, 20).rotation.x = turn
    ring(p, brass, 0, 0.99, -0.246, 0.077, 0.01, 22)
    rod(p, ink, [0, 0.99, -0.244], [0, 1.035, -0.244], 0.006, 0.006, 5)
    rod(p, ink, [0, 0.99, -0.244], [0.03, 0.98, -0.244], 0.006, 0.006, 5)
    for (const s of sides) {
      ball(p, s < 0 ? coral : mint, s * 0.28, 0.99, -0.262, 0.026, 0.026, 0.014, 8)
      burner(p, s * 0.2, 0.88, 0.05)
    }
    for (let i = 0; i < 4; i++) {
      cyl(p, coral, (i - 1.5) * 0.17, 0.755, 0.355, 0.04, 0.045, 0.036, 14).rotation.x = turn
      box(p, linen, (i - 1.5) * 0.17, 0.77, 0.38, 0.01, 0.03, 0.006)
    }
    // Two buns browning behind the glass.
    box(p, tintHex(cream, -0.1), 0, 0.385, 0.345, 0.7, 0.5, 0.03, 0.014)
    box(p, ink, 0, 0.36, 0.36, 0.54, 0.34, 0.02, 0.009)
    box(p, '#e9915c', 0, 0.31, 0.366, 0.42, 0.18, 0.016, 0.007)
    for (const x of [-0.1, 0.1]) ball(p, '#f7c777', x, 0.3, 0.374, 0.06, 0.05, 0.012, 9)
    box(p, '#7fa0b3', -0.16, 0.41, 0.376, 0.04, 0.16, 0.004).rotation.z = 0.5
    rod(p, brass, [-0.28, 0.6, 0.41], [0.28, 0.6, 0.41], 0.019, 0.019, 9)
    for (const s of sides) rod(p, brass, [s * 0.25, 0.6, 0.36], [s * 0.25, 0.6, 0.41], 0.014, 0.014, 6)
    box(p, mint, 0.15, 0.5, 0.428, 0.18, 0.22, 0.018, 0.008)
    for (const y of [0.43, 0.47]) box(p, linen, 0.15, y, 0.439, 0.18, 0.015, 0.004)
    // A simmering pot and a frying pan with an egg.
    cyl(p, coral, -0.2, 0.975, 0.05, 0.12, 0.14, 0.126, 22)
    cyl(p, linen, -0.2, 1.052, 0.05, 0.13, 0.022, 0.112, 22)
    ball(p, brass, -0.2, 1.08, 0.05, 0.026, 0.026, 0.026, 8)
    for (const s of sides) box(p, coral, -0.2 + s * 0.14, 1.0, 0.05, 0.05, 0.022, 0.07, 0.01)
    cyl(p, ink, 0.2, 0.925, 0.05, 0.11, 0.035, 0.13, 20)
    rod(p, walnut, [0.29, 0.935, 0.14], [0.38, 0.96, 0.27], 0.016, 0.02, 7)
    ball(p, linen, 0.2, 0.943, 0.05, 0.08, 0.012, 0.07, 10)
    ball(p, '#ffc43d', 0.21, 0.955, 0.05, 0.032, 0.02, 0.032, 9)
  },
  cupboard(p) {
    legs(p, 0.8, 0.58, 0.15, 0.015)
    box(p, cream, 0, 0.44, 0, 0.86, 0.6, 0.64, 0.04)
    for (const s of sides) {
      front(p, s * 0.205, 0.43, 0.318, 0.39, 0.46)
      knob(p, s * 0.06, 0.45, 0.338)
    }
    box(p, light, 0, 0.765, 0, 0.94, 0.06, 0.72, 0.02)
    // Open upper half with the good china on show.
    box(p, ivory, 0, 1.16, -0.2, 0.8, 0.74, 0.06)
    for (const s of sides) box(p, cream, s * 0.4, 1.16, -0.05, 0.055, 0.74, 0.36, 0.014)
    for (const y of [0.96, 1.24]) box(p, honey, 0, y, -0.05, 0.76, 0.03, 0.32, 0.008)
    for (let i = 0; i < 3; i++)
      cyl(p, [mint, linen, blush][i], (i - 1) * 0.23, 1.07, -0.12, 0.09, 0.016, 0.09, 18).rotation.x = turn - 0.14
    for (const [x, c] of [
      [-0.25, coral],
      [-0.06, linen],
      [0.13, butter],
      [0.29, mint],
    ]) {
      cyl(p, c, x, 1.3, 0, 0.042, 0.085, 0.052, 14)
      ring(p, c, x + 0.058, 1.3, 0, 0.024, 0.008, 10)
    }
    for (const [x, c] of [
      [-0.2, coral],
      [0.02, glass],
    ]) {
      cyl(p, c, x, 0.86, 0, 0.063, 0.14, 0.063, 16)
      cyl(p, honey, x, 0.938, 0, 0.068, 0.022, 0.068, 16)
    }
    ball(p, mint, 0.25, 0.86, 0, 0.09, 0.07, 0.085, 12)
    rod(p, mint, [0.17, 0.85, 0], [0.1, 0.91, 0], 0.026, 0.014, 8)
    for (const s of sides) {
      const x = s * 0.205
      for (const dx of sides) box(p, cream, x + dx * 0.175, 1.16, 0.145, 0.04, 0.72, 0.035, 0.01)
      for (const y of [0.82, 1.16, 1.5]) box(p, cream, x, y, 0.145, 0.38, y === 1.16 ? 0.022 : 0.042, 0.035, 0.008)
      knob(p, s * 0.045, 1.1, 0.16, 0.8)
    }
    boards(p, 1.555, 0.98, 0.56, 0.075, 2)
    cyl(p, light, 0.2, 1.66, -0.06, 0.12, 0.14, 0.15, 20)
    sprig(p, 0.2, 1.72, -0.06, 9, 1.5)
    box(p, blue, -0.2, 1.65, -0.06, 0.26, 0.12, 0.2, 0.03)
    box(p, linen, -0.2, 1.65, 0.042, 0.14, 0.06, 0.008)
  },
  bar(p) {
    box(p, walnut, 0, 0.06, -0.02, 1.76, 0.12, 0.58, 0.02)
    box(p, honey, 0, 0.5, -0.02, 1.8, 0.86, 0.6, 0.04)
    // Half-round staves along the front.
    for (let i = 0; i < 17; i++)
      cyl(p, i % 2 ? light : tintHex(light, -0.07), (i - 8) * 0.105, 0.51, 0.275, 0.052, 0.76, 0.052, 10)
    for (const y of [0.14, 0.885]) box(p, honey, 0, y, 0.29, 1.82, 0.05, 0.09, 0.016)
    boards(p, 0.965, 1.97, 0.84, 0.095, 3)
    rod(p, brass, [-0.82, 0.2, 0.42], [0.82, 0.2, 0.42], 0.023, 0.023, 10)
    for (const x of [-0.72, 0, 0.72]) rod(p, brass, [x, 0.2, 0.3], [x, 0.2, 0.42], 0.016, 0.016, 7)
    // A chalkboard with today's drink.
    box(p, walnut, -0.02, 0.55, 0.345, 0.48, 0.38, 0.03, 0.014)
    box(p, '#3f6158', -0.02, 0.55, 0.356, 0.42, 0.32, 0.02, 0.006)
    cyl(p, linen, -0.1, 0.53, 0.366, 0.05, 0.006, 0.05, 14).rotation.x = turn
    box(p, linen, -0.1, 0.555, 0.367, 0.1, 0.05, 0.006)
    ring(p, linen, -0.045, 0.54, 0.367, 0.022, 0.006, 12)
    for (const y of [0.6, 0.55, 0.5]) box(p, butter, 0.09, y, 0.367, 0.1, 0.014, 0.005)
    // Soda, a bowl of lemons and a tiered stand.
    cyl(p, glass, 0.62, 1.1, 0.08, 0.052, 0.18, 0.068, 16)
    cyl(p, '#ffd95e', 0.62, 1.185, 0.08, 0.06, 0.014, 0.06, 16)
    rod(p, coral, [0.63, 1.1, 0.08], [0.69, 1.31, 0.08], 0.009, 0.009, 6)
    ball(p, '#ffc93d', 0.558, 1.2, 0.08, 0.042, 0.042, 0.012, 10)
    const bowl = [
      [0, 0],
      [0.07, 0],
      [0.17, 0.09],
      [0.185, 0.12],
      [0, 0.09],
    ]
    lathe(p, linen, -0.6, 1.005, 0.04, bowl, 22)
    for (const [x, z] of [
      [-0.66, 0.06],
      [-0.55, 0.09],
      [-0.6, -0.04],
    ])
      ball(p, '#ffd84a', x, 1.14, z, 0.066, 0.052, 0.052, 10)
    cyl(p, linen, 0.12, 1.02, -0.08, 0.08, 0.03, 0.05, 14)
    rod(p, brass, [0.12, 1.02, -0.08], [0.12, 1.4, -0.08], 0.012, 0.012, 7)
    for (const [y, r] of [
      [1.08, 0.18],
      [1.25, 0.13],
    ]) {
      cyl(p, linen, 0.12, y, -0.08, r, 0.018, r, 22)
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + y * 3
        ball(
          p,
          [blush, butter, mint, coral, '#c98a55'][i],
          0.12 + Math.sin(a) * r * 0.68,
          y + 0.035,
          -0.08 + Math.cos(a) * r * 0.68,
          0.042,
          0.032,
          0.042,
          8,
        )
      }
    }
    ball(p, brass, 0.12, 1.42, -0.08, 0.026, 0.026, 0.026, 8)
  },
  tea(p) {
    roundTable(p, 0.722, 0.47, 0.22)
    cyl(p, deep, 0, 0.768, 0, 0.37, 0.018, 0.39, 28)
    ring(p, walnut, 0, 0.78, 0, 0.385, 0.014, 30).rotation.x = turn
    const pot = group(p, 0.1, 0.778, -0.04)
    const round = [
      [0, 0],
      [0.1, 0],
      [0.17, 0.06],
      [0.185, 0.14],
      [0.14, 0.22],
      [0.08, 0.25],
      [0, 0.25],
    ]
    const cup = [
      [0, 0],
      [0.04, 0],
      [0.066, 0.045],
      [0.074, 0.09],
      [0.06, 0.085],
      [0, 0.07],
    ]
    lathe(pot, mint, 0, 0, 0, round, 24)
    ring(pot, linen, 0, 0.17, 0, 0.176, 0.012, 26).rotation.x = turn
    cyl(pot, sage, 0, 0.255, 0, 0.085, 0.026, 0.07, 18)
    ball(pot, brass, 0, 0.29, 0, 0.032, 0.032, 0.032, 10)
    ring(pot, mint, 0.2, 0.13, 0, 0.078, 0.022, 20)
    rod(pot, mint, [-0.14, 0.1, 0], [-0.265, 0.22, 0], 0.045, 0.024, 12)
    daisy(pot, 0, 0.09, 0.18, linen, 1.2)
    for (const z of [0.2, -0.16]) {
      cyl(p, linen, -0.2, 0.785, z, 0.095, 0.012, 0.11, 18)
      lathe(p, linen, -0.2, 0.79, z, cup, 16)
      cyl(p, '#c9833f', -0.2, 0.874, z, 0.062, 0.006, 0.062, 16)
      ring(p, linen, -0.2, 0.84, z + 0.086, 0.028, 0.009, 12).rotation.y = turn
    }
    cyl(p, blush, 0.14, 0.785, 0.25, 0.095, 0.012, 0.11, 18)
    for (const [x, z] of [
      [0.11, 0.235],
      [0.18, 0.25],
      [0.135, 0.29],
    ])
      ball(p, '#e2a55a', x, 0.803, z, 0.036, 0.015, 0.036, 8)
  },
  cake(p) {
    roundTable(p, 0.722, 0.47, 0.22)
    doily(p, 0.764, 0.3, '#ffd9cb', 18)
    const g = group(p, 0, 0.02, 0)
    cyl(g, linen, 0, 0.8, 0, 0.14, 0.08, 0.07, 20)
    cyl(g, linen, 0, 0.848, 0, 0.36, 0.03, 0.36, 32)
    for (let i = 0; i < 18; i++) {
      const a = (i * tau) / 18
      ball(g, blush, Math.sin(a) * 0.36, 0.846, Math.cos(a) * 0.36, 0.036, 0.02, 0.036, 7)
    }
    // Two tiers: sponge, cream drips and berries.
    cyl(g, '#f7bfae', 0, 0.95, 0, 0.27, 0.18, 0.27, 30)
    cyl(g, linen, 0, 1.035, 0, 0.283, 0.05, 0.276, 30)
    cyl(g, '#f7d58f', 0, 1.13, 0, 0.18, 0.15, 0.18, 26)
    cyl(g, linen, 0, 1.205, 0, 0.192, 0.045, 0.184, 26)
    for (let i = 0; i < 14; i++) {
      const a = ((i + 0.5) * tau) / 14,
        x = Math.sin(a),
        z = Math.cos(a),
        drip = (i % 3) * 0.014
      ball(g, linen, x * 0.275, 1 - drip, z * 0.275, 0.032, 0.045 + drip, 0.02, 8).rotation.y = a
      ball(g, linen, x * 0.27, 0.878, z * 0.27, 0.04, 0.032, 0.04, 8)
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      ball(g, i % 2 ? coral : '#5b6fd0', Math.sin(a) * 0.232, 1.078, Math.cos(a) * 0.232, 0.042, 0.042, 0.042, 9)
    }
    ball(g, coral, 0, 1.27, 0, 0.07, 0.08, 0.07, 12)
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5
      ball(g, leaf, Math.sin(a) * 0.03, 1.345, Math.cos(a) * 0.03, 0.03, 0.009, 0.018, 6)
      ball(g, linen, Math.sin(a + 0.5) * 0.125, 1.245, Math.cos(a + 0.5) * 0.125, 0.04, 0.036, 0.04, 8)
    }
  },
  fruitbowl(p) {
    roundTable(p, 0.722, 0.47, 0.22)
    doily(p, 0.764, 0.3, '#ffd9cb', 18)
    const bowl = [
      [0, 0],
      [0.12, 0],
      [0.1, 0.04],
      [0.22, 0.1],
      [0.325, 0.17],
      [0.335, 0.195],
      [0, 0.14],
    ]
    lathe(p, linen, 0, 0.768, 0, bowl, 30)
    ring(p, mint, 0, 0.958, 0, 0.33, 0.014, 32).rotation.x = turn
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094
      fruitModel(p, ['apple', 'peach', 'orange'][i], Math.sin(a) * 0.16, 1, Math.cos(a) * 0.16, 0.72)
    }
    // Grapes piled in the middle, a slice of melon beside the bowl.
    for (let i = 0; i < 11; i++) {
      const row = i < 5 ? 0 : i < 9 ? 1 : 2,
        r = 0.085 - row * 0.03,
        a = i * 2.4
      ball(p, i % 2 ? '#8a52c4' : '#9d68d6', Math.sin(a) * r, 1.12 + row * 0.055, Math.cos(a) * r, 0.05, 0.05, 0.05, 8)
    }
    rod(p, walnut, [0, 1.22, 0], [0.03, 1.31, 0], 0.012, 0.01, 5)
    ball(p, leaf, 0.08, 1.28, 0, 0.07, 0.014, 0.045, 7).rotation.z = 0.3
    const slice = group(p, -0.24, 0.79, 0.28).setRotation(0, 0.5, 0)
    ball(slice, '#79c454', 0, 0, 0, 0.11, 0.03, 0.07, 12)
    ball(slice, '#f2554a', 0, 0.014, 0, 0.095, 0.024, 0.058, 12)
  },
}

// ── Bathroom ──────────────────────────────────────────────────────
const bath = {
  tub(p) {
    // A roll-top tub on brass claw feet.
    for (const i of sides)
      for (const j of sides) {
        ball(p, brass, i * 0.58, 0.05, j * 0.28, 0.062, 0.05, 0.07, 10)
        rod(p, brass, [i * 0.57, 0.06, j * 0.27], [i * 0.515, 0.22, j * 0.215], 0.03, 0.052, 9)
      }
    const shell = [
      [0, 0.12],
      [0.25, 0.12],
      [0.36, 0.22],
      [0.41, 0.4],
      [0.43, 0.6],
      [0.445, 0.63],
    ]
    const lining = [
      [0.36, 0.3],
      [0.4, 0.6],
      [0.44, 0.64],
    ]
    lathe(p, mint, 0, 0, 0, shell, 34).setScale(1.92, 1, 1)
    lathe(p, linen, 0, 0, 0, lining, 34).setScale(1.92, 1, 1)
    ring(p, linen, 0, 0.64, 0, 0.432, 0.036, 40).setScale(1.9, 1, 0.92).rotation.x = turn
    cyl(p, glass, 0, 0.56, 0, 0.385, 0.03, 0.385, 34).setScale(1.92, 1, 1)
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = 0.07 * Math.sqrt(i),
        size = 0.085 - i * 0.002
      ball(p, linen, 0.36 + Math.sin(a) * r * 1.2, i < 4 ? 0.65 : 0.6, Math.cos(a) * r, size, 0.075, size, 9)
    }
    for (const [x, y, z, r] of [
      [0.22, 0.78, 0.08, 0.036],
      [0.42, 0.85, -0.05, 0.028],
      [0.34, 0.93, 0.03, 0.02],
    ])
      ball(p, linen, x, y, z, r, r, r, 8)
    tap(group(p, -0.8, 0.42, 0).setRotation(0, turn, 0), 0, 0, 0, 0.42)
    // Bath board with soap and a candle, and a visiting duck.
    box(p, light, -0.22, 0.69, 0, 0.22, 0.035, 0.98, 0.014)
    box(p, blush, -0.22, 0.73, 0.16, 0.1, 0.05, 0.14, 0.02)
    cyl(p, linen, -0.22, 0.755, -0.14, 0.045, 0.1, 0.045, 14)
    ball(p, '#ffb648', -0.22, 0.83, -0.14, 0.014, 0.03, 0.014, 7)
    ball(p, butter, 0.02, 0.62, -0.17, 0.08, 0.06, 0.07, 10)
    ball(p, butter, -0.02, 0.7, -0.15, 0.052, 0.05, 0.05, 10)
    ball(p, coral, -0.06, 0.695, -0.115, 0.024, 0.013, 0.024, 7)
  },
  basin(p) {
    body(p, 0.82, 0.74, 0.62)
    for (const s of sides) {
      front(p, s * 0.19, 0.46, 0.31, 0.36, 0.44)
      knob(p, s * 0.055, 0.48, 0.33)
    }
    const bowl = [
      [0, 0],
      [0.14, 0],
      [0.25, 0.08],
      [0.275, 0.15],
      [0.245, 0.15],
      [0.2, 0.09],
      [0, 0.07],
    ]
    lathe(p, linen, 0, 0.775, 0.06, bowl, 30)
    cyl(p, glass, 0, 0.885, 0.06, 0.22, 0.02, 0.23, 28)
    tap(p, 0, 0.775, -0.2, 0.26)
    const face = group(p, 0, 1.5, -0.28)
    for (const s of sides) rod(p, deep, [s * 0.2, 0.77, -0.29], [s * 0.24, 1.36, -0.29], 0.018, 0.018, 8)
    cyl(face, honey, 0, 0, 0, 0.35, 0.06, 0.35, 34).rotation.x = turn
    cyl(face, glass, 0, 0, 0.024, 0.3, 0.036, 0.3, 34).rotation.x = turn
    glint(face, -0.08, 0.05, 0.045)
    cyl(p, mint, 0.33, 0.83, -0.16, 0.042, 0.1, 0.048, 14)
    rod(p, coral, [0.32, 0.83, -0.16], [0.3, 0.97, -0.15], 0.009, 0.009, 6)
    rod(p, blue, [0.34, 0.83, -0.16], [0.365, 0.96, -0.17], 0.009, 0.009, 6)
    cyl(p, blush, -0.34, 0.83, -0.14, 0.045, 0.11, 0.04, 14)
    cyl(p, brass, -0.34, 0.9, -0.14, 0.018, 0.04, 0.018, 8)
    ring(p, brass, 0.45, 0.56, 0.02, 0.085, 0.012, 20).rotation.y = turn
    box(p, coral, 0.462, 0.42, 0.02, 0.024, 0.28, 0.17, 0.01)
    for (const y of [0.33, 0.37]) box(p, linen, 0.476, y, 0.02, 0.004, 0.016, 0.17)
  },
  laundry(p) {
    for (const x of sides) for (const z of sides) cyl(p, ink, x * 0.3, 0.035, z * 0.24, 0.04, 0.07, 0.046, 10)
    box(p, linen, 0, 0.45, 0, 0.84, 0.78, 0.7, 0.09)
    boards(p, 0.865, 0.9, 0.76, 0.06, 2)
    box(p, mint, 0, 0.735, 0.335, 0.76, 0.12, 0.05, 0.02)
    box(p, linen, -0.24, 0.735, 0.357, 0.2, 0.07, 0.02, 0.008)
    box(p, sage, -0.24, 0.735, 0.366, 0.1, 0.018, 0.01, 0.003)
    for (const [x, c] of [
      [0.04, coral],
      [0.17, butter],
      [0.3, linen],
    ])
      cyl(p, c, x, 0.735, 0.37, 0.036, 0.035, 0.032, 14).rotation.x = turn
    cyl(p, mint, 0, 0.375, 0.345, 0.27, 0.05, 0.255, 30).rotation.x = turn
    cyl(p, ink, 0, 0.375, 0.362, 0.21, 0.04, 0.21, 28).rotation.x = turn
    ball(p, '#86bccb', 0, 0.375, 0.375, 0.19, 0.19, 0.045, 18)
    for (const [x, y, c] of [
      [-0.07, 0.31, coral],
      [0.06, 0.3, butter],
      [0, 0.36, linen],
    ])
      ball(p, c, x, y, 0.405, 0.075, 0.055, 0.02, 9)
    box(p, shine, -0.09, 0.46, 0.412, 0.03, 0.12, 0.006).rotation.z = 0.7
    box(p, brass, 0.225, 0.375, 0.39, 0.04, 0.11, 0.03, 0.012)
    // Folded towels, a bottle and a basket of brushes on the top.
    for (const [i, c] of [coral, linen, mint].entries())
      box(p, c, -0.17, 0.925 + i * 0.062, 0.02, 0.38 - i * 0.02, 0.062, 0.4 - i * 0.02, 0.028)
    cyl(p, blue, 0.17, 1.0, -0.12, 0.062, 0.2, 0.054, 14)
    cyl(p, linen, 0.17, 1.12, -0.12, 0.03, 0.05, 0.03, 10)
    cyl(p, light, 0.28, 0.95, 0.12, 0.085, 0.11, 0.11, 18)
    for (const y of [0.93, 0.97]) ring(p, honey, 0.28, y, 0.12, 0.1, 0.01, 18).rotation.x = turn
    for (const a of [0, 2.1, 4.2])
      rod(p, honey, [0.28, 0.98, 0.12], [0.28 + Math.sin(a) * 0.06, 1.06, 0.12 + Math.cos(a) * 0.06], 0.012, 0.012, 5)
  },
  wc(p) {
    box(p, linen, 0, 0.68, -0.25, 0.58, 0.52, 0.24, 0.07)
    boards(p, 0.965, 0.66, 0.32, 0.05, 1)
    ball(p, brass, 0.22, 0.85, -0.12, 0.026, 0.026, 0.018, 8)
    rod(p, brass, [0.22, 0.85, -0.105], [0.12, 0.83, -0.1], 0.011, 0.014, 7)
    const bowl = [
      [0, 0],
      [0.22, 0],
      [0.18, 0.1],
      [0.2, 0.22],
      [0.31, 0.38],
      [0.33, 0.46],
      [0, 0.46],
    ]
    lathe(p, linen, 0, 0, 0.06, bowl, 28).setScale(1, 1, 1.1)
    cyl(p, honey, 0, 0.485, 0.07, 0.325, 0.045, 0.335, 30).setScale(1, 1, 1.1)
    ring(p, light, 0, 0.508, 0.07, 0.27, 0.05, 30).setScale(1, 1.1, 0.3).rotation.x = turn
    cyl(p, glass, 0, 0.51, 0.07, 0.215, 0.012, 0.215, 26).setScale(1, 1, 1.1)
    const lid = group(p, 0, 0.51, -0.09).setRotation(-0.06, 0, 0)
    box(lid, light, 0, 0.08, 0, 0.52, 0.16, 0.04, 0.018)
    cyl(lid, light, 0, 0.15, 0, 0.26, 0.04, 0.26, 28).rotation.x = turn
    daisy(lid, 0, 0.18, 0.026, coral, 2)
    cyl(p, coral, -0.18, 1.04, -0.25, 0.055, 0.1, 0.07, 14)
    sprig(p, -0.18, 1.08, -0.25)
    cyl(p, linen, 0.14, 1.04, -0.25, 0.075, 0.1, 0.075, 18)
    cyl(p, honey, 0.14, 1.04, -0.25, 0.026, 0.103, 0.026, 10)
    // Paper holder on its own little stand.
    cyl(p, brass, 0.37, 0.012, -0.2, 0.09, 0.024, 0.08, 16)
    rod(p, brass, [0.37, 0.02, -0.2], [0.37, 0.72, -0.2], 0.013, 0.013, 7)
    ball(p, brass, 0.37, 0.73, -0.2, 0.024, 0.024, 0.024, 8)
    cyl(p, linen, 0.37, 0.6, -0.12, 0.065, 0.12, 0.065, 16).rotation.x = turn
  },
  rack(p) {
    // A leaning ladder with towels on its rungs.
    for (const s of sides) {
      rod(p, deep, [s * 0.34, 0, 0.16], [s * 0.3, 1.5, -0.2], 0.03, 0.028, 9)
      ball(p, brass, s * 0.3, 1.51, -0.203, 0.034, 0.034, 0.034, 8)
    }
    const rung = (y) => 0.16 - y * 0.24
    for (const y of [0.3, 0.66, 1.02, 1.34])
      rod(p, honey, [-0.33, y, rung(y)], [0.33, y, rung(y)], 0.022, 0.022, 9)
    for (const [y, x, w, h, c, trim] of [
      [1.34, 0, 0.46, 0.46, blue, linen],
      [1.02, -0.05, 0.34, 0.34, blush, coral],
      [0.66, 0.05, 0.42, 0.28, linen, mint],
    ]) {
      const z = rung(y)
      box(p, c, x, y + 0.024, z, w, 0.026, 0.09, 0.012)
      box(p, c, x, y - h / 2 + 0.02, z + 0.045, w, h, 0.028, 0.012)
      box(p, c, x, y - h * 0.32 + 0.02, z - 0.04, w, h * 0.64, 0.026, 0.012)
      for (const d of [0.05, 0.085]) box(p, trim, x, y - h + 0.02 + d, z + 0.061, w, 0.018, 0.005)
    }
    cyl(p, light, 0, 0.075, 0, 0.17, 0.15, 0.2, 20)
    for (const y of [0.05, 0.1]) ring(p, honey, 0, y, 0, 0.183 + y * 0.1, 0.012, 22).rotation.x = turn
    for (const [x, z, c] of [
      [-0.07, 0.05, coral],
      [0.07, 0.05, butter],
      [0, -0.06, mint],
    ])
      cyl(p, c, x, 0.16, z, 0.06, 0.2, 0.06, 14)
  },
  rubber(p) {
    toy(p, true)
  },
}
// The teddy and the duck share one pattern.
function toy(p, duck) {
  const c = duck ? '#ffc43f' : '#cf8647',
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
    ball(p, blush, s * 0.2, 0.675, 0.262, 0.05, 0.034, 0.03, 8)
    ball(p, c, s * 0.319, 0.362, 0, 0.115, 0.211, 0.111).rotation.z = s * 0.681
    ball(p, ink, s * 0.114, 0.769, 0.294, 0.037)
    ball(p, linen, s * 0.114 + 0.012, 0.781, 0.322, 0.012)
  }
  ball(p, duck ? coral : soft, 0, 0.65, 0.299, 0.147, 0.088, 0.108)
  ball(p, soft, 0, 0.27, 0.2, 0.19, 0.2, 0.12)
  if (duck) {
    for (let i = -1; i <= 1; i++) ball(p, c, i * 0.05, 1.05 - Math.abs(i) * 0.02, 0.02, 0.04, 0.06, 0.04)
    for (const s of sides) ball(p, coral, s * 0.12, 0.03, 0.24, 0.08, 0.03, 0.11)
  } else {
    ball(p, walnut, 0, 0.697, 0.391, 0.057)
    bow(group(p, 0, 0.515, 0.262).setScale(1.7), coral, false)
  }
}

const pieces = { ...living, ...bedroom, ...dining, ...bath }
export function homelyModel(p, id) {
  pieces[id]?.(p)
}
