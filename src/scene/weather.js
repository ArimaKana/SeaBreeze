import { BaseMaterial, MeshRenderer, MeshTopology, ModelMesh, RenderFace, Shader } from '@galacean/engine-core'
import { Color, Vector2, Vector3 } from '@galacean/engine-math'
import { rand } from '../game/catalog.js'
import { createCanvasTexture, lerp, smooth } from './geometry.js'
import { canvas2d, tau } from './shapes.js'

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
    if (a < 0.01) discard;
    gl_FragColor = vec4(tex.rgb * v_col.rgb, a);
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

// 2x2 sprite atlas for all airborne weather particles so rain, snow, petals,
// leaves, and sea-breeze motes share one single draw call and texture.
// [0,0] rain streak, [1,0] snowflake, [0,1] petal/leaf, [1,1] breeze mote.
function particleAtlas(engine) {
  const ctx = canvas2d(128, 128)
  // [0,0] Raindrop streak (vertical tapered bright droplet)
  const rainGrad = ctx.createLinearGradient(32, 4, 32, 60)
  rainGrad.addColorStop(0, 'rgba(235,249,255,0)')
  rainGrad.addColorStop(0.28, 'rgba(225,246,255,0.72)')
  rainGrad.addColorStop(0.82, 'rgba(255,255,255,0.95)')
  rainGrad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = rainGrad
  ctx.beginPath()
  ctx.ellipse(32, 32, 5.5, 26, 0, 0, tau)
  ctx.fill()

  // [1,0] Soft glowing snowflake
  const snowGrad = ctx.createRadialGradient(96, 32, 2, 96, 32, 25)
  snowGrad.addColorStop(0, 'rgba(255,255,255,1)')
  snowGrad.addColorStop(0.45, 'rgba(244,251,255,0.9)')
  snowGrad.addColorStop(0.8, 'rgba(230,245,255,0.35)')
  snowGrad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = snowGrad
  ctx.beginPath()
  ctx.arc(96, 32, 26, 0, tau)
  ctx.fill()

  // [0,1] Curved sakura petal / autumn leaf silhouette (white so vertex color tints it)
  ctx.save()
  ctx.translate(32, 96)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.bezierCurveTo(20, -18, 22, 10, 0, 24)
  ctx.bezierCurveTo(-22, 10, -20, -18, 0, -24)
  ctx.closePath()
  ctx.fill()
  // Soft inner notch highlight
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.beginPath()
  ctx.ellipse(-4, -3, 6, 12, -0.2, 0, tau)
  ctx.fill()
  ctx.restore()

  // [1,1] Sparkling sea-breeze mote / dandelion wisp
  const moteGrad = ctx.createRadialGradient(96, 96, 1, 96, 96, 24)
  moteGrad.addColorStop(0, 'rgba(255,255,255,1)')
  moteGrad.addColorStop(0.32, 'rgba(255,252,235,0.85)')
  moteGrad.addColorStop(0.68, 'rgba(255,248,220,0.22)')
  moteGrad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = moteGrad
  ctx.beginPath()
  ctx.arc(96, 96, 24, 0, tau)
  ctx.fill()

  return createCanvasTexture(engine, ctx.canvas, { mipmap: false, flipY: false })
}

function splashTexture(engine) {
  const ctx = canvas2d(64, 64)
  ctx.strokeStyle = 'rgba(226,247,255,0.82)'
  ctx.lineWidth = 4.2
  ctx.beginPath()
  ctx.arc(32, 32, 23, 0, tau)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,0.52)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(32, 32, 14, 0, tau)
  ctx.stroke()
  return createCanvasTexture(engine, ctx.canvas, { mipmap: false })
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

const wrap = (v, span) => ((v % span) + span) % span

