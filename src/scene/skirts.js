import { ball, box, cyl, group, join, lathe, ring, rod, surface, tau } from './shapes.js'
import { computeVertexNormals, latheGeom, smooth, tintHex } from './geometry.js'
import { bow, flowerPin, gold, ivory } from './tailoring.js'
import { skirtPrint } from './skirtPrints.js'

// Map the print by height before gathering the fabric. This lets a stripe
// follow a wavy hem even when the rings are unevenly spaced along the skirt.
function drape(profile, folds, fullness, scallop = 0) {
  const segments = folds * 8
  const mesh = latheGeom(profile, segments)
  const hem = profile[0][1],
    waist = profile.at(-1)[1]
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments - 0.5) * tau
    const fold = Math.cos(angle * folds)
    for (let j = 0; j < profile.length; j++) {
      const index = i * profile.length + j
      const [r, y] = profile[j]
      const t = (y - hem) / (waist - hem)
      const radius = r + (1 - t) * fullness * fold
      mesh.positions[3 * index] = radius * Math.sin(angle)
      mesh.positions[3 * index + 1] = y - (1 - t) ** 2 * scallop * fold
      mesh.positions[3 * index + 2] = radius * Math.cos(angle) * 0.89
      mesh.uvs[2 * index + 1] = t
    }
  }
  computeVertexNormals(mesh)
  // Both copies of the back seam share a normal, but have different UVs.
  for (let j = 0; j < profile.length * 3; j++) {
    const last = segments * profile.length * 3 + j
    mesh.normals[j] = mesh.normals[last] = (mesh.normals[j] + mesh.normals[last]) / 2
  }
  return mesh
}

// Authentic Ming Mamianqun (马面裙) geometry: flat rectangular front & back apron panels (裙门)
// flanked by crisp deep knife pleats along both sides.
function mamianDrape(profile, folds, fullness) {
  const segments = folds * 8
  const mesh = latheGeom(profile, segments)
  const hem = profile[0][1],
    waist = profile.at(-1)[1]
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments - 0.5) * tau
    const sideMask = smooth(0.32, 0.48, Math.abs(Math.sin(angle)))
    const fold = Math.cos(angle * folds) * sideMask
    const panelLift = 0.008 * (1 - sideMask)
    for (let j = 0; j < profile.length; j++) {
      const index = i * profile.length + j
      const [r, y] = profile[j]
      const t = (y - hem) / (waist - hem)
      const radius = r + (1 - t) * (fullness * fold + panelLift)
      mesh.positions[3 * index] = radius * Math.sin(angle)
      mesh.positions[3 * index + 1] = y
      mesh.positions[3 * index + 2] = radius * Math.cos(angle) * 0.89
      mesh.uvs[2 * index + 1] = t
    }
  }
  computeVertexNormals(mesh)
  for (let j = 0; j < profile.length * 3; j++) {
    const last = segments * profile.length * 3 + j
    mesh.normals[j] = mesh.normals[last] = (mesh.normals[j] + mesh.normals[last]) / 2
  }
  return mesh
}

function sash(p, color) {
  lathe(
    p,
    color,
    0,
    0,
    0,
    [
      [0.27, 0.638],
      [0.315, 0.638],
      [0.314, 0.65],
      [0.281, 0.706],
      [0.272, 0.711],
      [0.23, 0.71],
    ],
    48,
  ).scale.z = 0.89
}

function backBow(p, color) {
  const knot = group(p, 0, 0.668, -0.275).setScale(1.23)
  knot.setRotation(0.74, Math.PI, 0)
  bow(knot, color)
}

function jewelledBelt(p, color, jewel) {
  sash(p, color)
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.164
    ball(p, ivory, 0.306 * Math.sin(a), 0.677 - 0.023 * Math.cos(a * 1.7), 0.28 * Math.cos(a), 0.013)
  }
  box(p, gold, 0, 0.658, 0.278, 0.078, 0.078, 0.021, 0.01).rotation.z = Math.PI / 4
  box(p, jewel, 0, 0.658, 0.29, 0.05, 0.05, 0.02, 0.009).rotation.z = Math.PI / 4
}

