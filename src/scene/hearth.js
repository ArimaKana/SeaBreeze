import { group, box, ball, cyl, rod, ring, turn, tau } from './shapes.js'

// Warm hearth winter house: brick, wool, pine and ember. Fires, blankets and
// candle glow keep the silhouettes apart from the other sets.
const brick = '#b5553f',
  brickDark = '#8f3f30',
  stone = '#b9b2a8',
  stoneDark = '#8f8a82',
  wood = '#9a623f',
  woodDark = '#6b4029',
  woodLight = '#c58f5e',
  red = '#c8402f',
  redDark = '#9a2c22',
  cream = '#fff1d6',
  wool = '#f3e3c3',
  pine = '#3f7d4f',
  pineDark = '#2f6b4a',
  iron = '#3a3d45',
  ironLight = '#5a5e68',
  ember = '#ff9a3c',
  flame = '#ffd166',
  snow = '#f4f8fb',
  sky = '#bcd9ee',
  blue = '#6aa9e9',
  blueDark = '#4f86c2',
  brass = '#d9a441',
  cocoa = '#6b4a35',
  caramel = '#c98a4b',
  steel = '#9aa3ad',
  basket = '#c99a5b',
  basketDark = '#a5783f',
  ink = '#26262c',
  white = '#ffffff'
const sides = [-1, 1]

// A mug of cocoa with marshmallows, standing on y.
function mug(p, x, y, z) {
  cyl(p, cream, x, y + 0.055, z, 0.06, 0.11, 0.065, 12)
  cyl(p, cocoa, x, y + 0.108, z, 0.055, 0.006, 0.055, 12)
  for (const [dx, dz] of [
    [0.015, 0.01],
    [-0.02, -0.012],
  ])
    cyl(p, white, x + dx, y + 0.118, z + dz, 0.016, 0.016, 0.016, 8)
  ring(p, cream, x + 0.075, y + 0.06, z, 0.03, 0.01, 10).rotation.x = turn
}

// A split log lying along x.
function logX(p, x, y, z, len, r, yaw = 0) {
  const g = group(p, x, y, z).setRotation(0, yaw, 0)
  cyl(g, woodDark, 0, 0, 0, r, len).rotation.z = turn
  for (const s of sides) cyl(g, woodLight, s * (len / 2 + 0.004), 0, 0, r * 0.85, 0.008).rotation.z = turn
}

function fireplace(p) {
  box(p, stone, 0, 0.06, 0.02, 1.84, 0.12, 0.8, 0.02)
  box(p, brickDark, 0, 0.57, -0.25, 1.1, 0.9, 0.1)
  for (const s of sides) {
    box(p, brick, s * 0.72, 0.57, 0, 0.36, 0.9, 0.62)
    for (const y of [0.3, 0.5, 0.7, 0.9]) box(p, brickDark, s * 0.72, y, 0, 0.365, 0.012, 0.625)
  }
  box(p, brick, 0, 1.12, 0, 1.8, 0.2, 0.62)
  box(p, brickDark, 0, 1.12, 0, 1.805, 0.012, 0.625)
  box(p, wood, 0, 1.26, 0, 1.92, 0.08, 0.72, 0.02)
  box(p, brick, 0, 1.55, -0.14, 1.4, 0.5, 0.4)
  for (const y of [1.45, 1.6]) box(p, brickDark, 0, y, -0.14, 1.405, 0.012, 0.405)
  // The fire: three logs, flames and embers.
  logX(p, -0.2, 0.2, -0.02, 0.6, 0.07, 0.5)
  logX(p, 0.2, 0.2, 0.04, 0.6, 0.07, -0.4)
  logX(p, 0, 0.27, -0.1, 0.6, 0.07, 0.1)
  for (const [x, h, c] of [
    [-0.18, 0.3, ember],
    [0.02, 0.42, flame],
    [0.2, 0.28, ember],
  ])
    ball(p, c, x, 0.3 + h / 2, -0.05, 0.09, h / 2 + 0.05, 0.07, 10).material = 'lit'
  for (const [x, z] of [
    [-0.3, 0.1],
    [0.1, 0.14],
    [0.32, 0.08],
    [-0.05, 0.16],
  ])
    ball(p, ember, x, 0.14, z, 0.04, 0.025, 0.04, 6).material = 'lit'
  // On the mantel: candles, a pine garland and a framed snow scene.
  for (const s of sides) {
    cyl(p, brass, s * 0.72, 1.31, 0.1, 0.06, 0.02, 0.05, 12)
    cyl(p, cream, s * 0.72, 1.42, 0.1, 0.025, 0.2, 0.022, 8)
    ball(p, flame, s * 0.72, 1.55, 0.1, 0.02, 0.045, 0.02, 8).material = 'lit'
  }
  for (let i = -5; i <= 5; i++) {
    ball(p, i % 2 ? pine : pineDark, i * 0.1, 1.3, 0.33, 0.08, 0.06, 0.06, 8)
    if (i % 3 === 0) ball(p, red, i * 0.1 + 0.05, 1.32, 0.37, 0.022)
  }
  box(p, woodDark, 0, 1.5, 0.1, 0.36, 0.4, 0.04)
  box(p, sky, 0, 1.5, 0.122, 0.28, 0.32, 0.01)
  ball(p, snow, 0, 1.4, 0.126, 0.14, 0.06, 0.01, 8)
  ball(p, pine, 0.05, 1.47, 0.126, 0.04, 0.07, 0.01, 6)
  // Stockings hung from the mantel.
  for (const s of sides) {
    const x = s * 0.42
    box(p, red, x, 1.13, 0.335, 0.11, 0.2, 0.04, 0.015)
    box(p, red, x + 0.035, 1.05, 0.335, 0.18, 0.09, 0.04, 0.015)
    box(p, white, x, 1.235, 0.335, 0.125, 0.05, 0.045, 0.01)
  }
}

