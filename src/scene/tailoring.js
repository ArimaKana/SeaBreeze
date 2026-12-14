import { ball, box, lathe, shape, tau } from './shapes.js'
import { computeVertexNormals, tintHex } from './geometry.js'

export const ivory = '#fff8e8'
export const gold = '#ffc557'

// Each row follows a section of the garment underneath it. Sample both
// edges, including on strips which wrap from one shoulder to the other.
export function panel(p, color, rows, point, across = 12) {
  const vertices = [],
    indices = []
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i <= across; i++) {
      vertices.push(...point(rows[j], i / across))
      if (i && j) {
        const d = j * (across + 1) + i
        const a = d - across - 2
        indices.push(a, a + 1, d, a, d, d - 1)
      }
    }
  }
  shape(
    p,
    computeVertexNormals({
      positions: new Float32Array(vertices),
      indices: new Uint16Array(indices),
    }),
    color,
  )
}

export function bow(p, color, tails = true) {
  const shade = tintHex(color, -0.22)
  for (const s of [-1, 1]) {
    const loop = lathe(p, color, 0, 0, 0, [
      [0, 0],
      [0.022, 0.014],
      [0.047, 0.079],
      [0.049, 0.104],
      [0.043, 0.12],
      [0.024, 0.129],
      [0, 0.131],
    ])
    loop.setScale(1, 1, 0.58).rotation.z = -s * 1.33
    ball(p, shade, s * 0.046, 0.01, 0.018, 0.031, 0.007, 0.004).rotation.z = s * 0.24
    if (tails)
      panel(
        p,
        shade,
        [1, 0.72, 0.35, 0],
        (t, u) => [
          s * (0.009 + 0.059 * t) + (u - 0.5) * (0.044 + 0.024 * t),
          -0.132 * t + (t === 1 ? 0.03 * (1 - Math.abs(2 * u - 1)) : 0),
          0.015 * Math.sin(Math.PI * t) - 0.01 * u * (1 - u),
        ],
        6,
      )
  }
  box(p, color, 0, 0.004, 0.015, 0.059, 0.063, 0.056, 0.021)
}

export function flowerPin(p, petals, center) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    ball(p, petals, 0.032 * Math.sin(a), 0.032 * Math.cos(a), 0, 0.021, 0.03, 0.013).rotation.z = -a
  }
  ball(p, center, 0, 0, 0.013, 0.022, 0.022, 0.015)
}
