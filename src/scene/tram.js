import { TRAM_SCALE, TRAM_SEAT, platformPost, platformSides, trackEnds, trackPoint } from '../game/tram.js'
import { box, ball, cyl, group, rod, turn } from './shapes.js'

const teal = '#12877e', deep = '#15565b', ivory = '#fff2cb', red = '#e85939'
const brass = '#ffbb49', iron = '#384451', wood = '#ac623d'

// Leave room for a cab swinging out of the next curve. Keep the wide
// enamel disc above the roof and only the slender pole alongside it.
export function signOffset(mask, side = platformSides(mask)[0]) {
  if (!side) return { x: 0, y: 2.83, z: 0 }
  return { ...platformPost(side), y: 2.14 }
}

function platform(p, side) {
  const deck = group(p, side.x, 0, side.z)
  if (side.x && !side.z) deck.rotation.y = -side.x * turn
  else if (side.z === 1) deck.rotation.y = Math.PI
  box(deck, deep, 0, 0.024, 0, 0.98, 0.104, 0.98, 0.046)
  for (let i = 0; i < 5; i++)
    box(deck, i % 2 ? '#e9a05d' : '#f5b571', 0, 0.087, i * 0.19 - 0.38, 0.965, 0.049, 0.184, 0.013)
  // High-visibility boarding edge facing the rails.
  box(deck, brass, 0, 0.114, 0.389, 0.93, 0.016, 0.122)
  for (let i = -2; i <= 2; i++)
    box(deck, ivory, i * 0.178, 0.125, 0.389, 0.105, 0.01, 0.082)
}

function stopSign(p, mask, side) {
  const { x, y, z } = signOffset(mask, side)
  if (side) {
    platform(p, side)
    const post = group(p, x, 0.11, z)
    cyl(post, deep, 0, 0.13, 0, 0.118, 0.26, 0.088)
    cyl(post, teal, 0, 1.02, 0, 0.047, 1.89)
    for (const h of [0.29, 0.83, 1.52]) cyl(post, brass, 0, h, 0, 0.061, 0.05)
  }
  // A boxed-in stop still has a marker above the pantograph, without
  // planting a pole in the track, a building or another station.
  const badge = group(p, x, y, z)
  ball(badge, brass, 0, 0.34, 0, 0.084)
  // Timetable and two-sided enamel badge with a tiny tram pictogram.
  for (const d of [-1, 1]) {
    const face = group(badge)
    if (d < 0) face.rotation.y = Math.PI
    if (side) {
      box(face, deep, 0, -0.98, 0.026, 0.25, 0.35, 0.06, 0.024)
      box(face, ivory, 0, -0.98, 0.057, 0.21, 0.31, 0.016)
      for (let j = 0; j < 4; j++)
        box(face, j ? teal : red, 0, -0.878 - j * 0.064, 0.068, j ? 0.136 : 0.18, 0.027, 0.008)
    }
    cyl(face, ivory, 0, 0, 0.032, 0.328, 0.068, 0.328, 28).rotation.x = turn
    cyl(face, red, 0, 0, 0.07, 0.282, 0.018, 0.282, 28).rotation.x = turn
    box(face, ivory, 0, 0.015, 0.084, 0.297, 0.275, 0.04, 0.02)
    box(face, deep, 0, 0.05, 0.109, 0.22, 0.098, 0.012)
    box(face, ivory, 0, 0.184, 0.087, 0.14, 0.032, 0.024)
    for (const k of [-1, 1]) {
      ball(face, red, 0.081 * k, -0.066, 0.111, 0.028)
      box(face, ivory, 0.09 * k, -0.15, 0.086, 0.034, 0.1, 0.022).rotation.z = k * 0.65
    }
  }
}