function hearthRug(p) {
  const bands = [
    [0.921, red],
    [0.85, cream],
    [0.76, red],
    [0.67, cream],
    [0.58, pine],
    [0.49, cream],
    [0.4, red],
    [0.31, cream],
    [0.22, red],
  ]
  bands.forEach(([r, c], i) => cyl(p, c, 0, 0.021 + i * 0.004, 0, r, 0.042, undefined, 40))
  // Braid stitches on the two widest cream bands, and a snowflake in the middle.
  for (const [r, n, y] of [
    [0.805, 30, 0.05],
    [0.625, 24, 0.058],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n
      box(p, red, Math.sin(a) * r, y, Math.cos(a) * r, 0.012, 0.008, 0.07).rotation.y = a + 0.5
    }
  for (let i = 0; i < 3; i++) box(p, cream, 0, 0.078, 0, 0.3, 0.008, 0.03).rotation.y = i * 1.047
}

function blanketChest(p) {
  for (const i of sides) for (const j of sides) box(p, woodDark, i * 0.76, 0.04, j * 0.28, 0.12, 0.08, 0.12, 0.02)
  box(p, wood, 0, 0.33, 0, 1.7, 0.5, 0.7, 0.02)
  for (const x of [-0.55, 0.55]) box(p, iron, x, 0.33, 0, 0.08, 0.5, 0.71)
  box(p, brass, 0, 0.45, 0.355, 0.14, 0.12, 0.02, 0.01)
  box(p, woodLight, 0, 0.615, 0, 1.74, 0.07, 0.74, 0.03)
  // Folded blankets on the lid, and one thrown over the front edge.
  box(p, red, -0.42, 0.695, 0, 0.6, 0.09, 0.5, 0.03)
  box(p, cream, -0.42, 0.785, 0, 0.58, 0.09, 0.48, 0.03).rotation.y = 0.1
  box(p, pine, -0.42, 0.875, 0, 0.56, 0.09, 0.46, 0.03).rotation.y = -0.08
  box(p, wool, 0.42, 0.675, 0.12, 0.5, 0.05, 0.52, 0.02)
  box(p, wool, 0.42, 0.52, 0.385, 0.5, 0.3, 0.04, 0.015)
  for (const y of [0.44, 0.6]) box(p, red, 0.42, y, 0.408, 0.5, 0.03, 0.006)
  mug(p, 0.76, 0.65, -0.2)
}

function windowSeat(p) {
  box(p, wood, 0, 0.2, 0, 1.84, 0.4, 0.8, 0.02)
  for (const x of [-0.6, 0, 0.6]) box(p, woodLight, x, 0.2, 0.402, 0.5, 0.26, 0.01, 0.006)
  box(p, red, 0, 0.46, 0.02, 1.8, 0.12, 0.74, 0.05)
  for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) ball(p, cream, x, 0.522, 0.05, 0.022)
  // A window onto the snow: drifts, a snowman, a pine and falling flakes.
  box(p, woodDark, 0, 1.15, -0.37, 1.84, 1.3, 0.06)
  box(p, sky, 0, 1.25, -0.335, 1.3, 1.0, 0.02)
  ball(p, snow, -0.3, 0.85, -0.322, 0.5, 0.16, 0.01, 10)
  ball(p, snow, 0.35, 0.82, -0.322, 0.45, 0.14, 0.01, 10)
  ball(p, snow, 0.42, 1.0, -0.318, 0.07, 0.07, 0.012, 8)
  ball(p, snow, 0.42, 1.1, -0.318, 0.05, 0.05, 0.012, 8)
  ball(p, pine, -0.36, 1.08, -0.318, 0.08, 0.14, 0.012, 8)
  for (const [x, y] of [
    [-0.4, 1.6],
    [-0.15, 1.45],
    [0.2, 1.65],
    [0.5, 1.5],
    [0.05, 1.38],
    [-0.52, 1.35],
    [0.55, 1.32],
  ])
    ball(p, snow, x, y, -0.322, 0.02, 0.02, 0.008, 6)
  box(p, white, 0, 1.25, -0.325, 0.04, 1.0, 0.02)
  box(p, white, 0, 1.3, -0.325, 1.3, 0.04, 0.02)
  box(p, wood, 0, 0.75, -0.3, 1.84, 0.05, 0.14, 0.012)
  for (const s of sides) {
    box(p, red, s * 0.8, 1.2, -0.3, 0.22, 1.2, 0.06, 0.02)
    for (const dx of [-0.05, 0.05]) box(p, redDark, s * 0.8 + dx, 1.2, -0.268, 0.015, 1.16, 0.01)
    ball(p, brass, s * 0.8, 0.9, -0.26, 0.04, 0.03, 0.03, 8)
  }
  // Two pillows leaning on the window.
  for (const [x, c, rz] of [
    [-0.42, cream, 0.15],
    [0.3, pine, -0.12],
  ]) {
    const g = group(p, x, 0.68, -0.2).setRotation(-0.25, 0, rz)
    box(g, c, 0, 0, 0, 0.36, 0.34, 0.13, 0.06)
    box(g, c === cream ? red : cream, 0, 0, 0.067, 0.36, 0.04, 0.006)
  }
}

