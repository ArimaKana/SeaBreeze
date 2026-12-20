import { ball, box, cyl, group, join, lathe, rod, surface, tau } from './shapes.js'
import { computeVertexNormals, latheGeom, tintHex } from './geometry.js'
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
    mesh = drape(
      [
        [0.44, 0.255],
        [0.415, 0.34],
        [0.365, 0.5],
        [0.295, 0.662],
      ],
      14,
      0.022,
      0.012,
    )
    const ribbon = tintHex(color, -0.26)
    sash(p, ribbon)
    backBow(p, ribbon)
    pendant = group(null, 0.088, 0.66, 0.266)
    flowerPin(group(pendant).setRotation(-0.24, 0.28, 0).setScale(1.05), '#ffe6f0', gold)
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
