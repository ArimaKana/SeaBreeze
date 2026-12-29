// Cooked dishes are baked into the furniture mesh. Keep the feet on y = 0
// and the details broad enough to read from the room's overhead camera.
import { group, box, ball, cyl, rod, lathe, ring, shape, tau, turn } from './shapes.js'
import { computeVertexNormals } from './geometry.js'
import { DISHES, dishIdByName, surfaceSpec } from '../game/cooking.js'

const porcelain = '#fff9ea',
  celadon = '#60b4aa',
  gold = '#eeb053',
  leaf = '#46954c',
  lime = '#8ac646',
  cream = '#fff1c4'

function sprig(p, x, y, z, angle = 0, size = 1) {
  const g = group(p, x, y, z).setRotation(0, angle, 0).setScale(size)
  ball(g, leaf, -0.024, 0.009, -0.008, 0.038, 0.011, 0.021, 8).setRotation(0, -0.43, -0.34)
  ball(g, lime, 0.019, 0.013, -0.018, 0.036, 0.012, 0.021, 8).setRotation(0, 0.8, 0.48)
}

function jam(p, { color, accent }) {
  // The preserve itself colours the jar. A pale glass foot and a reflected
  // streak leave the different flavours visible through the sides.
  cyl(p, '#b4dedb', 0, 0.011, 0, 0.089, 0.022, 0.105, 20)
  lathe(p, color, 0, 0, 0, [
    [0.1, 0.016], [0.112, 0.032], [0.112, 0.144], [0.105, 0.163], [0.087, 0.174], [0.087, 0.195],
  ], 20)
  ball(p, accent, -0.088, 0.117, 0.068, 0.009, 0.036, 0.009, 7)
  // Fruit seal on the label and a gingham lid.
  ball(p, porcelain, 0, 0.094, 0.104, 0.075, 0.057, 0.017, 14)
  ball(p, color, 0, 0.086, 0.121, 0.031, 0.029, 0.006, 9)
  ball(p, leaf, 0.013, 0.118, 0.12, 0.021, 0.01, 0.005, 7).rotation.z = 0.52
  cyl(p, gold, 0, 0.184, 0, 0.101, 0.018, 0.106, 20)
  cyl(p, color, 0, 0.209, 0, 0.124, 0.039, 0.117, 24)
  cyl(p, porcelain, 0, 0.231, 0, 0.115, 0.009, 0.11, 24)
  for (const i of [-1, 1]) {
    box(p, accent, i * 0.043, 0.236, 0, 0.041, 0.004, 0.176)
    box(p, accent, 0, 0.236, i * 0.043, 0.176, 0.004, 0.041)
    for (const j of [-1, 1]) box(p, color, i * 0.043, 0.238, j * 0.043, 0.041, 0.004, 0.041)
  }
}

function bowl(p, glaze) {
  cyl(p, glaze, 0, 0.012, 0, 0.092, 0.024, 0.099, 18)
  lathe(p, glaze, 0, 0, 0, [
    [0.085, 0.018], [0.13, 0.032], [0.174, 0.066], [0.195, 0.104], [0.2, 0.13],
  ], 24)
  lathe(p, porcelain, 0, 0, 0, [
    [0.196, 0.112], [0.204, 0.132], [0.202, 0.145], [0.19, 0.15],
    [0.177, 0.145], [0.171, 0.12], [0.135, 0.068], [0, 0.05],
  ], 24)
  ring(p, gold, 0, 0.115, 0, 0.198, 0.005, 24).rotation.x = turn
}

function tomato(p, x, y, z) {
  ball(p, '#e33424', x, y, z, 0.041, 0.034, 0.04, 10)
  ball(p, '#ffb090', x - 0.015, y + 0.024, z + 0.014, 0.009, 0.007, 0.009, 6)
}

// A tapered ribbon just above the surface of the pumpkin purée.
function creamSwirl(p) {
  const positions = [], normals = [], indices = []
  for (let i = 0; i <= 36; i++) {
    const t = i / 36, a = t * tau * 1.55, width = Math.sin(t * Math.PI) * 0.012
    for (const r of [0.015 + 0.123 * t - width, 0.015 + 0.123 * t + width]) {
      positions.push(Math.sin(a) * r, 0.132, Math.cos(a) * r)
      normals.push(0, 1, 0)
    }
    const j = i * 2
    if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
  }
  shape(p, {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
  }, cream)
}

