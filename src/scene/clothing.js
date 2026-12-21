import { Vector3 } from '@galacean/engine-math'
import { group, box, ball, lathe, rod, cyl, ring, turn, tau, shape, join } from './shapes.js'
import { tintHex, lerp, smooth, computeVertexNormals, quatFromUnitVectors } from './geometry.js'
import { rig, shirtProfile, shirtDepth, shirtMesh, shirtPanelArc } from './shirt.js'
import { bow, panel } from './tailoring.js'
import { blouses, blouseSleeve } from './blouses.js'
import { prints } from './skirtPrints.js'
import { printedSkirt } from './skirts.js'

const cream = '#fff5d9',
  brass = '#ffbf42'

function longSleeves(wear) {
  return [
    'hoodie',
    'jacket',
    'wrap',
    'cardigan',
    'cherries',
    'trench',
    'coat',
    'bolero',
    'smock',
    'yukata',
    'shawl',
    'flannel',
    'poncho',
    'frostCape',
    'turtleneck',
    'paddedCoat',
    'qixiong',
    'beizi',
    'mingAo',
    'hechang',
  ].includes(wear.top)
}

function topDetails(p, wear) {
  const { topColor: shirt, skin } = wear
  if (skin) {
    lathe(
      p,
      skin,
      0,
      0,
      0,
      [
        [0.133, 1],
        [0.098, 1.032],
        [0.08, 1.067],
        [0.079, rig.neck],
        [0.114, rig.neck + 0.043],
        [0, rig.neck + 0.061],
      ],
      28,
    )
  }
  if (wear.top === 'polo') {
    const seam = tintHex(shirt, -0.2)
    lathe(
      p,
      seam,
      0,
      0,
      0,
      [
        [0.139, 1.022],
        [0.123, 1.053],
        [0.101, 1.061],
        [0.076, 1.056],
      ],
      28,
    ).scale.z = 0.87
    for (const s of [-1, 1]) {
      box(p, seam, s * 0.073, 1.007, 0.143, 0.112, 0.108, 0.026, 0.011).setRotation(0.735, -s * 0.21, s * 0.54)
    }
    for (const [y, z] of [
      [0.949, 0.207],
      [0.888, 0.209],
    ])
      ball(p, cream, 0, y, z, 0.018, 0.016, 0.011)
    return
  }
  const bib = wear.bottom === 'bib' || wear.bottom === 'apron'
  if (!['turtleneck', 'poncho', 'paddedCoat', 'hechang'].includes(wear.top)) {
    lathe(
      p,
      wear.top === 'cherries' ? '#c52c46' : cream,
      0,
      0,
      0,
      [
        [0.112, 1.014],
        [0.165, 1.017],
        [0.149, 1.04],
        [0.117, 1.055],
        [0.105, 1.04],
      ],
      24,
    ).scale.z = 0.89
  }

  const contrast = shirt === '#fff0cc' ? '#466191' : cream
  if (wear.top === 'tee') {
    for (const d of [-1, 1]) {
      ball(p, cream, d * 0.076, 1.014, 0.123, 0.094, 0.031, 0.064).setRotation(0.59, -d * 0.39, -d * 0.174)
      ball(p, '#df584f', d * 0.042, 0.964, 0.178, 0.055, 0.031, 0.027).rotation.z = d * 0.329
    }
    ball(p, brass, 0, 0.965, 0.197, 0.021)
  }
  if (wear.top === 'stripe') {
    // The upper bands stop at the armholes, even when a sleeve is raised.
    function stripe(arc, rows) {
      for (const side of [-1, 1])
        panel(p, contrast, rows, ([r, y], u) => {
          const a = (u - 0.5) * arc
          return [side * r * Math.sin(a), y, side * r * shirtDepth * Math.cos(a)]
        }, 20)
    }
    stripe(Math.PI, [
      [0.263, 0.696],
      [0.258, 0.74],
    ])
    stripe(shirtPanelArc, [
      [0.257, 0.798],
      [0.259, 0.842],
    ])
    stripe(shirtPanelArc, [
      [0.267, 0.9],
      [0.269, 0.915],
      [0.261, 0.944],
    ])
  }
  if (Object.hasOwn(blouses, wear.top)) return blouses[wear.top](p, bib, shirt)
  if (wear.top === 'hoodie') {
    ball(p, shirt, 0, 0.915, -0.159, 0.294, 0.135, 0.157)
    for (const side of [-1, 1]) {
      const x = side * 0.077
      rod(p, shirt, [x * 2.65, 0.974, -0.031], [x, 0.945, 0.192], 0.055)
      const end = [x * 1.18, bib ? 0.865 : 0.778, bib ? 0.26 : 0.237]
      rod(p, cream, [x, 0.953, 0.203], end, 0.012)
      ball(p, brass, ...end, 0.02)
    }
  }
  if (wear.top === 'sailor') {
    const knot = bib ? [0, 0.927, 0.227] : [0, 0.848, 0.246]
    for (const side of [-1, 1]) {
      rod(p, contrast, [side * 0.185, 0.985, 0.101], knot, 0.053, 0.036)
      rod(p, '#e24243', knot, [side * 0.057, bib ? 0.83 : 0.701, bib ? 0.273 : 0.251], 0.024, 0.038)
    }
    ball(p, '#ef5041', 0, knot[1], knot[2] + 0.016, 0.059, 0.044, 0.038)
  } else if (wear.top === 'jacket') {
    for (const side of [-1, 1]) {
      rod(p, tintHex(shirt, -0.17), [side * 0.18, 0.994, 0.101], [side * 0.034, 0.902, 0.223], 0.056, 0.036)
      if (!bib)
        box(p, tintHex(shirt, -0.16), side * 0.142, 0.724, 0.202, 0.105, 0.079, 0.035, 0.016).rotation.y =
          side * 0.52
    }
    if (bib) {
      ball(p, brass, 0, 0.938, 0.233, 0.024)
      return
    }
    rod(p, tintHex(shirt, -0.16), [0, 0.959, 0.202], [0, 0.629, 0.241], 0.014)
    for (const y of [0.731, 0.826, 0.921]) ball(p, brass, 0, y, 0.236 - (y - 0.7) * 0.095, 0.023)
  } else if (wear.top === 'daisy') {
    const flower = bib ? group(p, 0, 0.925, 0.254).setScale(0.54) : group(p, 0, 0.828, 0.218)
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7
      ball(flower, contrast, 0.083 * Math.sin(a), 0.083 * Math.cos(a), 0, 0.038, 0.062, 0.026).rotation.z = -a
    }
    ball(flower, brass, 0, 0, 0.017, 0.061, 0.061, 0.026)
  }
}

function clothDepth(radius, x, ratio = shirtDepth) {
  return ratio * Math.sqrt(Math.max(0, radius * radius - x * x))
}

function braces(p, color, apron) {
  const path = [
    [0.283, 0.826, 1],
    [0.283, 0.857, 1],
    ...shirtProfile.slice(5, 9).map(([r, y]) => [r, y, 1]),
    [0.193, 1.01, 1],
    [0.185, 1.022, 0.66],
    [0.181, 1.03, 0],
    [0.185, 1.022, -0.66],
    [0.193, 1.01, -1],
    ...shirtProfile
      .slice(4, 9)
      .reverse()
      .map(([r, y]) => [r, y, -1]),
    [0.264, 0.734, -1],
    [0.276, 0.69, -1],
    [0.299, 0.659, -1],
  ]
  for (const s of [-1, 1]) {
    const offset = s * 0.15
    const front = (r, x) => clothDepth(r, x) + 0.029
    panel(
      p,
      color,
      path,
      ([r, y, sign], u) => {
        const t = sign > 0 ? 0 : Math.min(1, Math.max(0, (0.975 - y) / 0.296))
        const x = offset * (1 - 2 * t) + (u - 0.5) * 0.066
        const z = sign * (clothDepth(r, x) + 0.016 + (sign < 0 ? 0.005 * s : 0))
        const slope = (0.15 - Math.abs(x)) * 0.36 * smooth(0.98, 1.03, y)
        return [x, y + slope, z]
      },
      6,
    )
    const z = front(0.283, offset)
    box(p, color, offset, 0.826, z, 0.066, 0.087, 0.021, 0.01).rotation.y = s * 0.44
    ball(p, brass, offset, 0.834, z + 0.012, 0.023, 0.018, 0.013)
    ball(p, cream, offset - 0.004, 0.84, z + 0.022, 0.006)
    if (apron) ball(p, '#f1c785', offset, 0.803, z + 0.014, 0.012, 0.009, 0.007)
  }
}

