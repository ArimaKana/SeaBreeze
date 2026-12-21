import { Skin, SkinnedMeshRenderer } from '@galacean/engine-core'
import { Matrix, Vector3, Vector4 } from '@galacean/engine-math'
import { group, ball, rod, shape, join, PI } from './shapes.js'
import { computeVertexNormals, coneGeom, createModelMesh, hexToColor, quatFromUnitVectors, smooth } from './geometry.js'
import { Clay, along, finished } from './sculpt.js'
import { acts, delight, habits, limbOf, paceOf, reach, rest, seats, turnOf, walkPose } from './moves.js'
import { animalKinds } from '../game/catalog.js'

// Small animals (face +z, feet on y = 0). The body, limbs, ears and tail are
// clay that melts into one skin; eyes, noses, claws and feathers are small
// rigid pieces set onto it. Both follow the same bones.
const sides = [-1, 1]
const RAD = PI / 180
const BODY = 0,
  HEAD = 1

class Figure extends Clay {
  constructor(legs, cell) {
    super(cell)
    this.tail = legs + 2
    this.pieces = []
  }
  // Legs are front-left, front-right, hind-left, hind-right; a bird has two.
  leg(hind, s) {
    return 2 + (hind ? 2 : 0) + (s > 0 ? 1 : 0)
  }
  // Ears and folded wings are bones of their own.
  ear(s) {
    return this.tail + (s > 0 ? 2 : 1)
  }
  wing(s) {
    return this.tail + (s > 0 ? 4 : 3)
  }
  // Rigid pieces of one part, drawn in model space.
  on(part) {
    return (this.pieces[part] ||= group())
  }
  // Where the skin is met from the front at a given height and width.
  front(x, y) {
    return this.touch([x, y, 0.6], [0, 0, -1]).at
  }
  // A frame resting on the head where the direction `dir` from its middle
  // leaves the fur. Its z axis points straight out.
  rest(middle, dir, sink) {
    const out = new Vector3(...dir).normalize()
    const { at, normal } = this.touch(
      [middle[0] + out.x * 0.4, middle[1] + out.y * 0.4, middle[2] + out.z * 0.4],
      [-out.x, -out.y, -out.z],
    )
    const g = group(this.on(HEAD), ...at.map((v, i) => v - normal[i] * sink))
    g.quaternion = quatFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...normal))
    return g
  }
  // A pair of glossy eyes let into the face rather than stuck onto it.
  eyes(middle, yaw, pitch, r, { iris = '#4a2c1d', pupil = '#150d0b', lid = '#33221c', tall = 1.12, slit = 0.78 } = {}) {
    const y = Math.sin(pitch * RAD),
      flat = Math.cos(pitch * RAD)
    for (const s of sides) {
      const g = this.rest(middle, [s * Math.sin(yaw * RAD) * flat, y, Math.cos(yaw * RAD) * flat], r * 0.16)
      ball(g, lid, 0, 0, -r * 0.1, r * 1.14, r * 1.14 * tall, r * 0.3, 12)
      ball(g, iris, 0, 0, 0, r, r * tall, r * 0.4, 12)
      ball(g, pupil, 0, r * 0.04, r * 0.08, r * slit, r * 0.84 * tall, r * 0.385, 12)
      // Both eyes catch the same sun, so the glints sit on the same side.
      ball(g, '#ffffff', -r * 0.28, r * 0.42, r * 0.36, r * 0.27, r * 0.3, r * 0.12, 8)
      ball(g, '#e9dfd6', r * 0.3, -r * 0.4, r * 0.35, r * 0.13, r * 0.13, r * 0.07, 6)
    }
  }
  nose(color, middle, lift, w, h, deep, glint) {
    const g = this.rest(middle, [0, lift, 1], deep * 0.3)
    ball(g, color, 0, 0, 0, w, h, deep, 12)
    if (glint) ball(g, glint, -w * 0.25, h * 0.45, deep * 0.75, w * 0.28, h * 0.22, deep * 0.2, 6)
  }
  // A line drawn on the face, seen from the front.
  line(color, points, r = 0.0035) {
    const path = points.map(([x, y]) => this.front(x, y))
    for (let i = 1; i < path.length; i++) rod(this.on(HEAD), color, path[i - 1], path[i], r, r, 5)
  }
  // The split lip of a cat, dog or rabbit, hung from under the nose.
  mouth(color, y, w, drop, r) {
    this.line(color, [[0, y], [0, y - drop]], r)
    for (const s of sides)
      this.line(color, [[0, y - drop], [s * w * 0.5, y - drop * 1.5], [s * w, y - drop * 1.15]], r)
  }
  blush(color, x, y, size) {
    const z = this.front(x, y)[2]
    for (const s of sides)
      this.stain(color, [s * x, y, z], [size, size * 0.72, size], { soft: 0.016, part: HEAD, fade: 0.65 })
  }
  whiskers(color, x, y, len) {
    for (const s of sides)
      for (const [dy, tip] of [
        [0.006, 0.02],
        [-0.004, -0.002],
        [-0.014, -0.024],
      ]) {
        const at = this.front(s * x, y + dy)
        rod(this.on(HEAD), color, at, [s * (x + len), y + dy + tip, at[2] - len * 0.35], 0.0026, 0.0012, 4)
      }
  }
  // A soft foot with three toes.
  paw(part, color, x, z, r, long = 1.25) {
    this.ball(part, color, [x, r * 0.72, z], [r, r * 0.74, r * long], { k: 0.018 })
    for (const t of [-1, 1, 0])
      this.ball(
        part,
        color,
        [x + t * r * 0.56, r * 0.52, z + r * (long - 0.28 - Math.abs(t) * 0.16)],
        [r * 0.4, r * 0.5, r * 0.46],
        { k: 0.006 },
      )
  }
  // A cloven hoof, capping the leg with a clean edge.
  hoof(part, color, x, y, z, r) {
    for (const t of sides)
      rod(this.on(part), color, [x + t * r * 0.36, y, z], [x + t * r * 0.44, 0, z + r * 0.28], r * 0.72, r * 0.8, 9)
  }
  // A thin curved sheet from root to tip: an ear or a feather. `face` is the
  // side it shows. It is cupped towards that side, or arched over it when
  // `cup` is negative. `round` runs from a spear point at 0 to a paddle at 1
  // and `arch` bows the whole length outward.
  sheet(part, color, root, tip, width, opts) {
    shape(this.on(part), sheetGeom(color, root, tip, width, opts), null)
  }
}
function sheetGeom(
  color,
  root,
  tip,
  width,
  { face, inner = color, rim = color, end, round = 0.5, waist = 0.7, belly = 0.4, cup = 0.5, thick = 0.2, arch = 0 },
) {
  const [right, up, out] = along(root, tip, face),
    length = Math.hypot(...tip.map((v, i) => v - root[i]))
  const lined = inner !== color || rim !== color,
    rows = lined ? 9 : 6,
    across = lined ? [-1, -0.82, -0.7, -0.35, 0, 0.35, 0.7, 0.82, 1] : [-1, -0.6, 0, 0.6, 1],
    n = across.length
  const tint = [color, inner, rim, end || color].map((c) => hexToColor(c))
  const side = (front) => {
    const pos = [],
      col = [],
      idx = []
    for (let i = 0; i <= rows; i++) {
      // Rows crowd towards the tip, where the outline turns fastest.
      const t = 1 - (1 - i / rows) ** 1.5
      const w =
        width * (waist + (1 - waist) * smooth(0, belly, t)) * (1 - t ** (1.1 + round * 2)) ** (0.95 - round * 0.45)
      for (const u of across) {
        const z = (u * u - 1) * cup * w + (front ? 0.5 : -0.5) * thick * width * Math.sqrt(1 - u * u) + arch * Math.sin(PI * t)
        pos.push(...root.map((v, k) => v + right[k] * u * w + up[k] * t * length + out[k] * z))
        const lining = front && Math.abs(u) < 0.75 && t < 0.93
        const c = end && t > 0.78 ? tint[3] : front ? tint[lining ? 1 : 2] : tint[0]
        const shade = front ? 0.78 + 0.22 * smooth(0, 0.5, t) : 1
        col.push(c.r * shade, c.g * shade, c.b * shade, 1)
      }
      if (i)
        for (let j = 1; j < n; j++) {
          const a = (i - 1) * n + j - 1,
            b = i * n + j - 1
          if (front) idx.push(a, a + 1, b + 1, a, b + 1, b)
          else idx.push(a, b + 1, a + 1, a, b, b + 1)
        }
    }
    return computeVertexNormals({
      positions: new Float32Array(pos),
      uvs: new Float32Array((pos.length / 3) * 2),
      colors: new Float32Array(col),
      indices: new Uint16Array(idx),
    })
  }
  return join([side(true), side(false)])
}

