// Adapted from moyao/src/galacean/geometry.js for the island meshes.
import {
  AmbientLight,
  DiffuseMode,
  DirectLight,
  MeshTopology,
  ModelMesh,
  ShadowCascadesMode,
  ShadowResolution,
  ShadowType,
  Texture2D,
  TextureFilterMode,
  TextureFormat,
  TextureUtils,
  TextureWrapMode,
} from '@galacean/engine-core'
import {
  Color,
  Matrix,
  Quaternion,
  SphericalHarmonics3,
  Vector2,
  Vector3,
} from '@galacean/engine-math'

export const TAU = Math.PI * 2
export const RAD = Math.PI / 180
export const DEG = 180 / Math.PI
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// ---------- Color (sRGB hex <-> Linear Galacean Color) ----------
export function parseHexSRGB(input) {
  if (typeof input === 'number') {
    return [((input >> 16) & 255) / 255, ((input >> 8) & 255) / 255, (input & 255) / 255]
  }
  if (typeof input === 'string') {
    const s = input.startsWith('#') ? input.slice(1) : input
    const full = s.length === 3 ? s[0] + s[0] + s[1] + s[1] + s[2] + s[2] : s
    const n = parseInt(full, 16)
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
  }
  return [1, 1, 1]
}

export function hexToColor(input, alpha = 1) {
  if (input instanceof Color) return new Color(input.r, input.g, input.b, alpha)
  const [r, g, b] = parseHexSRGB(input)
  return new Color(Color.sRGBToLinearSpace(r), Color.sRGBToLinearSpace(g), Color.sRGBToLinearSpace(b), alpha)
}

export function setColorHex(out, input, scale = 1, alpha = out.a) {
  const [r, g, b] = parseHexSRGB(input)
  out.set(
    Color.sRGBToLinearSpace(r) * scale,
    Color.sRGBToLinearSpace(g) * scale,
    Color.sRGBToLinearSpace(b) * scale,
    alpha,
  )
  return out
}

export function colorToHex(c) {
  const toByte = (v) => clamp(Math.round(Color.linearToSRGBSpace(clamp(v, 0, 1)) * 255), 0, 255)
  const n = (toByte(c.r) << 16) | (toByte(c.g) << 8) | toByte(c.b)
  return '#' + n.toString(16).padStart(6, '0')
}

