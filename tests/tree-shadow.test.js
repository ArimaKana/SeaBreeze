import assert from 'node:assert/strict'
import test from 'node:test'
import { trees } from '../src/game/catalog.js'

const prevWindow = globalThis.window
globalThis.window ??= {}
const { group } = await import('../src/scene/shapes.js')
const { nature, treeShadow } = await import('../src/scene/nature.js')
if (prevWindow === undefined) delete globalThis.window

function profile(make, tree, season) {
  const root = group(), parts = []
  make(root, tree, season)
  root.collect(null, parts)
  const indices = parts.reduce((sum, { geom }) => sum + geom.indices.length, 0)
  return { ...root.computeBounds(), indices }
}

test('seasonal tree shadows retain the canopy and fit the visible mesh bounds', () => {
  for (const id of trees) {
    for (const season of ['春', '夏', '秋', '冬']) {
      for (const refill of [false, true]) {
        const tree = { id, refill }
        const full = profile(nature, tree, season)
        const proxy = profile(treeShadow, tree, season)
        assert(proxy.indices > 0 && proxy.indices <= full.indices)
        if (!refill) assert(proxy.indices < full.indices * 0.8)
        for (const axis of ['x', 'y', 'z']) {
          assert(proxy.min[axis] >= full.min[axis] - 0.001)
          assert(proxy.max[axis] <= full.max[axis] + 0.001)
          assert(proxy.max[axis] - proxy.min[axis] > (full.max[axis] - full.min[axis]) * 0.9)
        }
      }
    }
  }
})
