import assert from 'node:assert/strict'
import test from 'node:test'
import { key } from '../src/game/catalog.js'
import { platformClear, platformSides, trackEnds, trackPoint, TRAM_SEAT } from '../src/game/tram.js'

// Only Galacean's module initialization needs a window. Measure baked parts
// from the same models used in the scene, without requiring a WebGL context.
const prevWindow = globalThis.window
globalThis.window ??= {}
const { group } = await import('../src/scene/shapes.js')
const { computeBounds } = await import('../src/scene/geometry.js')
const { trackModel, tramModel, tramCanopy, signOffset } = await import('../src/scene/tram.js')
if (prevWindow === undefined) delete globalThis.window

function parts(root) {
  const meshes = []
  root.collect(null, meshes)
  return meshes.map(({ geom }) => {
    const { min, max } = computeBounds(geom)
    return {
      x: (min.x + max.x) / 2, z: (min.z + max.z) / 2,
      w: (max.x - min.x) / 2, d: (max.z - min.z) / 2,
      bottom: min.y, top: max.y,
    }
  })
}

const car = group()
tramModel(car)
tramCanopy(car)
const body = parts(car)

test('larger cabin keeps the wheel gauge, seat height and canopy alignment', () => {
  const { min, max } = car.computeBounds()
  assert(max.x - min.x > 1.2 && max.z - min.z > 2.3)
  const wheels = body.filter((p) => p.bottom < 0.14)
  assert.equal(wheels.length, 4)
  assert(wheels.every((p) => Math.abs(Math.abs(p.x) - 0.25) < 1e-5 && p.bottom > 0.13))
  assert(body.some((p) => p.w > 0.45 && p.z === 0 && Math.abs(p.top - TRAM_SEAT) < 1e-5))
  const roofs = body.filter((p) => p.w > 0.6 && p.top > 1.6)
  assert.equal(roofs.length, 3)
  assert(roofs.every((p) => Math.abs(p.top - roofs[0].top) < 0.005))
})

// Separating axes for each moving part and the fixed station fixtures.
function clears(station, x, z, angle) {
  const c = Math.cos(angle), s = Math.sin(angle)
  for (const a of body) {
    const cx = x + a.x * c + a.z * s, cz = z - a.x * s + a.z * c
    for (const b of station) {
      if (a.top < b.bottom || a.bottom > b.top) continue
      const dx = b.x - cx, dz = b.z - cz
      if (Math.abs(dx) > b.w + Math.abs(c) * a.w + Math.abs(s) * a.d ||
          Math.abs(dz) > b.d + Math.abs(s) * a.w + Math.abs(c) * a.d ||
          Math.abs(dx * c - dz * s) > a.w + Math.abs(c) * b.w + Math.abs(s) * b.d ||
          Math.abs(dx * s + dz * c) > a.d + Math.abs(s) * b.w + Math.abs(c) * b.d) continue
      return false
    }
  }
  return true
}

test('both ends of the car clear platforms, posts and badges on straights and through adjacent bends', () => {
  const masks = [3, 12, 5, 6, 9, 10]
  for (const mask of masks) {
    const ends = trackEnds(mask)
    const tiles = [[0, 0, ends]]
    for (const [x, z] of ends)
      for (const next of masks.map(trackEnds))
        if (next.some(([dx, dz]) => dx === -x && dz === -z)) tiles.push([x, z, next])
    for (const side of [...platformSides(mask), null]) {
      for (const [x, z, path] of tiles) {
        const rails = new Map([[key(x, z), { mask: path[0][2] | path[1][2] }]])
        const at = { x: 0, z: 0 }
        const layout = side && !platformClear(rails, at, side) ? { ...side, narrow: true } : side
        if (layout) assert(platformClear(rails, at, layout))
        const stop = group()
        trackModel(stop, 'tramStop', mask, layout)
        // Only the rail head (which contacts the wheels) is excluded.
        const station = parts(stop).filter((p) => p.bottom < 0.119 || p.top > 0.14)
        const badge = signOffset(mask, layout)
        assert(station.some((p) => p.w > 0.3 && Math.abs(p.x - badge.x) < 1e-5 && p.top > badge.y))
        for (let i = 0; i <= 32; i++) {
          const pt = trackPoint(path, i / 32)
          for (const direction of [0, Math.PI])
            assert(clears(station, pt.x + x, pt.z + z, pt.angle + direction),
              JSON.stringify({ mask, layout, x, z, path, i, direction }))
        }
      }
    }
  }
})