function bibPanel(p, color) {
  const rows = [
    [0.307, 0.633],
    [0.29, 0.685],
    [0.272, 0.765],
    [0.276, 0.837],
    [0.277, 0.856],
  ]
  panel(
    p,
    color,
    rows,
    ([r, y], u) => {
      const x = (2 * u - 1) * lerp(0.239, 0.193, (y - 0.633) / 0.223)
      return [x, y, clothDepth(r, x) + 0.007]
    },
    20,
  )
}

const apronProfile = [
  [0.344, 0.321],
  [0.355, 0.33],
  [0.357, 0.341],
  [0.353, 0.367],
  [0.319, 0.52],
  [0.288, 0.637],
  [0.284, 0.672],
]
function skirtUndershorts(p) {
  // Compact cream modesty shorts hidden inside skirts so swinging or low camera
  // angles never expose hollow gaps, while staying safely above every seat surface.
  lathe(
    p,
    '#fff6e8',
    0,
    0,
    0,
    [
      [0, 0.442],
      [0.215, 0.448],
      [0.258, 0.495],
      [0.272, 0.575],
      [0.264, 0.642],
      [0, 0.644],
    ],
    28,
  ).scale.z = 0.84
}
function bakeSkirtNode(node) {
  const parts = []
  node.collect(null, parts)
  return {
    mesh: join(parts.map((part) => part.geom)),
    fabric: null,
    vertexColor: true,
    dispose() {},
  }
}
function coffeeApron(p, cloth) {
  const strap = '#b67d43',
    pocket = '#744436'
  skirtUndershorts(p)
  const skirtNode = group()
  lathe(skirtNode, cloth, 0, 0, 0, apronProfile, 48).scale.z = 0.87
  lathe(
    skirtNode,
    '#dfad6f',
    0,
    0,
    0,
    [
      [0.359, 0.35],
      [0.357, 0.36],
    ],
    48,
  ).scale.z = 0.87
  bibPanel(p, cloth)
  braces(p, strap, true)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (0.02 + 0.035 * i)
      box(p, strap, x, 0.84, clothDepth(0.276, x) + 0.009, 0.022, 0.007, 0.005).rotation.y = x * 3
    }
    const bow = group(p, 0, 0.65, -0.257)
    ball(bow, strap, s * 0.064, 0.012, -0.01, 0.081, 0.04, 0.032).rotation.z = s * 0.24
    box(bow, strap, s * 0.055, -0.048, -0.013, 0.052, 0.122, 0.019, 0.009).setRotation(0.1, 0, s * 0.66)
  }
  ball(p, '#8c5531', 0, 0.654, -0.287, 0.035, 0.03, 0.03)

  const badge = group(p, -0.088, 0.746, 0.22).setRotation(0, -0.27, 0)
  cyl(badge, '#397b73', 0, 0, 0, 0.047, 0.017, 0.047, 24).rotation.x = turn
  for (const s of [-1, 1]) ball(badge, brass, s * 0.011, 0, 0.009, 0.012, 0.022, 0.005).rotation.z = -s * 0.64
  for (let i = 0; i < 2; i++)
    box(p, cream, 0.085, 0.712 + 0.036 * i, 0.22, 0.094, 0.019, 0.009, 0.004).rotation.y = 0.24

  // The little cup is sewn to a curved pocket with a turned top edge.
  panel(
    skirtNode,
    pocket,
    [
      [0.337, 0.454],
      [0.331, 0.48],
      [0.315, 0.54],
      [0.301, 0.594],
    ],
    ([r, y], u) => {
      const x = 0.18 * (2 * u - 1)
      return [x, y + (y === 0.454 ? 0.023 * Math.pow(x / 0.18, 4) : 0), clothDepth(r, x, 0.87) + 0.012]
    },
    24,
  )
  for (const s of [-1, 1]) ball(skirtNode, brass, s * 0.15, 0.575, 0.248, 0.013)
  const cup = group(skirtNode, -0.009, 0.516, 0.295).setRotation(-0.21, 0, 0)
  cyl(cup, cream, 0, -0.009, 0, 0.036, 0.044, 0.051, 20).scale.z = 0.14
  ring(cup, cream, 0.049, -0.007, 0, 0.014, 0.006, 14)
  for (const x of [-0.024, 0, 0.024]) rod(cup, cream, [x, 0.023, 0], [x - 0.007, 0.046, 0], 0.005)
  return bakeSkirtNode(skirtNode)
}

function denimShorts(p, color) {
  const patch = tintHex(color, 0.09)
  lathe(
    p,
    color,
    0,
    0,
    0,
    [
      [0, 0.412],
      [0.252, 0.422],
      [0.313, 0.506],
      [0.305, 0.58],
      [0.281, 0.706],
      [0, 0.706],
    ],
    36,
  ).scale.z = 0.857
  cyl(p, tintHex(color, -0.17), 0, 0.669, 0, 0.299, 0.067, 0.286, 36).scale.z = 0.869
  ball(p, brass, 0, 0.67, 0.26, 0.025, 0.024, 0.012)
  for (const s of [-1, 1]) {
    panel(
      p,
      patch,
      [
        [0.31, 0.477],
        [0.316, 0.508],
        [0.309, 0.579],
        [0.303, 0.611],
      ],
      ([r, y], u) => {
        const x = s * 0.138 + (u - 0.5) * 0.147
        const curve = y < 0.5 ? 0.038 * (2 * u - 1) ** 4 : 0
        return [x, y + curve, clothDepth(r, x, 0.857) + 0.008]
      },
    )
    const pocket = group(p, s * 0.138, 0.539, 0.246).setRotation(-0.1, s * 0.43, 0)
    for (let i = -2; i <= 2; i++) box(pocket, cream, i * 0.03, 0.057, -i * i * 0.001, 0.018, 0.007, 0.005)
    ball(pocket, brass, -s * 0.046, 0.028, 0.002, 0.011)
    box(pocket, color, 0, 0.131, -0.003, 0.038, 0.088, 0.03, 0.008)
  }
}