function rockingChair(p) {
  for (const s of sides) {
    // Rockers: a shallow curve under each side.
    for (let i = 0; i < 6; i++) {
      const z0 = -0.42 + i * 0.14,
        z1 = z0 + 0.14
      rod(p, woodDark, [s * 0.27, 0.03 + 0.25 * z0 * z0, z0], [s * 0.27, 0.03 + 0.25 * z1 * z1, z1], 0.03)
    }
    rod(p, wood, [s * 0.27, 0.05, 0.2], [s * 0.27, 0.44, 0.22], 0.025)
    rod(p, wood, [s * 0.27, 0.05, -0.2], [s * 0.27, 1.08, -0.27], 0.025)
    rod(p, wood, [s * 0.27, 0.44, 0.2], [s * 0.27, 0.66, 0.2], 0.02)
    box(p, wood, s * 0.27, 0.67, -0.02, 0.06, 0.04, 0.5, 0.015)
  }
  box(p, wood, 0, 0.44, 0, 0.56, 0.05, 0.52, 0.015)
  box(p, red, 0, 0.5, 0.01, 0.5, 0.07, 0.46, 0.03)
  box(p, wood, 0, 1.08, -0.27, 0.58, 0.1, 0.05, 0.015)
  for (const x of [-0.18, -0.09, 0, 0.09, 0.18]) rod(p, wood, [x, 0.47, -0.24], [x, 1.04, -0.268], 0.016)
  // A knitted throw over the back.
  box(p, wool, 0.08, 0.92, -0.315, 0.34, 0.38, 0.04, 0.015)
  box(p, wool, 0.08, 1.135, -0.28, 0.34, 0.04, 0.1, 0.015)
  for (const y of [0.82, 0.98]) box(p, red, 0.08, y, -0.337, 0.34, 0.03, 0.006)
}

