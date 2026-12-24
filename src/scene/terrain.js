import { cascadeMaterial } from './water.js'
import { coastZ, OUTER_MARGIN } from '../game/town.js'
import { MeshRenderer, ModelMesh, MeshTopology } from '@galacean/engine-core'
import { Vector2, Vector3, Quaternion } from '@galacean/engine-math'
import { quatFromEulerXYZ } from './geometry.js'
import { canvas2d, surface } from './shapes.js'
import { seasonColors } from './seasons.js'

// Land and its placement grid share the same rounded terrace topology.
export function rollingSurface(lib, parent, id, ctx, size, kind = 'land') {
  const entity = parent.createChild(id)
  const grid = kind === 'grid',
    sea = kind === 'sea'
  const mat = surface(lib.engine, ctx.canvas, { repeat: grid || sea })
  mat.isTransparent = grid
  const renderer = entity.addComponent(MeshRenderer)
  renderer.setMaterial(mat)
  renderer.castShadows = false
  renderer.receiveShadows = !grid
  let mesh,
    deepMesh,
    pos,
    nor,
    base,
    version = -1,
    previous
  function rebuild(shape) {
    pos = []
    nor = []
    base = []
    const uv = [],
      indices = [],
      deepIndices = []
    function vertex(x, z, y, u = x, v = z) {
      pos.push(new Vector3(x, y, z))
      base.push(y)
      nor.push(new Vector3(0, 1, 0))
      const tile = grid ? 1 : sea ? 8.5 : size
      uv.push(new Vector2(((grid ? x : u) + 0.5) / tile, 1 - ((grid ? z : v) + 0.5) / tile))
    }
    if (sea) {
      // Southern coastal bay stretching east and west along the curving shoreline.
      // Start one row north outside [0..size] so the animated outer beach tide
      // washes seamlessly past x = -0.5 and x = 49.5 without any horizontal step.
      const margin = OUTER_MARGIN,
        n = size + margin * 2,
        stride = n + 1
      for (let z = size - 1; z <= size + margin; z++)
        for (let x = -margin; x <= size + margin; x++) {
          const i = pos.length
          const wx = x - 0.5,
            wz = z - 0.5
          const playableRim = z === size && x >= 0 && x <= size
          const c = wz - coastZ(wx)
          const t = Math.max(0, Math.min(1, (c - 0.05) / 1.25))
          const smooth = t * t * (3 - 2 * t)
          const y = playableRim ? 0 : c <= 0.05 ? 0 : -0.119 * smooth
          vertex(wx, wz, y)
          if (x === size + margin || z === size + margin) continue
          // Inside [0..size], Currents already draws the beach tide on row size - 1.
          if (z === size - 1 && x >= 0 && x < size) continue
          // Skip quads sitting completely inland behind the curving headlands.
          if (wz + 1 < coastZ(wx) - 1.2 && wz + 1 < coastZ(wx + 1) - 1.2) continue
          indices.push(i, i + stride, i + 1, i + 1, i + stride, i + stride + 1)
          // Keep the opaque dark-sea fog backing clear of the dry outer sand strip.
          if ((x >= 0 && x < size && z >= size) || wz >= coastZ(wx + 0.5) + 0.35) {
            deepIndices.push(i, i + stride, i + 1, i + 1, i + stride, i + stride + 1)
          }
        }
    } else {
      for (const pt of shape.points) vertex(...pt)
    }
    const old = mesh,
      oldDeep = deepMesh
    mesh = new ModelMesh(lib.engine)
    const faces = sea ? indices : shape.triangles
    mesh.setPositions(pos)
    mesh.setUVs(uv)
    mesh.setIndices(pos.length > 65535 ? new Uint32Array(faces) : new Uint16Array(faces))
    mesh.addSubMesh(0, faces.length, MeshTopology.Triangles)
    mesh.bounds.min.set(-OUTER_MARGIN - 2, -560, -OUTER_MARGIN - 2)
    mesh.bounds.max.set(size + OUTER_MARGIN + 2, 12, size + OUTER_MARGIN + 2)
    if (sea) {
      deepMesh = new ModelMesh(lib.engine)
      deepMesh.setPositions(pos)
      deepMesh.setUVs(uv)
      deepMesh.setIndices(pos.length > 65535 ? new Uint32Array(deepIndices) : new Uint16Array(deepIndices))
      deepMesh.addSubMesh(0, deepIndices.length, MeshTopology.Triangles)
      deepMesh.bounds.min.set(-OUTER_MARGIN - 2, -560, -OUTER_MARGIN - 2)
      deepMesh.bounds.max.set(size + OUTER_MARGIN + 2, 12, size + OUTER_MARGIN + 2)
      renderer.mesh = deepMesh
    } else {
      deepMesh = null
      renderer.mesh = mesh
    }
    old?.destroy()
    oldDeep?.destroy()
  }
  function bend(curve, shape) {
    if (version === curve.version && previous === shape) return
    if (!mesh || previous !== shape) rebuild(shape)
    previous = shape
    version = curve.version
    for (let i = 0; i < pos.length; i++) {
      const p = pos[i]
      p.y = curve.height(p.x, p.z) + base[i] + (grid ? 0.015 : 0)
      nor[i].set(2 * curve.side * (p.x - curve.x), 1, 2 * curve.depth * (p.z - curve.z)).normalize()
    }
    mesh.setPositions(pos)
    mesh.setNormals(nor)
    mesh.uploadData(false)
    if (deepMesh) {
      deepMesh.setPositions(pos)
      deepMesh.setNormals(nor)
      deepMesh.uploadData(false)
    }
  }
  return {
    entity,
    mat,
    ctx,
    bend,
    get mesh() {
      return mesh
    },
  }
}