function bottom(p, wear, engine) {
  const jeans = wear.bottomColor
  if (Object.hasOwn(prints, wear.bottom)) {
    skirtUndershorts(p)
    return printedSkirt(p, wear, engine)
  }
  if (wear.bottom === 'bloomers') return denimShorts(p, jeans)
  if (wear.bottom === 'apron') return coffeeApron(p, jeans)
  if (wear.bottom === 'skirt') {
    // Alternate raised pleats around the full circumference, skinned so the
    // pleated skirt drapes cleanly over the lap when sitting or swinging.
    skirtUndershorts(p)
    const skirtNode = group()
    const hem = lathe(
      skirtNode,
      jeans,
      0,
      0,
      0,
      [
        [0.363, 0.337],
        [0.364, 0.355],
        [0.303, 0.589],
        [0.293, 0.694],
      ],
      48,
    )
    hem.scale.z = 0.853
    for (let j = 0; j < 16; j++) {
      const pleat = group(skirtNode).setRotation(0, (tau * j) / 16, 0)
      const near = 0.362 * Math.hypot(Math.sin((tau * j) / 16), 0.85 * Math.cos((tau * j) / 16))
      rod(pleat, tintHex(jeans, 0.085), [0, 0.36, near - 0.022], [0, 0.614, near * 0.81 - 0.015], 0.029, 0.016)
    }
    lathe(
      skirtNode,
      cream,
      0,
      0,
      0,
      [
        [0.375, 0.362],
        [0.368, 0.388],
      ],
      48,
    ).scale.z = 0.853
    lathe(
      p,
      tintHex(jeans, -0.17),
      0,
      0,
      0,
      [
        [0.306, 0.614],
        [0.301, 0.675],
      ],
      32,
    ).scale.z = 0.844
    box(p, brass, 0, 0.647, 0.258, 0.084, 0.056, 0.017, 0.015)
    return bakeSkirtNode(skirtNode)
  } else {
    lathe(
      p,
      jeans,
      0,
      0,
      0,
      [
        [0, 0.396],
        [0.127, 0.397],
        [0.214, 0.416],
        [0.269, 0.448],
        [0.294, 0.494],
        [0.305, 0.566],
        [0.299, 0.634],
        [0.286, 0.646],
        [0.28, 0.66],
        [0.128, 0.669],
        [0, 0.67],
      ],
      32,
    ).scale.z = 0.845
  }
  if (wear.bottom === 'culottes') {
    // Spring gardener high-waisted culottes with woven belt, twin pockets & tucked tulip.
    lathe(
      p,
      '#b67c44',
      0,
      0,
      0,
      [
        [0.307, 0.618],
        [0.302, 0.678],
      ],
      32,
    ).scale.z = 0.85
    box(p, brass, 0, 0.648, 0.258, 0.082, 0.056, 0.018, 0.012)
    box(p, '#b67c44', 0, 0.648, 0.264, 0.048, 0.032, 0.014, 0.006)
    const patch = tintHex(jeans, 0.12)
    for (const s of [-1, 1]) {
      panel(
        p,
        patch,
        [
          [0.308, 0.485],
          [0.312, 0.525],
          [0.306, 0.59],
          [0.3, 0.614],
        ],
        ([r, y], u) => {
          const x = s * 0.142 + (u - 0.5) * 0.142
          const curve = y < 0.51 ? 0.03 * (2 * u - 1) ** 4 : 0
          return [x, y + curve, clothDepth(r, x, 0.845) + 0.009]
        },
      )
      ball(p, brass, s * 0.195, 0.596, clothDepth(0.304, s * 0.195, 0.845) + 0.013, 0.012)
    }
    // Tiny spring yellow tulip tucked inside the right hip pocket
    const sprout = group(p, -0.142, 0.606, 0.236).setRotation(-0.1, -0.44, 0.18)
    rod(sprout, '#4f9c58', [0, -0.01, 0], [-0.006, 0.052, 0.004], 0.007)
    ball(sprout, '#5bb25e', 0.018, 0.028, 0.002, 0.014, 0.032, 0.007).rotation.z = -0.48
    ball(sprout, '#ffd046', -0.008, 0.062, 0.006, 0.023, 0.027, 0.015)
    return
  }
  if (wear.bottom === 'pareo') {
    // Summer resort shorts with colorful knotted beach pareo waist sash & tropical flower.
    lathe(
      p,
      '#35a2a8',
      0,
      0,
      0,
      [
        [0.309, 0.608],
        [0.303, 0.68],
      ],
      36,
    ).scale.z = 0.855
    lathe(
      p,
      '#ff7a6b',
      0,
      0,
      0,
      [
        [0.312, 0.635],
        [0.31, 0.654],
      ],
      36,
    ).scale.z = 0.855
    const knot = group(p, -0.165, 0.625, 0.215).setRotation(-0.15, -0.56, 0.12)
    ball(knot, '#35a2a8', 0, 0, 0, 0.044, 0.036, 0.032)
    rod(knot, '#35a2a8', [0, -0.01, 0], [-0.034, -0.145, 0.015], 0.028, 0.018)
    rod(knot, '#ff7a6b', [0.01, -0.01, 0.005], [0.042, -0.125, 0.02], 0.024, 0.014)
    ball(knot, '#ffe169', 0, 0.004, 0.026, 0.022, 0.022, 0.012)
    return
  }
  if (wear.bottom === 'cordPants') {
    // Autumn high-waisted corduroy trousers with leather belt, studs & golden leaf hip patch.
    lathe(
      p,
      '#5c3621',
      0,
      0,
      0,
      [
        [0.308, 0.614],
        [0.302, 0.678],
      ],
      36,
    ).scale.z = 0.85
    box(p, brass, 0, 0.648, 0.258, 0.088, 0.06, 0.018, 0.014)
    box(p, '#5c3621', 0, 0.648, 0.264, 0.052, 0.034, 0.015, 0.007)
    for (const s of [-1, 1]) {
      box(p, tintHex(jeans, -0.14), s * 0.12, 0.648, 0.236, 0.032, 0.072, 0.026, 0.007).rotation.y = s * 0.42
      ball(p, brass, s * 0.185, 0.59, clothDepth(0.304, s * 0.185, 0.845) + 0.012, 0.012)
    }
    const leaf = group(p, -0.145, 0.535, 0.236).setRotation(-0.08, -0.45, 0.22)
    for (const a of [-0.5, 0, 0.5])
      ball(leaf, '#f2a433', Math.sin(a) * 0.024, Math.cos(a) * 0.024, 0, 0.014, 0.03, 0.008).rotation.z = -a
    return
  }
  if (wear.bottom === 'knitPants') {
    // Winter plush knit trousers with snowy ribbed waistband & twin pom-pom drawstrings.
    lathe(
      p,
      '#f7f9fd',
      0,
      0,
      0,
      [
        [0.309, 0.612],
        [0.303, 0.682],
      ],
      36,
    ).scale.z = 0.855
    for (const s of [-1, 1]) {
      rod(p, '#f7f9fd', [s * 0.018, 0.648, 0.256], [s * 0.052, 0.545 + s * 0.012, 0.278], 0.009)
      ball(p, '#ffffff', s * 0.054, 0.535 + s * 0.012, 0.28, 0.028)
    }
    return
  }
  if (wear.bottom !== 'bib') {
    lathe(
      p,
      tintHex(jeans, -0.17),
      0,
      0,
      0,
      [
        [0.306, 0.614],
        [0.301, 0.675],
      ],
      32,
    ).scale.z = 0.844
    box(p, brass, 0, 0.647, 0.258, 0.084, 0.056, 0.017, 0.015)
    return
  }
  bibPanel(p, jeans)
  braces(p, jeans, false)
  box(p, tintHex(jeans, 0.16), 0, 0.729, 0.23, 0.173, 0.118, 0.023, 0.011)
  box(p, tintHex(jeans, 0.45), 0, 0.779, 0.243, 0.172, 0.012, 0.011, 0.005)
  ball(p, '#ffc44b', 0, 0.725, 0.245, 0.035, 0.029, 0.01)
  ball(p, '#b5e17c', 0.019, 0.754, 0.246, 0.023, 0.009, 0.008).rotation.z = 0.56
}
export function sleeveCuff(p, wear) {
  const shirt = wear.topColor
  const trim =
    wear.top === 'moon'
      ? brass
      : wear.top === 'aloha'
        ? tintHex(shirt, -0.14)
        : wear.top === 'vest'
          ? '#4c8f58'
          : wear.top === 'halter'
            ? '#fffef7'
            : cream
  const cuff = wear.top === 'polo' ? tintHex(shirt, 0.08) : longSleeves(wear) ? shirt : trim
  lathe(
    p,
    cuff,
    0,
    0,
    0,
    [
      [0, -0.233],
      [0.091, -0.233],
      [0.099, -0.227],
      [0.101, -0.189],
      [0.098, -0.184],
      [0, -0.184],
    ],
    24,
  )
}

export function forearm(p, wear) {
  const { skin, topColor: shirt } = wear
  if (longSleeves(wear) && Object.hasOwn(blouses, wear.top)) {
    blouseSleeve(p, wear)
  } else if (longSleeves(wear)) {
    lathe(p, shirt, 0, 0, 0, [
      [0, -0.187],
      [0.083, -0.186],
      [0.096, -0.129],
      [0.095, 0.004],
      [0.075, 0.044],
      [0.042, 0.068],
      [0, 0.071],
    ])
    cyl(p, tintHex(shirt, -0.18), 0, -0.166, 0, 0.087, 0.052, 0.092, 20)
  } else if (skin) {
    lathe(p, skin, 0, 0, 0, [
      [0, -0.203],
      [0.052, -0.193],
      [0.058, -0.144],
      [0.066, -0.085],
      [0.07, -0.027],
      [0.069, 0.016],
      [0.052, 0.047],
      [0, 0.066],
    ])
  }
  if (!skin) return
  ball(p, skin, 0, -0.237, 0.013, 0.086, 0.087, 0.087, 22)
}