function woodStove(p) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5
    rod(p, iron, [Math.sin(a) * 0.18, 0.16, Math.cos(a) * 0.18], [Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24], 0.025)
  }
  cyl(p, iron, 0, 0.17, 0, 0.27, 0.05, 0.27, 20)
  cyl(p, iron, 0, 0.44, 0, 0.25, 0.5, 0.25, 20)
  for (const y of [0.26, 0.62]) ring(p, ironLight, 0, y, 0, 0.25, 0.016, 24).rotation.x = turn
  cyl(p, iron, 0, 0.71, 0, 0.28, 0.04, 0.28, 20)
  ball(p, iron, 0, 0.73, 0, 0.24, 0.07, 0.24, 16)
  // The door, with a glowing window and a brass knob.
  box(p, ironLight, 0, 0.42, 0.25, 0.22, 0.22, 0.03, 0.01)
  box(p, ember, 0, 0.43, 0.267, 0.13, 0.11, 0.01).material = 'lit'
  ball(p, brass, 0.13, 0.42, 0.27, 0.02)
  // The flue, a kettle on top and three logs beside it.
  cyl(p, iron, 0, 1.1, -0.14, 0.06, 0.76, 0.06, 12)
  cyl(p, iron, 0, 1.5, -0.14, 0.09, 0.03, 0.09, 12)
  ball(p, steel, 0.07, 0.86, 0.1, 0.1, 0.075, 0.1, 12)
  cyl(p, steel, 0.07, 0.93, 0.1, 0.04, 0.015, 0.035, 10)
  ball(p, ink, 0.07, 0.945, 0.1, 0.016)
  rod(p, steel, [0.15, 0.85, 0.1], [0.24, 0.92, 0.1], 0.022, 0.01)
  for (const [y, z] of [
    [0.05, 0.12],
    [0.05, -0.02],
    [0.14, 0.05],
  ]) {
    cyl(p, woodDark, 0.36, y, z, 0.05, 0.34).rotation.x = turn
    cyl(p, woodLight, 0.36, y, z + 0.172, 0.043, 0.008).rotation.x = turn
  }
}

function logStack(p) {
  for (const s of sides) box(p, woodDark, s * 0.42, 0.36, 0, 0.06, 0.72, 0.06, 0.012)
  for (let row = 0; row < 4; row++) {
    const n = row % 2 ? 5 : 6,
      off = row % 2 ? 0.065 : 0
    for (let i = 0; i < n; i++) {
      const x = -0.325 + off + i * 0.13,
        y = 0.07 + row * 0.118
      cyl(p, wood, x, y, 0, 0.064, 0.5).rotation.x = turn
      cyl(p, woodLight, x, y, 0.252, 0.055, 0.008).rotation.x = turn
    }
  }
  // An axe leaning on the stack.
  rod(p, woodLight, [0.3, 0.02, 0.36], [0.16, 0.62, 0.3], 0.018)
  box(p, steel, 0.13, 0.66, 0.3, 0.16, 0.1, 0.03, 0.006).rotation.z = 0.3
}

function knitBasket(p) {
  cyl(p, basket, 0, 0.16, 0, 0.28, 0.32, 0.34, 20)
  for (const y of [0.07, 0.16, 0.25]) ring(p, basketDark, 0, y, 0, 0.28 + y * 0.19, 0.014, 28).rotation.x = turn
  ring(p, basketDark, 0, 0.32, 0, 0.34, 0.022, 28).rotation.x = turn
  // Balls of yarn with wound strands.
  for (const [x, y, z, c, c2, r] of [
    [-0.12, 0.38, 0.02, red, redDark, 0.14],
    [0.13, 0.37, 0.04, cream, wool, 0.13],
    [0, 0.5, -0.08, pine, pineDark, 0.12],
    [-0.02, 0.4, 0.18, blue, blueDark, 0.1],
  ]) {
    ball(p, c, x, y, z, r, r, r, 14)
    for (const [rx, rz] of [
      [1.1, 0.4],
      [0.5, -0.9],
    ]) {
      const strand = ring(p, c2, x, y, z, r, 0.007, 18)
      strand.rotation.x = rx
      strand.rotation.z = rz
    }
  }
  // Knitting needles and a scarf trailing over the rim.
  for (const s of sides) {
    rod(p, woodLight, [s * 0.08, 0.36, -0.05], [s * 0.28, 0.9, -0.1], 0.012)
    ball(p, red, s * 0.28, 0.91, -0.1, 0.025)
  }
  box(p, red, 0.16, 0.335, 0.2, 0.2, 0.03, 0.36, 0.01)
  box(p, red, 0.16, 0.215, 0.375, 0.2, 0.24, 0.03, 0.01)
  for (const y of [0.12, 0.28]) box(p, cream, 0.16, y, 0.392, 0.2, 0.025, 0.006)
  for (let i = -2; i <= 2; i++) box(p, cream, 0.16 + i * 0.04, 0.075, 0.375, 0.015, 0.04, 0.012)
}

