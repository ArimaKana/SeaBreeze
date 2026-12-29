import { BaseMaterial, MeshRenderer, MeshTopology, ModelMesh, RenderFace, Shader } from '@galacean/engine-core'
import { Vector2, Vector3 } from '@galacean/engine-math'
import {
  TOWN_SIZE,
  EDGE_MIN,
  EDGE_MAX,
  OUTER_MARGIN,
  coastZ,
  outerBeachTopZ,
  riverCenter,
  riverHalfWidth,
  outerElevation,
  boundaryHints,
  townLayout,
  townRoofs,
} from '../game/town.js'
import { seasonColors } from './seasons.js'
import { terrainSurface, tile } from './ground.js'
import { place } from './terrain.js'
import { box, ball, cyl, group, ring, rod, canvas2d, surface, turn, tau } from './shapes.js'
import { tintHex } from './geometry.js'

const X_MIN = -OUTER_MARGIN - 0.5
const X_MAX = TOWN_SIZE + OUTER_MARGIN - 0.5
const Z_MIN = -OUTER_MARGIN - 0.5
const Z_MAX = TOWN_SIZE + 13.5
const TEX_W = X_MAX - X_MIN
const TEX_H = Z_MAX - Z_MIN

const cream = '#fff5e3',
  ivory = '#fffbf3',
  stone = '#c9d5d5',
  darkStone = '#83979e',
  oak = '#a86338',
  timber = '#753f28',
  navy = '#355466',
  glass = '#77c4d8',
  gold = '#f6bc44',
  coral = townRoofs.lighthouse,
  mint = '#30a7a6'

const paveCache = new Map()
function paveSurface(kind) {
  if (!paveCache.has(kind)) {
    const px = 48,
      n = 4,
      c = canvas2d(n * px)
    c.scale(px, px)
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) tile(c, kind, x, z)
    paveCache.set(kind, c.canvas)
  }
  return paveCache.get(kind)
}