export function printedSkirt(p, { bottom, bottomColor: color }, engine) {
  const fabric = surface(engine, skirtPrint(bottom, color))
  let mesh, pendant
  if (bottom === 'tiers') {
    mesh = join([
      drape(
        [
          [0.423, 0.298],
          [0.418, 0.33],
          [0.367, 0.46],
          [0.309, 0.554],
        ],
        16,
        0.024,
        0.013,
      ),
      drape(
        [
          [0.396, 0.457],
          [0.39, 0.48],
          [0.354, 0.573],
          [0.294, 0.661],
        ],
        12,
        0.02,
        0.016,
      ),
    ])
    const ribbon = tintHex(color, -0.31)
    jewelledBelt(p, ribbon, ivory)
    backBow(p, ribbon)
  } else if (bottom === 'blossom') {
    mesh = drape(
      [
        [0.422, 0.191],
        [0.417, 0.218],
        [0.383, 0.337],
        [0.35, 0.47],
        [0.296, 0.661],
      ],
      12,
      0.012,
    )
    const jade = tintHex(color, -0.5)
    sash(p, jade)
    pendant = group(null, 0.113, 0.66, 0.263)
    const knot = group(pendant).setRotation(-0.27, 0.32, 0)
    for (const s of [-1, 1]) {
      const x = s * 0.032,
        y = -0.131 + 0.033 * s
      rod(knot, gold, [0, 0, 0], [x, y, 0], 0.006)
      cyl(knot, jade, x, y - 0.044, 0, 0.025, 0.087, 0.011)
      ball(knot, gold, x, y, 0, 0.017)
    }
    flowerPin(knot, ivory, gold)
  } else if (bottom === 'gala') {
    mesh = drape(
      [
        [0.477, 0.257],
        [0.475, 0.286],
        [0.45, 0.4],
        [0.404, 0.522],
        [0.343, 0.61],
        [0.289, 0.659],
      ],
      10,
      0.016,
      0.012,
    )
    const sashColor = tintHex(color, -0.4)
    jewelledBelt(p, sashColor, '#76e7ef')
    backBow(p, tintHex(color, 0.23))
  } else if (bottom === 'plaid') {
    mesh = drape(
      [
        [0.388, 0.352],
        [0.372, 0.424],
        [0.296, 0.664],
      ],
      16,
      0.018,
    )
    const leather = '#543132'
    sash(p, leather)
    const buckle = group(p, -0.092, 0.672, 0.26).setRotation(-0.32, -0.31, 0)
    box(buckle, gold, 0, 0, 0, 0.112, 0.072, 0.02, 0.01)
    box(buckle, leather, 0, 0, 0.009, 0.078, 0.042, 0.018, 0.008)
    box(buckle, gold, 0.022, 0, 0.018, 0.054, 0.012, 0.012, 0.004)
  } else if (bottom === 'sakura') {
    // Long crisp-pleated spring hanami outing skirt with ivory-matcha waist sash & dangling sakura cords.
    mesh = drape(
      [
        [0.424, 0.212],
        [0.402, 0.315],
        [0.362, 0.465],
        [0.326, 0.575],
        [0.295, 0.663],
      ],
      18,
      0.015,
    )
    sash(p, '#fffaf0')
    lathe(
      p,
      '#5ea867',
      0,
      0,
      0,
      [
        [0.294, 0.692],
        [0.287, 0.707],
      ],
      48,
    ).scale.z = 0.89
    backBow(p, '#fffaf0')
    pendant = group(null, -0.095, 0.66, 0.265)
    const cord = group(pendant).setRotation(-0.24, -0.28, 0)
    for (const s of [-1, 1]) {
      const x = s * 0.03,
        y = -0.12 + s * 0.024
      rod(cord, gold, [0, 0, 0], [x, y, 0], 0.006)
      ball(cord, s > 0 ? '#ffe4ee' : '#ffffff', x, y - 0.012, 0, 0.022, 0.028, 0.014)
    }
    flowerPin(group(cord, 0, 0, 0.006).setScale(0.95), '#ffe4ee', gold)
  } else if (bottom === 'breeze') {
    mesh = drape(
      [
        [0.455, 0.215],
        [0.43, 0.32],
        [0.37, 0.49],
        [0.296, 0.662],
      ],
      12,
      0.02,
      0.01,
    )
    sash(p, ivory)
    pendant = group(null, -0.08, 0.658, 0.266)
    const charm = group(pendant).setRotation(-0.26, -0.25, 0)
    rod(charm, ivory, [0, 0, 0], [0, -0.09, 0.01], 0.008)
    flowerPin(group(charm, 0, -0.1, 0.016).setScale(0.85), gold, '#fff4cc')
  } else if (bottom === 'corduroy') {
    mesh = drape(
      [
        [0.408, 0.298],
        [0.382, 0.41],
        [0.342, 0.54],
        [0.295, 0.663],
      ],
      14,
      0.015,
    )
    const leather = '#683a24'
    sash(p, leather)
    const buckle = group(p, 0, 0.668, 0.268).setRotation(-0.26, 0, 0)
    box(buckle, gold, 0, 0, 0, 0.106, 0.068, 0.02, 0.01)
    box(buckle, leather, 0, 0, 0.009, 0.072, 0.038, 0.018, 0.008)
  } else if (bottom === 'winter') {
    mesh = drape(
      [
        [0.422, 0.275],
        [0.398, 0.38],
        [0.352, 0.53],
        [0.296, 0.662],
      ],
      12,
      0.017,
    )
    sash(p, '#f7f9fd')
    pendant = group(null, 0.075, 0.656, 0.268)
    const cords = group(pendant).setRotation(-0.28, 0.22, 0)
    for (const s of [-1, 1]) {
      const x = s * 0.034,
        y = -0.115 + s * 0.02
      rod(cords, '#f7f9fd', [0, 0, 0], [x, y, 0], 0.007)
      ball(cords, '#ffffff', x, y - 0.015, 0, 0.032)
    }
  } else if (bottom === 'clover') {
    mesh = drape(
      [
        [0.432, 0.272],
        [0.404, 0.37],
        [0.356, 0.52],
        [0.295, 0.662],
      ],
      14,
      0.02,
      0.011,
    )
    const ribbon = tintHex(color, -0.25)
    sash(p, ribbon)
    backBow(p, ribbon)
    pendant = group(null, -0.088, 0.658, 0.266)
    bow(group(pendant).setRotation(-0.26, -0.28, -0.08).setScale(0.84), ivory)
  } else if (bottom === 'wisteria') {
    mesh = drape(
      [
        [0.438, 0.198],
        [0.422, 0.29],
        [0.38, 0.43],
        [0.34, 0.55],
        [0.296, 0.662],
      ],
      12,
      0.016,
      0.008,
    )
    const silk = tintHex(color, -0.3)
    sash(p, silk)
    backBow(p, tintHex(color, 0.24))
    pendant = group(null, 0.1, 0.658, 0.264)
    const knot = group(pendant).setRotation(-0.26, 0.3, 0)
    for (const s of [-1, 1]) {
      const x = s * 0.028,
        y = -0.125 + s * 0.026
      rod(knot, gold, [0, 0, 0], [x, y, 0], 0.006)
      cyl(knot, '#b99be8', x, y - 0.04, 0, 0.022, 0.08, 0.01)
      ball(knot, ivory, x, y, 0, 0.015)
    }
    flowerPin(knot.setScale(0.92), '#ede2ff', gold)
  } else if (bottom === 'yukataSkirt') {
    // Sleek straight-drape festival kimono skirt with wide crimson Obi & sculpted Obi back bow.
    mesh = drape(
      [
        [0.372, 0.205],
        [0.365, 0.31],
        [0.348, 0.46],
        [0.322, 0.575],
        [0.296, 0.665],
      ],
      10,
      0.009,
    )
    const obi = '#d93f4b'
    lathe(
      p,
      obi,
      0,
      0,
      0,
      [
        [0.285, 0.578],
        [0.328, 0.582],
        [0.322, 0.648],
        [0.304, 0.712],
        [0.26, 0.715],
      ],
      48,
    ).scale.z = 0.89
    // Golden obijime waist cord + ivory obidome clasp
    lathe(
      p,
      gold,
      0,
      0,
      0,
      [
        [0.33, 0.635],
        [0.33, 0.654],
      ],
      48,
    ).scale.z = 0.89
    ball(p, ivory, 0, 0.644, 0.296, 0.036, 0.026, 0.016)
    ball(p, gold, 0, 0.644, 0.31, 0.015)
    // Iconic sculpted Obi ribbon bow at the back
    const backObi = group(p, 0, 0.65, -0.292).setScale(1.42)
    backObi.setRotation(0.32, Math.PI, 0)
    bow(backObi, obi)
  } else if (bottom === 'citrus') {
    // Bouncy double-tiered summer soda bubble skirt with sunny yellow bow.
    mesh = join([
      drape(
        [
          [0.432, 0.315],
          [0.422, 0.36],
          [0.368, 0.475],
          [0.31, 0.562],
        ],
        16,
        0.024,
        0.014,
      ),
      drape(
        [
          [0.402, 0.468],
          [0.392, 0.502],
          [0.352, 0.582],
          [0.295, 0.662],
        ],
        12,
        0.02,
        0.015,
      ),
    ])
    sash(p, '#ffd84a')
    backBow(p, '#ffd84a')
    pendant = group(null, 0.088, 0.66, 0.265)
    bow(group(pendant).setRotation(-0.24, 0.28, 0.08).setScale(0.82), '#fffef4')
  } else if (bottom === 'ginkgo') {
    // Autumn accordion-pleated midi skirt with chestnut belt & golden buckle.
    mesh = drape(
      [
        [0.418, 0.242],
        [0.394, 0.355],
        [0.348, 0.51],
        [0.295, 0.663],
      ],
      18,
      0.017,
    )
    const leather = '#5c3621'
    sash(p, leather)
    const buckle = group(p, 0, 0.668, 0.268).setRotation(-0.26, 0, 0)
    box(buckle, gold, 0, 0, 0, 0.104, 0.068, 0.02, 0.01)
    box(buckle, leather, 0, 0, 0.009, 0.07, 0.038, 0.018, 0.008)
    pendant = group(null, 0.102, 0.656, 0.264)
    const tassel = group(pendant).setRotation(-0.26, 0.28, 0)
    rod(tassel, gold, [0, 0, 0], [0, -0.095, 0], 0.006)
    cyl(tassel, '#f3b232', 0, -0.125, 0, 0.024, 0.068, 0.01)
    ball(tassel, gold, 0, -0.092, 0, 0.015)
  } else if (bottom === 'osmanthus') {
    mesh = drape(
      [
        [0.428, 0.228],
        [0.405, 0.34],
        [0.358, 0.5],
        [0.296, 0.662],
      ],
      14,
      0.016,
      0.008,
    )
    sash(p, '#4a2e20')
    lathe(
      p,
      gold,
      0,
      0,
      0,
      [
        [0.314, 0.662],
        [0.31, 0.674],
      ],
      48,
    ).scale.z = 0.89
    pendant = group(null, -0.098, 0.658, 0.264)
    const charm = group(pendant).setRotation(-0.26, -0.28, 0)
    rod(charm, gold, [0, 0, 0], [0, -0.11, 0], 0.006)
    cyl(charm, '#d99848', 0, -0.145, 0, 0.024, 0.072, 0.01)
    ball(charm, '#ffcf45', 0, -0.04, 0.006, 0.026, 0.026, 0.014)
    ball(charm, '#4c7848', 0, -0.04, 0.016, 0.012)
  } else if (bottom === 'frostSkirt') {
    // Frosted two-tier winter figure-skating skirt with jewelled aqua belt & icy back bow.
    mesh = join([
      drape(
        [
          [0.456, 0.278],
          [0.438, 0.35],
          [0.382, 0.475],
          [0.314, 0.562],
        ],
        12,
        0.022,
        0.016,
      ),
      drape(
        [
          [0.425, 0.435],
          [0.408, 0.485],
          [0.356, 0.575],
          [0.294, 0.661],
        ],
        10,
        0.022,
        0.018,
      ),
    ])
    jewelledBelt(p, '#e4f5ff', '#7eefff')
    backBow(p, '#d9f2ff')
  } else if (bottom === 'plumSnow') {
    // Festive winter Mamian-inspired pleated long skirt with crimson silk sash & gold tassels.
    mesh = drape(
      [
        [0.435, 0.205],
        [0.415, 0.31],
        [0.372, 0.46],
        [0.334, 0.57],
        [0.296, 0.662],
      ],
      16,
      0.014,
    )
    const crimson = '#c43140'
    sash(p, crimson)
    pendant = group(null, 0, 0.658, 0.272)
    const knot = group(pendant).setRotation(-0.24, 0, 0)
    ball(knot, gold, 0, 0, 0.008, 0.028, 0.024, 0.015)
    for (const s of [-1, 1]) {
      const x = s * 0.036,
        y = -0.135 + s * 0.022
      rod(knot, gold, [0, 0, 0], [x, y, 0], 0.006)
      cyl(knot, crimson, x, y - 0.044, 0, 0.024, 0.086, 0.01)
      ball(knot, gold, x, y, 0, 0.016)
    }
  } else if (bottom === 'poqun') {
    // Spring Tang-dynasty multi-gore Qixiong Ruqun skirt (花朝破裙) with flowing peach silk sashes.
    mesh = drape(
      [
        [0.44, 0.196],
        [0.422, 0.285],
        [0.382, 0.425],
        [0.338, 0.555],
        [0.296, 0.662],
      ],
      16,
      0.017,
    )
    const peach = '#ee7a8d'
    // Soft apricot-gold waist transition blends continuously from the high chest-band of qixiong into the striped skirt
    sash(p, '#ffe5b0')
    lathe(
      p,
      gold,
      0,
      0,
      0,
      [
        [0.312, 0.654],
        [0.306, 0.665],
      ],
      48,
    ).scale.z = 0.89
    backBow(p, peach)
    pendant = group(null, -0.088, 0.658, 0.265)
    const ribbons = group(pendant).setRotation(-0.24, -0.26, 0)
    for (const [s, col] of [
      [-1, '#42b197'],
      [1, peach],
    ]) {
      const x = s * 0.03,
        y = -0.155 + s * 0.026
      rod(ribbons, col, [0, 0, 0], [x, y, 0], 0.013, 0.009)
      ball(ribbons, gold, x, y - 0.006, 0, 0.014)
    }
    flowerPin(group(ribbons, 0, 0, 0.008).setScale(0.92), '#fff4f8', gold)
  } else if (bottom === 'baidie') {
    // Summer Song-dynasty finely pleated Baidie lotus skirt (百迭荷裙) with carved jade pendant & tassels.
    mesh = drape(
      [
        [0.418, 0.198],
        [0.402, 0.295],
        [0.368, 0.445],
        [0.33, 0.565],
        [0.296, 0.662],
      ],
      20,
      0.013,
    )
    const jade = '#3c8c72'
    sash(p, jade)
    lathe(
      p,
      '#fffdf8',
      0,
      0,
      0,
      [
        [0.302, 0.672],
        [0.295, 0.684],
      ],
      48,
    ).scale.z = 0.89
    pendant = group(null, 0.095, 0.658, 0.264)
    const charm = group(pendant).setRotation(-0.25, 0.28, 0)
    rod(charm, gold, [0, 0, 0], [0, -0.068, 0], 0.006)
    ring(charm, '#72cbb5', 0, -0.088, 0.004, 0.028, 0.009, 20)
    ball(charm, gold, 0, -0.056, 0.004, 0.014)
    for (const [s, col] of [
      [-1, '#f48ea8'],
      [1, jade],
    ]) {
      const x = s * 0.024,
        y = -0.15 + s * 0.016
      rod(charm, gold, [0, -0.114, 0.004], [x, y, 0.004], 0.005)
      cyl(charm, col, x, y - 0.038, 0.004, 0.02, 0.074, 0.009, 14)
    }
  } else if (bottom === 'mamian') {
    // Autumn Ming-dynasty brocade Mamianqun (织金马面裙): flat front/back apron panels + deep pleated sides + center jade pendant.
    mesh = mamianDrape(
      [
        [0.436, 0.196],
        [0.418, 0.29],
        [0.378, 0.44],
        [0.334, 0.56],
        [0.296, 0.662],
      ],
      20,
      0.02,
    )
    const indigo = '#2f3266'
    sash(p, indigo)
    lathe(
      p,
      gold,
      0,
      0,
      0,
      [
        [0.315, 0.648],
        [0.313, 0.66],
      ],
      48,
    ).scale.z = 0.89
    lathe(
      p,
      gold,
      0,
      0,
      0,
      [
        [0.296, 0.692],
        [0.29, 0.704],
      ],
      48,
    ).scale.z = 0.89
    // Centered Ming waist jade plaque & crimson-gold tassels hanging straight down the flat front apron panel
    pendant = group(null, 0, 0.658, 0.274)
    const plaque = group(pendant).setRotation(-0.22, 0, 0)
    box(plaque, gold, 0, -0.026, 0.006, 0.056, 0.056, 0.015, 0.008).rotation.z = Math.PI / 4
    box(plaque, '#e9faf4', 0, -0.026, 0.014, 0.036, 0.036, 0.012, 0.006).rotation.z = Math.PI / 4
    for (const s of [-1, 1]) {
      const x = s * 0.028,
        y = -0.135 + s * 0.018
      rod(plaque, gold, [0, -0.056, 0.008], [x, y, 0.008], 0.006)
      ball(plaque, gold, x, y, 0.008, 0.015)
      cyl(plaque, '#c9384e', x, y - 0.044, 0.008, 0.022, 0.084, 0.01, 14)
    }
  } else if (bottom === 'songhe') {
    // Winter pine-and-crane brocade Hanfu long skirt (松鹤织锦裙) with snowy silk sash & jade peace-buckle tassels.
    mesh = drape(
      [
        [0.432, 0.194],
        [0.412, 0.295],
        [0.372, 0.445],
        [0.332, 0.565],
        [0.296, 0.662],
      ],
      14,
      0.014,
    )
    sash(p, '#f7fbff')
    lathe(
      p,
      gold,
      0,
      0,
      0,
      [
        [0.306, 0.666],
        [0.299, 0.678],
      ],
      48,
    ).scale.z = 0.89
    pendant = group(null, 0.102, 0.658, 0.264)
    const charm = group(pendant).setRotation(-0.25, 0.28, 0)
    rod(charm, gold, [0, 0, 0], [0, -0.062, 0], 0.006)
    ring(charm, '#72cbb5', 0, -0.082, 0.004, 0.029, 0.01, 20)
    ball(charm, gold, 0, -0.052, 0.004, 0.015)
    for (const [s, col] of [
      [-1, '#f7fbff'],
      [1, '#2d7484'],
    ]) {
      const x = s * 0.026,
        y = -0.145 + s * 0.018
      rod(charm, gold, [0, -0.108, 0.004], [x, y, 0.004], 0.005)
      cyl(charm, col, x, y - 0.04, 0.004, 0.021, 0.078, 0.009, 14)
    }
  } else {
    mesh = drape(
      [
        [0.428, 0.248],
        [0.398, 0.337],
        [0.358, 0.511],
        [0.297, 0.663],
      ],
      10,
      0.019,
      0.009,
    )
    sash(p, '#387760')
    pendant = group(null, -0.084, 0.66, 0.265)
    bow(group(pendant).setRotation(-0.26, -0.27, -0.09).setScale(0.89), '#478464')
  }
  return {
    mesh,
    fabric,
    pendant,
    dispose() {
      const texture = fabric.baseTexture
      fabric.destroy()
      texture.destroy()
    },
  }
}