const rabbitCoat = {
  white: { fur: '#fff9f0', back: '#f6ead9', belly: '#ffffff', ear: '#ffb9c2', paw: '#ffffff', iris: '#7a3f35', line: '#a0605e' },
  grey: { fur: '#9aa0aa', back: '#7d848f', belly: '#f0f1f3', ear: '#e6b3ba', paw: '#dfe2e7', iris: '#4a3328', line: '#7a5a5e' },
}
function rabbit(f, look) {
  const c = rabbitCoat[look] || rabbitCoat.white
  // Crouched: a high round rump, tucked thighs and long hind feet.
  f.ball(BODY, c.fur, [0, 0.195, -0.115], [0.125, 0.138, 0.145])
  f.ball(BODY, c.fur, [0, 0.185, 0.035], [0.098, 0.112, 0.115], { k: 0.07 })
  f.ball(BODY, c.belly, [0, 0.185, 0.115], [0.066, 0.08, 0.05], { k: 0.04 })
  f.ball(BODY, c.belly, [0, 0.195, -0.268], [0.052, 0.054, 0.048], { k: 0.012, wool: 0.012, curl: 0.034 })
  f.limb(HEAD, c.fur, [0, 0.25, 0.06], [0, 0.34, 0.095], 0.078, 0.082, { k: 0.05 })
  f.ball(HEAD, c.fur, [0, 0.375, 0.1], [0.122, 0.112, 0.128], { k: 0.04 })
  for (const s of sides) {
    f.ball(HEAD, c.fur, [s * 0.058, 0.345, 0.155], [0.058, 0.052, 0.056])
    f.ball(HEAD, c.belly, [s * 0.021, 0.335, 0.222], [0.031, 0.027, 0.027], { k: 0.02 })
    f.sheet(f.ear(s), c.fur, [s * 0.046, 0.45, 0.07], [s * 0.088, 0.685, 0.035], 0.044, { face: [s * 0.4, 0, 1], inner: c.ear, round: 0.72, waist: 0.62, belly: 0.55 })
    const hind = f.leg(true, s),
      front = f.leg(false, s)
    f.ball(hind, c.fur, [s * 0.1, 0.135, -0.1], [0.056, 0.1, 0.108], { tilt: [0.25, 0, 0] })
    f.limb(hind, c.paw, [s * 0.103, 0.032, -0.12], [s * 0.1, 0.026, 0.02], 0.034, 0.031, { k: 0.02 })
    for (const t of sides) f.ball(hind, c.paw, [s * 0.1 + t * 0.014, 0.022, 0.042], [0.015, 0.02, 0.018], { k: 0.008 })
    f.limb(front, c.fur, [s * 0.056, 0.165, 0.09], [s * 0.052, 0.04, 0.128], 0.042, 0.028)
    f.paw(front, c.paw, s * 0.052, 0.14, 0.032)
  }
  f.ball(HEAD, c.belly, [0, 0.312, 0.205], [0.026, 0.02, 0.026], { k: 0.015 })
  f.stain(c.back, [0, 0.36, -0.12], [0.12, 0.13, 0.2], { soft: 0.07, part: BODY })
  f.stain(c.belly, [0, 0.05, 0], [0.09, 0.09, 0.2], { soft: 0.03, part: BODY })
  f.stain(c.belly, [0, 0.318, 0.2], [0.062, 0.04, 0.07], { soft: 0.014, part: HEAD })
  f.blush('#ffb4bb', 0.076, 0.335, 0.026)
  f.eyes([0, 0.372, 0.1], 40, 9, 0.029, { iris: c.iris })
  f.nose('#f08c98', [0, 0.352, 0.1], 0.02, 0.016, 0.011, 0.009)
  f.mouth(c.line, 0.344, 0.02, 0.013)
  f.whiskers(look === 'grey' ? '#eef0f3' : '#e6d8c8', 0.034, 0.336, 0.085)
}

// A tit with white cheeks, a canary and a crested cardinal.
const plumage = {
  blue: { main: '#4b9ce6', back: '#2d74bd', wing: '#215c9e', bar: '#eaf6ff', belly: '#ffe7a3', cheek: '#ffffff', beak: '#4a4a55', leg: '#6d7686', lid: '#1d1a22' },
  yellow: { main: '#ffd23f', back: '#eeb02a', wing: '#b9791d', bar: '#ffe08a', belly: '#fff3c4', cheek: null, beak: '#f08a3c', leg: '#d98a4a', lid: '#8a5a1c' },
  red: { main: '#e44b3d', back: '#bd3331', wing: '#8f2529', bar: '#d8483f', belly: '#f58a70', cheek: null, beak: '#ff9a3c', leg: '#8a5a44', lid: '#1d1a22' },
}
function bird(f, look) {
  const c = plumage[look] || plumage.blue
  f.ball(BODY, c.main, [0, 0.215, -0.025], [0.112, 0.108, 0.152], { tilt: [-0.42, 0, 0] })
  f.ball(BODY, c.main, [0, 0.2, 0.045], [0.106, 0.108, 0.096], { k: 0.06 })
  f.limb(HEAD, c.main, [0, 0.27, 0.045], [0, 0.345, 0.06], 0.088, 0.086, { k: 0.06 })
  f.ball(HEAD, c.main, [0, 0.365, 0.07], [0.102, 0.094, 0.1], { k: 0.04 })
  // Tail feathers: a short fan, the outer pair shorter.
  for (const x of [-2, 2, -1, 1, 0])
    f.sheet(BODY, c.wing, [x * 0.008, 0.21 - Math.abs(x) * 0.004, -0.12], [x * 0.03, 0.168 - Math.abs(x) * 0.005, -0.335 + Math.abs(x) * 0.018], 0.022, { face: [0, 1, 0], round: 0.9, cup: -0.35 })
  for (const s of sides) {
    // A folded wing: a smooth shoulder over long flight feathers, with a row
    // of coverts between them.
    const face = [s, 0.3, 0]
    f.limb(f.wing(s), c.back, [s * 0.094, 0.255, 0.035], [s * 0.1, 0.205, -0.05], 0.052, 0.042, { k: 0.014, flat: 0.5, face })
    for (let i = 0; i < 4; i++)
      f.sheet(f.wing(s), c.wing, [s * (0.1 + i * 0.003), 0.236 - i * 0.02, -0.01], [s * (0.07 + i * 0.011), 0.19 - i * 0.018, -0.245 + i * 0.028], 0.025, { face, round: 0.85, cup: -0.4 })
    for (let i = 0; i < 4; i++)
      f.sheet(f.wing(s), c.back, [s * 0.104, 0.244 - i * 0.022, 0.02], [s * (0.121 - i * 0.002), 0.21 - i * 0.021, -0.09 + i * 0.012], 0.022, { face, round: 0.95, cup: -0.4, end: c.bar })
    const leg = f.on(f.leg(false, s)),
      x = s * 0.05
    f.ball(f.leg(false, s), c.belly, [x, 0.112, 0.01], [0.032, 0.036, 0.034], { k: 0.02 })
    rod(leg, c.leg, [x, 0.1, 0.01], [x, 0.016, 0.016], 0.011, 0.009, 7)
    for (const a of [-0.5, 0, 0.5]) {
      const toe = [x + Math.sin(a) * 0.05, 0.008, 0.016 + Math.cos(a) * 0.052]
      rod(leg, c.leg, [x, 0.013, 0.014], toe, 0.0095, 0.006, 6)
      ball(leg, c.leg, ...toe, 0.007, 0.006, 0.01, 6)
    }
    rod(leg, c.leg, [x, 0.013, 0.014], [x, 0.008, -0.028], 0.009, 0.006, 6)
  }
  f.stain(c.belly, [0, 0.15, 0.07], [0.092, 0.115, 0.11], { soft: 0.018, part: BODY })
  if (c.cheek) for (const s of sides) f.stain(c.cheek, [s * 0.078, 0.338, 0.115], [0.044, 0.03, 0.052], { soft: 0.008, part: HEAD })
  if (look === 'red') {
    // Crest and dark mask of a cardinal.
    f.tube(HEAD, (t) => (t > 0.6 ? c.back : c.main), [[0, 0.43, 0.085], [0, 0.49, 0.045], [0, 0.535, -0.015]], [0.045, 0.03, 0.01])
    f.stain('#3a2326', [0, 0.35, 0.165], [0.05, 0.04, 0.045], { soft: 0.01, part: HEAD })
  } else if (look === 'blue') {
    f.stain(c.back, [0, 0.45, 0.06], [0.085, 0.038, 0.085], { soft: 0.01, part: HEAD })
    for (const s of sides) f.stain('#1f4f87', [s * 0.085, 0.378, 0.1], [0.05, 0.011, 0.085], { soft: 0.005, part: HEAD })
    f.stain('#1f4f87', [0, 0.3, 0.14], [0.034, 0.03, 0.04], { soft: 0.01, part: HEAD })
  } else {
    f.stain(c.back, [0, 0.44, 0.02], [0.08, 0.05, 0.08], { soft: 0.03, part: HEAD })
    f.blush('#ff9a52', 0.07, 0.338, 0.026)
  }
  const beak = f.on(HEAD)
  for (const [y, z, r, len, tip] of [
    [0.362, 0.19, 0.024, 0.066, 1.63],
    [0.35, 0.182, 0.019, 0.046, 1.52],
  ])
    shape(beak, coneGeom(r, len, 12), c.beak, 0, y, z).rotation.x = tip
  f.eyes([0, 0.37, 0.07], 40, 8, 0.023, { iris: '#2c1a14', tall: 1.06, lid: c.lid })
}

