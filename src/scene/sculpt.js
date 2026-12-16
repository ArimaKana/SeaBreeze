import { CatmullRomCurve3, computeVertexNormals, hexToColor, clamp, lerp, smooth } from './geometry.js'

// Clay for the animals. A figure is a list of soft lumps that melt into each
// other, and the outside of the whole heap is meshed once as a single smooth
// skin. Muzzles grow out of cheeks and legs out of hips with no seams, and
// markings are painted onto the finished skin instead of being extra balls.
//
// Every lump belongs to a part (a bone). Where two parts meet the skin is
// shared between them, so a swinging leg pulls the hip along with it.

// The grid is worked through in blocks of this many cells, so empty space and
// far-off lumps cost next to nothing.
const BLOCK = 4
// How sharply one colour gives way to the next, and how widely two bones
// share the skin at a joint.
const HAIR = 0.0045,
  JOINT = 0.017
const palette = new Map()
function rgb(hex) {
  let c = palette.get(hex)
  if (!c) {
    const { r, g, b } = hexToColor(hex)
    palette.set(hex, (c = [r, g, b]))
  }
  return c
}
const unit = (v) => {
  const n = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / n, v[1] / n, v[2] / n]
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

// Rows are the lump's own axes: tilt about x, then y, then z, in radians.
function axes([rx, ry, rz]) {
  const a = Math.cos(rx),
    b = Math.sin(rx),
    c = Math.cos(ry),
    d = Math.sin(ry),
    e = Math.cos(rz),
    f = Math.sin(rz)
  return [
    [c * e, a * f + b * d * e, b * f - a * d * e],
    [-c * f, a * e - b * d * f, b * e + a * d * f],
    [d, -b * c, a * c],
  ]
}
// Axes of a lump that runs along y from one point to another. `face` is the
// direction its flat side looks.
export function along(a, b, face) {
  const y = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
  let x = cross(y, face)
  if (Math.hypot(...x) < 1e-4) x = cross(y, [1, 0, 0])
  x = unit(x)
  return [x, y, cross(x, y)]
}

// One egg or one tapering cone with round ends, optionally pressed flat along
// its own z axis. Both share a shape of object to keep the sampling fast.
class Lump {
  constructor(round, at, [u, v, w]) {
    this.round = round
    this.x = at[0]
    this.y = at[1]
    this.z = at[2]
    this.ux = u[0]
    this.uy = u[1]
    this.uz = u[2]
    this.vx = v[0]
    this.vy = v[1]
    this.vz = v[2]
    this.wx = w[0]
    this.wy = w[1]
    this.wz = w[2]
    this.a = this.b = this.c = 1
    this.h = this.r0 = this.r1 = this.sin = 0
    this.cos = this.flat = 1
    this.color = null
  }
  // Signed distance from the skin, negative inside.
  from(px, py, pz) {
    const x = px - this.x,
      y = py - this.y,
      z = pz - this.z
    const u = this.ux * x + this.uy * y + this.uz * z,
      v = this.vx * x + this.vy * y + this.vz * z,
      w = this.wx * x + this.wy * y + this.wz * z
    if (this.round) {
      const i = u / this.a,
        j = v / this.b,
        k = w / this.c
      const n = Math.sqrt(i * i + j * j + k * k)
      if (n < 1e-4) return -Math.min(this.a, this.b, this.c)
      const p = i / this.a,
        q = j / this.b,
        r = k / this.c
      return (n * (n - 1)) / Math.sqrt(p * p + q * q + r * r)
    }
    const s = w / this.flat,
      r = Math.sqrt(u * u + s * s),
      side = v * this.cos - r * this.sin
    let d, gr, gv
    if (side < 0 || this.h < 1e-6) {
      const n = Math.sqrt(r * r + v * v) || 1e-6
      d = n - this.r0
      gr = r / n
      gv = v / n
    } else if (side > this.cos * this.h) {
      const t = v - this.h,
        n = Math.sqrt(r * r + t * t) || 1e-6
      d = n - this.r1
      gr = r / n
      gv = t / n
    } else {
      d = r * this.cos + v * this.sin - this.r0
      gr = this.cos
      gv = this.sin
    }
    if (this.flat === 1) return d
    const i = r > 1e-6 ? u / r : 0,
      k = (r > 1e-6 ? s / r : 1) / this.flat
    return d / Math.sqrt(gr * gr * (i * i + k * k) + gv * gv)
  }
}
const UPRIGHT = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]
function egg(at, size, tilt) {
  const lump = new Lump(true, at, tilt ? axes(tilt) : UPRIGHT)
  ;[lump.a, lump.b, lump.c] = size
  return lump
}
function taper(a, b, r0, r1, { flat = 1, face = [0, 0, 1] } = {}) {
  const h = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const lump = new Lump(false, a, h > 1e-6 ? along(a, b, face) : UPRIGHT)
  lump.h = h
  lump.r0 = r0
  lump.r1 = r1
  lump.flat = flat
  lump.sin = h > 1e-6 ? clamp((r0 - r1) / h, -0.98, 0.98) : 0
  lump.cos = Math.sqrt(1 - lump.sin * lump.sin)
  return lump
}