function soup(p, id, { color, accent }) {
  bowl(p, celadon)
  cyl(p, color, 0, 0.119, 0, 0.166, 0.022, 0.177, 24)
  // A small wooden spoon leaning against the far rim.
  rod(p, '#ac6130', [0.098, 0.112, -0.054], [0.174, 0.228, -0.096], 0.011, 0.017, 8)
  ball(p, '#d98941', 0.174, 0.228, -0.096, 0.018, 0.018, 0.018, 8)
  if (id === 'tomatoFishSoup') {
    for (const [x, z, yaw] of [[-0.064, -0.058, 0.52], [0.057, 0.047, -0.45]]) {
      const piece = group(p, x, 0.134, z).setRotation(0, yaw, 0)
      box(piece, accent, 0, 0, 0, 0.107, 0.043, 0.06, 0.018)
      for (const dx of [-0.02, 0.012]) box(piece, cream, dx, 0.021, 0, 0.011, 0.004, 0.042).rotation.y = 0.36
    }
    tomato(p, -0.07, 0.132, 0.064)
    tomato(p, 0.037, 0.129, -0.088)
    sprig(p, 0, 0.15, 0.008, -0.28)
  } else if (id === 'pumpkinSoup') {
    creamSwirl(p)
    for (const [x, z] of [[-0.094, -0.04], [-0.056, -0.091], [0.078, 0.073]]) {
      box(p, '#bd662d', x, 0.135, z, 0.046, 0.034, 0.045, 0.008).rotation.y = x * 11
      box(p, accent, x, 0.152, z, 0.034, 0.005, 0.032, 0.002).rotation.y = x * 11
    }
    sprig(p, 0, 0.137, 0, 0.3)
  } else {
    if (id === 'vegSoup') {
      tomato(p, -0.081, 0.134, -0.048)
      for (const [x, z] of [[-0.015, -0.084], [0.076, 0.067], [-0.088, 0.044]])
        cyl(p, '#f57922', x, 0.134, z, 0.032, 0.023, 0.032, 9).rotation.z = x * 4
      for (const [x, z] of [[-0.043, 0.09], [0.036, -0.069], [0.102, 0.001]])
        ball(p, accent, x, 0.134, z, 0.021, 0.022, 0.021, 7)
    } else {
      ball(p, accent, 0, 0.129, 0.003, 0.128, 0.009, 0.094, 16)
      box(p, '#fff4b0', -0.059, 0.15, -0.031, 0.083, 0.037, 0.068, 0.01).rotation.y = 0.47
    }
    for (const [x, z] of [[-0.031, 0.039], [0.015, 0.073], [0.062, -0.02], [0.018, -0.014]])
      box(p, '#ffb617', x, 0.143, z, 0.039, 0.033, 0.038, 0.014).rotation.y = z * 12
    sprig(p, -0.011, 0.155, 0.01, -0.34)
  }
  ball(p, cream, -0.126, 0.13, -0.01, 0.011, 0.004, 0.025, 8)
  ball(p, cream, -0.118, 0.13, 0.024, 0.007, 0.004, 0.008, 7)
}

