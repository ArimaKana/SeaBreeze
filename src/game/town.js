import { inside, clamp, rand } from './catalog.js'

export const TOWN_SIZE = 50
export const EDGE_MIN = -0.5
export const EDGE_MAX = TOWN_SIZE - 0.5
export const OUTER_MARGIN = 40

const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

export function isOutdoorArea(area) {
  return !!area && area.w === TOWN_SIZE && area.h === TOWN_SIZE
}

// Keep the same river formula across the playable area and the northern hills
// so the mountain stream joins seamlessly at z = -0.5.
export function riverCenter(z) {
  return 28 + 2.1 * Math.sin((z - 25) * 0.31) - 2.6 * Math.sin((z - 25) * 0.17)
}
export function riverHalfWidth(z) {
  return 1.48 + Math.sin(z * 0.46) * 0.34
}
export function riverAt(x, z) {
  return Math.abs(x - riverCenter(z)) < riverHalfWidth(z)
}

// World-space Z coordinate of the southern bay shoreline. Along the playable
// waterfront (-0.5 <= x <= 49.5) it stays flush with z = 49.5, then curves
// smoothly outward into western and eastern coastal headlands.
export function coastZ(x) {
  if (x < EDGE_MIN) {
    const u = EDGE_MIN - x
    return EDGE_MAX + 4.6 * (1 - Math.exp(-0.008 * u * u)) + 0.45 * Math.sin(u * 0.24) * smoothstep(2, 9, u)
  }
  if (x > EDGE_MAX) {
    const v = x - EDGE_MAX
    return EDGE_MAX + 5.8 * (1 - Math.exp(-0.0075 * v * v)) + 0.42 * Math.sin(v * 0.22) * smoothstep(2, 9, v)
  }
  return EDGE_MAX
}

export function beachWidth(x) {
  return 2.45 + 0.55 * Math.sin(x * 0.37 + 0.6) + 0.35 * Math.cos(x * 0.19 - 0.4)
}

function innerBeachEdgeZ(cellX) {
  const minZ = Math.floor(TOWN_SIZE - 1 - beachWidth(cellX)) + 1
  return minZ - 0.5
}

const WEST_BEACH_JOIN_Z = innerBeachEdgeZ(0)
const EAST_BEACH_JOIN_Z = innerBeachEdgeZ(TOWN_SIZE - 1)

// World-space Z coordinate of the grass-to-sand beach edge in the outer coastal town.
// Joins the playable island's leftmost and rightmost sand rows at x = EDGE_MIN / EDGE_MAX
// with zero step and zero slope discontinuity before curving along the coastal headlands.
export function outerBeachTopZ(x) {
  const raw = coastZ(x) - beachWidth(x)
  if (x <= EDGE_MIN) {
    const blend = smoothstep(0, 6.5, EDGE_MIN - x)
    return WEST_BEACH_JOIN_Z + (raw - WEST_BEACH_JOIN_Z) * blend
  }
  if (x >= EDGE_MAX) {
    const blend = smoothstep(0, 6.0, x - EDGE_MAX)
    return EAST_BEACH_JOIN_Z + (raw - EAST_BEACH_JOIN_Z) * blend
  }
  // Keep a smooth flat apron inside the playable cutout so outer texture mipmaps
  // never bleed grass across x = EDGE_MIN or x = EDGE_MAX.
  const t = smoothstep(EDGE_MIN + 4, EDGE_MAX - 4, x)
  return WEST_BEACH_JOIN_Z + (EAST_BEACH_JOIN_Z - WEST_BEACH_JOIN_Z) * t
}

export function isOceanCoord(x, z) {
  return z > coastZ(x)
}

export function isOceanCell(x, z) {
  if (x >= 0 && x < TOWN_SIZE && z >= 0 && z < TOWN_SIZE) return false
  if (x >= 0 && x < TOWN_SIZE && z >= TOWN_SIZE) return true
  return z + 0.5 > coastZ(x)
}

export function isSea(area, x, z) {
  return isOutdoorArea(area) && !inside(area, x, z) && isOceanCell(x, z)
}