const catCoat = {
  orange: { fur: '#f3993c', dark: '#cf6a1f', cream: '#fff3df', iris: '#86a844', nose: '#f0838c', ear: '#ffb7b5', line: '#8a4a30', lid: '#6b3a1e' },
  tuxedo: { fur: '#363740', dark: '#26272e', cream: '#ffffff', iris: '#d8a52e', nose: '#e58a94', ear: '#d99aa4', line: '#5a4a4c', lid: '#17171c' },
}
function cat(f, look) {
  const c = catCoat[look] || catCoat.orange,
    tabby = c === catCoat.orange
  f.ball(BODY, c.fur, [0, 0.232, -0.145], [0.086, 0.09, 0.098])
  f.ball(BODY, c.fur, [0, 0.218, -0.04], [0.084, 0.086, 0.14], { k: 0.05 })
  f.ball(BODY, c.fur, [0, 0.228, 0.065], [0.08, 0.095, 0.085], { k: 0.05 })
  f.limb(BODY, c.fur, [0, 0.25, 0.085], [0, 0.32, 0.12], 0.072, 0.07, { k: 0.04 })
  f.ball(HEAD, c.fur, [0, 0.378, 0.142], [0.122, 0.104, 0.108], { k: 0.04 })
  for (const s of sides) {
    f.ball(HEAD, c.fur, [s * 0.066, 0.348, 0.17], [0.056, 0.047, 0.052])
    f.ball(HEAD, c.cream, [s * 0.023, 0.338, 0.24], [0.032, 0.025, 0.026], { k: 0.016 })
    f.sheet(f.ear(s), c.fur, [s * 0.07, 0.432, 0.135], [s * 0.108, 0.563, 0.125], 0.056, { face: [s * 0.32, 0, 1], inner: c.ear, round: 0.1, waist: 1, cup: 0.45, thick: 0.24 })
    const front = f.leg(false, s),
      hind = f.leg(true, s)
    f.limb(front, c.fur, [s * 0.052, 0.205, 0.082], [s * 0.054, 0.05, 0.092], 0.042, 0.029)
    f.paw(front, c.cream, s * 0.054, 0.104, 0.036)
    f.ball(hind, c.fur, [s * 0.066, 0.185, -0.148], [0.046, 0.08, 0.07], { tilt: [0.3, 0, 0] })
    f.tube(hind, c.fur, [[s * 0.068, 0.145, -0.15], [s * 0.068, 0.085, -0.195], [s * 0.066, 0.035, -0.17]], [0.042, 0.028, 0.027], { k: 0.025, steps: 6 })
    f.paw(hind, c.cream, s * 0.066, -0.142, 0.036)
  }
  f.ball(HEAD, c.cream, [0, 0.316, 0.228], [0.026, 0.02, 0.024], { k: 0.014 })
  // The tail rises in a relaxed question mark.
  const tip = tabby ? c.dark : c.cream
  f.tube(
    f.tail,
    (t) => (t > 0.86 ? tip : tabby && t > 0.22 && (t * 9) % 1 < 0.42 ? c.dark : c.fur),
    [[0, 0.262, -0.205], [0, 0.262, -0.29], [0.008, 0.34, -0.345], [0.02, 0.44, -0.33], [0.04, 0.515, -0.35], [0.055, 0.535, -0.395]],
    [0.034, 0.027, 0.026, 0.026, 0.025, 0.02],
    { steps: 20 },
  )
  f.stain(c.cream, [0, 0.17, 0.12], [0.062, 0.125, 0.085], { soft: 0.014, part: BODY })
  f.stain(c.cream, [0, 0.12, -0.03], [0.07, 0.05, 0.2], { soft: 0.02, part: BODY })
  f.stain(c.cream, [0, 0.318, 0.23], [0.07, 0.048, 0.06], { soft: 0.01, part: HEAD })
  if (tabby) {
    // Mackerel stripes over the back, haunches and cheeks, and the brow's M.
    f.paint(c.dark, (x, y, z, part) =>
      part !== HEAD && part !== f.tail && z < 0.06
        ? 0.85 * smooth(0.45, 0.8, Math.sin(z * 98 - Math.abs(x) * 20 + 1.2)) * smooth(0.17, 0.22, y)
        : 0,
    )
    f.stain(c.dark, [0, 0.33, -0.08], [0.014, 0.04, 0.17], { soft: 0.008, part: BODY })
    for (const x of [-0.034, 0, 0.034])
      f.stain(c.dark, [x, 0.458, 0.2], [0.009, 0.04, 0.05], { soft: 0.005, part: HEAD, tilt: [0, 0, -x * 5] })
    for (const s of sides)
      for (const y of [0.352, 0.388])
        f.stain(c.dark, [s * 0.128, y, 0.15], [0.04, 0.007, 0.034], { soft: 0.005, part: HEAD, tilt: [0, 0, s * 0.25] })
  } else f.stain(c.cream, [0, 0.365, 0.245], [0.017, 0.05, 0.03], { soft: 0.01, part: HEAD })
  f.eyes([0, 0.378, 0.142], 31, 9, 0.0295, { iris: c.iris, slit: 0.68, lid: c.lid })
  f.nose(c.nose, [0, 0.358, 0.14], 0.02, 0.0155, 0.011, 0.009)
  f.mouth(c.line, 0.35, 0.024, 0.013)
  f.whiskers(tabby ? '#fff8ea' : '#f4f4f6', 0.045, 0.342, 0.1)
}

function dog(f, look) {
  const shiba = look !== 'white'
  const fur = shiba ? '#e39645' : '#fff8ec',
    dark = '#c1762f',
    cream = shiba ? '#fff5e2' : '#ffffff',
    coat = shiba ? {} : { wool: 0.014, curl: [0.036, 0.07, 0.036] }
  f.ball(BODY, fur, [0, 0.262, -0.145], [0.094, 0.096, 0.094], coat)
  f.ball(BODY, fur, [0, 0.25, -0.045], [0.092, 0.092, 0.13], { k: 0.05, ...coat })
  f.ball(BODY, fur, [0, 0.262, 0.062], [0.1, 0.112, 0.094], { k: 0.05, ...coat })
  f.limb(BODY, fur, [0, 0.3, 0.08], [0, 0.375, 0.115], 0.088, 0.084, { k: 0.04, ...coat })
  f.ball(HEAD, fur, [0, 0.435, 0.135], [0.126, 0.112, 0.114], { k: 0.04 })
  for (const s of sides) {
    f.ball(HEAD, shiba ? cream : fur, [s * 0.07, 0.4, 0.16], [0.06, 0.054, 0.056], coat)
    f.ball(HEAD, cream, [s * 0.02, 0.391, 0.262], [0.029, 0.027, 0.032], { k: 0.018 })
    if (shiba)
      f.sheet(f.ear(s), fur, [s * 0.076, 0.492, 0.13], [s * 0.108, 0.618, 0.148], 0.05, { face: [s * 0.28, 0, 1], inner: '#ffdcc8', round: 0.16, waist: 1, cup: 0.4, thick: 0.34 })
    else
      // Drop ears hang from the crown and lift a little at the tip.
      f.sheet(f.ear(s), '#e9c796', [s * 0.068, 0.512, 0.135], [s * 0.15, 0.36, 0.175], 0.05, { face: [s, 0.55, 0.75], round: 0.8, waist: 0.65, belly: 0.65, cup: -0.3, thick: 0.5, arch: 0.026 })
    const front = f.leg(false, s),
      hind = f.leg(true, s)
    f.limb(front, fur, [s * 0.06, 0.235, 0.07], [s * 0.062, 0.055, 0.082], 0.048, 0.033, coat)
    f.paw(front, cream, s * 0.062, 0.096, 0.039)
    f.ball(hind, fur, [s * 0.072, 0.215, -0.145], [0.05, 0.085, 0.072], { tilt: [0.3, 0, 0], ...coat })
    f.tube(hind, fur, [[s * 0.074, 0.165, -0.15], [s * 0.074, 0.095, -0.198], [s * 0.072, 0.038, -0.172]], [0.046, 0.032, 0.03], { k: 0.025, steps: 6 })
    f.paw(hind, cream, s * 0.072, -0.142, 0.039)
  }
  f.limb(HEAD, cream, [0, 0.402, 0.2], [0, 0.394, 0.278], 0.05, 0.033)
  f.ball(HEAD, cream, [0, 0.364, 0.25], [0.026, 0.018, 0.03], { k: 0.012 })
  if (shiba)
    // A thick tail that curls right over onto the back.
    f.tube(
      f.tail,
      (t) => (t > 0.72 ? cream : t > 0.4 ? '#efb069' : fur),
      [[0, 0.3, -0.21], [0, 0.375, -0.275], [0.008, 0.452, -0.25], [0.022, 0.468, -0.18], [0.036, 0.425, -0.135], [0.042, 0.375, -0.145]],
      [0.036, 0.045, 0.048, 0.046, 0.038, 0.02],
      { k: 0.025, steps: 20 },
    )
  else
    f.tube(f.tail, (t) => (t > 0.6 ? cream : fur), [[0, 0.3, -0.21], [0, 0.375, -0.27], [0, 0.45, -0.275], [0, 0.49, -0.225]], [0.034, 0.048, 0.054, 0.03], {
      k: 0.025,
      wool: 0.014,
      curl: 0.042,
    })
  if (shiba) {
    f.stain(dark, [0, 0.37, -0.08], [0.085, 0.07, 0.2], { soft: 0.035, part: BODY })
    f.stain(dark, [0, 0.545, 0.11], [0.06, 0.06, 0.09], { soft: 0.035, part: HEAD })
    f.stain(cream, [0, 0.225, 0.135], [0.074, 0.125, 0.085], { soft: 0.014, part: BODY })
    f.stain(cream, [0, 0.15, -0.03], [0.082, 0.052, 0.21], { soft: 0.02, part: BODY })
    f.stain(cream, [0, 0.385, 0.25], [0.09, 0.05, 0.09], { soft: 0.012, part: HEAD })
    for (const s of sides) f.stain(cream, [s * 0.046, 0.497, 0.225], [0.019, 0.013, 0.03], { soft: 0.006, part: HEAD })
  }
  f.blush('#ffbfb0', 0.092, 0.392, 0.024)
  f.eyes([0, 0.435, 0.135], 30, 7, 0.027, { iris: '#5a331f', lid: shiba ? '#5a351d' : '#4a3a34' })
  f.nose('#2a2220', [0, 0.412, 0.2], 0.12, 0.024, 0.0175, 0.014, '#7d706c')
  f.mouth('#4a322b', 0.396, 0.021, 0.013, 0.0036)
}

