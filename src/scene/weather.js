import { BaseMaterial, MeshRenderer, MeshTopology, ModelMesh, RenderFace, Shader } from '@galacean/engine-core'
import { Color, Vector2, Vector3, Vector4 } from '@galacean/engine-math'
import { rand, round, inside, tiles } from '../game/catalog.js'
import { STEP } from '../game/landform.js'
import { ground } from '../game/world.js'
import { createCanvasTexture, lerp, smooth } from './geometry.js'
import { canvas2d, tau } from './shapes.js'

// Consistent 3D coastal rain wind velocity (m/s).
export const RAIN_VELOCITY = { x: -2.85, y: -15.6, z: 0.78 }

const PUDDLE_GROUNDS = new Set(['dirt', 'stone', 'brick', 'clay', 'fan', 'oak', 'wood'])

const weatherVert = `
  attribute vec3 POSITION;
  attribute vec2 TEXCOORD_0;
  attribute vec4 COLOR_0;
  uniform mat4 renderer_MVPMat;
  varying vec2 v_uv;
  varying vec4 v_col;
  void main(){
    v_uv = TEXCOORD_0;
    v_col = COLOR_0;
    gl_Position = renderer_MVPMat * vec4(POSITION, 1.0);
  }
`
const weatherFrag = `
  uniform sampler2D u_map;
  varying vec2 v_uv;
  varying vec4 v_col;
  void main(){
    vec4 tex = texture2D(u_map, v_uv);
    float a = tex.a * v_col.a;
    if (a < 0.008) discard;
    gl_FragColor = vec4(tex.rgb * v_col.rgb, a);
  }
`

const puddleVert = `
  attribute vec3 POSITION;
  attribute vec2 TEXCOORD_0;
  attribute vec2 TEXCOORD_1;
  uniform mat4 renderer_MVPMat;
  uniform vec4 u_bend;
  varying vec2 v_uv;
  varying vec2 v_meta;
  varying float v_depth;
  void main(){
    vec3 p = POSITION;
    vec2 off = p.xz - u_bend.xy;
    p.y -= dot(off * off, u_bend.zw);
    v_uv = TEXCOORD_0;
    v_meta = TEXCOORD_1;
    gl_Position = renderer_MVPMat * vec4(p, 1.0);
    v_depth = gl_Position.w;
  }
`

const puddleFrag = `
  uniform float u_time;
  uniform float u_rain;
  uniform vec3 u_puddleSky;
  varying vec2 v_uv;
  varying vec2 v_meta;
  varying float v_depth;

  void main(){
    float rainMask = smoothstep(0.06, 0.85, u_rain);
    if (rainMask < 0.005) discard;
    float seed = v_meta.x;
    float aspect = v_meta.y;
    vec2 q = vec2(v_uv.x * aspect, v_uv.y);
    float ang = atan(q.y, q.x);
    float wobble = 0.16 * sin(ang * 2.0 + seed * 6.2831)
                 + 0.10 * sin(ang * 3.0 - seed * 11.31)
                 + 0.055 * cos(ang * 5.0 + seed * 4.73);
    float dist = length(q) / (0.76 + wobble);
    if (dist > 1.18) discard;

    float pool = 1.0 - smoothstep(0.72, 0.92, dist);
    float wetRim = (1.0 - smoothstep(0.86, 1.18, dist)) * smoothstep(0.64, 0.90, dist);

    // Two staggered raindrop ripples pulsing smoothly inside each puddle.
    float t1 = fract(u_time * (0.95 + fract(seed * 7.3) * 0.35) + seed);
    float c1 = floor(u_time * (0.95 + fract(seed * 7.3) * 0.35) + seed);
    vec2 p1 = vec2(sin(c1 * 12.7 + seed * 19.0), cos(c1 * 9.3 + seed * 27.0)) * 0.28;
    float d1 = length(q - p1);
    float r1 = 0.05 + t1 * 0.52;
    float dr1 = (d1 - r1) * 26.0;
    float ring1 = exp(-dr1 * dr1) * smoothstep(0.0, 0.12, t1) * (1.0 - t1) * (1.0 - t1);

    float t2 = fract(u_time * (1.22 + fract(seed * 13.1) * 0.32) + seed * 2.37 + 0.48);
    float c2 = floor(u_time * (1.22 + fract(seed * 13.1) * 0.32) + seed * 2.37 + 0.48);
    vec2 p2 = vec2(cos(c2 * 15.1 + seed * 31.0), sin(c2 * 11.7 + seed * 13.0)) * 0.32;
    float d2 = length(q - p2);
    float r2 = 0.04 + t2 * 0.44;
    float dr2 = (d2 - r2) * 30.0;
    float ring2 = exp(-dr2 * dr2) * smoothstep(0.0, 0.12, t2) * (1.0 - t2) * (1.0 - t2);

    float ripple = clamp(ring1 + ring2 * 0.85, 0.0, 1.2) * pool;

    float day = u_puddleSky.x;
    float sunset = u_puddleSky.y;
    float farFade = 1.0 - smoothstep(u_puddleSky.z * 0.52, u_puddleSky.z * 0.88, v_depth);

    // Translucent dark-damp rainwater pool with cool sky sheen (never opaque milky white).
    vec3 poolNight = vec3(0.055, 0.105, 0.175);
    vec3 poolDay = vec3(0.20, 0.34, 0.43);
    vec3 skyCol = mix(poolNight, poolDay, day);
    skyCol = mix(skyCol, vec3(0.32, 0.28, 0.37), sunset * 0.32);

    float edgeDepth = smoothstep(0.92, 0.18, dist);
    // Subtle directional sky reflection highlight across the far half of the puddle.
    float glintBand = smoothstep(-0.6, 0.75, -v_uv.y * 0.7 + v_uv.x * 0.25) * edgeDepth;
    vec3 sheenTint = mix(vec3(0.14, 0.24, 0.36), vec3(0.46, 0.62, 0.72), day);
    vec3 mirrorCol = mix(skyCol * 0.72, sheenTint, glintBand * 0.68);
    vec3 rippleCol = mix(vec3(0.40, 0.56, 0.74), vec3(0.76, 0.90, 0.98), day);
    mirrorCol = mix(mirrorCol, rippleCol, clamp(ripple * 0.82, 0.0, 0.88));

    // Warm darkened soaked-earth halo around the puddle perimeter.
    vec3 rimCol = mix(vec3(0.04, 0.05, 0.07), vec3(0.18, 0.13, 0.09), day);
    float poolAlpha = pool * mix(0.44, 0.48, day) + ripple * 0.34;
    float rimAlpha = wetRim * 0.32;
    float alpha = clamp(max(poolAlpha, rimAlpha), 0.0, 0.78) * rainMask * farFade;
    if (alpha < 0.008) discard;
    vec3 col = mix(rimCol, mirrorCol, smoothstep(0.04, 0.34, pool));
    gl_FragColor = vec4(col, alpha);
  }
`