function paintOuterGround(ctx, season, layout) {
  const cw = ctx.canvas.width,
    ch = ctx.canvas.height
  const sx = cw / TEX_W,
    sy = ch / TEX_H
  // Map world coordinates via cx = wx + 0.5, cy = wz + 0.5 so the meadow
  // noise tiles seamlessly across the playable 0..50 boundary.
  ctx.setTransform(sx, 0, 0, sy, -X_MIN * sx - 0.5 * sx, -Z_MIN * sy - 0.5 * sy)

  // 1. Seasonal meadow base matching ground.js word-for-word in world scale.
  const grassPattern = ctx.createPattern(terrainSurface('grass', season), 'repeat')
  grassPattern.setTransform(new DOMMatrix().scale(1 / 56))
  ctx.fillStyle = grassPattern
  ctx.fillRect(X_MIN + 0.5, Z_MIN + 0.5, TEX_W, TEX_H)

  // 2. Subtle hill contour shading on the distant northern & outer bluffs.
  const hillTone = season === '冬' ? 'rgba(130,164,196,0.16)' : 'rgba(42,96,52,0.12)'
  ctx.fillStyle = hillTone
  ctx.beginPath()
  ctx.moveTo(X_MIN + 0.5, Z_MIN + 0.5)
  ctx.lineTo(X_MAX + 0.5, Z_MIN + 0.5)
  ctx.lineTo(X_MAX + 0.5, -8.5)
  for (let x = X_MAX; x >= X_MIN; x -= 2) {
    const ridge = -11.5 - Math.sin(x * 0.14) * 2.2
    ctx.lineTo(x + 0.5, ridge + 0.5)
  }
  ctx.closePath()
  ctx.fill()

  // 3. Curving golden sandy beach extending seamlessly west & east from the southern shore.
  const sandPattern = ctx.createPattern(terrainSurface('sand', season), 'repeat')
  sandPattern.setTransform(new DOMMatrix().scale(1 / 56))
  const sandPath = new Path2D()
  sandPath.moveTo(X_MIN + 0.5, Z_MAX + 2)
  for (let x = X_MIN; x <= X_MAX + 0.5; x += 0.5) {
    sandPath.lineTo(x + 0.5, outerBeachTopZ(x) + 0.5)
  }
  sandPath.lineTo(X_MAX + 1.5, Z_MAX + 2)
  sandPath.closePath()
  ctx.fillStyle = sandPattern
  ctx.fill(sandPath)
  ctx.save()
  ctx.clip(sandPath)
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#97633237'
  ctx.lineWidth = 0.069
  ctx.stroke(sandPath)
  ctx.restore()

  // 4. Outer town cobblestone avenues, plazas & terracotta waterfront promenades.
  const stonePat = ctx.createPattern(paveSurface('stone'), 'repeat')
  stonePat.setTransform(new DOMMatrix().scale(1 / 48))
  const brickPat = ctx.createPattern(paveSurface('brick'), 'repeat')
  brickPat.setTransform(new DOMMatrix().scale(1 / 48))

  const drawRoad = (x, z, w, h, kind = 'stone') => {
    ctx.beginPath()
    ctx.roundRect(x + 0.5, z + 0.5, w, h, 0.28)
    ctx.fillStyle = kind === 'brick' ? brickPat : stonePat
    ctx.fill()
    ctx.strokeStyle = kind === 'brick' ? '#9e624688' : '#6c7c7988'
    ctx.lineWidth = 0.14
    ctx.stroke()
  }

  // Northern boulevard & hillside lane
  drawRoad(-32, -5.4, 114, 2.7, 'stone')
  drawRoad(17.4, -26, 2.2, 25.5, 'stone')
  // Clock-tower square
  drawRoad(12.8, -20.0, 5.2, 5.0, 'brick')
  // West main avenue & cross street
  drawRoad(-36, 23.6, 35.5, 2.3, 'stone')
  drawRoad(-8.6, -5.4, 2.2, 54.5, 'stone')
  // East harbor street & cross street
  drawRoad(49.5, 21.8, 35.0, 2.3, 'stone')
  drawRoad(55.6, -5.4, 2.2, 54.5, 'stone')

  // Curving waterfront brick promenades (West & East)
  const drawPromenade = (x0, x1) => {
    ctx.beginPath()
    for (let x = x0; x <= x1; x += 0.8) {
      const y = coastZ(x) - 5.2 + 0.5
      if (x === x0) ctx.moveTo(x + 0.5, y)
      else ctx.lineTo(x + 0.5, y)
    }
    for (let x = x1; x >= x0; x -= 0.8) {
      ctx.lineTo(x + 0.5, coastZ(x) - 3.0 + 0.5)
    }
    ctx.closePath()
    ctx.fillStyle = brickPat
    ctx.fill()
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#975b4099'
    ctx.lineWidth = 0.18
    ctx.stroke()
  }
  drawPromenade(-36, -5.5)
  drawPromenade(54.0, 57.8)

  // 5. Northern river continuation winding from the hills down to z = -0.5.
  const river = new Path2D()
  for (let z = -39; z <= 0.5; z += 0.5) {
    const cx = riverCenter(z) + 0.5
    const hw = riverHalfWidth(z)
    if (z === -39) river.moveTo(cx - hw, z + 0.5)
    else river.lineTo(cx - hw, z + 0.5)
  }
  for (let z = 0.5; z >= -39; z -= 0.5) {
    const cx = riverCenter(z) + 0.5
    const hw = riverHalfWidth(z)
    river.lineTo(cx + hw, z + 0.5)
  }
  river.closePath()
  const waterPattern = ctx.createPattern(terrainSurface('water', season), 'repeat')
  waterPattern.setTransform(new DOMMatrix().scale(1 / 56))
  ctx.fillStyle = waterPattern
  ctx.fill(river)
  ctx.save()
  ctx.clip(river)
  ctx.lineJoin = 'round'
  const grass = seasonColors[season].grass
  for (const [col, width] of [
    ['#256576', 0.34],
    [grass[0], 0.2],
    [grass[1], 0.13],
    [grass[3], 0.075],
  ]) {
    ctx.lineWidth = width
    ctx.strokeStyle = col
    ctx.stroke(river)
  }
  ctx.restore()

  // 6. Soft grounded contact shadows under outer town houses and trees.
  const shade = (x, z, rx, rz, color) => {
    ctx.save()
    ctx.translate(x + 0.5, z + 0.5)
    ctx.scale(rx, rz)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(0.45, color)
    g.addColorStop(1, '#38453800')
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  for (const b of layout.buildings) {
    const r = b.kind === 'lighthouse' || b.kind === 'clocktower' ? 2.4 : 2.9
    shade(b.x, b.z, r, r * 0.8, '#3b372655')
  }
  for (const t of layout.trees) {
    shade(t.x + 0.14, t.z - 0.08, 1.35 * t.scale, 1.2 * t.scale, '#2855304a')
  }
}

function buildAxisStops(min, max, denseMin, denseMax) {
  const out = []
  for (let v = min; v < denseMin; v += 2) out.push(v)
  for (let v = denseMin; v <= denseMax; v += 1) out.push(v)
  for (let v = denseMax + 2; v <= max; v += 2) out.push(v)
  if (out[out.length - 1] < max) out.push(max)
  return out
}

function createOuterLand(lib, parent, season, layout, mobile) {
  const entity = parent.createChild('OuterTownLand')
  const cw = mobile ? 2048 : 4096
  const ch = Math.round((cw * TEX_H) / TEX_W)
  const ctx = canvas2d(cw, ch)
  paintOuterGround(ctx, season, layout)
  const mat = surface(lib.engine, ctx.canvas)
  const renderer = entity.addComponent(MeshRenderer)
  renderer.setMaterial(mat)
  renderer.castShadows = false
  renderer.receiveShadows = true

  const xs = buildAxisStops(X_MIN, X_MAX, -14.5, 63.5)
  const zs = buildAxisStops(Z_MIN, Z_MAX, -14.5, 59.5)
  const cols = xs.length
  const rows = zs.length
  const pos = []
  const nor = []
  const baseY = []
  const slope = []
  const uv = []
  const indices = []

  const eps = 0.5
  for (let r = 0; r < rows; r++) {
    const wz = zs[r]
    for (let c = 0; c < cols; c++) {
      const wx = xs[c]
      const y = outerElevation(wx, wz)
      pos.push(new Vector3(wx, y, wz))
      baseY.push(y)
      const onPlayableRim = wx >= EDGE_MIN && wx <= EDGE_MAX && wz >= EDGE_MIN && wz <= EDGE_MAX
      const hx = onPlayableRim ? 0 : (outerElevation(wx + eps, wz) - outerElevation(wx - eps, wz)) / (2 * eps)
      const hz = onPlayableRim ? 0 : (outerElevation(wx, wz + eps) - outerElevation(wx, wz - eps)) / (2 * eps)
      slope.push([-hx, 1, -hz])
      nor.push(new Vector3(-hx, 1, -hz).normalize())
      uv.push(new Vector2((wx - X_MIN) / TEX_W, 1 - (wz - Z_MIN) / TEX_H))
    }
  }
  for (let r = 0; r < rows - 1; r++) {
    const z0 = zs[r],
      z1 = zs[r + 1]
    for (let c = 0; c < cols - 1; c++) {
      const x0 = xs[c],
        x1 = xs[c + 1]
      // Leave the 50x50 playable district cutout completely open.
      if (x0 >= EDGE_MIN && x1 <= EDGE_MAX && z0 >= EDGE_MIN && z1 <= EDGE_MAX) continue
      // Skip quads submerged well past the shoreline under the ocean.
      if (z0 > coastZ(x0) + 1.8 && z0 > coastZ(x1) + 1.8) continue
      const i = r * cols + c
      indices.push(i, i + cols, i + 1, i + 1, i + cols, i + cols + 1)
    }
  }

  const mesh = new ModelMesh(lib.engine)
  mesh.setPositions(pos)
  mesh.setNormals(nor)
  mesh.setUVs(uv)
  mesh.setIndices(pos.length > 65535 ? new Uint32Array(indices) : new Uint16Array(indices))
  mesh.addSubMesh(0, indices.length, MeshTopology.Triangles)
  mesh.bounds.min.set(X_MIN - 2, -560, Z_MIN - 2)
  mesh.bounds.max.set(X_MAX + 2, 16, Z_MAX + 2)
  renderer.mesh = mesh

  let version = -1
  let currentSeason = season
  function setSeason(next) {
    if (next === currentSeason) return
    currentSeason = next
    paintOuterGround(ctx, next, layout)
    mat.baseTexture.setImageSource(ctx.canvas, 0, true)
    mat.baseTexture.generateMipmaps()
  }
  function bend(curve) {
    if (version === curve.version) return
    version = curve.version
    for (let i = 0; i < pos.length; i++) {
      const p = pos[i]
      p.y = curve.height(p.x, p.z) + baseY[i]
      const [sx, sy, sz] = slope[i]
      nor[i].set(sx + 2 * curve.side * (p.x - curve.x), sy, sz + 2 * curve.depth * (p.z - curve.z)).normalize()
    }
    mesh.setPositions(pos)
    mesh.setNormals(nor)
    mesh.uploadData(false)
  }
  return {
    entity,
    bend,
    setSeason,
    texture: mat.baseTexture,
    bounds: [X_MIN, Z_MIN, TEX_W, TEX_H],
  }
}

function createNorthStream(engine) {
  const pos = []
  const baseY = []
  const uv = []
  const indices = []
  const steps = 76
  const across = 5
  for (let i = 0; i <= steps; i++) {
    const z = EDGE_MIN - (i / steps) * 38.0
    const cx = riverCenter(z)
    const hw = riverHalfWidth(z) + 0.18
    const y = outerElevation(cx, z)
    for (let j = 0; j < across; j++) {
      const u = j / (across - 1)
      const x = cx + (u * 2 - 1) * hw
      pos.push(new Vector3(x, y, z))
      baseY.push(y)
      uv.push(new Vector2(u, i / steps))
    }
    if (i < steps) {
      const row = i * across
      for (let j = 0; j < across - 1; j++) {
        indices.push(row + j, row + across + j, row + j + 1, row + j + 1, row + across + j, row + across + j + 1)
      }
    }
  }
  const mesh = new ModelMesh(engine)
  mesh.setPositions(pos)
  mesh.setUVs(uv)
  mesh.setIndices(new Uint16Array(indices))
  mesh.addSubMesh(0, indices.length, MeshTopology.Triangles)
  mesh.bounds.min.set(18, -560, -40)
  mesh.bounds.max.set(38, 12, 1)
  let version = -1
  return {
    mesh,
    bend(curve) {
      if (version === curve.version) return
      version = curve.version
      for (let i = 0; i < pos.length; i++) {
        const p = pos[i]
        p.y = curve.height(p.x, p.z) + baseY[i]
      }
      mesh.setPositions(pos)
      mesh.uploadData(false)
    },
  }
}

// ── Clay-style coastal town building archetypes ───────────────────────

function windowPane(p, x, y, z, w, h, shutterColor = null) {
  const g = group(p, x, y, z)
  box(g, timber, 0, 0, 0, w + 0.14, h + 0.14, 0.1, 0.03)
  box(g, ivory, 0, 0, 0.042, w + 0.08, h + 0.08, 0.08, 0.02)
  box(g, glass, 0, 0, 0.095, w, h, 0.032).material = 'lit'
  box(g, ivory, 0, 0, 0.126, 0.045, h, 0.034)
  box(g, ivory, 0, 0, 0.114, w, 0.045, 0.03)
  box(g, ivory, 0, -h * 0.5 - 0.048, 0.11, w + 0.18, 0.08, 0.16, 0.02)
  if (shutterColor) {
    for (const s of [-1, 1]) {
      box(g, shutterColor, s * (w * 0.5 + 0.14), 0, 0.045, 0.16, h + 0.06, 0.06, 0.02)
    }
  }
}

function pitchedRoof(p, y, w, d, h, color) {
  const steps = 7
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1)
    const spanZ = d * (1 - t * 0.88) + 0.24
    const shade = tintHex(color, (t - 0.35) * 0.14)
    box(p, shade, 0, y + t * h, 0, w + 0.36 - i * 0.018, h / steps + 0.1, spanZ, 0.04)
  }
  box(p, tintHex(color, -0.14), 0, y + h + 0.105, 0, w + 0.44, 0.14, 0.24, 0.04)
}

