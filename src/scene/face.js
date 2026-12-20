// Adapted from the face painting, hair and head geometry in moyao/src/galacean/character.js.
import { Color, Vector2, Vector3, Matrix } from '@galacean/engine-math'
import {
  transformGeom,
  quatFromEulerXYZ,
  quatFromUnitVectors,
  coneGeom,
  cylinderGeom,
  torusGeom,
  CubicBezierCurve2,
} from './geometry.js'
import { canvas2d, surface, lathe, group, box, ball as orb, rod } from './shapes.js'
import {
  CatmullRomCurve3,
  RAD,
  TAU,
  GeomNode,
  clamp,
  colorToHex,
  computeVertexNormals,
  hexToColor,
  hexToHsl,
  hslToColor,
  lerp,
  paintGeom,
  scaleGeomUv,
  smooth,
  smoothRingSeam,
  sphereGeom,
} from './geometry.js'

const UP = new Vector3(0, 1, 0)
const FORWARD = new Vector3(0, 0, 1)
function tube(parent, color, a, b, r1, r2, kind = 'clay', sides = 16) {
  const va = new Vector3(a[0], a[1], a[2])
  const delta = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const len = delta.length()
  const m = part(parent, cylinderGeom(r2, r1, len, sides), color, kind)
  m.setPosition(va.x + delta.x * 0.5, va.y + delta.y * 0.5, va.z + delta.z * 0.5)
  if (len > 1e-6) {
    delta.scale(1 / len)
    m.quaternion = quatFromUnitVectors(UP, delta)
  }
  return m
}
const HEAD = { x: 0.459, y: 0.455, z: 0.411 }
const HAIR = { x: 0.515, y: 0.49, z: 0.445, y0: 0.038, z0: -0.025 }
const FACE = { width: 1.06, height: 0.98 }
function tone(hexStr, dl, ds = 0, dh = 0) {
  const c = hexToHsl(hexStr)
  return hslToColor((c.h + dh + 1) % 1, clamp(c.s + ds, 0, 1), clamp(c.l + dl, 0, 1))
}
const hex = (color) => colorToHex(color)
const rgba = (value, a) => {
  const n = parseInt(value.slice(1), 16)
  return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'
}
function noseColor(skin) {
  return tone(skin, -0.074, 0.036, -0.019)
}

function part(parent, geom, color, kind = 'clay', density = 2) {
  scaleGeomUv(geom, density)
  paintGeom(geom, color)
  const node = new GeomNode(geom, kind)
  parent.add(node)
  return node
}
function ball(parent, color, x, y, z, sx, sy, sz, kind = 'clay') {
  const m = part(parent, sphereGeom(1, 22, 14), color, kind, 3)
  m.setPosition(x, y, z)
  m.setScale(sx, sy, sz)
  return m
}
function gridGeometry(nu, nv, fn) {
  const pos = [],
    uv = [],
    idx = []
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const p = fn(i / nu, j / nv)
      pos.push(p[0], p[1], p[2])
      uv.push(i / nu, j / nu)
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + 1,
        c = a + nu + 1,
        d = c + 1
      idx.push(a, b, d, a, d, c)
    }
  }
  const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array
  const g = {
    positions: new Float32Array(pos),
    normals: null,
    uvs: new Float32Array(uv),
    colors: null,
    indices: new IndexArr(idx),
  }
  return computeVertexNormals(g)
}
function patch(parent, color, kind, fn, nu, nv) {
  return part(parent, gridGeometry(nu, nv, fn), color, kind, 3)
}

// The nose, lenses and face UVs use this same section, including during turns.
function headSection(y) {
  const base = Math.max(0, 1 - y * y)
  const center = 0.153 * smooth(-0.39, -1.09, y)
  // Blend the broad cheeks and the round chin in one continuous arc.
  const width = y < 0 ? Math.sqrt(base) * (1 + 0.4 * y ** 2 - 0.32 * y ** 14) : Math.pow(base, 0.461)
  return {
    x: HEAD.x * width,
    z: (HEAD.z - center) * Math.pow(base, y < 0 ? 0.334 : 0.46),
    power: 0.77 + 0.2 * smooth(-0.5, -0.96, y),
    center,
  }
}
const signedPow = (x, power) => Math.sign(x) * Math.pow(Math.abs(x), power)
function surfaceZ(x, y) {
  const { center, x: radius, z, power } = headSection(y / HEAD.y)
  const side = Math.pow(Math.abs(x) / radius, 2 / power)
  return center + z * Math.pow(Math.max(0, 1 - side), power / 2)
}

let headGeomCache = null
function getHeadGeom() {
  if (headGeomCache) return headGeomCache
  const cols = 80,
    rows = 56
  const geo = sphereGeom(1, cols, rows)
  const pos = geo.positions,
    uv = geo.uvs
  for (let j = 0; j <= rows; j++) {
    const y = Math.cos((j / rows) * Math.PI),
      section = headSection(y)
    for (let i = 0; i <= cols; i++) {
      const a = (TAU * i) / cols,
        k = j * (cols + 1) + i
      const x = -section.x * signedPow(Math.cos(a), section.power)
      pos[k * 3] = x
      pos[k * 3 + 1] = y * HEAD.y
      pos[k * 3 + 2] = section.center + section.z * signedPow(Math.sin(a), section.power)
      uv[k * 2] = 0.5 + x / FACE.width
      uv[k * 2 + 1] = i <= cols / 2 ? 0.5 + (y * HEAD.y) / FACE.height : 0
    }
  }
  computeVertexNormals(geo)
  smoothRingSeam(geo, cols, rows)
  // A gentler light falloff across the face keeps the eye painting readable
  // under the brim without brightening the nape or the underside of the jaw.
  for (let i = 0; i < pos.length; i += 3) {
    const k = smooth(0.1, 0.34, pos[i + 2]) * smooth(-0.454, -0.376, pos[i + 1])
    const x = geo.normals[i] * (1 - 0.36 * k)
    const y = geo.normals[i + 1] * (1 - 0.73 * k) + 0.105 * k
    const z = geo.normals[i + 2] + 0.28 * k
    const length = Math.hypot(x, y, z) || 1
    geo.normals.set([x / length, y / length, z / length], i)
  }
  for (let i = 0; i <= cols; i++) {
    geo.normals[i * 3] = 0
    geo.normals[i * 3 + 1] = 1
    geo.normals[i * 3 + 2] = 0
    const bot = (rows * (cols + 1) + i) * 3
    geo.normals[bot] = 0
    geo.normals[bot + 1] = -1
    geo.normals[bot + 2] = 0
  }
  headGeomCache = geo
  return geo
}

// ---------- 五官 ----------
export const EYES = {
  round: { a: 0.115, b: 0.103, tilt: 0.016 },
  almond: { a: 0.113, b: 0.077, tilt: 0.113 },
  droopy: { a: 0.11, b: 0.08, tilt: -0.139 },
  sleepy: { a: 0.101, b: 0.065, tilt: 0.01, lid: 0.29 },
  cat: { a: 0.111, b: 0.081, tilt: 0.222 },
  smile: { a: 0.098, b: 0.048, closed: true },
  starry: { a: 0.119, b: 0.109, tilt: 0.02, starry: true },
  lash: { a: 0.116, b: 0.095, tilt: 0.055, lash: true },
  phoenix: { a: 0.128, b: 0.068, tilt: 0.155, phoenix: true },
  bead: { a: 0.068, b: 0.082, tilt: 0.01, bead: true },
}
const EYE_X = 0.236,
  EYE_Y = -0.134