function weatherMat(engine, tex) {
  const name = 'pomelo-weather'
  const shader = Shader.find(name) || Shader.create(name, weatherVert, weatherFrag)
  const mat = new BaseMaterial(engine, shader)
  mat.isTransparent = true
  mat.renderFace = RenderFace.Double
  mat.shaderData.setTexture('u_map', tex)
  return mat
}

function puddleMat(engine) {
  const name = 'pomelo-puddle'
  const shader = Shader.find(name) || Shader.create(name, puddleVert, puddleFrag)
  const mat = new BaseMaterial(engine, shader)
  mat.isTransparent = true
  mat.renderFace = RenderFace.Double
  return mat
}

// Compute camera-facing cylindrical billboard axes for a 3D raindrop streak.
// Guarantees consistent wind tilt from any camera heading, pitch, or lens mode,
// plus smooth near-camera fade so drops never explode across the lens.
export function rainStreakBasis(velX, velY, velZ, camX, camY, camZ, px, py, pz, fallbackRight = { x: 1, y: 0, z: 0 }) {
  const vLen = Math.hypot(velX, velY, velZ) || 1
  // Up axis points opposite to velocity (trailing faint tail at +u, bright droplet head at -u).
  const ux = -velX / vLen
  const uy = -velY / vLen
  const uz = -velZ / vLen

  const tcx = camX - px
  const tcy = camY - py
  const tcz = camZ - pz
  const camDist = Math.hypot(tcx, tcy, tcz)

  let rx = uy * tcz - uz * tcy
  let ry = uz * tcx - ux * tcz
  let rz = ux * tcy - uy * tcx
  const rLen = Math.hypot(rx, ry, rz)
  const sinAngle = camDist > 1e-4 ? Math.min(1, rLen / camDist) : 1
  if (rLen > 1e-4) {
    rx /= rLen
    ry /= rLen
    rz /= rLen
  } else {
    rx = fallbackRight.x
    ry = fallbackRight.y
    rz = fallbackRight.z
  }

  const nearFade = smooth(2.3, 5.6, camDist)
  return { rx, ry, rz, ux, uy, uz, camDist, sinAngle, nearFade }
}

// Deterministically select flat open path & plaza tiles for shimmering rainwater puddles,
// avoiding water edges, cliff steps, cottage footprint, and occupied items.
export function collectPuddleSpots(area, house = null, maxSpots = 92) {
  if (!area || !area.w || !area.h || !area.heights) return []
  const occupied = new Set()
  if (area.items) {
    for (const o of Object.values(area.items)) {
      for (const [tx, tz] of tiles(o)) occupied.add(tz * area.w + tx)
    }
  }
  const candidates = []
  const w = area.w,
    h = area.h
  for (let z = 1; z < h - 1; z++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = z * w + x
      if (occupied.has(idx)) continue
      if (house && Math.abs(x - house.x) <= 3 && Math.abs(z - house.z) <= 2) continue
      const g = ground(area, x, z)
      if (!PUDDLE_GROUNDS.has(g)) continue
      const h0 = area.heights[idx]
      let flat = true
      for (let dz = -1; dz <= 1 && flat; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue
          const nx = x + dx,
            nz = z + dz
          const nIdx = nz * w + nx
          if (area.heights[nIdx] !== h0) {
            flat = false
            break
          }
          if ((!dx || !dz) && ground(area, nx, nz) === 'water') {
            flat = false
            break
          }
        }
      }
      if (!flat) continue
      // Deterministic tile hash
      let hash = Math.imul((x * 374761393 + z * 668265263 + 1442695041) | 0, 1274126177)
      hash = ((hash ^ (hash >>> 16)) >>> 0) / 4294967296
      if (hash > 0.34) continue
      const seed = (((x * 197 + z * 389 + 53) * 2654435761) >>> 0) / 4294967296
      const jx = ((((x * 911 + z * 173) * 1597334677) >>> 0) / 4294967296 - 0.5) * 0.28
      const jz = ((((x * 277 + z * 829) * 3812015801) >>> 0) / 4294967296 - 0.5) * 0.28
      const radius = 0.42 + (hash / 0.34) * 0.3
      const aspect = 0.78 + (((x * 419 + z * 613) % 17) / 16) * 0.44
      const rot = seed * tau
      candidates.push({
        x: x + jx,
        z: z + jz,
        y: h0 * STEP + 0.022,
        radius,
        aspect,
        rot,
        seed,
        order: hash,
      })
    }
  }
  candidates.sort((a, b) => a.order - b.order)
  const chosen = []
  const minDistSq = 1.62 * 1.62
  for (const c of candidates) {
    let ok = true
    for (const prev of chosen) {
      const dx = c.x - prev.x,
        dz = c.z - prev.z
      if (dx * dx + dz * dz < minDistSq) {
        ok = false
        break
      }
    }
    if (!ok) continue
    chosen.push(c)
    if (chosen.length >= maxSpots) break
  }
  return chosen
}

