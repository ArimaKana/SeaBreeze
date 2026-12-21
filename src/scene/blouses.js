import { ball, cyl, group, lathe, rod, tau } from './shapes.js'
import { lerp, smooth, tintHex } from './geometry.js'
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
  // Spring open-front sakura haori-bolero over a soft blush blouse with golden clasp & sakura sprig.
  const rose = '#d94d6c'
  const inner = '#ffe3ec'
  const trim = color === '#f7fbff' ? '#f398b2' : tintHex(color, -0.22)
  const v = [
    [bib ? 0.855 : 0.695, 0.082],
    [0.83, 0.092],
    [0.915, 0.112],
    [0.965, 0.118],
    [1.002, 0.114],
  ]
  front(
    p,
    inner,
    v.map(([y, r]) => [y, -r, r]),
    0.012,
  )
  // Vertical front lapels framing the open spring bolero
  for (const s of [-1, 1]) {
    front(
      p,
      trim,
      v.map(([y, r]) => [y, s * r - 0.018, s * r + 0.018]),
      0.016,
    )
    front(
      p,
      rose,
      v.map(([y, r]) => [y, s * (r - 0.014) - 0.006, s * (r - 0.014) + 0.006]),
      0.019,
    )
  }
  // Delicate golden haori cord clasp connecting the two open bolero fronts
  const claspY = bib ? 0.935 : 0.885
  const claspZ = shirtDepth * shirtRadius(claspY) + 0.022
  rod(p, gold, [-0.095, claspY, claspZ - 0.012], [0, claspY - 0.012, claspZ], 0.007)
  rod(p, gold, [0.095, claspY, claspZ - 0.012], [0, claspY - 0.012, claspZ], 0.007)
  for (const s of [-1, 1]) ball(p, rose, s * 0.096, claspY, claspZ - 0.008, 0.016, 0.016, 0.01)
  ball(p, '#fff9ec', 0, claspY - 0.012, claspZ + 0.006, 0.02)
  if (!bib) {
    for (const y of [0.745, 0.808]) ball(p, '#fffdf6', 0, y, 0.214, 0.014, 0.014, 0.009)
    // Sculpted sakura blossom & fresh matcha leaf pinned along the left lapel
    const pin = group(p, 0.116, 0.922, 0.202).setRotation(0, 0.42, 0.15).setScale(0.95)
    ball(pin, '#5ea867', 0.044, -0.022, -0.004, 0.02, 0.052, 0.008).rotation.z = -0.82
    ball(pin, '#7ec278', -0.036, 0.028, -0.004, 0.016, 0.04, 0.008).rotation.z = 0.75
    flowerPin(pin, '#fff4f8', '#ffcf54')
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

function vest(p, bib, color) {
  // Spring knitted sweater-vest over crisp white shirt with green V-trim & 4-leaf clover pin.
  const trim = '#4c8f58'
  const dark = tintHex(color, -0.22)
  const v = [
    [bib ? 0.875 : 0.815, 0.012],
    [0.91, 0.092],
    [0.955, 0.128],
    [0.995, 0.148],
    [1.022, 0.118],
  ]
  const inset = (scale) =>
    v.map(([y, x]) => {
      const r = Math.min(0.185, x * scale * (bib ? 0.62 : 1))
      return [y, -r, r]
    })
  front(p, trim, inset(1.32), 0.01)
  front(p, gold, inset(1.17), 0.013)
  front(p, '#ffffff', inset(1.01), 0.016)
  // Crisp white shirt collar points
  for (const s of [-1, 1]) {
    ball(p, '#ffffff', s * 0.072, 1.005, 0.145, 0.078, 0.038, 0.028, 16).setRotation(0.68, -s * 0.28, s * 0.48)
  }
  if (!bib) {
    // Raised argyle knit stripes and wooden vest buttons
    front(
      p,
      dark,
      [
        [0.685, -0.018, 0.018],
        [0.822, -0.018, 0.018],
      ],
      0.011,
    )
    for (const y of [0.715, 0.77, 0.825]) ball(p, '#8a5534', 0, y, 0.22 - (y - 0.7) * 0.05, 0.017, 0.017, 0.011)
    // Trim hem band around lower vest
    const hem = (t, u) => {
      const a = tau * u
      const y = 0.685 + t * 0.036
      const r = shirtRadius(y) + 0.013
      return [r * Math.sin(a), y, r * shirtDepth * Math.cos(a)]
    }
    panel(p, trim, [0, 1], hem, 48)
    // Four-leaf clover brooch on chest
    const pin = group(p, 0.118, 0.862, 0.198).setRotation(0, 0.42, 0.1)
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4 + Math.PI / 4
      ball(pin, '#57aa5b', 0.025 * Math.sin(a), 0.025 * Math.cos(a), 0, 0.02, 0.026, 0.011).rotation.z = -a
    }
    ball(pin, gold, 0, 0, 0.012, 0.014)
  }
}

function laceCollar(p, bib, color) {
  // Spring cottagecore square lace collar with scalloped trim & front satin corset lacing.
  const lace = '#fffdf6'
  const ribbonCol = tintHex(color, -0.3)
  if (!bib) {
    const edge = (t, u) => {
      const a = tau * u
      const frontFlat = Math.cos(a) > 0.25 ? 0.128 : 0.088 + 0.03 * Math.cos(a) ** 2
      const scallop = 0.014 * Math.cos(14 * a)
      const y = 1.038 - t * (frontFlat + scallop)
      const r = shirtRadius(y) + 0.02
      return [r * Math.sin(a), y, r * 0.848 * Math.cos(a)]
    }
    panel(p, tintHex(color, 0.38), [1, 0.9], edge, 84)
    panel(p, lace, [0.9, 0.6, 0.3, 0], edge, 84)
    // Ivory front corset inset panel with criss-cross ribbon lacing
    front(
      p,
      ivory,
      [
        [0.685, -0.075, 0.075],
        [0.78, -0.078, 0.078],
        [0.88, -0.082, 0.082],
      ],
      0.012,
    )
    for (const s of [-1, 1]) {
      front(
        p,
        ribbonCol,
        [
          [0.685, s * 0.075 - 0.01, s * 0.075 + 0.01],
          [0.88, s * 0.082 - 0.01, s * 0.082 + 0.01],
        ],
        0.016,
      )
    }
    for (const [y0, y1] of [
      [0.71, 0.765],
      [0.77, 0.825],
      [0.83, 0.88],
    ]) {
      const z0 = shirtDepth * Math.sqrt(Math.max(0, shirtRadius(y0) ** 2 - 0.068 ** 2)) + 0.019
      const z1 = shirtDepth * Math.sqrt(Math.max(0, shirtRadius(y1) ** 2 - 0.068 ** 2)) + 0.019
      rod(p, ribbonCol, [-0.064, y0, z0], [0.064, y1, z1], 0.008)
      rod(p, ribbonCol, [0.064, y0, z0], [-0.064, y1, z1], 0.008)
    }
  }
  const tie = group(p, 0, bib ? 0.946 : 0.902, 0.244).setScale(bib ? 0.62 : 0.82)
  bow(tie, ribbonCol)
  ball(tie, '#e4d4ff', 0, 0.005, 0.044, 0.02)
}