function drawStar4(ctx, cx, cy, outer, inner) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (i * Math.PI) / 4
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
}
function drawLashFlick(ctx, x0, y0, cx, cy, x1, y1, thick) {
  const dx = x1 - x0,
    dy = y1 - y0,
    len = Math.hypot(dx, dy) || 1
  const nx = (-dy / len) * thick,
    ny = (dx / len) * thick
  ctx.beginPath()
  ctx.moveTo(x0 + nx, y0 + ny)
  ctx.quadraticCurveTo(cx + nx * 0.45, cy + ny * 0.45, x1, y1)
  ctx.quadraticCurveTo(cx - nx * 0.45, cy - ny * 0.45, x0 - nx, y0 - ny)
  ctx.closePath()
  ctx.fill()
}
function drawEye(ctx, side, eye, look, blink) {
  const { a, b } = eye
  ctx.save()
  ctx.translate(side * EYE_X, EYE_Y)
  ctx.scale(side, 1)
  ctx.rotate(eye.tilt || 0)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const ink = '#623326'
  if (blink || eye.closed) {
    const w = eye.bead ? 0.092 : a
    ctx.strokeStyle = ink
    ctx.lineWidth = 0.022
    ctx.beginPath()
    ctx.moveTo(-w * 0.85, -0.005)
    ctx.quadraticCurveTo(0, blink ? -0.038 : 0.054, 0.87 * w, -0.005)
    ctx.stroke()
    ctx.restore()
    return
  }
  ctx.scale(a, b)
  if (eye.bead) {
    // Classic glossy clay-doll bead eye tinted by eyeColor with luminous lower sheen.
    ctx.beginPath()
    ctx.ellipse(0, 0, 1.06, 1.06, 0, 0, TAU)
    ctx.fillStyle = ink
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(0, 0, 0.96, 0.97, 0, 0, TAU)
    const beadGrad = ctx.createLinearGradient(0, 0.96, 0, -0.96)
    beadGrad.addColorStop(0, hex(tone(look.eyeColor, -0.26, 0.04)))
    beadGrad.addColorStop(0.56, hex(tone(look.eyeColor, -0.08, 0.05)))
    beadGrad.addColorStop(1, hex(tone(look.eyeColor, 0.22, 0.09, 0.035)))
    ctx.fillStyle = beadGrad
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.beginPath()
    ctx.ellipse(0, -0.78, 0.68, 0.36, 0, 0, TAU)
    ctx.fillStyle = hex(tone(look.eyeColor, 0.35, 0.07, 0.045))
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(0, 0.1, 0.52, 0.56, 0, 0, TAU)
    ctx.fillStyle = hex(tone(look.eyeColor, -0.22))
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(side * 0.34, 0.36, 0.26, 0.27, 0, 0, TAU)
    ctx.fillStyle = '#fffef7'
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(-side * 0.32, -0.34, 0.11, 0.11, 0, 0, TAU)
    ctx.fillStyle = '#fffef7'
    ctx.fill()
    ctx.restore()
    ctx.restore()
    return
  }
  const top = eye.lid ?? 1
  const lid = eye.phoenix
    ? () => {
        ctx.moveTo(-1.04, -0.14)
        ctx.bezierCurveTo(-0.74, 0.7, -0.08, 0.98, 0.48, 0.84)
        ctx.bezierCurveTo(0.84, 0.76, 1.04, 0.44, 1.08, 0.08)
      }
    : () => {
        ctx.moveTo(-1, 0.06)
        ctx.bezierCurveTo(-0.9, 0.73 * top, -0.42, top, 0.054, top)
        ctx.bezierCurveTo(0.69, top, 1.023, 0.55 * top, 1, -0.09)
      }
  ctx.beginPath()
  lid()
  if (eye.phoenix) ctx.bezierCurveTo(0.74, -0.88, -0.48, -0.96, -1.04, -0.14)
  else ctx.bezierCurveTo(0.969, -1.25, -0.986, -1.234, -1, 0.06)
  ctx.fillStyle = '#fff9ec'
  ctx.fill()
  ctx.save()
  ctx.clip()

  // One painted iris, a pale lower crescent and luminous catchlights.
  const iris = ctx.createLinearGradient(0, 0.89, 0, -0.89)
  iris.addColorStop(
    0,
    hex(tone(look.eyeColor, eye.starry || eye.phoenix ? -0.22 : -0.177, eye.starry ? 0.04 : 0.016)),
  )
  iris.addColorStop(0.55, hex(tone(look.eyeColor, -0.013)))
  iris.addColorStop(1, hex(tone(look.eyeColor, eye.starry ? 0.26 : 0.206, 0.073, 0.036)))
  const irisRx = eye.phoenix ? 0.65 : 0.9
  const irisRy = eye.phoenix ? 0.96 : 1.011
  ctx.beginPath()
  ctx.ellipse(-0.026, 0.117, irisRx, irisRy, 0, 0, TAU)
  ctx.fillStyle = iris
  ctx.fill()
  ctx.clip()
  ctx.beginPath()
  ctx.ellipse(
    -0.035,
    eye.phoenix ? -0.82 : -0.868,
    eye.phoenix ? 0.46 : eye.starry ? 0.7 : 0.634,
    eye.phoenix ? 0.34 : eye.starry ? 0.45 : 0.396,
    0,
    0,
    TAU,
  )
  ctx.fillStyle = hex(tone(look.eyeColor, eye.starry ? 0.37 : 0.318, 0.06, 0.047))
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(
    -0.03,
    0.156,
    look.eyes === 'cat' ? 0.282 : eye.phoenix ? 0.35 : eye.starry ? 0.51 : 0.49,
    eye.phoenix ? 0.56 : 0.586,
    0,
    0,
    TAU,
  )
  ctx.fillStyle = hex(tone(look.eyeColor, eye.starry || eye.phoenix ? -0.2 : -0.158))
  ctx.fill()
  if (eye.starry) {
    ctx.fillStyle = '#fffef7'
    drawStar4(ctx, side * 0.33, 0.35, 0.38, 0.12)
    ctx.beginPath()
    ctx.ellipse(-side * 0.36, -0.34, 0.13, 0.135, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#fff6c7'
    drawStar4(ctx, side * 0.4, -0.35, 0.17, 0.055)
  } else {
    ctx.beginPath()
    ctx.ellipse(
      side * (eye.phoenix ? 0.25 : 0.383),
      0.354,
      eye.phoenix ? 0.145 : 0.186,
      eye.phoenix ? 0.2 : 0.205,
      0,
      0,
      TAU,
    )
    ctx.fillStyle = '#fffef7'
    ctx.fill()
    if (eye.lash) {
      ctx.beginPath()
      ctx.ellipse(-side * 0.3, -0.33, 0.092, 0.102, 0, 0, TAU)
      ctx.fillStyle = '#fffef7'
      ctx.fill()
    }
  }
  ctx.restore()
  ctx.beginPath()
  if (eye.phoenix) {
    ctx.moveTo(-1.14, -0.24)
    ctx.bezierCurveTo(-0.78, 0.72, -0.08, 1.0, 0.48, 0.84)
    ctx.bezierCurveTo(0.84, 0.76, 1.06, 0.46, 1.1, 0.08)
    ctx.quadraticCurveTo(1.26, 0.28, 1.38, 0.58)
    ctx.bezierCurveTo(1.16, 0.78, 0.84, 1.04, 0.44, 1.14)
    ctx.bezierCurveTo(-0.18, 1.24, -0.82, 0.88, -1.14, -0.24)
  } else {
    lid()
    ctx.bezierCurveTo(1, 0.729 * top, 0.627, top + 0.187, 0.028, top + 0.187)
    ctx.bezierCurveTo(-0.616, top + 0.187, -0.964, 0.652 * top, -1, 0.06)
  }
  ctx.fillStyle = ink
  ctx.fill()
  if (eye.phoenix) {
    ctx.strokeStyle = rgba(ink, 0.76)
    ctx.lineWidth = 0.11
    ctx.beginPath()
    ctx.moveTo(0.18, -0.82)
    ctx.quadraticCurveTo(0.78, -0.62, 1.12, 0.12)
    ctx.stroke()
    ctx.strokeStyle = rgba(ink, 0.48)
    ctx.lineWidth = 0.095
    ctx.beginPath()
    ctx.moveTo(-0.72, 0.98)
    ctx.bezierCurveTo(-0.16, 1.46, 0.46, 1.44, 0.94, 1.12)
    ctx.stroke()
  } else if (eye.lash) {
    ctx.fillStyle = ink
    drawLashFlick(ctx, 0.88, 0.24, 1.18, 0.36, 1.38, 0.64, 0.095)
    drawLashFlick(ctx, 0.76, 0.58, 1.04, 0.76, 1.24, 1.06, 0.09)
    drawLashFlick(ctx, 0.52, 0.88, 0.74, 1.1, 0.9, 1.34, 0.075)
    ctx.strokeStyle = rgba(ink, 0.52)
    ctx.lineWidth = 0.085
    ctx.beginPath()
    ctx.moveTo(-0.78, 0.84)
    ctx.bezierCurveTo(-0.34, 1.46, 0.36, 1.44, 0.78, 0.94)
    ctx.stroke()
    ctx.fillStyle = rgba(ink, 0.78)
    drawLashFlick(ctx, 0.84, -0.58, 1.02, -0.7, 1.14, -0.86, 0.048)
    drawLashFlick(ctx, 0.58, -0.84, 0.72, -1.0, 0.82, -1.14, 0.042)
  } else if (eye.starry) {
    ctx.fillStyle = ink
    drawLashFlick(ctx, 0.9, 0.22, 1.1, 0.32, 1.24, 0.5, 0.065)
  }
  ctx.restore()
}

function drawMouth(ctx, kind) {
  const y = -0.286,
    line = '#8b4540'
  ctx.save()
  ctx.translate(0, y)
  ctx.scale(0.71, 0.61)
  ctx.beginPath()
  if (kind === 'open' || kind === 'grin') {
    const w = kind === 'grin' ? 0.107 : 0.094,
      h = kind === 'grin' ? 0.075 : 0.096
    ctx.moveTo(-w, 0.009)
    ctx.bezierCurveTo(-w * 0.9, 0.02, w * 0.5, 0.005, w * 0.94, 0.024)
    ctx.bezierCurveTo(w * 1.12, 0.015, w * 0.87, -h, w * 0.03, -h)
    ctx.bezierCurveTo(-w * 0.58, -h, -w * 1.02, -0.028, -w, 0.009)
    ctx.closePath()
    const inside = ctx.createLinearGradient(0, 0.018, 0, -h)
    inside.addColorStop(0, '#913c37')
    inside.addColorStop(0.28, '#c95451')
    inside.addColorStop(1, '#ed7269')
    ctx.fillStyle = inside
    ctx.fill()
    if (kind === 'grin') {
      ctx.clip()
      ctx.fillStyle = '#fff1db'
      ctx.fillRect(-w, -0.018, 2 * w, 0.055)
    }
  } else if (kind === 'o') {
    ctx.ellipse(0, -0.017, 0.061, 0.033, 0, 0, TAU)
    ctx.fillStyle = '#aa4531'
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(0, -0.028, 0.045, 0.014, 0, 0, TAU)
    ctx.fillStyle = '#f79570'
    ctx.fill()
  } else {
    if (kind === 'smile') {
      ctx.moveTo(-0.079, 0.005)
      ctx.quadraticCurveTo(-0.005, -0.071, 0.084, 0.013)
    } else if (kind === 'cat') {
      ctx.moveTo(-0.08, 0.005)
      ctx.quadraticCurveTo(-0.038, -0.052, 0, -0.004)
      ctx.quadraticCurveTo(0.043, -0.052, 0.079, 0.005)
    } else {
      ctx.moveTo(-0.044, -0.024)
      ctx.quadraticCurveTo(0.001, 0.012, 0.046, -0.021)
    }
    ctx.strokeStyle = line
    ctx.lineWidth = 0.016
    ctx.stroke()
  }
  ctx.restore()
}

function paintFace(canvas, look, extra, blink) {
  const size = canvas.width,
    ctx = canvas.getContext('2d')
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = look.skin
  ctx.fillRect(0, 0, size, size)
  ctx.setTransform(size / FACE.width, 0, 0, -size / FACE.height, size / 2, size / 2)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const eye = EYES[look.eyes] || EYES.round
  const blush = hex(tone(look.skin, -0.069, 0.062, -0.067))
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(side * 0.335, -0.248)
    ctx.scale(0.114, 0.065)
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, rgba(blush, 0.56))
    gradient.addColorStop(0.68, rgba(blush, 0.22))
    gradient.addColorStop(1, rgba(blush, 0))
    ctx.fillStyle = gradient
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
    if (extra === 'freckles') {
      ctx.fillStyle = rgba(hex(tone(look.skin, -0.2, 0.08)), 0.68)
      for (const [x, y] of [
        [0.257, -0.207],
        [0.287, -0.192],
        [0.313, -0.215],
        [0.341, -0.198],
      ]) {
        ctx.beginPath()
        ctx.arc(side * x, y, 0.005, 0, TAU)
        ctx.fill()
      }
    }
    const browY = 0.084
    ctx.save()
    ctx.translate(side * (EYE_X - 0.033), browY)
    ctx.scale(side, 1)
    ctx.beginPath()
    ctx.scale(1.19, 1.27)
    ctx.moveTo(-0.061, 0.001)
    ctx.bezierCurveTo(-0.039, 0.034, 0.018, 0.04, 0.061, 0.001)
    ctx.bezierCurveTo(0.065, -0.009, 0.038, 0.006, 0.01, 0.008)
    ctx.bezierCurveTo(-0.038, 0.015, -0.065, -0.016, -0.061, 0.001)
    ctx.fillStyle = hex(tone(look.hairColor, -0.005, -0.03))
    ctx.fill()
    ctx.restore()
    drawEye(ctx, side, eye, look, blink)
  }
  drawMouth(ctx, look.mouth)
}

// ---------- 头发 ----------
const PROFILE = {
  swept: (t) => Math.pow(Math.sin(Math.PI * t), 0.7) * (1.22 - t * 0.5),
  leaf: (t) => (0.4 + 0.6 * smooth(0, 0.28, t)) * Math.pow(1 - t ** 2.4, 0.78),
  blunt: (t) => (0.35 + 0.65 * smooth(0, 0.38, t)) * Math.sqrt(1 - smooth(0.9, 1, t)),
  plume: (t) =>
    (0.5 + 0.5 * smooth(0, 0.22, t)) * (1 - 0.4 * smooth(0.54, 0.87, t)) * Math.sqrt(1 - smooth(0.78, 1, t)),
}

function lockGeometry(points, width, depth, shape, facing) {
  const curve = new CatmullRomCurve3(points, false, 'centripetal')
  const n = shape === 'blunt' ? 30 : 24,
    m = 16,
    pos = [],
    uv = [],
    idx = []
  const P = new Vector3(),
    D = new Vector3(),
    O = new Vector3(),
    B = new Vector3()
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      k = Math.max(PROFILE[shape](t), 0.012)
    curve.getPoint(t, P)
    curve.getTangent(t, D)
    O.copyFrom(facing || P)
    const dot = Vector3.dot(O, D)
    O.set(O.x - D.x * dot, O.y - D.y * dot, O.z - D.z * dot).normalize()
    Vector3.cross(D, O, B)
    B.normalize()
    const hw = width * k,
      hd = depth * k
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * TAU,
        c = Math.cos(a),
        s = Math.sin(a)
      const dd = s > 0 ? hd : hd * 0.72
      pos.push(
        P.x + B.x * hw * c + O.x * dd * s,
        P.y + B.y * hw * c + O.y * dd * s,
        P.z + B.z * hw * c + O.z * dd * s,
      )
      uv.push((j / m) * 2, t * 4)
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j,
        b = a + 1,
        c = a + m + 1,
        d = c + 1
      idx.push(a, c, b, b, c, d)
    }
  }
  for (const row of [0, n]) {
    const tip = curve.getPoint(row / n),
      center = pos.length / 3
    pos.push(tip.x, tip.y, tip.z)
    uv.push(0.5, (4 * row) / n)
    for (let j = 0; j < m; j++) {
      const a = row * (m + 1) + j
      if (row === 0) idx.push(center, a, a + 1)
      else idx.push(center, a + 1, a)
    }
  }
  const g = {
    positions: new Float32Array(pos),
    normals: null,
    uvs: new Float32Array(uv),
    colors: null,
    indices: new Uint16Array(idx),
  }
  computeVertexNormals(g)
  smoothRingSeam(g, m, n)
  return g
}

const hp = (az, el, k = 1.04) => [
  HAIR.x * k * Math.cos(el * RAD) * Math.sin(az * RAD),
  HAIR.y * k * Math.sin(el * RAD) + HAIR.y0,
  HAIR.z * k * Math.cos(el * RAD) * Math.cos(az * RAD) + HAIR.z0,
]

function lock(parent, color, points, width, depth, shape = 'leaf', facing) {
  const geo = lockGeometry(points, width, depth, shape, facing)
  const strand = part(parent, geo, color, 'clay', 1)
  const base = color instanceof Color ? color : hexToColor(color)
  const uv = geo.uvs,
    col = geo.colors
  const count = uv.length / 2
  for (let i = 0; i < count; i++) {
    const crown = Math.sin(uv[i * 2] * Math.PI),
      t = uv[i * 2 + 1] / 4
    const shade = (0.74 + 0.26 * smooth(-0.2, 0.8, crown)) * (0.84 + 0.16 * smooth(0, 0.32, t))
    col[i * 4] = base.r * shade
    col[i * 4 + 1] = base.g * shade
    col[i * 4 + 2] = base.b * shade
    col[i * 4 + 3] = 1
  }
  return strand
}