function redpanda(f) {
  const rust = '#c9552a',
    deep = '#a23c1b',
    dark = '#3a2420',
    white = '#fff6e8',
    buff = '#f0b98a'
  f.ball(BODY, rust, [0, 0.245, -0.14], [0.104, 0.104, 0.1])
  f.ball(BODY, rust, [0, 0.235, -0.04], [0.1, 0.1, 0.13], { k: 0.05 })
  f.ball(BODY, rust, [0, 0.24, 0.06], [0.1, 0.104, 0.09], { k: 0.05 })
  f.limb(BODY, rust, [0, 0.27, 0.07], [0, 0.335, 0.1], 0.09, 0.088, { k: 0.04 })
  f.ball(HEAD, rust, [0, 0.4, 0.125], [0.142, 0.115, 0.114], { k: 0.04 })
  for (const s of sides) {
    f.ball(HEAD, white, [s * 0.084, 0.37, 0.15], [0.062, 0.052, 0.055])
    // Cheek ruff, brushed back to a point.
    f.limb(HEAD, white, [s * 0.11, 0.372, 0.13], [s * 0.176, 0.352, 0.098], 0.038, 0.01, { k: 0.02 })
    f.sheet(f.ear(s), rust, [s * 0.084, 0.458, 0.11], [s * 0.148, 0.572, 0.102], 0.058, { face: [s * 0.25, 0, 1], inner: '#8f3b22', rim: white, round: 0.6, waist: 0.9, cup: 0.4, thick: 0.3 })
    const front = f.leg(false, s),
      hind = f.leg(true, s)
    f.limb(front, dark, [s * 0.064, 0.215, 0.066], [s * 0.066, 0.055, 0.078], 0.05, 0.038)
    f.paw(front, dark, s * 0.066, 0.092, 0.042)
    f.ball(hind, dark, [s * 0.076, 0.18, -0.135], [0.054, 0.084, 0.074], { tilt: [0.3, 0, 0] })
    f.tube(hind, dark, [[s * 0.078, 0.145, -0.145], [s * 0.078, 0.085, -0.185], [s * 0.076, 0.04, -0.16]], [0.048, 0.037, 0.035], { k: 0.025, steps: 6 })
    f.paw(hind, dark, s * 0.076, -0.132, 0.042)
  }
  f.limb(HEAD, white, [0, 0.362, 0.19], [0, 0.352, 0.248], 0.052, 0.034, { k: 0.028 })
  // The long ringed brush.
  f.tube(
    f.tail,
    (t) => (t > 0.93 ? dark : (t * 5.4) % 1 < 0.55 ? rust : buff),
    [[0, 0.25, -0.2], [0.01, 0.225, -0.285], [0.05, 0.26, -0.365], [0.095, 0.355, -0.385], [0.115, 0.46, -0.35], [0.115, 0.53, -0.3]],
    [0.044, 0.056, 0.062, 0.064, 0.056, 0.024],
    { steps: 26 },
  )
  f.stain(deep, [0, 0.36, -0.08], [0.07, 0.05, 0.2], { soft: 0.03, part: BODY })
  f.stain(dark, [0, 0.12, 0.02], [0.12, 0.075, 0.25], { soft: 0.016, part: BODY })
  f.stain(dark, [0, 0.2, 0.15], [0.085, 0.12, 0.075], { soft: 0.014, part: BODY })
  for (const s of sides) {
    f.stain(white, [s * 0.055, 0.487, 0.215], [0.024, 0.02, 0.04], { soft: 0.008, part: HEAD })
    // The rust streak that runs from each eye to the corner of the mouth.
    f.stain(deep, [s * 0.068, 0.36, 0.225], [0.013, 0.055, 0.06], { soft: 0.007, part: HEAD, tilt: [0, 0, s * 0.35] })
  }
  f.eyes([0, 0.402, 0.125], 30, 7, 0.026, { iris: '#3a2018', lid: '#2a1714' })
  f.nose('#241a19', [0, 0.372, 0.16], 0.14, 0.022, 0.016, 0.013, '#7d706c')
  f.mouth('#5a3a32', 0.356, 0.024, 0.012)
  f.whiskers('#fff6ea', 0.05, 0.35, 0.07)
}

function deer(f) {
  const fur = '#c98748',
    back = '#a5652f',
    cream = '#fff1dc',
    hoof = '#43302a',
    antler = '#ead6b4'
  f.ball(BODY, fur, [0, 0.47, -0.16], [0.08, 0.088, 0.085])
  f.ball(BODY, fur, [0, 0.455, -0.05], [0.078, 0.084, 0.13], { k: 0.05 })
  f.ball(BODY, fur, [0, 0.46, 0.065], [0.076, 0.102, 0.085], { k: 0.05 })
  f.tube(HEAD, fur, [[0, 0.475, 0.09], [0, 0.575, 0.145], [0, 0.68, 0.17]], [0.072, 0.051, 0.048], { k: 0.04 })
  f.ball(HEAD, fur, [0, 0.712, 0.19], [0.066, 0.064, 0.074])
  f.limb(HEAD, fur, [0, 0.7, 0.23], [0, 0.677, 0.312], 0.046, 0.03)
  f.ball(HEAD, cream, [0, 0.66, 0.298], [0.026, 0.018, 0.034], { k: 0.014 })
  f.ball(f.tail, fur, [0, 0.505, -0.25], [0.026, 0.048, 0.024], { k: 0.015, tilt: [0.35, 0, 0] })
  for (const s of sides) {
    f.sheet(f.ear(s), fur, [s * 0.04, 0.738, 0.158], [s * 0.168, 0.812, 0.125], 0.038, { face: [s * 0.1, -0.2, 1], inner: '#ffd6c4', round: 0.35, waist: 0.5, belly: 0.5 })
    const front = f.leg(false, s),
      hind = f.leg(true, s),
      x = s * 0.05,
      u = s * 0.057
    f.tube(front, fur, [[x, 0.42, 0.085], [x, 0.31, 0.09], [x, 0.215, 0.096], [x, 0.12, 0.09], [x, 0.05, 0.094]], [0.05, 0.028, 0.024, 0.0165, 0.0175], { k: 0.035, steps: 12 })
    f.hoof(front, hoof, x, 0.038, 0.096, 0.021)
    f.ball(hind, fur, [u, 0.415, -0.17], [0.042, 0.088, 0.07], { tilt: [0.25, 0, 0] })
    f.tube(hind, fur, [[u, 0.37, -0.16], [u, 0.28, -0.185], [u, 0.215, -0.222], [u, 0.12, -0.2], [u, 0.05, -0.188]], [0.048, 0.029, 0.023, 0.0165, 0.0175], { steps: 12 })
    f.hoof(hind, hoof, u, 0.038, -0.185, 0.021)
    // Small velvet antlers, one tine each.
    const head = f.on(HEAD),
      beam = [
        [s * 0.027, 0.765, 0.175],
        [s * 0.045, 0.815, 0.158],
        [s * 0.07, 0.86, 0.155],
        [s * 0.076, 0.905, 0.17],
      ],
      tine = [s * 0.058, 0.85, 0.2]
    for (let i = 1; i < beam.length; i++) {
      const r = 0.0117 - i * 0.002
      rod(head, antler, beam[i - 1], beam[i], r + 0.002, r, 8)
      ball(head, antler, ...beam[i], r, r, r, 7)
    }
    rod(head, antler, beam[1], tine, 0.0095, 0.006, 7)
    ball(head, antler, ...tine, 0.0065, 0.0065, 0.0065, 7)
  }
  f.stain(back, [0, 0.58, -0.05], [0.06, 0.07, 0.24], { soft: 0.035, part: BODY })
  f.stain(back, [0, 0.76, 0.2], [0.03, 0.03, 0.08], { soft: 0.025, part: HEAD })
  f.stain(cream, [0, 0.365, -0.03], [0.072, 0.052, 0.2], { soft: 0.018, part: BODY })
  f.stain(cream, [0, 0.46, 0.15], [0.045, 0.1, 0.05], { soft: 0.018, part: BODY })
  f.stain(cream, [0, 0.555, 0.2], [0.036, 0.09, 0.05], { soft: 0.016, part: HEAD })
  f.stain(cream, [0, 0.5, -0.285], [0.04, 0.07, 0.03], { soft: 0.01 })
  // Fawn spots in loose rows along either flank.
  for (const s of sides)
    for (const [y, z, r] of [
      [0.535, 0.045, 0.011],
      [0.542, -0.015, 0.012],
      [0.54, -0.075, 0.012],
      [0.548, -0.135, 0.012],
      [0.545, -0.19, 0.011],
      [0.5, 0.015, 0.011],
      [0.503, -0.048, 0.012],
      [0.502, -0.108, 0.011],
      [0.51, -0.165, 0.011],
      [0.463, -0.02, 0.01],
      [0.462, -0.08, 0.01],
    ])
      f.stain(cream, f.touch([s * 0.4, y + 0.06, z], [-s, -0.15, 0]).at, [r, r, r], { soft: 0.005 })
  f.stain(cream, [0, 0.655, 0.31], [0.05, 0.024, 0.05], { soft: 0.01, part: HEAD })
  f.eyes([0, 0.712, 0.195], 47, 8, 0.0245, { iris: '#3a2116', lid: '#4a2c1a', tall: 1.08 })
  f.nose('#2f2320', [0, 0.686, 0.26], 0.12, 0.0195, 0.0145, 0.012, '#7d706c')
  f.line('#6b4230', [[-0.019, 0.668], [-0.01, 0.6635], [0, 0.666], [0.01, 0.6635], [0.019, 0.668]], 0.003)
}

function sheep(f) {
  const wool = '#fff8ea',
    face = '#f7dcc0',
    hoof = '#4a3831',
    fleece = { wool: 0.034, curl: 0.076 }
  f.ball(BODY, wool, [0, 0.345, -0.05], [0.152, 0.142, 0.192], fleece)
  f.ball(BODY, wool, [0, 0.36, 0.085], [0.12, 0.122, 0.092], { k: 0.05, ...fleece })
  f.limb(HEAD, wool, [0, 0.39, 0.11], [0, 0.44, 0.15], 0.088, 0.078, { k: 0.04, wool: 0.016, curl: 0.06 })
  f.ball(HEAD, face, [0, 0.455, 0.2], [0.076, 0.078, 0.074], { k: 0.012 })
  f.limb(HEAD, face, [0, 0.44, 0.235], [0, 0.415, 0.285], 0.054, 0.042)
  // A curly fringe between the ears.
  f.ball(HEAD, wool, [0, 0.528, 0.17], [0.084, 0.05, 0.074], { k: 0.01, wool: 0.02, curl: 0.056 })
  f.ball(f.tail, wool, [0, 0.36, -0.245], [0.042, 0.06, 0.036], { k: 0.015, wool: 0.016, curl: 0.05 })
  for (const s of sides) {
    f.sheet(f.ear(s), face, [s * 0.05, 0.485, 0.172], [s * 0.172, 0.44, 0.168], 0.034, { face: [s * 0.1, 0.25, 1], inner: '#ffbfb4', round: 0.6, waist: 0.6, cup: 0.45 })
    for (const [leg, x, z] of [
      [f.leg(false, s), s * 0.076, 0.075],
      [f.leg(true, s), s * 0.08, -0.145],
    ]) {
      f.ball(leg, wool, [x, 0.225, z], [0.052, 0.06, 0.056], { wool: 0.016, curl: 0.055 })
      f.limb(leg, face, [x, 0.19, z], [x, 0.05, z + 0.004], 0.032, 0.024, { k: 0.008 })
      f.hoof(leg, hoof, x, 0.036, z + 0.006, 0.027)
    }
  }
  f.blush('#ffab9f', 0.056, 0.425, 0.02)
  f.eyes([0, 0.458, 0.195], 38, 6, 0.0235, { iris: '#4a2f20', lid: '#6b4a38' })
  f.nose('#e88f8d', [0, 0.428, 0.24], 0.05, 0.0165, 0.0105, 0.009)
  f.mouth('#a0665a', 0.421, 0.02, 0.012)
}

