import {
  Buffer, BufferBindFlag, BufferMesh, BufferUsage, IndexFormat, VertexAttribute, VertexElement, VertexElementFormat,
  MeshRenderer, Skin, SkinnedMeshRenderer,
} from '@galacean/engine-core'
import { Matrix, Vector3, Vector4 } from '@galacean/engine-math'
import { createModelMesh, useCpuSkinning } from './geometry.js'

// Galacean calls this once per rendered frame after culling. Shadow and
// colour passes share one upload, even if the simulation took several steps.
class CpuAnimalRenderer extends MeshRenderer {
  _update(context) {
    super._update(context)
    this.deform()
  }
}

// Keep the clay and all its rigid details in one draw. Only positions and
// normals change per frame, so colours and triangle indices stay on the GPU.
function movingMesh(engine, { positions, colors, indices }) {
  const stream = new Buffer(engine, BufferBindFlag.VertexBuffer, positions.byteLength * 2, BufferUsage.Dynamic)
  const mesh = new BufferMesh(engine)
  mesh.setVertexElements([
    new VertexElement(VertexAttribute.Position, 0, VertexElementFormat.Vector3, 0),
    new VertexElement(VertexAttribute.Normal, 12, VertexElementFormat.Vector3, 0),
    new VertexElement(VertexAttribute.Color, 0, VertexElementFormat.Vector4, 1),
  ])
  mesh.setVertexBufferBinding(stream, 24)
  mesh.setVertexBufferBinding(new Buffer(engine, BufferBindFlag.VertexBuffer, colors), 16, 1)
  const format = indices instanceof Uint32Array ? IndexFormat.UInt32 : IndexFormat.UInt16
  mesh.setIndexBufferBinding(new Buffer(engine, BufferBindFlag.IndexBuffer, indices), format)
  mesh.addSubMesh(0, indices.length)
  return { mesh, stream }
}

function animalDeformer(root, stream, { geom, joints, weights }, bones, binds) {
  const { positions, normals } = geom
  const vertices = new Float32Array(positions.length * 2)
  const worldToLocal = new Matrix()
  const matrices = bones.map(() => new Matrix())
  const normalMatrices = bones.map(() => new Matrix())
  const blend = new Matrix(), inverse = new Matrix(), point = new Vector3()
  const parts = new Uint8Array(joints)
  // Up to four influences, packed strongest first. Precompute the fraction
  // each successive bone contributes to the running weighted average.
  const ratios = new Float32Array(weights.length)
  for (let i = 0; i < weights.length; i += 4) {
    let sum = weights[i]
    for (let j = i + 1; j < i + 4 && weights[j]; j++) {
      sum += weights[j]
      ratios[j] = weights[j] / sum
    }
  }

  return () => {
    // As in Galacean's Skin, take out the root transform. The renderer will
    // apply island placement, rotation and species scale to the posed mesh.
    Matrix.invert(root.transform.worldMatrix, worldToLocal)
    for (let i = 0; i < bones.length; i++) {
      Matrix.multiply(bones[i].transform.worldMatrix, binds[i], matrices[i])
      Matrix.multiply(worldToLocal, matrices[i], matrices[i])
      Matrix.invert(matrices[i], normalMatrices[i])
      normalMatrices[i].transpose()
    }
    for (let i = 0, v = 0; i < parts.length; i += 4, v += 3) {
      let transform = matrices[parts[i]], normal = normalMatrices[parts[i]]
      if (ratios[i + 1]) {
        for (let j = i + 1; j < i + 4 && ratios[j]; j++) {
          Matrix.lerp(transform, matrices[parts[j]], ratios[j], blend)
          transform = blend
        }
        // Match the shader's inverse transpose after blending. In particular
        // the peacock's train changes scale independently on each axis.
        Matrix.invert(transform, inverse)
        normal = inverse.transpose()
      }
      point.copyFromArray(positions, v).transformToVec3(transform).copyToArray(vertices, v * 2)
      point.copyFromArray(normals, v).transformNormal(normal).copyToArray(vertices, v * 2 + 3)
    }
    stream.setData(vertices)
  }
}

export function gpuBinding({ geom, joints, weights }) {
  const four = (flat) => Array.from({ length: flat.length / 4 }, (_, i) => new Vector4().copyFromArray(flat, i * 4))
  return { geom, boneIndices: four(joints), boneWeights: four(weights) }
}

export function bindAnimalSkin(root, material, data, bones, binds) {
  const cpu = useCpuSkinning()
  const renderer = root.createChild('skin').addComponent(cpu ? CpuAnimalRenderer : SkinnedMeshRenderer)
  if (cpu) {
    const { mesh, stream } = movingMesh(root.engine, data.geom)
    // Keep custom renderers together after the island's instanced shadow batches.
    renderer.priority = 1
    renderer.mesh = mesh
    renderer.deform = animalDeformer(root, stream, data, bones, binds)
  } else {
    const { geom, ...binding } = gpuBinding(data)
    const skin = new Skin(root.name)
    skin.rootBone = root
    skin.bones = bones
    skin.inverseBindMatrices = binds
    renderer.mesh = createModelMesh(root.engine, geom, binding)
    renderer.skin = skin
  }
  renderer.setMaterial(material)
  renderer.enableVertexColor = true
  // Room for a jump, a wagging tail and a peacock's train, up or folded.
  const bounds = cpu ? renderer.mesh.bounds : renderer.localBounds
  bounds.min.set(-0.75, -0.1, -0.9)
  bounds.max.set(0.75, 1.3, 0.6)
}