function smock(p, bib, color) {
  // Spring botanical smock with Peter Pan collar, coral neckerchief & tulip chest pocket.
  const scarf = '#f08758'
  const shade = tintHex(color, -0.22)
  for (const s of [-1, 1]) {
    ball(p, ivory, s * 0.086, 0.992, 0.155, 0.1, 0.072, 0.032, 20).setRotation(0.74, s * 0.3, 0)
  }
  // Knotted neckerchief tucked at throat
  const knot = group(p, 0, bib ? 0.944 : 0.922, 0.236).setScale(bib ? 0.72 : 0.92)
  ball(knot, scarf, 0, 0.006, 0.012, 0.036, 0.028, 0.028)
  for (const s of [-1, 1]) {
    rod(knot, scarf, [0, 0, 0.006], [s * 0.056, -0.095, 0.018], 0.022, 0.011)
  }
  if (!bib) {
    front(
      p,
      ivory,
      [
        [0.685, -0.024, 0.024],
        [0.9, -0.024, 0.024],
      ],
      0.011,
    )
    for (const y of [0.73, 0.8, 0.865]) ball(p, '#9b643b', 0, y, 0.222 - (y - 0.72) * 0.05, 0.016, 0.016, 0.01)
    // Left chest utility pocket with a tiny red tulip peeking out
    const pk = group(p, 0.115, 0.785, 0.194).setRotation(0, 0.44, 0)
    front(
      p,
      shade,
      [
        [0.735, 0.068, 0.165],
        [0.818, 0.068, 0.165],
      ],
      0.015,
    )
    rod(pk, '#4f9c58', [0, 0.012, 0.008], [0.008, 0.065, 0.012], 0.008)
    ball(pk, '#5bb05d', -0.018, 0.044, 0.01, 0.014, 0.032, 0.007).rotation.z = 0.45
    ball(pk, '#ef5e6b', 0.008, 0.076, 0.014, 0.024, 0.028, 0.016)
    ball(pk, '#ff98a4', 0.008, 0.088, 0.018, 0.015, 0.016, 0.01)
  }
}

function yukata(p, bib, color) {
  // Summer festival yukata with diagonal kimono lapel, coral-red & gold piping, and firework motif.
  const red = '#e04850'
  for (const s of [1, -1]) {
    const cut = [0.915, 0.96, 0.995, 1.025]
    if (s === 1) cut.unshift(0.884)
    else if (bib) cut.unshift(0.855)
    else cut.unshift(0.695, 0.79, 0.87)
    const lapel = (offset, width) =>
      cut.map((y) => {
        const x = s * ((y - 0.879) * 0.8 + offset)
        return [y, x - width / 2, x + width / 2]
      })
    const lift = s > 0 ? 0.008 : 0.018
    front(p, red, lapel(0, 0.098), lift)
    front(p, ivory, lapel(-0.01, 0.056), lift + 0.004)
    front(p, gold, lapel(0.034, 0.01), lift + 0.005)
  }
  if (!bib) {
    // Sparkling summer firework pin on the right chest
    const spark = group(p, -0.118, 0.832, 0.198).setRotation(0, -0.44, 0)
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      rod(spark, i % 2 ? '#ff9db3' : gold, [0, 0, 0], [Math.sin(a) * 0.048, Math.cos(a) * 0.048, 0], 0.005)
      ball(spark, i % 2 ? '#ffe588' : '#ff7b89', Math.sin(a) * 0.052, Math.cos(a) * 0.052, 0.002, 0.009)
    }
    ball(spark, '#fff8d4', 0, 0, 0.008, 0.014)
  }
}

function aloha(p, bib, color) {
  // Tropical summer camp-collar Aloha shirt with coconut buttons & sculpted hibiscus blossoms.
  const lapelCol = tintHex(color, 0.16)
  // Open camp collar V revealing warm ivory undershirt
  front(
    p,
    ivory,
    [
      [0.9, -0.008, 0.008],
      [0.96, -0.072, 0.072],
      [1.015, -0.098, 0.098],
    ],
    0.011,
  )
  for (const s of [-1, 1]) {
    const flap = group(p, s * 0.118, 0.976, 0.166).setRotation(0.56, s * 0.42, -s * 0.48)
    ball(flap, lapelCol, 0, 0, 0, 0.088, 0.062, 0.018, 18)
  }
  if (!bib) {
    front(
      p,
      tintHex(color, -0.14),
      [
        [0.685, -0.019, 0.019],
        [0.9, -0.019, 0.019],
      ],
      0.012,
    )
    for (const y of [0.735, 0.805, 0.875]) ball(p, '#8a522d', 0, y, 0.222 - (y - 0.72) * 0.05, 0.017, 0.017, 0.011)
  }
  // Sculpted tropical hibiscus blossoms + palm leaf fronds
  const blooms = bib
    ? [[0.115, 0.918, 0.196, 0.42, 0.74, '#ffe169']]
    : [
        [0.122, 0.858, 0.198, 0.44, 0.95, '#ffe169'],
        [-0.126, 0.742, 0.194, -0.46, 0.86, '#fff5e4'],
      ]
  for (const [x, y, z, ry, sc, pet] of blooms) {
    const fl = group(p, x, y, z).setRotation(0, ry, 0.15).setScale(sc)
    for (const [lx, ly, rz] of [
      [-0.042, -0.025, 0.95],
      [0.044, 0.026, -0.82],
    ])
      ball(fl, '#3f9d60', lx, ly, -0.005, 0.02, 0.054, 0.008).rotation.z = rz
    flowerPin(fl, pet, '#e8514d')
  }
}