export function trackModel(p, id, mask = 3, side) {
  const ends = trackEnds(mask)
  const bend = ends[0][0] + ends[1][0] || ends[0][1] + ends[1][1]
  if (id === 'bridge') {
    // A low timber deck keeps the rail heads level with the approach.
    for (let i = 0; i < 5; i++)
      box(p, i % 2 ? '#d58649' : '#eaa460', 0, -0.049, i * 0.2 - 0.4, 1.01, 0.15, 0.194)
  }
  const ties = bend ? 3 : 4
  for (let i = 0; i < ties; i++) {
    const at = trackPoint(ends, (i + 0.5) / ties)
    const tie = group(p, at.x, 0.046, at.z)
    tie.rotation.y = at.angle
    box(tie, i % 2 ? wood : '#bc7849', 0, 0, 0, 0.83, 0.066, 0.126)
    for (const d of [-1, 1]) box(tie, iron, d * 0.326, 0.038, 0, 0.043, 0.02, 0.05)
  }
  for (const d of [-1, 1]) {
    const edge = (t) => {
      const v = trackPoint(ends, t)
      return [v.x + d * 0.225 * Math.cos(v.angle), v.z - d * 0.225 * Math.sin(v.angle)]
    }
    const count = bend ? 8 : 1
    let [x, z] = edge(0)
    for (let i = 1; i <= count; i++) {
      const [nx, nz] = edge(i / count)
      const rail = group(p, (x + nx) / 2, 0, (z + nz) / 2)
      rail.rotation.y = Math.atan2(nx - x, nz - z)
      const length = Math.hypot(nx - x, nz - z) + (bend ? 0.008 : 0)
      box(rail, iron, 0, 0.095, 0, 0.073, 0.054, length)
      box(rail, '#c2d4d6', 0, 0.128, 0, 0.048, 0.016, length)
      x = nx
      z = nz
    }
  }
  if (id === 'tramStop') stopSign(p, mask, side === undefined ? platformSides(mask)[0] : side)
}

// The wheel gauge and the rider's seat are fixed. Enlarge the cabin and
// its sliding canopy around the seat.
function carriage(parent) {
  const { x, y, z } = TRAM_SCALE
  return group(parent, 0, TRAM_SEAT * (1 - y), 0).setScale(x, y, z)
}

