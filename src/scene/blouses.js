import { ball, cyl, group, lathe, rod, tau } from './shapes.js'
import { lerp, tintHex } from './geometry.js'
import { shirtDepth, shirtProfile } from './shirt.js'
import { bow, flowerPin, gold, ivory, panel } from './tailoring.js'

const jade = '#287d77'
const cherry = '#c52c46'

function shirtRadius(y) {
  const i = shirtProfile.findIndex(([, h]) => h >= y)
  const [r0, y0] = shirtProfile[i - 1],
    [r1, y1] = shirtProfile[i]
  return lerp(r0, r1, (y - y0) / (y1 - y0))
}

// Follow the shirt's changing radius so that the edges stay against the
// cloth, including on the diagonal overlap of the wrap neckline.
function front(p, color, rows, lift = 0.01) {
  panel(p, color, rows, ([y, left, right], u) => {
    const r = shirtRadius(y)
    const x = lerp(left, right, u)
    return [x, y, shirtDepth * Math.sqrt(Math.max(0, r * r - x * x)) + lift]
  })
}

function capelet(p, moon) {
  const edge = (t, u) => {
    const a = tau * u
    const scallop = moon ? 0.018 * Math.cos(6 * a) : -0.027 * Math.cos(12 * a)
    const drop = 0.02 + Math.cos(a) ** 2 * (0.117 + scallop)
    const y = 1.041 - t * drop
    const r = shirtRadius(y) + 0.021
    return [r * Math.sin(a), y, r * 0.847 * Math.cos(a)]
  }
  panel(p, moon ? gold : ivory, [1, 0.9], edge, 96)
  panel(p, moon ? '#e6e1ff' : ivory, [0.9, 0.75, 0.6, 0.45, 0.3, 0.15, 0], edge, 96)
}

function wrap(p, bib) {
  for (const s of [1, -1]) {
    const cut = [0.915, 0.96, 0.995, 1.025]
    if (s === 1) cut.unshift(0.884)
    else if (bib) cut.unshift(0.855)
    else cut.unshift(0.7, 0.8, 0.87)
    const lapel = (offset, width) =>
      cut.map((y) => {
        const x = s * ((y - 0.879) * 0.803 + offset)
        return [y, x - width / 2, x + width / 2]
      })
    const lift = s > 0 ? 0.008 : 0.018
    front(p, jade, lapel(0, 0.097), lift)
    front(p, ivory, lapel(-0.008, 0.059), lift + 0.004)
    front(p, gold, lapel(0.032, 0.008), lift + 0.005)
  }
  if (!bib) {
    const pin = group(p, 0.059, 0.812, 0.236).setRotation(0, 0.25, 0.15)
    for (const s of [-1, 1]) ball(pin, jade, 0.044, s * 0.021, 0, 0.019, 0.047, 0.008).rotation.z = s * 0.99
    flowerPin(pin.setScale(0.77), '#ffbcab', gold)
  }
}

function cardigan(p, bib, color) {
  const v = [
    [bib ? 0.865 : 0.788, 0.008],
    [0.915, 0.105],
    [0.96, 0.138],
    [0.995, 0.157],
    [1.025, 0.126],
  ]
  const inset = (width) =>
    v.map(([y, x]) => {
      const r = Math.min(0.19, x * width * (bib ? 0.56 : 1))
      return [y, -r, r]
    })
  front(p, tintHex(color, -0.36), inset(1.22))
  front(p, '#ffd9a2', inset(1.12), 0.014)
  front(p, ivory, inset(0.99), 0.018)
  const tie = group(p, 0, bib ? 0.946 : 0.931, 0.231).setScale(bib ? 0.62 : 0.75)
  bow(tie, '#303862')
  ball(tie, gold, 0, 0.006, 0.044, 0.019)
  if (!bib) {
    front(p, tintHex(color, -0.33), [
      [0.69, -0.02, 0.02],
      [0.803, -0.02, 0.02],
    ])
    for (const y of [0.737, 0.798]) ball(p, gold, 0, y, 0.217, 0.018, 0.018, 0.011)
  }
}