export function hexToHsl(input) {
  const [r, g, b] = parseHexSRGB(input)
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b)
  let h = 0,
    s = 0
  const l = (min + max) / 2
  if (min !== max) {
    const d = max - min
    s = l <= 0.5 ? d / (max + min) : d / (2 - max - min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  return { h, s, l }
}

function hue2rgb(p, q, t) {
  if (t < 0) t += 1
  if (t > 1) t -= 1
  if (t < 1 / 6) return p + (q - p) * 6 * t
  if (t < 1 / 2) return q
  if (t < 2 / 3) return p + (q - p) * 6 * (2 / 3 - t)
  return p
}

export function hslToColor(h, s, l) {
  h = ((h % 1) + 1) % 1
  s = clamp(s, 0, 1)
  l = clamp(l, 0, 1)
  let r, g, b
  if (s === 0) {
    r = g = b = l
  } else {
    const q = l <= 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    r = hue2rgb(p, q, h + 1 / 3)
    g = hue2rgb(p, q, h)
    b = hue2rgb(p, q, h - 1 / 3)
  }
  return new Color(Color.sRGBToLinearSpace(r), Color.sRGBToLinearSpace(g), Color.sRGBToLinearSpace(b), 1)
}

export function tintHex(hex, amount) {
  const a = hexToColor(hex)
  const b = hexToColor(amount >= 0 ? '#fff6e2' : '#1b1512')
  const t = Math.min(1, Math.abs(amount))
  Color.lerp(a, b, t, a)
  return colorToHex(a)
}

// ---------- Transforms & Projection ----------
export function quatFromEulerXYZ(rx, ry, rz, out = new Quaternion()) {
  const c1 = Math.cos(rx / 2),
    s1 = Math.sin(rx / 2)
  const c2 = Math.cos(ry / 2),
    s2 = Math.sin(ry / 2)
  const c3 = Math.cos(rz / 2),
    s3 = Math.sin(rz / 2)
  out.set(
    s1 * c2 * c3 + c1 * s2 * s3,
    c1 * s2 * c3 - s1 * c2 * s3,
    c1 * c2 * s3 + s1 * s2 * c3,
    c1 * c2 * c3 - s1 * s2 * s3,
  )
  return out
}

export function quatFromUnitVectors(from, to, out = new Quaternion()) {
  let r = from.x * to.x + from.y * to.y + from.z * to.z + 1
  if (r < 1e-6) {
    r = 0
    if (Math.abs(from.x) > Math.abs(from.z)) out.set(-from.y, from.x, 0, 0)
    else out.set(0, -from.z, from.y, 0)
  } else {
    out.set(from.y * to.z - from.z * to.y, from.z * to.x - from.x * to.z, from.x * to.y - from.y * to.x, r)
  }
  return out.normalize()
}

// ---------- Curves ----------
class CubicPoly {
  constructor() {
    this.c0 = this.c1 = this.c2 = this.c3 = 0
  }
  init(x0, x1, t0, t1) {
    this.c0 = x0
    this.c1 = t0
    this.c2 = -3 * x0 + 3 * x1 - 2 * t0 - t1
    this.c3 = 2 * x0 - 2 * x1 + t0 + t1
  }
  initCatmullRom(x0, x1, x2, x3, tension) {
    this.init(x1, x2, tension * (x2 - x0), tension * (x3 - x1))
  }
  initNonuniformCatmullRom(x0, x1, x2, x3, dt0, dt1, dt2) {
    let t1 = (x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1
    let t2 = (x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2
    t1 *= dt1
    t2 *= dt1
    this.init(x1, x2, t1, t2)
  }
  calc(t) {
    const t2 = t * t
    return this.c0 + this.c1 * t + this.c2 * t2 + this.c3 * t2 * t
  }
}

export class CatmullRomCurve3 {
  constructor(points, closed = false, curveType = 'centripetal', tension = 0.5) {
    this.points = points.map((p) => (p instanceof Vector3 ? p.clone() : new Vector3(p[0], p[1], p[2])))
    this.closed = closed
    this.curveType = curveType
    this.tension = tension
    this._lengths = null
  }
  getPoint(t, out = new Vector3()) {
    const pts = this.points
    const l = pts.length
    const p = (l - (this.closed ? 0 : 1)) * t
    let intPoint = Math.floor(p)
    let weight = p - intPoint
    if (this.closed) {
      intPoint += intPoint > 0 ? 0 : (Math.floor(Math.abs(intPoint) / l) + 1) * l
    } else if (weight === 0 && intPoint === l - 1) {
      intPoint = l - 2
      weight = 1
    }
    let p0, p3
    if (this.closed || intPoint > 0) p0 = pts[(intPoint - 1) % l]
    else p0 = new Vector3(2 * pts[0].x - pts[1].x, 2 * pts[0].y - pts[1].y, 2 * pts[0].z - pts[1].z)
    const p1 = pts[intPoint % l]
    const p2 = pts[(intPoint + 1) % l]
    if (this.closed || intPoint + 2 < l) p3 = pts[(intPoint + 2) % l]
    else
      p3 = new Vector3(
        2 * pts[l - 1].x - pts[l - 2].x,
        2 * pts[l - 1].y - pts[l - 2].y,
        2 * pts[l - 1].z - pts[l - 2].z,
      )

    const px = new CubicPoly(),
      py = new CubicPoly(),
      pz = new CubicPoly()
    if (this.curveType === 'centripetal' || this.curveType === 'chordal') {
      const pow = this.curveType === 'chordal' ? 0.5 : 0.25
      let dt0 = Math.pow(Vector3.distanceSquared(p0, p1), pow)
      let dt1 = Math.pow(Vector3.distanceSquared(p1, p2), pow)
      let dt2 = Math.pow(Vector3.distanceSquared(p2, p3), pow)
      if (dt1 < 1e-4) dt1 = 1
      if (dt0 < 1e-4) dt0 = dt1
      if (dt2 < 1e-4) dt2 = dt1
      px.initNonuniformCatmullRom(p0.x, p1.x, p2.x, p3.x, dt0, dt1, dt2)
      py.initNonuniformCatmullRom(p0.y, p1.y, p2.y, p3.y, dt0, dt1, dt2)
      pz.initNonuniformCatmullRom(p0.z, p1.z, p2.z, p3.z, dt0, dt1, dt2)
    } else {
      px.initCatmullRom(p0.x, p1.x, p2.x, p3.x, this.tension)
      py.initCatmullRom(p0.y, p1.y, p2.y, p3.y, this.tension)
      pz.initCatmullRom(p0.z, p1.z, p2.z, p3.z, this.tension)
    }
    out.set(px.calc(weight), py.calc(weight), pz.calc(weight))
    return out
  }
  getTangent(t, out = new Vector3()) {
    const delta = 0.0001
    const t1 = Math.max(0, t - delta)
    const t2 = Math.min(1, t + delta)
    const a = this.getPoint(t1)
    const b = this.getPoint(t2)
    Vector3.subtract(b, a, out)
    return out.normalize()
  }
  _getLengths(divisions = 200) {
    if (this._lengths) return this._lengths
    const cache = [0]
    let sum = 0
    let last = this.getPoint(0)
    for (let p = 1; p <= divisions; p++) {
      const cur = this.getPoint(p / divisions)
      sum += Vector3.distance(cur, last)
      cache.push(sum)
      last = cur
    }
    this._lengths = cache
    return cache
  }
  _uToT(u) {
    const arc = this._getLengths()
    const il = arc.length
    const target = u * arc[il - 1]
    let low = 0,
      high = il - 1
    while (low <= high) {
      const i = Math.floor(low + (high - low) / 2)
      const cmp = arc[i] - target
      if (cmp < 0) low = i + 1
      else if (cmp > 0) high = i - 1
      else {
        high = i
        break
      }
    }
    let i = high
    if (arc[i] === target) return i / (il - 1)
    const before = arc[i],
      after = arc[i + 1]
    const frac = (target - before) / (after - before || 1)
    return (i + frac) / (il - 1)
  }
  getPointAt(u, out = new Vector3()) {
    return this.getPoint(this._uToT(u), out)
  }
  getTangentAt(u, out = new Vector3()) {
    return this.getTangent(this._uToT(u), out)
  }
}

// ---------- CPU Geometry Utilities ----------
export function cloneGeom(g) {
  return {
    positions: new Float32Array(g.positions),
    normals: g.normals ? new Float32Array(g.normals) : null,
    uvs: g.uvs ? new Float32Array(g.uvs) : null,
    colors: g.colors ? new Float32Array(g.colors) : null,
    indices: g.indices ? new g.indices.constructor(g.indices) : null,
  }
}

export function computeVertexNormals(g) {
  const pos = g.positions
  const n = new Float32Array(pos.length)
  const idx = g.indices
  const addTri = (ia, ib, ic) => {
    const ax = pos[ia * 3],
      ay = pos[ia * 3 + 1],
      az = pos[ia * 3 + 2]
    const bx = pos[ib * 3],
      by = pos[ib * 3 + 1],
      bz = pos[ib * 3 + 2]
    const cx = pos[ic * 3],
      cy = pos[ic * 3 + 1],
      cz = pos[ic * 3 + 2]
    const abx = bx - ax,
      aby = by - ay,
      abz = bz - az
    const acx = cx - ax,
      acy = cy - ay,
      acz = cz - az
    const nx = aby * acz - abz * acy
    const ny = abz * acx - abx * acz
    const nz = abx * acy - aby * acx
    n[ia * 3] += nx
    n[ia * 3 + 1] += ny
    n[ia * 3 + 2] += nz
    n[ib * 3] += nx
    n[ib * 3 + 1] += ny
    n[ib * 3 + 2] += nz
    n[ic * 3] += nx
    n[ic * 3 + 1] += ny
    n[ic * 3 + 2] += nz
  }
  if (idx) {
    for (let i = 0; i < idx.length; i += 3) addTri(idx[i], idx[i + 1], idx[i + 2])
  } else {
    const count = pos.length / 3
    for (let i = 0; i < count; i += 3) addTri(i, i + 1, i + 2)
  }
  for (let i = 0; i < n.length; i += 3) {
    const len = Math.hypot(n[i], n[i + 1], n[i + 2])
    if (len > 1e-12) {
      n[i] /= len
      n[i + 1] /= len
      n[i + 2] /= len
    } else {
      n[i] = 0
      n[i + 1] = 1
      n[i + 2] = 0
    }
  }
  g.normals = n
  return g
}

export function smoothRingSeam(g, cols, rows) {
  const n = g.normals
  for (let j = 0; j <= rows; j++) {
    const first = j * (cols + 1) * 3
    const last = (j * (cols + 1) + cols) * 3
    let nx = n[first] + n[last]
    let ny = n[first + 1] + n[last + 1]
    let nz = n[first + 2] + n[last + 2]
    const len = Math.hypot(nx, ny, nz) || 1
    nx /= len
    ny /= len
    nz /= len
    n[first] = n[last] = nx
    n[first + 1] = n[last + 1] = ny
    n[first + 2] = n[last + 2] = nz
  }
  return g
}

export function scaleGeomUv(g, factor) {
  if (!g.uvs || factor === 1) return g
  const uv = g.uvs
  for (let i = 0; i < uv.length; i++) uv[i] *= factor
  return g
}

export function paintGeom(g, color) {
  const c = color instanceof Color ? color : hexToColor(color)
  const count = g.positions.length / 3
  const data = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    data[i * 4] = c.r
    data[i * 4 + 1] = c.g
    data[i * 4 + 2] = c.b
    data[i * 4 + 3] = 1
  }
  g.colors = data
  return g
}

export function transformGeom(g, mat) {
  const e = mat.elements
  const pos = g.positions
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2]
    pos[i] = e[0] * x + e[4] * y + e[8] * z + e[12]
    pos[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
    pos[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
  }
  // Inverse-transpose upper 3x3 for normals
  const a00 = e[0],
    a01 = e[4],
    a02 = e[8]
  const a10 = e[1],
    a11 = e[5],
    a12 = e[9]
  const a20 = e[2],
    a21 = e[6],
    a22 = e[10]
  const c00 = a11 * a22 - a12 * a21
  const c01 = a12 * a20 - a10 * a22
  const c02 = a10 * a21 - a11 * a20
  const det = a00 * c00 + a01 * c01 + a02 * c02
  if (g.normals && Math.abs(det) > 1e-12) {
    const invDet = 1 / det
    const n00 = c00 * invDet,
      n01 = c01 * invDet,
      n02 = c02 * invDet
    const n10 = (a02 * a21 - a01 * a22) * invDet
    const n11 = (a00 * a22 - a02 * a20) * invDet
    const n12 = (a01 * a20 - a00 * a21) * invDet
    const n20 = (a01 * a12 - a02 * a11) * invDet
    const n21 = (a02 * a10 - a00 * a12) * invDet
    const n22 = (a00 * a11 - a01 * a10) * invDet
    const nor = g.normals
    for (let i = 0; i < nor.length; i += 3) {
      const x = nor[i],
        y = nor[i + 1],
        z = nor[i + 2]
      let nx = n00 * x + n01 * y + n02 * z
      let ny = n10 * x + n11 * y + n12 * z
      let nz = n20 * x + n21 * y + n22 * z
      const len = Math.hypot(nx, ny, nz) || 1
      nor[i] = nx / len
      nor[i + 1] = ny / len
      nor[i + 2] = nz / len
    }
  }
  if (det < 0) {
    if (g.indices) {
      for (let i = 0; i < g.indices.length; i += 3) {
        const tmp = g.indices[i + 1]
        g.indices[i + 1] = g.indices[i + 2]
        g.indices[i + 2] = tmp
      }
    } else {
      const swap = (arr, stride, i1, i2) => {
        for (let k = 0; k < stride; k++) {
          const t = arr[i1 * stride + k]
          arr[i1 * stride + k] = arr[i2 * stride + k]
          arr[i2 * stride + k] = t
        }
      }
      const count = pos.length / 3
      for (let i = 0; i < count; i += 3) {
        swap(pos, 3, i + 1, i + 2)
        if (g.normals) swap(g.normals, 3, i + 1, i + 2)
        if (g.uvs) swap(g.uvs, 2, i + 1, i + 2)
        if (g.colors) swap(g.colors, 4, i + 1, i + 2)
      }
    }
  }
  return g
}

export function computeBounds(g) {
  const pos = g.positions
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2]
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
    if (z < minZ) minZ = z
    if (z > maxZ) maxZ = z
  }
  if (!isFinite(minX)) return { min: new Vector3(0, 0, 0), max: new Vector3(0, 0, 0) }
  return { min: new Vector3(minX, minY, minZ), max: new Vector3(maxX, maxY, maxZ) }
}