// A double-ended sightseeing tram with a retractable center canopy.
export function tramModel(parent) {
  box(parent, iron, 0, 0.31, 0, 0.72, 0.19, 1.53, 0.06)
  const p = carriage(parent)
  box(p, deep, 0, 0.414, 0, 0.976, 0.145, 1.83, 0.06)
  box(p, wood, 0, 0.52, 0, 0.84, 0.09, 1.44)
  box(p, '#b84e34', 0, TRAM_SEAT - 0.066, 0, 0.82, 0.132, 0.398, 0.064)
  for (const d of [-1, 1]) {
    box(p, teal, 0, 0.617, d * 0.584, 0.96, 0.365, 0.622, 0.09)
    box(p, brass, 0, 0.527, d * 0.584, 0.968, 0.041, 0.632, 0.02)
    box(p, ivory, 0, 0.797, d * 0.584, 0.99, 0.085, 0.652, 0.04)
    for (const z of [-0.46, 0.46]) {
      cyl(parent, iron, d * 0.25, 0.265, z, 0.133, 0.16).rotation.z = turn
      cyl(parent, '#858b8e', d * 0.335, 0.265, z, 0.082, 0.03).rotation.z = turn
    }
    box(p, iron, 0, 0.357, d * 0.928, 0.89, 0.104, 0.107, 0.036)
    for (const x of [-0.29, 0.29]) {
      cyl(p, brass, x, 0.66, d * 0.911, 0.092, 0.069).rotation.x = turn
      ball(p, '#fffab3', x, 0.66, d * 0.953, 0.068, 0.068, 0.04).material = 'lit'
    }
    box(p, deep, 0, 0.667, d * 0.9, 0.238, 0.135, 0.036, 0.016)
    ball(p, brass, 0, 0.667, d * 0.923, 0.058, 0.058, 0.023)
    for (const z of [-0.76, -0.35, 0.35, 0.76])
      cyl(p, ivory, d * 0.413, 1.126, z, 0.046, 0.603)
    for (const z of [-0.55, 0.55]) {
      box(p, brass, d * 0.419, 1.369, z, 0.07, 0.07, 0.5, 0.028)
      box(p, '#509bad', d * 0.421, 1.096, z, 0.032, 0.485, 0.4)
      box(p, '#92d8dd', d * 0.441, 1.134, z, 0.016, 0.399, 0.33)
      box(p, '#def8ed', d * 0.453, 1.174, z, 0.009, 0.218, 0.044).rotation.x = -0.49 * d
      box(p, brass, d * 0.483, 0.668, z, 0.028, 0.094, 0.094).rotation.x = 0.785
    }
    box(p, brass, d * 0.457, 0.89, 0, 0.048, 0.042, 0.63, 0.02)
    box(p, wood, d * 0.482, 0.435, 0, 0.144, 0.071, 0.57, 0.023)
    for (const z of [-0.793, 0.793]) {
      box(p, '#538ca4', d * 0.199, 1.12, z, 0.341, 0.52, 0.042)
      box(p, '#9bdce6', d * 0.199, 1.15, z + Math.sign(z) * 0.024, 0.308, 0.414, 0.024)
      box(p, '#e0f7ee', d * 0.188, 1.2, z + Math.sign(z) * 0.04, 0.041, 0.214, 0.008).rotation.z = -0.51
    }
  }
  for (const z of [-0.795, 0.795]) {
    box(p, ivory, 0, 1.11, z, 0.065, 0.565, 0.07)
    box(p, ivory, 0, 1.381, z, 0.889, 0.069, 0.102, 0.031)
  }
  // Red sunshades, destination board, and a brass diamond pantograph.
  for (const d of [-1, 1]) {
    box(p, deep, 0, 1.418, d * 0.714, 1.069, 0.089, 0.493, 0.043)
    box(p, red, 0, 1.491, d * 0.714, 1.065, 0.143, 0.49, 0.07)
  }
  box(p, deep, 0, 1.567, 0.83, 0.53, 0.192, 0.148, 0.039)
  box(p, ivory, 0, 1.57, 0.907, 0.424, 0.123, 0.015)
  for (const x of [-0.12, 0, 0.12]) box(p, red, x, 1.57, 0.916, 0.083, 0.062, 0.018)
  box(p, iron, 0, 1.608, -0.697, 0.44, 0.091, 0.25, 0.033)
  for (const x of [-0.115, 0.115]) {
    for (const d of [-1, 1]) {
      const joint = [x, 1.874, -0.697 + d * 0.244]
      rod(p, brass, [x, 1.64, -0.697], joint, 0.024)
      rod(p, iron, joint, [x, 2.088, -0.697], 0.023)
      ball(p, brass, ...joint, 0.036)
    }
  }
  box(p, iron, 0, 2.105, -0.697, 0.659, 0.05, 0.076, 0.023)
}

export function tramCanopy(parent) {
  const p = carriage(parent)
  box(p, deep, 0, 1.418, 0, 1.064, 0.084, 1.059, 0.04)
  box(p, red, 0, 1.49, 0, 1.062, 0.14, 1.076, 0.068)
  for (const x of [-0.34, -0.17, 0, 0.17, 0.34])
    box(p, '#ff8260', x, 1.566, 0, 0.042, 0.021, 0.861, 0.01)
  for (const d of [-1, 1]) {
    box(p, ivory, 0.421 * d, 1.108, 0, 0.056, 0.539, 0.678)
    box(p, teal, 0.422 * d, 0.669, 0, 0.102, 0.372, 0.585)
    for (const z of [-0.153, 0.153]) {
      box(p, '#65abb9', 0.45 * d, 1.103, z, 0.024, 0.433, 0.257, 0.012)
      box(p, '#a0d9dd', 0.467 * d, 1.138, z, 0.013, 0.357, 0.212)
      box(p, brass, 0.478 * d, 0.7, z, 0.024, 0.038, 0.124)
    }
  }
}
