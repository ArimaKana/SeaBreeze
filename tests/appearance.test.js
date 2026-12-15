import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { colors, defaultLook, groups, randomLook } from '../src/game/look.js'
import { currentOutfit, wearGroups } from '../src/game/outfits.js'
import { rig, shirtMesh } from '../src/scene/shirt.js'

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