// High-res 2x2 sprite atlas for airborne weather particles.
// [0,0] tapered glassy rain streak, [1,0] snowflake, [0,1] petal/leaf, [1,1] breeze mote.
function particleAtlas(engine) {
  const ctx = canvas2d(256, 256)

  // [0,0] Clean tapered raindrop filament filling enough tile width to stay crisp without subpixel dropout
  const rainHalo = ctx.createLinearGradient(64, 4, 64, 124)
  rainHalo.addColorStop(0, 'rgba(210,238,255,0)')
  rainHalo.addColorStop(0.22, 'rgba(218,242,255,0.34)')
  rainHalo.addColorStop(0.75, 'rgba(238,250,255,0.68)')
  rainHalo.addColorStop(0.91, 'rgba(255,255,255,0.85)')
  rainHalo.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = rainHalo
  ctx.beginPath()
  ctx.moveTo(64, 6)
  ctx.quadraticCurveTo(84, 72, 81, 102)
  ctx.quadraticCurveTo(78, 122, 64, 122)
  ctx.quadraticCurveTo(50, 122, 47, 102)
  ctx.quadraticCurveTo(44, 72, 64, 6)
  ctx.closePath()
  ctx.fill()

  const rainCore = ctx.createLinearGradient(64, 12, 64, 120)
  rainCore.addColorStop(0, 'rgba(242,252,255,0)')
  rainCore.addColorStop(0.26, 'rgba(240,251,255,0.72)')
  rainCore.addColorStop(0.84, 'rgba(255,255,255,1)')
  rainCore.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = rainCore
  ctx.beginPath()
  ctx.moveTo(64, 12)
  ctx.quadraticCurveTo(74, 74, 73, 103)
  ctx.quadraticCurveTo(71.5, 118, 64, 118)
  ctx.quadraticCurveTo(56.5, 118, 55, 103)
  ctx.quadraticCurveTo(54, 74, 64, 12)
  ctx.closePath()
  ctx.fill()

  const headGlow = ctx.createRadialGradient(64, 104, 1, 64, 104, 14)
  headGlow.addColorStop(0, 'rgba(255,255,255,0.96)')
  headGlow.addColorStop(0.5, 'rgba(232,248,255,0.46)')
  headGlow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = headGlow
  ctx.beginPath()
  ctx.ellipse(64, 104, 11, 15, 0, 0, tau)
  ctx.fill()

  // [1,0] Soft glowing snowflake
  const snowGrad = ctx.createRadialGradient(192, 64, 4, 192, 64, 50)
  snowGrad.addColorStop(0, 'rgba(255,255,255,1)')
  snowGrad.addColorStop(0.45, 'rgba(244,251,255,0.9)')
  snowGrad.addColorStop(0.8, 'rgba(230,245,255,0.35)')
  snowGrad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = snowGrad
  ctx.beginPath()
  ctx.arc(192, 64, 52, 0, tau)
  ctx.fill()

  // [0,1] Curved sakura petal / autumn leaf silhouette (white so vertex color tints it)
  ctx.save()
  ctx.translate(64, 192)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(0, -48)
  ctx.bezierCurveTo(40, -36, 44, 20, 0, 48)
  ctx.bezierCurveTo(-44, 20, -40, -36, 0, -48)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.beginPath()
  ctx.ellipse(-8, -6, 12, 24, -0.2, 0, tau)
  ctx.fill()
  ctx.restore()

  // [1,1] Sparkling sea-breeze mote / dandelion wisp
  const moteGrad = ctx.createRadialGradient(192, 192, 2, 192, 192, 48)
  moteGrad.addColorStop(0, 'rgba(255,255,255,1)')
  moteGrad.addColorStop(0.32, 'rgba(255,252,235,0.85)')
  moteGrad.addColorStop(0.68, 'rgba(255,248,220,0.22)')
  moteGrad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = moteGrad
  ctx.beginPath()
  ctx.arc(192, 192, 48, 0, tau)
  ctx.fill()

  return createCanvasTexture(engine, ctx.canvas, { mipmap: false, flipY: false })
}