function stripedAwning(p, x, y, z, w, colA, colB) {
  const g = group(p, x, y, z).setRotation(0.32, 0, 0)
  const n = 7
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? colB : colA
    const dx = ((i - (n - 1) / 2) * w) / n
    box(g, c, dx, 0, 0, w / n + 0.015, 0.09, 0.72, 0.03)
    ball(g, c, dx, -0.04, 0.35, (w / n) * 0.5, 0.09, 0.06, 7)
  }
}

export function townHouse(p, roofColor, wallColor, shutterColor, twoStory = false) {
  const w = 3.5,
    d = 2.65
  const bodyH = twoStory ? 3.25 : 2.15
  // Stone plinth + stucco walls
  box(p, darkStone, 0, 0.16, 0, w + 0.22, 0.34, d + 0.22, 0.06)
  box(p, wallColor, 0, 0.26 + bodyH / 2, 0, w, bodyH, d, 0.06)
  // Corner timber posts — proud of both X and Z wall faces to prevent Z-fighting
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      box(p, oak, sx * (w * 0.5 - 0.025), 0.26 + bodyH / 2, sz * (d * 0.5 - 0.025), 0.14, bodyH + 0.04, 0.14, 0.02)
  // Door + porch step
  box(p, timber, 0, 0.92, d * 0.5 + 0.02, 0.76, 1.32, 0.09, 0.03)
  box(p, shutterColor, 0, 0.92, d * 0.5 + 0.05, 0.62, 1.2, 0.06, 0.02)
  ball(p, gold, 0.2, 0.88, d * 0.5 + 0.11, 0.05, 0.05, 0.05, 6)
  box(p, stone, 0, 0.14, d * 0.5 + 0.24, 1.1, 0.22, 0.44, 0.04)
  // Ground-floor windows + flower boxes
  for (const sx of [-1, 1]) {
    windowPane(p, sx * 1.12, 1.28, d * 0.5 + 0.02, 0.58, 0.64, shutterColor)
    box(p, oak, sx * 1.12, 0.82, d * 0.5 + 0.16, 0.68, 0.16, 0.2, 0.02)
    ball(p, '#55a24a', sx * 1.12, 0.94, d * 0.5 + 0.16, 0.32, 0.11, 0.11, 7)
    ball(p, sx > 0 ? '#ff7c6e' : '#ffe26a', sx * 1.12, 1.01, d * 0.5 + 0.19, 0.14, 0.07, 0.07, 6)
  }
  // Side windows
  for (const sx of [-1, 1]) {
    const side = group(p, sx * (w * 0.5 + 0.02), 1.32, 0).setRotation(0, sx * turn, 0)
    windowPane(side, 0, 0, 0, 0.6, 0.62, null)
  }
  if (twoStory) {
    // Upper cornice & balcony
    box(p, ivory, 0, 2.22, 0, w + 0.14, 0.12, d + 0.14, 0.03)
    for (const sx of [-0.95, 0.95]) windowPane(p, sx, 2.86, d * 0.5 + 0.02, 0.62, 0.68, shutterColor)
    box(p, ivory, 0, 2.34, d * 0.5 + 0.26, 2.5, 0.1, 0.48, 0.03)
    box(p, oak, 0, 2.74, d * 0.5 + 0.46, 2.5, 0.08, 0.08, 0.02)
    for (let i = -3; i <= 3; i++) box(p, ivory, i * 0.38, 2.54, d * 0.5 + 0.46, 0.06, 0.38, 0.06)
  }
  pitchedRoof(p, 0.26 + bodyH, w, d, twoStory ? 1.25 : 1.35, roofColor)
  // Cozy chimney
  box(p, '#b76a52', w * 0.32, 0.26 + bodyH + 0.95, -0.35, 0.46, 1.05, 0.46, 0.04)
  box(p, ivory, w * 0.32, 0.26 + bodyH + 1.48, -0.35, 0.56, 0.12, 0.56, 0.03)
}

export function townShop(p, awningColor, roofColor, signColor) {
  const w = 3.55,
    d = 2.7
  box(p, darkStone, 0, 0.16, 0, w + 0.2, 0.34, d + 0.2, 0.05)
  box(p, cream, 0, 1.46, 0, w, 2.4, d, 0.06)
  // Wide warm glowing storefront window
  windowPane(p, -0.68, 1.24, d * 0.5 + 0.02, 1.36, 0.92, null)
  // Shop door
  box(p, timber, 0.98, 0.98, d * 0.5 + 0.02, 0.8, 1.48, 0.1, 0.03)
  box(p, glass, 0.98, 1.18, d * 0.5 + 0.068, 0.52, 0.62, 0.04).material = 'lit'
  // Striped coastal awning
  stripedAwning(p, 0, 2.06, d * 0.5 + 0.32, 3.25, awningColor, ivory)
  // Roof + cute hanging signboard
  pitchedRoof(p, 2.66, w, d, 1.15, roofColor)
  box(p, signColor, -0.7, 2.46, d * 0.5 + 0.14, 1.4, 0.34, 0.09, 0.04)
  // Sidewalk potted shrubs
  for (const sx of [-1.52, 1.52]) {
    cyl(p, '#c7734b', sx, 0.24, d * 0.5 + 0.32, 0.2, 0.32, 0.24, 10)
    ball(p, '#4d9c49', sx, 0.54, d * 0.5 + 0.32, 0.26, 0.28, 0.26, 8)
  }
}