function halter(p, bib, color) {
  // Breezy summer ruffled sweetheart blouse with mint ribbon ties & sunny lemon slice brooch.
  const mint = '#4bb39b'
  if (!bib) {
    const edge = (t, u) => {
      const a = tau * u
      const ruffle = 0.015 * Math.sin(14 * a)
      const dip = 0.052 + 0.075 * Math.cos(a) ** 2 + ruffle
      const y = 1.036 - t * dip
      const r = shirtRadius(y) + 0.022
      return [r * Math.sin(a), y, r * 0.85 * Math.cos(a)]
    }
    panel(p, mint, [1, 0.89], edge, 84)
    panel(p, '#fffef7', [0.89, 0.62, 0.32, 0], edge, 84)
    for (const s of [-1, 1]) {
      front(
        p,
        tintHex(color, -0.14),
        [
          [0.695, s * 0.072 - 0.007, s * 0.072 + 0.007],
          [0.865, s * 0.072 - 0.007, s * 0.072 + 0.007],
        ],
        0.012,
      )
    }
    for (const y of [0.745, 0.815]) ball(p, '#fffef7', 0, y, 0.218, 0.015, 0.015, 0.01)
  }
  // Twin mint shoulder bows
  for (const s of [-1, 1]) {
    bow(group(p, s * 0.145, 0.978, 0.148).setRotation(0.45, s * 0.55, 0).setScale(0.48), mint, false)
  }
  // Sculpted sunny lemon slice charm at center neckline
  const lemon = group(p, 0, bib ? 0.935 : 0.895, 0.248).setScale(bib ? 0.72 : 0.95)
  cyl(lemon, '#ffcf38', 0, 0, 0, 0.048, 0.015, 0.048, 20).rotation.x = Math.PI / 2
  cyl(lemon, '#fffdf2', 0, 0, 0.003, 0.04, 0.013, 0.04, 20).rotation.x = Math.PI / 2
  cyl(lemon, '#ffe05c', 0, 0, 0.006, 0.032, 0.011, 0.032, 16).rotation.x = Math.PI / 2
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    rod(lemon, '#fffdf2', [0, 0, 0.012], [Math.sin(a) * 0.032, Math.cos(a) * 0.032, 0.012], 0.003)
  }
  ball(lemon, '#4fb36b', 0.044, 0.032, 0.002, 0.018, 0.036, 0.008).rotation.z = -0.82
}

function shawl(p, bib, color) {
  // Autumn blouse draped with a cozy cinnamon-striped knit shawl & golden ginkgo brooch.
  const knit = '#c66838'
  const stripe = '#f5ba4a'
  const edge = (t, u) => {
    const a = tau * u
    const backV = 0.145 * (1 - Math.cos(a)) * 0.5
    const frontDrop = 0.095 * Math.max(0, Math.cos(a))
    const y = 1.04 - t * (0.075 + backV + frontDrop)
    const r = shirtRadius(y) + 0.026
    return [r * Math.sin(a), y, r * 0.855 * Math.cos(a)]
  }
  panel(p, stripe, [1, 0.86], edge, 76)
  panel(p, ivory, [0.86, 0.78], edge, 76)
  panel(p, knit, [0.78, 0.5, 0.25, 0], edge, 76)
  // Knotted shawl ends hanging neatly down the center chest
  ball(p, tintHex(knit, -0.14), 0, bib ? 0.935 : 0.892, 0.25, 0.056, 0.044, 0.036)
  if (!bib) {
    for (const s of [-1, 1]) {
      front(
        p,
        knit,
        [
          [0.735, s * 0.015 + (s > 0 ? 0 : -0.058), s * 0.015 + (s > 0 ? 0.058 : 0)],
          [0.885, s * 0.005 + (s > 0 ? 0 : -0.048), s * 0.005 + (s > 0 ? 0.048 : 0)],
        ],
        0.022,
      )
      for (let i = 0; i < 3; i++) {
        const fx = s * (0.022 + i * 0.02)
        rod(p, stripe, [fx, 0.735, 0.228], [fx, 0.7, 0.234], 0.007)
      }
    }
  }
  // Fan-shaped golden ginkgo brooch pinned on the knot
  const ginkgo = group(p, 0, bib ? 0.942 : 0.898, 0.286).setScale(bib ? 0.8 : 1)
  for (const a of [-0.42, 0, 0.42]) {
    ball(ginkgo, '#ffcb3d', Math.sin(a) * 0.028, 0.016 + Math.cos(a) * 0.02, 0, 0.022, 0.034, 0.01).rotation.z = -a
  }
  rod(ginkgo, '#8f5928', [0, 0.006, 0], [0, -0.032, 0], 0.006)
}

function flannel(p, bib, color) {
  // Autumn harvest plaid-yoke workshirt with neckerchief & dual flap pockets.
  const yoke = '#4e784c'
  const plaid = '#ffe59c'
  const deep = tintHex(color, -0.26)
  const edge = (t, u) => {
    const a = tau * u
    const y = 1.036 - t * 0.115
    const r = shirtRadius(y) + 0.016
    return [r * Math.sin(a), y, r * 0.848 * Math.cos(a)]
  }
  panel(p, plaid, [1, 0.88], edge, 64)
  panel(p, yoke, [0.88, 0.45, 0], edge, 64)
  // Folded shirt collar points & warm russet bandana knot
  for (const s of [-1, 1]) {
    ball(p, deep, s * 0.082, 0.996, 0.158, 0.086, 0.052, 0.026, 18).setRotation(0.7, -s * 0.26, s * 0.5)
  }
  const bandana = group(p, 0, bib ? 0.942 : 0.922, 0.24).setScale(bib ? 0.72 : 0.95)
  ball(bandana, '#c44530', 0, 0.008, 0.01, 0.044, 0.032, 0.026)
  ball(bandana, '#d95b38', 0, -0.028, 0.014, 0.058, 0.042, 0.016).rotation.z = Math.PI / 4
  if (!bib) {
    front(
      p,
      deep,
      [
        [0.685, -0.022, 0.022],
        [0.895, -0.022, 0.022],
      ],
      0.013,
    )
    for (const y of [0.735, 0.805, 0.875]) ball(p, gold, 0, y, 0.224 - (y - 0.72) * 0.05, 0.016, 0.016, 0.01)
    for (const s of [-1, 1]) {
      const lo = s > 0 ? 0.068 : -0.158
      const hi = s > 0 ? 0.158 : -0.068
      front(
        p,
        yoke,
        [
          [0.745, lo, hi],
          [0.825, lo, hi],
        ],
        0.016,
      )
      ball(p, gold, s * 0.112, 0.812, 0.202, 0.013)
    }
  }
}

