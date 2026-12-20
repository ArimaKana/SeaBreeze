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

function bolero(p, bib, color) {
  // Spring scalloped bolero over an ivory blouse with a pink sakura pin.
  const trim = tintHex(color, -0.22)
  const v = [
    [bib ? 0.85 : 0.72, 0.088],
    [0.86, 0.115],
    [0.95, 0.142],
    [1.015, 0.125],
  ]
  front(
    p,
    ivory,
    v.map(([y, r]) => [y, -r, r]),
    0.011,
  )
  for (const s of [-1, 1]) {
    front(
      p,
      trim,
      v.map(([y, r]) => [y, s * r - 0.014, s * r + 0.014]),
      0.015,
    )
  }
  const tie = group(p, 0, bib ? 0.945 : 0.922, 0.236).setScale(bib ? 0.65 : 0.86)
  bow(tie, '#ea6c92')
  ball(tie, ivory, 0, 0.005, 0.044, 0.018)
  if (!bib) {
    const pin = group(p, 0.128, 0.862, 0.214).setRotation(0, 0.42, 0.14).setScale(0.84)
    ball(pin, '#69b36b', 0.042, -0.025, -0.004, 0.02, 0.048, 0.008).rotation.z = -0.82
    flowerPin(pin, '#ffd5e4', '#ffbe4f')
  }
}

function sundress(p, bib, color) {
  // Breezy summer ruffled capelet collar with a sky-blue ribbon & tiny starfish charm.
  if (!bib) {
    const edge = (t, u) => {
      const a = tau * u
      const wave = 0.018 * Math.sin(10 * a)
      const drop = 0.032 + Math.cos(a) ** 2 * (0.108 + wave)
      const y = 1.036 - t * drop
      const r = shirtRadius(y) + 0.023
      return [r * Math.sin(a), y, r * 0.85 * Math.cos(a)]
    }
    panel(p, '#48a4c2', [1, 0.88], edge, 80)
    panel(p, color === '#f7fbff' ? '#eefaff' : ivory, [0.88, 0.65, 0.35, 0], edge, 80)
  }
  const knot = group(p, 0, bib ? 0.944 : 0.902, 0.246).setScale(bib ? 0.66 : 0.88)
  bow(knot, '#48a4c2')
  ball(knot, gold, 0, 0.005, 0.044, 0.021)
}

function trench(p, bib, color) {
  // Autumn cozy cape-collar coat with double buttons and maple-leaf brooch.
  const deep = tintHex(color, -0.3)
  const lapel = tintHex(color, -0.16)
  if (!bib) {
    const edge = (t, u) => {
      const a = tau * u
      const back = 0.092 * (1 - Math.cos(a)) * 0.5
      const frontCut = 0.055 * Math.max(0, Math.cos(a))
      const y = 1.04 - t * (0.08 + back + frontCut)
      const r = shirtRadius(y) + 0.024
      return [r * Math.sin(a), y, r * 0.85 * Math.cos(a)]
    }
    panel(p, deep, [1, 0.9], edge, 72)
    panel(p, lapel, [0.9, 0.6, 0.3, 0], edge, 72)
  }
  for (const s of [-1, 1]) {
    rod(p, deep, [s * 0.165, 0.988, 0.11], [s * 0.03, 0.89, 0.228], 0.042, 0.028)
    if (!bib) {
      for (const y of [0.738, 0.818]) ball(p, '#593322', s * 0.068, y, 0.228 - (y - 0.72) * 0.08, 0.019, 0.019, 0.011)
    }
  }
  const leaf = group(p, -0.118, bib ? 0.925 : 0.885, 0.228).setRotation(0, -0.36, 0.22)
  for (const [a, len] of [
    [0, 0.045],
    [-0.72, 0.036],
    [0.72, 0.036],
  ])
    ball(leaf, '#d9482e', Math.sin(a) * len * 0.55, Math.cos(a) * len * 0.55, 0, 0.018, len, 0.008).rotation.z = -a
  ball(leaf, gold, 0, 0.006, 0.008, 0.014)
}

function coat(p, bib, color) {
  // Winter plush fur-collar duffle coat with scarf and wooden horn toggles.
  const fur = '#f7f8fc'
  const scarf = tintHex(color, 0.34)
  const wood = '#8f552f'
  // Fluffy fur collar ring around the neck
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    ball(p, fur, 0.185 * Math.sin(a), 1.005 + 0.012 * Math.cos(2 * a), 0.165 * Math.cos(a), 0.056, 0.048, 0.052, 12)
  }
  // Cozy knitted scarf tail tucked to the side so all wooden toggles stay clear
  if (!bib) {
    front(
      p,
      scarf,
      [
        [0.75, 0.105, 0.175],
        [0.85, 0.1, 0.17],
        [0.955, 0.092, 0.162],
      ],
      0.018,
    )
    for (let i = 0; i < 3; i++) {
      rod(p, ivory, [0.115 + i * 0.024, 0.75, 0.212], [0.115 + i * 0.024, 0.71, 0.22], 0.008)
    }
    // Duffle coat wooden toggles down the center front
    for (const y of [0.74, 0.835, 0.925]) {
      const z = 0.236 - (y - 0.72) * 0.08
      rod(p, '#5b3928', [-0.072, y, z], [0.072, y, z], 0.009)
      cyl(p, wood, 0, y, z + 0.012, 0.015, 0.078, 0.011, 12).rotation.z = Math.PI / 2
      for (const s of [-1, 1]) ball(p, '#4d2f21', s * 0.072, y, z + 0.005, 0.016, 0.016, 0.009)
    }
  } else {
    cyl(p, wood, 0, 0.93, 0.236, 0.015, 0.078, 0.011, 12).rotation.z = Math.PI / 2
  }
}

export const blouses = { ribbon, petal, wrap, cardigan, moon, cherries, bolero, sundress, trench, coat }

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
  } else if (top === 'coat') {
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.172],
        [0.095, -0.168],
        [0.104, -0.09],
        [0.098, 0.01],
        [0.072, 0.052],
        [0, 0.074],
      ],
      24,
    )
    // Plush snowy fur cuffs around the wrists
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      ball(p, '#f7f8fc', 0.088 * Math.sin(a), -0.156, 0.088 * Math.cos(a), 0.042, 0.038, 0.042, 10)
    }
  } else if (top === 'trench') {
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.172],
        [0.088, -0.168],
        [0.098, -0.08],
        [0.096, 0.012],
        [0.068, 0.054],
        [0, 0.073],
      ],
      24,
    )
    cyl(p, tintHex(color, -0.26), 0, -0.15, 0, 0.094, 0.052, 0.098, 22)
    ball(p, gold, 0.088, -0.15, 0.02, 0.016)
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