// Rounded curls of fleece: nearness to a jittered lattice of points.
function hash(i, j, k) {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1103515245)
  return n ^ (n >>> 16)
}
function curls(x, y, z) {
  const i = Math.floor(x - 0.5),
    j = Math.floor(y - 0.5),
    k = Math.floor(z - 0.5)
  let best = 1
  for (let n = 0; n < 8; n++) {
    const a = i + (n & 1),
      b = j + ((n >> 1) & 1),
      c = k + (n >> 2),
      h = hash(a, b, c)
    const dx = a + 0.2 + 0.0024 * (h & 255) - x,
      dy = b + 0.2 + 0.0024 * ((h >> 8) & 255) - y,
      dz = c + 0.2 + 0.0024 * ((h >> 16) & 255) - z
    const d = dx * dx + dy * dy + dz * dz
    if (d < best) best = d
  }
  return 1 - best
}

// Lumps poured together as one piece: a single egg or limb, or every segment
// of a tail. `k` is how far it melts into what is already there, `wool` how
// deep its fleece is and `curl` the size of a lock, or three for long ones.
class Mass {
  constructor(part, lumps, { k = 0.03, wool = 0, curl = 0.045 }) {
    this.part = part
    this.lumps = lumps
    this.k = Math.max(1e-4, k)
    this.wool = wool
    this.curl = Array.isArray(curl) ? curl : [curl, curl, curl]
  }
  from(x, y, z) {
    const { lumps } = this
    let d = 1e3
    for (let i = 0; i < lumps.length; i++) {
      const e = lumps[i].from(x, y, z)
      if (e < d) d = e
    }
    if (this.wool && d < 0.04 && d > -0.04)
      d -= this.wool * (curls(x / this.curl[0], y / this.curl[1], z / this.curl[2]) - 0.35)
    return d
  }
  // Colour at a point, blended where one ring of a tail meets the next.
  tint(x, y, z) {
    const { lumps } = this
    if (lumps.length === 1) return lumps[0].color
    const gaps = lumps.map((q) => q.from(x, y, z)),
      best = Math.min(...gaps),
      c = [0, 0, 0]
    let sum = 0
    gaps.forEach((e, i) => {
      const w = Math.exp((best - e) / (HAIR * 0.2))
      sum += w
      for (let n = 0; n < 3; n++) c[n] += lumps[i].color[n] * w
    })
    return c.map((v) => v / sum)
  }
  // The same mass with only the lumps that can matter in a block of space:
  // those within `far` of its middle and, as the nearest lump hides the rest,
  // no further than `span` behind that one.
  near(x, y, z, far, span) {
    if (this.lumps.length === 1) return this.from(x, y, z) < far ? this : null
    const gaps = this.lumps.map((q) => q.from(x, y, z)),
      most = Math.min(far, Math.min(...gaps) + span)
    const lumps = this.lumps.filter((_, i) => gaps[i] < most)
    return lumps.length ? new Mass(this.part, lumps, this) : null
  }
}
function field(list, x, y, z) {
  let d = 1e3
  for (let i = 0; i < list.length; i++) {
    const e = list[i].from(x, y, z),
      k = list[i].k
    const gap = k - Math.abs(d - e)
    d = (d < e ? d : e) - (gap > 0 ? (gap * gap) / (4 * k) : 0)
  }
  return d
}
// Outward direction of the skin near a point.
function slope(list, x, y, z, h) {
  const a = field(list, x + h, y - h, z - h),
    b = field(list, x - h, y - h, z + h),
    c = field(list, x - h, y + h, z - h),
    d = field(list, x + h, y + h, z + h)
  return unit([a - b - c + d, -a - b + c + d, -a + b - c + d])
}