// ---------- Procedural Primitive Builders ----------
export function boxGeom(w = 1, h = 1, d = 1) {
  const hw = w / 2,
    hh = h / 2,
    hd = d / 2
  const positions = new Float32Array([
    // +X
    hw,
    hh,
    hd,
    hw,
    -hh,
    hd,
    hw,
    -hh,
    -hd,
    hw,
    hh,
    -hd,
    // -X
    -hw,
    hh,
    -hd,
    -hw,
    -hh,
    -hd,
    -hw,
    -hh,
    hd,
    -hw,
    hh,
    hd,
    // +Y
    -hw,
    hh,
    -hd,
    -hw,
    hh,
    hd,
    hw,
    hh,
    hd,
    hw,
    hh,
    -hd,
    // -Y
    -hw,
    -hh,
    hd,
    -hw,
    -hh,
    -hd,
    hw,
    -hh,
    -hd,
    hw,
    -hh,
    hd,
    // +Z
    -hw,
    hh,
    hd,
    -hw,
    -hh,
    hd,
    hw,
    -hh,
    hd,
    hw,
    hh,
    hd,
    // -Z
    hw,
    hh,
    -hd,
    hw,
    -hh,
    -hd,
    -hw,
    -hh,
    -hd,
    -hw,
    hh,
    -hd,
  ])
  const normals = new Float32Array([
    1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0,
    0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0,
    -1,
  ])
  const uvs = new Float32Array([
    0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1,
    0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1,
  ])
  const indices = new Uint16Array([
    0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 8, 10, 11, 12, 13, 14, 12, 14, 15, 16, 17, 18, 16, 18, 19, 20,
    21, 22, 20, 22, 23,
  ])
  return { positions, normals, uvs, colors: null, indices }
}