export function weatherEffects(engine, parent, mobile) {
  const count = mobile ? 108 : 175
  const splashCount = mobile ? 20 : 32
  const r = rand(73219)
  const seeds = Array.from({ length: count }, (_, i) => ({
    x: r(),
    y: r(),
    z: r(),
    phase: r() * tau,
    speed: 0.78 + r() * 0.44,
    size: 0.76 + r() * 0.5,
    tone: i % 3,
    spin: (r() - 0.5) * 3.4,
  }))
  const splashes = Array.from({ length: splashCount }, () => ({
    x: (r() - 0.5) * 16,
    z: (r() - 0.5) * 16,
    phase: r(),
    rate: 1.55 + r() * 0.95,
    scale: 0.24 + r() * 0.2,
  }))

  // ── Batched airborne particles ──
  const pos = Array.from({ length: count * 4 }, () => new Vector3())
  const uv = Array.from({ length: count * 4 }, () => new Vector2())
  const col = Array.from({ length: count * 4 }, () => new Color(1, 1, 1, 0))
  const indices = new Uint16Array(count * 6)
  for (let i = 0; i < count; i++) {
    const v = i * 4
    indices.set([v, v + 1, v + 2, v, v + 2, v + 3], i * 6)
  }
  const mesh = new ModelMesh(engine)
  mesh.setPositions(pos)
  mesh.setUVs(uv)
  mesh.setColors(col)
  mesh.setIndices(indices)
  mesh.addSubMesh(0, indices.length, MeshTopology.Triangles)
  mesh.bounds.min.set(-80, -30, -80)
  mesh.bounds.max.set(130, 30, 130)
  mesh.uploadData(false)

  const mat = weatherMat(engine, particleAtlas(engine))

  const airEntity = parent.createChild('WeatherAir')
  const airRenderer = airEntity.addComponent(MeshRenderer)
  airRenderer.mesh = mesh
  airRenderer.setMaterial(mat)
  airRenderer.enableVertexColor = true
  airRenderer.castShadows = false
  airRenderer.receiveShadows = false

  // ── Batched rain ground splash rings ──
  const sPos = Array.from({ length: splashCount * 4 }, () => new Vector3())
  const sUv = []
  const sCol = Array.from({ length: splashCount * 4 }, () => new Color(1, 1, 1, 0))
  const sIdx = new Uint16Array(splashCount * 6)
  for (let i = 0; i < splashCount; i++) {
    const v = i * 4
    sUv.push(new Vector2(0, 0), new Vector2(1, 0), new Vector2(1, 1), new Vector2(0, 1))
    sIdx.set([v, v + 1, v + 2, v, v + 2, v + 3], i * 6)
  }
  const sMesh = new ModelMesh(engine)
  sMesh.setPositions(sPos)
  sMesh.setUVs(sUv)
  sMesh.setColors(sCol)
  sMesh.setIndices(sIdx)
  sMesh.addSubMesh(0, sIdx.length, MeshTopology.Triangles)
  sMesh.bounds.min.set(-80, -30, -80)
  sMesh.bounds.max.set(130, 30, 130)
  sMesh.uploadData(false)

  const sMat = weatherMat(engine, splashTexture(engine))

  const splashEntity = parent.createChild('WeatherSplashes')
  const splashRenderer = splashEntity.addComponent(MeshRenderer)
  splashRenderer.mesh = sMesh
  splashRenderer.setMaterial(sMat)
  splashRenderer.enableVertexColor = true
  splashRenderer.castShadows = false
  splashRenderer.receiveShadows = false

  const camRight = new Vector3(1, 0, 0)
  const camUp = new Vector3(0, 1, 0)
  const camFwd = new Vector3(0, 0, 1)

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

  return function update(curve, camera, focus, time, season, blend, active, daylight) {
    const snowBlend = season === '冬' ? blend.snow : 0
    const strength = Math.max(blend.rain, snowBlend, blend.petals)
    airEntity.isActive = active && strength > 0.015
    splashEntity.isActive = active && blend.rain > 0.04
    if (!airEntity.isActive && !splashEntity.isActive) return

    const worldMat = camera.entity.transform.worldMatrix
    const e = worldMat.elements
    camRight.set(e[0], e[1], e[2]).normalize()
    camUp.set(e[4], e[5], e[6]).normalize()
    camFwd.set(e[8], e[9], e[10]).normalize()

    const nightDim = lerp(0.55, 1, daylight.day)
    const spanX = 20,
      spanZ = 18,
      spanY = 10.5

    // Pick the dominant airborne layer (transitions smoothly via alpha).
    const isRain = blend.rain >= snowBlend && blend.rain >= blend.petals
    const isSnow = !isRain && snowBlend >= blend.petals
    const layerAlpha = isRain ? blend.rain : isSnow ? snowBlend : blend.petals

    if (airEntity.isActive) {
      const palette = SEASON_PETAL_COLORS[season] || SEASON_PETAL_COLORS.春
      const summerMote = !isRain && !isSnow && season === '夏'
      const winterFlurry = !isRain && !isSnow && season === '冬'
      const rect = isRain ? ATLAS_RECT[0] : isSnow || winterFlurry ? ATLAS_RECT[1] : summerMote ? ATLAS_RECT[3] : ATLAS_RECT[2]

      for (let i = 0; i < count; i++) {
        const s = seeds[i]
        let fallSpeed, driftX, driftZ, w, h, tilt, cr, cg, cb, alpha
        if (isRain) {
          fallSpeed = 13.2 * s.speed
          driftX = -2.3
          driftZ = 0.7
          w = 0.044 * s.size
          h = 0.44 * s.size
          tilt = -0.17
          cr = 0.88 * nightDim + 0.12
          cg = 0.96 * nightDim + 0.04
          cb = 1.0
          alpha = 0.78 * layerAlpha
        } else if (isSnow || winterFlurry) {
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
          // Spring cherry petals / summer golden motes / autumn maple leaves
          fallSpeed = (summerMote ? 0.45 : season === '秋' ? 1.55 : 1.18) * s.speed
          driftX = (summerMote ? -1.4 : -2.25) + Math.sin(time * 1.7 + s.phase) * 0.75
          driftZ = 0.45 + Math.cos(time * 1.4 + s.phase) * 0.45
          w = (summerMote ? 0.085 : season === '秋' ? 0.115 : 0.095) * s.size
          h = summerMote ? w : w * 1.32
          tilt = time * s.spin + s.phase
          const rgb = palette[s.tone]
          cr = rgb[0] * (summerMote ? 1 : lerp(0.55, 1, daylight.day))
          cg = rgb[1] * (summerMote ? 1 : lerp(0.58, 1, daylight.day))
          cb = rgb[2] * (summerMote ? 1 : lerp(0.68, 1, daylight.day))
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

        let rx, ry, rz, ux, uy, uz
        if (isRain) {
          const ct = Math.cos(tilt),
            st = Math.sin(tilt)
          // Rain aligns along vertical fall vector tilted gently with wind, width facing camera right.
          rx = camRight.x * w
          ry = camRight.y * w
          rz = camRight.z * w
          ux = st * h
          uy = ct * h
          uz = 0
        } else {
          const ct = Math.cos(tilt),
            st = Math.sin(tilt)
          const flutter = summerMote ? 1 : 0.55 + 0.45 * Math.abs(Math.cos(time * 2.4 + s.phase))
          rx = (camRight.x * ct - camUp.x * st) * w * flutter
          ry = (camRight.y * ct - camUp.y * st) * w * flutter
          rz = (camRight.z * ct - camUp.z * st) * w * flutter
          ux = (camRight.x * st + camUp.x * ct) * h
          uy = (camRight.y * st + camUp.y * ct) * h
          uz = (camRight.z * st + camUp.z * ct) * h
        }
        setQuad(pos, uv, col, i, px, py, pz, rx, ry, rz, ux, uy, uz, rect, cr, cg, cb, alpha * fadeEdge)
      }
      mesh.setPositions(pos)
      mesh.setUVs(uv)
      mesh.setColors(col)
      mesh.uploadData(false)
    }

    if (splashEntity.isActive) {
      for (let i = 0; i < splashCount; i++) {
        const sp = splashes[i]
        const cycle = (time * sp.rate + sp.phase) % 1
        const epoch = Math.floor(time * sp.rate + sp.phase)
        // Re-scatter each splash position deterministically every cycle around the player.
        const h1 = Math.sin(epoch * 127.1 + i * 311.7) * 43758.5453
        const h2 = Math.sin(epoch * 269.5 + i * 183.3) * 43758.5453
        const fx = focus.x + ((h1 - Math.floor(h1)) - 0.5) * 15
        const fz = focus.z + ((h2 - Math.floor(h2)) - 0.5) * 14
        const fy = curve.surface(fx, fz) + 0.045
        const radius = (0.06 + cycle * sp.scale)
        const a = blend.rain * 0.65 * (1 - cycle) * (1 - cycle)
        const v = i * 4
        sPos[v].set(fx - radius, fy, fz - radius)
        sPos[v + 1].set(fx + radius, fy, fz - radius)
        sPos[v + 2].set(fx + radius, fy, fz + radius)
        sPos[v + 3].set(fx - radius, fy, fz + radius)
        const c = lerp(0.62, 1, daylight.day)
        for (let k = 0; k < 4; k++) sCol[v + k].set(0.84 * c, 0.95 * c, 1 * c, a)
      }
      sMesh.setPositions(sPos)
      sMesh.setColors(sCol)
      sMesh.uploadData(false)
    }
  }
}
