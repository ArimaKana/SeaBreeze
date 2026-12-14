import { isWall, key } from './catalog.js'
import { levelAt } from './landform.js'

export const directions = [
  [-1, 0, 1],
  [1, 0, 2],
  [0, -1, 4],
  [0, 1, 8],
]
export const isPartition = (id) => ['plaster', 'panel', 'screen'].includes(id)

// Derive connections from the area so that moving, undoing and editing the
// terrain all reconnect the right neighbors without changing the save format.
export function wallMask(area, wall, moving = null) {
  if (!isWall(wall)) return 0
  const { x, z, id } = wall
  const h = levelAt(area, x, z)
  let mask = 0
  for (const [dx, dz, bit] of directions) {
    const other = area.items[key(x + dx, z + dz)]
    if (!isWall(other) || (moving && moving.x === other.x && moving.z === other.z)) continue
    if (isPartition(id) === isPartition(other.id) && h === levelAt(area, other.x, other.z)) mask |= bit
  }
  return mask
}

// A quick drag can skip several grid cells. Always step along one axis at
// a time so a turn never leaves two sections touching only at their tips.
export function* wallPath(start, end) {
  let { x, z } = start
  const dx = Math.abs(end.x - x),
    dz = Math.abs(end.z - z)
  while (x !== end.x || z !== end.z) {
    if ((2 * Math.abs(x - start.x) + 1) * dz < (2 * Math.abs(z - start.z) + 1) * dx) x += Math.sign(end.x - x)
    else z += Math.sign(end.z - z)
    yield { x, z }
  }
}