export function sphereGeom(
  radius = 1,
  widthSegments = 16,
  heightSegments = 12,
  phiStart = 0,
  phiLength = TAU,
  thetaStart = 0,
  thetaLength = Math.PI,
) {
  const thetaEnd = Math.min(thetaStart + thetaLength, Math.PI)
  const positions = [],
    normals = [],
    uvs = [],
    indices = []
  const grid = []
  let index = 0
  for (let iy = 0; iy <= heightSegments; iy++) {
    const row = []
    const v = iy / heightSegments
    let uOffset = 0
    if (iy === 0 && thetaStart === 0) uOffset = 0.5 / widthSegments
    else if (iy === heightSegments && thetaEnd === Math.PI) uOffset = -0.5 / widthSegments
    for (let ix = 0; ix <= widthSegments; ix++) {
      const u = ix / widthSegments
      const phi = phiStart + u * phiLength
      const theta = thetaStart + v * thetaLength
      const nx = -Math.cos(phi) * Math.sin(theta)
      const ny = Math.cos(theta)
      const nz = Math.sin(phi) * Math.sin(theta)
      positions.push(radius * nx, radius * ny, radius * nz)
      normals.push(nx, ny, nz)
      uvs.push(u + uOffset, 1 - v)
      row.push(index++)
    }
    grid.push(row)
  }
  for (let iy = 0; iy < heightSegments; iy++) {
    for (let ix = 0; ix < widthSegments; ix++) {
      const a = grid[iy][ix + 1]
      const b = grid[iy][ix]
      const c = grid[iy + 1][ix]
      const d = grid[iy + 1][ix + 1]
      if (iy !== 0 || thetaStart > 0) indices.push(a, b, d)
      if (iy !== heightSegments - 1 || thetaEnd < Math.PI) indices.push(b, c, d)
    }
  }
  const IndexArr = positions.length / 3 > 65535 ? Uint32Array : Uint16Array
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    colors: null,
    indices: new IndexArr(indices),
  }
}