export function thigh(p, wear) {
  const { skin, bottomColor: jeans } = wear
  if (wear.bottom === 'pants' || wear.bottom === 'cordPants') {
    cyl(p, jeans, 0, -0.106, 0, 0.104, 0.332, 0.129, 20)
    if (wear.bottom === 'cordPants') {
      cyl(p, tintHex(jeans, -0.14), 0, -0.106, 0, 0.107, 0.016, 0.112, 20)
    }
    return
  }
  if (wear.bottom === 'knitPants') {
    lathe(
      p,
      jeans,
      0,
      0,
      0,
      [
        [0, -0.26],
        [0.112, -0.256],
        [0.132, -0.13],
        [0.134, -0.01],
        [0.115, 0.078],
        [0, 0.105],
      ],
      24,
    )
    cyl(p, '#c9503d', 0, -0.175, 0, 0.128, 0.026, 0.132, 22)
    return
  }
  if (skin) cyl(p, skin, 0, -0.169, 0, 0.074, 0.192, 0.09, 20)
  if (wear.bottom === 'skirt' || wear.bottom === 'apron' || Object.hasOwn(prints, wear.bottom)) return
  if (wear.bottom === 'culottes') {
    // Wide flared knee-length spring gardener culotte legs
    lathe(
      p,
      jeans,
      0,
      0,
      0,
      [
        [0, -0.212],
        [0.156, -0.208],
        [0.148, -0.12],
        [0.134, -0.015],
        [0.112, 0.075],
        [0, 0.105],
      ],
      26,
    )
    cyl(p, tintHex(jeans, -0.16), 0, -0.198, 0, 0.159, 0.032, 0.156, 26)
    return
  }
  if (wear.bottom === 'pareo') {
    lathe(
      p,
      jeans,
      0,
      0,
      0,
      [
        [0, -0.148],
        [0.112, -0.145],
        [0.128, -0.06],
        [0.129, 0.028],
        [0.102, 0.086],
        [0, 0.113],
      ],
      24,
    )
    cyl(p, '#35a2a8', 0, -0.146, 0, 0.117, 0.026, 0.12, 24)
    cyl(p, '#ff7a6b', 0, -0.125, 0, 0.12, 0.014, 0.122, 24)
    return
  }
  if (wear.bottom === 'bloomers') {
    lathe(
      p,
      jeans,
      0,
      0,
      0,
      [
        [0, -0.147],
        [0.117, -0.142],
        [0.145, -0.09],
        [0.152, -0.027],
        [0.147, 0.022],
        [0.113, 0.073],
        [0, 0.098],
      ],
      28,
    ).scale.z = 1.3
    cyl(p, tintHex(jeans, 0.14), 0, -0.143, 0, 0.117, 0.052, 0.138, 28).scale.z = 1.29
    return
  }
  lathe(p, jeans, 0, 0, 0, [
    [0, -0.147],
    [0.108, -0.145],
    [0.124, -0.061],
    [0.127, 0.028],
    [0.102, 0.086],
    [0, 0.113],
  ])
  lathe(p, tintHex(jeans, 0.22), 0, 0, 0, [
    [0, -0.17],
    [0.11, -0.17],
    [0.118, -0.163],
    [0.121, -0.114],
    [0.115, -0.109],
    [0, -0.109],
  ])
}

export function shin(p, wear) {
  const { skin, bottomColor: jeans } = wear
  const pants = wear.bottom === 'pants' || wear.bottom === 'cordPants' || wear.bottom === 'knitPants'
  if (!pants && !skin) return
  lathe(p, pants ? jeans : skin, 0, 0, 0, [
    [0, -0.246],
    [0.059, -0.229],
    [0.066, -0.144],
    [0.077, -0.064],
    [0.075, 0.005],
    [0.062, 0.039],
    [0.033, 0.064],
    [0, 0.071],
  ]).setScale(pants ? 1.4 : 1, 1, pants ? 1.4 : 1.06)
  if (wear.bottom === 'knitPants') {
    cyl(p, '#f7f9fd', 0, -0.184, 0, 0.112, 0.078, 0.115, 22)
  } else if (wear.bottom === 'cordPants') {
    cyl(p, tintHex(jeans, -0.22), 0, -0.132, 0, 0.114, 0.064, 0.118, 22)
    ball(p, brass, 0.116, -0.13, 0.02, 0.013)
  } else if (pants) {
    cyl(p, tintHex(jeans, 0.18), 0, -0.18, 0, 0.104, 0.066, 0.108, 20)
  } else {
    cyl(p, cream, 0, -0.195, 0, 0.077, 0.161, 0.087, 20)
    cyl(p, '#edb35c', 0, -0.134, 0, 0.088, 0.017, 0.088, 20)
  }
}