function shell(parent, color, o) {
  const cols = 56,
    rows = 16,
    pos = [],
    uv = [],
    idx = []
  const front = o.front ?? 30,
    side = o.side ?? 5,
    back = o.back ?? -38
  for (let c = 0; c <= cols; c++) {
    const az = (c / cols) * 360,
      a = Math.abs(az > 180 ? az - 360 : az)
    const line = o.hairline
      ? o.hairline(az > 180 ? az - 360 : az)
      : front - (front - side) * smooth(35, 90, a) - (side - back) * smooth(88, 150, a)
    for (let r = 0; r <= rows; r++) {
      const p = hp(az, 90 - ((90 - line) * r) / rows, o.k)
      pos.push(p[0], p[1], p[2])
      uv.push((c / cols) * 4, (r / rows) * 2)
    }
  }
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const a = c * (rows + 1) + r,
        b = a + rows + 1
      idx.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  const g = computeVertexNormals({
    positions: new Float32Array(pos),
    normals: null,
    uvs: new Float32Array(uv),
    colors: null,
    indices: new Uint16Array(idx),
  })
  return part(parent, g, color, 'clay', 1)
}

const sculptViewMat = new Matrix()
Matrix.rotationQuaternion(quatFromEulerXYZ(0, 0.21, 0.205).invert(), sculptViewMat)

function fringeClump(parent, color, edges, depths, fullness, rotated = true) {
  const curves = edges.map((edge) => {
    const points = edge.map(([x, y]) => new Vector2((x - 244) / 300, (207 - y) / 300))
    const segments = []
    for (let i = 0; i + 3 < points.length; i += 3) segments.push(new CubicBezierCurve2(...points.slice(i, i + 4)))
    return segments
  })
  const cols = 24,
    rows = 26
  const sections = Array.from({ length: rows + 1 }, (_, row) => {
    const t = row / rows
    const [left, right] = curves.map((segments) => {
      const progress = t * segments.length,
        segment = Math.min(Math.floor(progress), segments.length - 1)
      return segments[segment].getPoint(progress - segment)
    })
    const depth = (1 - t) ** 2 * depths[0] + 2 * (1 - t) * t * depths[1] + t ** 2 * depths[2]
    const bulge = fullness * Math.tanh((0.625 * Vector2.distance(left, right)) / fullness)
    return { left, right, depth, bulge }
  })
  const geo = gridGeometry(cols, rows, (u, t) => {
    const { left, right, depth, bulge } = sections[Math.round(t * rows)]
    const a = TAU * u,
      across = (1 + Math.cos(a)) / 2
    const x = lerp(left.x, right.x, across),
      y = lerp(left.y, right.y, across)
    let z = depth
    if (depths[0] >= 0) {
      const skull = 1 - (x / 0.527) ** 2 - ((y - 0.025) / 0.514) ** 2
      z = Math.max(z, 0.446 * Math.sqrt(Math.max(0, skull)))
    }
    return [x, y, z + Math.sin(a) * bulge]
  })
  const sampleIdx = ((rows / 2) * (cols + 1) + cols / 4) * 3 + 2
  if (geo.normals[sampleIdx] < 0) {
    const index = geo.indices
    for (let i = 0; i < index.length; i += 3) {
      const tmp = index[i + 1]
      index[i + 1] = index[i + 2]
      index[i + 2] = tmp
    }
    computeVertexNormals(geo)
  }
  smoothRingSeam(geo, cols, rows)
  if (rotated) transformGeom(geo, sculptViewMat)
  part(parent, geo, color, 'clay', 1)
  const base = color instanceof Color ? color : hexToColor(color)
  const uv = geo.uvs,
    col = geo.colors
  const count = uv.length / 2
  for (let i = 0; i < count; i++) {
    const crown = Math.sin(TAU * uv[i * 2]),
      t = uv[i * 2 + 1]
    const shade = (0.68 + 0.32 * smooth(-0.2, 0.85, crown)) * (0.86 + 0.14 * smooth(0, 0.28, t))
    col[i * 4] = base.r * shade
    col[i * 4 + 1] = base.g * shade
    col[i * 4 + 2] = base.b * shade
    col[i * 4 + 3] = 1
  }
}

const HAIR_FRONT = new Vector3(0, 0.1, 1)

function hairCurtain(h, color, long) {
  patch(
    h,
    color,
    'clay',
    (u, v) => {
      const az = (u - 0.5) * 204
      const edge = (long ? 44 : 31) * (1 - smooth(28, 79, Math.abs(az))) - 11 * smooth(68, 102, Math.abs(az))
      return hp(az, edge + (90 - edge) * v, 1.032)
    },
    40,
    20,
  )
  const rows = long
    ? [
        [0.552, 0.012, 0.01, 13],
        [0.53, 0.19, 0.17, 16],
        [0.457, 0.36, 0.32, 24],
        [0.318, 0.482, 0.414, 37],
        [0.162, 0.538, 0.47, 56],
        [-0.034, 0.558, 0.486, 62],
        [-0.21, 0.534, 0.449, 64],
        [-0.37, 0.489, 0.401, 76],
        [-0.53, 0.473, 0.358, 90],
        [-0.65, 0.466, 0.338, 99],
        [-0.74, 0.45, 0.313, 108],
        [-0.788, 0.42, 0.296, 118],
        [-0.749, 0.4, 0.274, 124],
      ]
    : [
        [0.557, 0.008, 0.006, 13],
        [0.539, 0.166, 0.148, 15],
        [0.483, 0.31, 0.274, 22],
        [0.385, 0.435, 0.374, 32],
        [0.257, 0.515, 0.443, 45],
        [0.106, 0.557, 0.485, 54],
        [-0.051, 0.566, 0.492, 58],
        [-0.192, 0.567, 0.466, 57],
        [-0.297, 0.553, 0.417, 55],
        [-0.371, 0.512, 0.35, 53],
        [-0.405, 0.464, 0.302, 52],
        [-0.398, 0.416, 0.251, 55],
        [-0.366, 0.388, 0.223, 58],
      ]
  function point(u, v, inset = 0) {
    const step = (1 - v) * (rows.length - 1),
      k = Math.min(Math.floor(step), rows.length - 2),
      mix = step - k
    const [y, rx, rz, gap] = rows[k].map((b, i) => {
      const a = rows[Math.max(0, k - 1)][i],
        c = rows[k + 1][i],
        d = rows[Math.min(rows.length - 1, k + 2)][i]
      return b + mix * 0.5 * (c - a + mix * (2 * a - 5 * b + 4 * c - d + mix * (3 * (b - c) + d - a)))
    })
    const a = gap * RAD + u * (TAU - 2 * gap * RAD)
    const flow = long ? 0.58 * Math.sin(v * TAU + a) : 0.48 * v
    const strand = Math.cos(a * (long ? 11 : 13) + flow)
    const flute = 0.018 * smooth(0, 0.17, rx) * strand
    const hem = (long ? 0.055 : 0.016) * Math.cos(5 * a) * (1 - smooth(0, 0.42, v))
    const earRoom = long ? 0 : 0.026 * smooth(-0.36, -0.22, y) * (1 - smooth(-0.11, 0.05, y))
    const sweep = long ? 0.127 * smooth(-0.2, -0.74, y) : 0
    return [
      (rx + flute + earRoom - inset) * Math.sin(a),
      y + hem,
      (rz + flute - inset) * Math.cos(a) - 0.027 - sweep,
    ]
  }
  patch(h, color, 'clay', (u, v) => point(u, v), 88, (rows.length - 1) * 2)
  patch(h, tone(color, -0.036), 'clay', (u, v) => point(1 - u, v, 0.051), 64, rows.length - 1)
  patch(h, color, 'clay', (u, v) => point(u, 0, 0.051 * v), 88, 2)
  for (const edge of [0, 1]) {
    patch(h, tone(color, -0.015), 'clay', (u, v) => point(edge, v, (edge ? 1 - u : u) * 0.055), 2, rows.length - 1)
  }
}

function sculptedCurtain(h, color, rows, o = {}) {
  const baseHex = typeof color === 'string' ? color : hex(color)
  const capEdge = o.capEdge ?? 42
  if (o.cap !== false) {
    patch(
      h,
      baseHex,
      'clay',
      (u, v) => {
        const az = (u - 0.5) * 204
        const edge = capEdge * (1 - smooth(28, 79, Math.abs(az))) - 11 * smooth(68, 102, Math.abs(az))
        return hp(az, edge + (90 - edge) * v, o.capK ?? 1.032)
      },
      40,
      20,
    )
  }
  const freq = o.freq ?? 12
  const fluteAmp = o.flute ?? 0.016
  const flowAmp = o.flow ?? 0.5
  const hemAmp = o.hem ?? 0.025
  const hemFreq = o.hemFreq ?? 5
  const waveAmp = o.wave ?? 0
  const waveFreq = o.waveFreq ?? 2.3
  const sweepMax = o.sweep ?? 0.1
  const sweepEnd = o.sweepEnd ?? -0.74
  const thickness = o.thickness ?? 0.051
  function point(u, v, inset = 0) {
    const step = (1 - v) * (rows.length - 1),
      k = Math.min(Math.floor(step), rows.length - 2),
      mix = step - k
    const [y, rx, rz, gap] = rows[k].map((b, i) => {
      const a = rows[Math.max(0, k - 1)][i],
        c = rows[k + 1][i],
        d = rows[Math.min(rows.length - 1, k + 2)][i]
      return b + mix * 0.5 * (c - a + mix * (2 * a - 5 * b + 4 * c - d + mix * (3 * (b - c) + d - a)))
    })
    const a = gap * RAD + u * (TAU - 2 * gap * RAD)
    const flow = flowAmp * Math.sin(v * TAU + a)
    const strand = Math.cos(a * freq + flow)
    const flute = fluteAmp * smooth(0, 0.17, rx) * strand
    const wave = waveAmp * Math.sin(v * TAU * waveFreq + 0.55 * Math.cos(a * 2)) * (1 - smooth(0.55, 0.94, v))
    const hem = hemAmp * Math.cos(hemFreq * a) * (1 - smooth(0, 0.42, v))
    const sweep = sweepMax * smooth(-0.2, sweepEnd, y)
    return [
      (rx + flute + wave - inset) * Math.sin(a),
      y + hem,
      (rz + flute + wave * 0.75 - inset) * Math.cos(a) - 0.027 - sweep,
    ]
  }
  patch(h, baseHex, 'clay', (u, v) => point(u, v), 88, (rows.length - 1) * 2)
  patch(h, tone(baseHex, -0.036), 'clay', (u, v) => point(1 - u, v, thickness), 64, rows.length - 1)
  patch(h, baseHex, 'clay', (u, v) => point(u, 0, thickness * v), 88, 2)
  for (const edge of [0, 1]) {
    patch(h, tone(baseHex, -0.015), 'clay', (u, v) => point(edge, v, (edge ? 1 - u : u) * (thickness + 0.004)), 2, rows.length - 1)
  }
}

function hairBow(parent, color, x, y, z, scale = 1) {
  const bow = group(parent, x, y, z).setScale(scale)
  const bright = tone(color, 0.08)
  for (const s of [-1, 1]) {
    const loop = ball(bow, color, s * 0.095, 0.012, 0, 0.108, 0.072, 0.056)
    loop.setRotation(0.08, -s * 0.22, s * 0.24)
    const ribbon = ball(bow, color, s * 0.068, -0.105, -0.012, 0.036, 0.095, 0.024)
    ribbon.setRotation(0.18, 0, -s * 0.34)
  }
  ball(bow, bright, 0, 0, 0.026, 0.054, 0.052, 0.044)
  return bow
}

function gatheredHair(h, color) {
  const crown = gridGeometry(88, 40, (u, v) => {
    const az = 360 * u - 180,
      side = Math.abs(az)
    const edge = 37 - 48 * smooth(24, 75, side) - 29 * smooth(87, 155, side)
    const el = edge + (90 - edge) * v
    const flow = Math.cos(9 * el * RAD + 2.6 * (1 - Math.cos(az * RAD)))
    const flute = Math.sin(Math.PI * v) * smooth(29, 85, side) * flow
    return hp(az, el, 1.064 + 0.02 * flute)
  })
  smoothRingSeam(crown, 88, 40)
  part(h, crown, color, 'clay', 1)
  for (const s of [-1, 1]) {
    for (const el of [-22, 5, 32]) {
      lock(
        h,
        color,
        [
          hp(s * 73, el + 8, 1.046),
          hp(s * 99, el + 10, 1.07),
          hp(s * 130, el + 18, 1.074),
          hp(s * 163, el + 31, 1.053),
        ],
        0.088,
        0.03,
        'swept',
      )
    }
  }
}

