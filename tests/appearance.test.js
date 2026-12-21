import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { colors, defaultLook, groups, randomLook } from '../src/game/look.js'
import { currentOutfit, wearGroups } from '../src/game/outfits.js'
import { rig, shirtMesh } from '../src/scene/shirt.js'
import { skirtWeights, skirtSeatedBones, applySkirtSkin } from '../src/scene/skirtRig.js'
import { MODEL_SCALE } from '../src/scene/gait.js'

test('the default look pairs the tea outfit with no hat and uses available face options and colors', () => {
  const look = defaultLook()
  assert.equal(currentOutfit(look), 'tea')
  assert.equal(look.hair, 'breeze')
  assert.equal(look.extra, 'none')
  for (const { id, choices, color } of groups) {
    assert(Object.hasOwn(choices, look[id]))
    assert(colors[color].includes(look[color]))
  }
})

test('accessories belong to the wardrobe and stay on when the face is randomized', () => {
  assert(!groups.some((group) => group.id === 'extra'))
  const accessories = wearGroups.find((group) => group.id === 'extra')
  assert(Object.hasOwn(accessories.choices, defaultLook().extra))
  assert.equal(accessories.color, undefined)
  for (const extra of Object.keys(accessories.choices)) {
    const look = { ...defaultLook(), extra }
    assert.equal(randomLook(look).extra, extra)
    assert.equal(currentOutfit(look), currentOutfit(defaultLook()))
  }
})

test('every face and outfit option has a rendered thumbnail', () => {
  for (const group of [...groups, ...wearGroups]) {
    for (const choice of Object.keys(group.choices)) {
      if (group.id === 'bag' && choice === 'none') continue
      const file = group.id + '-' + choice + '.webp'
      assert(existsSync(new URL('../src/assets/look/' + file, import.meta.url)), file)
    }
  }
})

test('all 15 hairstyles and 9 eye styles are defined and build finite 3D hair geometry bare and under hats', async () => {
  const hairGroup = groups.find((g) => g.id === 'hair')
  const eyeGroup = groups.find((g) => g.id === 'eyes')
  const hairIds = Object.keys(hairGroup.choices)
  const eyeIds = Object.keys(eyeGroup.choices)
  assert.equal(hairIds.length, 15)
  assert.equal(eyeIds.length, 9)
  for (const id of ['doubleBun', 'hime', 'wolf', 'halfUp', 'wavy', 'parted']) {
    assert(Object.hasOwn(hairGroup.choices, id), `missing hairstyle ${id}`)
  }
  for (const id of ['starry', 'lash', 'phoenix', 'bead']) {
    assert(Object.hasOwn(eyeGroup.choices, id), `missing eye style ${id}`)
  }
  assert(!Object.hasOwn(eyeGroup.choices, 'wink'), 'expression wink should not be an eye style')
  assert(!Object.hasOwn(eyeGroup.choices, 'smile'), 'expression smile should not be an eye style')

  const prevWindow = globalThis.window
  if (!globalThis.window) globalThis.window = {}
  try {
    const [{ EYES, HAIR_STYLES, coiffure }, { GeomNode }] = await Promise.all([
      import('../src/scene/face.js'),
      import('../src/scene/geometry.js'),
    ])
    for (const id of eyeIds) assert(Object.hasOwn(EYES, id), `missing eye renderer ${id}`)
    for (const id of hairIds) {
      assert.equal(typeof HAIR_STYLES[id], 'function', `missing hair builder ${id}`)
      for (const extra of ['none', 'hat', 'cap', 'beret', 'beanie']) {
        const root = new GeomNode()
        const { hinges } = coiffure(root, { ...defaultLook(), hair: id, extra }, '#ea5b3d', extra)
        const parts = []
        root.collect(null, parts)
        assert(parts.length > 0, `hair ${id} (${extra}) must produce geometry`)
        for (const { geom } of parts) {
          assert(geom.positions.length > 0)
          for (let i = 0; i < geom.positions.length; i++) {
            assert(Number.isFinite(geom.positions[i]), `non-finite position in ${id} (${extra})`)
          }
          if (geom.colors) {
            for (let i = 0; i < geom.colors.length; i++) {
              assert(Number.isFinite(geom.colors[i]), `non-finite color in ${id} (${extra})`)
            }
          }
        }
        if (['breeze', 'ponytail', 'twintails', 'halfUp'].includes(id)) {
          assert(hinges.length > 0, `hair ${id} (${extra}) should provide swinging hinge(s)`)
        }
      }
    }
  } finally {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  }
})

test('the shirt and sleeves share one continuous surface open only inside the cuffs', () => {
  const { positions, indices, weights } = shirtMesh()
  assert.equal(weights.length, positions.length / 3)
  assert(weights.every((w) => w >= 0 && w <= 1))
  assert(weights.some((w) => w > 0 && w < 1))

  const neighbors = weights.map(() => new Set())
  for (let i = 0; i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j]
      const b = indices[i + ((j + 1) % 3)]
      assert(!neighbors[a].has(b), 'duplicate or reversed triangle')
      neighbors[a].add(b)
    }
  }
  const connected = new Set([0])
  for (const a of connected) for (const b of neighbors[a]) connected.add(b)
  assert.equal(connected.size, weights.length)

  // Away from the two open ends each triangle has a neighbor across its edge.
  const cuffs = new Set()
  for (const a of connected) {
    for (const b of neighbors[a]) {
      if (neighbors[b].has(a)) continue
      assert.equal(weights[a], 1, 'open edge in the shoulder')
      const x = positions[3 * a], y = positions[3 * a + 1]
      const [sx, sy] = rig.shoulder
      const along = (Math.abs(x) - sx) * Math.sin(rig.sleeveAngle) + (sy - y) * Math.cos(rig.sleeveAngle)
      assert(along > 0.184 && along < 0.233, 'sleeve must terminate inside the cuff')
      cuffs.add(Math.sign(x))
    }
  }
  assert.deepEqual(cuffs, new Set([-1, 1]))
})