// 2-tile impact atlas: [0] concentric splash ripple ring, [1] 3-droplet bouncing splash crown.
function splashAtlas(engine) {
  const ctx = canvas2d(256, 128)

  // Left tile (0..128, 0..128): double concentric rainwater ripple with soft highlight arc
  ctx.save()
  ctx.filter = 'blur(3.2px)'
  ctx.strokeStyle = 'rgba(182,232,255,0.52)'
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.arc(64, 64, 46, 0, tau)
  ctx.stroke()
  ctx.filter = 'none'

  ctx.strokeStyle = 'rgba(224,247,255,0.84)'
  ctx.lineWidth = 4.6
  ctx.beginPath()
  ctx.arc(64, 64, 46, 0, tau)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255,255,255,0.92)'
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(64, 64, 46, -2.35, -0.7)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(218,244,255,0.56)'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.arc(64, 64, 29, 0, tau)
  ctx.stroke()
  ctx.restore()

  // Right tile (128..256, 0..128): delicate 3-droplet impact crown
  const bead = (x, y, rx, ry, rot, a = 0.92) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    const g = ctx.createRadialGradient(0, -ry * 0.15, 0.5, 0, 0, Math.max(rx, ry))
    g.addColorStop(0, `rgba(255,255,255,${a})`)
    g.addColorStop(0.55, `rgba(214,244,255,${a * 0.72})`)
    g.addColorStop(1, 'rgba(195,235,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(0, 0, rx, ry, 0, 0, tau)
    ctx.fill()
    ctx.restore()
  }
  // Tiny base shimmer where the drop hits
  bead(192, 104, 14, 4.8, 0, 0.45)
  // Center vertical rising droplet
  bead(192, 46, 4.4, 8.8, 0, 0.92)
  // Flanking arching droplets
  bead(164, 70, 3.8, 7.6, -0.46, 0.82)
  bead(220, 70, 3.8, 7.6, 0.46, 0.82)
  // Tiny micro spray sparks
  bead(177, 86, 2.5, 4.2, -0.25, 0.56)
  bead(207, 86, 2.5, 4.2, 0.25, 0.56)

  return createCanvasTexture(engine, ctx.canvas, { mipmap: false, flipY: false })
}

// Ultra-soft painterly drifting rain-mist wisp texture.
function mistTexture(engine) {
  const ctx = canvas2d(128, 64)
  const drawPuff = (x, y, rx, ry, a) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const g = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1)
    g.addColorStop(0, `rgba(235,246,255,${a})`)
    g.addColorStop(0.5, `rgba(210,232,246,${a * 0.52})`)
    g.addColorStop(1, 'rgba(200,224,240,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, 1, 0, tau)
    ctx.fill()
    ctx.restore()
  }
  drawPuff(64, 34, 48, 22, 0.72)
  drawPuff(38, 36, 30, 16, 0.52)
  drawPuff(92, 36, 30, 16, 0.5)
  drawPuff(64, 26, 34, 15, 0.42)
  return createCanvasTexture(engine, ctx.canvas, { mipmap: false, flipY: false })
}

const SEASON_PETAL_COLORS = {
  春: [
    [1.0, 0.78, 0.87],
    [1.0, 0.88, 0.93],
    [0.98, 0.67, 0.79],
  ],
  夏: [
    [1.0, 0.97, 0.76],
    [0.82, 0.99, 0.94],
    [1.0, 1.0, 0.92],
  ],
  秋: [
    [0.97, 0.52, 0.22],
    [0.99, 0.76, 0.26],
    [0.85, 0.3, 0.22],
  ],
  冬: [
    [0.92, 0.97, 1.0],
    [0.84, 0.94, 1.0],
    [1.0, 1.0, 1.0],
  ],
}

const ATLAS_RECT = [
  [0, 0, 0.5, 0.5], // 0: rain
  [0.5, 0, 1.0, 0.5], // 1: snow
  [0, 0.5, 0.5, 1.0], // 2: petal/leaf
  [0.5, 0.5, 1.0, 1.0], // 3: summer mote
]
const SPLASH_RING_RECT = [0, 0, 0.5, 1.0]
const SPLASH_CROWN_RECT = [0.5, 0, 1.0, 1.0]
const FULL_RECT = [0, 0, 1, 1]

const wrap = (v, span) => ((v % span) + span) % span