function poncho(p, bib, color) {
  // Cozy autumn wool poncho with mock turtleneck, scalloped camel trim & golden osmanthus brooch.
  const trim = '#d99848'
  const deep = tintHex(color, -0.22)
  // Snug mock turtleneck collar
  lathe(
    p,
    deep,
    0,
    0,
    0,
    [
      [0.148, 1.005],
      [0.154, 1.045],
      [0.132, 1.072],
      [0.1, 1.068],
    ],
    28,
  ).scale.z = 0.89
  if (!bib) {
    const edge = (t, u) => {
      const a = tau * u
      const point = 0.135 * Math.cos(a) ** 2 + 0.045
      const wave = 0.014 * Math.cos(12 * a)
      const y = 1.036 - t * (0.115 + point + wave)
      const r = shirtRadius(y) + 0.028 + 0.018 * t
      return [r * Math.sin(a), y, r * 0.86 * Math.cos(a)]
    }
    panel(p, gold, [1, 0.93], edge, 80)
    panel(p, trim, [0.93, 0.82], edge, 80)
    panel(p, color, [0.82, 0.55, 0.28, 0], edge, 80)
    // Twin braided golden frog-clasp closures
    for (const y of [0.835, 0.915]) {
      const z = 0.256 - (y - 0.82) * 0.07
      rod(p, gold, [-0.056, y, z], [0.056, y, z], 0.008)
      for (const s of [-1, 1]) ball(p, trim, s * 0.056, y, z + 0.004, 0.016, 0.014, 0.01)
      ball(p, gold, 0, y, z + 0.008, 0.018)
    }
  }
  // Golden osmanthus cluster brooch on lapel
  const osm = group(p, 0.118, bib ? 0.932 : 0.896, 0.236).setRotation(0, 0.42, 0.12)
  ball(osm, '#4c7848', 0.028, -0.026, -0.004, 0.018, 0.046, 0.008).rotation.z = -0.82
  for (const [ox, oy] of [
    [0, 0.016],
    [-0.022, -0.006],
    [0.02, -0.01],
    [0.002, -0.024],
  ]) {
    ball(osm, '#ffcf45', ox, oy, 0.008, 0.015, 0.015, 0.01)
  }
}

function frostCape(p, bib, color) {
  // Winter frosted velvet capelet with crystalline scalloped lace & sparkling 6-point snowflake brooch.
  const frost = '#eef8ff'
  const ice = '#8fd8f6'
  if (!bib) {
    const edge = (t, u) => {
      const a = tau * u
      const point = 0.024 * Math.cos(10 * a)
      const drop = 0.045 + Math.cos(a) ** 2 * 0.105 + 0.055 * (1 - Math.cos(a)) * 0.5 + point
      const y = 1.04 - t * drop
      const r = shirtRadius(y) + 0.024
      return [r * Math.sin(a), y, r * 0.852 * Math.cos(a)]
    }
    panel(p, ice, [1, 0.88], edge, 88)
    panel(p, frost, [0.88, 0.58, 0.28, 0], edge, 88)
    // Vertical pearl bodice trim
    for (const y of [0.72, 0.77, 0.82]) ball(p, frost, 0, y, 0.226 - (y - 0.72) * 0.06, 0.015)
  }
  // Sparkling 6-point ice crystal brooch at the throat
  const gem = group(p, 0, bib ? 0.94 : 0.902, 0.255).setScale(bib ? 0.76 : 1)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    rod(gem, '#ffffff', [0, 0, 0], [Math.sin(a) * 0.052, Math.cos(a) * 0.052, 0], 0.006)
    ball(gem, ice, Math.sin(a) * 0.054, Math.cos(a) * 0.054, 0.002, 0.01)
  }
  ball(gem, '#7eefff', 0, 0, 0.012, 0.024, 0.024, 0.014)
  if (!bib) {
    rod(p, '#d8f1ff', [0, 0.855, 0.246], [0, 0.812, 0.242], 0.005)
    ball(p, '#9bf0ff', 0, 0.802, 0.244, 0.017, 0.028, 0.014)
  }
}

function turtleneck(p, bib, color) {
  // Cozy chunky cable-knit winter turtleneck with Nordic diamond yoke & raised vertical braids.
  const ribCol = tintHex(color, 0.08)
  const yarn = tintHex(color, -0.14)
  const nordicA = '#c9503d'
  const nordicB = '#6e4532'
  // Tall plush folded turtleneck collar
  lathe(
    p,
    ribCol,
    0,
    0,
    0,
    [
      [0.158, 0.998],
      [0.166, 1.028],
      [0.158, 1.064],
      [0.132, 1.078],
      [0.095, 1.072],
    ],
    28,
  ).scale.z = 0.89
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    rod(
      p,
      yarn,
      [0.154 * Math.sin(a), 1.008, 0.138 * Math.cos(a)],
      [0.148 * Math.sin(a), 1.068, 0.132 * Math.cos(a)],
      0.008,
    )
  }
  // Nordic Fair-Isle band across upper chest/shoulders
  const band = (t, u) => {
    const a = tau * u
    const y = 0.915 + t * 0.062
    const r = shirtRadius(y) + 0.014
    return [r * Math.sin(a), y, r * shirtDepth * Math.cos(a)]
  }
  panel(p, nordicB, [0, 0.18], band, 48)
  panel(p, nordicA, [0.18, 0.82], band, 48)
  panel(p, nordicB, [0.82, 1], band, 48)
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.28
    const r = shirtRadius(0.946) + 0.019
    ball(p, ivory, r * Math.sin(a), 0.946, r * shirtDepth * Math.cos(a), 0.017, 0.022, 0.01)
  }
  if (!bib) {
    // Three raised vertical cable-knit braids down the front
    for (const bx of [-0.088, 0, 0.088]) {
      for (let k = 0; k < 5; k++) {
        const y = 0.705 + k * 0.044
        const r = shirtRadius(y)
        const z = shirtDepth * Math.sqrt(Math.max(0, r * r - bx * bx)) + 0.012
        ball(p, ribCol, bx, y, z, 0.024, 0.026, 0.014).rotation.z = k % 2 ? 0.36 : -0.36
      }
    }
  }
}