export function shoe(p, wear, side) {
  const { shoes: style, shoesColor: color, skin } = wear
  const trim = tintHex(color, -0.31)
  if (style === 'sandals') {
    // Open woven summer sandals with cork footbed, cross straps & ankle buckle.
    lathe(
      p,
      '#d5a66c',
      0,
      0,
      0.046,
      [
        [0, -0.105],
        [0.098, -0.105],
        [0.109, -0.096],
        [0.109, -0.064],
        [0.098, -0.056],
        [0, -0.056],
      ],
      32,
    ).scale.z = 1.61
    // Bare foot resting on the footbed (falls back to warm sand insole in solo thumbnails)
    lathe(
      p,
      skin || '#f6d2b4',
      0,
      0,
      0.045,
      [
        [0, -0.06],
        [0.094, -0.06],
        [0.097, -0.036],
        [0.088, -0.002],
        [0.066, 0.025],
        [0, 0.036],
      ],
      28,
    ).scale.z = 1.54
    ball(p, skin || '#f6d2b4', 0, -0.015, -0.025, 0.086, 0.072, 0.086, 18)
    // Woven leather forefoot straps arching cleanly over the instep + ankle strap
    for (const [z, y, tilt] of [
      [0.125, 0.022, 0.28],
      [0.065, 0.036, -0.24],
    ]) {
      const band = group(p, 0, y, z).setRotation(0.24, tilt * side, 0)
      ball(band, color, 0, 0, 0, 0.104, 0.028, 0.032, 18)
      ball(band, tintHex(color, 0.25), 0, 0.008, 0.004, 0.086, 0.014, 0.018, 14)
    }
    ring(p, color, 0, 0.048, -0.012, 0.096, 0.017, 22).rotation.x = turn
    ball(p, brass, side * 0.094, 0.05, 0.016, 0.022, 0.02, 0.014, 14)
    return
  }
  if (style === 'geta') {
    // Summer festival wooden two-tooth geta sandal with bright fabric hanao straps & gold bell.
    const wood = '#d69c5c',
      grain = '#a66d38'
    // Two carved wooden teeth (ha) resting flush at y = -0.105
    box(p, grain, 0, -0.089, 0.115, 0.17, 0.032, 0.044, 0.008)
    box(p, grain, 0, -0.089, -0.035, 0.17, 0.032, 0.044, 0.008)
    // Natural cedar wood deck platform
    box(p, wood, 0, -0.061, 0.046, 0.205, 0.03, 0.34, 0.014)
    // Bare foot resting on wooden deck
    lathe(
      p,
      skin || '#f6d2b4',
      0,
      0,
      0.045,
      [
        [0, -0.048],
        [0.09, -0.048],
        [0.094, -0.025],
        [0.085, 0.006],
        [0.064, 0.03],
        [0, 0.04],
      ],
      28,
    ).scale.z = 1.52
    ball(p, skin || '#f6d2b4', 0, -0.008, -0.024, 0.084, 0.07, 0.084, 18)
    // V-shaped padded hanao straps arching from toe post to both sides
    for (const s of [-1, 1]) {
      rod(p, color, [0, 0.024, 0.165], [s * 0.095, 0.015, 0.018], 0.022, 0.02)
      rod(p, cream, [0, 0.028, 0.162], [s * 0.088, 0.02, 0.022], 0.008, 0.008)
    }
    ball(p, color, 0, 0.014, 0.168, 0.024)
    ball(p, brass, side * 0.1, 0.02, 0.042, 0.018)
    return
  }
  const boot = style === 'boots',
    snow = style === 'snowboots',
    ankle = style === 'ankleBoots',
    furBoot = style === 'furBoots',
    xiuhua = style === 'xiuhua',
    cloudBoot = style === 'cloudBoots',
    strap = style === 'strap'
  const sole = style === 'lace' || style === 'sneaker' || snow || furBoot || xiuhua || cloudBoot ? cream : trim
  lathe(
    p,
    sole,
    0,
    0,
    0.046,
    [
      [0, -0.105],
      [0.098, -0.105],
      [0.11, -0.097],
      [0.111, -0.062],
      [0.1, -0.055],
      [0, -0.055],
    ],
    32,
  ).scale.z = 1.61
  lathe(
    p,
    color,
    0,
    0,
    0.046,
    [
      [0, -0.069],
      [0.106, -0.069],
      [0.111, -0.044],
      [0.104, 0.002],
      [0.085, 0.032],
      [0.054, 0.048],
      [0, 0.055],
    ],
    32,
  ).scale.z = 1.59
  ball(p, color, 0, -0.01, -0.028, 0.098, 0.082, 0.098, 22)
  if (snow) {
    const fur = '#f7f9fd'
    cyl(p, color, 0, 0.082, -0.005, 0.104, 0.168, 0.116, 20)
    // Fluffy plush sheepskin cuff ring
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      ball(p, fur, 0.114 * Math.sin(a), 0.158, -0.005 + 0.114 * Math.cos(a), 0.046, 0.042, 0.046, 10)
    }
    ball(p, fur, side * 0.125, 0.118, 0.045, 0.034)
    ball(p, tintHex(color, -0.2), side * 0.118, 0.145, 0.03, 0.014)
  } else if (furBoot) {
    // Chic winter ankle booties with snowy fur tongue trim & twin dangling pom-poms
    const fur = '#f7f9fd'
    cyl(p, color, 0, 0.072, -0.005, 0.096, 0.146, 0.108, 20)
    ring(p, fur, 0, 0.14, -0.005, 0.102, 0.026, 20).rotation.x = turn
    ball(p, fur, 0, 0.085, 0.094, 0.056, 0.068, 0.024, 16)
    rod(p, cream, [side * 0.092, 0.126, 0.02], [side * 0.126, 0.076, 0.052], 0.008)
    rod(p, cream, [side * 0.092, 0.126, 0.02], [side * 0.12, 0.098, 0.012], 0.008)
    ball(p, '#ffffff', side * 0.13, 0.068, 0.056, 0.028)
    ball(p, '#ffffff', side * 0.124, 0.092, 0.008, 0.025)
  } else if (ankle) {
    // Vintage autumn lace-up leather ankle boots with folded suede cuff & criss-cross laces
    cyl(p, color, 0, 0.066, -0.005, 0.095, 0.134, 0.106, 20)
    cyl(p, trim, 0, 0.122, -0.005, 0.106, 0.038, 0.108, 20)
    ball(p, trim, 0, -0.022, 0.144, 0.094, 0.058, 0.082, 20)
    for (const [y, z] of [
      [0.036, 0.108],
      [0.064, 0.102],
      [0.092, 0.098],
    ]) {
      box(p, cream, 0, y, z, 0.102, 0.014, 0.016, 0.006)
      for (const s of [-1, 1]) ball(p, brass, s * 0.055, y, z, 0.011)
    }
  } else if (style === 'maryjane') {
    // Sweet spring double-strap T-bar Mary Janes with pearl buckles & cream lining
    ball(p, cream, 0, 0.036, 0.078, 0.078, 0.026, 0.074, 18)
    for (const [y, z] of [
      [0.05, 0.102],
      [0.064, 0.058],
    ]) {
      ball(p, trim, 0, y, z, 0.092, 0.019, 0.022, 18)
      ball(p, '#fffef4', side * 0.074, y + 0.005, z + 0.012, 0.016)
    }
    rod(p, trim, [0, 0.042, 0.132], [0, 0.068, 0.054], 0.012)
  } else if (xiuhua) {
    // Traditional Chinese upturned-toe embroidered Hanfu silk shoes (绣花翘头履)
    ball(p, color, 0, 0.008, 0.184, 0.048, 0.024, 0.056, 18).rotation.x = -0.68
    ball(p, brass, 0, 0.032, 0.222, 0.024, 0.024, 0.018, 14)
    ring(p, brass, 0, 0.046, -0.014, 0.094, 0.011, 22).rotation.x = turn
    // Delicate embroidered 5-petal blossom perched crisply on the vamp
    const fl = group(p, 0, 0.046, 0.132).setRotation(-1.05, 0, 0)
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5
      ball(fl, cream, 0.026 * Math.sin(a), 0.026 * Math.cos(a), 0, 0.016, 0.024, 0.01, 12).rotation.z = -a
    }
    ball(fl, brass, 0, 0, 0.011, 0.017)
  } else if (cloudBoot) {
    // Winter Hanfu fur-trimmed upturned cloud-toe boots (云头暖靴)
    const fur = '#f8fbff'
    ball(p, color, 0, 0.01, 0.186, 0.052, 0.026, 0.058, 18).rotation.x = -0.66
    // Gilded ruyi cloud scroll appliqué standing cleanly outside the upturned toe
    for (const [cx, cy, cz, r] of [
      [0, 0.036, 0.228, 0.026],
      [-0.028, 0.022, 0.212, 0.019],
      [0.028, 0.022, 0.212, 0.019],
    ])
      ball(p, brass, cx, cy, cz, r, r * 0.9, r * 0.72, 12)
    cyl(p, color, 0, 0.076, -0.005, 0.098, 0.156, 0.11, 22)
    box(p, brass, 0, 0.074, 0.098, 0.024, 0.118, 0.012, 0.006)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      ball(p, fur, 0.108 * Math.sin(a), 0.15, -0.005 + 0.108 * Math.cos(a), 0.042, 0.038, 0.042, 10)
    }
    ball(p, brass, side * 0.108, 0.098, 0.026, 0.017)
  } else if (boot) {
    cyl(p, color, 0, 0.09, -0.005, 0.098, 0.182, 0.111, 20)
    cyl(p, trim, 0, 0.18, -0.005, 0.115, 0.037, 0.116, 20)
    box(p, cream, 0, 0.127, 0.104, 0.081, 0.032, 0.014, 0.007)
  } else if (strap) {
    ball(p, trim, 0, 0.056, 0.076, 0.092, 0.026, 0.03, 20)
    ball(p, brass, side * 0.066, 0.062, 0.097, 0.023, 0.02, 0.016, 16)
  } else if (style === 'flats') {
    const knot = group(p, 0, 0.043, 0.137).setRotation(-0.96, 0, 0).setScale(0.63)
    bow(knot, tintHex(color, 0.36), false)
    ball(knot, brass, 0, 0, 0.039, 0.028)
  } else if (style === 'loafer') {
    ball(p, color, 0, 0.029, 0.106, 0.097, 0.042, 0.072, 20)
    const clasp = group(p, 0, 0.067, 0.132).setRotation(-1.08, 0, 0)
    for (const s of [-1, 1]) ring(clasp, brass, 0.04 * s, 0, 0, 0.016, 0.006, 16)
    box(clasp, brass, 0, 0, 0, 0.073, 0.013, 0.013, 0.005)
  } else {
    if (style === 'sneaker') ball(p, cream, 0, -0.014, 0.138, 0.096, 0.062, 0.094, 20)
    for (const z of [0.066, 0.101])
      box(p, style === 'sneaker' ? color : cream, 0, 0.064 - z * 0.123, z, 0.134, 0.019, 0.022, 0.009)
  }
}