// Run a piece of stepwise work to its end.
export function finished(work) {
  for (;;) {
    const { done, value } = work.next()
    if (done) return value
  }
}

export class Clay {
  constructor(cell = 0.0148) {
    this.cell = cell
    this.masses = []
    this.marks = []
  }
  add(part, color, lumps, opts) {
    for (const q of lumps) q.color ||= rgb(color)
    this.masses.push(new Mass(part, lumps, opts))
    return this
  }
  // An egg of clay: centre, three radii and an optional tilt in radians.
  ball(part, color, at, size, opts = {}) {
    return this.add(part, color, [egg(at, size, opts.tilt)], opts)
  }
  // A tapering limb between two points.
  limb(part, color, a, b, r0, r1, opts = {}) {
    return this.add(part, color, [taper(a, b, r0, r1, opts)], opts)
  }
  // A limb that follows a curve: tails, necks and jointed legs. `color` may
  // be a function of the way along it, for rings and tips.
  tube(part, color, points, radii, opts = {}) {
    const n = opts.steps || (points.length - 1) * 4,
      curve = new CatmullRomCurve3(points),
      lumps = []
    const radius = (t) => {
      const f = t * (radii.length - 1),
        i = Math.min(radii.length - 2, Math.floor(f))
      return lerp(radii[i], radii[i + 1], smooth(0, 1, f - i) * 0.5 + (f - i) * 0.5)
    }
    const point = (t) => {
      const p = curve.getPoint(t)
      return [p.x, p.y, p.z]
    }
    for (let i = 0; i < n; i++) {
      const t = i / n,
        u = (i + 1) / n,
        q = taper(point(t), point(u), radius(t), radius(u))
      q.color = rgb(typeof color === 'function' ? color((t + u) / 2) : color)
      lumps.push(q)
    }
    return this.add(part, null, lumps, opts)
  }
  // Paint the skin inside an egg-shaped volume, on one part or on all.
  stain(color, at, size, { soft = 0.012, tilt, part, fade = 1 } = {}) {
    this.marks.push({ lump: egg(at, size, tilt), hue: rgb(color), soft, part, fade })
    return this
  }
  // Paint with a function (x, y, z, part) => 0..1.
  paint(color, how) {
    this.marks.push({ how, hue: rgb(color), fade: 1 })
    return this
  }
  // The point where a ray first meets the clay and the way the skin faces.
  touch(from, dir) {
    const d = unit(dir),
      p = [...from]
    for (let i = 0; i < 90; i++) {
      const e = field(this.masses, p[0], p[1], p[2])
      if (e < 2e-4) break
      for (let j = 0; j < 3; j++) p[j] += d[j] * e * 0.8
    }
    return { at: p, normal: slope(this.masses, p[0], p[1], p[2], 0.006) }
  }
  bounds() {
    const lo = [1e3, 1e3, 1e3],
      hi = [-1e3, -1e3, -1e3]
    for (const m of this.masses) {
      for (const q of m.lumps) {
        const r = (q.round ? Math.max(q.a, q.b, q.c) : Math.max(q.r0, q.r1)) + m.wool + 0.02
        for (const t of [0, q.h])
          [q.x + q.vx * t, q.y + q.vy * t, q.z + q.vz * t].forEach((v, i) => {
            lo[i] = Math.min(lo[i], v - r)
            hi[i] = Math.max(hi[i], v + r)
          })
      }
    }
    return { lo, hi }
  }
  mesh() {
    return finished(this.carve())
  }
  // The same work in small steps, so it can be spread over many frames.
  *carve() {
    const { masses, marks, cell } = this,
      { lo, hi } = this.bounds()
    const [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1)
    // Centre the grid so both sides of an animal are meshed alike.
    const ox = (lo[0] + hi[0] - nx * cell) / 2,
      oy = lo[1],
      oz = lo[2]
    const sx = nx + 1,
      sxy = sx * (ny + 1)
    const value = new Float32Array(sxy * (nz + 1)).fill(NaN),
      owner = new Int32Array(nx * ny * nz).fill(-1)
    const corner = [0, 1, sx, sx + 1, sxy, sxy + 1, sxy + sx, sxy + sx + 1]
    const pos = [],
      idx = [],
      crossed = [],
      patches = []
    const half = BLOCK * cell * 0.87,
      clear = new Uint8Array(8)
    for (let bk = 0; bk < nz; bk += BLOCK)
      for (let bj = 0; bj < ny; bj += BLOCK) {
        yield
        for (let bi = 0; bi < nx; bi += BLOCK) {
          const cx = ox + (bi + BLOCK / 2) * cell,
            cy = oy + (bj + BLOCK / 2) * cell,
            cz = oz + (bk + BLOCK / 2) * cell
          // Skip blocks clear of the skin, and lumps too far off to matter.
          const d = field(masses, cx, cy, cz)
          if (Math.abs(d) > half * 1.5 + 0.015) continue
          const near = []
          for (const m of masses) {
            const q = m.near(cx, cy, cz, half * 1.15 + 0.07 + m.k, half * 2.3)
            if (q) near.push(q)
          }
          const first = pos.length / 3
          const ei = Math.min(nx, bi + BLOCK),
            ej = Math.min(ny, bj + BLOCK),
            ek = Math.min(nz, bk + BLOCK)
          clear.fill(0)
          for (let k = bk; k < ek; k++)
            for (let j = bj; j < ej; j++)
              for (let i = bi; i < ei; i++) {
                // Within the block, whole eighths may still be clear of the skin.
                const n8 = ((i - bi) >> 1) + ((j - bj) >> 1) * 2 + ((k - bk) >> 1) * 4
                if (clear[n8] === 0) {
                  const gap = field(near, ox + (i + 1) * cell, oy + (j + 1) * cell, oz + (k + 1) * cell)
                  clear[n8] = Math.abs(gap) > half * 0.75 + 0.008 ? 1 : 2
                }
                if (clear[n8] === 1) continue
                const at = i + j * sx + k * sxy
                let inside = 0
                for (let c = 0; c < 8; c++) {
                  const n = at + corner[c]
                  if (value[n] !== value[n]) {
                    const x = ox + (i + (c & 1)) * cell,
                      y = oy + (j + ((c >> 1) & 1)) * cell,
                      z = oz + (k + (c >> 2)) * cell
                    value[n] = field(near, x, y, z)
                  }
                  if (value[n] < 0) inside++
                }
                if (inside === 0 || inside === 8) continue
                let x = 0,
                  y = 0,
                  z = 0,
                  n = 0
                const g = [0, 0, 0]
                for (let c = 0; c < 8; c++)
                  for (let a = 0; a < 3; a++) {
                    const b = 1 << a
                    if (c & b) continue
                    const p = value[at + corner[c]],
                      q = value[at + corner[c | b]]
                    g[a] += q - p
                    if (p < 0 === q < 0) continue
                    const t = p / (p - q)
                    x += (c & 1) + (a === 0 ? t : 0)
                    y += ((c >> 1) & 1) + (a === 1 ? t : 0)
                    z += (c >> 2) + (a === 2 ? t : 0)
                    n++
                  }
                x = ox + (i + x / n) * cell
                y = oy + (j + y / n) * cell
                z = oz + (k + z / n) * cell
                // Settle the point exactly onto the skin.
                const out = unit(g),
                  step = clamp(field(near, x, y, z), -cell * 0.6, cell * 0.6)
                owner[i + (j + k * ny) * nx] = pos.length / 3
                crossed.push(i, j, k)
                pos.push(x - out[0] * step, y - out[1] * step, z - out[2] * step)
              }
          if (pos.length / 3 > first)
            patches.push({
              first,
              end: pos.length / 3,
              near,
              marks: marks.filter((m) => m.how || m.lump.from(cx, cy, cz) < half * 2 + m.soft),
            })
        }
      }
    // Join the cells around every grid edge that crosses the skin.
    const cellAt = (i, j, k) => owner[i + (j + k * ny) * nx]
    const quad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return
      if (flip) [b, d] = [d, b]
      const apart = (p, q) =>
        (pos[p * 3] - pos[q * 3]) ** 2 + (pos[p * 3 + 1] - pos[q * 3 + 1]) ** 2 + (pos[p * 3 + 2] - pos[q * 3 + 2]) ** 2
      if (apart(a, c) < apart(b, d)) idx.push(a, b, c, a, c, d)
      else idx.push(a, b, d, b, c, d)
    }
    for (let n = 0; n < crossed.length; n += 3) {
      const i = crossed[n],
        j = crossed[n + 1],
        k = crossed[n + 2],
        at = i + j * sx + k * sxy,
        inside = value[at] < 0
      if (j && k && inside !== value[at + 1] < 0)
        quad(cellAt(i, j - 1, k - 1), cellAt(i, j, k - 1), cellAt(i, j, k), cellAt(i, j - 1, k), !inside)
      if (i && k && inside !== value[at + sx] < 0)
        quad(cellAt(i - 1, j, k - 1), cellAt(i - 1, j, k), cellAt(i, j, k), cellAt(i, j, k - 1), !inside)
      if (i && j && inside !== value[at + sxy] < 0)
        quad(cellAt(i - 1, j - 1, k), cellAt(i, j - 1, k), cellAt(i, j, k), cellAt(i - 1, j, k), !inside)
    }
    yield
    const count = pos.length / 3
    const skin = computeVertexNormals({
      positions: new Float32Array(pos),
      uvs: new Float32Array(count * 2),
      colors: new Float32Array(count * 4),
      indices: new (count > 65535 ? Uint32Array : Uint16Array)(idx),
    })
    const bones = [],
      weights = []
    for (const patch of patches) {
      for (let i = patch.first; i < patch.end; i++) finish(skin, i, patch, bones, weights)
      yield
    }
    return { ...skin, bones, weights }
  }
}