function sweptBangs(h, color, short = false) {
  const d = short ? 18 : 0
  const sweep = (root, outside, inside, tip, depths, fullness) => {
    const edge = (control) => [root, ...control, tip]
    fringeClump(h, color, [edge(outside), edge(inside)], depths, fullness)
  }
  sweep(
    [278, 57],
    [
      [220, 32],
      [155, 98],
    ],
    [
      [291, 84],
      [227, 178],
    ],
    [151, 195 - d],
    [0.05, 0.418, 0.348],
    0.085,
  )
  sweep(
    [279, 57],
    [
      [249, 50],
      [208, 120],
    ],
    [
      [306, 63],
      [270, 159],
    ],
    [202, 181 - d],
    [0.09, 0.434, 0.4],
    0.076,
  )
  sweep(
    [279, 57],
    [
      [285, 85],
      [310, 152],
    ],
    [
      [338, 35],
      [368, 112],
    ],
    [375, 162 - d],
    [0.05, 0.355, 0.25],
    0.076,
  )
  for (const s of [-1, 1]) {
    lock(
      h,
      color,
      [hp(s * 51, 48, 1.075), hp(s * 63, 27, 1.09), hp(s * 65, 4, 1.09), hp(s * 62, short ? -13 : -20, 1.055)],
      0.076,
      0.06,
      'swept',
    )
  }
}

function hairTie(h, color, anchor, axis) {
  const band = part(h, torusGeom(0.104, 0.034, 12, 36), color, 'felt', 2)
  band.setPosition(anchor.x, anchor.y, anchor.z)
  band.quaternion = quatFromUnitVectors(FORWARD, axis)
}

function tiedTail(h, color, tie, s, high) {
  const points = high
    ? [
        [0.36, 0.42, -0.18],
        [0.53, 0.52, -0.29],
        [0.738, 0.49, -0.33],
        [0.861, 0.31, -0.33],
        [0.852, 0.105, -0.3],
        [0.786, -0.084, -0.25],
        [0.867, -0.271, -0.22],
        [0.844, -0.465, -0.19],
        [0.724, -0.53, -0.17],
        [0.639, -0.469, -0.16],
      ]
    : [
        [s * 0.475, 0.247, -0.146],
        [s * 0.592, 0.286, -0.174],
        [s * 0.703, 0.203, -0.188],
        [s * 0.758, 0.018, -0.185],
        [s * 0.71, -0.198, -0.166],
        [s * 0.774, -0.355, -0.145],
        [s * 0.767, -0.491, -0.12],
        [s * 0.657, -0.546, -0.102],
        [s * 0.611, -0.48, -0.09],
      ]
  const facing = new Vector3(high ? 0.37 : s * 0.21, 0, 1).normalize()
  lock(h, color, points, high ? 0.17 : 0.138, high ? 0.129 : 0.11, 'plume', facing)
  const sweep = points.map(([x, y, z], i) => {
    const bow = Math.sin((Math.PI * i) / (points.length - 1))
    return [x - s * 0.058 * bow, y + 0.021 * bow, z + 0.076 * bow]
  })
  lock(h, tone(color, 0.009), sweep, high ? 0.082 : 0.067, 0.065, 'plume', facing)
  const p0 = new Vector3(...points[0]),
    p1 = new Vector3(...points[1])
  const anchor = new Vector3()
  Vector3.lerp(p0, p1, 0.44, anchor)
  const axis = new Vector3()
  Vector3.subtract(p1, p0, axis)
  axis.normalize()
  const root = high ? new Vector3(0.2, 0.3, -0.16) : new Vector3(s * 0.38, 0.17, -0.1)
  const join = new Vector3()
  Vector3.subtract(anchor, root, join)
  const joinLen = join.length()
  const middle = new Vector3(root.x + join.x * 0.56, root.y + join.y * 0.56, root.z + join.z * 0.56)
  const knot = ball(h, color, middle.x, middle.y, middle.z, 0.109, joinLen * 0.6 + 0.045, 0.107)
  if (joinLen > 1e-6) {
    join.scale(1 / joinLen)
    knot.quaternion = quatFromUnitVectors(UP, join)
  }
  hairTie(h, tie, anchor, axis)
}

// A part that hangs from a point of the head and may swing there.
function hang(h, at, make) {
  const hinge = group(h, ...at)
  make(group(hinge, -at[0], -at[1], -at[2]))
  ;(h.hanging ||= []).push(hinge)
}