export function cylinderGeom(radiusTop = 1, radiusBottom = 1, height = 1, radialSegments = 16) {
  const positions = [],
    normals = [],
    uvs = [],
    indices = []
  const halfHeight = height / 2
  let index = 0
  // Side torso
  const slope = (radiusBottom - radiusTop) / (height || 1)
  const rows = [
    [radiusTop, halfHeight, 1],
    [radiusBottom, -halfHeight, 0],
  ]
  const grid = []
  for (let y = 0; y <= 1; y++) {
    const [r, py, v] = rows[y]
    const row = []
    for (let x = 0; x <= radialSegments; x++) {
      const u = x / radialSegments
      const theta = u * TAU
      const sin = Math.sin(theta),
        cos = Math.cos(theta)
      positions.push(r * sin, py, r * cos)
      const len = Math.hypot(sin, slope, cos) || 1
      normals.push(sin / len, slope / len, cos / len)
      uvs.push(u, v)
      row.push(index++)
    }
    grid.push(row)
  }
  for (let x = 0; x < radialSegments; x++) {
    const a = grid[0][x],
      b = grid[1][x],
      c = grid[1][x + 1],
      d = grid[0][x + 1]
    if (radiusTop > 0) indices.push(a, b, d)
    if (radiusBottom > 0) indices.push(b, c, d)
  }
  const addCap = (top) => {
    const radius = top ? radiusTop : radiusBottom
    if (radius <= 0) return
    const sign = top ? 1 : -1
    const cy = halfHeight * sign
    const centerIndexStart = index
    for (let x = 1; x <= radialSegments; x++) {
      positions.push(0, cy, 0)
      normals.push(0, sign, 0)
      uvs.push(0.5, 0.5)
      index++
    }
    const centerIndexEnd = index
    for (let x = 0; x <= radialSegments; x++) {
      const theta = (x / radialSegments) * TAU
      const cos = Math.cos(theta),
        sin = Math.sin(theta)
      positions.push(radius * sin, cy, radius * cos)
      normals.push(0, sign, 0)
      uvs.push(cos * 0.5 + 0.5, sin * 0.5 * sign + 0.5)
      index++
    }
    for (let x = 0; x < radialSegments; x++) {
      const c = centerIndexStart + x
      const i = centerIndexEnd + x
      if (top) indices.push(i, i + 1, c)
      else indices.push(i + 1, i, c)
    }
  }
  addCap(true)
  addCap(false)
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    colors: null,
    indices: new Uint16Array(indices),
  }
}