function alpaca(f) {
  const wool = '#f6e3c3',
    shade = '#e6c898',
    face = '#fff4e2',
    hoof = '#6b5044',
    fleece = { wool: 0.028, curl: [0.056, 0.085, 0.056] }
  f.ball(BODY, wool, [0, 0.465, -0.065], [0.126, 0.122, 0.185], fleece)
  f.ball(BODY, wool, [0, 0.475, 0.085], [0.11, 0.122, 0.095], { k: 0.05, ...fleece })
  f.tube(HEAD, wool, [[0, 0.49, 0.1], [0, 0.6, 0.165], [0, 0.71, 0.185], [0, 0.8, 0.19]], [0.104, 0.084, 0.074, 0.074], {
    k: 0.04,
    steps: 10,
    wool: 0.022,
    curl: [0.048, 0.085, 0.048],
  })
  f.ball(HEAD, wool, [0, 0.845, 0.2], [0.082, 0.076, 0.08], { k: 0.02 })
  f.limb(HEAD, face, [0, 0.838, 0.232], [0, 0.82, 0.308], 0.054, 0.038, { k: 0.018 })
  for (const s of sides) f.ball(HEAD, face, [s * 0.015, 0.812, 0.322], [0.023, 0.022, 0.022], { k: 0.014 })
  // The mop of hair that falls over the brow.
  f.ball(HEAD, wool, [0, 0.922, 0.195], [0.083, 0.054, 0.078], { k: 0.012, wool: 0.02, curl: 0.052 })
  f.ball(HEAD, wool, [0, 0.905, 0.25], [0.052, 0.035, 0.034], { k: 0.015, wool: 0.016, curl: 0.045 })
  f.ball(f.tail, wool, [0, 0.49, -0.262], [0.046, 0.07, 0.04], { k: 0.02, wool: 0.022, curl: 0.05, tilt: [0.3, 0, 0] })
  for (const s of sides) {
    f.sheet(f.ear(s), wool, [s * 0.052, 0.9, 0.165], [s * 0.102, 1.035, 0.17], 0.031, { face: [s * 0.4, 0, 1], inner: '#ffc9b8', round: 0.3, waist: 0.75, belly: 0.5, thick: 0.3 })
    // Woolly trousers that stop above a slim ankle.
    for (const [leg, x, z] of [
      [f.leg(false, s), s * 0.07, 0.105],
      [f.leg(true, s), s * 0.074, -0.175],
    ]) {
      f.tube(leg, wool, [[x, 0.42, z], [x, 0.26, z], [x, 0.125, z]], [0.062, 0.049, 0.043], { k: 0.035, steps: 6, wool: 0.018, curl: [0.044, 0.08, 0.044] })
      f.limb(leg, face, [x, 0.12, z], [x, 0.045, z + 0.004], 0.03, 0.026, { k: 0.008 })
      f.hoof(leg, hoof, x, 0.038, z + 0.008, 0.029)
    }
  }
  f.stain(shade, [0, 0.34, -0.04], [0.11, 0.05, 0.2], { soft: 0.04, part: BODY })
  f.blush('#ffb3a8', 0.056, 0.822, 0.02)
  f.eyes([0, 0.848, 0.2], 39, 7, 0.0265, { iris: '#3f2619', lid: '#6b4a38' })
  f.nose('#8a5a4a', [0, 0.832, 0.27], 0.12, 0.0165, 0.011, 0.01)
  f.mouth('#8a5a4a', 0.824, 0.018, 0.013)
}

function peacock(f) {
  const blue = '#1f63cc',
    pale = '#2a74de',
    deep = '#173f94',
    teal = '#168a98',
    green = '#2b9a63',
    buff = '#d9bd8c',
    brown = '#6b4a34',
    leg = '#a58a6b'
  f.ball(BODY, blue, [0, 0.32, 0.015], [0.088, 0.098, 0.12])
  f.ball(BODY, green, [0, 0.335, -0.095], [0.074, 0.07, 0.095], { k: 0.04 })
  f.tube(HEAD, (t) => (t < 0.35 ? blue : pale), [[0, 0.335, 0.07], [0, 0.415, 0.125], [0, 0.505, 0.128], [0, 0.578, 0.145]], [0.07, 0.045, 0.032, 0.034], { k: 0.035 })
  f.ball(HEAD, pale, [0, 0.592, 0.155], [0.043, 0.039, 0.049], { k: 0.015 })
  for (const s of sides) {
    // Folded wings with the barred buff feathers of a real peacock.
    const face = [s, 0.2, 0]
    f.limb(BODY, buff, [s * 0.078, 0.345, 0.03], [s * 0.08, 0.31, -0.1], 0.05, 0.034, { k: 0.008, flat: 0.45, face })
    f.limb(BODY, brown, [s * 0.084, 0.3, -0.03], [s * 0.056, 0.285, -0.17], 0.03, 0.012, { k: 0.006, flat: 0.5, face })
    f.stain('#ffffff', [s * 0.04, 0.612, 0.178], [0.022, 0.0065, 0.024], { soft: 0.004, part: HEAD })
    f.stain('#ffffff', [s * 0.04, 0.578, 0.178], [0.022, 0.0075, 0.02], { soft: 0.004, part: HEAD })
    const part = f.leg(false, s),
      foot = f.on(part),
      x = s * 0.046
    f.ball(part, deep, [x, 0.235, 0.005], [0.031, 0.045, 0.036], { k: 0.03 })
    rod(foot, leg, [x, 0.21, 0.005], [x, 0.11, -0.012], 0.0135, 0.0115, 8)
    ball(foot, leg, x, 0.11, -0.012, 0.0145, 0.016, 0.0145, 8)
    rod(foot, leg, [x, 0.11, -0.012], [x, 0.016, 0.008], 0.0115, 0.0105, 8)
    for (const a of [-0.5, 0, 0.5])
      rod(foot, leg, [x, 0.013, 0.006], [x + Math.sin(a) * 0.062, 0.008, 0.008 + Math.cos(a) * 0.064], 0.0105, 0.005, 6)
    rod(foot, leg, [x, 0.013, 0.006], [x, 0.008, -0.034], 0.0095, 0.005, 6)
  }
  f.paint(brown, (x, y, z, part) =>
    part === BODY && Math.abs(x) > 0.083 && y > 0.295 ? smooth(0.2, 0.6, Math.sin(z * 190 + y * 130)) : 0,
  )
  f.stain(teal, [0, 0.29, 0.12], [0.08, 0.1, 0.06], { soft: 0.03, part: BODY })
  f.stain(deep, [0, 0.21, 0], [0.1, 0.04, 0.16], { soft: 0.03, part: BODY })
  f.eyes([0, 0.592, 0.155], 58, 6, 0.0135, { iris: '#3a2418', lid: '#101b3a', tall: 1 })
  const head = f.on(HEAD)
  for (const [y, z, r, len, tip] of [
    [0.59, 0.222, 0.0165, 0.05, 1.68],
    [0.581, 0.215, 0.0125, 0.036, 1.5],
  ])
    shape(head, coneGeom(r, len, 10), '#d8c9b0', 0, y, z).rotation.x = tip
  // A crest of bare quills, each with a small paddle at the end.
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.24,
      at = [Math.sin(a) * 0.088, 0.622 + Math.cos(a) * 0.078, 0.132]
    rod(head, deep, [Math.sin(a) * 0.012, 0.622, 0.142], at, 0.0038, 0.003, 5)
    ball(head, '#2fb3b0', ...at, 0.0115, 0.0155, 0.006, 8).rotation.z = -a
  }
  // The train is a fan of eyed feathers hinged where it meets the body. It
  // stands well above the head and spreads to several times the body width.
  const fan = group(f.on(f.tail), 0, 0.34, -0.15).setRotation(-0.26, 0, 0)
  const feather = (angle, len, w, tint, z) => {
    const blade = group(fan, 0, 0, z).setRotation(0, 0, angle),
      y = len * 0.885
    shape(blade, plume(len, w, tint), null)
    ball(blade, '#d99a35', 0, y, 0, w * 0.68, w * 0.78, 0.008, 10)
    ball(blade, '#2fb3a4', 0, y - w * 0.04, 0, w * 0.5, w * 0.57, 0.0115, 10)
    ball(blade, '#1b2f8f', 0, y - w * 0.12, 0, w * 0.31, w * 0.34, 0.015, 8)
  }
  // Long outer row, a shorter row set between those, and a short inner row.
  for (let i = -6; i <= 6; i++) feather(i * 0.24, 0.56 - Math.abs(i) * 0.02, 0.06, green, -0.012 - Math.abs(i) * 0.003)
  for (let i = -6; i <= 5; i++) feather((i + 0.5) * 0.24, 0.39 - Math.abs(i + 0.5) * 0.014, 0.05, '#23897a', 0.01)
  for (let i = -4; i <= 4; i++) feather(i * 0.3, 0.235 - Math.abs(i) * 0.007, 0.04, green, 0.026)
  ball(fan, green, 0, 0.03, 0.02, 0.085, 0.07, 0.04, 12)
  for (let i = -3; i <= 3; i++)
    ball(fan, i % 2 ? '#3fb277' : '#237d6c', Math.sin(i * 0.42) * 0.08, 0.035 + Math.cos(i * 0.42) * 0.065, 0.035, 0.026, 0.034, 0.016, 8)
}
// One train feather: narrow at the quill, widest near the tip, with loose
// barbs along both edges and a pale shaft down the middle.
function plume(len, w, tint) {
  const rows = 13,
    pos = [],
    nor = [],
    col = [],
    idx = []
  const edge = hexToColor(tint),
    shaft = hexToColor('#8a7a2e')
  for (let i = 0; i <= rows; i++) {
    const t = i / rows,
      barb = i % 2 ? 1 : 0.8
    const round = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t - 0.8) / 0.2, 2)))
    const width = w * (0.2 + 0.8 * smooth(0.1, 0.8, t)) * round * barb
    for (const s of [-1, 0, 1]) {
      pos.push(s * width, t * len - Math.abs(s) * w * 0.6 * (1 - barb), s ? 0 : 0.005)
      const n = Math.hypot(s * 0.3, 1)
      nor.push((s * 0.3) / n, 0, 1 / n)
      const c = s ? edge : shaft,
        k = s ? (barb === 1 ? 1.12 : 0.72) : 0.9
      col.push(c.r * k, c.g * k, c.b * k, 1)
    }
    if (i)
      for (const a of [0, 1]) {
        const p = (i - 1) * 3 + a,
          q = i * 3 + a
        idx.push(p, p + 1, q + 1, p, q + 1, q)
      }
  }
  return {
    positions: new Float32Array(pos),
    normals: new Float32Array(nor),
    uvs: new Float32Array((pos.length / 3) * 2),
    colors: new Float32Array(col),
    indices: new Uint16Array(idx),
  }
}