export const HAIR_STYLES = {
  breeze(h, color) {
    shell(h, color, {
      k: 1.056,
      hairline: (a) => 32 - 45 * smooth(22, 64, Math.abs(a)) - 50 * smooth(87, 151, Math.abs(a)),
    })
    // Two broad, swept fringes share a side part and taper at the temples.
    fringeClump(
      h,
      color,
      [
        [
          [284, 86],
          [189, 44],
          [75, 123],
          [104, 242],
        ],
        [
          [284, 86],
          [300, 166],
          [152, 177],
          [104, 242],
        ],
      ],
      [0.188, 0.387, 0.219],
      0.061,
      false,
    )
    fringeClump(
      h,
      color,
      [
        [
          [286, 88],
          [274, 112],
          [328, 216],
          [391, 227],
        ],
        [
          [286, 88],
          [368, 64],
          [402, 191],
          [391, 227],
        ],
      ],
      [0.193, 0.351, 0.191],
      0.056,
      false,
    )
    lock(
      h,
      tone(color, 0.024),
      [
        [0.15, 0.364, 0.237],
        [0.059, 0.198, 0.434],
        [-0.14, 0.078, 0.477],
        [-0.256, 0.052, 0.44],
        [-0.337, 0.085, 0.398],
      ],
      0.071,
      0.035,
      'swept',
      FORWARD,
    )
    for (const s of [-1, 1]) {
      lock(
        h,
        color,
        [
          [s * 0.406, 0.144, 0.25],
          [s * 0.452, 0.008, 0.23],
          [s * 0.435, -0.106, 0.214],
          [s * 0.462, -0.192, 0.172],
          [s * 0.453, -0.258, 0.163],
          [s * 0.421, -0.278, 0.177],
        ],
        0.036,
        0.036,
        'plume',
        FORWARD,
      )
      lock(
        h,
        color,
        [
          hp(s * 92, 44),
          hp(s * 98, 15, 1.067),
          [s * 0.458, -0.121, -0.13],
          [s * 0.399, -0.261, -0.178],
          [s * 0.329, -0.395, -0.207],
        ],
        0.128,
        0.066,
        'swept',
      )
      // Two interleaved strands cross down the length of each braid.
      const point = (t, side = 0, lift = 0) => [
        s * (0.355 + 0.198 * t + side * (0.081 - 0.046 * t)),
        -0.305 - 0.605 * t,
        -0.242 + 0.108 * t + lift * (0.071 - 0.026 * t),
      ]
      hang(h, point(0), (braid) => {
        lock(braid, color, [point(-0.14), point(0.12), point(0.55), point(1.035)], 0.108, 0.088, 'leaf', FORWARD)
        for (let i = 0; i < 7; i++) {
          const t = i / 7,
            d = i % 2 ? 1 : -1
          lock(
            braid,
            tone(color, i % 2 ? 0.016 : 0),
            [
              point(t - 0.107, d * 0.1, -0.42),
              point(t + 0.011, d, 0.32),
              point(t + 0.116, d * 0.05, 0.94),
              point(t + 0.207, -d * 0.67, 0.14),
            ],
            0.084 - 0.036 * t,
            0.074 - 0.026 * t,
            'swept',
            FORWARD,
          )
        }
        const tie = group(braid, ...point(0.988)).setRotation(0, 0, 0.198 * s)
        orb(tie, '#c3893d', 0, 0, 0, 0.076, 0.031, 0.068, 18)
        for (const d of [-1, 1]) {
          lock(
            tie,
            color,
            [
              [0, -0.008, 0],
              [0.021 * d, -0.071, 0.006],
              [0.062 * d, -0.135, 0.022],
              [0.09 * d, -0.139, 0.029],
            ],
            0.046,
            0.038,
            'swept',
            FORWARD,
          )
        }
      })
    }
  },
  fluffy(h, color, tie, extra) {
    const hairline = [
      [-180, -44],
      [-104, -33],
      [-79, -16],
      [-57, 2],
      [-40, 12],
      [-27, 23],
      [-14, 24],
      [-2, 22],
      [13, 34],
      [27, 46],
      [39, 34],
      [57, 12],
      [78, -12],
      [105, -32],
      [180, -44],
    ]
    shell(h, tone(color, -0.018), {
      k: 1.054,
      hairline: (az) => {
        const i = Math.max(
          1,
          hairline.findIndex(([angle]) => angle >= az),
        )
        const [a, h0] = hairline[i - 1],
          [b, h1] = hairline[i]
        return lerp(h0, h1, smooth(a, b, az))
      },
    })
    for (const az of [123, 153, 183, 213, 243]) {
      lock(
        h,
        tone(color, -0.017),
        [hp(az - 14, 73), hp(az, 37, 1.05), hp(az + 9, -6, 1.08), hp(az + 12, -48, 1.12)],
        0.149,
        0.067,
        'swept',
      )
    }
    const tuft = (left, right, depths, fullness, shade = 0) =>
      fringeClump(h, tone(color, shade), [left, right], depths, fullness)
    tuft(
      [
        [166, 146],
        [117, 149],
        [90, 193],
        [83, 222],
        [76, 239],
        [76, 261],
        [78, 280],
      ],
      [
        [166, 146],
        [178, 168],
        [153, 215],
        [133, 240],
        [112, 269],
        [92, 287],
        [78, 280],
      ],
      [-0.1, -0.12, -0.07],
      0.076,
      -0.026,
    )
    tuft(
      [
        [125, 187],
        [106, 223],
        [111, 265],
        [125, 292],
        [139, 321],
        [153, 341],
        [166, 345],
      ],
      [
        [125, 187],
        [157, 204],
        [179, 261],
        [183, 290],
        [187, 312],
        [180, 339],
        [166, 345],
      ],
      [-0.23, -0.26, -0.2],
      0.081,
      -0.03,
    )
    tuft(
      [
        [353, 106],
        [381, 119],
        [403, 150],
        [405, 180],
        [410, 202],
        [391, 220],
        [382, 231],
      ],
      [
        [353, 106],
        [346, 133],
        [355, 167],
        [364, 188],
        [374, 205],
        [379, 222],
        [382, 231],
      ],
      [0.02, 0.14, 0.16],
      0.066,
      -0.023,
    )
    tuft(
      [
        [170, 100],
        [114, 111],
        [88, 154],
        [77, 191],
        [67, 219],
        [56, 235],
        [48, 238],
      ],
      [
        [170, 100],
        [170, 162],
        [141, 209],
        [114, 233],
        [90, 254],
        [56, 271],
        [48, 238],
      ],
      [-0.08, -0.095, -0.06],
      0.086,
      -0.012,
    )
    tuft(
      [
        [213, 57],
        [159, 53],
        [118, 83],
        [100, 114],
        [81, 146],
        [64, 164],
        [43, 166],
      ],
      [
        [213, 57],
        [206, 98],
        [162, 145],
        [129, 172],
        [91, 204],
        [50, 207],
        [43, 166],
      ],
      [-0.08, -0.13, -0.09],
      0.091,
    )
    tuft(
      [
        [260, 55],
        [307, 31],
        [352, 58],
        [374, 91],
        [392, 118],
        [397, 131],
        [418, 137],
      ],
      [
        [260, 55],
        [274, 97],
        [324, 131],
        [351, 146],
        [381, 166],
        [412, 169],
        [418, 137],
      ],
      [-0.07, -0.075, -0.053],
      0.09,
      -0.007,
    )
    tuft(
      [
        [151, 132],
        [111, 141],
        [94, 190],
        [101, 228],
        [106, 257],
        [127, 280],
        [142, 286],
      ],
      [
        [151, 132],
        [167, 154],
        [155, 196],
        [143, 224],
        [139, 246],
        [137, 269],
        [142, 286],
      ],
      [0.1, 0.235, 0.192],
      0.072,
      -0.009,
    )
    tuft(
      [
        [233, 50],
        [173, 51],
        [118, 96],
        [100, 147],
        [91, 177],
        [89, 208],
        [74, 224],
      ],
      [
        [233, 50],
        [209, 97],
        [167, 136],
        [152, 167],
        [132, 207],
        [100, 240],
        [74, 224],
      ],
      [0.01, 0.249, 0.123],
      0.102,
    )
    tuft(
      [
        [274, 53],
        [224, 40],
        [170, 70],
        [147, 117],
        [132, 148],
        [127, 200],
        [147, 226],
      ],
      [
        [274, 53],
        [270, 94],
        [238, 137],
        [201, 166],
        [180, 190],
        [158, 218],
        [147, 226],
      ],
      [0.02, 0.422, 0.337],
      0.085,
    )
    tuft(
      [
        [283, 54],
        [292, 78],
        [293, 99],
        [306, 117],
        [325, 144],
        [352, 166],
        [375, 174],
      ],
      [
        [283, 54],
        [323, 37],
        [362, 78],
        [370, 116],
        [376, 141],
        [379, 160],
        [375, 174],
      ],
      [0.03, 0.308, 0.268],
      0.087,
      -0.004,
    )
    tuft(
      [
        [280, 52],
        [242, 50],
        [219, 93],
        [226, 131],
        [229, 151],
        [246, 175],
        [256, 183],
      ],
      [
        [280, 52],
        [305, 54],
        [315, 90],
        [303, 121],
        [296, 149],
        [270, 177],
        [256, 183],
      ],
      [0.04, 0.417, 0.404],
      0.073,
    )
    tuft(
      [
        [270, 52],
        [218, 33],
        [180, 61],
        [158, 91],
        [144, 112],
        [134, 122],
        [128, 134],
      ],
      [
        [270, 52],
        [260, 85],
        [229, 113],
        [195, 133],
        [162, 148],
        [136, 149],
        [128, 134],
      ],
      [0.09, 0.37, 0.282],
      0.088,
      0.005,
    )
    tuft(
      [
        [281, 53],
        [250, 39],
        [219, 63],
        [212, 98],
        [205, 130],
        [214, 177],
        [217, 196],
      ],
      [
        [281, 53],
        [306, 53],
        [311, 95],
        [295, 126],
        [281, 155],
        [246, 189],
        [217, 196],
      ],
      [0.085, 0.46, 0.425],
      0.092,
      0.003,
    )
    if (!['hat', 'cap', 'beret', 'beanie'].includes(extra)) {
      tuft(
        [
          [282, 55],
          [278, 22],
          [246, 13],
          [197, 18],
          [153, 22],
          [132, 9],
          [118, 6],
        ],
        [
          [282, 55],
          [259, 67],
          [213, 74],
          [178, 64],
          [143, 56],
          [112, 28],
          [118, 6],
        ],
        [-0.055, -0.018, -0.046],
        0.086,
        0.004,
      )
    }
  },
  crop(h, color) {
    shell(h, color, { k: 1.04, front: 26, side: -7, back: -31 })
    for (const az of [-143, -103, -72, 76, 110, 147, 182]) {
      lock(
        h,
        color,
        [hp(az - 35, 66, 1.035), hp(az - 12, 43, 1.075), hp(az, 19, 1.066), hp(az + 12, -5, 1.035)],
        0.093,
        0.046,
        'swept',
      )
      if (Math.abs(az) > 90)
        lock(
          h,
          color,
          [hp(az - 22, 34), hp(az - 9, 14, 1.06), hp(az, -8, 1.08), hp(az + 8, -27, 1.045)],
          0.113,
          0.048,
          'swept',
        )
    }
    sweptBangs(h, color, true)
  },
  bob(h, color) {
    hairCurtain(h, color, false)
    for (const [az, end, w] of [
      [-48, 6, 0.13],
      [-22, 8, 0.112],
      [1, 10, 0.113],
      [24, 11, 0.101],
      [46, 8, 0.115],
    ]) {
      lock(
        h,
        color,
        [hp(az * 0.33 + 12, 80), hp(az * 0.75 + 6, 57, 1.08), hp(az, 32, 1.1), hp(az, end, 1.095)],
        w,
        0.068,
        'blunt',
      )
    }
    for (const s of [-1, 1]) {
      lock(
        h,
        color,
        [
          hp(s * 38, 70, 1.05),
          hp(s * 54, 38, 1.09),
          [s * 0.494, 0.03, 0.222],
          [s * 0.514, -0.195, 0.189],
          [s * 0.485, -0.317, 0.17],
          [s * 0.416, -0.374, 0.169],
        ],
        0.091,
        0.076,
        'plume',
      )
    }
  },
  long(h, color) {
    hairCurtain(h, color, true)
    for (const s of [-1, 1]) {
      const edges = [
        [
          [244, 98],
          [236, 40],
          [199, 34],
          [166, 61],
          [124, 91],
          [109, 163],
          [65, 205],
        ],
        [
          [244, 98],
          [219, 74],
          [199, 98],
          [182, 141],
          [159, 194],
          [95, 227],
          [65, 205],
        ],
      ].map((edge) => edge.map(([x, y]) => [244 + s * (x - 244), y]))
      fringeClump(h, color, edges, [0.28, 0.37, 0.18], 0.105)
      lock(
        h,
        color,
        [
          [s * 0.39, 0.25, 0.216],
          [s * 0.492, 0.061, 0.217],
          [s * 0.453, -0.147, 0.23],
          [s * 0.472, -0.296, 0.253],
          [s * 0.49, -0.414, 0.246],
          [s * 0.456, -0.531, 0.195],
          [s * 0.399, -0.555, 0.162],
        ],
        0.104,
        0.071,
        'plume',
        HAIR_FRONT,
      )
    }
  },
  ponytail(h, color, tie, extra) {
    gatheredHair(h, color)
    const low = ['cap', 'hat', 'beret', 'beanie'].includes(extra)
    hang(h, low ? [0.212, -0.045, -0.392] : [0.226, 0.464, -0.436], (p) => {
      const tail = group(p).setRotation(0, 0.61, 0)
      if (low) tail.setPosition(0, -0.371, 0.018).setScale(0.94, 0.702, 0.94)
      tiedTail(tail, color, tie, 1, true)
    })
    sweptBangs(h, color)
  },
  bun(h, color) {
    gatheredHair(h, color)
    const bun = sphereGeom(1, 64, 28),
      pos = bun.positions
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i],
        y = pos[i + 1],
        z = pos[i + 2]
      const groove = 1 + 0.082 * Math.cos(8 * Math.atan2(x, z) + 2.8 * y) * (1 - y * y)
      pos[i] = x * 0.245 * groove
      pos[i + 1] = 0.537 + y * 0.177
      pos[i + 2] = -0.152 + z * 0.2 * groove
    }
    computeVertexNormals(bun)
    smoothRingSeam(bun, 64, 28)
    part(h, bun, color)
    for (let i = 0; i < 7; i++) {
      const points = [-0.74, -0.24, 0.27, 0.68, 0.92].map((y) => {
        const a = (i * TAU) / 7 + y * 0.55,
          r = Math.sqrt(1 - y * y)
        return [0.245 * r * Math.sin(a), 0.537 + 0.177 * y, -0.152 + 0.2 * r * Math.cos(a)]
      })
      lock(h, color, points, 0.065, 0.033, 'swept')
    }
    sweptBangs(h, color)
    for (const s of [-1, 1]) {
      lock(
        h,
        color,
        [
          [s * 0.405, 0.192, 0.192],
          [s * 0.466, 0.018, 0.194],
          [s * 0.435, -0.146, 0.217],
          [s * 0.491, -0.275, 0.22],
          [s * 0.462, -0.367, 0.241],
          [s * 0.399, -0.422, 0.246],
        ],
        0.047,
        0.043,
        'plume',
        HAIR_FRONT,
      )
    }
  },
  curly(h, color) {
    shell(h, color, { k: 1.088, front: 33, side: -7, back: -37 })
    for (const s of [-1, 1]) {
      lock(
        h,
        color,
        [
          hp(s * 42, 61),
          hp(s * 60, 42, 1.075),
          hp(s * 69, 19, 1.1),
          hp(s * 73, -2, 1.092),
          hp(s * 77, -15, 1.063),
        ],
        0.119,
        0.062,
        'swept',
      )
    }
    for (const [el, count, offset] of [
      [55, 8, 6],
      [27, 10, 15],
      [0, 10, 0],
      [-22, 9, 11],
    ]) {
      for (let i = 0; i < count; i++) {
        const az = (((i / count) * 360 + offset + 180) % 360) - 180
        if (Math.abs(az) < 116) continue
        const a = az * RAD,
          base = hp(az, el, 1.055),
          s = az > 0 ? 1 : -1
        const curve = [
          [-0.13, 0.017, -0.053],
          [-0.077, 0.054, 0.004],
          [-0.006, 0.031, 0.041],
          [0.042, -0.018, 0.06],
          [0.104, -0.039, 0.072],
          [0.137, -0.009, 0.078],
          [0.132, 0.031, 0.071],
        ]
        const points = curve.map(([side, y, out]) => [
          base[0] + s * side * Math.cos(a) + out * Math.sin(a),
          base[1] + y,
          base[2] - s * side * Math.sin(a) + out * Math.cos(a),
        ])
        lock(
          h,
          tone(color, ((i % 3) - 1) * 0.006),
          points,
          0.093,
          0.065,
          'swept',
          new Vector3(Math.sin(a), 0.15, Math.cos(a)),
        )
      }
    }
    const curl = (left, right, depth, width, shade = 0) => {
      const edges = [left, right].map((edge) => edge.map(([x, y]) => [x + 28, y - (depth[0] >= 0 ? 21 : 7)]))
      fringeClump(h, tone(color, shade), edges, depth, width)
    }
    for (const [x, y] of [
      [17, 197],
      [30, 259],
      [60, 289],
    ]) {
      curl(
        [
          [x + 100, y - 85],
          [x + 62, y - 96],
          [x + 27, y - 54],
          [x + 20, y - 17],
          [x + 17, y + 4],
          [x + 4, y + 15],
          [x, y],
        ],
        [
          [x + 100, y - 85],
          [x + 111, y - 19],
          [x + 71, y + 21],
          [x + 42, y + 34],
          [x + 12, y + 46],
          [x - 11, y + 24],
          [x, y],
        ],
        [-0.12, -0.062, -0.042],
        0.075,
        -0.017,
      )
    }
    curl(
      [
        [281, 62],
        [320, 41],
        [350, 86],
        [355, 112],
        [360, 127],
        [368, 130],
        [370, 117],
      ],
      [
        [281, 62],
        [290, 107],
        [324, 144],
        [345, 158],
        [373, 178],
        [397, 137],
        [370, 117],
      ],
      [-0.022, 0.071, 0.07],
      0.083,
      -0.01,
    )
    curl(
      [
        [333, 134],
        [359, 131],
        [367, 152],
        [371, 172],
        [373, 187],
        [383, 192],
        [386, 177],
      ],
      [
        [333, 134],
        [329, 161],
        [339, 194],
        [354, 209],
        [380, 231],
        [405, 192],
        [386, 177],
      ],
      [0.04, 0.118, 0.108],
      0.067,
      -0.018,
    )
    curl(
      [
        [123, 158],
        [80, 156],
        [69, 215],
        [77, 243],
        [83, 268],
        [104, 286],
        [118, 292],
      ],
      [
        [123, 158],
        [146, 179],
        [134, 209],
        [123, 234],
        [112, 253],
        [113, 278],
        [118, 292],
      ],
      [0.087, 0.253, 0.174],
      0.065,
      -0.019,
    )
    curl(
      [
        [339, 138],
        [329, 131],
        [320, 154],
        [324, 179],
        [325, 204],
        [337, 225],
        [341, 250],
      ],
      [
        [339, 138],
        [360, 141],
        [366, 168],
        [361, 193],
        [357, 217],
        [349, 238],
        [341, 250],
      ],
      [0.1, 0.234, 0.193],
      0.06,
      -0.016,
    )
    curl(
      [
        [206, 64],
        [155, 42],
        [105, 66],
        [83, 94],
        [61, 122],
        [47, 134],
        [45, 111],
      ],
      [
        [206, 64],
        [186, 113],
        [125, 153],
        [84, 159],
        [39, 171],
        [15, 133],
        [45, 111],
      ],
      [-0.022, 0.09, 0.01],
      0.085,
      -0.006,
    )
    curl(
      [
        [218, 67],
        [163, 49],
        [111, 83],
        [88, 124],
        [72, 157],
        [85, 227],
        [58, 211],
      ],
      [
        [218, 67],
        [216, 122],
        [150, 139],
        [131, 184],
        [116, 237],
        [49, 263],
        [58, 211],
      ],
      [0.027, 0.321, 0.16],
      0.093,
    )
    curl(
      [
        [244, 65],
        [194, 39],
        [155, 65],
        [137, 101],
        [119, 135],
        [113, 151],
        [99, 134],
      ],
      [
        [244, 65],
        [237, 107],
        [195, 142],
        [176, 164],
        [144, 206],
        [78, 170],
        [99, 134],
      ],
      [0.082, 0.397, 0.303],
      0.089,
      0.004,
    )
    curl(
      [
        [266, 83],
        [274, 55],
        [309, 57],
        [327, 83],
        [349, 114],
        [337, 170],
        [363, 168],
      ],
      [
        [266, 83],
        [251, 97],
        [258, 121],
        [264, 121],
        [291, 92],
        [294, 151],
        [304, 173],
        [320, 203],
        [362, 211],
        [363, 168],
      ],
      [0.114, 0.387, 0.283],
      0.085,
    )
    curl(
      [
        [258, 76],
        [228, 52],
        [187, 76],
        [179, 108],
        [169, 153],
        [201, 178],
        [180, 197],
      ],
      [
        [258, 76],
        [272, 97],
        [253, 103],
        [247, 103],
        [238, 124],
        [256, 190],
        [180, 197],
      ],
      [0.136, 0.449, 0.411],
      0.098,
      0.006,
    )
    curl(
      [
        [262, 73],
        [232, 40],
        [189, 36],
        [155, 49],
        [129, 64],
        [100, 67],
        [105, 42],
      ],
      [
        [262, 73],
        [241, 83],
        [199, 75],
        [168, 88],
        [125, 111],
        [61, 101],
        [105, 42],
      ],
      [-0.032, 0.059, 0.036],
      0.076,
      0.004,
    )
    curl(
      [
        [265, 79],
        [266, 36],
        [233, 11],
        [203, 13],
        [179, 12],
        [157, 25],
        [157, 39],
      ],
      [
        [265, 79],
        [244, 61],
        [230, 39],
        [203, 36],
        [182, 32],
        [164, 39],
        [157, 39],
      ],
      [-0.052, 0.006, 0.04],
      0.071,
    )
  },
  twintails(h, color, tie, extra) {
    gatheredHair(h, color)
    // Under a hat they start lower.
    const [drop, size] = ['cap', 'hat', 'beret', 'beanie'].includes(extra) ? [-0.263, 0.773] : [0, 1]
    for (const side of [-1, 1])
      hang(h, [side * 0.5, drop + 0.255 * size, -0.152], (p) =>
        tiedTail(group(p, 0, drop, 0).setScale(1, size, 1), color, tie, side, false),
      )
    sweptBangs(h, color)
  },
  doubleBun(h, color, tie, extra) {
    const isHat = ['cap', 'hat', 'beret', 'beanie'].includes(extra)
    gatheredHair(h, color)
    for (const s of [-1, 1]) {
      const bunGroup = group(h, s * (isHat ? 0.5 : 0.43), isHat ? -0.145 : 0.458, isHat ? -0.175 : -0.055)
        .setRotation(isHat ? -0.18 : 0.16, 0, -s * (isHat ? 1.18 : 0.58))
        .setScale(isHat ? 0.79 : 1)
      const orbGeo = sphereGeom(1, 48, 22),
        pos = orbGeo.positions
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i],
          y = pos[i + 1],
          z = pos[i + 2]
        const groove = 1 + 0.075 * Math.cos(7 * Math.atan2(x, z) + 2.6 * y) * (1 - y * y)
        pos[i] = x * 0.205 * groove
        pos[i + 1] = y * 0.172
        pos[i + 2] = z * 0.192 * groove
      }
      computeVertexNormals(orbGeo)
      smoothRingSeam(orbGeo, 48, 22)
      part(bunGroup, orbGeo, color)
      for (let i = 0; i < 5; i++) {
        const pts = [-0.72, -0.22, 0.28, 0.72, 0.94].map((y) => {
          const a = (i * TAU) / 5 + y * 0.62 * s,
            r = Math.sqrt(1 - y * y)
          return [0.206 * r * Math.sin(a), 0.172 * y, 0.193 * r * Math.cos(a)]
        })
        lock(bunGroup, tone(color, i % 2 ? 0.012 : -0.008), pts, 0.056, 0.028, 'swept')
      }
      const band = part(bunGroup, torusGeom(0.16, 0.036, 12, 32), tie, 'felt', 2)
      band.setPosition(0, -0.112, 0)
      band.setRotation(Math.PI / 2, 0, 0)
      ball(bunGroup, tone(tie, 0.09), s * 0.055, -0.115, 0.175, 0.052, 0.038, 0.036)
      ball(bunGroup, tie, -s * 0.03, -0.115, 0.178, 0.048, 0.034, 0.034)
    }
    // Soft full wispy arched bangs covering the hairline smoothly with gentle airy tips
    for (const [az0, az1, az2, end, w, shade] of [
      [-18, -40, -52, 6, 0.112, -0.006],
      [-10, -24, -31, 10, 0.112, 0.006],
      [0, -4, -9, 13, 0.106, 0.012],
      [6, 14, 19, 12, 0.108, 0],
      [16, 33, 42, 9, 0.112, 0.006],
      [22, 46, 56, 4, 0.106, -0.008],
    ]) {
      lock(
        h,
        tone(color, shade),
        [hp(az0, 79, 1.045), hp(az1 * 0.78, 54, 1.095), hp(az1, 30, 1.114), hp(az2, end, 1.092)],
        w,
        0.062,
        'leaf',
      )
    }
    for (const s of [-1, 1]) {
      lock(
        h,
        color,
        [
          [s * 0.405, 0.19, 0.2],
          [s * 0.462, 0.015, 0.21],
          [s * 0.435, -0.135, 0.228],
          [s * 0.468, -0.255, 0.222],
          [s * 0.418, -0.355, 0.215],
        ],
        0.046,
        0.04,
        'plume',
        HAIR_FRONT,
      )
    }
  },
  hime(h, color) {
    sculptedCurtain(
      h,
      color,
      [
        [0.554, 0.012, 0.01, 13],
        [0.532, 0.19, 0.17, 16],
        [0.462, 0.36, 0.32, 24],
        [0.326, 0.484, 0.416, 37],
        [0.168, 0.542, 0.472, 54],
        [-0.025, 0.562, 0.488, 60],
        [-0.205, 0.552, 0.46, 63],
        [-0.375, 0.525, 0.422, 72],
        [-0.54, 0.502, 0.382, 86],
        [-0.68, 0.486, 0.354, 98],
        [-0.785, 0.468, 0.335, 108],
        [-0.805, 0.448, 0.318, 114],
      ],
      { capEdge: 26, freq: 16, flute: 0.011, flow: 0.16, hem: 0.008, sweep: 0.075 },
    )
    // Full straight princess blunt bangs
    for (const [az, end, w] of [
      [-50, 9, 0.114],
      [-30, 9.5, 0.114],
      [-10, 10, 0.115],
      [10, 10, 0.115],
      [30, 9.5, 0.114],
      [50, 9, 0.114],
    ]) {
      lock(
        h,
        color,
        [hp(az * 0.3, 82, 1.04), hp(az * 0.7, 57, 1.084), hp(az, 32, 1.104), hp(az, end, 1.096)],
        w,
        0.068,
        'blunt',
      )
    }
    // Iconic square-cut cheek-length hime sidelocks
    for (const s of [-1, 1]) {
      lock(
        h,
        color,
        [
          hp(s * 46, 66, 1.055),
          hp(s * 60, 34, 1.088),
          [s * 0.476, 0.025, 0.25],
          [s * 0.478, -0.155, 0.264],
          [s * 0.466, -0.295, 0.26],
          [s * 0.446, -0.352, 0.246],
        ],
        0.112,
        0.066,
        'blunt',
        HAIR_FRONT,
      )
      lock(
        h,
        tone(color, -0.015),
        [
          hp(s * 64, 54, 1.055),
          hp(s * 76, 20, 1.082),
          [s * 0.535, -0.1, 0.09],
          [s * 0.525, -0.35, 0.04],
          [s * 0.485, -0.62, -0.02],
        ],
        0.095,
        0.056,
        'plume',
      )
    }
  },
  wolf(h, color, tie, extra) {
    const isHat = ['cap', 'hat', 'beret', 'beanie'].includes(extra)
    // Cohesive layered upper shell + sculpted back nape body (no spiky gaps under chin)
    shell(h, tone(color, -0.014), {
      k: 1.056,
      hairline: (a) => 35 - 42 * smooth(24, 72, Math.abs(a)) - 39 * smooth(80, 145, Math.abs(a)),
    })
    sculptedCurtain(
      h,
      tone(color, -0.014),
      [
        [0.44, 0.37, 0.33, 62],
        [0.24, 0.495, 0.435, 76],
        [0.02, 0.535, 0.468, 88],
        [-0.18, 0.528, 0.452, 98],
        [-0.35, 0.515, 0.422, 108],
        [-0.49, 0.525, 0.405, 118],
        [-0.57, 0.545, 0.408, 126],
      ],
      { cap: false, freq: 11, flute: 0.02, flow: 0.35, hem: 0.028, hemFreq: 7, sweep: 0.1, sweepEnd: -0.56 },
    )
    // Soft overlapping crown layers hugging the skull cleanly for a wolf-cut top
    for (let i = 0; i < 10; i++) {
      const az = -162 + i * 36
      if (Math.abs(az) < 56) continue
      lock(
        h,
        tone(color, i % 2 ? 0.01 : -0.01),
        [
          hp(az * 0.72, 78, 1.042),
          hp(az, 50, 1.088),
          hp(az + Math.sign(az) * 4, 20, 1.092),
          hp(az + Math.sign(az) * 7, -8, 1.062),
        ],
        0.122,
        0.052,
        'swept',
      )
    }
    if (!isHat) {
      lock(
        h,
        tone(color, 0.016),
        [
          [0.04, 0.515, 0.02],
          [-0.06, 0.575, 0.01],
          [-0.19, 0.595, -0.02],
          [-0.28, 0.545, -0.04],
        ],
        0.066,
        0.04,
        'leaf',
        FORWARD,
      )
    }
    // Lush overlapping feathered wolf bangs (naturally parted, soft layered tips, no flat hairline)
    for (const [az0, az1, az2, end, w, shade] of [
      [-14, -44, -55, 2, 0.114, -0.01],
      [-6, -28, -36, 7, 0.116, 0.008],
      [6, -10, -17, 10, 0.114, 0.014],
      [12, 8, 2, 6, 0.112, 0],
      [16, 26, 33, 9, 0.116, 0.008],
      [20, 44, 54, 2, 0.114, -0.01],
    ]) {
      lock(
        h,
        tone(color, shade),
        [hp(az0, 80, 1.05), hp(az1 * 0.78, 53, 1.106), hp(az1, 28, 1.118), hp(az2, end, 1.088)],
        w,
        0.058,
        'leaf',
      )
    }
    // Tapered cheek-hugging wolf sideburns & iconic outward-kicking side-nape flicks
    for (const s of [-1, 1]) {
      // Face-framing tapered cheek strand curving gently inward toward the jaw
      lock(
        h,
        color,
        [
          hp(s * 56, 44, 1.082),
          [s * 0.486, 0.055, 0.236],
          [s * 0.482, -0.125, 0.244],
          [s * 0.45, -0.268, 0.254],
          [s * 0.392, -0.352, 0.26],
        ],
        0.088,
        0.054,
        'leaf',
        HAIR_FRONT,
      )
      // Mid-side layered feather hugging behind the cheek
      lock(
        h,
        tone(color, -0.008),
        [
          hp(s * 74, 34, 1.095),
          [s * 0.538, 0.0, 0.095],
          [s * 0.542, -0.185, 0.055],
          [s * 0.576, -0.345, 0.045],
        ],
        0.096,
        0.056,
        'swept',
      )
      // Signature outward-flipped wolf collar tails peeking cleanly on left & right of neck
      lock(
        h,
        color,
        [
          hp(s * 94, 14, 1.08),
          [s * 0.548, -0.13, -0.085],
          [s * 0.525, -0.33, -0.11],
          [s * 0.575, -0.475, -0.085],
          [s * 0.65, -0.52, -0.045],
        ],
        0.104,
        0.06,
        'leaf',
        HAIR_FRONT,
      )
      lock(
        h,
        tone(color, -0.018),
        [
          hp(s * 116, 12, 1.075),
          [s * 0.495, -0.16, -0.25],
          [s * 0.475, -0.37, -0.27],
          [s * 0.535, -0.525, -0.255],
          [s * 0.605, -0.57, -0.215],
        ],
        0.105,
        0.06,
        'leaf',
      )
    }
    // Layered feathered back tips over the nape curtain (visible from side & back)
    for (const [az, drop, shade] of [
      [-146, -0.58, 0.006],
      [-165, -0.61, -0.01],
      [180, -0.62, 0.008],
      [165, -0.61, -0.01],
      [146, -0.58, 0.006],
    ]) {
      const a = az * RAD,
        sa = Math.sin(a),
        ca = Math.cos(a)
      lock(
        h,
        tone(color, shade),
        [
          hp(az, 8, 1.075),
          hp(az, -20, 1.092),
          [0.48 * sa, -0.38, 0.43 * ca - 0.04],
          [0.54 * sa, drop + 0.05, 0.49 * ca - 0.06],
          [0.575 * sa, drop, 0.535 * ca - 0.08],
        ],
        0.112,
        0.056,
        'swept',
        new Vector3(sa, 0.15, ca).normalize(),
      )
    }
  },
  halfUp(h, color, tie, extra) {
    const isHat = ['cap', 'hat', 'beret', 'beanie'].includes(extra)
    // Flowing shoulder-length lower hair curtain
    sculptedCurtain(
      h,
      color,
      [
        [0.552, 0.012, 0.01, 13],
        [0.532, 0.185, 0.165, 16],
        [0.464, 0.352, 0.312, 24],
        [0.33, 0.478, 0.412, 38],
        [0.172, 0.536, 0.468, 56],
        [-0.025, 0.554, 0.482, 62],
        [-0.195, 0.546, 0.452, 66],
        [-0.355, 0.534, 0.418, 74],
        [-0.495, 0.538, 0.39, 82],
        [-0.605, 0.515, 0.365, 92],
        [-0.635, 0.478, 0.335, 100],
      ],
      { capEdge: 44, freq: 12, flute: 0.016, flow: 0.45, hem: 0.026, sweep: 0.095, sweepEnd: -0.62 },
    )
    // Upper swept side locks gathered smoothly backward toward the half-up tie
    const tieY = isHat ? -0.02 : 0.35,
      tieZ = isHat ? -0.47 : -0.38
    for (const s of [-1, 1]) {
      for (const [el0, el1] of [
        [24, 35],
        [6, 18],
      ]) {
        lock(
          h,
          tone(color, 0.008),
          [
            hp(s * 62, el0, 1.072),
            hp(s * 96, el1, 1.092),
            hp(s * 136, isHat ? 4 : el1 + 7, 1.092),
            [s * 0.13, tieY + 0.03, tieZ + 0.06],
          ],
          0.095,
          0.044,
          'swept',
        )
      }
    }
    // Smooth sleek crown pouf + single unified ribbon bow peeking prettily over the crown
    if (!isHat) {
      const pouf = sphereGeom(1, 44, 20),
        pos = pouf.positions
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i],
          y = pos[i + 1],
          z = pos[i + 2]
        const groove = 1 + 0.055 * Math.cos(8 * Math.atan2(x, z)) * (1 - y * y)
        pos[i] = x * 0.215 * groove
        pos[i + 1] = 0.495 + y * 0.132
        pos[i + 2] = -0.225 + z * 0.185 * groove
      }
      computeVertexNormals(pouf)
      smoothRingSeam(pouf, 44, 20)
      part(h, pouf, color)
      const bow = group(h, 0, 0.465, -0.34).setRotation(0.24, Math.PI, 0)
      for (const s of [-1, 1]) {
        ball(bow, tie, s * 0.145, 0.045, 0.02, 0.135, 0.09, 0.062).setRotation(0.12, -s * 0.26, s * 0.28)
        ball(bow, tie, s * 0.088, -0.105, -0.008, 0.042, 0.115, 0.028).setRotation(0.18, 0, -s * 0.34)
      }
      ball(bow, tone(tie, 0.08), 0, 0.025, 0.036, 0.064, 0.06, 0.052)
    } else {
      hairBow(h, tie, 0, tieY + 0.01, tieZ - 0.04, 0.85).setRotation(0.15, Math.PI, 0)
    }
    const len = isHat ? 0.48 : 0.74
    hang(h, [0, tieY, tieZ], (p) => {
      for (const [ox, w, d, shade, zOff] of [
        [0, 0.155, 0.105, 0.008, 0],
        [-0.1, 0.112, 0.082, -0.008, 0.025],
        [0.1, 0.112, 0.082, -0.008, 0.025],
      ]) {
        const s = Math.sign(ox)
        lock(
          p,
          tone(color, shade),
          [
            [ox * 0.28, tieY + 0.01, tieZ - 0.01],
            [ox * 0.85, tieY - len * 0.14, tieZ - 0.14 + zOff],
            [ox * 1.22, tieY - len * 0.45, tieZ - 0.19 + zOff],
            [ox * 1.15, tieY - len * 0.78, tieZ - 0.15 + zOff],
            [ox * 0.92 + s * 0.03, tieY - len, tieZ - 0.1 + zOff],
          ],
          w,
          d,
          'plume',
          new Vector3(0, 0.12, -1).normalize(),
        )
      }
    })
    // Soft princess side-swept bangs seamlessly curving from the side part across both brows
    for (const [az0, az1, az2, endEl, w, shade] of [
      [18, -6, -34, 11, 0.118, 0.012],
      [18, -24, -50, 6, 0.114, 0],
      [17, 4, -12, 14, 0.104, 0.008],
      [15, 22, 42, 10, 0.122, 0.004],
      [17, 38, 57, 3, 0.106, -0.006],
    ]) {
      lock(
        h,
        tone(color, shade),
        [hp(az0, 80, 1.045), hp(az1, 52, 1.104), hp((az1 + az2) * 0.5, 29, 1.116), hp(az2, endEl, 1.094)],
        w,
        0.062,
        'swept',
      )
    }
    for (const s of [-1, 1]) {
      lock(
        h,
        color,
        [
          [s * 0.405, 0.19, 0.21],
          [s * 0.468, 0.01, 0.215],
          [s * 0.445, -0.15, 0.232],
          [s * 0.478, -0.285, 0.228],
          [s * 0.425, -0.395, 0.215],
        ],
        0.056,
        0.046,
        'plume',
        HAIR_FRONT,
      )
    }
  },
  wavy(h, color) {
    // Lush big-wave long curtain with pronounced horizontal ripples & flared lower volume
    sculptedCurtain(
      h,
      color,
      [
        [0.554, 0.012, 0.01, 13],
        [0.532, 0.194, 0.174, 16],
        [0.46, 0.368, 0.328, 24],
        [0.322, 0.494, 0.426, 37],
        [0.162, 0.556, 0.484, 54],
        [-0.032, 0.584, 0.502, 60],
        [-0.21, 0.578, 0.474, 62],
        [-0.37, 0.608, 0.456, 70],
        [-0.53, 0.618, 0.442, 78],
        [-0.665, 0.628, 0.424, 86],
        [-0.77, 0.602, 0.4, 94],
        [-0.815, 0.552, 0.368, 102],
      ],
      { capEdge: 48, freq: 10, flute: 0.024, flow: 0.9, wave: 0.044, waveFreq: 2.35, hem: 0.034, hemFreq: 7, sweep: 0.115 },
    )
    // Glamorous S-curved side-parted curtain bangs meeting cleanly at the parting crest
    for (const [pts, w, d, shade] of [
      [
        [hp(22, 78, 1.052), hp(4, 54, 1.124), hp(-24, 34, 1.14), hp(-46, 15, 1.12), hp(-58, -4, 1.085)],
        0.122,
        0.074,
        0.014,
      ],
      [
        [hp(20, 76, 1.048), hp(-6, 48, 1.108), hp(-30, 22, 1.115), hp(-42, 4, 1.088)],
        0.095,
        0.058,
        0,
      ],
      [
        [hp(18, 78, 1.052), hp(36, 54, 1.122), hp(51, 25, 1.128), hp(58, -4, 1.09)],
        0.118,
        0.072,
        0.008,
      ],
    ]) {
      lock(h, tone(color, shade), pts, w, d, 'swept')
    }
    // Chunky bouncy S-wave side locks cascading past the shoulders
    for (const s of [-1, 1]) {
      lock(
        h,
        color,
        [
          [s * 0.415, 0.23, 0.22],
          [s * 0.515, 0.06, 0.22],
          [s * 0.458, -0.11, 0.25],
          [s * 0.548, -0.27, 0.24],
          [s * 0.482, -0.44, 0.245],
          [s * 0.562, -0.59, 0.215],
          [s * 0.478, -0.71, 0.17],
        ],
        0.116,
        0.086,
        'plume',
        HAIR_FRONT,
      )
      lock(
        h,
        tone(color, -0.016),
        [
          [s * 0.47, 0.16, 0.07],
          [s * 0.585, -0.03, 0.06],
          [s * 0.535, -0.22, 0.085],
          [s * 0.638, -0.4, 0.045],
          [s * 0.578, -0.58, 0.02],
          [s * 0.625, -0.72, -0.03],
        ],
        0.112,
        0.082,
        'plume',
      )
    }
  },
  parted(h, color) {
    // Clean center-parted comma / curtain short hair with natural V-part hairline
    shell(h, tone(color, -0.012), {
      k: 1.064,
      hairline: (a) => {
        const s = Math.abs(a)
        return 46 - 26 * smooth(0, 38, s) - 28 * smooth(36, 86, s) - 32 * smooth(88, 148, s)
      },
    })
    // Voluminous center-parted comma bangs swooping out then curling gently inward
    for (const s of [-1, 1]) {
      lock(
        h,
        tone(color, 0.012),
        [
          hp(s * 1.5, 80, 1.065),
          hp(s * 14, 58, 1.132),
          hp(s * 30, 33, 1.142),
          hp(s * 34, 14, 1.116),
          hp(s * 24, 4, 1.08),
        ],
        0.112,
        0.07,
        'swept',
      )
      lock(
        h,
        color,
        [
          hp(s * 7, 78, 1.065),
          hp(s * 29, 51, 1.124),
          hp(s * 48, 22, 1.128),
          hp(s * 55, -2, 1.105),
          hp(s * 49, -17, 1.068),
        ],
        0.112,
        0.068,
        'swept',
      )
      // Neat tapered sideburn tucking in front of the ear
      lock(
        h,
        tone(color, -0.008),
        [hp(s * 62, 34, 1.08), hp(s * 69, 8, 1.095), hp(s * 69, -12, 1.08), hp(s * 64, -24, 1.048)],
        0.074,
        0.048,
        'leaf',
      )
    }
    // Smooth layered rounded sides and back hugging the nape
    for (const az of [-152, -124, -96, -72, 72, 96, 124, 152, 180]) {
      const s = az === 180 ? 0 : Math.sign(az)
      lock(
        h,
        color,
        [hp(az * 0.72, 78, 1.058), hp(az - s * 4, 48, 1.108), hp(az, 18, 1.108), hp(az + s * 4, -12, 1.064)],
        0.114,
        0.054,
        'swept',
      )
      if (Math.abs(az) >= 96) {
        lock(
          h,
          tone(color, -0.014),
          [hp(az - s * 4, 24, 1.065), hp(az, -4, 1.095), hp(az, -28, 1.078), hp(az, -44, 1.038)],
          0.118,
          0.052,
          'swept',
        )
      }
    }
  },
}

