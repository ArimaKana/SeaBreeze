import { group, ball, box, cyl, rod, tau, turn, shape } from './shapes.js'
import { coneGeom } from './geometry.js'
import { cropPiece } from './crops.js'
import { fruitModel } from './nature.js'

const frame = '#b97a43',
  plank = '#6fb387',
  shade = '#5c9f76',
  cream = '#fff6da',
  metal = '#e8bf62'

// Three arrows chasing each other, laid out on the front panel.
function arrows(p, r) {
  for (let i = 0; i < 3; i++) {
    const start = (i * tau) / 3
    for (let k = 0; k < 6; k++) {
      const a = start + k * 0.235
      box(p, cream, Math.sin(a) * r, Math.cos(a) * r, 0, 0.05, 0.042, 0.02, 0.008).rotation.z = -a
    }
    const a = start + 6.3 * 0.235
    shape(p, coneGeom(0.052, 0.085, 8), cream, Math.sin(a) * r, Math.cos(a) * r, 0).setScale(1, 1, 0.35).setRotation(0, 0, -a - turn)
  }
}
export function recycler(p, full = false) {
  for (const x of [-0.36, 0.36]) for (const z of [-0.27, 0.27]) box(p, frame, x, 0.37, z, 0.1, 0.74, 0.1, 0.022)
  box(p, '#4b3a2c', 0, 0.36, 0, 0.64, 0.56, 0.47)
  for (let j = 0; j < 4; j++) {
    const c = j % 2 ? shade : plank,
      y = 0.16 + j * 0.148
    for (const z of [-0.277, 0.277]) box(p, c, 0, y, z, 0.64, 0.136, 0.055, 0.018)
    for (const x of [-0.366, 0.366]) box(p, c, x, y, 0, 0.055, 0.136, 0.46, 0.018)
  }
  for (const z of [-0.3, 0.3]) box(p, frame, 0, 0.71, z, 0.84, 0.075, 0.09, 0.02)
  for (const x of [-0.385, 0.385]) box(p, frame, x, 0.71, 0, 0.09, 0.075, 0.6, 0.02)
  const badge = group(p, 0, 0.385, 0.31)
  cyl(badge, frame, 0, 0, 0, 0.212, 0.03, 0.212, 24).rotation.x = turn
  cyl(badge, '#3f8a66', 0, 0, 0.012, 0.184, 0.026, 0.184, 24).rotation.x = turn
  arrows(group(badge, 0, 0, 0.032), 0.107)
  // The lid is hinged at the back and stands open while there is something inside.
  const lid = group(p, 0, 0.745, -0.3).setRotation(full ? -1.16 : 0, 0, 0)
  box(lid, frame, 0, 0.03, 0.3, 0.86, 0.06, 0.66, 0.022)
  for (let j = 0; j < 3; j++) box(lid, j % 2 ? shade : plank, 0, 0.064, 0.115 + j * 0.19, 0.76, 0.045, 0.176, 0.016)
  rod(lid, metal, [-0.13, 0.105, 0.52], [0.13, 0.105, 0.52], 0.02)
  for (const x of [-0.13, 0.13]) ball(lid, metal, x, 0.094, 0.52, 0.028)
  for (const x of [-0.25, 0.25]) cyl(p, metal, x, 0.75, -0.325, 0.026, 0.12, 0.026, 8).rotation.z = turn
  if (!full) return
  cropPiece(p, 'watermelon', -0.17, 0.76, -0.06).setRotation(0, 0.5, 0.2)
  cropPiece(p, 'tomato', 0.06, 0.76, 0.13, 1.05)
  cropPiece(p, 'tomato', -0.07, 0.74, 0.2, 0.9)
  fruitModel(p, 'apple', 0.23, 0.74, 0.08, 0.62)
  cropPiece(p, 'corn', 0.13, 0.84, -0.11).setRotation(-0.2, 0, -0.45)
  cropPiece(p, 'carrot', -0.24, 0.8, 0.16, 0.9).setRotation(0.5, 0, 0.7)
}