function paddedCoat(p, bib, color) {
  // Festive Chinese quilted winter cotton jacket (棉袄) with fluffy white fur trim & gold frog clasps.
  const fur = '#fafcff'
  // Stand-up Mandarin collar + plush white fur rim around neckline
  lathe(
    p,
    color,
    0,
    0,
    0,
    [
      [0.148, 1.008],
      [0.146, 1.062],
      [0.122, 1.074],
      [0.095, 1.064],
    ],
    28,
  ).scale.z = 0.89
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14
    ball(p, fur, 0.165 * Math.sin(a), 1.022, 0.148 * Math.cos(a), 0.044, 0.038, 0.042, 10)
  }
  // Diagonal right-over-left Tang placket fur trim & 3 golden cloud-knot frog buttons (盘扣)
  const diag = [
    [0.985, 0.0],
    [0.955, 0.072],
    [0.905, 0.142],
  ]
  if (!bib) diag.push([0.82, 0.156], [0.735, 0.158])
  for (let i = 0; i < diag.length; i++) {
    const [y, x] = diag[i]
    const r = shirtRadius(y)
    const z = shirtDepth * Math.sqrt(Math.max(0, r * r - x * x)) + 0.011
    ball(p, fur, x, y, z, 0.022, 0.022, 0.016, 10)
  }
  const frogs = bib
    ? [[0.975, 0.02, 0]]
    : [
        [0.975, 0.02, -0.15],
        [0.935, 0.105, -0.35],
        [0.835, 0.154, 0],
      ]
  for (const [y, x, tilt] of frogs) {
    const r = shirtRadius(y)
    const z = shirtDepth * Math.sqrt(Math.max(0, r * r - x * x)) + 0.032
    const clasp = group(p, x, y, z).setRotation(0, x * 2.4, tilt)
    rod(clasp, gold, [-0.038, 0, 0], [0.038, 0, 0], 0.009)
    ball(clasp, gold, 0, 0, 0.008, 0.018)
    for (const s of [-1, 1]) ball(clasp, '#ffe48a', s * 0.038, 0, 0.005, 0.014, 0.014, 0.009)
  }
  if (!bib) {
    // Gold brocade lower hem + snow fur trim around the jacket waist
    const hem = (t, u) => {
      const a = tau * u
      const y = 0.682 + t * 0.03
      const r = shirtRadius(y) + 0.016
      return [r * Math.sin(a), y, r * shirtDepth * Math.cos(a)]
    }
    panel(p, gold, [0, 1], hem, 48)
  }
}

function qixiong(p, bib, color) {
  // Spring Tang-style Qixiong Ruqun top (唐制齐胸襦衫 + 披帛):
  // open short blouse over blush inner bodice, high embroidered chest waistband, bow ribbons & floating silk pibo.
  const peach = '#ee7a8d'
  const blush = '#fff3e8'
  const pibo = '#ffb59e'
  const willow = tintHex(color, -0.22)
  // Soft ivory-blush inner Tang bodice visible above the high chest band
  const upperTop = [
    [bib ? 0.855 : 0.832, -0.088, 0.088],
    [0.915, -0.084, 0.084],
    [0.965, -0.078, 0.078],
    [1.005, -0.068, 0.068],
  ]
  front(p, blush, upperTop, 0.011)
  // Twin delicate open-front Tang blouse lapels with gold piping
  for (const s of [-1, 1]) {
    front(
      p,
      ivory,
      upperTop.map(([y, , r]) => [y, s * r - 0.016, s * r + 0.016]),
      0.015,
    )
    front(
      p,
      gold,
      upperTop.map(([y, , r]) => [y, s * (r - 0.012) - 0.005, s * (r - 0.012) + 0.005]),
      0.017,
    )
  }
  // Embroidered Tang chest-high skirt-header band (齐胸裙头) wrapping cleanly around the bust
  const bandY0 = bib ? 0.858 : 0.774
  const bandH = bib ? 0.036 : 0.064
  const chestBand = (t, u) => {
    const a = tau * u
    const y = bandY0 + t * bandH
    const r = shirtRadius(y) + 0.017
    return [r * Math.sin(a), y, r * shirtDepth * Math.cos(a)]
  }
  panel(p, gold, [0, 0.16], chestBand, 56)
  panel(p, peach, [0.16, 0.84], chestBand, 56)
  panel(p, ivory, [0.84, 1], chestBand, 56)
  if (!bib) {
    // Upper gathered apricot-blush skirt section bridging the chest band smoothly down to the waist
    const apron = (t, u) => {
      const a = tau * u
      const y = 0.684 + t * 0.092
      const r = shirtRadius(y) + 0.014
      return [r * Math.sin(a), y, r * shirtDepth * Math.cos(a)]
    }
    panel(p, '#ffe6b5', [0, 0.5, 1], apron, 48)
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.34
      const r0 = shirtRadius(0.69) + 0.017
      const r1 = shirtRadius(0.77) + 0.017
      rod(
        p,
        i % 2 ? '#f59eb0' : '#f7c57c',
        [r0 * Math.sin(a), 0.69, r0 * shirtDepth * Math.cos(a)],
        [r1 * Math.sin(a), 0.77, r1 * shirtDepth * Math.cos(a)],
        0.007,
      )
    }
  }
  // Center chest-band bow, floral knot & twin fluttering silk ribbons
  const knotY = bib ? 0.876 : 0.808
  const knotZ = shirtDepth * shirtRadius(knotY) + 0.028
  const tie = group(p, 0, knotY, knotZ).setScale(bib ? 0.58 : 0.76)
  bow(tie, peach, false)
  flowerPin(group(tie, 0, 0.004, 0.038).setScale(0.76), ivory, gold)
  if (!bib) {
    for (const s of [-1, 1]) {
      rod(p, peach, [s * 0.018, 0.798, knotZ - 0.002], [s * 0.044, 0.695 + s * 0.012, knotZ + 0.012], 0.011, 0.009)
      ball(p, gold, s * 0.045, 0.692 + s * 0.012, knotZ + 0.012, 0.013)
    }
  }
  // Ethereal Tang silk pibo (披帛) curving gracefully across the back and draping over both shoulders
  const piboStrip = (t, u) => {
    const a = Math.PI + (u - 0.5) * 5.25
    const backDip = 0.145 * Math.max(0, -Math.cos(a)) ** 1.3
    const frontDip = 0.115 * Math.max(0, Math.cos(a)) ** 1.15
    const yTop = 1.012 - backDip - frontDip
    const width = 0.048 + 0.018 * Math.max(0, -Math.cos(a))
    const y = yTop - t * width
    const billow = 0.018 * Math.max(0, -Math.cos(a)) ** 1.4
    const r = shirtRadius(y) + 0.025 + billow
    return [r * Math.sin(a), y, r * shirtDepth * Math.cos(a)]
  }
  panel(p, gold, [1, 0.82], piboStrip, 64)
  panel(p, pibo, [0.82, 0.18], piboStrip, 64)
  panel(p, ivory, [0.18, 0], piboStrip, 64)
  if (!bib) {
    // Delicate trailing pibo tails hanging down the back shoulders
    for (const s of [-1, 1]) {
      rod(p, pibo, [s * 0.165, 0.895, -0.185], [s * 0.182, 0.715, -0.228], 0.018, 0.011)
      ball(p, gold, s * 0.182, 0.712, -0.228, 0.013)
    }
  }
}