function moon(p, bib) {
  if (!bib) capelet(p, true)
  const brooch = group(p, 0, bib ? 0.948 : 0.905, 0.249).setScale(bib ? 0.77 : 1)
  ball(brooch, '#494480', 0, 0, 0, 0.09, 0.084, 0.018, 24)
  // Crescent with tapered tips.
  panel(
    brooch,
    gold,
    [0, 0.5, 1],
    (t, u) => {
      const a = (u - 0.5) * 4.26 - 0.52
      const r = 0.069 - 0.034 * t * Math.sin(Math.PI * u)
      return [-r * Math.cos(a), r * Math.sin(a), 0.019 + 0.009 * Math.sin(t * Math.PI)]
    },
    32,
  )
  ball(brooch, '#99f7ff', 0.024, 0.006, 0.026, 0.022)
  if (!bib) {
    rod(p, gold, [0, 0.84, 0.242], [0, 0.786, 0.239], 0.007)
    ball(p, '#a3eeff', 0, 0.777, 0.239, 0.021, 0.033, 0.018)
  }
}

function ribbon(p, bib) {
  for (const side of [-1, 1]) {
    ball(p, ivory, side * 0.087, 0.974, 0.161, 0.108, 0.094, 0.036, 22).setRotation(0.76, side * 0.32, 0)
  }
  const knot = group(p, 0, bib ? 0.943 : 0.919, 0.24).setScale(bib ? 0.64 : 1.07)
  bow(knot, '#cc4168')
  ball(knot, ivory, 0, 0.006, 0.045, 0.019)
  if (!bib) for (const y of [0.749, 0.809]) ball(p, ivory, 0, y, 0.206, 0.015)
}

function petal(p, bib) {
  if (!bib) capelet(p, false)
  const pin = group(p, 0, bib ? 0.932 : 0.904, 0.241).setScale(bib ? 0.8 : 1)
  for (const s of [-1, 1]) {
    ball(pin, '#3b8460', s * 0.064, 0.004, 0, 0.063, 0.027, 0.014).rotation.z = s * 0.42
    if (!bib) ball(pin, '#387760', s * 0.037, -0.061, 0, 0.023, 0.081, 0.01).rotation.z = s * 0.53
  }
  flowerPin(pin, ivory, gold)
}

function cherries(p, bib) {
  const patch = group(p, 0, bib ? 0.943 : 0.857, 0.22).setScale(bib ? 0.56 : 1)
  for (const s of [-1, 1]) {
    const x = s * 0.064,
      y = -0.046 + s * 0.017
    rod(patch, '#376f51', [0, 0.067, 0], [x, y, 0], 0.009)
    ball(patch, s > 0 ? '#418057' : '#79a442', s * 0.054, 0.069, 0, 0.064, 0.025, 0.012).rotation.z = s * 0.37
    ball(patch, cherry, x, y, 0.003, 0.054, 0.048, 0.022, 18)
    ball(patch, '#ffdad2', x - 0.02, y + 0.015, 0.022, 0.01, 0.012, 0.005)
  }
}

export const blouses = { ribbon, petal, wrap, cardigan, moon, cherries }

export function blouseSleeve(p, { top, topColor: color }) {
  if (top === 'wrap') {
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.171],
        [0.133, -0.171],
        [0.137, -0.153],
        [0.099, -0.023],
        [0.097, 0.013],
        [0.074, 0.049],
        [0, 0.074],
      ],
      28,
    )
    cyl(p, jade, 0, -0.158, 0, 0.139, 0.037, 0.135, 28)
    cyl(p, gold, 0, -0.126, 0, 0.132, 0.009, 0.13, 28)
  } else {
    const knit = top === 'cherries'
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.17],
        [0.086, -0.166],
        [knit ? 0.12 : 0.098, -0.113],
        [knit ? 0.115 : 0.097, -0.04],
        [0.096, 0.013],
        [0.066, 0.056],
        [0, 0.073],
      ],
      28,
    )
    cyl(p, knit ? cherry : tintHex(color, -0.28), 0, -0.164, 0, 0.086, 0.056, 0.1, 24)
    cyl(p, ivory, 0, -0.163, 0, 0.093, 0.013, 0.096, 24)
  }
}