export function clockTower(p) {
  // Stepped masonry plinth
  box(p, darkStone, 0, 0.3, 0, 3.2, 0.62, 3.2, 0.08)
  box(p, stone, 0, 0.72, 0, 2.86, 0.3, 2.86, 0.06)
  // Main stone tower shaft
  box(p, cream, 0, 3.25, 0, 2.35, 4.9, 2.35, 0.08)
  for (const y of [2.1, 3.9, 5.55]) box(p, ivory, 0, y, 0, 2.52, 0.18, 2.52, 0.04)
  // Arched wooden entry facing south
  box(p, timber, 0, 1.32, 1.18, 0.92, 1.24, 0.14, 0.04)
  box(p, navy, 0, 1.3, 1.24, 0.72, 1.08, 0.08, 0.03)
  // Four glowing golden clock faces near the top
  for (let i = 0; i < 4; i++) {
    const side = group(p, 0, 4.72, 0).setRotation(0, i * turn, 0)
    cyl(side, navy, 0, 0, 1.19, 0.64, 0.1, 0.64, 16).rotation.x = turn
    const dial = cyl(side, '#fff2bc', 0, 0, 1.24, 0.54, 0.06, 0.54, 16)
    dial.rotation.x = turn
    dial.material = 'lit'
    box(side, navy, 0, 0.14, 1.298, 0.06, 0.32, 0.034)
    box(side, navy, 0.12, 0, 1.284, 0.24, 0.05, 0.034)
  }
  // Belfry arches & steep slate-blue spire
  box(p, navy, 0, 5.95, 0, 2.48, 0.36, 2.48, 0.05)
  for (let i = 0; i < 6; i++) {
    const s = 2.38 - i * 0.38
    box(p, tintHex(townRoofs.clocktower, i * 0.03), 0, 6.32 + i * 0.42, 0, s, 0.46, s, 0.05)
  }
  cyl(p, gold, 0, 9.0, 0, 0.05, 0.85, 0.03, 8)
  ball(p, gold, 0, 9.45, 0, 0.14, 0.14, 0.14, 8)
}

function seasideLighthouse(p) {
  // Deep-set rocky masonry base so the tower embeds solidly on the coastal knoll slope
  cyl(p, darkStone, 0, 0.05, 0, 1.92, 1.8, 1.5, 16)
  cyl(p, stone, 0, 1.04, 0, 1.52, 0.3, 1.4, 16)
  // Iconic coral-and-cream striped tapered tower
  for (let i = 0; i < 6; i++) {
    const r0 = 1.26 - i * 0.085
    const r1 = 1.18 - i * 0.085
    cyl(p, i % 2 ? coral : ivory, 0, 1.65 + i * 0.94, 0, r0, 0.96, r1, 18)
  }
  // Porthole windows
  for (let i = 0; i < 3; i++) {
    const g = group(p, 0, 2.3 + i * 1.5, 0).setRotation(0, i * 1.3, 0)
    const r = 1.15 - i * 0.14
    cyl(g, navy, 0, 0, r, 0.22, 0.1, 0.22, 12).rotation.x = turn
    const w = cyl(g, '#ffdf88', 0, 0, r + 0.04, 0.16, 0.06, 0.16, 12)
    w.rotation.x = turn
    w.material = 'lit'
  }
  // Gallery deck, iron rail & glowing lantern room
  cyl(p, navy, 0, 6.95, 0, 1.14, 0.24, 1.22, 18)
  cyl(p, ivory, 0, 7.12, 0, 1.2, 0.1, 1.2, 18)
  const beacon = cyl(p, '#ffe588', 0, 7.72, 0, 0.66, 1.05, 0.66, 16)
  beacon.material = 'lit'
  ring(p, navy, 0, 7.56, 0, 1.12, 0.05, 18).rotation.x = turn
  for (let i = 0; i < 8; i++) {
    const g = group(p).setRotation(0, (i * tau) / 8, 0)
    cyl(g, navy, 0, 7.36, 1.12, 0.035, 0.45, 0.035, 6)
    cyl(g, navy, 0, 7.72, 0.7, 0.045, 1.08, 0.045, 6)
  }
  // Coral conical dome & finial
  cyl(p, navy, 0, 8.32, 0, 0.96, 0.16, 0.92, 16)
  cyl(p, coral, 0, 8.85, 0, 0.9, 0.96, 0.08, 16)
  ball(p, gold, 0, 9.42, 0, 0.16, 0.16, 0.16, 8)
}

function hillWindmill(p) {
  cyl(p, darkStone, 0, 0.35, 0, 1.55, 0.72, 1.46, 14)
  cyl(p, cream, 0, 2.35, 0, 1.38, 3.4, 1.02, 16)
  box(p, timber, 0, 1.05, 1.22, 0.68, 1.06, 0.14, 0.03)
  windowPane(p, 0, 2.5, 1.16, 0.44, 0.48, null)
  cyl(p, townRoofs.windmill, 0, 4.45, 0, 1.16, 0.96, 0.12, 16)
  ball(p, gold, 0, 5.02, 0, 0.11, 0.11, 0.11, 8)
  cyl(p, timber, 0, 3.65, 1.05, 0.16, 0.45, 0.16, 10).rotation.x = turn
}

function windmillBlades(p) {
  cyl(p, oak, 0, 0, 0, 0.18, 0.24, 0.18, 10).rotation.x = turn
  for (let i = 0; i < 4; i++) {
    const g = group(p).setRotation(0, 0, i * turn)
    box(g, timber, 0, 1.15, 0, 0.1, 2.3, 0.07, 0.02)
    box(g, '#fff6dc', 0.24, 1.32, 0.04, 0.44, 1.65, 0.04, 0.02)
    for (let j = 0; j < 4; j++) box(g, oak, 0.22, 0.65 + j * 0.45, 0.06, 0.46, 0.04, 0.04)
  }
}

export function stoneArchBridge(p) {
  // Graceful curved masonry arch spanning the northern stream with open water clearance underneath.
  const segs = 9
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1)
    const x = (t - 0.5) * 5.2
    const arch = Math.cos((t - 0.5) * Math.PI)
    const deckY = 0.22 + arch * 0.58
    const slope = -Math.sin((t - 0.5) * Math.PI) * 0.34
    const dz = (i % 2) * 0.016
    const seg = group(p, x, deckY, 0).setRotation(0, 0, slope)
    box(seg, stone, 0, 0, 0, 0.76, 0.26, 2.75 - dz, 0.04)
    box(seg, '#dce0d6', 0, 0.132 + (i % 2) * 0.004, 0, 0.74, 0.08, 2.38 - dz, 0.02)
    for (const sz of [-1.23, 1.23]) {
      box(seg, stone, 0, 0.4, sz, 0.76, 0.5, 0.22 - dz, 0.03)
      box(seg, ivory, 0, 0.67 + (i % 2) * 0.004, sz, 0.78, 0.09, 0.28 - dz, 0.02)
    }
  }
  // Stone bank abutments & decorative bridge-head pillars + warm crown lanterns
  for (const sx of [-2.6, 2.6]) {
    box(p, darkStone, sx, 0.06, 0, 0.95, 0.76, 2.9, 0.05)
    for (const sz of [-1.23, 1.23]) {
      box(p, darkStone, sx * 0.95, 0.58, sz, 0.36, 0.86, 0.34, 0.04)
      box(p, ivory, sx * 0.95, 1.04, sz, 0.42, 0.1, 0.4, 0.03)
    }
  }
  for (const sz of [-1.23, 1.23]) {
    box(p, darkStone, 0, 1.22, sz, 0.38, 0.74, 0.36, 0.04)
    cyl(p, navy, 0, 1.82, sz, 0.045, 0.52, 0.04, 6)
    ball(p, '#ffe494', 0, 2.12, sz, 0.14, 0.16, 0.14, 8).material = 'lit'
    cyl(p, navy, 0, 2.28, sz, 0.18, 0.09, 0.03, 8)
  }
}