function beizi(p, bib, color) {
  // Summer Song-style open-front Beizi cardigan (宋制对襟褙子) over embroidered lotus Moxiong camisole.
  const lotus = '#f8b9cb'
  const lotusJade = '#3c8c72'
  const crisp = '#fffdf8'
  const shade = tintHex(color, -0.22)
  // Soft cream inner neckline above the straight-topped camisole
  front(
    p,
    '#fff8ee',
    [
      [0.91, -0.088, 0.088],
      [0.965, -0.086, 0.086],
      [1.01, -0.08, 0.08],
    ],
    0.011,
  )
  // Straight-topped pink lotus Moxiong (抹胸) inner bodice
  const moxRows = bib
    ? [
        [0.855, -0.088, 0.088],
        [0.912, -0.088, 0.088],
      ]
    : [
        [0.686, -0.094, 0.094],
        [0.785, -0.09, 0.09],
        [0.86, -0.088, 0.088],
        [0.912, -0.088, 0.088],
      ]
  front(p, lotus, moxRows, 0.012)
  // Embroidered jade & gold horizontal top band of the Moxiong
  front(
    p,
    lotusJade,
    [
      [0.896, -0.09, 0.09],
      [0.914, -0.09, 0.09],
    ],
    0.015,
  )
  front(
    p,
    gold,
    [
      [0.912, -0.09, 0.09],
      [0.919, -0.09, 0.09],
    ],
    0.016,
  )
  // Iconic straight vertical parallel Beizi lapels (对襟直领)
  const lapelCut = bib ? [0.855, 0.915, 0.965, 1.015] : [0.685, 0.785, 0.865, 0.915, 0.965, 1.015]
  for (const s of [-1, 1]) {
    const strip = (offset, width) =>
      lapelCut.map((y) => {
        const x = s * (0.096 - (y - 0.685) * 0.032 + offset)
        return [y, x - width / 2, x + width / 2]
      })
    front(p, lotusJade, strip(0, 0.042), 0.016)
    front(p, crisp, strip(-0.004, 0.018), 0.019)
    front(p, gold, strip(0.018, 0.006), 0.02)
  }
  // Classic Song delicate front tie-cords (对襟系带) & pearl knot across the lapels
  const tieY = bib ? 0.928 : 0.884
  const tieZ = shirtDepth * shirtRadius(tieY) + 0.025
  for (const s of [-1, 1]) {
    rod(p, crisp, [s * 0.088, tieY + 0.004, tieZ - 0.01], [0, tieY - 0.006, tieZ], 0.007)
    ball(p, lotusJade, s * 0.09, tieY + 0.004, tieZ - 0.006, 0.013)
    if (!bib) rod(p, crisp, [0, tieY - 0.008, tieZ], [s * 0.026, tieY - 0.068, tieZ + 0.004], 0.006)
  }
  ball(p, '#fffef8', 0, tieY - 0.006, tieZ + 0.006, 0.018)
  if (!bib) {
    // Sculpted blooming pink lotus & twin emerald leaves embroidered on the Moxiong chest
    const bloom = group(p, 0, 0.782, shirtDepth * shirtRadius(0.782) + 0.02).setScale(0.95)
    for (const s of [-1, 1]) {
      ball(bloom, '#4ba67e', s * 0.044, -0.012, -0.003, 0.034, 0.018, 0.008).rotation.z = s * 0.34
      ball(bloom, '#f486a5', s * 0.024, 0.004, 0.003, 0.018, 0.032, 0.009).rotation.z = -s * 0.42
    }
    ball(bloom, '#ffe4ee', 0, 0.012, 0.005, 0.018, 0.034, 0.01)
    ball(bloom, gold, 0, 0.004, 0.013, 0.013)
    // Jade & ivory lower cardigan hem trim around waist
    const hem = (t, u) => {
      const a = tau * u
      const y = 0.682 + t * 0.028
      const r = shirtRadius(y) + 0.015
      return [r * Math.sin(a), y, r * shirtDepth * Math.cos(a)]
    }
    panel(p, shade, [0, 0.35], hem, 48)
    panel(p, lotusJade, [0.35, 0.8], hem, 48)
    panel(p, crisp, [0.8, 1], hem, 48)
  }
}

function mingAo(p, bib, color) {
  // Autumn Ming-style Pipa-sleeve Ao (明制交领琵琶袖云肩袄) with authentic right-over-left 交领右衽 ('y' shape)
  // and ornate open-front four-lobe Ming embroidered cloud collar (四合如意云肩).
  const crimson = '#c9384e'
  const brocade = '#fff3d4'
  const whiteTrim = '#ffffff'
  // Authentic 交领右衽 (visual lowercase 'y'): s = +1 (viewer top-right -> bottom-left) overlaps on TOP!
  for (const s of [-1, 1]) {
    const cut = [0.915, 0.96, 0.995, 1.025]
    if (s === -1) cut.unshift(0.884)
    else if (bib) cut.unshift(0.855)
    else cut.unshift(0.695, 0.785, 0.865)
    const lapel = (offset, width) =>
      cut.map((y) => {
        const x = s * ((y - 0.879) * 0.8 + offset)
        return [y, x - width / 2, x + width / 2]
      })
    const lift = s < 0 ? 0.009 : 0.019
    front(p, gold, lapel(0, 0.098), lift)
    front(p, crimson, lapel(-0.004, 0.068), lift + 0.003)
    front(p, whiteTrim, lapel(0.024, 0.022), lift + 0.005)
  }
  // Ornate open-front four-lobe Ming cloud collar (对开式四合如意云肩) framing front shoulders & back while showcasing 交领右衽
  if (!bib) {
    const edge = (t, u) => {
      const a = tau * u
      const frontCut = smooth(0.45, 0.82, Math.cos(a))
      const ruyiLobe = 0.028 * Math.cos(4 * a)
      const scallop = 0.01 * Math.cos(12 * a)
      const drop = 0.015 + (1 - frontCut) * (0.142 + ruyiLobe + scallop)
      const y = 1.036 - t * drop
      const r = shirtRadius(y) + 0.023
      return [r * Math.sin(a), y, r * 0.85 * Math.cos(a)]
    }
    panel(p, gold, [1, 0.89], edge, 88)
    panel(p, crimson, [0.89, 0.74], edge, 88)
    panel(p, brocade, [0.74, 0.45, 0.2, 0], edge, 88)
    // Tiny crimson & gold tassels hanging right from the back cloud-collar lobe and front shoulder cloud wings
    rod(p, gold, [0, 0.865, -0.228], [0, 0.815, -0.236], 0.006)
    cyl(p, crimson, 0, 0.788, -0.238, 0.017, 0.056, 0.009, 12)
    ball(p, gold, 0, 0.816, -0.236, 0.014)
    for (const s of [-1, 1]) {
      const wingA = s * 0.96
      const wingY = 0.916
      const wingR = shirtRadius(wingY) + 0.024
      const tx = wingR * Math.sin(wingA),
        tz = wingR * 0.85 * Math.cos(wingA)
      ball(p, gold, tx, wingY, tz, 0.015)
      cyl(p, crimson, tx, wingY - 0.032, tz + 0.004, 0.014, 0.044, 0.008, 10)
    }
    // Golden Ming jade-and-flower lapel clasp on the diagonal over-lapel
    const pinY = 0.804,
      pinX = -0.06
    const pinZ = shirtDepth * Math.sqrt(Math.max(0, shirtRadius(pinY) ** 2 - pinX ** 2)) + 0.026
    const clasp = group(p, pinX, pinY, pinZ).setRotation(0, -0.24, -0.15).setScale(0.86)
    flowerPin(clasp, gold, '#56b89e')
    // Gold & crimson lower brocade hem border
    const hem = (t, u) => {
      const a = tau * u
      const y = 0.682 + t * 0.028
      const r = shirtRadius(y) + 0.015
      return [r * Math.sin(a), y, r * shirtDepth * Math.cos(a)]
    }
    panel(p, crimson, [0, 0.55], hem, 48)
    panel(p, gold, [0.55, 1], hem, 48)
  } else {
    const z = shirtDepth * shirtRadius(0.925) + 0.024
    flowerPin(group(p, 0.036, 0.925, z).setScale(0.68), gold, '#56b89e')
  }
}

