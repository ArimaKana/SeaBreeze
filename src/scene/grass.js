import {
  BaseMaterial,
  MeshRenderer,
  MeshTopology,
  ModelMesh,
  RenderFace,
  Shader,
} from '@galacean/engine-core'
import { Vector2, Vector3, Vector4 } from '@galacean/engine-math'
import { isPlant, rand, tiles } from '../game/catalog.js'
import { STEP } from '../game/landform.js'
import { terraceLevel } from '../game/terraces.js'
import {
  TOWN_SIZE,
  outerGround,
  outerElevation,
  outerBeachTopZ,
  outerRoadKind,
  riverAt,
  townLayout,
} from '../game/town.js'
import { canvas2d, tau } from './shapes.js'
import { createCanvasTexture } from './geometry.js'

// Four rotationally independent silhouettes. Each has a solid centre and a
// border formed from overlapping round-tipped leaves of several lengths.
function tuftAtlas(engine) {
  const ctx = canvas2d(256, 256),
    random = rand(19573)
  ctx.fillStyle = 'white'
  for (let i = 0; i < 4; i++) {
    ctx.save()
    ctx.translate(64 + (i % 2) * 128, 64 + Math.floor(i / 2) * 128)
    ctx.beginPath()
    ctx.arc(0, 0, 34, 0, tau)
    ctx.fill()
    const count = [21, 26, 18, 24][i]
    for (let j = 0; j < count; j++) {
      const angle = (tau * (j + 0.36 * random())) / count
      const length = 13 + 8 * random(),
        width = 5.4 + 3.9 * random()
      ctx.save()
      ctx.rotate(angle)
      ctx.beginPath()
      ctx.ellipse(33 + 6 * random(), 0, length, width, (random() - 0.5) * 0.78, 0, tau)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }
  return createCanvasTexture(engine, ctx.canvas, { isSRGB: false })
}
// The whole field shares the view plane. The roots stay in world space so
// passing a clump never makes it swivel towards the camera position.
const vertex = `
  attribute vec3 POSITION;
  attribute vec2 TEXCOORD_0;
  attribute vec2 TEXCOORD_1;
  uniform mat4 renderer_MVPMat;
  uniform vec4 u_bend;
  uniform vec4 u_step;
  uniform vec4 u_bounds;
  uniform vec3 u_light;
  uniform float u_wind;
  uniform vec2 u_weather;
  varying vec3 v_pos;
  varying vec2 v_uv;
  varying vec2 v_root;
  varying float v_lift;
  varying vec3 v_tint;
  #include <ShadowVertexDeclaration>
  void main(){
    vec3 p=POSITION;
    vec2 offset=p.xz-u_bend.xy;
    float d=length(offset);
    float seed=fract(39.192*p.x+11.57*p.z);
    float fade=1.-smoothstep(6.+2.5*seed,11.+3.*seed,d);
    vec2 delta=p.xz-u_step.xy;
    float touch=(1.-smoothstep(.09,.58,length(delta)))*u_step.w;
    float pace=1.+u_wind*1.1;
    float gust=sin(dot(p.xz,vec2(1.82,1.1))-u_step.z*1.87*pace);
    float wind=(.67*gust+.33*sin(p.x*3.1-p.z*1.24-u_step.z*2.34*pace))*(.75+u_wind*1.25);
    float scale=fade*(1.-.43*touch);
    vec2 local=TEXCOORD_0;
    float shiver=sin(u_step.z*7.2+seed*41.)*.038*u_weather.y;
    // Keep the breeze to a gentle breath: swaying the blade silhouettes by
    // sub-pixels every frame still reads as shimmer across the whole meadow.
    float lift=local.y*(.82+.03*wind+shiver*.5)*scale;
    p.x+=local.x*fade+lift*wind*.10;
    p.z-=lift*.602;
    p.xz+=delta*touch*.31;
    offset=p.xz-u_bend.xy;
    p.y+=lift*.798-dot(offset*offset,u_bend.zw)-.016;
    v_lift=lift;
    v_pos=p;
    v_uv=TEXCOORD_1;
    v_root=vec2((POSITION.x-u_bounds.x)/u_bounds.z,1.-(POSITION.z-u_bounds.y)/u_bounds.w);
    float sunset=u_light.y*(1.-u_weather.x*.62);
    v_tint=mix(vec3(.134,.162,.395),vec3(.971,1.03,.939),u_light.x);
    v_tint*=vec3(1.+.35*sunset,1.-.15*sunset,1.-.347*sunset);
    v_tint*=mix(vec3(1.),vec3(.86,.91,.96),u_weather.x*.45*u_light.x);
    v_tint*=mix(vec3(1.),vec3(.68,.83,.92),u_weather.y*(.38+.62*u_light.x));
    v_tint*=.913+.102*seed+.203*lift+.051*wind;
    gl_Position=renderer_MVPMat*vec4(p,1.);
    #include <ShadowVertex>
  }
`
const fragment = `
  #include <common>
  uniform sampler2D u_cover;
  uniform sampler2D u_ground;
  uniform vec3 camera_Position;
  uniform vec2 u_weather;
  varying vec3 v_pos;
  varying vec2 v_uv;
  varying vec2 v_root;
  varying float v_lift;
  varying vec3 v_tint;
  #include <ShadowFragmentDeclaration>
  void main(){
    if(v_lift<.0)discard;
    // Soft, antialiased leaf edges instead of a hard alpha cutoff. A cutout
    // silhouette pops pixel by pixel as it sways, which reads as shimmer.
    float cover=texture2D(u_cover,v_uv).a;
    if(cover<.02)discard;
    vec3 col=texture2D(u_ground,v_root).rgb;
    // Include the golden autumn meadow while clipping tufts on paths and water.
    if(col.r>col.g*1.5||col.b>col.g*.85)discard;
    float shadow=1.;
    #ifdef SCENE_IS_CALCULATE_SHADOWS
      shadow=mix(min(.84,.405+.32*u_weather.y+.14*u_weather.x),1.,sampleShadowMap());
    #endif
    gl_FragColor=vec4(col*v_tint*shadow,smoothstep(.22,.72,cover));
  }
`
export function meadow(engine, parent, mobile, platforms) {
  const name = 'pomelo-meadow'
  const shader = Shader.find(name) || Shader.create(name, vertex, fragment)
  const atlas = tuftAtlas(engine)
  const makeMat = () => {
    const m = new BaseMaterial(engine, shader)
    m.renderFace = RenderFace.Double
    m.isTransparent = true
    m.shaderData.setTexture('u_cover', atlas)
    return m
  }
  const mat = makeMat()
  const outerMat = makeMat()
  const bend = new Vector4(),
    step = new Vector4(),
    innerBounds = new Vector4(),
    outerBounds = new Vector4(),
    light = new Vector3(),
    weatherVec = new Vector2()
  const directions = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]
  const chunks = []
  const outerChunks = []
  const clear = new Set()
  const layout = townLayout()
  let revision = -1
  let outerReady = false
  function isClearOuter(X, Z) {
    if (Z > outerBeachTopZ(X) - 0.02) return false
    if (outerRoadKind(X, Z)) return false
    if (Z < 0 && riverAt(X, Z)) return false
    for (const b of layout.buildings) {
      const pad = b.kind === 'lighthouse' || b.kind === 'clocktower' ? 2.1 : 2.35
      if (Math.abs(X - b.x) < pad && Math.abs(Z - b.z) < pad) return false
    }
    for (const t of layout.trees) {
      if (Math.hypot(X - t.x, Z - t.z) < 0.42) return false
    }
    return true
  }
  function pushTuft(pos, uv, mask, indices, root, angle, size, type) {
    const c = Math.cos(angle) * size,
      d = Math.sin(angle) * size,
      start = pos.length
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      pos.push(root)
      uv.push(new Vector2(u * c - v * d, v * c + u * d))
      mask.push(
        new Vector2((type % 2) * 0.5 + 0.25 + u * 0.25, Math.floor(type / 2) * 0.5 + 0.25 + v * 0.25),
      )
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  function populate(a, chunk) {
    const { x, z } = chunk
    const pos = [],
      uv = [],
      mask = [],
      indices = []
    const count = mobile ? 3 : 4
    for (let j = z; j < z + 10; j++)
      for (let i = x; i < x + 10; i++) {
        const index = j * a.w + i
        if (a.ground[index] !== 'grass' || clear.has(index)) continue
        const r = rand(41559 + index * 1269)
        for (let n = 0; n < count * count; n++) {
          const X = i + ((n % count) + 0.1 + 0.8 * r()) / count - 0.5
          const Z = j + (Math.floor(n / count) + 0.1 + 0.8 * r()) / count - 0.5
          if (terraceLevel(a, X, Z) !== a.heights[index]) continue
          const root = new Vector3(X, STEP * a.heights[index], Z)
          const angle = tau * r()
          let size = (mobile ? 0.394 : 0.343) + 0.139 * r()
          // Taper the fringe along paths and banks. Avoid broad leaves floating
          // past a cliff wall or closing over a single-tile path.
          for (const [dx, dz] of directions) {
            const nx = i + dx,
              nz = j + dz
            if (nx >= 0 && nx < a.w && nz >= 0 && nz < a.h) {
              const side = index + dx + dz * a.w
              if (a.ground[side] === 'grass' && a.heights[side] === a.heights[index] && !clear.has(side)) continue
            } else if (a.w === TOWN_SIZE && a.h === TOWN_SIZE && nz < a.h && a.heights[index] === 0 && outerGround(nx, nz) === 'grass') {
              continue
            }
            const edge = 0.5 - (X - i) * dx - (Z - j) * dz
            const limit = (edge + 0.069) * (dx ? 1.12 : 2.18)
            size = Math.min(size, limit)
          }
          pushTuft(pos, uv, mask, indices, root, angle, size, Math.floor(r() * 4))
        }
      }
    const old = chunk.renderer.mesh
    if (pos.length) {
      const mesh = new ModelMesh(engine)
      mesh.setPositions(pos)
      mesh.setUVs(uv)
      mesh.setUVs(mask, 1)
      mesh.setIndices(new Uint16Array(indices))
      mesh.addSubMesh(0, indices.length, MeshTopology.Triangles)
      mesh.bounds.min.set(x - 1, -12, z - 1)
      mesh.bounds.max.set(x + 10, 3, z + 10)
      mesh.uploadData(true)
      chunk.renderer.mesh = mesh
    } else chunk.renderer.mesh = null
    old?.destroy()
  }
  function populateOuter(a, chunk) {
    const { x, z } = chunk
    const pos = [],
      uv = [],
      mask = [],
      indices = []
    const count = mobile ? 3 : 4
    for (let j = z; j < z + 10; j++)
      for (let i = x; i < x + 10; i++) {
        if (i >= 0 && i < TOWN_SIZE && j >= 0 && j < TOWN_SIZE) continue
        if (outerGround(i, j) !== 'grass') continue
        const r = rand(91559 + ((i + 32) * 197 + (j + 32) * 1269))
        for (let n = 0; n < count * count; n++) {
          const X = i + ((n % count) + 0.1 + 0.8 * r()) / count - 0.5
          const Z = j + (Math.floor(n / count) + 0.1 + 0.8 * r()) / count - 0.5
          if (!isClearOuter(X, Z)) continue
          const root = new Vector3(X, outerElevation(X, Z), Z)
          const angle = tau * r()
          let size = (mobile ? 0.394 : 0.343) + 0.139 * r()
          // Taper cleanly along the curved outer sandy beach so tufts never spill onto sand.
          const beachEdge = outerBeachTopZ(X) - Z
          if (beachEdge < 0.5) size = Math.min(size, (beachEdge + 0.069) * 2.18)
          for (const [dx, dz] of directions) {
            const nx = i + dx,
              nz = j + dz
            if (nx >= 0 && nx < a.w && nz >= 0 && nz < a.h) {
              const side = nz * a.w + nx
              if (a.ground[side] === 'grass' && a.heights[side] === 0 && !clear.has(side)) continue
            } else if (outerGround(nx, nz) === 'grass') {
              continue
            }
            const edge = 0.5 - (X - i) * dx - (Z - j) * dz
            const limit = (edge + 0.069) * (dx ? 1.12 : 2.18)
            size = Math.min(size, limit)
          }
          if (size <= 0.04) continue
          pushTuft(pos, uv, mask, indices, root, angle, size, Math.floor(r() * 4))
        }
      }
    const old = chunk.renderer.mesh
    if (pos.length) {
      const mesh = new ModelMesh(engine)
      mesh.setPositions(pos)
      mesh.setUVs(uv)
      mesh.setUVs(mask, 1)
      mesh.setIndices(new Uint16Array(indices))
      mesh.addSubMesh(0, indices.length, MeshTopology.Triangles)
      mesh.bounds.min.set(x - 1, -12, z - 1)
      mesh.bounds.max.set(x + 10, 6, z + 10)
      mesh.uploadData(true)
      chunk.renderer.mesh = mesh
    } else chunk.renderer.mesh = null
    old?.destroy()
  }
  return function update(a, curve, player, time, daylight, groundRevision, active, air, texture, wind = 0.25, outer = null, rain = 0, cloud = 0) {
    if (!active) {
      parent.isActive = false
      return
    }
    parent.isActive = true
    if (revision !== groundRevision) {
      mat.shaderData.setTexture('u_ground', texture)
      clear.clear()
      for (const o of Object.values(a.items)) {
        if (isPlant(o)) continue
        for (const [x, z] of tiles(o)) clear.add(z * a.w + x)
      }
      for (const { x, z, platform } of platforms.values())
        clear.add((z + platform.z) * a.w + x + platform.x)
    }
    if (outer && !outerReady) {
      outerMat.shaderData.setTexture('u_ground', outer.texture)
      const [bx, bz, bw, bh] = outer.bounds
      outerMat.shaderData.setVector4('u_bounds', outerBounds.set(bx, bz, bw, bh))
      outerReady = true
    }
    if (!chunks.length)
      for (let z = 0; z < a.h; z += 10)
        for (let x = 0; x < a.w; x += 10) {
          const renderer = parent.createChild('Grass').addComponent(MeshRenderer)
          renderer.receiveShadows = true
          renderer.castShadows = false
          renderer.setMaterial(mat)
          chunks.push({ renderer, x, z })
        }
    if (outer && !outerChunks.length && a.w === TOWN_SIZE && a.h === TOWN_SIZE) {
      for (let z = -10; z < TOWN_SIZE; z += 10)
        for (let x = -10; x <= TOWN_SIZE; x += 10) {
          if (x >= 0 && x < TOWN_SIZE && z >= 0 && z < TOWN_SIZE) continue
          const renderer = parent.createChild('OuterGrass').addComponent(MeshRenderer)
          renderer.receiveShadows = true
          renderer.castShadows = false
          renderer.setMaterial(outerMat)
          outerChunks.push({ renderer, x, z, stale: true, key: '' })
        }
    }
    for (const chunk of chunks) {
      const { x, z, renderer } = chunk
      if (groundRevision !== revision) {
        // Include adjacent elevations. A raised neighbour changes corner arcs.
        let key = ''
        for (let j = Math.max(0, z - 1); j < Math.min(z + 11, a.h); j++)
          for (let i = Math.max(0, x - 1); i < Math.min(x + 11, a.w); i++) {
            const k = j * a.w + i
            key += String.fromCharCode(66 + a.heights[k] + (a.ground[k] === 'grass' && !clear.has(k) ? 10 : 0))
          }
        if (chunk.key !== key) {
          chunk.key = key
          chunk.stale = true
        }
      }
      const visible = Math.abs(x + 4.5 - curve.x) < 17 && Math.abs(z + 4.5 - curve.z) < 17
      if (visible && chunk.stale) {
        populate(a, chunk)
        chunk.stale = false
      }
      renderer.enabled = visible && !!renderer.mesh
    }
    for (const chunk of outerChunks) {
      const { x, z, renderer } = chunk
      if (groundRevision !== revision) {
        // Track only the abutting inner border cells so outer fringe updates if the player edits an edge tile.
        let key = ''
        const i0 = Math.max(0, x - 1),
          i1 = Math.min(a.w, x + 11)
        const j0 = Math.max(0, z - 1),
          j1 = Math.min(a.h, z + 11)
        for (let j = j0; j < j1; j++)
          for (let i = i0; i < i1; i++) {
            const k = j * a.w + i
            key += String.fromCharCode(66 + a.heights[k] + (a.ground[k] === 'grass' && !clear.has(k) ? 10 : 0))
          }
        if (chunk.key !== key) {
          chunk.key = key
          chunk.stale = true
        }
      }
      const visible = outerReady && Math.abs(x + 4.5 - curve.x) < 17 && Math.abs(z + 4.5 - curve.z) < 17
      if (visible && chunk.stale) {
        populateOuter(a, chunk)
        chunk.stale = false
      }
      renderer.enabled = visible && !!renderer.mesh
    }
    revision = groundRevision
    bend.set(curve.x, curve.z, curve.side, curve.depth)
    step.set(player.x, player.z, time, air ? 0 : 1)
    light.set(daylight.day, daylight.sunset, a.w)
    innerBounds.set(-0.5, -0.5, a.w, a.h)
    mat.shaderData.setVector4('u_bounds', innerBounds)
    weatherVec.set(cloud, rain)
    for (const m of outerReady ? [mat, outerMat] : [mat]) {
      const data = m.shaderData
      data.setVector4('u_bend', bend)
      data.setVector4('u_step', step)
      data.setVector3('u_light', light)
      data.setFloat('u_wind', wind)
      data.setVector2('u_weather', weatherVec)
    }
  }
}