function addSunglasses(g) {
  const frame = '#fff3d6',
    lensCol = '#254a57',
    shine = '#a4e8f5',
    z = surfaceZ(EYE_X, EYE_Y) + 0.056
  for (const s of [-1, 1]) {
    const rim = part(g, torusGeom(0.142, 0.02, 8, 36), frame)
    rim.setPosition(s * EYE_X, EYE_Y, z)
    rim.rotation.y = s * 0.25
    const glass = ball(g, lensCol, s * EYE_X, EYE_Y, z - 0.002, 0.136, 0.136, 0.018)
    glass.rotation.y = s * 0.25
    ball(g, shine, s * EYE_X - 0.04, EYE_Y + 0.044, z + 0.016, 0.044, 0.015, 0.008).rotation.z = 0.65
    tube(g, frame, [s * 0.365, EYE_Y, z - 0.03], [s * 0.47, -0.065, 0.03], 0.013, 0.011)
  }
  tube(g, frame, [-0.1, EYE_Y + 0.02, z + 0.034], [0.1, EYE_Y + 0.02, z + 0.034], 0.013, 0.013)
}

function sakuraHairPin(g) {
  // Twin delicate spring sakura blossoms pinned on the side of the hair.
  const cluster = new GeomNode().setPosition(0.428, 0.165, 0.362).setRotation(-0.18, 0.52, -0.22)
  g.add(cluster)
  for (const [ox, oy, oz, scale, col] of [
    [0, 0, 0, 1, '#ffb8cf'],
    [-0.125, -0.075, 0.032, 0.72, '#ffdbe8'],
  ]) {
    const fl = group(cluster, ox, oy, oz).setScale(scale)
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      ball(fl, col, 0.078 * Math.sin(a), 0.078 * Math.cos(a), 0, 0.046, 0.074, 0.024).rotation.z = -a
    }
    ball(fl, '#ffcf54', 0, 0, 0.025, 0.042, 0.042, 0.028)
  }
  ball(cluster, '#6bb362', 0.088, 0.095, -0.008, 0.044, 0.095, 0.02).rotation.z = -0.58
}