function squirrel(f) {
  const fur = '#cf6b30',
    dark = '#a84d1f',
    cream = '#fff3df',
    tip = '#f0ae6c'
  f.ball(BODY, fur, [0, 0.155, -0.055], [0.084, 0.1, 0.095])
  f.ball(BODY, fur, [0, 0.215, 0.01], [0.072, 0.1, 0.074], { k: 0.05 })
  f.limb(BODY, fur, [0, 0.25, 0.02], [0, 0.3, 0.045], 0.062, 0.062, { k: 0.04 })
  f.ball(HEAD, fur, [0, 0.348, 0.065], [0.09, 0.08, 0.088], { k: 0.035 })
  for (const s of sides) {
    f.ball(HEAD, fur, [s * 0.047, 0.325, 0.1], [0.044, 0.038, 0.042])
    f.ball(HEAD, cream, [s * 0.014, 0.318, 0.15], [0.021, 0.018, 0.018], { k: 0.014 })
    f.sheet(f.ear(s), fur, [s * 0.05, 0.398, 0.045], [s * 0.072, 0.478, 0.037], 0.031, { face: [s * 0.35, 0, 1], inner: '#ffc4ae', round: 0.35, waist: 0.9, thick: 0.3 })
    // Tufted ear tips, the mark of a red squirrel.
    for (const a of [-1, 0, 1])
      rod(f.on(f.ear(s)), dark, [s * 0.068 + a * 0.005, 0.462, 0.037], [s * 0.084 + a * 0.011, 0.518 - Math.abs(a) * 0.01, 0.026], 0.0075, 0.0012, 5)
    const front = f.leg(false, s),
      hind = f.leg(true, s)
    f.tube(front, fur, [[s * 0.052, 0.215, 0.04], [s * 0.062, 0.14, 0.066], [s * 0.052, 0.045, 0.094]], [0.032, 0.025, 0.019], { k: 0.022, steps: 6 })
    f.paw(front, dark, s * 0.052, 0.102, 0.023, 1.35)
    f.ball(hind, fur, [s * 0.07, 0.12, -0.06], [0.042, 0.082, 0.078], { k: 0.022, tilt: [0.3, 0, 0] })
    f.limb(hind, dark, [s * 0.074, 0.025, -0.085], [s * 0.074, 0.02, 0.01], 0.024, 0.021, { k: 0.016 })
    for (const t of sides) f.ball(hind, dark, [s * 0.074 + t * 0.01, 0.015, 0.027], [0.01, 0.014, 0.014], { k: 0.006 })
  }
  f.ball(HEAD, cream, [0, 0.3, 0.138], [0.018, 0.014, 0.018], { k: 0.01 })
  // A plume as big as the squirrel, up the back and rolling out at the tip.
  f.tube(
    f.tail,
    (t) => (t > 0.82 ? tip : t > 0.68 ? '#e0894a' : fur),
    [[0, 0.1, -0.12], [0, 0.135, -0.21], [0, 0.25, -0.25], [0, 0.375, -0.21], [0, 0.485, -0.2], [0, 0.55, -0.27], [0, 0.515, -0.345]],
    [0.03, 0.055, 0.085, 0.092, 0.084, 0.06, 0.014],
    { k: 0.02, wool: 0.02, curl: [0.036, 0.11, 0.05] },
  )
  // Pale hairs along both edges of the brush.
  f.paint(tip, (x, y, z, part) => (part === f.tail ? 0.45 * smooth(0.03, 0.09, Math.abs(x)) : 0))
  f.stain(dark, [0, 0.27, -0.1], [0.05, 0.14, 0.1], { soft: 0.04, part: BODY })
  f.stain(cream, [0, 0.175, 0.07], [0.052, 0.115, 0.06], { part: BODY })
  f.stain(cream, [0, 0.302, 0.135], [0.046, 0.03, 0.05], { soft: 0.01, part: HEAD })
  f.blush('#ffab8c', 0.058, 0.322, 0.018)
  f.eyes([0, 0.35, 0.065], 40, 8, 0.0245, { iris: '#2f1a12', lid: '#ffe6c8' })
  f.nose('#4a2d27', [0, 0.332, 0.1], 0.04, 0.0115, 0.0085, 0.008)
  f.mouth('#8a4a34', 0.325, 0.014, 0.01, 0.003)
  f.whiskers('#fff1dd', 0.026, 0.318, 0.06)
}