function harborPier(p) {
  // Long weathered oak deck extending south into the bay
  const len = 7.4,
    w = 2.3
  box(p, oak, 0, 0.26, 0, w, 0.18, len, 0.04)
  for (let i = -8; i <= 8; i++) {
    box(p, i % 2 ? '#c5844c' : '#b77640', 0, 0.35, i * 0.42, w - 0.12, 0.06, 0.36, 0.015)
  }
  for (let z = -3.0; z <= 3.1; z += 1.5) {
    for (const sx of [-0.95, 0.95]) {
      cyl(p, timber, sx, -0.35, z, 0.14, 1.6, 0.14, 8)
      cyl(p, '#8a5233', sx, 0.56, z, 0.12, 0.38, 0.12, 8)
    }
  }
  // Wooden cargo crate & glowing harbor lamp at the pier head
  box(p, '#d19858', -0.58, 0.66, 2.35, 0.58, 0.54, 0.58, 0.04)
  cyl(p, navy, 0.72, 1.32, 3.15, 0.055, 2.0, 0.045, 8)
  ball(p, '#ffe285', 0.72, 2.38, 3.15, 0.18, 0.2, 0.18, 8).material = 'lit'
  cyl(p, navy, 0.72, 2.58, 3.15, 0.24, 0.12, 0.04, 8)
}

function sailboat(p) {
  // White hull with coral stripe + crisp triangular sails
  box(p, ivory, 0, 0.2, 0, 1.05, 0.38, 2.35, 0.16)
  box(p, coral, 0, 0.36, 0, 1.1, 0.09, 2.4, 0.04)
  box(p, oak, 0, 0.42, -0.1, 0.85, 0.08, 1.85, 0.03)
  cyl(p, oak, 0, 1.7, 0.08, 0.045, 2.65, 0.035, 8)
  // Main sail + jib built as layered tapered sheets
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    box(p, '#fffdf4', 0.06, 0.82 + t * 1.85, -0.45 + t * 0.36, 0.06, 0.38, 1.08 * (1 - t * 0.75), 0.02)
  }
  for (let i = 0; i < 4; i++) {
    const t = i / 3
    box(p, '#eef8fc', -0.04, 0.76 + t * 1.35, 0.56 - t * 0.26, 0.05, 0.34, 0.68 * (1 - t * 0.72), 0.02)
  }
  box(p, coral, 0, 2.98, -0.18, 0.04, 0.14, 0.36, 0.01)
}

function fishingBoat(p) {
  box(p, '#5587b4', 0, 0.18, 0, 1.15, 0.36, 2.45, 0.16)
  box(p, ivory, 0, 0.36, 0, 1.2, 0.11, 2.5, 0.04)
  box(p, cream, 0, 0.72, -0.32, 0.78, 0.62, 0.88, 0.05)
  box(p, coral, 0, 1.06, -0.32, 0.88, 0.1, 0.96, 0.03)
  box(p, glass, 0, 0.78, 0.14, 0.58, 0.32, 0.04).material = 'lit'
  cyl(p, oak, 0, 1.32, 0.55, 0.035, 1.2, 0.03, 6)
}

function beachParasol(p, stripeColor) {
  cyl(p, oak, 0, 0.9, 0, 0.045, 1.8, 0.04, 8)
  for (let i = 0; i < 8; i++) {
    const g = group(p, 0, 1.76, 0).setRotation(0, (i * tau) / 8, 0)
    box(g, i % 2 ? ivory : stripeColor, 0, -0.1, 0.48, 0.56, 0.06, 0.92, 0.02).rotation.x = 0.28
  }
  ball(p, gold, 0, 1.88, 0, 0.08, 0.08, 0.08, 6)
  // Cozy beach towel & lounger beside the parasol
  box(p, stripeColor, 0.75, 0.05, 0.2, 0.62, 0.05, 1.18, 0.02)
  box(p, ivory, 0.75, 0.08, 0.2, 0.58, 0.03, 0.28, 0.01)
}

function streetLamp(p) {
  cyl(p, navy, 0, 0.18, 0, 0.18, 0.36, 0.12, 8)
  cyl(p, navy, 0, 1.25, 0, 0.055, 2.0, 0.042, 8)
  cyl(p, navy, 0, 2.28, 0, 0.18, 0.08, 0.12, 8)
  ball(p, '#ffe694', 0, 2.52, 0, 0.2, 0.24, 0.2, 8).material = 'lit'
  cyl(p, navy, 0, 2.74, 0, 0.24, 0.12, 0.04, 8)
}

function boundaryBollard(p) {
  cyl(p, stone, 0, 0.08, 0, 0.2, 0.16, 0.18, 8)
  cyl(p, oak, 0, 0.36, 0, 0.12, 0.48, 0.11, 8)
  ball(p, gold, 0, 0.64, 0, 0.1, 0.08, 0.1, 7)
}

function seaRock(p) {
  ball(p, '#798587', 0, 0.15, 0, 1.05, 0.72, 0.88, 8)
  ball(p, '#93a09e', 0.58, 0.02, 0.32, 0.66, 0.45, 0.62, 7)
  ball(p, '#69777b', -0.52, -0.02, -0.25, 0.58, 0.42, 0.54, 7)
}

function channelBuoy(p) {
  cyl(p, coral, 0, 0.18, 0, 0.34, 0.42, 0.28, 10)
  cyl(p, ivory, 0, 0.46, 0, 0.26, 0.2, 0.2, 10)
  cyl(p, coral, 0, 0.72, 0, 0.1, 0.36, 0.06, 8)
  ball(p, '#ffe484', 0, 0.96, 0, 0.1, 0.1, 0.1, 7).material = 'lit'
}

function townTree(p, kind, season) {
  const palette = seasonColors[season][kind] || seasonColors[season].pine
  cyl(p, '#8a5532', 0, 0.62, 0, 0.22, 1.25, 0.14, 8)
  if (kind === 'pine') {
    for (let i = 0; i < 3; i++) {
      const r = 1.05 - i * 0.24
      cyl(p, palette[i], 0, 1.45 + i * 0.78, 0, r, 1.05, 0.08, 10)
    }
  } else {
    ball(p, palette[0], 0, 1.72, 0, 1.08, 0.92, 1.08, 10)
    ball(p, palette[1], 0.36, 2.04, 0.22, 0.78, 0.7, 0.78, 9)
    ball(p, palette[2], -0.32, 2.15, -0.18, 0.72, 0.62, 0.72, 9)
  }
}

// ── Reactive invisible-wall breeze shimmer (only shown on contact) ────