export function weatherEffects(engine, parent, mobile) {
  const rainCount = mobile ? 300 : 520
  const softCount = mobile ? 112 : 180
  const splashCount = mobile ? 48 : 80
  const mistCount = mobile ? 10 : 14
  const r = rand(73219)

  const seeds = Array.from({ length: rainCount }, (_, i) => ({
    x: r(),
    y: r(),
    z: r(),
    phase: r() * tau,
    speed: 0.78 + r() * 0.44,
    size: 0.72 + r() * 0.56,
    tone: i % 3,
    spin: (r() - 0.5) * 3.4,
    // ~26% of rain quads act as wider, softer distant rain-curtain threads.
    curtain: i >= Math.floor(rainCount * 0.74),
    glint: 0.8 + r() * 0.38,
  }))

  const splashes = Array.from({ length: splashCount }, () => ({
    phase: r(),
    rate: 1.55 + r() * 1.05,
    scale: 0.24 + r() * 0.2,
    crownScale: 0.085 + r() * 0.052,
  }))

  const mists = Array.from({ length: mistCount }, () => ({
    x: r(),
    z: r(),
    y: 1.3 + r() * 2.9,
    w: 2.8 + r() * 2.1,
    h: 0.95 + r() * 0.75,
    speed: 0.65 + r() * 0.55,
    phase: r() * tau,
  }))

  // ── 1. Batched airborne particles (rain / snow / petals / motes) ──
  const pos = Array.from({ length: rainCount * 4 }, () => new Vector3())
  const uv = Array.from({ length: rainCount * 4 }, () => new Vector2())
  const col = Array.from({ length: rainCount * 4 }, () => new Color(1, 1, 1, 0))
  const indices = new Uint16Array(rainCount * 6)
  for (let i = 0; i < rainCount; i++) {
    const v = i * 4
    indices.set([v, v + 1, v + 2, v, v + 2, v + 3], i * 6)
  }
  const mesh = new ModelMesh(engine)
  mesh.setPositions(pos)
  mesh.setUVs(uv)
  mesh.setColors(col)
  mesh.setIndices(indices)
  mesh.addSubMesh(0, indices.length, MeshTopology.Triangles)
  mesh.bounds.min.set(-90, -40, -90)
  mesh.bounds.max.set(140, 40, 140)
  mesh.uploadData(false)

  const mat = weatherMat(engine, particleAtlas(engine))
  const airEntity = parent.createChild('WeatherAir')
  const airRenderer = airEntity.addComponent(MeshRenderer)
  airRenderer.mesh = mesh
  airRenderer.setMaterial(mat)
  airRenderer.enableVertexColor = true
  airRenderer.castShadows = false
  airRenderer.receiveShadows = false

  // ── 2. Batched ground splash ripples + micro-droplet crowns ──
  const splashQuads = splashCount * 2
  const sPos = Array.from({ length: splashQuads * 4 }, () => new Vector3())
  const sUv = Array.from({ length: splashQuads * 4 }, () => new Vector2())
  const sCol = Array.from({ length: splashQuads * 4 }, () => new Color(1, 1, 1, 0))
  const sIdx = new Uint16Array(splashQuads * 6)
  for (let i = 0; i < splashQuads; i++) {
    const v = i * 4
    sIdx.set([v, v + 1, v + 2, v, v + 2, v + 3], i * 6)
  }
  const sMesh = new ModelMesh(engine)
  sMesh.setPositions(sPos)
  sMesh.setUVs(sUv)
  sMesh.setColors(sCol)
  sMesh.setIndices(sIdx)
  sMesh.addSubMesh(0, sIdx.length, MeshTopology.Triangles)
  sMesh.bounds.min.set(-90, -40, -90)
  sMesh.bounds.max.set(140, 40, 140)
  sMesh.uploadData(false)

  const sMat = weatherMat(engine, splashAtlas(engine))
  const splashEntity = parent.createChild('WeatherSplashes')
  const splashRenderer = splashEntity.addComponent(MeshRenderer)
  splashRenderer.mesh = sMesh
  splashRenderer.setMaterial(sMat)
  splashRenderer.enableVertexColor = true
  splashRenderer.castShadows = false
  splashRenderer.receiveShadows = false

  // ── 3. Subtle drifting distant rain mist wisps ──
  const mPos = Array.from({ length: mistCount * 4 }, () => new Vector3())
  const mUv = Array.from({ length: mistCount * 4 }, () => new Vector2())
  const mCol = Array.from({ length: mistCount * 4 }, () => new Color(1, 1, 1, 0))
  const mIdx = new Uint16Array(mistCount * 6)
  for (let i = 0; i < mistCount; i++) {
    const v = i * 4
    mIdx.set([v, v + 1, v + 2, v, v + 2, v + 3], i * 6)
  }
  const mMesh = new ModelMesh(engine)
  mMesh.setPositions(mPos)
  mMesh.setUVs(mUv)
  mMesh.setColors(mCol)
  mMesh.setIndices(mIdx)
  mMesh.addSubMesh(0, mIdx.length, MeshTopology.Triangles)
  mMesh.bounds.min.set(-90, -40, -90)
  mMesh.bounds.max.set(140, 40, 140)
  mMesh.uploadData(false)

  const mMat = weatherMat(engine, mistTexture(engine))
  const mistEntity = parent.createChild('WeatherMist')
  const mistRenderer = mistEntity.addComponent(MeshRenderer)
  mistRenderer.mesh = mMesh
  mistRenderer.setMaterial(mMat)
  mistRenderer.enableVertexColor = true
  mistRenderer.castShadows = false
  mistRenderer.receiveShadows = false

  // ── 4. Batched organic sky-reflecting rain puddles on paths & plazas ──
  const pMat = puddleMat(engine)
  const pBend = new Vector4()
  const pSky = new Vector3()
  const puddleEntity = parent.createChild('WeatherPuddles')
  const puddleRenderer = puddleEntity.addComponent(MeshRenderer)
  puddleRenderer.setMaterial(pMat)
  puddleRenderer.castShadows = false
  puddleRenderer.receiveShadows = false
  let puddleMesh = null
  let lastPuddleStamp = ''

  function rebuildPuddles(area, house) {
    const spots = collectPuddleSpots(area, house, mobile ? 56 : 92)
    const old = puddleMesh
    if (!spots.length) {
      puddleMesh = null
      puddleRenderer.mesh = null
      old?.destroy()
      return
    }
    const positions = []
    const uv0 = []
    const uv1 = []
    const idx = []
    for (const sp of spots) {
      const baseV = positions.length
      const cosR = Math.cos(sp.rot),
        sinR = Math.sin(sp.rot)
      // 3x3 grid (2x2 quads) per puddle so wide puddles smoothly hug the paraboloid curvature.
      for (let gy = -1; gy <= 1; gy++) {
        for (let gx = -1; gx <= 1; gx++) {
          const lx = gx * sp.radius
          const lz = gy * sp.radius
          const wx = sp.x + lx * cosR - lz * sinR
          const wz = sp.z + lx * sinR + lz * cosR
          positions.push(new Vector3(wx, sp.y, wz))
          uv0.push(new Vector2(gx, gy))
          uv1.push(new Vector2(sp.seed, sp.aspect))
        }
      }
      for (let gy = 0; gy < 2; gy++) {
        for (let gx = 0; gx < 2; gx++) {
          const a = baseV + gy * 3 + gx
          const b = a + 1
          const c = a + 3
          const d = a + 4
          idx.push(a, c, b, b, c, d)
        }
      }
    }
    puddleMesh = new ModelMesh(engine)
    puddleMesh.setPositions(positions)
    puddleMesh.setUVs(uv0)
    puddleMesh.setUVs(uv1, 1)
    puddleMesh.setIndices(new Uint16Array(idx))
    puddleMesh.addSubMesh(0, idx.length, MeshTopology.Triangles)
    puddleMesh.bounds.min.set(-4, -200, -4)
    puddleMesh.bounds.max.set(area.w + 4, 8, area.h + 4)
    puddleMesh.uploadData(true)
    puddleRenderer.mesh = puddleMesh
    old?.destroy()
  }

  const camRight = new Vector3(1, 0, 0)
  const camUp = new Vector3(0, 1, 0)
  let prevAirCount = rainCount

  function setQuad(arr, uvArr, colArr, i, cx, cy, cz, rx, ry, rz, ux, uy, uz, rect, rC, gC, bC, aC) {
    const v = i * 4
    arr[v].set(cx - rx - ux, cy - ry - uy, cz - rz - uz)
    arr[v + 1].set(cx + rx - ux, cy + ry - uy, cz + rz - uz)
    arr[v + 2].set(cx + rx + ux, cy + ry + uy, cz + rz + uz)
    arr[v + 3].set(cx - rx + ux, cy - ry + uy, cz - rz + uz)
    uvArr[v].set(rect[0], rect[3])
    uvArr[v + 1].set(rect[2], rect[3])
    uvArr[v + 2].set(rect[2], rect[1])
    uvArr[v + 3].set(rect[0], rect[1])
    for (let k = 0; k < 4; k++) colArr[v + k].set(rC, gC, bC, aC)
  }

  function clearQuad(arr, colArr, i) {
    const v = i * 4
    for (let k = 0; k < 4; k++) {
      arr[v + k].set(0, -999, 0)
      colArr[v + k].set(0, 0, 0, 0)
    }
  }

  return function update(curve, camera, focus, time, season, blend, active, daylight, env = null) {
    const snowBlend = season === '冬' ? blend.snow : 0
    const strength = Math.max(blend.rain, snowBlend, blend.petals)
    airEntity.isActive = active && strength > 0.015
    splashEntity.isActive = active && blend.rain > 0.04
    mistEntity.isActive = active && blend.rain > 0.08

    // Update puddles independently so they stay crisp whenever outdoors in rain.
    if (active && blend.rain > 0.06 && env?.area) {
      const stamp = `${env.groundRevision}|${env.shapeRevision}|${env.revision}`
      if (stamp !== lastPuddleStamp) {
        lastPuddleStamp = stamp
        rebuildPuddles(env.area, env.house)
      }
      puddleEntity.isActive = !!puddleMesh
      if (puddleEntity.isActive) {
        const pd = pMat.shaderData
        pd.setVector4('u_bend', pBend.set(curve.x, curve.z, curve.side, curve.depth))
        pd.setFloat('u_time', time % 1024)
        pd.setFloat('u_rain', blend.rain)
        pd.setVector3('u_puddleSky', pSky.set(daylight.day, daylight.sunset || 0, env.far || 38))
      }
    } else {
      puddleEntity.isActive = false
    }

    if (!airEntity.isActive && !splashEntity.isActive && !mistEntity.isActive) return

    const worldMat = camera.entity.transform.worldMatrix
    const e = worldMat.elements
    camRight.set(e[0], e[1], e[2]).normalize()
    camUp.set(e[4], e[5], e[6]).normalize()
    const camX = e[12],
      camY = e[13],
      camZ = e[14]
    // Camera looks along local -Z in right-handed space.
    const lookX = -e[8],
      lookY = -e[9],
      lookZ = -e[10]
    const horizLen = Math.hypot(lookX, lookZ) || 1
    const flatFwdX = lookX / horizLen
    const flatFwdZ = lookZ / horizLen
    // In low-pitch chase / photo views, shift rain anchor forward so drops fill the vista instead of wasting half behind the lens.
    const chaseBias = smooth(0.46, 0.14, Math.abs(lookY)) * 5.2
    const anchorX = focus.x + flatFwdX * chaseBias
    const anchorZ = focus.z + flatFwdZ * chaseBias

    const day = daylight.day
    const sunset = daylight.sunset || 0
    const nightDim = lerp(0.55, 1, day)

    const isRain = blend.rain >= snowBlend && blend.rain >= blend.petals
    const isSnow = !isRain && snowBlend >= blend.petals
    const layerAlpha = isRain ? blend.rain : isSnow ? snowBlend : blend.petals

    if (airEntity.isActive) {
      const activeCount = isRain ? rainCount : softCount
      const palette = SEASON_PETAL_COLORS[season] || SEASON_PETAL_COLORS.春
      const summerMote = !isRain && !isSnow && season === '夏'
      const winterFlurry = !isRain && !isSnow && season === '冬'
      const rect = isRain ? ATLAS_RECT[0] : isSnow || winterFlurry ? ATLAS_RECT[1] : summerMote ? ATLAS_RECT[3] : ATLAS_RECT[2]

      if (isRain) {
        const dayCr = lerp(0.7, 0.92, day) + sunset * 0.04
        const dayCg = lerp(0.82, 0.97, day)
        const dayCb = lerp(0.95, 1.0, day)
        const timeAlphaScale = lerp(0.76, 1.0, day)

        for (let i = 0; i < rainCount; i++) {
          const s = seeds[i]
          const curtain = s.curtain
          const spanX = curtain ? 34 : 22
          const spanZ = curtain ? 30 : 20
          const spanY = curtain ? 13.5 : 11.2
          const speedMul = (curtain ? 0.86 : 1.0) * s.speed
          const vx = RAIN_VELOCITY.x * speedMul
          const vy = RAIN_VELOCITY.y * speedMul
          const vz = RAIN_VELOCITY.z * speedMul

          const ox = wrap(s.x * spanX + time * vx - anchorX, spanX) - spanX * 0.5
          const oz = wrap(s.z * spanZ + time * vz - anchorZ, spanZ) - spanZ * 0.5
          const px = anchorX + ox
          const pz = anchorZ + oz
          const groundY = curve.surface(px, pz)
          const relY = wrap(s.y * spanY + time * vy, spanY)
          const py = groundY + 0.18 + relY
          const fadeEdge = smooth(0, 0.68, relY) * (1 - smooth(spanY - 1.3, spanY, relY))

          const basis = rainStreakBasis(vx, vy, vz, camX, camY, camZ, px, py, pz, camRight)
          const distFade = curtain
            ? smooth(4.2, 9.2, basis.camDist) * (1 - smooth(24, 38, basis.camDist))
            : basis.nearFade * (1 - smooth(19, 31, basis.camDist))

          const shimmer = 0.86 + 0.14 * Math.sin(time * 10.5 + s.phase)
          const w = (curtain ? 0.042 : 0.0235) * s.size
          const h = (curtain ? 0.78 : 0.42) * s.size * (0.45 + 0.55 * basis.sinAngle)
          const baseAlpha = (curtain ? 0.25 : 0.68 * s.glint) * timeAlphaScale * shimmer
          const a = baseAlpha * layerAlpha * fadeEdge * distFade

          if (a < 0.006) {
            clearQuad(pos, col, i)
            continue
          }
          setQuad(
            pos,
            uv,
            col,
            i,
            px,
            py,
            pz,
            basis.rx * w,
            basis.ry * w,
            basis.rz * w,
            basis.ux * h,
            basis.uy * h,
            basis.uz * h,
            rect,
            dayCr,
            dayCg,
            dayCb,
            a,
          )
        }
      } else {
        const spanX = 20,
          spanZ = 18,
          spanY = 10.5
        for (let i = 0; i < activeCount; i++) {
          const s = seeds[i]
          let fallSpeed, driftX, driftZ, w, h, tilt, cr, cg, cb, alpha
          if (isSnow || winterFlurry) {
            fallSpeed = (winterFlurry ? 2.4 : 1.65) * s.speed
            driftX = (winterFlurry ? -2.1 : -0.55) + Math.sin(time * 1.35 + s.phase) * 0.55
            driftZ = Math.cos(time * 1.05 + s.phase * 1.3) * 0.4
            w = (winterFlurry ? 0.065 : 0.092) * s.size
            h = w
            tilt = time * s.spin * 0.4 + s.phase
            cr = 0.92 * nightDim + 0.08
            cg = 0.96 * nightDim + 0.04
            cb = 1.0
            alpha = (winterFlurry ? 0.74 : 0.86) * layerAlpha
          } else {
            fallSpeed = (summerMote ? 0.45 : season === '秋' ? 1.55 : 1.18) * s.speed
            driftX = (summerMote ? -1.4 : -2.25) + Math.sin(time * 1.7 + s.phase) * 0.75
            driftZ = 0.45 + Math.cos(time * 1.4 + s.phase) * 0.45
            w = (summerMote ? 0.085 : season === '秋' ? 0.115 : 0.095) * s.size
            h = summerMote ? w : w * 1.32
            tilt = time * s.spin + s.phase
            const rgb = palette[s.tone]
            cr = rgb[0] * (summerMote ? 1 : lerp(0.55, 1, day))
            cg = rgb[1] * (summerMote ? 1 : lerp(0.58, 1, day))
            cb = rgb[2] * (summerMote ? 1 : lerp(0.68, 1, day))
            alpha = (summerMote ? 0.58 + 0.3 * Math.sin(time * 3.2 + s.phase) : 0.88) * layerAlpha
          }
          const ox = wrap(s.x * spanX + time * driftX - focus.x, spanX) - spanX * 0.5
          const oz = wrap(s.z * spanZ + time * driftZ - focus.z, spanZ) - spanZ * 0.5
          const px = focus.x + ox
          const pz = focus.z + oz
          const groundY = curve.surface(px, pz)
          const relY = wrap(s.y * spanY - time * fallSpeed, spanY)
          const py = groundY + 0.25 + relY
          const fadeEdge = smooth(0, 0.85, relY) * (1 - smooth(spanY - 1.2, spanY, relY))
          const ct = Math.cos(tilt),
            st = Math.sin(tilt)
          const flutter = summerMote ? 1 : 0.55 + 0.45 * Math.abs(Math.cos(time * 2.4 + s.phase))
          const rx = (camRight.x * ct - camUp.x * st) * w * flutter
          const ry = (camRight.y * ct - camUp.y * st) * w * flutter
          const rz = (camRight.z * ct - camUp.z * st) * w * flutter
          const ux = (camRight.x * st + camUp.x * ct) * h
          const uy = (camRight.y * st + camUp.y * ct) * h
          const uz = (camRight.z * st + camUp.z * ct) * h
          setQuad(pos, uv, col, i, px, py, pz, rx, ry, rz, ux, uy, uz, rect, cr, cg, cb, alpha * fadeEdge)
        }
        if (prevAirCount > activeCount) {
          for (let i = activeCount; i < prevAirCount; i++) clearQuad(pos, col, i)
        }
      }
      prevAirCount = activeCount
      mesh.setPositions(pos)
      mesh.setUVs(uv)
      mesh.setColors(col)
      mesh.uploadData(false)
    }

    if (splashEntity.isActive) {
      const area = env?.area
      const splashAnchorX = focus.x + flatFwdX * chaseBias * 0.6
      const splashAnchorZ = focus.z + flatFwdZ * chaseBias * 0.6
      const cBright = lerp(0.56, 1.0, day)
      const rc = 0.82 * cBright
      const gc = 0.94 * cBright
      const bc = 1.0 * lerp(0.72, 1.0, day)

      for (let i = 0; i < splashCount; i++) {
        const sp = splashes[i]
        const raw = time * sp.rate + sp.phase
        const cycle = raw % 1
        const epoch = Math.floor(raw)
        const h1 = Math.sin(epoch * 127.1 + i * 311.7) * 43758.5453
        const h2 = Math.sin(epoch * 269.5 + i * 183.3) * 43758.5453
        const sx = (h1 - Math.floor(h1) - 0.5) * 19
        const sz = (h2 - Math.floor(h2) - 0.5) * 17
        const fx = splashAnchorX + sx
        const fz = splashAnchorZ + sz

        const gType = area && inside(area, round(fx), round(fz)) ? ground(area, round(fx), round(fz)) : null
        const isWater = gType === 'water'
        const isGrass = gType === 'grass'
        const lift = isWater ? 0.032 : isGrass ? 0.112 : 0.036
        const fy = curve.surface(fx, fz) + lift

        // Align splash ring tangent plane with the rolling horizon paraboloid so it never clips slopes.
        const sxSlope = -2 * curve.side * (fx - curve.x)
        const szSlope = -2 * curve.depth * (fz - curve.z)
        const txLen = Math.hypot(1, sxSlope) || 1
        const tzLen = Math.hypot(1, szSlope) || 1

        const edgeFade = (1 - smooth(7.5, 11.2, Math.hypot(sx, sz)))
        const radius = (0.055 + Math.pow(cycle, 0.78) * sp.scale) * (isWater ? 1.25 : isGrass ? 0.82 : 1.0)
        const ringAlpha =
          blend.rain * (isGrass ? 0.44 : isWater ? 0.52 : 0.68) * smooth(0, 0.07, cycle) * (1 - cycle) * (1 - cycle) * edgeFade

        const ringIdx = i * 2
        if (ringAlpha > 0.008) {
          setQuad(
            sPos,
            sUv,
            sCol,
            ringIdx,
            fx,
            fy,
            fz,
            (1 / txLen) * radius,
            (sxSlope / txLen) * radius,
            0,
            0,
            (szSlope / tzLen) * radius,
            (1 / tzLen) * radius,
            SPLASH_RING_RECT,
            rc,
            gc,
            bc,
            ringAlpha,
          )
        } else {
          clearQuad(sPos, sCol, ringIdx)
        }

        // Bouncing 3-droplet impact crown during the first 34% of each splash cycle.
        const crownIdx = ringIdx + 1
        if (cycle < 0.34 && edgeFade > 0.05) {
          const u = cycle / 0.34
          const arc = Math.sin(u * Math.PI)
          const cw = sp.crownScale * (0.72 + 0.48 * u)
          const ch = sp.crownScale * (0.76 + 0.52 * arc)
          const cy = fy + 0.015 + arc * 0.068
          const crownAlpha = blend.rain * (isGrass ? 0.48 : 0.58) * arc * edgeFade
          setQuad(
            sPos,
            sUv,
            sCol,
            crownIdx,
            fx,
            cy,
            fz,
            camRight.x * cw,
            camRight.y * cw,
            camRight.z * cw,
            0,
            ch,
            0,
            SPLASH_CROWN_RECT,
            rc * 1.08,
            gc * 1.06,
            bc,
            crownAlpha,
          )
        } else {
          clearQuad(sPos, sCol, crownIdx)
        }
      }
      sMesh.setPositions(sPos)
      sMesh.setUVs(sUv)
      sMesh.setColors(sCol)
      sMesh.uploadData(false)
    }

    if (mistEntity.isActive) {
      const spanX = 36,
        spanZ = 32
      const mistR = lerp(0.18, 0.74, day) + sunset * 0.06
      const mistG = lerp(0.26, 0.84, day) + sunset * 0.02
      const mistB = lerp(0.38, 0.91, day)
      const mistBaseAlpha = blend.rain * lerp(0.11, 0.16, day)

      for (let i = 0; i < mistCount; i++) {
        const m = mists[i]
        const ox = wrap(m.x * spanX + time * -0.95 * m.speed - anchorX, spanX) - spanX * 0.5
        const oz = wrap(m.z * spanZ + time * 0.25 * m.speed - anchorZ, spanZ) - spanZ * 0.5
        const px = anchorX + ox
        const pz = anchorZ + oz
        const py = curve.surface(px, pz) + m.y + Math.sin(time * 0.45 + m.phase) * 0.22
        const camDist = Math.hypot(camX - px, camY - py, camZ - pz)
        // Keep foreground crisp & readable; mist only drapes softly over mid-to-far trees and water.
        const distMask = smooth(8.5, 14.5, camDist) * (1 - smooth(24, 38, camDist))
        const alpha = mistBaseAlpha * distMask * (0.75 + 0.25 * Math.sin(time * 0.6 + m.phase))
        if (alpha < 0.006) {
          clearQuad(mPos, mCol, i)
          continue
        }
        setQuad(
          mPos,
          mUv,
          mCol,
          i,
          px,
          py,
          pz,
          camRight.x * m.w,
          camRight.y * m.w,
          camRight.z * m.w,
          camUp.x * m.h,
          camUp.y * m.h,
          camUp.z * m.h,
          FULL_RECT,
          mistR,
          mistG,
          mistB,
          alpha,
        )
      }
      mMesh.setPositions(mPos)
      mMesh.setUVs(mUv)
      mMesh.setColors(mCol)
      mMesh.uploadData(false)
    }
  }
}