export function coneGeom(radius = 1, height = 1, radialSegments = 16) {
  return cylinderGeom(0, radius, height, radialSegments)
}

export function torusGeom(radius = 1, tube = 0.4, radialSegments = 12, tubularSegments = 48) {
  const positions = [],
    normals = [],
    uvs = [],
    indices = []
  for (let j = 0; j <= radialSegments; j++) {
    for (let i = 0; i <= tubularSegments; i++) {
      const u = (i / tubularSegments) * TAU
      const v = (j / radialSegments) * TAU
      const cosU = Math.cos(u),
        sinU = Math.sin(u)
      const cosV = Math.cos(v),
        sinV = Math.sin(v)
      const x = (radius + tube * cosV) * cosU
      const y = (radius + tube * cosV) * sinU
      const z = tube * sinV
      positions.push(x, y, z)
      const nx = x - radius * cosU
      const ny = y - radius * sinU
      const nz = z
      const len = Math.hypot(nx, ny, nz) || 1
      normals.push(nx / len, ny / len, nz / len)
      uvs.push(i / tubularSegments, j / radialSegments)
    }
  }
  for (let j = 1; j <= radialSegments; j++) {
    for (let i = 1; i <= tubularSegments; i++) {
      const a = (tubularSegments + 1) * j + i - 1
      const b = (tubularSegments + 1) * (j - 1) + i - 1
      const c = (tubularSegments + 1) * (j - 1) + i
      const d = (tubularSegments + 1) * j + i
      indices.push(a, b, d, b, c, d)
    }
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    colors: null,
    indices: new Uint16Array(indices),
  }
}

export function latheGeom(points, segments = 12) {
  const positions = [],
    uvs = [],
    indices = []
  const count = points.length
  const invSeg = 1 / segments
  for (let i = 0; i <= segments; i++) {
    const phi = i * invSeg * TAU
    const sin = Math.sin(phi),
      cos = Math.cos(phi)
    for (let j = 0; j < count; j++) {
      const [px, py] = points[j]
      positions.push(px * sin, py, px * cos)
      uvs.push(i * invSeg, j / Math.max(1, count - 1))
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < count - 1; j++) {
      const base = j + i * count
      const a = base,
        b = base + count,
        c = base + count + 1,
        d = base + 1
      indices.push(a, b, d, b, c, d)
    }
  }
  const g = {
    positions: new Float32Array(positions),
    normals: null,
    uvs: new Float32Array(uvs),
    colors: null,
    indices: new Uint16Array(indices),
  }
  computeVertexNormals(g)
  // Smooth seam between i=0 and i=segments
  const n = g.normals
  const baseLast = segments * count
  for (let j = 0; j < count; j++) {
    const i0 = j * 3,
      i1 = (baseLast + j) * 3
    let nx = n[i0] + n[i1],
      ny = n[i0 + 1] + n[i1 + 1],
      nz = n[i0 + 2] + n[i1 + 2]
    const len = Math.hypot(nx, ny, nz) || 1
    nx /= len
    ny /= len
    nz /= len
    n[i0] = n[i1] = nx
    n[i0 + 1] = n[i1 + 1] = ny
    n[i0 + 2] = n[i1 + 2] = nz
  }
  return g
}