const airWallVert = `
  attribute vec3 POSITION;
  attribute vec2 TEXCOORD_0;
  uniform mat4 renderer_MVPMat;
  varying vec2 v_uv;
  void main(){
    v_uv=TEXCOORD_0;
    gl_Position=renderer_MVPMat*vec4(POSITION,1.);
  }
`
const airWallFrag = `
  uniform float u_power;
  uniform float u_time;
  varying vec2 v_uv;
  void main(){
    vec2 d = (v_uv - vec2(.5, .42)) * vec2(2.0, 2.05);
    float rad = clamp(1. - dot(d, d), 0., 1.);
    if (rad <= .005 || u_power <= .01) discard;
    vec2 g = v_uv * vec2(12., 6.);
    float diag = abs(fract(g.x + g.y - u_time * .7) - .5);
    float diag2 = abs(fract(g.x - g.y + u_time * .5) - .5);
    float grid = smoothstep(.38, .48, max(diag, diag2));
    float edgeLine = smoothstep(.18, .0, v_uv.y) * smoothstep(.5, .15, abs(v_uv.x - .5));
    float pulse = .85 + .15 * sin(u_time * 4.0);
    float alpha = clamp((rad * rad * (.46 + .52 * grid) + edgeLine * .65) * pulse * u_power * .82, 0., .88);
    vec3 col = mix(vec3(.24, .79, .89), vec3(1., .98, .88), max(grid * .85, edgeLine));
    gl_FragColor = vec4(col, alpha);
  }
`

function createAirWallVisual(engine, parent) {
  const name = 'pomelo-airwall'
  const shader = Shader.find(name) || Shader.create(name, airWallVert, airWallFrag)
  const mat = new BaseMaterial(engine, shader)
  mat.isTransparent = true
  mat.renderFace = RenderFace.Double
  const entity = parent.createChild('AirWallShimmer')
  const renderer = entity.addComponent(MeshRenderer)
  renderer.setMaterial(mat)
  renderer.castShadows = renderer.receiveShadows = false
  const w = 4.6,
    h = 2.05,
    band = 0.52
  const mesh = new ModelMesh(engine)
  // Vertical shimmer wall + subtle ground-hugging light strip visible from any angle
  mesh.setPositions([
    new Vector3(-w / 2, 0.04, 0),
    new Vector3(w / 2, 0.04, 0),
    new Vector3(w / 2, h, 0),
    new Vector3(-w / 2, h, 0),
    new Vector3(-w / 2, 0.05, 0),
    new Vector3(w / 2, 0.05, 0),
    new Vector3(w / 2, 0.05, band),
    new Vector3(-w / 2, 0.05, band),
  ])
  mesh.setUVs([
    new Vector2(0, 0),
    new Vector2(1, 0),
    new Vector2(1, 1),
    new Vector2(0, 1),
    new Vector2(0, 0),
    new Vector2(1, 0),
    new Vector2(1, 0.35),
    new Vector2(0, 0.35),
  ])
  mesh.setIndices(new Uint16Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]))
  mesh.addSubMesh(0, 12, MeshTopology.Triangles)
  mesh.bounds.min.set(-3, 0, -1)
  mesh.bounds.max.set(3, 3, 1)
  mesh.uploadData(true)
  renderer.mesh = mesh
  entity.isActive = false
  return {
    entity,
    update(curve, wall, time, active) {
      if (!active || !wall || wall.power <= 0.015) {
        entity.isActive = false
        return
      }
      entity.isActive = true
      const yaw = wall.side === 'west' ? 90 : wall.side === 'east' ? -90 : 0
      const inset = 0.05
      place(curve, entity, wall.x + wall.nx * inset, wall.z + wall.nz * inset, yaw, 0)
      mat.shaderData.setFloat('u_power', wall.power)
      mat.shaderData.setFloat('u_time', time % 1024)
    },
  }
}

// ── Proximity glowing boundary line along North, West, East borders ───

const boundaryGlowVert = `
  attribute vec3 POSITION;
  attribute vec2 TEXCOORD_0;
  uniform mat4 renderer_MVPMat;
  varying vec2 v_uv;
  void main(){
    v_uv=TEXCOORD_0;
    gl_Position=renderer_MVPMat*vec4(POSITION,1.);
  }
`
const boundaryGlowFrag = `
  uniform float u_power;
  uniform float u_contact;
  uniform float u_time;
  uniform float u_center;
  uniform float u_halfSpan;
  uniform float u_waterEnd;
  varying vec2 v_uv;
  void main(){
    float along = v_uv.x;
    float endFade = 1.0 - smoothstep(u_halfSpan * 0.45, u_halfSpan, abs(along - u_center));
    if (u_waterEnd > 0.5) endFade *= smoothstep(49.52, 49.05, along);
    if (endFade <= 0.004 || u_power <= 0.01) discard;

    float flow = 0.5 + 0.5 * sin(along * 2.2 - u_time * 3.4);
    float dash = 0.78 + 0.22 * sin(along * 5.0 + u_time * 2.1);
    float pulse = 0.90 + 0.10 * sin(u_time * 4.2);
    float boost = 1.0 + u_contact * 0.35;

    vec3 coreCol = vec3(1.0, 0.995, 0.90);
    vec3 glowCol = vec3(0.14, 0.88, 1.0);
    vec3 rimCol  = vec3(0.03, 0.44, 0.72);

    if (v_uv.y < 1.5) {
      float d = abs(v_uv.y);
      float core = 1.0 - smoothstep(0.08, 0.28, d);
      float halo = 1.0 - smoothstep(0.18, 0.84, d);
      float outerContrast = (1.0 - smoothstep(0.42, 0.98, d)) * smoothstep(0.18, 0.42, d);

      vec3 col = mix(rimCol, glowCol, smoothstep(0.76, 0.24, d));
      col = mix(col, coreCol, clamp(core * (0.88 + 0.12 * flow), 0.0, 1.0));
      col += vec3(0.12, 0.16, 0.10) * flow * halo * boost;

      float alpha = (core * 0.98 + halo * 0.72 * dash + outerContrast * 0.34) * endFade * u_power * pulse;
      gl_FragColor = vec4(col, clamp(alpha * boost, 0.0, 0.98));
    } else {
      float h = clamp(v_uv.y - 2.0, 0.0, 1.0);
      float baseBright = pow(1.0 - h, 2.0);
      float scan = 0.84 + 0.16 * sin(along * 3.2 - h * 5.2 - u_time * 3.8);
      vec3 col = mix(coreCol, glowCol, smoothstep(0.0, 0.42, h));
      float alpha = baseBright * scan * endFade * u_power * (0.56 + 0.28 * u_contact) * pulse;
      if (alpha <= 0.005) discard;
      gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
    }
  }
`

