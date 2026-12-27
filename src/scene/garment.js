import { MeshRenderer, Skin, SkinnedMeshRenderer } from '@galacean/engine-core'
import { Matrix, Vector4 } from '@galacean/engine-math'
import { createModelMesh } from './geometry.js'

// Both garments have one fixed root and two moving children (arms or hems).
// Work in the root's space so moving the whole avatar never affects the bind.
function clothDeformer(mesh, geom, bones, inverseBind, weights) {
  const positions = mesh.getPositions()
  const normals = mesh.getNormals()
  // Most vertices on a ring share weights. Blend and invert once per
  // distinct set, and leave the stationary chest and waistband untouched.
  const groups = new Map()
  weights.forEach(([fixed, first, second], i) => {
    if (fixed === 1) return
    const key = fixed + ',' + second
    if (!groups.has(key)) groups.set(key, { fixed, ratio: second / (first + second), indices: [] })
    groups.get(key).indices.push(i)
  })
  const batches = [...groups.values()]
  const a = new Matrix(), b = new Matrix(), blend = new Matrix(), normal = new Matrix(), identity = new Matrix()
  return () => {
    Matrix.multiply(bones[0].transform.localMatrix, inverseBind[0], a)
    Matrix.multiply(bones[1].transform.localMatrix, inverseBind[1], b)
    for (const { fixed, ratio, indices } of batches) {
      Matrix.lerp(a, b, ratio, blend)
      if (fixed) Matrix.lerp(blend, identity, fixed, blend)
      Matrix.invert(blend, normal)
      normal.transpose()
      for (const i of indices) {
        positions[i].copyFromArray(geom.positions, 3 * i).transformToVec3(blend)
        normals[i].copyFromArray(geom.normals, 3 * i).transformNormal(normal)
      }
    }
    mesh.setPositions(positions)
    mesh.setNormals(normals)
    mesh.uploadData(false)
  }
}

export function bindGarment(root, name, geom, bones, weights, material, vertexColor) {
  const entity = root.createChild(name)
  const inverseBind = bones.map((bone) => bone.transform.localMatrix.clone().invert())
  // Some mobile WebViews lose both skinned surfaces while the rigid trim
  // still renders. Keep the same weights and poses, using a regular PBR mesh
  // on touch screens so clothing doesn't depend on the joint shader variant.
  const touch = matchMedia('(pointer:coarse)').matches
  const renderer = entity.addComponent(touch ? MeshRenderer : SkinnedMeshRenderer)
  renderer.setMaterial(material)
  renderer.enableVertexColor = vertexColor
  if (touch) {
    const mesh = createModelMesh(root.engine, geom, { releaseData: false })
    renderer.mesh = mesh
    return { mesh, bounds: mesh.bounds, deform: clothDeformer(mesh, geom, bones, inverseBind, weights) }
  }
  const skin = new Skin(name)
  skin.rootBone = root
  skin.bones = [root, ...bones]
  skin.inverseBindMatrices = [new Matrix(), ...inverseBind]
  renderer.mesh = createModelMesh(root.engine, geom, {
    boneIndices: Array(weights.length).fill(new Vector4(0, 1, 2, 0)),
    boneWeights: weights.map(([a, b, c]) => new Vector4(a, b, c, 0)),
  })
  renderer.skin = skin
  return { mesh: renderer.mesh, bounds: renderer.localBounds }
}