export function isLandBeyondBuild(area, x, z) {
  return isOutdoorArea(area) && !inside(area, x, z) && !isOceanCell(x, z)
}

// Coastal town streets that connect directly to the playable town's entrances
// and run along the western promenade, northern boulevard and eastern harbor.
export function outerRoadKind(x, z) {
  if (x >= EDGE_MIN && x <= EDGE_MAX && z >= EDGE_MIN && z <= EDGE_MAX) return ''
  const shore = coastZ(x)
  if (z > shore - 2.2) return ''
  // Northern town boulevard crossing the stream on a stone arch bridge.
  if (z >= -5.4 && z <= -2.7 && x >= -32 && x <= 82) return 'stone'
  // Northern hillside lane climbing past the clock-tower quarter from the north gate.
  if (z < EDGE_MIN && z >= -26 && x >= 17.4 && x <= 19.6) return 'stone'
  // West main avenue continuing out of x = 0, z = 24..25.
  if (x < EDGE_MIN && x >= -36 && z >= 23.6 && z <= 25.9) return 'stone'
  // West cross-street down to the sunset promenade.
  if (x >= -8.6 && x <= -6.4 && z >= -5.4 && z <= shore - 3.3) return 'stone'
  // West seaside esplanade curving along the bay from the cross-street westward.
  if (x <= -5.5 && x >= -36 && z >= shore - 5.2 && z <= shore - 3.1) return 'brick'
  // East harbor street continuing out of x = 49, z = 22..23.
  if (x > EDGE_MAX && x <= 84 && z >= 21.8 && z <= 24.1) return 'stone'
  // East harbor cross-street down to the lighthouse quay.
  if (x >= 55.6 && x <= 57.8 && z >= -5.4 && z <= shore - 3.3) return 'stone'
  // East waterfront quay leading from the cross-street to the harbor pier, stopping at the lighthouse knoll.
  if (x >= 54.0 && x <= 57.8 && z >= shore - 5.2 && z <= shore - 3.0) return 'brick'
  return ''
}

export function outerGround(x, z) {
  if (isOceanCell(x, z)) return 'water'
  if (z < 0 && riverAt(x, z)) return 'water'
  if (z > outerBeachTopZ(x)) return 'sand'
  const road = outerRoadKind(x, z)
  if (road) return road
  return 'grass'
}