function salad(p, { color, accent }) {
  bowl(p, accent)
  ball(p, color, 0, 0.115, 0, 0.17, 0.054, 0.17, 18)
  // Skin-on apple and peach slices fanned around a strawberry.
  for (const [a, skin] of [[-0.6, '#d83841'], [0.77, accent], [2.54, '#d83841'], [4.06, accent]]) {
    const slice = group(p).setRotation(0, a, 0)
    ball(slice, skin, 0, 0.158, 0.114, 0.079, 0.045, 0.044, 10)
    ball(slice, cream, 0, 0.17, 0.102, 0.073, 0.043, 0.04, 10)
  }
  for (const [x, z] of [[-0.108, 0.01], [0, 0.109], [0.099, -0.008], [0.067, 0.043], [-0.02, -0.094]]) {
    ball(p, '#5652a3', x, 0.177, z, 0.036, 0.034, 0.036, 9)
    ball(p, '#393563', x, 0.209, z, 0.013, 0.006, 0.013, 6)
  }
  const berry = group(p, -0.016, 0.203, 0.011).setRotation(-0.62, 0, -0.24)
  lathe(berry, '#ee3845', 0, 0, 0, [
    [0, -0.078], [0.037, -0.047], [0.059, 0.006], [0.05, 0.037], [0, 0.048],
  ], 12)
  for (const x of [-0.03, 0, 0.03])
    ball(berry, '#ffe28a', x, x ? 0.008 : -0.023, x ? 0.05 : 0.047, 0.005, 0.008, 0.005, 6)
  sprig(berry, 0, 0.042, 0, -0.1)
}

function platedFish(p, { color, accent }) {
  // A shallow oval plate, with the lip rising clear of the checked runner.
  const plate = group(p).setScale(1, 1, 0.88)
  cyl(plate, celadon, 0, 0.009, 0, 0.138, 0.018, 0.149, 24)
  lathe(plate, porcelain, 0, 0, 0, [
    [0, 0.014], [0.151, 0.014], [0.217, 0.038], [0.222, 0.05],
    [0.21, 0.057], [0.146, 0.035], [0, 0.032],
  ], 28)
  ring(plate, celadon, 0, 0.055, 0, 0.209, 0.006, 28).rotation.x = turn
  const fish = group(p, 0, 0.035, 0.007).setRotation(0, 0.26, 0)
  // Taper the fillet towards the tail, with a seared edge and grill marks.
  for (const layer of [
    box(fish, '#be5927', 0, 0.028, 0, 0.289, 0.056, 0.141, 0.027),
    box(fish, color, 0, 0.054, 0, 0.286, 0.059, 0.14, 0.029),
  ]) {
    const pos = layer.geom.positions
    for (let i = 0; i < pos.length; i += 3) pos[i + 2] *= 1 - pos[i] * 2.6
    computeVertexNormals(layer.geom)
  }
  for (const dx of [-0.072, -0.017, 0.038, 0.093])
    ball(fish, '#ae4d22', dx, 0.083, 0, 0.009, 0.005, 0.058 - dx * 0.16, 8).rotation.y = -0.52
  const lemon = group(p, -0.109, 0.112, 0.069).setRotation(0.22, 0, 0.29)
  cyl(lemon, accent, 0, 0, 0, 0.054, 0.021, 0.054, 14)
  cyl(lemon, '#fff297', 0, 0.011, 0, 0.046, 0.004, 0.046, 14)
  for (let i = 0; i < 3; i++) box(lemon, porcelain, 0, 0.014, 0, 0.086, 0.003, 0.006).rotation.y = i * tau / 6
  sprig(p, -0.058, 0.067, -0.082, 0.24, 1.35)
  sprig(p, 0.056, 0.064, 0.095, -0.35, 1.14)
  tomato(p, 0.12, 0.075, 0.058)
}

export function dishModel(p, name, x = 0, y = 0, z = 0) {
  const id = dishIdByName(name)
  const dish = DISHES[id]
  if (!dish) return null
  const g = group(p, x, y, z)
  const { look } = dish
  if (look.kind === 'jam') jam(g, look)
  else if (look.kind === 'soup') soup(g, id, look)
  else if (look.kind === 'salad') salad(g, look)
  else platedFish(g, look)
  return g
}

// Static tableware and animated steam use the same furniture-local positions.
export function dishPlacements(o) {
  const spec = surfaceSpec(o?.id)
  if (!spec || !Array.isArray(o.dishes)) return []
  const { y, slots, single, scale = 1 } = spec
  const list = o.dishes.slice(0, slots.length)
  return list.map((name, i) => {
    const [x, z] = single?.[i] && !list[i + single.length] ? single[i] : slots[i]
    return { name, x, y, z, scale }
  })
}

export function surfaceDishesModel(p, o) {
  for (const { name, x, y, z, scale } of dishPlacements(o))
    dishModel(p, name, x, y, z)?.setScale(scale)
}
