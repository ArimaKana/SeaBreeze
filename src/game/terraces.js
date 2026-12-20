import { inside, round } from './catalog.js'
import { STEP, levelAt } from './landform.js'

const R = 0.365
const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
]
const arcs = corners.map(([dx, dz], k) =>
  Array.from({ length: 7 }, (_, j) => {
    const angle = Math.PI + ((k + j / 6) * Math.PI) / 2
    const nx = Math.cos(angle),
      nz = Math.sin(angle)
    return [dx * (0.5 - R) + R * nx, dz * (0.5 - R) + R * nz, nx, nz]
  }),
)

// In each quadrant, the level between the two sides owns the little
// crescent outside the arc. At a saddle the two high corners round away
// from each other. Never extend a low basin through a diagonal gap.
function cornerLevel(a, x, z, dx, dz, h) {
  if (!inside(a, x + dx, z + dz)) return h
  const side = levelAt(a, x + dx, z),
    end = levelAt(a, x, z + dz)
  if (h > side && h > end) return Math.max(side, end)
  if (h < side && h < end) return Math.max(h, Math.min(side, end, levelAt(a, x + dx, z + dz)))
  return h
}

export function terraceLevel(a, x, z) {
  const cx = round(x),
    cz = round(z),
    h = levelAt(a, cx, cz)
  const rx = Math.abs(x - cx) - 0.5 + R,
    rz = Math.abs(z - cz) - 0.5 + R
  if (rx <= 0 || rz <= 0 || rx * rx + rz * rz <= R * R || !inside(a, cx, cz)) return h
  return cornerLevel(a, cx, cz, Math.sign(x - cx), Math.sign(z - cz), h)
}

// Top, corner infill and vertical faces share boundary vertices. Splitting
// the opposite edge too prevents cracks when the entire world bends.
export function terraceGeometry(a) {
  const points = [],
    triangles = [],
    banks = []
  const cells = Array.from(a.heights, (h, i) => {
    const x = i % a.w,
      z = Math.floor(i / a.w)
    return { x, z, h, id: a.ground[i], cuts: corners.map(([dx, dz]) => cornerLevel(a, x, z, dx, dz, h)) }
  })
  const at = (x, z) => (inside(a, x, z) ? cells[z * a.w + x] : null)
  const point = (x, z, h, u = x, v = z) => points.push([x, z, h * STEP, u, v]) - 1
  const bank = (a, b, high, low, water, n0, n1) => {
    if (high === low) return
    const sign = high > low ? 1 : -1
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const normal = [(b[1] - a[1]) / length, (a[0] - b[0]) / length]
    const ends = [a, b].map(([x, z], i) => {
      const [nx, nz] = (i ? n1 : n0) || normal
      return [x, z, nx * sign, nz * sign]
    })
    if (high < low) ends.reverse()
    banks.push({ ends, top: Math.max(high, low), bottom: Math.min(high, low), water, length })
  }
  for (const cell of cells) {
    const { x, z, h, id, cuts } = cell
    const ring = []
    for (let k = 0; k < 4; k++) {
      const [dx, dz] = corners[k]
      const X = x + dx * 0.5,
        Z = z + dz * 0.5
      const alongX = at(x + dx, z),
        alongZ = at(x, z + dz)
      const adjX = alongX && alongX.cuts[k ^ 1] !== alongX.h
      const adjZ = alongZ && alongZ.cuts[k ^ 3] !== alongZ.h
      const other = cuts[k]
      if (other === h) {
        const before = k % 2 ? adjZ : adjX,
          after = k % 2 ? adjX : adjZ
        if (before) ring.push(point(X - (k % 2 ? dx * R : 0), Z - (k % 2 ? 0 : dz * R), h))
        ring.push(point(X, Z, h))
        if (after) ring.push(point(X - (k % 2 ? 0 : dx * R), Z - (k % 2 ? dz * R : 0), h))
        continue
      }
      const partner = [alongX, alongZ, at(x + dx, z + dz)].find((c) => c?.h === other)
      // Sample the other tile on the infill, avoiding the material on the
      // opposite side of the cliff (notably when grass borders a sand pit).
      const fill = (px, pz) =>
        point(
          px,
          pz,
          other,
          partner.x === x ? px : X + dx * (0.042 + Math.abs(px - X) * 0.86),
          partner.z === z ? pz : Z + dz * (0.042 + Math.abs(pz - Z) * 0.86),
        )
      const wedge = fill(X, Z)
      let prev, prevIndex
      for (const [ox, oz, nx, nz] of arcs[k]) {
        const px = x + ox,
          pz = z + oz
        ring.push(point(px, pz, h))
        const index = fill(px, pz)
        if (prev) {
          triangles.push(wedge, prevIndex, index)
          bank(prev, [px, pz], h * STEP, other * STEP, id === 'water' && partner.id === 'water', prev.slice(2), [
            nx,
            nz,
          ])
        }
        prev = [px, pz, nx, nz]
        prevIndex = index
      }
    }
    if (ring.length === 4) triangles.push(ring[0], ring[3], ring[1], ring[1], ring[3], ring[2])
    else {
      const c = point(x, z, h)
      for (let i = 0; i < ring.length; i++) triangles.push(c, ring[(i + 1) % ring.length], ring[i])
    }
    // Each shared edge is processed once, in clockwise order.
    for (let k = 0; k < 4; k++) {
      const [dx, dz] = corners[k],
        j = (k + 1) % 4,
        [ex, ez] = corners[j]
      const adj = at(x + (dx + ex) / 2, z + (dz + ez) / 2)
      if (adj && (k === 0 || k === 3)) continue
      const flip = k % 2 ? 1 : 3
      const line = (t) => [x + dx * 0.5 + (ex - dx) * 0.5 * t, z + dz * 0.5 + (ez - dz) * 0.5 * t]
      const t0 = cuts[k] !== h || (adj && adj.cuts[k ^ flip] !== adj.h) ? R : 0
      const t1 = cuts[j] !== h || (adj && adj.cuts[j ^ flip] !== adj.h) ? 1 - R : 1
      const cascade = id === 'water' && adj?.id === 'water'
      if (t0) bank(line(0), line(t0), cuts[k] * STEP, adj.cuts[k ^ flip] * STEP, cascade)
      const outerTownEdge = a.w === 50 && a.h === 50 && !(z === a.h - 1 && k === 2)
      bank(line(t0), line(t1), h * STEP, adj ? adj.h * STEP : outerTownEdge ? 0 : -0.22, cascade)
      if (t1 < 1) bank(line(t1), line(1), cuts[j] * STEP, adj.cuts[j ^ flip] * STEP, cascade)
    }
  }
  return { points, triangles, banks }
}