function bankTexture(season) {
  const c = canvas2d(256, 128)
  const grass = seasonColors[season].grass
  const g = c.createLinearGradient(0, 0, 0, 128)
  for (const [at, color] of [
    [0, '#976039'],
    [0.23, '#e8ae67'],
    [0.61, '#d89054'],
    [1, '#ae6337'],
  ])
    g.addColorStop(at, color)
  c.fillStyle = g
  c.fillRect(0, 0, 256, 128)
  for (let i = 0; i < 41; i++) {
    const x = (i * 111) % 256,
      y = 28 + ((i * 87) % 93)
    c.fillStyle = i % 2 ? '#81462835' : '#ffda8b76'
    c.beginPath()
    c.ellipse(x, y, 4 + (i % 9), 2 + (i % 4), 0, 0, Math.PI * 2)
    c.fill()
  }
  for (const [color, h] of [
    ['#74442866', 25],
    [grass[1], 18],
    [grass[3], 12],
  ]) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0, 0)
    for (let x = 0; x <= 256; x += 4)
      c.lineTo(x, h + Math.sin((x * Math.PI) / 32) * 3 + Math.sin((x * Math.PI) / 16) * 2)
    c.lineTo(256, 0)
    c.fill()
  }
  return c.canvas
}

export function cliffFaces(lib, parent, season) {
  const entity = parent.createChild('banks')
  const renderer = entity.addComponent(MeshRenderer)
  const bank = surface(lib.engine, bankTexture(season))
  renderer.setMaterial(bank)
  function setSeason(next) {
    if (next === season) return
    season = next
    bank.baseTexture.setImageSource(bankTexture(season), 0, true)
    bank.baseTexture.generateMipmaps()
  }
  const falls = cascadeMaterial(lib.engine)
  renderer.setMaterial(1, falls)
  renderer.castShadows = true
  let pos = [],
    heights = [],
    mesh,
    revision = -1,
    stamp = -1
  function rebuild(a) {
    const normals = [],
      uv = [],
      indices = [],
      streams = []
    pos = []
    heights = []
    function vertex(x, z, y, dx, dz, u, v) {
      pos.push(new Vector3(x, y, z))
      heights.push(y)
      normals.push(new Vector3(dx, 0, dz))
      uv.push(new Vector2(u, v))
    }
    for (const { ends, top, bottom, water, length } of a.banks) {
      const i = pos.length
      for (const [j, [x, z, dx, dz]] of ends.entries()) {
        vertex(x, z, top, dx, dz, j * length, 1)
        vertex(x, z, bottom, dx, dz, j * length, 0)
      }
      const faces = water ? streams : indices
      faces.push(i, i + 2, i + 1, i + 2, i + 3, i + 1)
    }
    const previous = mesh
    mesh = new ModelMesh(lib.engine)
    mesh.setPositions(pos)
    mesh.setNormals(normals)
    mesh.setUVs(uv)
    mesh.setIndices(
      pos.length > 65535 ? new Uint32Array(indices.concat(streams)) : new Uint16Array(indices.concat(streams)),
    )
    mesh.addSubMesh(0, indices.length, MeshTopology.Triangles)
    if (streams.length) mesh.addSubMesh(indices.length, streams.length, MeshTopology.Triangles)
    mesh.bounds.min.set(-1, -300, -1)
    mesh.bounds.max.set(51, 4, 51)
    renderer.mesh = mesh
    previous?.destroy()
  }
  function bend(curve, shape, time, far, day, rain = 0) {
    falls.shaderData.setFloat('u_day', day)
    falls.shaderData.setFloat('u_tide', time)
    falls.shaderData.setFloat('u_fade', far)
    falls.shaderData.setFloat('u_rain', rain)
    if (revision === shape && stamp === curve.version) return
    if (revision !== shape) {
      rebuild(shape)
      revision = shape
    }
    stamp = curve.version
    for (let i = 0; i < pos.length; i++) {
      const p = pos[i]
      p.y = heights[i] + curve.height(p.x, p.z)
    }
    mesh.setPositions(pos)
    mesh.uploadData(false)
  }
  return { entity, bend, setSeason }
}