function createBoundaryGlow(engine, parent) {
  const name = 'pomelo-boundary-glow'
  const shader = Shader.find(name) || Shader.create(name, boundaryGlowVert, boundaryGlowFrag)
  const SEGS = 40
  const HALF_SPAN = 9.0
  const HALF_WIDTH = 0.44
  const CREST_Y = 0.30
  const VEIL_HEIGHT = 0.34

  const sides = ['north', 'west', 'east'].map((side) => {
    const mat = new BaseMaterial(engine, shader)
    mat.isTransparent = true
    mat.renderFace = RenderFace.Double
    const entity = parent.createChild('BoundaryGlow-' + side)
    const renderer = entity.addComponent(MeshRenderer)
    renderer.setMaterial(mat)
    renderer.castShadows = renderer.receiveShadows = false

    // Strip 0: 3-vertex-wide raised ridge (outer foot -> raised crest above grass -> inner foot)
    // Strip 1: 2-vertex-wide translucent upper light veil rising above the crest
    const ridgeVerts = (SEGS + 1) * 3
    const veilVerts = (SEGS + 1) * 2
    const pos = Array.from({ length: ridgeVerts + veilVerts }, () => new Vector3())
    const uv = Array.from({ length: ridgeVerts + veilVerts }, () => new Vector2())
    const indices = []
    for (let i = 0; i < SEGS; i++) {
      const k = i * 3
      indices.push(k, k + 3, k + 1, k + 1, k + 3, k + 4)
      indices.push(k + 1, k + 4, k + 2, k + 2, k + 4, k + 5)
    }
    for (let i = 0; i < SEGS; i++) {
      const k = ridgeVerts + i * 2
      indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    }
    const mesh = new ModelMesh(engine)
    mesh.setPositions(pos)
    mesh.setUVs(uv)
    mesh.setIndices(new Uint16Array(indices))
    mesh.addSubMesh(0, indices.length, MeshTopology.Triangles)
    mesh.bounds.min.set(-2, -16, -2)
    mesh.bounds.max.set(TOWN_SIZE + 2, 12, TOWN_SIZE + 2)
    mesh.uploadData(false)
    renderer.mesh = mesh
    entity.isActive = false
    return { side, entity, mat, mesh, pos, uv, lastStart: NaN, lastEnd: NaN, lastCurve: -1, lastRev: -1 }
  })

  const bySide = Object.fromEntries(sides.map((s) => [s.side, s]))

  function updateStrip(slot, curve, start, end, shapeRev) {
    if (
      Math.abs(slot.lastStart - start) < 0.02 &&
      Math.abs(slot.lastEnd - end) < 0.02 &&
      slot.lastCurve === curve.version &&
      slot.lastRev === shapeRev
    ) {
      return
    }
    slot.lastStart = start
    slot.lastEnd = end
    slot.lastCurve = curve.version
    slot.lastRev = shapeRev
    const { side, pos, uv, mesh } = slot
    const ridgeVerts = (SEGS + 1) * 3
    const horiz = side === 'north'
    const nx = side === 'west' ? 1 : side === 'east' ? -1 : 0
    const nz = side === 'north' ? 1 : 0
    const fixed = side === 'east' ? EDGE_MAX : EDGE_MIN

    for (let i = 0; i <= SEGS; i++) {
      const along = start + ((end - start) * i) / SEGS
      const bx = horiz ? along : fixed
      const bz = horiz ? fixed : along
      const cx = Math.max(0, Math.min(TOWN_SIZE - 1, bx))
      const cz = Math.max(0, Math.min(TOWN_SIZE - 1, bz))
      const baseY = Math.max(curve.surface(cx, cz), curve.height(bx, bz) + outerElevation(bx, bz))

      // Raised luminous ridge: crest sits cleanly above 3D grass tips while feet hug the ground
      const gx0 = bx - nx * HALF_WIDTH
      const gz0 = bz - nz * HALF_WIDTH
      const gx1 = bx + nx * HALF_WIDTH
      const gz1 = bz + nz * HALF_WIDTH
      const gy0 = Math.max(baseY, curve.height(gx0, gz0) + outerElevation(gx0, gz0)) + 0.06
      const gy1 = Math.max(baseY, curve.surface(Math.max(0, Math.min(TOWN_SIZE - 1, gx1)), Math.max(0, Math.min(TOWN_SIZE - 1, gz1)))) + 0.06
      const waterDrop = !horiz && along > EDGE_MAX - 1.1 ? Math.max(0, (EDGE_MAX - along) / 1.1) : 1
      const crestY = baseY + 0.07 + (CREST_Y - 0.07) * waterDrop
      const ri = i * 3
      pos[ri].set(gx0, gy0, gz0)
      pos[ri + 1].set(bx, crestY, bz)
      pos[ri + 2].set(gx1, gy1, gz1)
      uv[ri].set(along, -1)
      uv[ri + 1].set(along, 0)
      uv[ri + 2].set(along, 1)

      // Upper translucent light veil rising from the luminous crest
      const vi = ridgeVerts + i * 2
      pos[vi].set(bx, crestY - 0.02, bz)
      pos[vi + 1].set(bx, crestY + VEIL_HEIGHT * waterDrop, bz)
      uv[vi].set(along, 2.0)
      uv[vi + 1].set(along, 3.0)
    }
    mesh.setPositions(pos)
    mesh.setUVs(uv)
    mesh.uploadData(false)
  }

  return {
    update(curve, area, player, airWall, time, shapeRev, active) {
      const hints = active && player ? boundaryHints(area, player.x, player.z, airWall) : []
      const seen = new Set()
      for (const h of hints) {
        const slot = bySide[h.side]
        if (!slot) continue
        seen.add(h.side)
        slot.entity.isActive = true
        const start = Math.max(EDGE_MIN, h.along - HALF_SPAN)
        const end = Math.min(EDGE_MAX, h.along + HALF_SPAN)
        updateStrip(slot, curve, start, end, shapeRev)
        const sd = slot.mat.shaderData
        sd.setFloat('u_power', h.intensity)
        sd.setFloat('u_contact', h.contact)
        sd.setFloat('u_time', time % 1024)
        sd.setFloat('u_center', h.along)
        sd.setFloat('u_halfSpan', HALF_SPAN)
        sd.setFloat('u_waterEnd', h.side === 'north' ? 0 : 1)
      }
      for (const slot of sides) {
        if (!seen.has(slot.side)) slot.entity.isActive = false
      }
    },
  }
}

// ── Build-mode perimeter outline marking the 50x50 buildable zone ─────

function createBuildBorder(engine, parent) {
  const entity = parent.createChild('BuildPerimeter')
  const ctx = canvas2d(64, 16)
  ctx.fillStyle = 'rgba(255,244,196,0.92)'
  ctx.fillRect(0, 2, 38, 12)
  ctx.fillStyle = 'rgba(130,218,224,0.38)'
  ctx.fillRect(38, 4, 26, 8)
  const mat = surface(engine, ctx.canvas, { repeat: true })
  mat.isTransparent = true
  const renderer = entity.addComponent(MeshRenderer)
  renderer.setMaterial(mat)
  renderer.castShadows = renderer.receiveShadows = false

  const pos = [],
    uv = [],
    indices = []
  const strip = (x0, z0, x1, z1, nx, nz) => {
    const segs = 50
    const hw = 0.09
    const start = pos.length
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const x = x0 + (x1 - x0) * t
      const z = z0 + (z1 - z0) * t
      pos.push(new Vector3(x - nx * hw, 0, z - nz * hw))
      pos.push(new Vector3(x + nx * hw, 0, z + nz * hw))
      uv.push(new Vector2(i * 0.5, 0), new Vector2(i * 0.5, 1))
      if (i < segs) {
        const k = start + i * 2
        indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
      }
    }
  }
  // North, West, East land boundaries + South seafront line
  strip(EDGE_MIN, EDGE_MIN, EDGE_MAX, EDGE_MIN, 0, 1)
  strip(EDGE_MIN, EDGE_MIN, EDGE_MIN, EDGE_MAX, 1, 0)
  strip(EDGE_MAX, EDGE_MIN, EDGE_MAX, EDGE_MAX, 1, 0)
  strip(EDGE_MIN, EDGE_MAX, EDGE_MAX, EDGE_MAX, 0, 1)

  const mesh = new ModelMesh(engine)
  mesh.setPositions(pos)
  mesh.setUVs(uv)
  mesh.setIndices(new Uint16Array(indices))
  mesh.addSubMesh(0, indices.length, MeshTopology.Triangles)
  mesh.bounds.min.set(-2, -10, -2)
  mesh.bounds.max.set(TOWN_SIZE + 2, 6, TOWN_SIZE + 2)
  renderer.mesh = mesh
  entity.isActive = false
  let lastRev = -1,
    lastCurve = -1
  return {
    entity,
    update(curve, shapeRev, active) {
      entity.isActive = active
      if (!active || (lastRev === shapeRev && lastCurve === curve.version)) return
      lastRev = shapeRev
      lastCurve = curve.version
      for (let i = 0; i < pos.length; i++) {
        const p = pos[i]
        p.y = curve.surface(Math.max(0, Math.min(TOWN_SIZE - 1, p.x)), Math.max(0, Math.min(TOWN_SIZE - 1, p.z))) + 0.045
      }
      mesh.setPositions(pos)
      mesh.uploadData(false)
    },
  }
}

