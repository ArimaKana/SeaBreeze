import { inside, round, clamp, tiles, largeItems, isTrack, isCoaster, key } from './catalog.js'

export const STEP = 0.64
export const BOTTOM = -1
export const TOP = 3
// The plateau starts where both riverbanks rise above the northern beach.
export const NORTH_FALL = 11
export const landTools = { raise: '抬高', lower: '挖低', flatten: '整平' }
export function levelAt(area, x, z) {
  x = round(x)
  z = round(z)
  return area.heights && inside(area, x, z) ? area.heights[z * area.w + x] : 0
}
export const elevation = (area, x, z) => levelAt(area, x, z) * STEP

// Leave paths, shorelines, houses and created surfaces untouched when upgrading
// an older island. Natural terraces are generated once and then fully editable.
export function initRelief(s) {
  const a = s.island
  if (a.heights?.length === a.ground.length) return
  const heights = (a.heights = Array(a.ground.length).fill(0))
  const hills = [
    [21, 11, 8, 7, 2],
    [32, 16, 7.3, 6.6, 2],
    [13, 19, 5.2, 4.4, 1],
    [41, 8, 6, 5, 2],
    [8.5, 34, 6.4, 8, 2],
    [17, 41, 7, 5, 2],
    [34.5, 32, 5, 4.1, 1],
    [43, 28, 4.4, 7.4, 2],
  ]
  for (let z = 0; z < a.h - 1; z++)
    for (let x = 1; x < a.w - 1; x++) {
      const i = z * a.w + x
      if (Math.abs(x - s.house.x) <= 3 && Math.abs(z - s.house.z) <= 3) continue
      if (a.ground[i] === 'water' && x >= 22 && x <= 33 && z >= NORTH_FALL && z <= 20) heights[i] = 1
      if (a.ground[i] !== 'grass') continue
      const noise = 0.075 * Math.sin(x * 1.25 + z * 0.8) + 0.045 * Math.cos(z * 1.8)
      for (const [cx, cz, w, h, high] of hills) {
        const r = ((x - cx) / w) ** 2 + ((z - cz) / h) ** 2 + noise
        if (r < 1) heights[i] = Math.max(heights[i], r < 0.32 ? high : 1)
      }
    }
  for (const o of Object.values(a.items)) {
    const footprint = tiles(o)
    if (footprint.length > 1) for (const [x, z] of footprint) heights[z * a.w + x] = 0
  }
}
export function brushBounds(a, p, diameter) {
  const r = Math.floor(diameter / 2)
  return {
    x1: Math.max(p.x - r, 0),
    x2: Math.min(p.x + r, a.w - 1),
    z1: Math.max(p.z - r, 0),
    z2: Math.min(p.z + r, a.h - 1),
  }
}
export function brushLevel(a, p, tool) {
  const n = levelAt(a, p.x, p.z)
  return tool === 'flatten' ? 0 : clamp(n + (tool === 'raise' ? 1 : -1), BOTTOM, TOP)
}
// A stroke paints a fixed target level rather than repeatedly applying a
// delta where the brush overlaps itself.
export function reliefEdits(s, p, diameter, level, tool) {
  const a = s.island,
    h = s.house
  const { x1, x2, z1, z2 } = brushBounds(a, p, diameter)
  const ids = new Set()
  for (let z = z1; z <= z2; z++)
    for (let x = x1; x <= x2; x++) {
      if ((Math.abs(x - h.x) <= 2 && Math.abs(z - h.z) <= 1) || (x === h.x && z === h.z + 2)) continue
      const item = a.items[key(x, z)]
      if (isTrack(item) || isCoaster(item)) continue
      if (level < 0 && (x === 0 || x === a.w - 1 || z === 0 || z === a.h - 1)) continue
      const current = levelAt(a, x, z)
      if ((tool === 'raise' && current >= level) || (tool === 'lower' && current <= level)) continue
      if (current !== level) ids.add(z * a.w + x)
    }
  // Keep wide objects level, even if the player brushes over just one corner.
  for (const o of Object.values(a.items)) {
    if (!largeItems[o.id]) continue
    const footprint = tiles(o)
    if (footprint.some(([x, z]) => !ids.has(z * a.w + x))) for (const [x, z] of footprint) ids.delete(z * a.w + x)
  }
  return [...ids]
}
export function canStep(a, from, x, z) {
  const start = levelAt(a, from.x, from.z)
  const end = levelAt(a, x, z)
  if (Math.abs(end - start) > 1) return false
  if (round(from.x) === x || round(from.z) === z) return true
  const corner1 = levelAt(a, x, from.z),
    corner2 = levelAt(a, from.x, z)
  return [corner1, corner2].every((n) => Math.abs(n - start) <= 1 && Math.abs(n - end) <= 1)
}