function hechang(p, bib, color) {
  // Winter snow-fox fur-trimmed Hanfu crane cloak (雪霁鹤氅) worn over an inner 交领右衽 pine-teal winter robe.
  const fur = '#ffffff'
  const pine = '#2d7484'
  const jade = '#6ec9b7'
  const crimson = '#d44552'
  // Stand-up pine-teal inner collar + plush snow-fox fur ring around neck
  lathe(
    p,
    pine,
    0,
    0,
    0,
    [
      [0.146, 1.008],
      [0.144, 1.062],
      [0.12, 1.074],
      [0.095, 1.064],
    ],
    28,
  ).scale.z = 0.89
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    ball(p, fur, 0.178 * Math.sin(a), 1.016 + 0.008 * Math.cos(2 * a), 0.158 * Math.cos(a), 0.052, 0.044, 0.048, 12)
  }
  // Inner pine-teal winter robe visible through the open front of the cloak
  const innerCut = bib ? [0.855, 0.915, 0.965, 1.005] : [0.685, 0.785, 0.865, 0.915, 0.965, 1.005]
  front(
    p,
    pine,
    innerCut.map((y) => [y, -0.104, 0.104]),
    0.011,
  )
  // Authentic 交领右衽 ('y' shape) on the inner pine-teal robe
  for (const s of [-1, 1]) {
    const cut = [0.915, 0.96, 0.995]
    if (s === -1) cut.unshift(0.884)
    else if (bib) cut.unshift(0.86)
    else cut.unshift(0.75, 0.83, 0.875)
    const lapel = (offset, width) =>
      cut.map((y) => {
        const x = s * ((y - 0.885) * 0.74 + offset)
        return [y, Math.max(-0.098, x - width / 2), Math.min(0.098, x + width / 2)]
      })
    const lift = s < 0 ? 0.013 : 0.017
    front(p, ivory, lapel(0, 0.046), lift)
    front(p, gold, lapel(0.018, 0.008), lift + 0.002)
  }
  // Plush vertical white fox-fur front cloak lapels + pine-gold brocade outer edging
  for (const s of [-1, 1]) {
    front(
      p,
      gold,
      innerCut.map((y) => [y, s * 0.122 - 0.007, s * 0.122 + 0.007]),
      0.017,
    )
    front(
      p,
      pine,
      innerCut.map((y) => [y, s * 0.134 - 0.008, s * 0.134 + 0.008]),
      0.016,
    )
    const furPts = bib
      ? [0.975, 0.94, 0.905, 0.87]
      : [0.98, 0.946, 0.912, 0.878, 0.844, 0.81, 0.776, 0.742, 0.708]
    for (const y of furPts) {
      const x = s * 0.104
      const r = shirtRadius(y)
      const z = shirtDepth * Math.sqrt(Math.max(0, r * r - x * x)) + 0.019
      ball(p, fur, x, y, z, 0.028, 0.028, 0.022, 10)
    }
  }
  // Sculpted winter crane-cloak mantle (鹤氅后摆) sweeping cleanly over the back without poking past front shoulders
  if (!bib) {
    const mantle = (t, u) => {
      const a = Math.PI + (u - 0.5) * 2.85
      const backWeight = smooth(0.1, 0.85, -Math.cos(a))
      const drop = 0.08 + backWeight * 0.23
      const y = 1.032 - t * drop
      const r = shirtRadius(y) + 0.024 + 0.014 * t * backWeight
      return [r * Math.sin(a), y, r * 0.855 * Math.cos(a)]
    }
    panel(p, gold, [1, 0.93], mantle, 56)
    panel(p, pine, [0.93, 0.81], mantle, 56)
    panel(p, color, [0.81, 0.55, 0.28, 0], mantle, 56)
  }
  // Ornate winter Hanfu jade-and-gold chest clasp (鎏金碧玉子母扣) + crimson silk tassels
  const claspY = bib ? 0.932 : 0.892
  const claspZ = shirtDepth * shirtRadius(claspY) + 0.03
  rod(p, gold, [-0.098, claspY, claspZ - 0.012], [0.098, claspY, claspZ - 0.012], 0.008)
  for (const s of [-1, 1]) {
    ball(p, gold, s * 0.098, claspY, claspZ - 0.008, 0.02, 0.018, 0.012)
    ball(p, jade, s * 0.098, claspY, claspZ + 0.002, 0.012)
  }
  ball(p, gold, 0, claspY, claspZ + 0.004, 0.024, 0.024, 0.014)
  ball(p, jade, 0, claspY, claspZ + 0.015, 0.014)
  if (!bib) {
    for (const s of [-1, 1]) {
      rod(p, gold, [0, claspY - 0.01, claspZ + 0.005], [s * 0.026, claspY - 0.075, claspZ + 0.01], 0.005)
      cyl(p, crimson, s * 0.026, claspY - 0.098, claspZ + 0.01, 0.014, 0.044, 0.008, 10)
    }
  }
}

