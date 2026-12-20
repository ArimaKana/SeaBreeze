// The shirt is modelled in spine space, in the same pose as the wardrobe
// samples. The cuffs and elbows rotate about these shoulder joints.
export const rig = {
  chest: [0.94, 1.166, 0.914],
  hip: 0.474,
  neck: 1.088,
  shoulder: [0.18, 0.526],
  sleeveAngle: 0.6,
  armLength: 0.245,
  legLength: 0.259,
  stance: 0.121,
  ankle: 0.105,
}
export const shirtProfile = [
  [0, 0.508],
  [0.269, 0.554],
  [0.276, 0.646],
  [0.258, 0.701],
  [0.251, 0.801],
  [0.257, 0.865],
  [0.265, 0.915],
  [0.252, 0.96],
  [0.217, 0.995],
  [0.141, 1.025],
  [0.108, 1.038],
  [0, 1.043],
]
export const shirtDepth = 0.795
const segments = 40,
  half = segments / 2,
  span = 4
// Angular width of the front (or back) panel between the two sleeves.
export const shirtPanelArc = Math.PI * (half - 2 * span) / half

export function shirtMesh(style) {
  const { chest, hip, shoulder, sleeveAngle } = rig
  const puff = ['ribbon', 'petal', 'moon', 'bolero', 'sundress', 'laceCollar', 'halter'].includes(style)
  const positions = [],
    indices = [],
    weights = []
  function vertex(x, y, z, armWeight = 0) {
    positions.push(x, y, z)
    weights.push(armWeight)
    return weights.length - 1
  }
  function quad(a, b, c, d) {
    if (a !== d) indices.push(a, b, d)
    if (b !== c) indices.push(b, c, d)
  }

  // Leave two openings in the elliptical body. Each sleeve starts on the
  // actual boundary vertices so its normals are continuous across the shoulder.
  const bottom = 4,
    top = 8
  const rows = shirtProfile.map(([r, h], j) => {
    const y = (h - hip) * chest[1]
    if (!r) return Array(segments).fill(vertex(0, y, 0))
    return Array.from({ length: segments }, (_, i) => {
      const side = i % half
      if (j > bottom && j < top && (side < span || side > half - span)) return null
      const a = (2 * Math.PI * i) / segments
      return vertex(r * chest[0] * Math.cos(a), y, r * shirtDepth * chest[2] * Math.sin(a))
    })
  })
  for (let j = 1; j < rows.length; j++) {
    for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments
      const a = rows[j - 1],
        b = rows[j]
      if (a[i] === null || b[i] === null || a[next] === null || b[next] === null) continue
      quad(a[i], b[i], b[next], a[next])
    }
  }

  const sin = Math.sin(sleeveAngle),
    cos = Math.cos(sleeveAngle)
  for (const side of [-1, 1]) {
    const rim = []
    const at = (row, col) => rows[row][side > 0 ? (segments + col) % segments : half - col]
    for (let i = 0; i < span; i++) rim.push(at(top, i))
    for (let j = top; j > bottom; j--) rim.push(at(j, span))
    for (let i = span; i > -span; i--) rim.push(at(bottom, i))
    for (let j = bottom; j < top; j++) rim.push(at(j, -span))
    for (let i = -span; i < 0; i++) rim.push(at(top, i))

    // Sweep from the collar over the shoulder to the cuff. Gradually hand
    // motion over to the arm, leaving the collar and straps anchored.
    let previous = rim
    for (const t of [0.2, 0.4, 0.6, 0.8, 1]) {
      const arc = (start, guide, end) => (1 - t) ** 2 * start + 2 * t * (1 - t) * guide + t * t * end
      const ring = rim.map((index, i) => {
        const angle = (2 * Math.PI * i) / rim.length
        const c = Math.cos(angle),
          s = Math.sin(angle)
        // Gather the middle of the sleeve, leaving its armhole, cuff and
        // skin weights shared with the other shirts.
        const extra = puff ? 4 * t * (1 - t) * (0.047 + 0.007 * Math.cos(8 * angle)) : 0
        const x = shoulder[0] + 0.205 * sin + 0.094 * c * cos
        const y = shoulder[1] - 0.205 * cos + 0.094 * c * sin
        return vertex(
          arc(positions[3 * index], side * (0.258 + 0.046 * c), side * x) + side * extra * c * cos,
          arc(positions[3 * index + 1], 0.447 + 0.12 * c, y) + extra * c * sin,
          arc(positions[3 * index + 2], 0.115 * s, 0.094 * s) + extra * s,
          t + t * (1 - t) * (0.5 + 0.5 * c),
        )
      })
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length
        if (side === 1) quad(previous[i], previous[j], ring[j], ring[i])
        else quad(previous[j], previous[i], ring[i], ring[j])
      }
      previous = ring
    }
  }
  return { positions: new Float32Array(positions), indices: new Uint16Array(indices), weights }
}