function autumnBeret(p) {
  // Tilted warm woolen beret with top stem & maple leaf pin.
  const hat = group(p, -0.04, 0.36, -0.03).setRotation(-0.14, 0, 0.24).setScale(1.02, 1, 1.02)
  const wool = '#b94e36',
    band = '#7b3123'
  lathe(
    hat,
    wool,
    0,
    0,
    0,
    [
      [0.49, -0.02],
      [0.57, 0.03],
      [0.64, 0.11],
      [0.62, 0.19],
      [0.48, 0.26],
      [0.24, 0.295],
      [0, 0.305],
    ],
    44,
  )
  lathe(
    hat,
    band,
    0,
    0,
    0,
    [
      [0.47, -0.045],
      [0.505, -0.038],
      [0.515, 0.015],
      [0.49, 0.02],
    ],
    40,
  )
  // Cute beret stem on top
  tube(hat, band, [0, 0.295, 0], [0.035, 0.375, -0.02], 0.024, 0.016)
  // Tiny autumn maple badge on the side
  const pin = group(hat, 0.42, 0.06, 0.36).setRotation(-0.1, 0.72, -0.2)
  for (const [a, len] of [
    [0, 0.075],
    [-0.75, 0.058],
    [0.75, 0.058],
  ])
    ball(pin, '#f6a83a', Math.sin(a) * len * 0.55, Math.cos(a) * len * 0.55, 0, 0.028, len, 0.016).rotation.z = -a
  ball(pin, '#ffe28a', 0, 0.01, 0.016, 0.022)
}

