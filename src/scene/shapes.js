import { MeshRenderer, PBRMaterial, RenderFace } from '@galacean/engine-core'
import { Vector3 } from '@galacean/engine-math'
import {
  GeomNode,
  sphereGeom,
  cylinderGeom,
  torusGeom,
  boxGeom,
  latheGeom,
  paintGeom,
  quatFromUnitVectors,
  createModelMesh,
  clamp,
  planeGeom,
  createCanvasTexture,
} from './geometry.js'

export const PI = Math.PI,
  turn = PI / 2,
  tau = PI * 2
export const group = (parent, x = 0, y = 0, z = 0) => {
  const m = new GeomNode().setPosition(x, y, z)
  parent?.add(m)
  return m
}
export function shape(p, geo, color, x = 0, y = 0, z = 0, mat = 'clay') {
  const node = new GeomNode(color ? paintGeom(geo, color) : geo, mat)
  p.add(node)
  return node.setPosition(x, y, z)
}
export function ball(p, c, x, y, z, a, b = a, d = a, s = 10) {
  return shape(p, sphereGeom(1, s, Math.max(5, Math.floor(s * 0.66))), c, x, y, z).setScale(a, b, d)
}
export const cyl = (p, c, x, y, z, r, h, t = r, s = 14) => shape(p, cylinderGeom(t, r, h, s), c, x, y, z)
export const lathe = (p, c, x, y, z, points, s = 20) => shape(p, latheGeom(points, s), c, x, y, z)
export const ring = (p, c, x, y, z, r, width, n = 24) => shape(p, torusGeom(r, width, 6, n), c, x, y, z)
export function rod(p, c, a, b, r, t = r, s = 9) {
  const axis = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const m = cyl(p, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, axis.length(), t, s)
  m.quaternion = quatFromUnitVectors(new Vector3(0, 1, 0), axis.normalize())
  return m
}
export function box(p, c, x, y, z, w, h, d, r = 0) {
  return shape(p, r ? roundBox(w, h, d, r) : boxGeom(w, h, d), c, x, y, z)
}
function roundBox(w, h, d, r) {
  const half = [w / 2, h / 2, d / 2],
    pos = [],
    nor = [],
    uv = [],
    idx = []
  r = Math.min(...half, r) * 0.995
  const extent = half.map((a) => a - r)
  for (let k = 0; k < 3; k++)
    for (const side of [-1, 1]) {
      const u = (k + 1) % 3,
        v = (k + 2) % 3
      const start = pos.length / 3
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const q = [0, 0, 0]
          q[k] = side * half[k]
          q[u] = [-half[u], -extent[u], extent[u], half[u]][j]
          q[v] = [-half[v], -extent[v], extent[v], half[v]][i]
          const center = q.map((a, b) => clamp(a, -extent[b], extent[b]))
          const n = q.map((a, b) => a - center[b]),
            len = Math.hypot(...n)
          for (let b = 0; b < 3; b++) {
            pos.push(center[b] + (r * n[b]) / len)
            nor.push(n[b] / len)
          }
          uv.push(j / 3, i / 3)
          if (i < 3 && j < 3) {
            const a = start + 4 * i + j
            if (side === 1) idx.push(a, a + 1, a + 5, a, a + 5, a + 4)
            else idx.push(a, a + 5, a + 1, a, a + 4, a + 5)
          }
        }
    }
  return {
    positions: new Float32Array(pos),
    normals: new Float32Array(nor),
    uvs: new Float32Array(uv),
    indices: new Uint16Array(idx),
  }
}
export function canvas2d(w, h = w) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')
}
export function surface(engine, canvas, opts) {
  const mat = new PBRMaterial(engine)
  mat.roughness = 0.96
  mat.metallic = 0
  mat.specularIntensity = 0.14
  mat.renderFace = RenderFace.Double
  if (canvas) mat.baseTexture = createCanvasTexture(engine, canvas, opts)
  return mat
}
export function picture(p, mat, x, y, z, w, h) {
  return shape(p, planeGeom(w, h), null, x, y, z, mat)
}
export function join(list) {
  const count = list.reduce((n, g) => n + g.positions.length / 3, 0)
  const indices = new (count > 65535 ? Uint32Array : Uint16Array)(
    list.reduce((n, g) => n + (g.indices?.length || g.positions.length / 3), 0),
  )
  const positions = new Float32Array(count * 3),
    normals = new Float32Array(count * 3)
  const uvs = new Float32Array(count * 2),
    colors = new Float32Array(count * 4)
  let v = 0,
    i = 0
  for (const g of list) {
    const n = g.positions.length / 3
    positions.set(g.positions, 3 * v)
    if (g.normals) normals.set(g.normals, 3 * v)
    if (g.uvs) uvs.set(g.uvs, 2 * v)
    if (g.colors) colors.set(g.colors, 4 * v)
    else colors.fill(1, v * 4, (v + n) * 4)
    if (g.indices) for (const j of g.indices) indices[i++] = v + j
    else for (let j = 0; j < n; j++) indices[i++] = v + j
    v += n
  }
  return { positions, normals, uvs, colors, indices }
}
// Bake once per model and share the indexed meshes and materials across the island.
export function library(engine) {
  const base = surface(engine),
    glow = surface(engine),
    cache = new Map()
  function bake(node) {
    const batches = new Map(),
      parts = []
    node.collect(null, parts)
    for (const part of parts) {
      const mat = part.material === 'lit' ? glow : typeof part.material === 'string' ? base : part.material
      if (!batches.has(mat)) batches.set(mat, [])
      batches.get(mat).push(part.geom)
    }
    return Array.from(batches, ([mat, list]) => ({ mat, mesh: createModelMesh(engine, join(list)) }))
  }
  function spawn(parent, id, make, cast = true, receive = true, makeShadow = null) {
    let batches = cache.get(id)
    if (!batches) {
      const node = group()
      make(node)
      batches = bake(node)
      if (makeShadow && batches.length === 1 && 'shadowMesh' in MeshRenderer.prototype) {
        const proxy = group(), parts = []
        makeShadow(proxy)
        proxy.collect(null, parts)
        batches[0].shadow = createModelMesh(engine, join(parts.map((part) => part.geom)))
      }
      cache.set(id, batches)
    }
    const entity = parent.createChild(id)
    for (const { mesh, mat, shadow } of batches) {
      const r = entity.createChild('mesh').addComponent(MeshRenderer)
      r.mesh = mesh
      if (shadow) {
        r.shadowMesh = shadow
        r.shadowMeshMaxHeight = 0.35
      }
      r.setMaterial(mat)
      r.enableVertexColor = true
      r.castShadows = cast
      r.receiveShadows = receive
    }
    return entity
  }
  function release(entity) {
    const batches = cache.get(entity.name)
    cache.delete(entity.name)
    entity.destroy()
    for (const b of batches || []) {
      b.mesh.destroy()
      b.shadow?.destroy()
    }
  }
  return { engine, spawn, base, glow, release }
}