export function planeGeom(w = 1, h = 1) {
  const hw = w / 2,
    hh = h / 2
  return {
    positions: new Float32Array([-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    colors: null,
    indices: new Uint16Array([0, 1, 2, 0, 2, 3]),
  }
}

// ---------- CPU Scene Tree for Batching / Merging ----------
export class GeomNode {
  constructor(geom = null, material = null) {
    this.geom = geom
    this.material = material
    this.children = []
    this.position = new Vector3(0, 0, 0)
    this.rotation = new Vector3(0, 0, 0) // radians XYZ
    this.quaternion = null // if set, overrides rotation
    this.scale = new Vector3(1, 1, 1)
    this.castShadow = true
    this.receiveShadow = true
  }
  add(...nodes) {
    for (const child of nodes) this.children.push(child)
    return this
  }
  setPosition(x, y, z) {
    this.position.set(x, y, z)
    return this
  }
  setScale(x, y, z) {
    this.scale.set(x, y ?? x, z ?? x)
    return this
  }
  setRotation(x, y, z) {
    this.rotation.set(x, y, z)
    this.quaternion = null
    return this
  }
  localMatrix(out = new Matrix()) {
    const q = this.quaternion || quatFromEulerXYZ(this.rotation.x, this.rotation.y, this.rotation.z)
    Matrix.affineTransformation(this.scale, q, this.position, out)
    return out
  }
  collect(parentMat, outList) {
    const world = new Matrix()
    this.localMatrix(world)
    if (parentMat) Matrix.multiply(parentMat, world, world)
    if (this.geom && this.material) {
      outList.push({
        geom: transformGeom(cloneGeom(this.geom), world),
        material: this.material,
        castShadow: this.castShadow,
        receiveShadow: this.receiveShadow,
      })
    }
    for (const child of this.children) child.collect(world, outList)
  }
  computeBounds() {
    const list = []
    this.collect(null, list)
    let minX = Infinity,
      minY = Infinity,
      minZ = Infinity
    let maxX = -Infinity,
      maxY = -Infinity,
      maxZ = -Infinity
    for (const item of list) {
      const b = computeBounds(item.geom)
      if (b.min.x < minX) minX = b.min.x
      if (b.max.x > maxX) maxX = b.max.x
      if (b.min.y < minY) minY = b.min.y
      if (b.max.y > maxY) maxY = b.max.y
      if (b.min.z < minZ) minZ = b.min.z
      if (b.max.z > maxZ) maxZ = b.max.z
    }
    if (!isFinite(minX)) return { min: new Vector3(0, 0, 0), max: new Vector3(0, 0, 0) }
    return { min: new Vector3(minX, minY, minZ), max: new Vector3(maxX, maxY, maxZ) }
  }
}

// Some mobile WebViews draw the shadow pass but lose the skinned PBR surface.
// A tablet with a trackpad can have a fine primary pointer. Check all inputs
// and touch events, since desktop browsers can report touch points alone.
export const useCpuSkinning = () =>
  matchMedia('(pointer:coarse), (any-pointer:coarse)').matches || (navigator.maxTouchPoints > 0 && 'ontouchstart' in window)

export function createModelMesh(engine, g, options = {}) {
  const { releaseData = true, boneIndices = null, boneWeights = null, calculateTangents = false } = options
  const mesh = new ModelMesh(engine)
  const vCount = g.positions.length / 3
  const posArr = new Array(vCount)
  for (let i = 0; i < vCount; i++) {
    posArr[i] = new Vector3(g.positions[i * 3], g.positions[i * 3 + 1], g.positions[i * 3 + 2])
  }
  mesh.setPositions(posArr)

  if (g.normals) {
    const norArr = new Array(vCount)
    for (let i = 0; i < vCount; i++) {
      norArr[i] = new Vector3(g.normals[i * 3], g.normals[i * 3 + 1], g.normals[i * 3 + 2])
    }
    mesh.setNormals(norArr)
  }
  if (g.uvs) {
    const uvArr = new Array(vCount)
    for (let i = 0; i < vCount; i++) {
      uvArr[i] = new Vector2(g.uvs[i * 2], g.uvs[i * 2 + 1])
    }
    mesh.setUVs(uvArr)
  }
  if (g.colors) {
    const colArr = new Array(vCount)
    for (let i = 0; i < vCount; i++) {
      colArr[i] = new Color(g.colors[i * 4], g.colors[i * 4 + 1], g.colors[i * 4 + 2], g.colors[i * 4 + 3])
    }
    mesh.setColors(colArr)
  }
  if (boneIndices) mesh.setBoneIndices(boneIndices)
  if (boneWeights) mesh.setBoneWeights(boneWeights)
  if (g.indices) {
    mesh.setIndices(g.indices)
    mesh.addSubMesh(0, g.indices.length, MeshTopology.Triangles)
  } else {
    mesh.addSubMesh(0, vCount, MeshTopology.Triangles)
  }
  if (calculateTangents && g.normals && g.uvs) {
    mesh.calculateTangents()
  }
  const { min, max } = computeBounds(g)
  mesh.bounds.min.copyFrom(min)
  mesh.bounds.max.copyFrom(max)
  mesh.uploadData(releaseData)
  return mesh
}

export function createCanvasTexture(engine, canvas, options = {}) {
  const { flipY = true, anisotropy = 4, isSRGB = true, repeat = false } = options
  // WebGL 1 cannot auto-fill sRGB mip levels. Sampling the empty levels
  // turns canvas prints (including faces and skirts) black at a distance.
  const { width, height } = canvas
  const format = TextureFormat.R8G8B8A8
  const mipmap = TextureUtils.supportGenerateMipmapsWithCorrection(engine, width, height, format, options.mipmap ?? true, isSRGB)
  const tex = new Texture2D(engine, width, height, format, mipmap, isSRGB)
  tex.setImageSource(canvas, 0, flipY)
  tex.wrapModeU = tex.wrapModeV = repeat ? TextureWrapMode.Repeat : TextureWrapMode.Clamp
  tex.filterMode = mipmap ? TextureFilterMode.Trilinear : TextureFilterMode.Bilinear
  tex.anisoLevel = anisotropy
  if (mipmap) tex.generateMipmaps()
  return tex
}

// Hemisphere ambient lighting with optional neutral environment fill via Galacean SH3 ambient light.
export function applyHemisphereAmbient(scene, skyHex, groundHex, intensity) {
  const sky = hexToColor(skyHex)
  const ground = hexToColor(groundHex)
  const sh = new SphericalHarmonics3()
  const c = sh.coefficients
  // Galacean AmbientLight._preComputeSH multiplies src[0..2] by 0.886227 and src[3..5] by -1.023327.
  // Shader evaluates irradiance = (sh[0] + sh[1] * normal.y) * diffuseIntensity, then divides by PI in Lambert.
  // Target physical hemisphere irradiance = mix(ground, sky, 0.5 + 0.5*ny) * intensity, divided by PI.
  const k0 = 0.5 / 0.886227
  const k1 = -0.5 / 1.023327
  c[0] = (sky.r + ground.r) * k0
  c[1] = (sky.g + ground.g) * k0
  c[2] = (sky.b + ground.b) * k0
  c[3] = (sky.r - ground.r) * k1
  c[4] = (sky.g - ground.g) * k1
  c[5] = (sky.b - ground.b) * k1
  const ambient = new AmbientLight(scene.engine)
  ambient.diffuseMode = DiffuseMode.SphericalHarmonics
  ambient.diffuseSphericalHarmonics = sh
  ambient.diffuseIntensity = intensity
  ambient.specularIntensity = 0
  scene.ambientLight = ambient
  return ambient
}

export function addDirectLight(root, hex, intensity, pos, target = [0, 0, 0], shadow = null) {
  const entity = root.createChild('DirectLight')
  entity.transform.setPosition(pos[0], pos[1], pos[2])
  entity.transform.lookAt(new Vector3(target[0], target[1], target[2]))
  const light = entity.addComponent(DirectLight)
  // Galacean DirectLight multiplies color by PI inside addDirectRadiance; scale linear radiance by 1/PI.
  setColorHex(light.color, hex, intensity / Math.PI, 1)
  if (shadow) {
    light.shadowType = shadow.type ?? ShadowType.SoftLow
    light.shadowStrength = shadow.strength ?? 0.65
    light.shadowBias = shadow.bias ?? 1.0
    light.shadowNormalBias = shadow.normalBias ?? 1.0
    light.shadowNearPlaneOffset = shadow.nearOffset ?? 2.0
    const scene = root.scene
    if (scene) {
      scene.castShadows = true
      scene.sun = light
      scene.shadowResolution = shadow.resolution ?? ShadowResolution.Medium
      scene.shadowCascades = shadow.cascades ?? ShadowCascadesMode.NoCascades
      scene.shadowDistance = shadow.distance ?? 20
      scene.shadowFadeBorder = 0.05
    }
  }
  return { entity, light }
}

export class CubicBezierCurve2 {
  constructor(v0, v1, v2, v3) {
    this.v0 = v0
    this.v1 = v1
    this.v2 = v2
    this.v3 = v3
  }
  getPoint(t) {
    const k = 1 - t
    const b0 = k * k * k,
      b1 = 3 * k * k * t,
      b2 = 3 * k * t * t,
      b3 = t * t * t
    return new Vector2(
      b0 * this.v0.x + b1 * this.v1.x + b2 * this.v2.x + b3 * this.v3.x,
      b0 * this.v0.y + b1 * this.v1.y + b2 * this.v2.y + b3 * this.v3.y,
    )
  }
}