function winterBeanie(p) {
  // Ribbed winter knit beanie with thick folded brim and big fluffy pom-pom.
  const hat = group(p, 0, 0.235, -0.025).setRotation(-0.08, 0, 0.02).setScale(1.01, 1, 0.96)
  const knit = '#d64b5a',
    cuff = '#f6f8fc',
    stripe = '#ffe3a8'
  lathe(
    hat,
    knit,
    0,
    0,
    0,
    [
      [0.51, 0.02],
      [0.575, 0.08],
      [0.57, 0.17],
      [0.5, 0.29],
      [0.36, 0.39],
      [0.18, 0.455],
      [0, 0.472],
    ],
    44,
  )
  // Nordic accent band
  lathe(
    hat,
    stripe,
    0,
    0,
    0,
    [
      [0.578, 0.115],
      [0.578, 0.155],
    ],
    44,
  )
  // Ribbed folded knit cuff brim
  lathe(
    hat,
    cuff,
    0,
    0,
    0,
    [
      [0.505, -0.028],
      [0.585, -0.018],
      [0.608, 0.04],
      [0.595, 0.105],
      [0.555, 0.118],
    ],
    44,
  )
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16
    ball(hat, '#e6ecf5', 0.596 * Math.sin(a), 0.045, 0.596 * Math.cos(a), 0.022, 0.068, 0.022).rotation.y = a
  }
  // Big fluffy pom-pom on top
  ball(hat, '#ffffff', 0, 0.535, -0.02, 0.142, 0.134, 0.142)
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    ball(hat, '#f4f8ff', 0.088 * Math.sin(a), 0.535 + (i % 2 ? 0.04 : -0.03), -0.02 + 0.088 * Math.cos(a), 0.058, 0.056, 0.058)
  }
}

function addGlasses(g) {
  const brass = '#b08d57',
    z = surfaceZ(EYE_X, EYE_Y) + 0.052
  for (const s of [-1, 1]) {
    const lens = part(g, torusGeom(0.134, 0.009, 8, 36), brass)
    lens.setPosition(s * EYE_X, EYE_Y, z)
    lens.rotation.y = s * 0.25
    tube(g, brass, [s * 0.359, EYE_Y, z - 0.032], [s * 0.47, -0.07, 0.03], 0.008, 0.008)
  }
  tube(g, brass, [-0.104, -0.127, z + 0.032], [0.104, -0.127, z + 0.032], 0.008, 0.008)
}

function pointedNose(g, skin) {
  patch(
    g,
    noseColor(skin),
    'clay',
    (u, v) => {
      const t = 1 - v,
        across = 2 * u - 1
      const x = across * (0.001 + 0.041 * t) + 0.004 * t
      const y = -0.154 - 0.086 * t + 0.005 * across ** 2 * t
      const depth = 0.043 * t * (1 - smooth(0.8, 1, t))
      const ridge = 1 - Math.sqrt((across * across + 0.012) / 1.012)
      return [x, y, surfaceZ(x, y) - 0.001 + depth * ridge]
    },
    18,
    20,
  )
}

// Shared by the lining and the brim so the curve is identical at the temples.
const capRise = (a) => 0.089 * Math.cos(a) - 0.089 * Math.sin(a) ** 2

export function coiffure(g, look, tie, extra) {
  const hair = new GeomNode()
  const color = hex(tone(look.hairColor, -0.013, -0.045, -0.006))
  ;(HAIR_STYLES[look.hair] || HAIR_STYLES.breeze)(hair, color, tie, extra)
  if (!['cap', 'hat', 'beret', 'beanie'].includes(extra)) {
    g.add(hair)
    return { under: hair, hinges: hair.hanging || [] }
  }
  // Fit the crown beneath the hat's lining. Do this in head space after
  // rotating individual locks, so loose curls cannot poke through the dome.
  const pieces = [],
    hanging = hair.hanging || []
  hair.children = hair.children.filter((node) => !hanging.includes(node))
  hair.collect(null, pieces)
  g.add(...hanging)
  const low = extra === 'cap' || extra === 'beanie'
  for (const { geom, material } of pieces) {
    const pos = geom.positions
    for (let i = 0; i < pos.length; i += 3) {
      const y = pos[i + 1]
      if (y < -0.04) continue
      const x = pos[i],
        z = (pos[i + 2] + 0.024) / 0.93
      const band = low ? 0.219 + capRise(Math.atan2(x, z)) + 0.026 * x + 0.036 * z : 0.371
      const k = smooth(-0.134, -0.04, y - band)
      if (!k) continue
      const fit = Math.min(1, (low ? 0.528 : 0.438) / Math.hypot(x, z))
      const factor = lerp(1, fit, k)
      pos[i] *= factor
      pos[i + 2] = (pos[i + 2] + 0.024) * factor - 0.024
      pos[i + 1] = Math.min(y, low ? 0.324 : 0.449)
    }
    g.add(new GeomNode(geom, material))
  }
  return { under: g, hinges: hanging }
}

function buildHead(g, look, palette, extra) {
  const skin = look.skin
  const covered = ['long', 'bob', 'hime', 'wavy'].includes(look.hair)
  for (const side of [-1, 1]) {
    const ear = group(g, side * (covered ? 0.423 : 0.462), -0.223, 0.099)
    ear.setRotation(0, side * 0.51, -side * 0.41)
    if (covered) ear.setScale(0.72)
    ball(ear, skin, 0, 0, 0, 0.093, 0.123, 0.061)
    ball(ear, tone(skin, -0.052, 0.04, -0.022), 0.007 * side, 0, 0.042, 0.059, 0.082, 0.021)
  }
  const nz = surfaceZ(0, -0.221),
    nc = noseColor(skin)
  if (look.nose === 'pointed') pointedNose(g, skin)
  else if (look.nose === 'upturned') {
    const m = part(g, coneGeom(0.033, 0.065, 24), nc)
    m.rotation.x = 0.97
    m.setPosition(0, -0.215, nz + 0.017)
  } else if (look.nose === 'round') ball(g, nc, 0, -0.221, nz + 0.002, 0.024, 0.018, 0.021)
  else if (look.nose === 'wide') ball(g, nc, 0, -0.219, nz + 0.003, 0.044, 0.023, 0.024)
  else ball(g, tone(skin, -0.024, 0.016), 0, -0.221, nz, 0.009, 0.006, 0.006)
  const hanging = coiffure(g, look, palette.accent, extra)
  if (extra === 'glasses') addGlasses(g)
  if (extra === 'sunglasses') addSunglasses(g)
  if (extra === 'flower') hairFlower(g)
  if (extra === 'sakuraPin') sakuraHairPin(g)
  return hanging
}

function hairFlower(g) {
  const flower = new GeomNode().setPosition(0.433, 0.142, 0.371).setRotation(-0.22, 0.52, -0.29)
  g.add(flower)
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7
    ball(flower, '#fff9de', 0.093 * Math.sin(a), 0.093 * Math.cos(a), 0, 0.047, 0.082, 0.029).rotation.z = -a
  }
  ball(flower, '#ffbc30', 0, 0, 0.032, 0.066, 0.066, 0.045)
  ball(flower, '#83bc4a', 0.085, 0.136, 0, 0.059, 0.123, 0.027).rotation.z = -0.32
}
function bakerCap(p) {
  const cap = group(p, 0, 0.219, -0.023).setRotation(-0.036, 0, 0.026).setScale(1, 1, 0.93)
  const linen = '#ffe7b0',
    trim = '#ce995b'
  // Bow the band and the peak together from temple to temple.
  function crown(color, profile) {
    const { geom } = lathe(cap, color, 0, 0, 0, profile, 64)
    const pos = geom.positions
    for (let j = 1; j < pos.length; j += 3) {
      const i = Math.floor(j / 3 / profile.length)
      pos[j] += capRise((i * TAU) / 64) * (1 - smooth(0.04, 0.366, pos[j]))
    }
  }
  crown(linen, [
    [0.462, -0.011],
    [0.541, -0.009],
    [0.576, 0.017],
    [0.588, 0.062],
    [0.593, 0.112],
    [0.562, 0.186],
    [0.473, 0.267],
    [0.351, 0.33],
    [0.221, 0.37],
    [0.105, 0.389],
    [0, 0.394],
  ])
  crown(trim, [
    [0.525, -0.014],
    [0.555, -0.008],
    [0.58, 0.019],
    [0.591, 0.071],
    [0.583, 0.077],
  ])
  const brim = [
    [0.478, -0.015],
    [0.604, -0.043],
    [0.664, -0.063],
    [0.679, -0.052],
    [0.682, -0.029],
    [0.669, -0.008],
    [0.632, 0.025],
    [0.596, 0.051],
    [0.55, 0.063],
  ]
  patch(
    cap,
    '#ffefc6',
    'clay',
    (u, v) => {
      const a = (u - 0.5) * 2.76
      const [r, height] = brim[Math.round(v * (brim.length - 1))]
      const taper = 1 - smooth(0.87, 1.38, Math.abs(a))
      const radius = 0.57 + (r - 0.57) * taper
      return [
        Math.sin(a) * radius,
        capRise(a) + (height - 0.013) * taper + 0.044 * (1 - taper),
        Math.cos(a) * radius,
      ]
    },
    48,
    brim.length - 1,
  )
  for (let i = 0; i < 3; i++) {
    const a = 0.278 + i * 0.065
    const stitch = group(cap).setRotation(0, a, 0)
    box(stitch, '#daab6f', 0, capRise(a) + 0.051, 0.594, 0.021, 0.057, 0.016, 0.007).setRotation(-0.12, 0, 0.415)
  }
  orb(cap, trim, 0, 0.392, 0, 0.056, 0.019, 0.056)
}

export function makeFace(engine, mount, look) {
  // Scale the complete skull, hairstyle and accessories together so the fringe,
  // nose and glasses keep their contact points on the deeper face.
  const fit = [1, 0.995, 1.111]
  const parent = new GeomNode().setScale(...fit)
  mount.add(parent)
  const { canvas } = canvas2d(512)
  paintFace(canvas, look, look.extra, false)
  const face = surface(engine, canvas)
  parent.add(new GeomNode(getHeadGeom(), face))
  const { under, hinges } = buildHead(parent, look, { accent: '#ea5b3d' }, look.extra)
  if (look.extra === 'cap') bakerCap(parent)
  if (look.extra === 'beret') autumnBeret(parent)
  if (look.extra === 'beanie') winterBeanie(parent)
  if (look.extra === 'bow') {
    for (const s of [-1, 1])
      ball(parent, '#e44338', s * 0.116, 0.506, 0.18, 0.156, 0.114, 0.091).rotation.z = s * 0.36
    ball(parent, '#ff7459', 0, 0.495, 0.238, 0.075, 0.071, 0.065)
  }
  let blink = false
  function update(on) {
    if (blink === on) return
    blink = on
    paintFace(canvas, look, look.extra, blink)
    face.baseTexture.setImageSource(canvas, 0, true)
    face.baseTexture.generateMipmaps()
  }
  // Takes the braids and tails off the head, for a model that swings them.
  update.unpin = () => {
    under.children = under.children.filter((node) => !hinges.includes(node))
    return hinges.map((hinge) => {
      const { x, y, z } = hinge.position
      hinge.setPosition(0, 0, 0)
      return { at: [x * fit[0], y * fit[1], z * fit[2]], node: new GeomNode().setScale(...fit).add(hinge) }
    })
  }
  update.dispose = () => {
    const tex = face.baseTexture
    face.destroy()
    tex.destroy()
  }
  return update
}