function cocoaTable(p) {
  cyl(p, woodDark, 0, 0.03, 0, 0.24, 0.06, 0.18, 18)
  cyl(p, woodDark, 0, 0.27, 0, 0.05, 0.44, 0.04, 10)
  ball(p, wood, 0, 0.3, 0, 0.08, 0.1, 0.08, 10)
  cyl(p, wood, 0, 0.51, 0, 0.38, 0.05, 0.38, 26)
  const y = 0.535
  mug(p, -0.16, y, 0.12)
  mug(p, 0.14, y, 0.16)
  // A plate of cookies and a candle.
  cyl(p, cream, 0.1, y + 0.006, -0.14, 0.13, 0.012, 0.13, 16)
  for (const [dx, dz] of [
    [-0.05, -0.02],
    [0.05, -0.03],
    [0, 0.05],
  ]) {
    cyl(p, caramel, 0.1 + dx, y + 0.022, -0.14 + dz, 0.045, 0.02, 0.045, 10)
    ball(p, cocoa, 0.1 + dx + 0.01, y + 0.034, -0.14 + dz, 0.01)
  }
  cyl(p, brass, -0.14, y + 0.01, -0.12, 0.055, 0.02, 0.045, 12)
  cyl(p, cream, -0.14, y + 0.09, -0.12, 0.022, 0.14, 0.02, 8)
  ball(p, flame, -0.14, y + 0.19, -0.12, 0.02, 0.045, 0.02, 8).material = 'lit'
}

function giftPile(p) {
  // A wrapped box with crossed ribbons and a bow, standing on y.
  const gift = (x, y, z, w, h, d, c, c2, yaw) => {
    const g = group(p, x, y, z).setRotation(0, yaw, 0)
    box(g, c, 0, h / 2, 0, w, h, d, 0.015)
    box(g, c2, 0, h / 2, 0, w * 0.16, h + 0.006, d + 0.006)
    box(g, c2, 0, h / 2, 0, w + 0.006, h + 0.006, d * 0.16)
    for (const s of sides) ball(g, c2, s * 0.04, h + 0.025, 0, 0.045, 0.03, 0.03, 8).rotation.z = -s * 0.5
    ball(g, c2, 0, h + 0.02, 0, 0.025)
  }
  gift(-0.12, 0, -0.08, 0.52, 0.34, 0.46, red, cream, 0.15)
  gift(0.22, 0, 0.14, 0.34, 0.24, 0.32, pine, red, -0.3)
  gift(-0.1, 0.34, -0.06, 0.32, 0.22, 0.3, blue, white, -0.2)
  gift(0.2, 0, -0.26, 0.2, 0.16, 0.2, cream, red, 0.5)
}

export const hearth = new Set([
  'fireplace',
  'hearthRug',
  'blanketChest',
  'windowSeat',
  'rockingChair',
  'woodStove',
  'logStack',
  'knitBasket',
  'cocoaTable',
  'giftPile',
])
export function hearthModel(p, id) {
  if (id === 'fireplace') fireplace(p)
  else if (id === 'hearthRug') hearthRug(p)
  else if (id === 'blanketChest') blanketChest(p)
  else if (id === 'windowSeat') windowSeat(p)
  else if (id === 'rockingChair') rockingChair(p)
  else if (id === 'woodStove') woodStove(p)
  else if (id === 'logStack') logStack(p)
  else if (id === 'knitBasket') knitBasket(p)
  else if (id === 'cocoaTable') cocoaTable(p)
  else if (id === 'giftPile') giftPile(p)
}