// The animal bags share one rounded body. Details sit on its back, turned to
// face outwards along the surface.
function bagSkin(p) {
  const R = [0.259, 0.216, 0.137],
    C = [0, 0.705, -0.273],
    out = new Vector3(0, 0, -1)
  const at = (x, y, lift = 0) => {
    const z = C[2] - R[2] * Math.sqrt(Math.max(0, 1 - (x / R[0]) ** 2 - ((y - C[1]) / R[1]) ** 2))
    const n = new Vector3(x / R[0] ** 2, (y - C[1]) / R[1] ** 2, (z - C[2]) / R[2] ** 2).normalize()
    return { n, pos: [x + n.x * lift, y + n.y * lift, z + n.z * lift] }
  }
  // A small raised oval, like a cheek or a spot.
  const dot = (c, x, y, a, b, d = 0.012, lift = 0, s = 10) => {
    const { n, pos } = at(x, y, lift)
    ball(p, c, ...pos, a, b, d, s).quaternion = quatFromUnitVectors(out, n)
  }
  // A wide patch that follows the curve of the bag.
  const area = (c, x0, y0, a, b, lift = 0.006) =>
    panel(
      p,
      c,
      [-1, -0.8, -0.45, 0, 0.45, 0.8, 1].map((v) => [a * Math.sqrt(1 - v * v), y0 + b * v]),
      ([w, y], u) => at(x0 - (2 * u - 1) * w, y, lift).pos,
      12,
    )
  // A line drawn between points on the surface.
  const stroke = (c, pts, r = 0.007) => {
    for (let i = 0; i < pts.length - 1; i++) rod(p, c, at(...pts[i], r * 0.4).pos, at(...pts[i + 1], r * 0.4).pos, r)
  }
  return { dot, area, stroke }
}