// Colour one point of the skin and share it out between the bones near it.
// Each lump colours and carries the skin around it: colour changes over a
// hair's breadth, the hold of a bone fades over the width of a joint.
function finish({ positions, normals, colors }, i, { near, marks }, bones, weights) {
  const x = positions[i * 3],
    y = positions[i * 3 + 1],
    z = positions[i * 3 + 2]
  const gaps = near.map((q) => q.from(x, y, z))
  const best = Math.min(...gaps),
    hold = new Map()
  let r = 0,
    g = 0,
    b = 0,
    sum = 0
  near.forEach((q, n) => {
    const gap = best - gaps[n]
    const grip = Math.exp(gap / JOINT)
    if (grip > 0.03 && !(hold.get(q.part) >= grip)) hold.set(q.part, grip)
    const w = Math.exp(gap / HAIR)
    if (w < 0.01) return
    const c = q.tint(x, y, z)
    r += c[0] * w
    g += c[1] * w
    b += c[2] * w
    sum += w
  })
  r /= sum
  g /= sum
  b /= sum
  const held = [...hold].sort((p, q) => q[1] - p[1]).slice(0, 4),
    all = held.reduce((n, p) => n + p[1], 0)
  for (let n = 0; n < 4; n++) {
    bones.push(held[n]?.[0] ?? 0)
    weights.push(held[n] ? held[n][1] / all : 0)
  }
  for (const m of marks) {
    let t = m.how ? m.how(x, y, z, held[0][0]) : 1 - smooth(-m.soft, m.soft, m.lump.from(x, y, z))
    // A mark kept to one part fades out where another part takes over.
    if (m.part !== undefined) t *= smooth(0.25, 0.6, (hold.get(m.part) || 0) / all)
    if (!t) continue
    t = Math.min(1, t) * m.fade
    r = lerp(r, m.hue[0], t)
    g = lerp(g, m.hue[1], t)
    b = lerp(b, m.hue[2], t)
  }
  // Creases between limbs and under the chin sit in soft shade.
  const reach = 0.035
  const open = field(near, x + normals[i * 3] * reach, y + normals[i * 3 + 1] * reach, z + normals[i * 3 + 2] * reach)
  const shade = 0.72 + 0.28 * smooth(0, 0.95, open / reach)
  colors[i * 4] = r * shade
  colors[i * 4 + 1] = g * shade * lerp(0.96, 1, shade)
  colors[i * 4 + 2] = b * shade * lerp(0.94, 1, shade)
  colors[i * 4 + 3] = 1
}