// Hinges in model space (`at`) and how each kind moves. A leg has a hip and,
// as [y, z], a knee and the ankle its foot turns on: first the front pair,
// then the hind pair. Front knees bend forward, hocks and bird legs back.
//   travel  ground covered by a planted foot   lift   how high a foot swings
//   bob     spring of a trot or height of a hop
//   lean    nose-down tilt in a hurry          rock   pitch of a hop
//   waddle  body roll per stride               twist  body yaw per stride
//   nod     head bob                           thrust head thrust, for birds
//   sway    tail sway in degrees               wag    tail sways per stride
//   pace    legs on the same side step together, as an alpaca does
//   belly   how far it sinks to lie down       graze  how low the head goes
//   upright how far it rears up                hug    with its arms raised
//   fold    degrees a peacock lowers its train while it walks
//   cell    grid the skin is meshed on, finer for slender limbs
// A rabbit and a squirrel bound: front pair and hind pair by turns. The others
// walk, and trot when they are called.
const RIGS = {
  rabbit: {
    build: rabbit,
    height: 0.75,
    skull: 1.14,
    at: {
      body: [0, 0.21, -0.06],
      head: [0, 0.27, 0.02],
      legs: [
        [-0.085, 0.13, 0.08],
        [0.085, 0.13, 0.08],
        [-0.105, 0.2, -0.08],
        [0.105, 0.2, -0.08],
      ],

      joints: [[null, [0.042, 0.126]], [null, [0.038, -0.112]]],
      ear: [0.046, 0.45, 0.07],
    },
    bound: true,
    travel: 0.2,
    lift: 0.045,
    bob: 0.085,
    rock: 13,
    upright: 46,
  },
  bird: {
    build: bird,
    height: 0.56,
    skull: 1.08,
    at: {
      body: [0, 0.21, -0.02],
      head: [0, 0.3, 0.03],
      legs: [
        [-0.055, 0.095, 0.015],
        [0.055, 0.095, 0.015],
      ],

      joints: [[[0.058, 0.004], [0.018, 0.016]]],
      wing: [0.088, 0.262, 0.01],
    },
    travel: 0.1,
    lift: 0.034,
    bob: 1,
    lean: 10,
    waddle: 6,
    twist: 7,
    thrust: 0.034,
  },
  cat: {
    build: cat,
    height: 0.62,
    skull: 1.2,
    at: {
      body: [0, 0.205, -0.075],
      head: [0, 0.27, 0.05],
      legs: [
        [-0.075, 0.16, 0.045],
        [0.075, 0.16, 0.045],
        [-0.09, 0.17, -0.15],
        [0.09, 0.17, -0.15],
      ],
      tail: [0, 0.15, -0.24],

      joints: [[[0.112, 0.088], [0.046, 0.092]], [[0.087, -0.195], [0.042, -0.168]]],
      ear: [0.07, 0.432, 0.135],
    },
    travel: 0.185,
    lift: 0.036,
    lean: 5,
    waddle: 3,
    twist: 5,
    nod: 2.5,
    sway: 15,
    wag: 1,
    belly: 0.1,
  },
  dog: {
    build: dog,
    height: 0.68,
    skull: 1.18,
    at: {
      body: [0, 0.245, -0.06],
      head: [0, 0.3, 0.06],
      legs: [
        [-0.085, 0.19, 0.055],
        [0.085, 0.19, 0.055],
        [-0.095, 0.2, -0.15],
        [0.095, 0.2, -0.15],
      ],
      tail: [0, 0.27, -0.25],

      joints: [[[0.135, 0.076], [0.05, 0.082]], [[0.097, -0.198], [0.045, -0.17]]],
      ear: [0.075, 0.5, 0.132],
    },
    travel: 0.21,
    lift: 0.042,
    lean: 6,
    waddle: 3,
    twist: 5,
    nod: 3.5,
    sway: 24,
    wag: 2,
  },
  redpanda: {
    build: redpanda,
    height: 0.62,
    skull: 1.16,
    at: {
      body: [0, 0.24, -0.04],
      head: [0, 0.29, 0.04],
      legs: [
        [-0.075, 0.17, 0.055],
        [0.075, 0.17, 0.055],
        [-0.09, 0.17, -0.15],
        [0.09, 0.17, -0.15],
      ],
      tail: [0, 0.15, -0.2],

      joints: [[[0.125, 0.072], [0.05, 0.078]], [[0.088, -0.185], [0.045, -0.16]]],
      ear: [0.084, 0.458, 0.11],
    },
    travel: 0.175,
    lift: 0.036,
    lean: 4,
    waddle: 6,
    twist: 7,
    nod: 3,
    sway: 15,
    wag: 1,
    upright: 62,
    hug: true,
  },
  deer: {
    build: deer,
    height: 0.91,
    cell: 0.0125,
    at: {
      body: [0, 0.44, -0.05],
      head: [0, 0.5, 0.12],
      legs: [
        [-0.07, 0.33, 0.11],
        [0.07, 0.33, 0.11],
        [-0.078, 0.33, -0.17],
        [0.078, 0.33, -0.17],
      ],
      tail: [0, 0.5, -0.26],

      joints: [[[0.215, 0.096], [0.05, 0.094]], [[0.215, -0.222], [0.05, -0.188]]],
      ear: [0.04, 0.738, 0.158],
    },
    travel: 0.31,
    lift: 0.085,
    bob: 1.5,
    lean: 5,
    waddle: 2,
    twist: 3.5,
    nod: 4,
    sway: 16,
    wag: 2,
    belly: 0.29,
    graze: 92,
  },
  sheep: {
    build: sheep,
    height: 0.59,
    at: {
      body: [0, 0.34, -0.03],
      head: [0, 0.4, 0.15],
      legs: [
        [-0.085, 0.2, 0.1],
        [0.085, 0.2, 0.1],
        [-0.09, 0.2, -0.15],
        [0.09, 0.2, -0.15],
      ],
      tail: [0, 0.36, -0.22],

      joints: [[[0.118, 0.078], [0.044, 0.079]], [[0.118, -0.15], [0.044, -0.141]]],
      ear: [0.05, 0.485, 0.172],
    },
    travel: 0.2,
    lift: 0.04,
    lean: 4,
    waddle: 4,
    twist: 5,
    nod: 4,
    sway: 14,
    wag: 2,
    belly: 0.16,
    graze: 58,
  },
  alpaca: {
    build: alpaca,
    height: 1.04,
    at: {
      body: [0, 0.46, -0.04],
      head: [0, 0.52, 0.14],
      legs: [
        [-0.08, 0.36, 0.13],
        [0.08, 0.36, 0.13],
        [-0.085, 0.36, -0.19],
        [0.085, 0.36, -0.19],
      ],
      tail: [0, 0.5, -0.24],

      joints: [[[0.205, 0.108], [0.052, 0.109]], [[0.205, -0.182], [0.052, -0.171]]],
      ear: [0.052, 0.9, 0.165],
    },
    pace: true,
    travel: 0.33,
    lift: 0.07,
    bob: 1.3,
    lean: 3,
    waddle: 5,
    twist: 3,
    nod: 3.5,
    sway: 12,
    wag: 1,
    belly: 0.3,
    graze: 88,
  },
  peacock: {
    build: peacock,
    height: 0.88,
    cell: 0.0125,
    at: {
      body: [0, 0.31, 0],
      head: [0, 0.38, 0.07],
      legs: [
        [-0.05, 0.19, 0.01],
        [0.05, 0.19, 0.01],
      ],
      tail: [0, 0.34, -0.15],

      joints: [[[0.11, -0.012], [0.018, 0.008]]],
    },
    travel: 0.2,
    lift: 0.055,
    lean: 6,
    waddle: 3,
    twist: 4,
    thrust: 0.045,
    sway: 5,
    wag: 1,
    fold: 84,
  },
  squirrel: {
    build: squirrel,
    height: 0.62,
    skull: 1.12,
    cell: 0.0132,
    at: {
      body: [0, 0.2, -0.02],
      head: [0, 0.27, 0.04],
      legs: [
        [-0.056, 0.205, 0.042],
        [0.056, 0.205, 0.042],
        [-0.075, 0.15, -0.08],
        [0.075, 0.15, -0.08],
      ],
      tail: [0, 0.17, -0.15],

      joints: [[[0.14, 0.067], [0.045, 0.093]], [null, [0.034, -0.08]]],
      ear: [0.05, 0.398, 0.045],
    },
    bound: true,
    travel: 0.18,
    lift: 0.04,
    bob: 0.07,
    rock: 12,
    sway: 12,
    upright: 30,
  },
}
// Shares each leg out between thigh, shin and foot by height, so it was made in
// one piece and still bends.
function bend(positions, joints, legs, bones, weights) {
  const shins = legs + 7
  for (let i = 0; i < positions.length / 3; i++) {
    const held = new Map(),
      y = positions[i * 3 + 1]
    for (let n = i * 4; n < i * 4 + 4; n++) {
      const part = bones[n],
        w = weights[n],
        leg = part - 2
      const hold = (bone, share) => share > 0 && held.set(bone, (held.get(bone) || 0) + share)
      if (leg < 0 || leg >= legs) {
        hold(part, w)
        continue
      }
      const [knee, foot] = joints[leg >> 1]
      const low = 1 - smooth(foot[0] - 0.014, foot[0] + 0.014, y),
        mid = knee ? (1 - smooth(knee[0] - 0.026, knee[0] + 0.026, y)) * (1 - low) : 0
      hold(shins + legs + leg, w * low)
      hold(shins + leg, w * mid)
      hold(part, w * (1 - low - mid))
    }
    const list = [...held].sort((p, q) => q[1] - p[1]).slice(0, 4),
      all = list.reduce((n, p) => n + p[1], 0)
    for (let n = 0; n < 4; n++) {
      bones[i * 4 + n] = list[n]?.[0] ?? 0
      weights[i * 4 + n] = list[n] ? list[n][1] / all : 0
    }
  }
}
// Mesh of one animal: the clay skin joined with its rigid pieces, and the
// bones that hold every vertex.
// Grow the head about the neck. It carries the face, and from the height the
// island is seen at a small animal needs a storybook head to show one.
function swell(positions, [x, y, z], size, bones, weights, tail) {
  for (let i = 0; i < positions.length / 3; i++) {
    let hold = 0
    for (let n = i * 4; n < i * 4 + 4; n++) if (bones[n] === HEAD || bones[n] === tail + 1 || bones[n] === tail + 2) hold += weights[n]
    const k = 1 + (size - 1) * hold
    positions[i * 3] = x + (positions[i * 3] - x) * k
    positions[i * 3 + 1] = y + (positions[i * 3 + 1] - y) * k
    positions[i * 3 + 2] = z + (positions[i * 3 + 2] - z) * k
  }
}
function* carve(kind, look) {
  const g = RIGS[kind] || RIGS.rabbit,
    f = new Figure(g.at.legs.length, g.cell)
  g.build(f, look)
  const { bones, weights, ...skin } = yield* f.carve()
  const list = [skin]
  f.pieces.forEach((node, part) => {
    const pieces = []
    node.collect(null, pieces)
    for (const { geom } of pieces) {
      list.push(geom)
      for (let i = geom.positions.length / 3; i > 0; i--) {
        bones.push(part, 0, 0, 0)
        weights.push(1, 0, 0, 0)
      }
    }
  })
  const geom = join(list)
  bend(geom.positions, g.at.joints, g.at.legs.length, bones, weights)
  if (g.skull) swell(geom.positions, g.at.head, g.skull, bones, weights, f.tail)
  const four = (flat) => Array.from({ length: flat.length / 4 }, (_, i) => new Vector4(...flat.slice(i * 4, i * 4 + 4)))
  return { geom, boneIndices: four(bones), boneWeights: four(weights) }
}
export const animalMesh = (kind, look) => finished(carve(kind, look))
export function animalHeight(kind, seated = false) {
  const g = RIGS[kind] || RIGS.rabbit
  const scale = animalKinds[kind]?.scale || 1
  const drop =
    seated && seats[kind] === 'lie'
      ? g.belly || 0
      : seated && seats[kind] === 'sit'
        ? (g.at.legs.at(-1)?.[1] || 0) * 0.25
        : 0
  return Math.max(0.35, (g.height - drop) * scale)
}
// One root entity per animal. Its parts are bones hinged at their pivots under
// a single skin, so a leg bends at the hip without opening a gap.
// `tick` plays the stride from the distance the animal really covers, so
// wandering, fleeing and walking to a tea seat all move the legs, and keeps it
// busy while it stands about. It returns the stride phase, which the contact
// sheet spaces its frames by. `perform` holds one of the moves for the sheet.
// The rig starts out bare. `dress` works on the skin until the clock reaches
// `until` and tells whether it is on; without a deadline it is put on at once.
export function animalRig(lib, parent, a, index = 0) {
  const scale = animalKinds[a.kind]?.scale || 1
  const g = { bob: 1, lean: 0, rock: 0, waddle: 0, twist: 0, nod: 0, sway: 0, wag: 1, fold: 0, belly: 0.1, graze: 50, ...(RIGS[a.kind] || RIGS.rabbit), scale }
  const at = g.at,
    count = at.legs.length
  const entity = parent.createChild('animal-' + a.id)
  if (scale !== 1) entity.transform.setScale(scale, scale, scale)
  const rel = (pivot, from) => [pivot[0] - from[0], pivot[1] - from[1], pivot[2] - from[2]]
  const skin = new Skin('animal-' + a.id)
  skin.rootBone = entity
  const bones = [],
    binds = []
  function hinge(name, pivot, under, from) {
    const bone = under.createChild(name)
    bone.transform.setPosition(...rel(pivot, from))
    bones.push(bone)
    binds.push(new Matrix().translate(new Vector3(-pivot[0], -pivot[1], -pivot[2])))
    return bone
  }
  // In the order of the parts of a Figure, then the shins and the feet.
  const body = hinge('body', at.body, entity, [0, 0, 0])
  const head = hinge('head', at.head, body, at.body)
  const thighs = at.legs.map((pivot, i) => hinge('leg' + i, pivot, body, at.body))
  const tail = hinge('tail', at.tail || at.body, body, at.body)
  const size = g.skull || 1
  const pair = (name, pivot, under, from, k = 1) =>
    sides.map((s) => {
      const [x, y, z] = pivot || from
      // Ears sit on a head that has been swelled about the neck.
      return hinge(name + s, [from[0] + (s * x - from[0]) * k, from[1] + (y - from[1]) * k, from[2] + (z - from[2]) * k], under, from)
    })
  const ears = pair('ear', at.ear, head, at.head, size),
    wings = pair('wing', at.wing, body, at.body)
  const joint = (i, n) => {
    const p = at.joints[i >> 1][n]
    return p && [at.legs[i][0], ...p]
  }
  const shins = thighs.map((leg, i) => hinge('shin' + i, joint(i, 0) || at.legs[i], leg, at.legs[i]))
  const feet = shins.map((shin, i) => hinge('foot' + i, joint(i, 1), shin, joint(i, 0) || at.legs[i]))
  const limbs = at.legs.map((hip, i) => limbOf(hip, at.joints[i >> 1][0], at.joints[i >> 1][1], count > 2 && i < 2 ? 1 : -1))
  const footAt = at.legs.map((hip, i) => rel(joint(i, 1), joint(i, 0) || hip))
  skin.bones = bones
  skin.inverseBindMatrices = binds
  let work = carve(a.kind, a.look)
  function dress(until = Infinity) {
    while (work) {
      const { done, value } = work.next()
      if (done) {
        const { geom, ...binding } = value
        const renderer = entity.createChild('skin').addComponent(SkinnedMeshRenderer)
        renderer.mesh = createModelMesh(lib.engine, geom, binding)
        renderer.skin = skin
        renderer.setMaterial(lib.base)
        renderer.enableVertexColor = true
        // Room for a jump, a wagging tail and a peacock's train, up or folded.
        renderer.localBounds.min.set(-0.75, -0.1, -0.9)
        renderer.localBounds.max.set(0.75, 1.3, 0.6)
        work = null
      } else if (performance.now() >= until) return false
    }
    return true
  }
  const headAt = rel(at.head, at.body),
    legAt = at.legs.map((pivot) => rel(pivot, at.body))
  const seed = index * 1.7 + 0.4,
    kindly = habits[a.kind] || habits.rabbit
  // Everyone keeps to a timetable of their own.
  const chance = (n) => {
    const x = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453
    return x - Math.floor(x)
  }
  let phase = seed,
    gait = 0,
    quick = 0,
    spread = 1,
    glee = 0,
    gleeful = 0,
    act = null,
    acted = 0,
    shown = 0,
    turns = 0,
    pause = 0.5 + 2.5 * chance(0),
    settled = 0,
    seen = false,
    lastX = 0,
    lastZ = 0
  function tick(a, time, dt) {
    const usual = animalKinds[a.kind]?.speed || 2
    // A jump across the map (taking a seat, coming back into view) is no stride.
    const moved = seen && dt > 0 ? Math.hypot(a.x - lastX, a.z - lastZ) : 0
    const v = moved < 1.5 ? Math.min(usual * 2.2, moved / (dt || 1)) : 0
    seen = true
    lastX = a.x
    lastZ = a.z
    const ease = (rate) => 1 - Math.exp(-rate * dt)
    gait += (smooth(0.04, 0.3, v) - gait) * ease(12)
    quick += (v - quick) * ease(v ? 14 : 8)
    const pace = paceOf(g, quick, usual),
      still = 1 - gait
    phase += dt * 2 * PI * pace.rate * smooth(0, 0.12, gait)
    const pose = rest(count)
    walkPose(pose, g, pace, (phase / (2 * PI)) % 1, gait)
    // Breathing and a slow glance about.
    pose.hy += 4 * Math.sin(time * 0.7 + seed) * still
    pose.ty += 0.4 * g.sway * Math.sin(time * 1.6 + seed) * still
    if (a.follow > 0 && a.kind === 'dog') pose.ty += 16 * Math.sin(time * 17) * still

    const happy = a.joy > 0
    gleeful = happy ? gleeful + dt : glee < 0.02 ? 0 : gleeful + dt
    glee += ((happy ? Math.min(1, a.joy * 3) : 0) - glee) * ease(13)
    // Something to do while nothing else is going on. Not worth starting on
    // when it is about to walk off. A guest that has no way of sitting down
    // carries on with its habits on the cushion.
    const posed = !!a.seated && !!seats[a.kind]
    const idle = v < 0.02 && !posed && !happy
    if (act) {
      acted += dt
      if (!idle || acted > act[1]) {
        if (shown < 0.02 || (idle && shown < 0.06)) {
          act = null
          pause = 0.8 + 3 * chance(++turns)
        }
      }
    } else if (idle && (a.seated || a.follow > 0 || a.wait >= 1.1) && (pause -= dt) <= 0) {
      // The first habits come up more often than the last.
      act = kindly[Math.floor(chance(++turns) ** 1.25 * kindly.length)]
      acted = 0
    }
    shown += ((act && idle && acted < act[1] - 0.35 ? 1 : 0) - shown) * ease(idle ? 8 : 16)
    if (act && shown > 0.005) acts[act[0]](pose, shown, acted, g)
    settled += ((posed ? 1 : 0) - settled) * ease(6)
    // It gets up to raise its arms and sits down again.
    const down = settled * (delight[a.kind] === 'stand' ? 1 - glee : 1)
    if (down > 0.005) acts[seats[a.kind]](pose, down, time + seed, g)
    if (glee > 0.005) acts[delight[a.kind] || 'look'](pose, glee, gleeful, g)

    const [, by, bz] = at.body
    body.transform.setPosition(at.body[0], by + pose.y, bz + pose.z)
    body.transform.setRotation(pose.x, pose.yaw, pose.roll)
    body.transform.setScale(1, 1 + 0.014 * Math.sin(time * 2.5 + seed) * still, 1)
    head.transform.setPosition(headAt[0], headAt[1], headAt[2] + pose.hz)
    head.transform.setRotation(pose.hx, pose.hy, pose.hr)
    sides.forEach((s, i) => {
      // Now and then an ear twitches.
      const twitch = 14 * smooth(0.985, 1, Math.sin(time * (1.1 + 0.23 * i) + seed * (3 + i))) * Math.sin(time * 40)
      ears[i].transform.setRotation(pose.ear[i] + twitch, 0, -s * pose.splay[i])
      wings[i].transform.setRotation(0, 0, s * pose.wing)
    })
    const carried = (y, z) => {
      const [dy, dz] = turnOf([y - by, z - bz], pose.x)
      return [by + pose.y + dy, bz + pose.z + dz]
    }
    const tilt = pose.x * RAD
    pose.feet.forEach((f, i) => {
      const [, hy, hz] = at.legs[i],
        [fy, fz] = at.joints[i >> 1][1]
      // The shoulder slides along with a long step
      const slide = Math.max(-0.05, Math.min(0.05, f.z * 0.3)) * (1 - f.hold)
      const hip = carried(hy, hz + slide),
        held = carried(f.hy, f.hz)
      const to = [fy + f.y, fz + f.z].map((v, n) => v + (held[n] - v) * f.hold)
      // and gives a little for a paw that is held up to the face.
      const span = limbs[i].length || limbs[i].upper + limbs[i].lower,
        away = Math.hypot(to[0] - hip[0], to[1] - hip[1]),
        give = (f.hold * Math.max(0, Math.min(0.08, away - span))) / (away || 1)
      const [gy, gz] = turnOf([(to[0] - hip[0]) * give, (to[1] - hip[1]) * give], -pose.x)
      hip[0] += (to[0] - hip[0]) * give
      hip[1] += (to[1] - hip[1]) * give
      const { thigh, shin, stretch } = reach(limbs[i], hip, to, count > 2 && i < 2 ? f.hold : 0)
      thighs[i].transform.setPosition(legAt[i][0], legAt[i][1] + gy, legAt[i][2] + slide + gz)
      thighs[i].transform.setRotation((thigh - tilt) / RAD, 0, (i % 2 ? 1 : -1) * f.out)
      const knee = !limbs[i].length
      if (knee) shins[i].transform.setRotation((shin - thigh) / RAD, 0, 0)
      else feet[i].transform.setPosition(footAt[i][0], footAt[i][1] * stretch, footAt[i][2] * stretch)
      const leg = knee ? shin : thigh
      feet[i].transform.setRotation(f.pitch - (leg / RAD) * (1 - f.hold), 0, 0)
    })
    // A peacock carries its train folded, short and low while it walks or
    // while anything stands close enough to be in it, and fans it out again
    // when it stands still with room to show off.
    const shy = a.tight || a.seated ? 0 : 1
    spread += ((g.fold ? Math.min(1, still + Math.min(1, a.joy || 0)) * shy : 1) - spread) * ease(a.tight ? 14 : 6)
    if (at.tail) {
      tail.transform.setRotation(pose.tx * (g.fold ? spread : 1) - g.fold * (1 - spread), pose.ty, 0)
      tail.transform.setScale(0.3 + 0.7 * spread, 1 - 0.45 * (1 - spread), 1)
    }
    return phase
  }
  // For the contact sheet: hold a move as if it had just been chosen.
  function perform(what, seconds = 99) {
    act = what ? [what, seconds] : null
    acted = 0
    pause = 99
  }
  tick(a, 0, 0)
  return { entity, tick, dress, dressed: () => !work, perform }
}