test('skirts drape cleanly over seated legs without sinking through chairs or swing seats', () => {
  const sampleTube = (profile, folds, fullness) => {
    const segs = folds * 8
    const pos = []
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs - 0.5) * Math.PI * 2
      const fold = Math.cos(a * folds)
      const hem = profile[0][1], waist = profile.at(-1)[1]
      for (const [r, y] of profile) {
        const t = (y - hem) / (waist - hem)
        const rad = r + (1 - t) * fullness * fold
        pos.push(rad * Math.sin(a), y, rad * Math.cos(a) * 0.89)
      }
    }
    return { positions: new Float32Array(pos) }
  }
  // Representative short, mid, wide, narrow, floor-length, and four-season Hanfu skirt profiles
  const samples = {
    plaid: sampleTube([[0.388, 0.352], [0.372, 0.424], [0.296, 0.664]], 16, 0.018),
    tiers: sampleTube([[0.423, 0.298], [0.367, 0.46], [0.294, 0.661]], 16, 0.024),
    gala: sampleTube([[0.477, 0.257], [0.45, 0.4], [0.343, 0.61], [0.289, 0.659]], 10, 0.016),
    blossom: sampleTube([[0.422, 0.191], [0.383, 0.337], [0.35, 0.47], [0.296, 0.661]], 12, 0.012),
    yukata: sampleTube([[0.372, 0.205], [0.348, 0.46], [0.296, 0.665]], 10, 0.009),
    poqun: sampleTube([[0.44, 0.196], [0.422, 0.285], [0.382, 0.425], [0.338, 0.555], [0.296, 0.662]], 16, 0.017),
    baidie: sampleTube([[0.418, 0.198], [0.402, 0.295], [0.368, 0.445], [0.33, 0.565], [0.296, 0.662]], 20, 0.013),
    mamian: sampleTube([[0.436, 0.196], [0.418, 0.29], [0.378, 0.44], [0.334, 0.56], [0.296, 0.662]], 20, 0.02),
    songhe: sampleTube([[0.432, 0.194], [0.412, 0.295], [0.372, 0.445], [0.332, 0.565], [0.296, 0.662]], 14, 0.014),
  }
  const toRootY = (torsoY) => 0.13 + (torsoY - rig.hip) * rig.chest[1]
  const toWorldX = (torsoX) => torsoX * rig.chest[0] * MODEL_SCALE

  for (const [name, mesh] of Object.entries(samples)) {
    const wData = skirtWeights(mesh.positions)
    for (const [w0, w1, w2] of wData.weights) {
      assert(Math.abs(w0 + w1 + w2 - 1) < 1e-6, `${name} weights sum to 1`)
    }

    // 1. Seated on chair/bench: no vertex drops below seat surface (y_root >= 0.05) and front clears knees
    const sitBones = skirtSeatedBones({ pose: 'sit', minY: wData.minY, maxR: wData.maxR })
    const sitPos = applySkirtSkin(mesh.positions, sitBones, wData)
    let minRootY = Infinity
    let maxFrontZ = -Infinity
    for (let i = 0; i < sitPos.length; i += 3) {
      const y = sitPos[i + 1], z = sitPos[i + 2]
      minRootY = Math.min(minRootY, toRootY(y))
      if (z > 0) maxFrontZ = Math.max(maxFrontZ, z)
    }
    assert(minRootY >= 0.05, `${name} sit minRootY=${minRootY.toFixed(3)} stays above chair seat`)
    assert(maxFrontZ >= 0.36, `${name} sit front drapes over seated knees (maxFrontZ=${maxFrontZ.toFixed(3)})`)

    // 2. Swinging at backward, center, and forward apexes: stays above cushion top (~0.06) and inside ropes (±0.32)
    for (const swingTheta of [-0.75, 0, 0.75]) {
      const swBones = skirtSeatedBones({ pose: 'swing', swingTheta, minY: wData.minY, maxR: wData.maxR })
      const swPos = applySkirtSkin(mesh.positions, swBones, wData)
      let swMinRootY = Infinity
      let swMaxWorldX = 0
      for (let i = 0; i < swPos.length; i += 3) {
        swMinRootY = Math.min(swMinRootY, toRootY(swPos[i + 1]))
        swMaxWorldX = Math.max(swMaxWorldX, Math.abs(toWorldX(swPos[i])))
      }
      assert(swMinRootY >= 0.065, `${name} swing(${swingTheta}) minRootY=${swMinRootY.toFixed(3)} clears cushion`)
      assert(swMaxWorldX <= 0.315, `${name} swing(${swingTheta}) maxWorldX=${swMaxWorldX.toFixed(3)} clears ropes`)
    }
  }
})