export function createTown(lib, world, initialSeason, mobile) {
  const root = world.createChild('CoastalTown')
  const layout = townLayout()
  const outerLand = createOuterLand(lib, root, initialSeason, layout, mobile)
  const northStream = createNorthStream(lib.engine)
  const airWall = createAirWallVisual(lib.engine, root)
  const boundaryGlow = createBoundaryGlow(lib.engine, root)
  const buildBorder = createBuildBorder(lib.engine, root)

  const builders = {
    'house-coral': (p) => townHouse(p, townRoofs['house-coral'], cream, '#2b99a7', false),
    'house-blue': (p) => townHouse(p, townRoofs['house-blue'], ivory, '#f09a63', true),
    'house-mint': (p) => townHouse(p, townRoofs['house-mint'], ivory, '#ed785f', false),
    'house-ochre': (p) => townHouse(p, townRoofs['house-ochre'], cream, '#367fb0', true),
    'shop-cafe': (p) => townShop(p, mint, townRoofs['shop-cafe'], mint),
    'shop-bakery': (p) => townShop(p, coral, townRoofs['shop-bakery'], '#f5ab50'),
    clocktower: clockTower,
    lighthouse: seasideLighthouse,
    windmill: hillWindmill,
    'arch-bridge': stoneArchBridge,
    pier: harborPier,
    sailboat,
    boat: fishingBoat,
    'parasol-coral': (p) => beachParasol(p, coral),
    'parasol-blue': (p) => beachParasol(p, '#4a88be'),
    'parasol-sun': (p) => beachParasol(p, '#f0ae38'),
    lamp: streetLamp,
    bollard: boundaryBollard,
    searock: seaRock,
    buoy: channelBuoy,
  }

  const fixed = []
  const animated = []
  for (const b of layout.buildings) {
    const entity = lib.spawn(root, 'town-' + b.kind, builders[b.kind], !mobile, true)
    const sc = b.scale || 1
    if (sc !== 1) entity.transform.setScale(sc, sc, sc)
    const y = outerElevation(b.x, b.z)
    const entry = { entity, x: b.x, z: b.z, y, rot: b.rot || 0, tall: b.kind === 'lighthouse' || b.kind === 'clocktower' }
    if (b.kind === 'windmill') {
      const sails = lib.spawn(entity, 'town-windmill-sails', windmillBlades, false, false)
      sails.transform.setPosition(0, 3.65, 1.32)
      entry.sails = sails
      animated.push(entry)
    }
    fixed.push(entry)
  }
  for (const pr of layout.props) {
    const entity = lib.spawn(root, 'town-' + pr.kind, builders[pr.kind], !mobile && !pr.sea, !pr.sea)
    const sc = pr.scale || 1
    if (sc !== 1) entity.transform.setScale(sc, sc, sc)
    const y = pr.sea ? -0.11 : outerElevation(pr.x, pr.z)
    const entry = {
      entity,
      x: pr.x,
      z: pr.z,
      y,
      rot: pr.rot || 0,
      sea: !!pr.sea,
      phase: pr.phase || 0,
      kind: pr.kind,
    }
    fixed.push(entry)
    if (pr.sea && (pr.kind === 'sailboat' || pr.kind === 'boat' || pr.kind === 'buoy')) animated.push(entry)
  }

  // Seasonal trees in the outer town: rebuilt cleanly on season switch.
  let treeSeason = ''
  let treeNodes = []
  function buildTrees(season) {
    if (treeSeason === season) return
    treeSeason = season
    for (const t of treeNodes) t.entity.destroy()
    treeNodes = layout.trees.map((t) => {
      const id = `town-tree-${t.kind}-${season}`
      const entity = lib.spawn(root, id, (p) => townTree(p, t.kind, season), false, true)
      entity.transform.setScale(t.scale, t.scale, t.scale)
      return { entity, x: t.x, z: t.z, y: outerElevation(t.x, t.z), rot: t.rot }
    })
  }
  buildTrees(initialSeason)

  function setSeason(season) {
    outerLand.setSeason(season)
    buildTrees(season)
  }

  function bend(curve, active) {
    root.isActive = active
    if (!active) return null
    outerLand.bend(curve)
    northStream.bend(curve)
    return northStream.mesh
  }

  function update(curve, visible, time, ui, active, shapeRev, area = null, player = null, showHints = true) {
    if (!active) {
      airWall.update(curve, null, time, false)
      boundaryGlow.update(curve, null, null, null, time, shapeRev, false)
      buildBorder.update(curve, shapeRev, false)
      return
    }
    const checkVis = (item) => visible(item.x, item.z, item.tall ? 9 : 4.5)
    for (const item of fixed) {
      const show = checkVis(item)
      item.entity.isActive = show
      if (!show) continue
      if (item.sea && (item.kind === 'sailboat' || item.kind === 'boat' || item.kind === 'buoy')) {
        const bob = Math.sin(time * 1.45 + item.phase) * 0.055
        const sway = Math.sin(time * 1.15 + item.phase * 1.7) * (item.kind === 'buoy' ? 7 : 3.2)
        place(curve, item.entity, item.x, item.z, item.rot, item.y + bob, sway)
      } else {
        place(curve, item.entity, item.x, item.z, item.rot, item.y)
      }
      if (item.sails) {
        item.sails.transform.setRotation(0, 0, (time * 38) % 360)
      }
    }
    for (const t of treeNodes) {
      const show = visible(t.x, t.z, 3.8)
      t.entity.isActive = show
      if (show) place(curve, t.entity, t.x, t.z, t.rot, t.y)
    }
    airWall.update(curve, ui.airWall, time, ui.mode !== 'build')
    boundaryGlow.update(curve, area, player, ui.airWall, time, shapeRev, showHints && ui.mode !== 'build')
    buildBorder.update(curve, shapeRev, ui.mode === 'build')
  }

  return {
    root,
    setSeason,
    bend,
    update,
    outerGround: { texture: outerLand.texture, bounds: outerLand.bounds },
  }
}