function backpack(p, wear) {
  if (wear.bag === 'none') return
  const col = wear.bagColor,
    trim = tintHex(col, -0.28)
  for (const s of [-1, 1]) rod(p, trim, [s * 0.203, 0.973, -0.084], [s * 0.242, 0.701, -0.111], 0.045)
  if (wear.bag === 'fanBag') {
    // Traditional Chinese round embroidered silk fan (团扇) paired with a jade-tassel brocade sachet (锦囊).
    const bamboo = '#c8924d',
      silk = '#fffaf0',
      jade = '#59b59f'
    for (const s of [-1, 1]) rod(p, brass, [s * 0.11, 0.875, -0.258], [s * 0.203, 0.973, -0.084], 0.022)
    const fan = group(p, 0.04, 0.748, -0.322).setRotation(0.06, 0, -0.18)
    cyl(fan, silk, 0, 0, 0, 0.202, 0.024, 0.202, 32).rotation.x = turn
    ring(fan, bamboo, 0, 0, 0, 0.206, 0.015, 32)
    ring(fan, col, 0, 0, -0.012, 0.176, 0.008, 32)
    // Sculpted pink lotus & emerald leaves embroidered on the visible back face of the silk fan
    rod(fan, '#4a9976', [-0.01, -0.136, -0.016], [0.01, 0.008, -0.016], 0.007)
    ball(fan, '#479b78', -0.062, -0.046, -0.018, 0.05, 0.026, 0.01, 14).rotation.z = 0.42
    ball(fan, '#5db38c', 0.062, -0.032, -0.018, 0.044, 0.022, 0.01, 14).rotation.z = -0.38
    for (const [lx, ly, rz, c] of [
      [-0.038, 0.036, 0.52, '#f28aa8'],
      [0.038, 0.036, -0.52, '#f28aa8'],
      [-0.02, 0.05, 0.24, '#ffc2d4'],
      [0.02, 0.05, -0.24, '#ffc2d4'],
      [0, 0.058, 0, '#ffe8f0'],
    ])
      ball(fan, c, lx, ly, -0.022, 0.022, 0.048, 0.012, 12).rotation.z = rz
    ball(fan, brass, 0, 0.038, -0.03, 0.017)
    // Bamboo fan handle + jade bead + golden tassel (proportioned cleanly inside back & thumbnail bounds)
    rod(fan, bamboo, [0, -0.198, 0], [0, -0.268, -0.004], 0.016, 0.014)
    ball(fan, jade, 0, -0.278, -0.004, 0.02)
    cyl(fan, brass, 0, -0.31, -0.004, 0.02, 0.048, 0.009, 14)
    // Plump embroidered brocade sachet (荷包香囊) resting snugly beside the lower fan
    const pouch = group(p, -0.14, 0.615, -0.334).setRotation(0, 0, 0.14)
    ball(pouch, col, 0, 0, 0, 0.094, 0.102, 0.072, 20)
    ring(pouch, brass, 0, 0.082, 0, 0.05, 0.013, 18).rotation.x = turn
    ball(pouch, cream, 0, 0.108, 0, 0.052, 0.026, 0.042, 14)
    ball(pouch, brass, 0, 0.005, -0.068, 0.024, 0.024, 0.012, 12)
    rod(pouch, brass, [0, -0.1, 0], [0, -0.148, 0], 0.008)
    cyl(pouch, '#df4f47', 0, -0.18, 0, 0.024, 0.058, 0.011, 14)
    return
  }
  if (wear.bag === 'wreath') {
    // Spring round woven rattan bag crowned with pastel daisies & trailing ribbon bow.
    const weave = tintHex(col, -0.18)
    cyl(p, col, 0, 0.725, -0.275, 0.235, 0.15, 0.235, 28).rotation.x = turn
    for (const r of [0.1, 0.165, 0.22]) ring(p, weave, 0, 0.725, -0.352, r, 0.012, 24)
    ring(p, trim, 0, 0.968, -0.275, 0.048, 0.014, 16)
    for (const s of [-1, 1]) rod(p, trim, [s * 0.115, 0.895, -0.26], [s * 0.203, 0.973, -0.084], 0.036)
    // Floral daisy wreath encircling the back face
    const palette = ['#ffbcd2', '#ffe066', '#fffdf5']
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9
      const fx = 0.158 * Math.sin(a),
        fy = 0.725 + 0.158 * Math.cos(a)
      ball(p, '#59a65b', fx * 1.12, 0.725 + (fy - 0.725) * 1.12, -0.352, 0.032, 0.022, 0.014).rotation.z = -a
      const fl = group(p, fx, fy, -0.365).setRotation(0, Math.PI, -a)
      for (let k = 0; k < 5; k++) {
        const pa = (k * tau) / 5
        ball(fl, palette[i % 3], 0.024 * Math.sin(pa), 0.024 * Math.cos(pa), 0, 0.014, 0.022, 0.01).rotation.z = -pa
      }
      ball(fl, brass, 0, 0, 0.01, 0.016)
    }
    bow(group(p, 0, 0.545, -0.365).setRotation(0.2, Math.PI, 0).setScale(0.78), '#ef87a2')
    return
  }
  if (wear.bag === 'pineapple') {
    // Summer plump golden pineapple backpack with diamond lattice, spiky leaf crown & cool shades.
    const lattice = tintHex(col, -0.24)
    const rx = 0.225,
      ry = 0.255,
      rz = 0.145,
      cy = 0.7,
      cz = -0.275
    const surf = (x, y, lift = 0.005) => {
      const k = Math.max(0, 1 - (x / rx) ** 2 - ((y - cy) / ry) ** 2)
      return [x, y, cz - (rz + lift) * Math.sqrt(k)]
    }
    ball(p, col, 0, cy, cz, rx, ry, rz, 24)
    for (const s of [-1, 1]) rod(p, trim, [s * 0.105, 0.885, -0.258], [s * 0.203, 0.973, -0.084], 0.036)
    // Criss-cross pineapple diamond lattice curving right over the fruit surface
    for (const off of [-0.14, -0.05, 0.05, 0.14]) {
      for (const dir of [-1, 1]) {
        const pts = []
        for (let k = 0; k <= 6; k++) {
          const t = k / 6
          const y = 0.51 + t * 0.36
          const x = off + dir * (t - 0.5) * 0.19
          if ((x / (rx * 0.92)) ** 2 + ((y - cy) / (ry * 0.92)) ** 2 < 0.95) pts.push(surf(x, y, 0.006))
        }
        for (let i = 0; i < pts.length - 1; i++) rod(p, lattice, pts[i], pts[i + 1], 0.006)
      }
    }
    // Cute sunny sunglasses & rosy cheeks on the pineapple
    for (const s of [-1, 1]) {
      const eye = surf(s * 0.072, 0.745, 0.012)
      ball(p, '#284b59', ...eye, 0.044, 0.038, 0.02, 14)
      ball(p, '#98e8f5', eye[0] - 0.014, eye[1] + 0.012, eye[2] - 0.016, 0.012, 0.008, 0.008, 10)
      ball(p, '#ff989a', ...surf(s * 0.122, 0.678, 0.008), 0.028, 0.018, 0.012, 10)
    }
    rod(p, '#fff4d6', surf(-0.042, 0.752, 0.016), surf(0.042, 0.752, 0.016), 0.009)
    rod(p, '#5c3822', surf(-0.04, 0.662, 0.01), surf(0, 0.648, 0.01), 0.007)
    rod(p, '#5c3822', surf(0, 0.648, 0.01), surf(0.04, 0.662, 0.01), 0.007)
    // Layered spiky emerald pineapple leaf crown
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.28
      const leaf = group(p, 0, 0.925, -0.275).setRotation(-0.18 + Math.abs(a) * 0.22, 0, a)
      ball(leaf, i % 2 ? '#429a58' : '#5db862', 0, 0.095, 0, 0.036, 0.115, 0.022, 12)
    }
    return
  }
  if (wear.bag === 'acorn') {
    // Autumn woodland acorn backpack with dark textured cap, curved twig stem & autumn leaves.
    const cap = '#683b22',
      capRim = '#4e2b18'
    // Plump tapering acorn nut body
    lathe(
      p,
      col,
      0,
      0.52,
      -0.282,
      [
        [0, 0],
        [0.055, 0.022],
        [0.145, 0.085],
        [0.205, 0.185],
        [0.21, 0.285],
        [0.185, 0.34],
        [0, 0.35],
      ],
      28,
    ).scale.z = 0.72
    // Textured dark-chestnut acorn cap dome
    lathe(
      p,
      cap,
      0,
      0.775,
      -0.282,
      [
        [0.228, 0],
        [0.242, 0.035],
        [0.225, 0.105],
        [0.155, 0.165],
        [0.06, 0.19],
        [0, 0.195],
      ],
      28,
    ).scale.z = 0.74
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      ball(p, capRim, 0.226 * Math.sin(a), 0.815, -0.282 + 0.168 * Math.cos(a), 0.032, 0.028, 0.026, 10)
      const a2 = a + 0.31
      ball(p, capRim, 0.185 * Math.sin(a2), 0.88, -0.282 + 0.138 * Math.cos(a2), 0.026, 0.022, 0.022, 10)
    }
    // Curved twig stem handle on top
    rod(p, capRim, [0, 0.962, -0.282], [0.042, 1.035, -0.295], 0.024, 0.018)
    for (const s of [-1, 1]) rod(p, trim, [s * 0.125, 0.88, -0.255], [s * 0.203, 0.973, -0.084], 0.036)
    // Twin autumn leaves tucked proudly along the cap edge
    const sprig = group(p, -0.145, 0.805, -0.436).setRotation(0.18, Math.PI + 0.38, 0.16)
    ball(sprig, '#df5232', -0.032, 0.028, 0.012, 0.032, 0.068, 0.014).rotation.z = 0.55
    ball(sprig, '#f5b238', 0.034, 0.01, 0.014, 0.028, 0.058, 0.014).rotation.z = -0.62
    ball(p, brass, 0, 0.77, -0.452, 0.022)
    return
  }
  if (wear.bag === 'penguin') {
    // Winter baby penguin plush backpack with snow-white belly, flippers, beak & cozy scarf.
    const skin = bagSkin(p)
    ball(p, col, 0, 0.705, -0.273, 0.245, 0.228, 0.138, 24)
    for (const s of [-1, 1]) {
      rod(p, trim, [s * 0.115, 0.878, -0.262], [s * 0.203, 0.973, -0.084], 0.04)
      // Cute side flippers
      ball(p, col, s * 0.248, 0.68, -0.282, 0.052, 0.125, 0.042, 14).rotation.z = s * 0.36
      // Orange webbed feet peeking underneath
      ball(p, '#f28b30', s * 0.095, 0.482, -0.32, 0.062, 0.026, 0.055, 12)
    }
    ring(p, trim, 0, 0.922, -0.262, 0.045, 0.013, 16)
    // Snowy white belly & double-lobed face patch
    skin.area('#fafdff', 0, 0.655, 0.178, 0.145, 0.008)
    for (const s of [-1, 1]) {
      skin.dot('#fafdff', s * 0.068, 0.775, 0.088, 0.072, 0.014, 0.004)
      skin.dot('#382b29', s * 0.082, 0.78, 0.023, 0.026, 0.018, 0.012)
      skin.dot('#ffffff', s * 0.082 + 0.008, 0.788, 0.008, 0.008, 0.006, 0.026)
      skin.dot('#f69aaa', s * 0.14, 0.735, 0.032, 0.02, 0.012, 0.01)
    }
    // Bright orange beak
    ball(p, '#f59a32', 0, 0.745, -0.422, 0.046, 0.028, 0.042, 14)
    // Cozy winter red-and-cream striped scarf curving cleanly over the penguin's snowy belly
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.25
      const sx = 0.215 * Math.sin(a),
        sz = -0.285 - 0.135 * Math.cos(a)
      ball(p, i % 2 === 0 ? '#d94850' : cream, sx, 0.652 - Math.abs(i) * 0.003, sz, 0.046, 0.028, 0.028, 12)
    }
    box(p, '#e66368', 0.082, 0.59, -0.415, 0.054, 0.095, 0.024, 0.012).rotation.z = -0.18
    box(p, cream, 0.088, 0.562, -0.42, 0.056, 0.018, 0.026, 0.006).rotation.z = -0.18
    return
  }
  if (wear.bag === 'wicker') {
    // Spring picnic rattan basket pack with woven ribs, gingham lid & daisy sprig.
    const weave = tintHex(col, -0.18)
    box(p, col, 0, 0.72, -0.252, 0.45, 0.36, 0.22, 0.085)
    for (const y of [0.61, 0.68, 0.75, 0.82]) box(p, weave, 0, y, -0.255, 0.462, 0.024, 0.23, 0.01)
    box(p, '#fff7e6', 0, 0.865, -0.262, 0.468, 0.085, 0.245, 0.035)
    for (const s of [-1, 1]) {
      box(p, '#f08a9e', s * 0.125, 0.866, -0.264, 0.055, 0.088, 0.248, 0.012)
      box(p, trim, s * 0.12, 0.77, -0.372, 0.048, 0.22, 0.02, 0.008)
      ball(p, brass, s * 0.12, 0.72, -0.386, 0.019)
    }
    ring(p, trim, 0, 0.925, -0.258, 0.055, 0.015, 16)
    // Little spring flower tucked on the right side
    const pin = group(p, -0.155, 0.84, -0.376).setRotation(0, Math.PI, 0.2)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      ball(pin, '#ffe2ee', 0.032 * Math.sin(a), 0.032 * Math.cos(a), 0, 0.018, 0.028, 0.011).rotation.z = -a
    }
    ball(pin, brass, 0, 0, 0.012, 0.02)
    return
  }
  if (wear.bag === 'shell') {
    // Summer scalloped pearl-shell backpack with fanned ribs & pearl clasp.
    const ribCol = tintHex(col, 0.22)
    ball(p, col, 0, 0.735, -0.268, 0.265, 0.232, 0.132, 24)
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.24
      const rib = group(p, 0, 0.56, -0.285).setRotation(-0.18, 0, a)
      ball(rib, i % 2 ? ribCol : col, 0, 0.21, -0.055, 0.048, 0.185, 0.052, 12)
    }
    // Shell hinge base & shining pearl charm
    box(p, tintHex(col, -0.14), 0, 0.545, -0.275, 0.22, 0.068, 0.12, 0.028)
    ball(p, '#fffef8', 0, 0.785, -0.405, 0.038)
    ring(p, brass, 0, 0.785, -0.39, 0.044, 0.008, 16)
    for (const s of [-1, 1]) rod(p, trim, [s * 0.11, 0.87, -0.255], [s * 0.203, 0.973, -0.084], 0.036)
    return
  }
  if (wear.bag === 'bear') {
    // Winter fluffy teddy-bear plush backpack with ears, muzzle & red knit scarf.
    const skin = bagSkin(p)
    ball(p, col, 0, 0.705, -0.273, 0.259, 0.216, 0.137, 24)
    for (const s of [-1, 1]) {
      rod(p, trim, [s * 0.118, 0.872, -0.262], [s * 0.203, 0.973, -0.084], 0.04)
      // Round bear ears
      ball(p, col, s * 0.175, 0.89, -0.275, 0.082, 0.082, 0.062, 14)
      ball(p, cream, s * 0.175, 0.89, -0.312, 0.048, 0.048, 0.03, 12)
      // Button eyes & rosy cheeks
      skin.dot('#472e24', s * 0.086, 0.765, 0.023, 0.025, 0.018)
      skin.dot('#ffffff', s * 0.086 + 0.008, 0.774, 0.008, 0.008, 0.006, 0.016)
      skin.dot('#f59aa8', s * 0.145, 0.705, 0.036, 0.022)
    }
    ring(p, trim, 0, 0.912, -0.262, 0.045, 0.013, 16)
    // Cream snout & nose
    ball(p, cream, 0, 0.695, -0.395, 0.088, 0.068, 0.056, 16)
    ball(p, '#472e24', 0, 0.715, -0.445, 0.028, 0.02, 0.018, 12)
    // Cozy winter red scarf bow under chin
    box(p, '#d94850', 0, 0.568, -0.34, 0.25, 0.056, 0.068, 0.024)
    box(p, '#e66368', 0.082, 0.532, -0.37, 0.052, 0.072, 0.026, 0.012).rotation.z = -0.18
    return
  }
  if (wear.bag === 'bunny' || wear.bag === 'frog') {
    const frog = wear.bag === 'frog',
      skin = bagSkin(p)
    ball(p, col, 0, 0.705, -0.273, 0.259, 0.216, 0.137, 24)
    // The straps run from the top of the bag up to the shoulders, with a loop
    // to carry it by hand.
    for (const s of [-1, 1]) rod(p, trim, [s * 0.118, 0.872, -0.262], [s * 0.203, 0.973, -0.084], 0.04)
    ring(p, trim, 0, 0.912, -0.262, 0.045, 0.013, 16)
    for (const d of [-1, 1]) {
      if (frog) {
        ball(p, col, d * 0.132, 0.875, -0.293, 0.102, 0.102, 0.102, 14)
        ball(p, cream, d * 0.132, 0.879, -0.337, 0.078, 0.078, 0.078, 14)
        ball(p, '#523b33', d * 0.132, 0.877, -0.402, 0.036, 0.04, 0.03, 12)
        ball(p, cream, d * 0.132 + 0.015, 0.892, -0.428, 0.013)
        skin.dot('#ffb59a', d * 0.152, 0.735, 0.038, 0.024)
        skin.dot(trim, d * 0.032, 0.79, 0.01, 0.008, 0.006)
        // Webbed feet peeking out under the bag.
        ball(p, col, d * 0.105, 0.502, -0.345, 0.07, 0.03, 0.06)
        for (let k = -1; k <= 1; k++) ball(p, col, d * 0.105 + k * 0.036, 0.497, -0.392, 0.024, 0.02, 0.028, 8)
      } else {
        const ear = group(p, d * 0.108, 0.921, -0.284).setRotation(0, 0, -d * 0.22)
        ball(ear, col, 0, 0.02, 0, 0.07, 0.165, 0.071, 14)
        ball(ear, '#ffd3cf', 0, 0.03, -0.044, 0.04, 0.125, 0.035, 12)
        skin.dot('#55392f', d * 0.089, 0.757, 0.021, 0.03, 0.018)
        skin.dot(cream, d * 0.089 + 0.007, 0.768, 0.008, 0.008, 0.006, 0.016)
        skin.dot(cream, d * 0.028, 0.692, 0.042, 0.032, 0.015)
        skin.dot('#ff8fa3', d * 0.152, 0.7, 0.036, 0.022)
        skin.stroke(trim, [[d * 0.062, 0.697], [d * 0.172, 0.717]], 0.005)
        skin.stroke(trim, [[d * 0.062, 0.686], [d * 0.172, 0.673]], 0.005)
      }
    }
    ball(p, brass, 0.089, 0.604, -0.411, 0.018, 0.032, 0.012)
    if (frog) {
      skin.stroke(
        trim,
        [-0.16, -0.12, -0.08, -0.04, 0, 0.04, 0.08, 0.12, 0.16].map((x) => [x, 0.64 + 0.045 * (x / 0.16) ** 2]),
      )
      skin.area(cream, 0, 0.55, 0.125, 0.06)
      // A lily pad with a bud, sheltering from the rain.
      cyl(p, '#6fbf5a', 0.015, 0.93, -0.272, 0.082, 0.014, 0.082, 16)
      ball(p, '#ff9fb8', 0.03, 0.952, -0.272, 0.028, 0.032, 0.028)
    } else {
      ball(p, trim, 0, 0.713, -0.428, 0.021, 0.015, 0.009)
      skin.stroke(trim, [[0, 0.7], [0, 0.668]])
      for (const d of [-1, 1]) skin.stroke(trim, [[0, 0.668], [d * 0.036, 0.65]])
      ball(p, cream, 0, 0.5, -0.31, 0.065, 0.062, 0.065, 12)
      bow(group(p, -0.14, 0.9, -0.345).setRotation(0, Math.PI + 0.3, 0.2).setScale(0.95), cream, false)
      rod(p, '#ff8a3d', [0.092, 0.582, -0.414], [0.1, 0.52, -0.378], 0.024, 0.006)
      ball(p, '#5fae5a', 0.091, 0.59, -0.416, 0.02, 0.012, 0.014, 8)
    }
    return
  }
  box(p, col, 0, 0.744, -0.241, 0.471, 0.435, 0.208, 0.087)
  if (wear.bag === 'hike') {
    box(p, tintHex(col, 0.2), 0, 0.676, -0.342, 0.365, 0.21, 0.122, 0.043)
    cyl(p, '#9fc670', 0, 0.904, -0.314, 0.086, 0.546).rotation.z = turn
    for (const d of [-1, 1]) {
      box(p, trim, d * 0.128, 0.751, -0.4, 0.048, 0.28, 0.024, 0.009)
      box(p, brass, d * 0.128, 0.73, -0.417, 0.059, 0.036, 0.015, 0.009)
      cyl(p, trim, d * 0.128, 0.904, -0.314, 0.09, 0.051).rotation.z = turn
    }
  } else {
    box(p, tintHex(col, 0.29), 0, 0.814, -0.326, 0.46, 0.24, 0.114, 0.068)
    box(p, trim, 0, 0.714, -0.389, 0.079, 0.151, 0.028, 0.016)
    ball(p, brass, 0, 0.688, -0.41, 0.026)
  }
}

