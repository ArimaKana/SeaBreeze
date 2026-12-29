import assert from 'node:assert/strict'
import test from 'node:test'
import { BoundingBox, Vector3 } from '@galacean/engine-math'
import { coasterCourse, coasterHills, loopProblem } from '../src/game/coaster.js'
import { STEP } from '../src/game/landform.js'
import { wallPath } from '../src/game/walls.js'
import { Horizon } from '../src/scene/curve.js'

const prevWindow = globalThis.window
globalThis.window ??= {}
const { group, join } = await import('../src/scene/shapes.js')
const { coasterSectionModel, railPlacement } = await import('../src/scene/coaster.js')
if (prevWindow === undefined) delete globalThis.window

// Use the real baked geometry, including the sub-sections of each inversion.
// Only the upload to WebGL is replaced here.
function tile(section) {
  const root = group(), parts = []
  coasterSectionModel(root, section)
  root.collect(null, parts)
  const geometry = join(parts.map((p) => p.geom))
  const vectors = (data) => Array.from({ length: data.length / 3 }, (_, i) => new Vector3().copyFromArray(data, i * 3))
  const points = vectors(geometry.positions), normals = vectors(geometry.normals)
  let uploads = 0
  const placement = railPlacement(section, {
    bounds: new BoundingBox(), getPositions: () => points, getNormals: () => normals,
    setPositions() {}, setNormals() {}, uploadData() { uploads++ },
  }, geometry)
  // The first three tubes are the centre spine and the left and right rails.
  const ring = parts[0].geom.positions.length / (3 * section.samples.length)
  const ends = [[], []]
  for (let tube = 0; tube < 3; tube++) {
    const start = ring * section.samples.length * tube
    for (let j = 0; j < ring; j++) {
      ends[0].push(start + j)
      ends[1].push(start + j + ring * (section.samples.length - 1))
    }
  }
  return (curve) => {
    const matrix = placement(curve, STEP)
    const normal = matrix.clone().invert().transpose()
    const [start, end] = ends.map((indices) => indices.map((i) => ({
      point: points[i].clone().transformCoordinate(matrix),
      normal: normals[i].clone().transformNormal(normal).normalize(),
    })))
    return { start, end, uploads }
  }
}

test('rendered rails meet through an uphill S bend, drive changes, inversions and the station as the camera moves', () => {
  const corners = [[17, 31], [17, 29], [20, 29], [20, 30], [25, 30], [25, 35], [17, 35]].map(([x, z]) => ({ x, z }))
  const path = coasterHills(corners.flatMap((p, i) =>
    [p, ...wallPath(p, corners[(i + 1) % corners.length])].slice(0, -1)))
  for (const p of path) {
    p.drive = p.x === 21 && p.z === 30 ? 'boost' : 'normal'
    if (p.x === 23 && p.z === 30) p.stunt = 'left'
    if (p.x === 21 && p.z === 35) p.stunt = 'loop'
  }
  assert.equal(loopProblem(path), '')
  const tiles = []
  for (const part of coasterCourse(path).sections) {
    for (let i = 0; i < part.samples.length - 1; i += 8)
      tiles.push(tile({ ...part, samples: part.samples.slice(i, i + 9) }))
  }
  const curve = new Horizon()
  const flat = tiles.map((place) => place(curve))
  let expectedUploads = 0
  for (const view of [[19.5, 27, 5.45, false], [22, 34, 5.45, false], [21, 31, 9, false], [17, 31, 12.4, true]]) {
    const depth = curve.depth
    curve.follow(...view)
    if (depth !== curve.depth) expectedUploads++
    const placed = tiles.map((place) => place(curve))
    for (const [i, current] of placed.entries()) {
      assert.equal(current.uploads, expectedUploads)
      const next = placed[(i + 1) % placed.length]
      for (const [j, end] of current.end.entries()) {
        const { x, y, z } = flat[i].end[j].point
        const seam = `tile ${i}, vertex ${j}, view ${view}`
        assert(Vector3.distance(end.point, new Vector3(x, y + curve.height(x, z), z)) < 1e-5)
        assert(Vector3.distance(end.point, next.start[j].point) < 1e-5, 'gap at ' + seam)
        assert(Vector3.distance(end.normal, next.start[j].normal) < 1e-5, 'normal mismatch at ' + seam)
      }
    }
  }
})