// Smooth height of the surrounding coastal town in world units. Stays strictly
// at y = 0 along the playable perimeter (-0.5..49.5) and town streets so the
// buildable district blends seamlessly into the coastal hillside town.
export function outerElevation(x, z) {
  const shore = coastZ(x)
  if (z > shore) {
    return -0.24 * smoothstep(shore, shore + 1.8, z)
  }
  const dx = x < EDGE_MIN ? EDGE_MIN - x : x > EDGE_MAX ? x - EDGE_MAX : 0
  const dz = z < EDGE_MIN ? EDGE_MIN - z : z > EDGE_MAX ? z - EDGE_MAX : 0
  const dBox = Math.hypot(dx, dz)
  const collar = smoothstep(2.4, 8.2, dBox)
  const coastalFlat = smoothstep(shore - 2.6, shore - 10.5, z)

  let h = 0
  // Northern coastal hills rising behind the boulevard, parted by the river valley.
  if (z < -7.5) {
    const north = smoothstep(-8.0, -34.0, z)
    const valley = smoothstep(2.6, 8.2, Math.abs(x - riverCenter(z)))
    const undulation = 0.55 * Math.sin(x * 0.13 + 0.5) + 0.35 * Math.cos(z * 0.16 - x * 0.08)
    h = Math.max(h, (north * 4.4 + Math.max(0, undulation) * north) * valley)
  }
  // Western inland coastal bluffs.
  if (x < -12.5) {
    const west = smoothstep(-13.0, -37.0, x)
    const wave = 0.45 * Math.sin(z * 0.14 + 0.9) + 0.3 * Math.cos(x * 0.12)
    h = Math.max(h, (west * 3.1 + Math.max(0, wave) * west) * coastalFlat)
  }
  // Eastern coastal bluffs behind the harbor quarter.
  if (x > 61.5) {
    const east = smoothstep(62.0, 86.0, x)
    const wave = 0.45 * Math.sin(z * 0.15 - 0.4) + 0.3 * Math.cos(x * 0.11)
    h = Math.max(h, (east * 3.2 + Math.max(0, wave) * east) * coastalFlat)
  }
  // Rocky coastal knoll on the eastern headland for the seaside lighthouse.
  const lhDist = Math.hypot((x - 60.5) / 5.2, (z - 49.0) / 4.6)
  if (lhDist < 1) {
    const knoll = Math.cos(lhDist * Math.PI * 0.5) ** 2 * 1.25
    h = Math.max(h, knoll * smoothstep(shore + 0.2, shore - 2.2, z))
  }
  // Gentle western headland knoll overlooking the bay.
  const wKnollDist = Math.hypot((x + 15.5) / 7.5, (z - 47.0) / 5.2)
  if (wKnollDist < 1) {
    const knoll = Math.cos(wKnollDist * Math.PI * 0.5) ** 2 * 0.85
    h = Math.max(h, knoll * smoothstep(shore + 0.2, shore - 2.6, z))
  }
  // Keep outer avenues flat where they pass through the lower town.
  if (outerRoadKind(x, z)) {
    const uphill = z < -11 ? smoothstep(-11, -24, z) * 0.65 : 0
    h *= uphill
  }
  // Carve the northern river channel neatly through the valley.
  if (z < 0) {
    const riverDist = Math.abs(x - riverCenter(z))
    if (riverDist < 4.5) h *= smoothstep(2.0, 4.5, riverDist)
  }
  return h * collar
}

// Detect active contact with the invisible wall along land borders (North, West, East).
// South is open sea, so pushing into water does not raise a land air wall.
export function airWallHit(area, x, z, dx, dz) {
  if (!isOutdoorArea(area)) return null
  const limit = 0.33
  if (z <= -limit && dz < -0.05 && x >= -0.5 && x <= TOWN_SIZE - 0.5) {
    return { side: 'north', x: clamp(x, 0, TOWN_SIZE - 1), z: EDGE_MIN, nx: 0, nz: 1 }
  }
  if (x <= -limit && dx < -0.05 && z >= -0.5 && z <= TOWN_SIZE - 0.5) {
    return { side: 'west', x: EDGE_MIN, z: clamp(z, 0, TOWN_SIZE - 1), nx: 1, nz: 0 }
  }
  if (x >= TOWN_SIZE - 1 + limit && dx > 0.05 && z >= -0.5 && z <= TOWN_SIZE - 0.5) {
    return { side: 'east', x: EDGE_MAX, z: clamp(z, 0, TOWN_SIZE - 1), nx: -1, nz: 0 }
  }
  return null
}

export const BOUNDARY_HINT_RANGE = 4.5

// Return active proximity bright-line hints for the North, West and East land
// boundaries when the player approaches the playable town border (or bumps it).
// South is open sea and does not display a land boundary line.
export function boundaryHints(area, x, z, airWall = null) {
  if (!isOutdoorArea(area)) return []
  const hints = []
  const add = (side, dist, playerAlong, wallAlong) => {
    const prox = smoothstep(BOUNDARY_HINT_RANGE, 0.85, dist)
    const contact = airWall?.side === side ? clamp(airWall.power || 0, 0, 1) : 0
    const intensity = Math.max(prox, contact)
    if (intensity <= 0.01) return
    const along = prox > 0.01 ? playerAlong : wallAlong
    hints.push({
      side,
      along: clamp(along, EDGE_MIN, EDGE_MAX),
      dist: Math.max(0, dist),
      intensity,
      contact,
    })
  }
  add('north', z - EDGE_MIN, x, airWall?.x ?? x)
  add('west', x - EDGE_MIN, z, airWall?.z ?? z)
  add('east', EDGE_MAX - x, z, airWall?.z ?? z)
  return hints
}