export const blouses = {
  ribbon,
  petal,
  wrap,
  cardigan,
  moon,
  cherries,
  bolero,
  sundress,
  trench,
  coat,
  vest,
  laceCollar,
  smock,
  yukata,
  aloha,
  halter,
  shawl,
  flannel,
  poncho,
  frostCape,
  turtleneck,
  paddedCoat,
  qixiong,
  beizi,
  mingAo,
  hechang,
}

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
  } else if (top === 'bolero') {
    // Graceful mid-flared spring sakura cardigan sleeves with blush-pink cuff & gold edge
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.172],
        [0.128, -0.172],
        [0.132, -0.148],
        [0.106, -0.042],
        [0.096, 0.014],
        [0.072, 0.052],
        [0, 0.074],
      ],
      28,
    )
    cyl(p, '#f398b2', 0, -0.158, 0, 0.135, 0.036, 0.131, 28)
    cyl(p, gold, 0, -0.132, 0, 0.133, 0.011, 0.131, 28)
  } else if (top === 'yukata') {
    // Wide open festival kimono sleeve with crimson & gold cuff bands
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.174],
        [0.145, -0.174],
        [0.148, -0.145],
        [0.118, -0.045],
        [0.098, 0.014],
        [0.074, 0.052],
        [0, 0.074],
      ],
      28,
    )
    cyl(p, '#e04850', 0, -0.158, 0, 0.151, 0.038, 0.146, 28)
    cyl(p, gold, 0, -0.128, 0, 0.144, 0.011, 0.141, 28)
  } else if (top === 'qixiong') {
    // Dramatic wide flared Tang Hanfu broad sleeve (唐制广袖) with peach-coral & gold embroidered cuffs
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.175],
        [0.156, -0.175],
        [0.158, -0.146],
        [0.124, -0.042],
        [0.098, 0.014],
        [0.074, 0.052],
        [0, 0.074],
      ],
      30,
    )
    cyl(p, '#ee7a8d', 0, -0.16, 0, 0.161, 0.038, 0.156, 30)
    cyl(p, ivory, 0, -0.138, 0, 0.157, 0.012, 0.155, 30)
    cyl(p, gold, 0, -0.126, 0, 0.153, 0.009, 0.151, 30)
  } else if (top === 'beizi') {
    // Airy Song Dynasty straight-cut Beizi sleeve (宋制直袖) with lotus-jade & ivory brocade cuff
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.17],
        [0.132, -0.17],
        [0.134, -0.138],
        [0.114, -0.04],
        [0.098, 0.014],
        [0.072, 0.052],
        [0, 0.074],
      ],
      28,
    )
    cyl(p, '#3c8c72', 0, -0.156, 0, 0.137, 0.034, 0.134, 28)
    cyl(p, '#fffdf8', 0, -0.135, 0, 0.134, 0.011, 0.133, 28)
    cyl(p, gold, 0, -0.126, 0, 0.132, 0.007, 0.131, 28)
  } else if (top === 'mingAo') {
    // Classic Ming Dynasty Pipa sleeve (明制琵琶袖): generous rounded belly tapering cleanly to a gilded cuff
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.174],
        [0.09, -0.172],
        [0.1, -0.144],
        [0.148, -0.09],
        [0.146, -0.038],
        [0.108, 0.014],
        [0.074, 0.052],
        [0, 0.074],
      ],
      30,
    )
    cyl(p, '#c9384e', 0, -0.158, 0, 0.096, 0.044, 0.106, 26)
    cyl(p, gold, 0, -0.134, 0, 0.106, 0.011, 0.11, 26)
    cyl(p, gold, 0, -0.17, 0, 0.094, 0.009, 0.095, 26)
  } else if (top === 'hechang') {
    // Wide winter Hanfu crane-cloak sleeve (毛领鹤氅广袖) edged in pine-teal brocade, gold & snow-white fox fur
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.172],
        [0.136, -0.172],
        [0.138, -0.142],
        [0.116, -0.044],
        [0.098, 0.014],
        [0.074, 0.052],
        [0, 0.074],
      ],
      28,
    )
    cyl(p, '#2d7484', 0, -0.13, 0, 0.137, 0.03, 0.132, 26)
    cyl(p, gold, 0, -0.112, 0, 0.133, 0.01, 0.131, 26)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      ball(p, '#ffffff', 0.13 * Math.sin(a), -0.158, 0.13 * Math.cos(a), 0.042, 0.038, 0.042, 10)
    }
  } else if (top === 'coat' || top === 'paddedCoat') {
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
    if (top === 'paddedCoat') cyl(p, gold, 0, -0.12, 0, 0.103, 0.014, 0.105, 22)
    // Plush snowy fur cuffs around the wrists
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      ball(p, '#f7f8fc', 0.088 * Math.sin(a), -0.156, 0.088 * Math.cos(a), 0.042, 0.038, 0.042, 10)
    }
  } else if (top === 'frostCape') {
    // Sleek winter sleeve with icy scalloped white-aqua cuff & crystal bead
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.17],
        [0.088, -0.168],
        [0.098, -0.09],
        [0.096, 0.012],
        [0.068, 0.054],
        [0, 0.073],
      ],
      24,
    )
    cyl(p, '#eef8ff', 0, -0.152, 0, 0.096, 0.042, 0.099, 22)
    cyl(p, '#8fd8f6', 0, -0.128, 0, 0.098, 0.012, 0.1, 22)
    ball(p, '#7eefff', 0.094, -0.15, 0.02, 0.016)
  } else if (top === 'turtleneck') {
    // Chunky knit winter sleeve with plump folded rib cuff
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.17],
        [0.096, -0.166],
        [0.122, -0.11],
        [0.114, -0.032],
        [0.098, 0.014],
        [0.07, 0.054],
        [0, 0.074],
      ],
      26,
    )
    cyl(p, tintHex(color, 0.08), 0, -0.154, 0, 0.106, 0.056, 0.11, 22)
    cyl(p, '#c9503d', 0, -0.115, 0, 0.123, 0.018, 0.126, 24)
  } else if (top === 'smock') {
    // Softly puffed gathered botanical sleeve with crisp white ruffled elastic cuff
    lathe(
      p,
      color,
      0,
      0,
      0,
      [
        [0, -0.17],
        [0.084, -0.165],
        [0.124, -0.106],
        [0.118, -0.036],
        [0.096, 0.014],
        [0.068, 0.055],
        [0, 0.073],
      ],
      26,
    )
    cyl(p, ivory, 0, -0.162, 0, 0.098, 0.034, 0.088, 22)
    cyl(p, '#f08758', 0, -0.142, 0, 0.092, 0.012, 0.094, 22)
  } else if (top === 'trench' || top === 'flannel' || top === 'poncho' || top === 'shawl') {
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
    const cuffCol = top === 'flannel' ? '#4e784c' : top === 'shawl' ? '#c66838' : tintHex(color, -0.26)
    cyl(p, cuffCol, 0, -0.15, 0, 0.094, 0.052, 0.098, 22)
    if (top === 'poncho') cyl(p, gold, 0, -0.126, 0, 0.098, 0.011, 0.1, 22)
    else ball(p, gold, 0.088, -0.15, 0.02, 0.016)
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