export function body(p, wear, engine) {
  topDetails(p, wear)
  backpack(p, wear)
  return bottom(p, wear, engine)
}

// Render the catalog pieces at their normal joint positions, without a face
// or a mannequin obscuring the cut of each garment.
export function clothingSample(p, wear, part, engine) {
  const set = part === 'set'
  const { hip, chest, shoulder, stance, armLength, legLength } = rig
  const torso = group(p, 0, -hip * chest[1], 0).setScale(...chest)
  if (set || part === 'top') {
    shape(p, computeVertexNormals(shirtMesh(wear.top)), wear.topColor)
    topDetails(torso, wear)
  }
  const skirt = set || part === 'bottom' ? bottom(torso, wear, engine) : undefined
  if (skirt) shape(torso, skirt.mesh, null, 0, 0, 0, skirt.fabric || 'clay')
  if (skirt?.pendant) torso.add(skirt.pendant)
  if (set || part === 'bag') backpack(torso, wear)
  for (const d of [-1, 1]) {
    if (set || part === 'top') {
      const arm = group(p, shoulder[0] * d, shoulder[1], 0).setRotation(0, 0, rig.sleeveAngle * d)
      sleeveCuff(arm, wear)
      forearm(group(arm, 0, -armLength, 0), wear)
    }
    if (set || part === 'bottom') {
      thigh(group(p, d * stance, 0, 0), wear)
      shin(group(p, d * stance, -legLength, 0), wear)
    }
    if (set || part === 'shoes') shoe(group(p, d * stance, -2 * legLength, 0), wear, d)
  }
  return skirt?.dispose
}