// Deterministic catalog of coastal town buildings, landmarks, boats, piers,
// lamps, boundary bollards and trees shared by the 3D scene and the 2D map.
let cachedLayout = null
export function townLayout() {
  if (cachedLayout) return cachedLayout
  const buildings = [
    // ── Northern boulevard storefronts & townhouses (facing south toward your town) ──
    { kind: 'house-coral', x: 5.5, z: -8.6, rot: 0, scale: 1.02, roof: '#df5940' },
    { kind: 'shop-cafe', x: 11.8, z: -8.4, rot: 0, scale: 1.0, roof: '#3d988c' },
    { kind: 'shop-bakery', x: 23.2, z: -8.5, rot: 0, scale: 1.0, roof: '#e27b47' },
    { kind: 'house-blue', x: 37.5, z: -8.6, rot: 0, scale: 1.04, roof: '#4e7eb5' },
    { kind: 'house-mint', x: 43.8, z: -8.5, rot: 0, scale: 0.98, roof: '#45a392' },
    { kind: 'house-ochre', x: -2.2, z: -8.8, rot: 0, scale: 1.0, roof: '#d4843a' },
    { kind: 'house-coral', x: 51.6, z: -8.8, rot: 0, scale: 1.02, roof: '#df5940' },

    // ── Northern hillside upper town & iconic landmarks ──
    { kind: 'clocktower', x: 15.2, z: -17.5, rot: 0, scale: 1.08, roof: '#3f6387' },
    { kind: 'windmill', x: 39.2, z: -17.2, rot: -14, scale: 1.05, roof: '#d85f42' },
    { kind: 'house-blue', x: 2.2, z: -16.8, rot: 12, scale: 0.96, roof: '#537fb3' },
    { kind: 'house-ochre', x: 8.8, z: -15.6, rot: -8, scale: 0.95, roof: '#cc7c3c' },
    { kind: 'house-coral', x: 23.6, z: -16.4, rot: -10, scale: 0.96, roof: '#df5940' },
    { kind: 'house-mint', x: 33.4, z: -15.4, rot: 14, scale: 0.94, roof: '#429f94' },
    { kind: 'house-blue', x: 46.5, z: -16.5, rot: -12, scale: 0.98, roof: '#4e7eb5' },
    { kind: 'house-coral', x: 19.8, z: -24.5, rot: 0, scale: 0.96, roof: '#df5940' },
    { kind: 'house-ochre', x: 8.5, z: -24.2, rot: 16, scale: 0.92, roof: '#d98c44' },
    { kind: 'house-mint', x: 32.8, z: -24.6, rot: -14, scale: 0.94, roof: '#429f94' },
    { kind: 'house-blue', x: 45.2, z: -25.4, rot: 8, scale: 0.92, roof: '#537fb3' },

    // ── Western seaside neighborhood & sunset promenade ──
    { kind: 'house-mint', x: -3.9, z: 5.5, rot: 90, scale: 0.96, roof: '#429f94' },
    { kind: 'house-coral', x: -3.9, z: 13.5, rot: 90, scale: 1.0, roof: '#df5940' },
    { kind: 'shop-bakery', x: -3.9, z: 20.4, rot: 0, scale: 0.96, roof: '#e27b47' },
    { kind: 'house-blue', x: -3.9, z: 29.8, rot: 90, scale: 0.98, roof: '#537fb3' },
    { kind: 'shop-cafe', x: -3.9, z: 38.2, rot: 0, scale: 0.96, roof: '#3d988c' },
    { kind: 'house-ochre', x: -12.4, z: 2.8, rot: 8, scale: 0.98, roof: '#d98c44' },
    { kind: 'house-coral', x: -12.6, z: 12.2, rot: -6, scale: 1.02, roof: '#df5940' },
    { kind: 'house-blue', x: -12.8, z: 20.6, rot: 0, scale: 0.96, roof: '#537fb3' },
    { kind: 'house-mint', x: -12.4, z: 30.2, rot: 12, scale: 1.0, roof: '#429f94' },
    { kind: 'house-coral', x: -13.2, z: 42.0, rot: 0, scale: 0.96, roof: '#df5940' },
    { kind: 'house-ochre', x: -21.5, z: 8.5, rot: 14, scale: 0.95, roof: '#d98c44' },
    { kind: 'house-blue', x: -22.2, z: 21.0, rot: -10, scale: 0.98, roof: '#537fb3' },
    { kind: 'house-mint', x: -21.0, z: 35.5, rot: 6, scale: 0.95, roof: '#429f94' },

    // ── Eastern harbor quarter & lighthouse headland ──
    { kind: 'house-blue', x: 53.3, z: 4.5, rot: -90, scale: 0.98, roof: '#537fb3' },
    { kind: 'house-ochre', x: 53.3, z: 12.6, rot: -90, scale: 0.96, roof: '#d98c44' },
    { kind: 'shop-cafe', x: 53.3, z: 18.8, rot: 0, scale: 0.96, roof: '#3d988c' },
    { kind: 'house-coral', x: 53.3, z: 28.2, rot: -90, scale: 1.0, roof: '#df5940' },
    { kind: 'shop-bakery', x: 53.3, z: 37.6, rot: 0, scale: 0.96, roof: '#e27b47' },
    { kind: 'house-mint', x: 61.8, z: 2.5, rot: -10, scale: 0.98, roof: '#429f94' },
    { kind: 'house-coral', x: 61.6, z: 13.8, rot: 8, scale: 1.0, roof: '#df5940' },
    { kind: 'house-blue', x: 62.4, z: 26.8, rot: 0, scale: 0.98, roof: '#537fb3' },
    { kind: 'house-ochre', x: 62.2, z: 36.8, rot: -8, scale: 0.96, roof: '#d98c44' },
    { kind: 'house-coral', x: 70.5, z: 10.5, rot: -14, scale: 0.95, roof: '#df5940' },
    { kind: 'house-mint', x: 71.2, z: 27.5, rot: 12, scale: 0.96, roof: '#429f94' },
    // Grand coastal lighthouse on the eastern headland + keeper cottage nearby.
    { kind: 'lighthouse', x: 60.5, z: 49.0, rot: 0, scale: 1.15, roof: '#e85b42' },
    { kind: 'house-blue', x: 67.4, z: 45.2, rot: -18, scale: 0.88, roof: '#4e7eb5' },
  ]

  // Bridges, piers, beach umbrellas, street lamps, boundary bollards, boats & sea rocks.
  const props = [
    // Northern river stone arch bridge carrying the boulevard.
    { kind: 'arch-bridge', x: riverCenter(-4.0), z: -4.0, rot: 0, scale: 1.0 },
    // Eastern harbor wooden pier anchored cleanly into the sandy shoreline.
    { kind: 'pier', x: 54.8, z: 53.0, rot: 0, scale: 1.0 },
    // Western cove timber viewing pier anchored into the western beach.
    { kind: 'pier', x: -11.5, z: 54.4, rot: 180, scale: 0.9 },

    // Beach parasols along the outer west & east beaches (clear of SE corner test zone).
    { kind: 'parasol-coral', x: -5.2, z: 49.4, rot: 12 },
    { kind: 'parasol-blue', x: -15.5, z: 52.0, rot: -20 },
    { kind: 'parasol-sun', x: -22.5, z: 52.8, rot: 25 },
    { kind: 'parasol-blue', x: 58.0, z: 50.6, rot: -15 },
    { kind: 'parasol-coral', x: 69.2, z: 53.6, rot: 18 },

    // Coastal sailboats & fishing boats gently rocking in the southern bay.
    { kind: 'sailboat', x: 10.5, z: 58.5, rot: 26, sea: true, phase: 0.3 },
    { kind: 'boat', x: 24.5, z: 64.0, rot: -18, sea: true, phase: 1.7 },
    { kind: 'sailboat', x: 40.5, z: 57.5, rot: -32, sea: true, phase: 2.9 },
    { kind: 'boat', x: 51.2, z: 58.2, rot: 14, sea: true, phase: 4.1 },
    { kind: 'sailboat', x: -6.5, z: 61.5, rot: 38, sea: true, phase: 5.0 },
    { kind: 'sailboat', x: 67.5, z: 62.5, rot: -24, sea: true, phase: 2.1 },

    // Coastal sea rocks & buoys framing the headlands.
    { kind: 'searock', x: -19.5, z: 57.2, rot: 20, scale: 1.35, sea: true },
    { kind: 'searock', x: 65.5, z: 55.8, rot: -35, scale: 1.45, sea: true },
    { kind: 'searock', x: 31.0, z: 73.5, rot: 10, scale: 2.1, sea: true },
    { kind: 'buoy', x: 47.0, z: 59.5, rot: 0, sea: true, phase: 0.9 },
    { kind: 'buoy', x: -2.0, z: 57.8, rot: 0, sea: true, phase: 3.4 },
  ]

  // Street lamps along the outer boulevards and seaside promenades.
  const lampSpots = [
    [4, -2.5], [14, -2.5], [22, -2.5], [36, -2.5], [46, -2.5],
    [-6.0, 6], [-6.0, 16], [-6.0, 26.5], [-6.0, 36], [-6.0, 44.5],
    [-14.0, 47.0], [-22.0, 49.0],
    [55.2, 6], [55.2, 16], [55.2, 24.6], [55.2, 34], [55.2, 44.5],
    [60.0, 48.2], [68.0, 50.2],
  ]
  for (const [x, z] of lampSpots) props.push({ kind: 'lamp', x, z, rot: 0 })

  // Subtle low wooden bollards & town mileposts right outside the playable land
  // boundary to frame the entrances where streets cross the invisible wall.
  const bollardSpots = [
    // Flanking the northern town lane & boulevard edges
    [17.2, -0.95], [20.0, -0.95], [6.5, -0.95], [41.5, -0.95],
    // Flanking the western avenue entrance
    [-0.95, 23.3], [-0.95, 26.3], [-0.95, 11.5], [-0.95, 36.5],
    // Flanking the eastern harbor street entrance
    [49.95, 21.5], [49.95, 24.5], [49.95, 10.5], [49.95, 36.5],
  ]
  for (const [x, z] of bollardSpots) props.push({ kind: 'bollard', x, z, rot: 0 })

  // Seasonal coastal trees (pines & broad-crown trees) framing the hillside town
  // and avenues without blocking streets, river, buildings or the southern beach.
  const trees = []
  const r = rand(739151)
  const clearOfThings = (x, z) => {
    if (x >= -1.4 && x <= 50.4 && z >= -1.4 && z <= 50.4) return false
    if (z > coastZ(x) - 3.6) return false
    if (z < 0 && Math.abs(x - riverCenter(z)) < 2.8) return false
    if (outerRoadKind(x, z) || outerRoadKind(x + 1.1, z) || outerRoadKind(x - 1.1, z) || outerRoadKind(x, z + 1.1) || outerRoadKind(x, z - 1.1))
      return false
    for (const b of buildings) {
      if (Math.hypot(x - b.x, z - b.z) < (b.kind === 'lighthouse' || b.kind === 'clocktower' ? 4.4 : 3.8)) return false
    }
    for (const t of trees) {
      if (Math.hypot(x - t.x, z - t.z) < 2.9) return false
    }
    return true
  }
  const treeKinds = ['pine', 'apple', 'orange', 'peach', 'pine']
  for (let i = 0; i < 620; i++) {
    const x = -34 + r() * 118
    const z = -34 + r() * 88
    if (!clearOfThings(x, z)) continue
    // Slightly denser on the northern hills and outer bluffs, airier near streets.
    const hillBias = z < -12 || x < -14 || x > 64 ? 0.85 : 0.42
    if (r() > hillBias) continue
    const kind = treeKinds[Math.floor(r() * treeKinds.length)]
    trees.push({ kind, x, z, rot: r() * 360, scale: 0.88 + r() * 0.34 })
  }

  cachedLayout = { buildings, props, trees }
  return cachedLayout
}