const tilt = new Quaternion(),
  spin = new Quaternion(),
  rotation = new Quaternion(),
  offset = new Vector3()

function surfaceTilt(curve, x, z, weight = 1) {
  const pitch = Math.atan(2 * curve.depth * (z - curve.z))
  const roll = -Math.atan(2 * curve.side * (x - curve.x) * Math.cos(pitch))
  quatFromEulerXYZ(pitch * weight, 0, roll * weight, tilt)
}

// Rotate around the surface normal, independently of the object's yaw.
export function place(curve, entity, x, z, angle = 0, y = 0, sway = 0) {
  const t = entity.transform
  t.setPosition(x, curve.surface(x, z) + y, z)
  if (!curve.depth) {
    t.setRotation(0, angle, sway)
    return
  }
  surfaceTilt(curve, x, z)
  quatFromEulerXYZ(0, (angle * Math.PI) / 180, (sway * Math.PI) / 180, spin)
  Quaternion.multiply(tilt, spin, rotation)
  t.rotationQuaternion = rotation
}

// A ride is rigid on the curved island. Rotate the seated character about
// the same base as the model instead of bending the ground under each seat.
export function placeRider(curve, entity, base, pose) {
  if (!curve.depth || !base || !pose) return
  const weight = pose.rideBlend ?? 1
  if (!weight) return
  const t = entity.transform
  const ground = curve.surface(base.x, base.z)
  const bend = curve.height(pose.x, pose.z) - curve.height(base.x, base.z)
  surfaceTilt(curve, base.x, base.z, weight)
  offset.set(pose.x - base.x, t.position.y - ground - bend * weight, pose.z - base.z)
  offset.transformByQuat(tilt)
  t.setPosition(base.x + offset.x, ground + offset.y, base.z + offset.z)
  Quaternion.multiply(tilt, t.rotationQuaternion, rotation)
  t.rotationQuaternion = rotation
}
