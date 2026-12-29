import {
  PointLight,
  FogMode,
  ShadowResolution,
  ShadowType,
  MSAASamples,
} from '@galacean/engine-core'
import { Vector2, Vector3, Ray, Color } from '@galacean/engine-math'
import { rollingSurface, place, placeRider, cliffFaces } from './terrain.js'
import { meadow } from './grass.js'
import { createSky } from './sky.js'
import { weatherEffects } from './weather.js'
import { WEATHERS } from '../game/weather.js'
import { DAILY_SHELLS } from '../game/journal.js'
import { composePhoto, computePhotoCameraPose } from '../game/camera.js'
import { gardenModel, waterLilies } from './garden.js'
import { flowingWater } from './water.js'
import { createTown } from './town.js'
import { outerElevation } from '../game/town.js'
import { terraceGeometry, terraceLevel } from '../game/terraces.js'
import { Horizon } from './curve.js'
import { quatFromUnitVectors, smooth } from './geometry.js'
import { stage } from './light.js'
import { canvas2d, library, picture, surface, group, box, ball, cyl, ring, turn, rod, shape, join } from './shapes.js'
import { toolEffects, beachSteps, aimMarker, wetSoil, heartEffect } from './effects.js'
import { playerModel } from './player.js'
import { nature, treeShadow } from './nature.js'
import { cropForm } from './crops.js'
import { recycler } from './recycler.js'
import { isCrop } from '../game/farm.js'
import { WISH_MS } from '../game/tea.js'
import { bugModel, displayModel, displayMovers } from './creatures.js'
import { animalHeight, animalRig } from './animals.js'
import { cottage, doorLeaf, interior, outdoor, stairsModel, wallModel } from './cottage.js'
import { craftModel, movingPart, digMark, gleam, pearlShell } from './crafts.js'
import { furnitureModel } from './furniture.js'
import { surfaceDishesModel } from './dishes.js'
import { isDishSurfaceId } from '../game/cooking.js'
import { playgroundModel, playgroundAnim } from './playground.js'
import { propAnim } from './propsAnim.js'
import { SEAT_SPECS, activityPose, transitionPose, isClickInteractive } from '../game/interactions.js'
import { VISITOR_NAMETAG_RANGE } from '../game/visitors.js'
import { wallMask, wallPath } from '../game/walls.js'
import { TRAM_SCALE, trackMask } from '../game/tram.js'
import { signOffset, trackModel, tramModel, tramCanopy } from './tram.js'
import { coasterScene } from './coaster.js'
import { landscape } from './ground.js'
import { STEP, elevation, brushBounds } from '../game/landform.js'
import { areaOf, ground, itemAt, entry, stairLanding, stairPivot, stairPose, stairSize } from '../game/world.js'
import { bugFlies, ledgeLift } from '../game/wildlife.js'
import {
  key,
  round,
  cell,
  dist,
  clamp,
  center,
  size,
  tiles,
  isTree,
  isPlant,
  isWall,
  isTrack,
  isCoaster,
  isDisplay,
  isFacility,
  furnitureNames,
  handmade,
  oriental,
  rand,
  inside,
} from '../game/catalog.js'

function floorTile(lib, parent, id, ctx, w, h, transparent = false) {
  const mat = surface(lib.engine, ctx.canvas, { repeat: transparent })
  mat.isTransparent = transparent
  const entity = lib.spawn(
    parent,
    id,
    (p) => {
      const plane = picture(p, mat, 0, 0, 0, w, h)
      plane.rotation.x = -turn
      if (transparent) {
        const uv = plane.geom.uvs
        for (let i = 0; i < uv.length; i += 2) {
          uv[i] *= w
          uv[i + 1] *= h
        }
      }
    },
    false,
    !transparent,
  )
  entity.transform.setPosition((w - 1) / 2, transparent ? 0.014 : 0, (h - 1) / 2)
  return { entity, mat, ctx }
}
function sea() {
  const ctx = canvas2d(4)
  ctx.fillStyle = '#246f9b'
  ctx.fillRect(0, 0, 4, 4)
  return ctx
}
function sandPebbles(p) {
  for (let i = 0; i < 3; i++)
    ball(
      p,
      i % 2 ? '#f8e3b8' : '#e4b992',
      Math.sin(i * 2.39) * 0.113,
      0.021,
      Math.cos(i * 2.39) * 0.128,
      0.069,
      0.036,
      0.056,
      7,
    )
}
export async function createIsland(canvas, game, skyCanvas, capture = null) {
  const { s, ui } = game
  const { engine, scene, root, camera, light, illuminate } = await stage(canvas)
  // Available on the local Galacean build. The npm version keeps its usual draw path.
  if ('enableMeshInstancing' in camera) camera.enableMeshInstancing = true
  const lib = library(engine)
  const mobile = matchMedia('(pointer:coarse)').matches
  const locked = matchMedia(
    '(orientation:portrait) and (pointer:coarse), (orientation:portrait) and (max-width:760px)',
  )
  const drawSky = createSky(skyCanvas)
  scene.shadowResolution = mobile ? ShadowResolution.Medium : ShadowResolution.High
  light.shadowType = mobile ? ShadowType.SoftLow : ShadowType.SoftHigh
  if (mobile) camera.msaaSamples = MSAASamples.TwoX
  const avatarModel = () => playerModel(root, lib, game.appearance(), capture?.portrait, s.player.angle)
  let player = avatarModel()
  let appearanceRevision = ui.avatarRevision
  const world = root.createChild('World')
  const coasters = coasterScene(lib, world, game)
  const porch = world.createChild('Porch').addComponent(PointLight)
  porch.distance = 4.57
  porch.color.set(1, 0.619, 0.26, 1)
  const curve = new Horizon()
  const effects = toolEffects(lib, world, curve, { spout: () => player.spout() })
  const markTool = aimMarker(lib, world, curve)
  const steps = beachSteps(lib, world, curve)
  const wet = wetSoil(lib, world, curve)
  const ocean = rollingSurface(lib, world, 'sea', sea(), s.island.w, 'sea')
  const town = createTown(lib, world, ui.season, mobile)
  const cliffs = cliffFaces(lib, world, ui.season)
  const water = world.createChild('Ripples')
  const animateWater = flowingWater(engine, water, ocean, s.island.w)
  const pads = Array.from({ length: 16 }, (_, i) =>
    lib.spawn(water, 'pads' + (i % 3), (p) => waterLilies(p, i % 3 === 0), false),
  )
  const grass = meadow(engine, world.createChild('Meadow'), mobile, game.platforms)
  const weatherFX = weatherEffects(engine, world.createChild('Weather'), mobile)
  const initialWeather = WEATHERS[ui.weather] || WEATHERS.sunny
  const weatherBlend = {
    rain: initialWeather.rain,
    snow: ui.season === '冬' ? initialWeather.snow : 0,
    wind: initialWeather.wind,
    cloud: initialWeather.cloud,
  }
  const bugs = [],
    entries = new Map(),
    trams = [],
    deco = [],
    floors = new Map()
  let terrainShape,
    shapeRevision = -1
  let home,
    door,
    room,
    stairsEntity,
    plane,
    grid,
    sceneID,
    revision = 0,
    terrain = -1
  const bobber = lib.spawn(world, 'bobber', (p) => {
    ring(p, '#eaffff', 0, 0.018, 0, 0.224, 0.012).rotation.x = turn
    ball(p, '#fff8dc', 0, 0.085, 0, 0.089)
    cyl(p, '#e95431', 0, 0.154, 0, 0.062, 0.072)
    rod(p, '#ff7250', [0, 0.116, 0], [0, 0.278, 0], 0.017)
  })
  const string = lib.spawn(world, 'line', (p) => cyl(p, '#fffee0', 0, 0.5, 0, 0.008, 1), false)
  const lineUp = new Vector3(0, 1, 0)
  const ripple = lib.spawn(
    world,
    'ripple',
    (p) => {
      ring(p, '#e2fbef', 0, 0.037, 0, 0.42, 0.012, 32).rotation.x = turn
    },
    false,
  )
  const school = Array.from({ length: 10 }, () =>
    lib.spawn(
      water,
      'fish',
      (p) => {
        ball(p, '#176274', 0, 0, 0, 0.085, 0.014, 0.204)
        for (const d of [-1, 1])
          ball(p, '#176274', 0.038 * d, 0, -0.186, 0.032, 0.013, 0.078, 7).rotation.y = -0.74 * d
      },
      false,
    ),
  )
  // One entity per insect, baked from its species. Animals are rigs of hinged
  // parts that play a stride while they move.
  const flies = game.insects.map((i) => bugFlies(i.name))
  game.insects.forEach((i) => bugs.push(lib.spawn(world, 'bug-' + i.name, (p) => bugModel(p, i.name))))
  const animals = game.animals.map((a, i) => animalRig(lib, world, a, i))
  const visitorRigs = new Map()
  let bare = animals.map((rig, i) => ({ rig, a: game.animals[i] })),
    firstLook = true
  const { entity: heart, mat: heartMat } = heartEffect(lib, world)
  // One teacup per guest during a tea party, set down beside each seat.
  const partyCups = Array.from({ length: 4 }, () =>
    lib.spawn(
      world,
      'party-cup',
      (p) => {
        cyl(p, '#fff8e6', 0, 0.03, 0, 0.036, 0.06, 0.027, 12)
        cyl(p, '#c98b52', 0, 0.058, 0, 0.037, 0.01, 0.029, 12)
        cyl(p, '#d89a3e', 0, 0.066, 0, 0.031, 0.006, 0.024, 12)
        ball(p, '#fff8e6', 0.04, 0.042, 0, 0.022, 0.028, 0.018, 8)
      },
      false,
      false,
    ),
  )
  const treasures = Array.from({ length: 5 }, () => {
    const earth = lib.spawn(world, 'dig', digMark, false)
    const star = lib.spawn(earth, 'gold-spark', gleam, false, false)
    return { earth, star }
  })
  const beachShells = Array.from({ length: DAILY_SHELLS }, () => {
    const shell = lib.spawn(world, 'pearl-shell', pearlShell)
    const glint = lib.spawn(shell, 'gold-spark', gleam, false, false)
    return { shell, glint }
  })
  const flag = lib.spawn(
    world,
    'destination',
    (p) => {
      ring(p, '#fffbd3', 0, 0.032, 0, 0.286, 0.029).rotation.x = turn
    },
    false,
  )
  const mark = ['#fff7cc', '#ff583c', '#ffe287'].map((c) =>
    lib.spawn(
      world,
      c,
      (p) => {
        for (const d of [-1, 1]) {
          box(p, c, d * 0.475, 0.041, 0, 0.046, 0.029, 1)
          box(p, c, 0, 0.041, 0.475 * d, 1, 0.029, 0.046)
        }
      },
      false,
    ),
  )
  // A translucent tile per cell of the pending range, rebuilt
  // only when the selection or the island changes.
  let range = null,
    rangeKey = ''
  const rangeMat = surface(lib.engine)
  rangeMat.isTransparent = true
  rangeMat.baseColor.set(1, 1, 1, 0.46)
  const badRangeMat = surface(lib.engine)
  badRangeMat.isTransparent = true
  badRangeMat.baseColor.set(1, 1, 1, 0.78)
  const flat = (x, z, y) => ({
    positions: new Float32Array([x - 0.44, y, z - 0.44, x + 0.44, y, z - 0.44, x + 0.44, y, z + 0.44, x - 0.44, y, z + 0.44]),
    normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
    uvs: new Float32Array(8),
    indices: new Uint16Array([0, 2, 1, 0, 3, 2]),
  })
  function showRange(a, from, to, wanted) {
    if (wanted === rangeKey) return
    rangeKey = wanted
    if (range) lib.release(range)
    range = null
    if (!from) return
    const ok = [],
      bad = []
    if (ui.linking) {
      const plan = game.trackPlan(from, to || from)
      for (const c of plan.cells)
        (plan.error ? bad : ok).push(flat(c.x, c.z, elevation(a, c.x, c.z) + 0.15))
    } else {
      for (const c of game.plantPlan(from, to || from).cells)
        (c.ok ? ok : bad).push(flat(c.x, c.z, elevation(a, c.x, c.z) + 0.041))
    }
    range = lib.spawn(
      world,
      'plant-range-' + wanted,
      (p) => {
        if (ok.length) shape(p, join(ok), '#fff3a8', 0, 0, 0, rangeMat)
        if (bad.length) shape(p, join(bad), '#ff3b2f', 0, 0, 0, badRangeMat)
      },
      false,
      false,
    )
  }
  function model(p, o, mask, side) {
    const { id } = o
    if (isTrack(o)) trackModel(p, id, mask, side)
    else if (isPlant(o) || ['stump', 'mushroom', 'hole', 'rocks'].includes(id)) nature(p, o, ui.season)
    else if (oriental[id]) gardenModel(p, id)
    else if (handmade[id]) craftModel(p, id)
    else if (isDisplay(o)) displayModel(p, o)
    else if (isFacility(o)) playgroundModel(p, o.id, o, false)
    else if (furnitureNames[id]) {
      furnitureModel(p, id)
      if (isDishSurfaceId(id) && o.dishes?.length) surfaceDishesModel(p, o)
    }
    else if (isWall(o)) wallModel(p, id, mask)
    else if (id === 'recycler') recycler(p, !!o.bin)
    else outdoor(p, id)
  }
  function buildScene() {
    const a = areaOf(s)
    if (!s.inside) {
      cliffs.setSeason(ui.season)
      town.setSeason(ui.season)
    }
    const base = s.inside ? (s.upstairs ? 'loft' : 'room') + s.house.level : 'island'
    const id = s.inside ? base + '-' + a.w + 'x' + a.h : base
    if (sceneID !== id) {
      sceneID = id
      terrain = -1
      for (const layer of floors.values()) {
        layer.plane.entity.isActive = false
        layer.grid.entity.isActive = false
      }
      // A new interior footprint replaces cached floors of the same level.
      if (s.inside)
        for (const [old, layer] of floors)
          if (old !== id && old.startsWith(base + '-')) {
            layer.plane.entity.destroy()
            layer.grid.entity.destroy()
            floors.delete(old)
          }
      room?.destroy()
      room = null
      cliffs.entity.isActive = ocean.entity.isActive = water.isActive = town.root.isActive = !s.inside
      scene.fogMode = s.inside ? FogMode.None : FogMode.Linear
      scene.background.solidColor = s.inside ? new Color(0.347, 0.686, 0.629, 1) : new Color(0, 0, 0, 0)
      if (s.inside)
        room = lib.spawn(world, 'frame-' + id, (p) => interior(p, a.w, a.h, s.loft ? (s.upstairs ? 2 : 1) : 0))
      if (!floors.has(id)) {
        const res = s.inside ? Math.min(104, Math.floor(2048 / Math.max(a.w, a.h))) : mobile ? 40 : 54
        const ctx = canvas2d(a.w * res, a.h * res)
        landscape(ctx, a, s, ui.season)
        const lines = canvas2d(64)
        lines.strokeStyle = 'rgba(255,255,240,.74)'
        lines.lineWidth = 1.36
        lines.strokeRect(0, 0, 64, 64)
        floors.set(id, {
          plane: s.inside
            ? floorTile(lib, world, 'floor-' + id, ctx, a.w, a.h)
            : rollingSurface(lib, world, 'terrain', ctx, a.w),
          grid: s.inside
            ? floorTile(lib, world, 'grid-' + id, lines, a.w, a.h, true)
            : rollingSurface(lib, world, 'land-grid', lines, a.w, 'grid'),
        })
        terrain = ui.groundRevision
      }
      ;({ plane, grid } = floors.get(id))
      plane.entity.isActive = true
    }
    if (terrain !== ui.groundRevision) {
      landscape(plane.ctx, a, s, ui.season)
      const tex = plane.mat.baseTexture
      tex.setImageSource(plane.ctx.canvas, 0, true)
      tex.generateMipmaps()
      terrain = ui.groundRevision
    }
    if (s.inside && s.loft) {
      const upper = s.upstairs ? 2 : 1
      const stairId = 'stairs-' + upper
      if (stairsEntity?.name !== stairId) {
        stairsEntity?.destroy()
        stairsEntity = lib.spawn(world, stairId, (p) => stairsModel(p, upper))
      }
      const pose = stairPose(a)
      const pivot = stairPivot(pose)
      stairsEntity.transform.setPosition(pivot.x, 0, pivot.z)
      stairsEntity.transform.setRotation(0, pose.rot * 90, 0)
      stairsEntity.isActive = true
    } else if (stairsEntity) stairsEntity.isActive = false
    const homeId = 'cottage' + s.house.level + '-' + s.house.style
    if (home?.name !== homeId) {
      if (home) lib.release(home)
      home = lib.spawn(world, homeId, (p) => cottage(p, s.house.level, false, s.house.style))
      door = lib.spawn(home, 'front-door-' + s.house.style, (p) =>
        doorLeaf(group(p, 0.48, 0, -1.7), s.house.style),
      )
      door.transform.setPosition(-0.48, 0, 1.7)
    }
    home.transform.setPosition(s.house.x, 0, s.house.z)
    for (const [k, data] of entries) {
      if (a.items[k] !== data.o || form(data.o) !== data.form) {
        data.entity.destroy()
        entries.delete(k)
      }
    }
    for (const [k, o] of Object.entries(a.items)) {
      if (entries.has(k) || isCoaster(o)) continue
      const c = center(o)
      const mask = connections(a, o)
      const side = platformSide(o)
      const name = form(o, mask, side)
      const decorations = o.id === 'pine' || !o.refill || (ui.season === '春' && o.id !== 'orange')
      const proxy = isTree(o) && !o.ready && decorations ? (p) => treeShadow(p, o, ui.season) : null
      const entity = lib.spawn(world, name, (p) => model(p, o, mask, side), true, true, proxy)
      entity.transform.setPosition(c.x, 0, c.z)
      const angle = (mask || isTrack(o) ? 0 : o.rot || 0) * 90 + (isTree(o) ? Math.sin(o.x * 6.726 + o.z) * 14 : 0)
      entity.transform.setRotation(0, angle, 0)
      const scale = isTree(o) ? 0.95 + Math.sin(o.x * 19 + o.z) * 0.08 : 1
      if (scale !== 1) entity.transform.setScale(scale, scale, scale)
      const animate = isDisplay(o)
        ? displayMovers(lib, entity, o)
        : isFacility(o)
          ? playgroundAnim(lib, entity, o.id, o, s, game)
          : movingPart(lib, entity, o.id, o, s) || propAnim(lib, entity, o.id, o, s, game)
      const sign = o.id === 'tramStop' && signOffset(mask, side)
      entries.set(k, { o, animate, form: name, entity, angle, x: c.x, z: c.z, sign })
    }
    if (!deco.length) {
      const r = rand(145211)
      for (let i = 0; i < 540; i++) {
        const x = r() * 49,
          z = r() * 49,
          t = ground(s.island, round(x), round(z))
        if (t !== 'sand') continue
        const entity = lib.spawn(world, 'pebbles', sandPebbles, false)
        entity.transform.setPosition(x, 0, z)
        deco.push({ entity, x, z, t, angle: r() * 110 - 55 })
      }
    }
    revision = ui.revision
  }
  function connections(a, o, moving = null) {
    return isTrack(o) ? trackMask(a, o, moving) : wallMask(a, o, moving)
  }
  function platformSide(o) {
    if (o.id === 'tramStop') return game.trams.nodes.get(key(o.x, o.z))?.platform
  }
  function form(o, mask = connections(areaOf(s), o), side = platformSide(o)) {
    if (o.id === 'tramStop') {
      const layout = side ? key(side.x, side.z) + (side.narrow ? '-narrow' : '') : 'marker'
      return o.id + '-track-' + mask + '-' + layout
    }
    if (isTrack(o)) return o.id + '-track-' + mask
    if (isWall(o)) return o.id + '-wall-' + mask
    // A showcase is rebuilt whenever its contents change.
    if (isDisplay(o)) return o.id + '-' + (o.show || []).map((e) => e.name).join('+')
    if (isDishSurfaceId(o.id)) return o.id + '-dishes-' + (o.dishes || []).join('+')
    if (isCrop(o)) return cropForm(o)
    if (o.id === 'sandbox') return 'sandbox-' + (o.stage || 0)
    if (o.id === 'recycler') return o.id + (o.bin ? '-full' : '')
    if (!o.ready && (isTree(o) || o.id === 'bush' || o.id === 'hydrangea'))
      return o.id + '-' + ui.season + (o.refill ? '-bare' : '')
    return o.id + (o.ready ? (o.wet ? '-wet' : '-sapling') : '') + (o.refill ? '-bare' : '')
  }
  let width = 0,
    height = 0,
    aspect = 1,
    span = 9,
    dt = 0,
    time = 0,
    frame,
    stopped = false
  let follow = { ...s.player },
    lastTick = -1,
    showingHome = false,
    eyeHeight = 0,
    footHeight = 0
  const CHASE_FOV = 44,
    CHASE_DISTANCE = 6.2,
    CHASE_PITCH = (15 * Math.PI) / 180
  let wasChase = false,
    wasPhoto = false,
    photoCam = { lens: 'rear', yaw: 0, pitch: 0.06, distance: 0, fov: 42, height: 1.42, offsetX: 0, offsetZ: 0 },
    chaseYaw = s.player.angle || 0,
    chaseClear = 1,
    avoidYaw = 0,
    avoidSide = 1
  const chaseInfo = { active: false, x: 0, z: 0, fx: 0, fz: 1, tan: 1, range: 34 }
  const photoFocus = { active: false, front: false, tx: 0, tz: 0 }
  const camPos = new Vector3(),
    chaseTarget = new Vector3()
  const angleDelta = (d) => Math.atan2(Math.sin(d), Math.cos(d))
  // Slide the chase camera around the cottage instead of pushing the lens
  // through its walls. Returns the yaw offset that clears the nearest facade.
  function houseAvoid(x, z, yaw, reach, side) {
    const hx = s.house.x,
      hz = s.house.z,
      x0 = hx - 2.58,
      x1 = hx + 2.58,
      z0 = hz - 1.82,
      z1 = hz + 1.95
    const dx = Math.max(x0 - x, 0, x - x1),
      dz = Math.max(z0 - z, 0, z - z1)
    if (dx * dx + dz * dz >= reach * reach) return 0
    const away = Math.atan2(x - hx, z - hz)
    let lo = 0,
      hi = 0
    for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
      const a = angleDelta(Math.atan2(x - cx, z - cz) - away)
      if (a < lo) lo = a
      if (a > hi) hi = a
    }
    const margin = 0.12,
      rel = angleDelta(yaw - away)
    if (rel < lo - margin || rel > hi + margin) return 0
    const low = lo - margin - rel,
      high = hi + margin - rel
    if (side && Math.abs(Math.abs(low) - Math.abs(high)) < 0.2) return side < 0 ? low : high
    return Math.abs(low) <= Math.abs(high) ? low : high
  }
  function currentActivity() {
    const a = areaOf(s)
    const actObj = game.activityItem?.()
    if (actObj && ui.activity) {
      const pose = activityPose(ui.activity, actObj)
      return pose ? { actObj, pose, worldY: elevation(a, actObj.x, actObj.z) + pose.y } : null
    }
    if (ui.transition) {
      const toY = elevation(a, s.player.x, s.player.z)
      const tr = transitionPose(ui.transition, { x: s.player.x, y: toY, z: s.player.z, angle: s.player.angle })
      if (!tr) return null
      if (tr.kind === 'walk') return { actObj: null, walkPose: tr, worldY: tr.y, isTransition: true }
      return { actObj: null, pose: tr, worldY: tr.y, isTransition: true }
    }
    return null
  }
  function view(shot) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return false
    const build = ui.mode === 'build'
    if (width !== w || height !== h) {
      width = w
      height = h
      aspect = w / h
      ui.viewportAspect = aspect
      const dpr = Math.min(1.75, window.devicePixelRatio || 1, (mobile ? 1450 : 2100) / w)
      engine.canvas.width = Math.round(width * dpr)
      engine.canvas.height = Math.round(height * dpr)
      camera.aspectRatio = aspect
    }
    const a = areaOf(s)
    const zoomFollow = clamp((a.w >= 18 ? 0.75 : 0) + (s.zoom - 1) * 1.12, 0, 0.93)
    // Give the facade the clear part of the screen. Keep the door, roof and
    // upstairs visible together, even when the player is far from home.
    const preview = ui.panel === 'home' && !s.inside && !build && aspect >= 1.15
    const homeHeight = [4.16, 4.45, 4.74, 5.18, 5.692, 6.095][s.house.level]
    const previewSpan = Math.max(homeHeight + 2.199, 12.667 / aspect)
    const activeAct = !build && !preview && !shot ? currentActivity() : null
    const visualPlayer = activeAct?.pose || activeAct?.walkPose || s.player
    const aim = preview
      ? { x: s.house.x + previewSpan * aspect * 0.182, z: s.house.z + 0.434 }
      : build
        ? ui.pan
        : s.inside
          ? {
              x: ((a.w - 1) / 2) * (1 - zoomFollow) + visualPlayer.x * zoomFollow,
              z: ((a.h - 1) / 2) * (1 - zoomFollow) + visualPlayer.z * zoomFollow,
            }
          : visualPlayer
    const instant = lastTick !== ui.tick || build || s.inside || preview || showingHome
    showingHome = preview
    lastTick = ui.tick
    for (const axis of ['x', 'z']) follow[axis] += (aim[axis] - follow[axis]) * (instant ? 1 : Math.min(1, dt * 9))
    if (shot) {
      follow.x = shot.x
      follow.z = shot.z
    }
    curve.area = a
    const actLift = activeAct?.pose ? activeAct.pose.camLift || 0 : 0
    const floor = STEP * terraceLevel(a, s.player.x, s.player.z) + actLift
    if (instant) {
      eyeHeight = build ? 0.3 : floor
      footHeight = floor
    } else {
      if (!ui.air) eyeHeight += (floor - eyeHeight) * (1 - Math.exp(-7 * dt))
      // Lift the leading foot on approach instead of passing through the ledge.
      const p = s.player
      const dx = p.x - round(p.x),
        dz = p.z - round(p.z)
      const rise = (side, neighbor) =>
        Math.abs(neighbor - floor - STEP) < 0.001 ? STEP * smooth(0.22, 0.5, Math.abs(side)) : 0
      const lift = Math.max(
        rise(dx, elevation(a, round(p.x) + Math.sign(dx), p.z)),
        rise(dz, elevation(a, p.x, round(p.z) + Math.sign(dz))),
      )
      footHeight += (floor + lift - footHeight) * (1 - Math.exp(-34 * dt))
    }
    const photo = !!ui.camera && !build && !preview && !shot
    const chase = !photo && !!ui.chase && !s.inside && !build && !preview && !shot
    chaseInfo.active = chase || photo
    if (photo) {
      const targetCam = ui.camera
      const lensChanged = photoCam.lens !== targetCam.lens
      const rate = !wasPhoto || lensChanged || instant || !dt ? 1 : 1 - Math.exp(-10 * dt)
      if (!wasPhoto || lensChanged || instant) {
        Object.assign(photoCam, {
          lens: targetCam.lens,
          yaw: targetCam.yaw,
          pitch: targetCam.pitch,
          distance: targetCam.distance,
          fov: targetCam.fov,
          height: targetCam.height,
          offsetX: targetCam.offsetX,
          offsetZ: targetCam.offsetZ,
        })
      } else {
        photoCam.yaw += angleDelta(targetCam.yaw - photoCam.yaw) * rate
        for (const f of ['pitch', 'distance', 'fov', 'height', 'offsetX', 'offsetZ']) {
          photoCam[f] += (targetCam[f] - photoCam[f]) * rate
        }
      }
      const surfaceY = (x, z) => (inside(a, round(x), round(z)) ? terraceLevel(a, x, z) * STEP : outerElevation(x, z))
      const baseGround = s.inside ? 0 : surfaceY(follow.x, follow.z)
      const actLift = activeAct?.pose ? Math.max(0, activeAct.worldY - baseGround) : 0
      const pose = computePhotoCameraPose(
        photoCam,
        { x: follow.x, z: follow.z, groundY: baseGround, actLift },
        { inside: s.inside, surfaceY, aspect },
      )
      if (photoCam.lens === 'front' && targetCam.lookAtCam && !activeAct?.pose) {
        s.player.angle = Math.atan2(pose.cx - s.player.x, pose.cz - s.player.z)
      }
      span = pose.span
      camera.isOrthographic = false
      camera.orthographicSize = span / 2
      camera.fieldOfView = photoCam.fov
      camera.entity.transform.setPosition(pose.cx, pose.cy, pose.cz)
      camera.entity.transform.lookAt(chaseTarget.set(pose.tx, pose.ty, pose.tz))
      scene.shadowDistance = 36
      scene.fogStart = Math.max(18, photoCam.distance + 12)
      scene.fogEnd = Math.max(46, photoCam.distance + 34)
      curve.follow(photoCam.lens === 'rear' ? pose.cx : pose.tx, photoCam.lens === 'rear' ? pose.cz : pose.tz, Math.max(span, 8), true)
      chaseInfo.x = pose.cx
      chaseInfo.z = pose.cz
      chaseInfo.fx = pose.flatFx
      chaseInfo.fz = pose.flatFz
      chaseInfo.tan = Math.tan((photoCam.fov * Math.PI) / 360) * aspect
      chaseInfo.range = Math.max(48, photoCam.distance + 36)
      photoFocus.active = true
      photoFocus.front = photoCam.lens === 'front'
      photoFocus.tx = follow.x
      photoFocus.tz = follow.z
    } else if (chase) {
      photoFocus.active = false
      if (!wasChase || instant) {
        ui.camYaw = s.player.angle || 0
        ui.camPitch = 0
        chaseClear = 1
      }
      const pitch = clamp(CHASE_PITCH + (ui.camPitch || 0), 0.1, 0.62)
      const distance = CHASE_DISTANCE / s.zoom
      const fov = CHASE_FOV
      // Match the top view's convention: span is the visible height at the
      // character, so picking thresholds and grass offsets remain coherent.
      span = 2 * distance * Math.tan((fov * Math.PI) / 360)
      const tx = follow.x,
        tz = follow.z,
        ty =
          (activeAct
            ? activeAct.worldY
            : ui.air
              ? ui.air.y
              : footHeight) + 1.18
      chaseTarget.set(tx, ty, tz)
      const reach = Math.cos(pitch) * distance
      const desiredYaw = ui.camYaw || 0
      if (!wasChase || instant) {
        avoidYaw = houseAvoid(tx, tz, desiredYaw, reach, avoidSide)
        avoidSide = Math.sign(avoidYaw) || avoidSide
      } else {
        const offset = houseAvoid(tx, tz, desiredYaw, reach, avoidSide)
        if (offset) avoidSide = Math.sign(offset)
        avoidYaw += (offset - avoidYaw) * (1 - Math.exp(-(offset ? 12 : 7) * dt))
      }
      chaseYaw = desiredYaw + avoidYaw
      const fx = Math.sin(chaseYaw),
        fz = Math.cos(chaseYaw)
      let cx = tx - fx * reach,
        cz = tz - fz * reach
      const surfaceY = (x, z) => (inside(a, round(x), round(z)) ? terraceLevel(a, x, z) * STEP : outerElevation(x, z))
      let cy = Math.max(ty + Math.sin(pitch) * distance, surfaceY(cx, cz) + 0.58)
      let limit = 1
      for (let i = 1; i <= 16; i++) {
        const t = i / 16,
          sx = tx + (cx - tx) * t,
          sy = ty + (cy - ty) * t,
          sz = tz + (cz - tz) * t
        if (sy < surfaceY(sx, sz) + 0.34) {
          limit = Math.max(0.18, (i - 1) / 16)
          break
        }
      }
      // Keep tall trees and garden pieces from engulfing the lens. Test the
      // ground-plane segment against each nearby vertical cylinder once.
      const sx = cx - tx,
        sz = cz - tz,
        seg2 = sx * sx + sz * sz
      if (seg2 > 1e-4)
        for (const { o, x, z } of entries.values()) {
          let radius = 0
          if (isTree(o) && !o.ready) radius = 1.16
          else if (isFacility(o) && (!activeAct || activeAct.actObj !== o)) radius = 1.1
          else if (handmade[o.id]) radius = 0.62
          else if (oriental[o.id]) radius = 0.95
          if (!radius || Math.abs(x - tx) > 9 || Math.abs(z - tz) > 9) continue
          const px = x - tx,
            pz = z - tz,
            t = (px * sx + pz * sz) / seg2
          if (t <= 0.04) continue
          const d2 = (px - sx * t) ** 2 + (pz - sz * t) ** 2
          if (d2 >= radius * radius) continue
          const height = isTree(o) ? 3.55 : isFacility(o) ? 3.1 : handmade[o.id] ? 2.4 : 2.2
          if (ty + (cy - ty) * Math.min(1, t) > terraceLevel(a, x, z) * STEP + height) continue
          const enter = t - Math.sqrt(radius * radius - d2) / Math.sqrt(seg2)
          if (enter >= limit) continue
          limit = Math.max(0.16, enter - 0.012)
        }
      if (instant || !wasChase) chaseClear = limit
      else if (limit < chaseClear) chaseClear = limit
      else chaseClear += (limit - chaseClear) * (1 - Math.exp(-9 * dt))
      const t = Math.min(limit, chaseClear)
      cx = tx + (cx - tx) * t
      cy = ty + (cy - ty) * t
      cz = tz + (cz - tz) * t
      camera.isOrthographic = false
      camera.orthographicSize = span / 2
      camera.fieldOfView = fov
      camera.entity.transform.setPosition(cx, cy, cz)
      camera.entity.transform.lookAt(chaseTarget)
      scene.shadowDistance = 30
      scene.fogStart = 18
      scene.fogEnd = 44
      curve.follow(follow.x, follow.z, span, true)
      chaseInfo.x = cx
      chaseInfo.z = cz
      chaseInfo.fx = fx
      chaseInfo.fz = fz
      chaseInfo.tan = Math.tan((fov * Math.PI) / 360) * aspect
      chaseInfo.range = 46
    } else {
      photoFocus.active = false
      const degrees = preview ? 24 : build ? (ui.tab === '地形' ? 68 : 61) : s.inside ? 45 : 37
      const pitch = ((shot?.pitch ?? degrees) * Math.PI) / 180
      const nearHome =
        build || s.inside ? 0 : Math.max(s.house.level - 1, 0) * (1 - smooth(5.7, 10, dist(follow, s.house)))
      // Leave space above the plan for a full vertical loop and its marker.
      const editTrack = build && ui.coaster?.course
      const buildY = editTrack ? 2.42 + elevation(a, ui.coaster.path[0].x, ui.coaster.path[0].z) : 0.13
      const y = preview ? homeHeight * 0.448 : s.inside ? 0.59 : build ? buildY : 0.88 + eyeHeight + nearHome * 0.172
      span = preview
        ? previewSpan
        : (build
            ? Math.max(editTrack ? 12.4 : 10.6, 16 / aspect, s.inside ? a.h * 1.54 + 1 : 0)
            : s.inside
              ? Math.max(Math.min(11.8, a.h * 0.878 + 2.66), Math.min(a.w + 1.83, 16) / aspect)
              : Math.max(8.45, 13.49 / aspect) +
                nearHome * 0.435 +
                (activeAct?.actObj?.id === 'ferrisWheel' ? 2.4 : 0)) / s.zoom
      // Allow a close-up without tightening the curvature or clipping the backdrop.
      if (shot) span = Math.max(shot.span, 7)
      const framing = shot?.span ?? span
      camera.isOrthographic = s.inside || build
      camera.orthographicSize = framing / 2
      camera.fieldOfView = 32
      const distance = camera.isOrthographic ? 21 : (framing * 0.5) / Math.tan((Math.PI * 16) / 180)
      const z = follow.z + (build ? span * (s.inside ? 0.073 : 0.12) : s.inside ? -0.18 : -0.235)
      camPos.set(follow.x, shot?.y ?? y, shot?.z ?? z)
      const yaw = ((shot?.yaw ?? 0) * Math.PI) / 180
      const reach = Math.cos(pitch) * distance
      camera.entity.transform.setPosition(
        camPos.x + Math.sin(yaw) * reach,
        camPos.y + Math.sin(pitch) * distance,
        camPos.z + Math.cos(yaw) * reach,
      )
      camera.entity.transform.lookAt(camPos)
      scene.shadowDistance = distance + span * 1.32
      scene.fogStart = distance + span * 0.72
      scene.fogEnd = distance + span * 2.15
      curve.follow(follow.x, follow.z, span, camera.isOrthographic)
    }
    wasChase = chase
    wasPhoto = photo
    const targetWeather = WEATHERS[ui.weather] || WEATHERS.sunny
    const weatherRate = instant || !dt ? 1 : 1 - Math.exp(-1.8 * dt)
    for (const field of ['rain', 'snow', 'wind', 'cloud']) {
      const targetVal = field === 'snow' && ui.season !== '冬' ? 0 : targetWeather[field]
      weatherBlend[field] += (targetVal - weatherBlend[field]) * weatherRate
    }
    if (ui.season !== '冬') weatherBlend.snow = 0
    if (!s.inside) {
      const fogTighten = 1 - weatherBlend.rain * 0.22 - weatherBlend.snow * 0.11
      scene.fogStart *= fogTighten
      scene.fogEnd *= fogTighten
    }
    const daylight = illuminate(ui.hour, s.inside, weatherBlend)
    if (!s.inside) {
      // Keep clouds moving across the title transition. Offline shots use their own clock.
      const skyTime = capture && !capture.live ? time : performance.now() / 1000
      drawSky(daylight.sky, skyTime, w, h)
    }
    const nightWarm = smooth(0.42, 0.92, 1 - daylight.day)
    const warm = s.inside ? 0 : Math.max(nightWarm, weatherBlend.rain * 0.62)
    lib.glow.emissiveColor.set(warm, 0.52 * warm, 0.136 * warm, 1)
    porch.enabled = warm > 0.001
    if (porch.enabled) {
      porch.intensity = Math.max(nightWarm * 1.76, weatherBlend.rain * 1.15)
      porch.entity.transform.setPosition(s.house.x, curve.surface(s.house.x, s.house.z) + 1.71, s.house.z + 2.164)
    }
    if (plane?.mat) {
      const wetGround = s.inside ? 0 : weatherBlend.rain
      plane.mat.roughness = 0.96 - wetGround * 0.36
      plane.mat.specularIntensity = 0.14 + wetGround * 0.18
    }
    grass(
      a,
      curve,
      s.player,
      time,
      daylight,
      ui.groundRevision,
      !s.inside && !build && ui.season !== '冬',
      ui.air,
      plane.mat.baseTexture,
      weatherBlend.wind,
      town.outerGround,
      s.inside ? 0 : weatherBlend.rain,
      s.inside ? 0 : weatherBlend.cloud,
    )
    if (!s.inside) {
      if (shapeRevision !== ui.shapeRevision) {
        terrainShape = terraceGeometry(a)
        shapeRevision = ui.shapeRevision
      }
      plane.bend(curve, terrainShape)
      if (build) grid.bend(curve, terrainShape)
      cliffs.bend(curve, terrainShape, time, scene.fogEnd, daylight.day, weatherBlend.rain)
      ocean.bend(curve)
      const streamMesh = town.bend(curve, true)
      animateWater(plane, a, time, ui.groundRevision, scene.fogEnd, daylight, weatherBlend.rain, streamMesh)
    } else town.bend(curve, false)
    weatherFX(curve, camera, follow, time, ui.season, weatherBlend, !s.inside && !build, daylight, {
      area: a,
      house: s.house,
      groundRevision: ui.groundRevision,
      shapeRevision: ui.shapeRevision,
      revision: ui.revision,
      far: scene.fogEnd,
    })
    return true
  }
  const r = rand(909)
  const waterSpots = Array.from({ length: 1900 }, () => ({ x: r() * 62 - 6, z: r() * 62 - 6 }))
  let ghost, ghostId
  let marksAt = 0
  function update(shot) {
    if (ui.avatarRevision !== appearanceRevision) {
      player.dispose()
      player = avatarModel()
      appearanceRevision = ui.avatarRevision
    }
    if (ui.revision !== revision) buildScene()
    if (!view(shot)) return
    const a = areaOf(s),
      p = s.player,
      build = ui.mode === 'build'
    if (stairsEntity) stairsEntity.isActive = s.inside && !!s.loft && ui.lifted?.id !== 'stairs'
    const maxX = span * aspect * 0.93 + 2.1,
      maxZ = span * 1.65 + 3,
      view3d = chaseInfo
    function visible(x, z, pad = 0) {
      if (view3d.active) {
        const dx = x - view3d.x,
          dz = z - view3d.z,
          along = dx * view3d.fx + dz * view3d.fz
        if (along < -2.6 - pad || along > view3d.range + pad) return false
        return Math.abs(dx * view3d.fz - dz * view3d.fx) < Math.max(0, along) * view3d.tan + 3.6 + pad
      }
      return (
        Math.abs(x - follow.x) < maxX + pad &&
        z - follow.z < 0.981 * span + 1 + pad &&
        follow.z - z < maxZ + pad + (pad ? 6 : 0)
      )
    }
    town.update(curve, visible, time, ui, !s.inside, ui.shapeRevision, a, p, !shot && !ui.camera)
    coasters.update(curve, visible, time)
    let carCount = 0
    if (!s.inside && !build) {
      for (const line of game.trams.lines) {
        const { car, number } = line
        if (!visible(car.x, car.z, 1.4)) continue
        if (carCount === trams.length) {
          const entity = lib.spawn(world, 'tram-car', tramModel)
          trams.push({ entity, canopy: lib.spawn(entity, 'tram-canopy', tramCanopy) })
        }
        const tram = trams[carCount++]
        const { entity, canopy } = tram
        tram.stop = car.at < 0 ? null : line.path[line.stations[car.at]]
        entity.isActive = true
        place(curve, entity, car.x, car.z, car.angle * 180 / Math.PI)
        const boarding = ui.activity?.line === number && !ui.activity.waiting
        const open = boarding ? smooth(0, 0.15, ui.activity.age)
          : ui.transition?.tramLine === number ? 1 - smooth(0.15, 0.3, ui.transition.elapsed) : 0
        canopy.isActive = open < 1
        if (canopy.isActive) {
          canopy.transform.setPosition(0, 0, -0.68 * TRAM_SCALE.z * open)
          canopy.transform.setScale(1, 1, 1 - open)
        }
      }
    }
    for (; carCount < trams.length; carCount++) trams[carCount].entity.isActive = false
    home.isActive = !s.inside
    const crossing = ui.crossing
    const opening = !crossing
      ? 0
      : crossing.switched
        ? 1 - smooth(0.4, 0.68, crossing.elapsed)
        : smooth(0.01, 0.29, crossing.elapsed)
    door.transform.setRotation(0, -86 * opening, 0)
    place(curve, home, s.house.x, s.house.z)
    function blocksPhotoLens(x, z) {
      if (!photoFocus.active) return false
      const cx = chaseInfo.x,
        cz = chaseInfo.z
      if (Math.hypot(x - cx, z - cz) < 1.38) return true
      if (!photoFocus.front) return false
      const sx = photoFocus.tx - cx,
        sz = photoFocus.tz - cz,
        seg2 = sx * sx + sz * sz
      if (seg2 < 1e-4) return false
      const px = x - cx,
        pz = z - cz,
        t = (px * sx + pz * sz) / seg2
      if (t <= 0 || t >= 0.92) return false
      return (px - sx * t) ** 2 + (pz - sz * t) ** 2 < 1.25 * 1.25
    }
    for (const en of entries.values()) {
      const { entity, o, x, z, angle } = en
      const pad = o.id === 'ferrisWheel' ? 4.2 : isFacility(o) || o.id === 'tramStop' ? 1.5 : 0
      entity.isActive =
        visible(x, z, pad) &&
        !(isTree(o) && !o.ready && blocksPhotoLens(x, z)) &&
        !(ui.lifted && o.x === ui.lifted.x && o.z === ui.lifted.z && ui.target && !game.problem(ui.target))
      if (!entity.isActive) continue
      const sway = ui.shake && o.x === ui.shake.x && o.z === ui.shake.z
      en.animate?.(time, dt, sway)
      const windTilt =
        !s.inside && isTree(o) && !o.ready && weatherBlend.wind > 0.3
          ? Math.sin(time * (1.55 + weatherBlend.rain * 0.65) + x * 0.73 + z * 0.51) *
            (weatherBlend.wind * 0.8 + weatherBlend.rain * 0.75)
          : 0
      place(
        curve,
        entity,
        x,
        z,
        angle,
        0,
        sway
          ? Math.sin((0.62 - ui.swing) * 22) * Math.min(0.7, ui.swing) * smooth(0.62, 0.46, ui.swing) * 17
          : windTilt,
      )
    }
    for (const d of deco) {
      d.entity.isActive = !s.inside && visible(d.x, d.z) && ground(a, round(d.x), round(d.z)) === d.t
      if (d.entity.isActive) place(curve, d.entity, d.x, d.z, d.angle)
    }
    const walkingIn = crossing && !crossing.switched && !s.inside
    const avatar = walkingIn ? { ...p, z: p.z - 0.33 * smooth(0.17, 0.41, crossing.elapsed) } : p
    const stepZ = avatar.z - s.house.z
    const step =
      s.inside || build
        ? 0
        : (1 - smooth(0.62, 0.85, Math.abs(p.x - s.house.x))) *
          (0.137 * (1 - smooth(2.21, 2.37, stepZ)) + 0.131 * (1 - smooth(2.02, 2.19, stepZ))) *
          smooth(1.26, 1.57, stepZ)
    const activeAct = !build ? currentActivity() : null
    const actPose = activeAct?.pose || null
    const walkPose = activeAct?.walkPose || null
    const renderAvatar = walkPose ? { x: walkPose.x, z: walkPose.z, angle: walkPose.angle } : avatar
    const renderUi = walkPose ? { ...ui, moving: true, velocity: walkPose.velocity } : ui
    const playerElev = actPose
      ? curve.height(actPose.x, actPose.z) + activeAct.worldY
      : walkPose
        ? curve.height(walkPose.x, walkPose.z) + activeAct.worldY
        : curve.height(p.x, avatar.z) + step + (ui.air?.y ?? footHeight)
    const playerGround = actPose
      ? curve.surface(actPose.x, actPose.z)
      : walkPose
        ? curve.surface(walkPose.x, walkPose.z)
        : curve.surface(p.x, avatar.z) + step
    player.root.isActive = !(wasPhoto && ui.camera?.lens === 'rear')
    player(renderAvatar, time, dt, renderUi, itemAt(a, round(renderAvatar.x), round(renderAvatar.z)), playerElev, playerGround, actPose)
    if (actPose && ui.activity?.kind !== 'coaster') {
      const base = ui.activity?.car || (isFacility(activeAct.actObj) ? center(activeAct.actObj) : ui.transition?.rideCenter)
      placeRider(curve, player.root, base, actPose)
    }
    markTool(game, time, !!shot || !!ui.camera)
    steps(s, ui, actPose ? 0 : player.strike, time, player.ahead, s.inside ? 0 : weatherBlend.rain, !!actPose)
    effects(s.inside || build ? null : ui.impact, time, a)
    wet(game, time)
    const spots = s.inside || build ? [] : game.journal.spots()
    treasures.forEach(({ earth, star }, i) => {
      const treasure = spots[i]
      earth.isActive = !!treasure && visible(treasure.x, treasure.z)
      if (!earth.isActive) return
      place(curve, earth, treasure.x, treasure.z)
      const pulse = Math.sin(time * 3 + i) * 0.21 + 0.81
      star.transform.setPosition(0, 0.38 + pulse * 0.095, 0)
      star.transform.setScale(pulse, pulse, pulse)
      star.transform.setRotation(0, time * 100, 0)
    })
    const shells = s.inside || build ? [] : game.journal.shells()
    beachShells.forEach(({ shell, glint }, i) => {
      const p = shells[i]
      shell.isActive = !!p && visible(p.x, p.z)
      if (!shell.isActive) return
      place(curve, shell, p.x, p.z, ((p.x % 5) - 2) * 8)
      const pulse = 0.39 + 0.21 * Math.sin(time * 4 + p.x)
      glint.transform.setPosition(0.28, 0.53 + pulse * 0.11, -0.08)
      glint.transform.setScale(pulse, pulse, pulse)
      glint.transform.setRotation(0, time * 85, 0)
    })
    const now = Date.now()
    bugs.forEach((b, i) => {
      const point = game.insects[i]
      b.isActive = !s.inside && !build && point.until <= now && !point.asleep && visible(point.x, point.z)
      if (!b.isActive) return
      b.transform.setPosition(point.x, curve.surface(point.x, point.z) + point.y, point.z)
      if (flies[i]) {
        b.transform.setRotation(-31, Math.sin(time + i) * 65, 15 * Math.sin(time * 3 + i))
        b.transform.setScale(1.42 * (0.69 + 0.284 * Math.sin(17 * time)), 1.3, 1.05)
      } else {
        b.transform.setRotation(0, Math.sin(time * 0.6 + i) * 60, 0)
        b.transform.setScale(1.25, 1.25, 1.25)
      }
    })
    const party = ui.party && ui.party.phase !== 'result' ? ui.party : null
    const seatLift = (id) => {
      const g = party?.guests.find((x) => x.id === id)
      return g ? Math.max(0, (g.lift || 0) - 0.03) : 0
    }
    // Sculpting a skin takes a while on a phone. Those in view when the island
    // opens are made before it shows, the rest a little per frame, nearest
    // first. Offline capture waits for everything it is about to show, the
    // live tour behind the start page does not.
    if (bare.length) {
      const seen = ({ a }) => !s.inside && visible(a.x, a.z),
        from = s.inside ? s.house : p
      if (firstLook || (capture && !capture.live)) bare.filter(seen).forEach((b) => b.rig.dress())
      else {
        const wait = (b) => dist(b.a, from) + (seen(b) ? 0 : 100)
        bare.sort((b, c) => wait(b) - wait(c))
        bare[0].rig.dress(performance.now() + (seen(bare[0]) ? 8 : 4))
      }
      bare = bare.filter((b) => !b.rig.dressed())
      firstLook = false
    }
    game.animals.forEach((a, i) => {
      const rig = animals[i]
      const seated = !!party && !!a.seated
      rig.entity.isActive = rig.dressed() && ((!s.inside && !build) || (seated && !build)) && visible(a.x, a.z)
      if (!rig.entity.isActive) return
      rig.tick(a, time, dt)
      // Stepping onto a terrace lifts the body clear of the wall, the way the
      // player lifts a foot, instead of letting it pass through the ledge.
      const lift = seated ? 0 : STEP * smooth(0, 1, ledgeLift(a, s.island))
      place(
        curve,
        rig.entity,
        a.x,
        a.z,
        (a.angle * 180) / Math.PI,
        (seated ? seatLift(a.id) : 0) + lift,
        seated ? Math.sin(time * 2.2 + i) * 2.4 : 0,
      )
    })
    const liveVisitors = game.visitors || []
    const partyVisitors = party
      ? party.guests
          .filter((g) => g.type === 'visitor')
          .map((g) => ({
            guest: g,
            actor: liveVisitors.find((v) => v.id === g.id) || g.actor,
          }))
          .filter((entry) => entry.actor)
      : []
    const partyVisitorById = new Map(partyVisitors.map((entry) => [entry.guest.id, entry]))
    const allVisitorActors = [...liveVisitors]
    for (const { actor } of partyVisitors) {
      if (!allVisitorActors.some((v) => v.id === actor.id)) allVisitorActors.push(actor)
    }
    const activeVisitorIds = new Set(allVisitorActors.map((v) => v.id))
    for (const [vid, entry] of visitorRigs) {
      if (!activeVisitorIds.has(vid)) {
        entry.rig.dispose()
        visitorRigs.delete(vid)
      }
    }
    if (!build && allVisitorActors.length) {
      // Ensure invited tea party visitors are rigged right away (outdoors or indoors).
      for (const { actor } of partyVisitors) {
        if (visitorRigs.has(actor.id)) continue
        visitorRigs.set(actor.id, {
          rig: playerModel(world, lib, actor.look, false, actor.angle, 'vis-' + actor.id + '-'),
          ui: { moving: false, velocity: 0, tool: 'hand', wave: false, cheer: false, air: null, landing: 0, swing: 0, fishing: null, camera: null },
        })
      }
      if (!s.inside) {
        const missing = liveVisitors.filter((v) => !visitorRigs.has(v.id))
        if (missing.length) {
          missing.sort((a, b) => {
            const av = visible(a.x, a.z) ? 0 : 100
            const bv = visible(b.x, b.z) ? 0 : 100
            return av + dist(a, follow) - (bv + dist(b, follow))
          })
          const buildAll = !!(capture && !capture.live)
          const deadline = performance.now() + 8
          let built = 0
          for (const v of missing) {
            if (!buildAll && built > 0 && performance.now() > deadline) break
            if (!buildAll && !visible(v.x, v.z) && built > 0) break
            visitorRigs.set(v.id, {
              rig: playerModel(world, lib, v.look, false, v.angle, 'vis-' + v.id + '-'),
              ui: { moving: false, velocity: 0, tool: 'hand', wave: false, cheer: false, air: null, landing: 0, swing: 0, fishing: null, camera: null },
            })
            built++
          }
        }
      }
    }
    const showNameTags = !s.inside && !build && !party && !ui.camera && !ui.panel && !shot
    const nextVisitorTags = []
    for (const v of allVisitorActors) {
      const entry = visitorRigs.get(v.id)
      if (!entry) continue
      const pEntry = partyVisitorById.get(v.id)
      if (pEntry) {
        const g = pEntry.guest
        const seated = !!g.arrived && !!v.seated
        const walkingIn = !seated && !s.inside && !!g.route
        const show = !build && (seated || walkingIn) && visible(v.x, v.z, 1.5)
        entry.rig.root.isActive = show
        if (!show) continue
        if (seated) {
          const seatY = SEAT_SPECS[g.seat.id]?.y ?? g.lift ?? 0.52
          const vGround = curve.surface(g.seat.x, g.seat.z)
          const vElev = vGround + seatY
          const vPose = {
            x: g.seat.x,
            z: g.seat.z,
            angle: g.angle,
            pose: 'sit',
            pitch: 0,
            roll: 0,
          }
          entry.ui.moving = false
          entry.ui.velocity = 0
          entry.ui.wave = (v.wave || 0) > 0
          entry.ui.cheer = (v.cheer || 0) > 0
          entry.ui.camera = null
          entry.rig(v, time, dt, entry.ui, itemAt(a, round(g.seat.x), round(g.seat.z)), vElev, vGround, vPose)
        } else {
          const vFloor = inside(s.island, round(v.x), round(v.z))
            ? STEP * terraceLevel(s.island, v.x, v.z)
            : outerElevation(v.x, v.z)
          const vElev = curve.height(v.x, v.z) + vFloor
          const vGround = curve.surface(v.x, v.z)
          entry.ui.moving = !!v.moving
          entry.ui.velocity = v.speed || 0
          entry.ui.wave = (v.wave || 0) > 0
          entry.ui.cheer = (v.cheer || 0) > 0
          entry.ui.camera = null
          entry.rig(v, time, dt, entry.ui, itemAt(s.island, round(v.x), round(v.z)), vElev, vGround, null)
        }
        continue
      }
      const show = !s.inside && !build && visible(v.x, v.z, 1.5)
      entry.rig.root.isActive = show
      if (!show) continue
      const vActObj = v.activity ? s.island.items[key(v.activity.x, v.activity.z)] : null
      const vFloor = inside(s.island, round(v.x), round(v.z))
        ? STEP * terraceLevel(s.island, v.x, v.z)
        : outerElevation(v.x, v.z)
      let vPose = vActObj ? activityPose(v.activity, vActObj) : null
      let vElev
      if (vPose) {
        vElev = curve.height(vPose.x, vPose.z) + elevation(s.island, vActObj.x, vActObj.z) + vPose.y
      } else if (v.transition) {
        vPose = transitionPose(v.transition, { x: v.x, y: vFloor, z: v.z, angle: v.angle })
        vElev = vPose ? curve.height(vPose.x, vPose.z) + vPose.y : curve.height(v.x, v.z) + vFloor
      } else {
        vElev = curve.height(v.x, v.z) + vFloor
      }
      const vGround = vPose ? curve.surface(vPose.x, vPose.z) : curve.surface(v.x, v.z)
      entry.ui.moving = !!v.moving
      entry.ui.velocity = v.speed || 0
      entry.ui.wave = (v.wave || 0) > 0
      entry.ui.cheer = (v.cheer || 0) > 0
      entry.ui.camera = v.state === 'photo' && v.photoReady && v.photoPose ? { pose: v.photoPose } : null
      entry.rig(v, time, dt, entry.ui, itemAt(s.island, round(v.x), round(v.z)), vElev, vGround, vPose)
      if (vPose) {
        const base = isFacility(vActObj) ? center(vActObj) : v.transition?.rideCenter
        placeRider(curve, entry.rig.root, base, vPose)
      }
      if (showNameTags && v.state !== 'leaving' && v.state !== 'party') {
        const vx = vPose ? vPose.x : v.x
        const vz = vPose ? vPose.z : v.z
        const dPlayer = Math.hypot(vx - p.x, vz - p.z)
        if (dPlayer <= VISITOR_NAMETAG_RANGE) {
          const headOffset = vPose && vPose.pose !== 'bounce' ? 1.24 : 1.66
          const pos = entry.rig.root.transform.position
          camera.worldToViewportPoint(v3.set(pos.x, pos.y + headOffset, pos.z), v3)
          if (v3.z > 0.2 && v3.x >= -0.04 && v3.x <= 1.04 && v3.y >= -0.04 && v3.y <= 1.04) {
            nextVisitorTags.push({
              id: v.id,
              name: v.name,
              left: v3.x * 100,
              top: v3.y * 100,
              near: dPlayer <= 2.25 || ui.visitorChat?.id === v.id,
            })
          }
        }
      }
    }
    if (nextVisitorTags.length || ui.visitorTags?.length) ui.visitorTags = nextVisitorTags
    const heartAge = ui.heart ? (now - ui.heart.at) / 1200 : 1
    heart.isActive = heartAge < 1 && (!s.inside || !!ui.party)
    if (heart.isActive) {
      const { x, z, kind, seated, lift = 0 } = ui.heart
      const base = kind ? Math.max(0.85, animalHeight(kind, seated)) : 0.85
      heart.transform.setPosition(x, curve.surface(x, z) + base + lift + 0.26 + heartAge * 0.46, z)
      heart.transform.rotationQuaternion = camera.entity.transform.rotationQuaternion
      const k = 0.45 + 0.67 * smooth(0, 0.18, heartAge) - 0.12 * smooth(0.18, 0.36, heartAge)
      heart.transform.setScale(k, k, k)
      heartMat.baseColor.a = 1 - smooth(0.7, 1, heartAge)
    }
    for (let i = 0; i < partyCups.length; i++) {
      const cup = partyCups[i],
        g = party?.guests[i]
      const show = !!party && (party.phase === 'hosting' || party.phase === 'ending') && !!g?.arrived
      cup.isActive = show && visible(g.seat.x, g.seat.z)
      if (!cup.isActive) continue
      const dx = party.tx - g.seat.x,
        dz = party.tz - g.seat.z,
        len = Math.hypot(dx, dz) || 1
      place(curve, cup, g.seat.x + (dx / len) * 0.33, g.seat.z + (dz / len) * 0.33, 0, 0.004)
    }
    let leaves = 0,
      n = 0
    if (!s.inside)
      for (const pt of waterSpots) {
        if (!visible(pt.x, pt.z) || ground(a, round(pt.x), round(pt.z)) !== 'water') continue
        if (
          !view3d.active &&
          (Math.abs(pt.x - follow.x) > span * aspect * 0.562 || Math.abs(pt.z - follow.z) > span * 0.94)
        )
          continue
        const x = round(pt.x),
          z = round(pt.z),
          inland = inside(a, x, z)
        if (inland && itemAt(a, x, z, 'bridge')) continue
        if (
          inland &&
          leaves < pads.length &&
          dist(pt, cell(pt)) < 0.27 &&
          (ground(a, x - 1, z) !== 'water' || ground(a, x, z - 1) !== 'water')
        ) {
          const lily = pads[leaves++]
          lily.isActive = true
          place(
            curve,
            lily,
            pt.x,
            pt.z,
            pt.x * 79 + Math.sin(time + pt.z) * 4,
            0.029 + 0.007 * Math.sin(time * 2 + pt.x),
          )
          continue
        }
        if (n < school.length && pt.x % 2 < 0.623 && dist(pt, cell(pt)) < 0.354) {
          const fish = school[n++],
            wave = time * 0.713 + pt.x + pt.z
          fish.isActive = true
          place(
            curve,
            fish,
            pt.x + 0.071 * Math.sin(wave),
            pt.z + 0.171 * Math.cos(wave),
            (Math.atan2(0.071 * Math.cos(wave), -0.171 * Math.sin(wave)) * 180) / Math.PI + Math.cos(time * 4) * 7,
            inside(a, round(pt.x), round(pt.z)) ? 0.018 : -0.082,
          )
          continue
        }
        if (n === school.length && leaves === pads.length) break
      }
    for (; leaves < pads.length; leaves++) pads[leaves].isActive = false
    for (; n < school.length; n++) school[n].isActive = false
    const f = ui.fishing
    ripple.isActive = string.isActive = bobber.isActive = !!f
    if (f) {
      const y = curve.surface(f.x, f.z) + (f.sea ? -0.126 : 0) + (f.bite ? -0.103 : 0.015 * Math.sin(time * 6))
      bobber.transform.setPosition(f.x, y, f.z)
      const scale = 0.43 + ((time * (f.bite ? 3 : 1.16)) % 1)
      place(curve, ripple, f.x, f.z, 0, f.sea ? -0.119 : 0)
      ripple.transform.setScale(scale, 1, scale)
      const axis = player.rodTip().subtract(new Vector3(f.x, y + 0.117, f.z))
      const len = axis.length()
      string.transform.setPosition(f.x, y + 0.117, f.z)
      string.transform.rotationQuaternion = quatFromUnitVectors(lineUp, axis.normalize())
      string.transform.setScale(1, len, 1)
    }
    flag.isActive = !!ui.go && !ui.camera
    if (ui.go) place(curve, flag, ui.go.x, ui.go.z, 0, 0.014)
    grid.entity.isActive = build
    for (const m of mark) m.isActive = false
    if (ghost) ghost.isActive = false
    if (build && ui.target && inside(a, ui.target.x, ui.target.z) && (ui.pick || ui.tab === '移动')) {
      const { x, z } = game.buildTarget(ui.target)
      const existingRail = ui.linking && isTrack(a.items[key(x, z)])
      const wrong = !existingRail && game.problem(ui.target)
      const m = mark[wrong ? 1 : 0]
      const stairPick = ui.pick === 'stairs'
      const [w, h] =
        ui.pick === 'house' ? [5, 3] : stairPick ? stairSize(ui.rot) : size(ui.pick, ui.rot)
      const c =
        ui.pick === 'house'
          ? { x, z }
          : stairPick
            ? { x: x + (w - 1) / 2, z: z + (h - 1) / 2 }
            : center({ id: ui.pick, x, z, rot: ui.rot })
      m.isActive = true
      const h0 = elevation(a, x, z)
      if (ui.tab === '地形' || ui.tab === '拆除') {
        const { x1, x2, z1, z2 } = brushBounds(a, ui.target, ui.brush)
        m.transform.setPosition((x1 + x2) / 2, h0 + 0.016, (z1 + z2) / 2)
        m.transform.setScale(x2 - x1 + 1, 1, z2 - z1 + 1)
      } else {
        m.transform.setPosition(c.x, h0, c.z)
        m.transform.setScale(w, 1, h)
      }
      if (!wrong && !existingRail && !ui.trackFrom && ui.pick && !['拆除', '地面', '地形'].includes(ui.tab) && (ui.tab !== '移动' || ui.lifted)) {
        const o = { ...ui.lifted, id: ui.pick, x, z, rot: ui.rot }
        const mask = connections(a, o, ui.lifted)
        const side = o.id === 'tramStop' ? game.platformFor(o, mask, ui.lifted) : undefined
        if (side) {
          mark[2].isActive = true
          mark[2].transform.setPosition(x + side.x, h0 + 0.26, z + side.z)
        }
        const id =
          ui.pick === 'house'
            ? 'preview' + home.name
            : stairPick
              ? 'preview-stairs-' + (ui.upstairs ? 2 : 1)
              : (isFacility(o) ? 'preview-' : '') + form(o, mask, side)
        if (id !== ghostId) {
          ghost?.destroy()
          ghostId = id
          ghost = lib.spawn(world, id, (p) =>
            ui.pick === 'house'
              ? cottage(p, s.house.level, true, s.house.style)
              : stairPick
                ? stairsModel(p, ui.upstairs)
                : isFacility(o)
                  ? playgroundModel(p, o.id, o, true)
                  : model(p, o, mask, side),
          )
          if (!stairPick) {
            if (isDisplay(o)) displayMovers(lib, ghost, o)?.(0)
            else if (!isFacility(o)) movingPart(lib, ghost, ui.pick)?.(0, 0, false)
          }
        }
        const at = stairPick ? stairPivot({ x, z, rot: ui.rot }) : c
        ghost.isActive = true
        ghost.transform.setPosition(at.x, h0 + 0.124 + 0.043 * Math.sin(time * 5), at.z)
        ghost.transform.setRotation(0, mask ? 0 : ui.rot * 90, 0)
      }
    }
    const from = build ? ui.trackFrom || ui.plantFrom : null
    const to = ui.linking ? ui.target : ui.plantTo
    showRange(
      a,
      from,
      to,
      from ? `${from.x},${from.z}>${to ? to.x + ',' + to.z : ''}@${ui.pick}#${ui.revision}` : '',
    )
    if (party) {
      const nowMs = performance.now()
      if (capture || nowMs - marksAt > 90) {
        marksAt = nowMs
        ui.partyMarks = party.guests.map((g) => {
          const markY = g.type === 'visitor' ? 1.55 : Math.max(1.05, animalHeight(g.kind, true) + 0.28)
          const at = project(g.seat.x, g.seat.z, markY + (g.lift || 0))
          return {
            id: g.id,
            left: (at.x / width) * 100,
            top: (at.z / height) * 100,
            wish: g.wish || '',
            done: !!g.done,
            mood: g.mood,
            frac: g.wish ? Math.max(0, Math.min(1, (g.wishUntil - nowMs) / WISH_MS)) : 0,
          }
        })
      }
    } else if (ui.partyMarks.length) ui.partyMarks = []
    engine.update()
  }
  const ray = new Ray(),
    v2 = new Vector2(),
    v3 = new Vector3()
  function project(x, z, y = 0) {
    return screenPoint(v3.set(x, curve.surface(x, z) + y, z))
  }
  function screenPoint(point) {
    camera.worldToViewportPoint(point, v3)
    return { x: v3.x * width, z: v3.y * height }
  }
  // Offline capture and the start page supply the clock and camera. No input
  // handlers or RAF loop.
  if (capture) {
    return {
      render(delta, elapsed, shot) {
        dt = delta
        time = elapsed
        update(shot)
      },
      dispose: () => engine.destroy(),
    }
  }
  function locate(e, level = 0) {
    camera.viewportPointToRay(v2.set(e.clientX / width, e.clientY / height), ray)
    return curve.pick(ray, level)
  }
  function tap(e) {
    if (ui.camera) return
    const hit = locate(e)
    const floor = hit && cell(hit),
      screen = { x: e.clientX, z: e.clientY },
      hitScale = chaseInfo.active ? Math.max(8.45, 13.49 / aspect) / (span * s.zoom) : 1
    if (ui.mode === 'build') {
      const editing = ui.tab === '过山车' && (!ui.coaster || ui.coaster.course)
      const rail = editing && coasters.hit(screen, project, 0.42 * height / span, true)
      if (rail || floor) game.click(rail || floor)
      return
    }
    if (ui.party) {
      if (ui.party.phase === 'result') return
      for (const g of ui.party.guests) {
        if (!g.arrived) continue
        const y =
          g.type === 'visitor'
            ? 0.78 + (g.lift || 0)
            : Math.max(0.55, animalHeight(g.kind, true) * 0.62) + Math.max(0, (g.lift || 0) - 0.03)
        if (dist(project(g.seat.x, g.seat.z, y), screen) < height * 0.076 * s.zoom * hitScale) {
          game.click(g, g.type === 'visitor' ? 'visitor' : 'animal')
          return
        }
      }
      if (floor) game.click(floor)
      return
    }
    if (s.inside && s.loft) {
      const pivot = stairPivot(stairPose(areaOf(s)))
      if (dist(screen, project(pivot.x, pivot.z, s.upstairs ? 0.2 : 0.81)) < height / span) {
        game.click(stairLanding(s), 'stairs')
        return
      }
    }
    if (ui.tool === 'hand' && !ui.seed) {
      if (!s.inside && !ui.activity) {
        const station = coasters.hit(screen, project, 0.065 * height * s.zoom * hitScale, false)
        if (station) return game.click(station)
      }
      const tallHits = []
      // Include the roof in the tap area from the elevated island camera.
      for (const { entity, stop } of trams) {
        if (!entity.isActive || !stop) continue
        let d = Infinity
        for (const z of [-0.55, 0, 0.55]) {
          for (const y of [0.78, 1.5]) {
            const body = new Vector3(0, y, z * TRAM_SCALE.z).transformCoordinate(entity.transform.worldMatrix)
            d = Math.min(d, dist(screen, screenPoint(body)))
          }
        }
        if (d < height * 0.073 * s.zoom * hitScale) tallHits.push({ cell: cell(stop), d })
      }
      for (const { entity, o, x, z, sign } of entries.values()) {
        if (!entity.isActive) continue
        if (sign) {
          const badge = new Vector3(sign.x, sign.y, sign.z).transformCoordinate(entity.transform.worldMatrix)
          const d = dist(screen, screenPoint(badge))
          if (d < height * 0.055 * s.zoom * hitScale) tallHits.push({ o, cell: cell(o), d })
        }
        if (o.id === 'closet') {
          for (const [tx, tz] of tiles(o)) {
            const d = dist(screen, project(tx, tz, 0.96))
            if (d < height * 0.082 * s.zoom * hitScale) tallHits.push({ o, cell: { x: tx, z: tz }, d })
          }
          continue
        }
        if (s.inside && isClickInteractive(o)) {
          const d = dist(screen, project(x, z, 0.72))
          if (d < height * 0.068 * s.zoom * hitScale) tallHits.push({ o, cell: cell(o), d })
        }
      }
      if (tallHits.length) {
        tallHits.sort((a, b) => a.d - b.d)
        game.click(tallHits[0].cell)
        return
      }
    }
    if (!s.inside) {
      if (ui.tool === 'hand' && !ui.seed) {
        for (const a of game.animals) {
          const h = animalHeight(a.kind)
          const tapY = Math.max(0.3, h * 0.48)
          const tapR = height * (0.058 + Math.max(0, h - 0.8) * 0.024) * s.zoom * hitScale
          if (dist(project(a.x, a.z, tapY), screen) < tapR) {
            game.click(a, 'animal')
            return
          }
        }
        for (const v of game.visitors || []) {
          if (v.state === 'leaving') continue
          const vActObj = v.activity ? s.island.items[key(v.activity.x, v.activity.z)] : null
          const vPose = vActObj ? activityPose(v.activity, vActObj) : null
          const vy = vPose ? vPose.y + 0.52 : 0.62
          const vx = vPose ? vPose.x : v.x
          const vz = vPose ? vPose.z : v.z
          if (dist(project(vx, vz, vy), screen) < height * 0.056 * s.zoom * hitScale) {
            game.click(v, 'visitor')
            return
          }
        }
        for (const { shell } of beachShells) {
          if (!shell.isActive) continue
          const { x, z } = shell.transform.position
          if (dist(project(x, z, 0.23), screen) < height * 0.049 * s.zoom * hitScale) {
            game.click({ x, z })
            return
          }
        }
      }
      if (ui.tool === 'net')
        for (const b of game.insects) {
          if (b.until <= Date.now() && !b.asleep && dist(project(b.x, b.z, b.y), screen) < height * 0.045 * hitScale) {
            game.click(b, 'bug')
            return
          }
        }
      // Test the physical door before the terrain. The roof can be above the horizon.
      const doorPoint = (x, y) =>
        screenPoint(new Vector3(x, y, 1.76).transformCoordinate(home.transform.worldMatrix))
      const left = doorPoint(-0.74, 1),
        right = doorPoint(0.74, 1),
        top = doorPoint(0, 2.17),
        bottom = doorPoint(0, 0)
      if (screen.x > left.x && screen.x < right.x && screen.z > top.z && screen.z < bottom.z) {
        game.click(entry(s), 'door')
        return
      }
      if (ui.tool === 'shovel') {
        const spot = game.journal
          .spots()
          .find((t) => dist(screen, project(t.x, t.z, 0.25)) < height * 0.049 * s.zoom * hitScale)
        if (spot) {
          game.click(cell(spot))
          return
        }
      }
      const candidates = []
      for (const { entity, o, x, z } of entries.values()) {
        if (!entity.isActive) continue
        const h = isFacility(o)
          ? o.id === 'ferrisWheel'
            ? 3.2
            : o.id === 'carousel'
              ? 1.35
              : o.id === 'swing' || o.id === 'balloonCart'
                ? 1.1
                : o.id === 'slide'
                  ? 0.95
                  : 0.55
          : handmade[o.id]
            ? o.id === 'lighthouse'
              ? 1.45
              : 0.84
            : isDisplay(o)
              ? 0.66
              : isTree(o) && !o.ready
                ? 2.06
                : o.id === 'lamp' || o.id === 'pavilion' || o.id === 'redLantern'
                  ? 1.18
                  : o.id === 'moonGate' || o.id === 'gardenWall' || o.id === 'well' || o.id === 'stoneLantern'
                    ? 0.9
                    : 0.36
        const projected = project(x, z, h)
        const d =
          o.id === 'ferrisWheel'
            ? Math.min(dist(projected, screen), dist(project(x, z, 0.9), screen))
            : dist(projected, screen)
        const reach = isFacility(o)
          ? o.id === 'ferrisWheel'
            ? 0.185
            : o.id === 'carousel' || o.id === 'teacupRide'
              ? 0.125
              : 0.086
          : handmade[o.id]
            ? 0.093
            : h > 1.6
              ? 0.127
              : isDisplay(o)
                ? 0.066
                : isClickInteractive(o)
                  ? 0.064
                  : 0.047
        if (d < height * reach * s.zoom * hitScale) candidates.push({ o, d })
      }
      if (candidates.length && !ui.seed && ui.tool !== 'rod') {
        const o = candidates.sort((x, y) => x.d - y.d)[0].o
        if (
          handmade[o.id] ||
          isTree(o) ||
          isPlant(o) ||
          isDisplay(o) ||
          isClickInteractive(o) ||
          ['rocks', 'stump', 'mailbox', 'sign', 'mushroom', 'recycler'].includes(o.id)
        ) {
          game.click(cell(o))
          return
        }
      }
    }
    if (floor) game.click(floor)
  }
  let drag = null,
    pinch = null
  const contacts = new Map()
  const diff = () => dist(...Array.from(contacts.values()).slice(0, 2))
  function down(e) {
    if (ui.panel) return
    canvas.setPointerCapture(e.pointerId)
    const coords = { x: e.clientX, z: e.clientY }
    contacts.set(e.pointerId, coords)
    if (contacts.size === 2) {
      pinch = diff()
      drag = null
      return
    }
    const drawCoaster = ui.tab === '过山车' && !ui.coaster?.course
    const hit = ui.mode === 'build' && (ui.tab === '墙体' || ui.pick === 'tramTrack' || drawCoaster) && locate(e)
    drag = {
      ...coords,
      drawCoaster,
      lineStart: hit ? cell(hit) : null,
      last: coords,
      moved: false,
      painted: null,
      seen: new Set(),
      right: e.button !== 0 || e.shiftKey,
    }
  }
  function move(e) {
    const coords = { x: e.clientX, z: e.clientY }
    if (contacts.has(e.pointerId)) contacts.set(e.pointerId, coords)
    if (pinch !== null && contacts.size >= 2) {
      const d = diff()
      if (ui.camera) game.zoomCamera((d - pinch) * 0.004)
      else game.zoom((d - pinch) * 0.003)
      pinch = d
      return
    }
    const build = ui.mode === 'build'
    const hit = build ? locate(e) : null
    const t = hit ? cell(hit) : null
    if (build) ui.target = t
    if (!drag || !contacts.has(e.pointerId)) return
    if (dist(drag, coords) > 6) drag.moved = true
    if (ui.camera && drag.moved) {
      const dx = coords.x - drag.last.x,
        dy = coords.z - drag.last.z
      if (drag.right) game.panCamera(-dx * 0.004, -dy * 0.004)
      else game.orbitCamera(dx, dy)
      drag.last = coords
      return
    }
    const chase = ui.chase && !s.inside && !build
    if (chase && drag.moved) game.look(coords.x - drag.last.x, coords.z - drag.last.z)
    if (build && drag.moved && t) {
      const track = ui.tab === '电车' && ui.pick === 'tramTrack' && !ui.linking
      const painting = track || drag.drawCoaster || ['地面', '地形', '拆除', '墙体'].includes(ui.tab)
      const planting = ui.tab === '植物' && !ui.range
      if ((!painting && !planting) || drag.right || e.pointerType !== 'mouse')
        game.pan(((drag.last.x - coords.x) * span) / height, (((drag.last.z - coords.z) * span) / height) * 1.17)
      else if (planting) {
        // Plants skip cells that cannot take them, so each cell is visited once.
        const id = key(t.x, t.z)
        if (!drag.seen.has(id)) {
          drag.seen.add(id)
          if (game.plantAt(t)) game.stroke(true)
        }
      } else if (drag.painted !== key(t.x, t.z)) {
        if (drag.drawCoaster) {
          if (!drag.painted && drag.lineStart && !ui.coaster) {
            if (!game.buildAt(drag.lineStart)) return
            game.stroke(true)
          }
          const last = ui.coaster?.path.at(-1)
          if (!ui.coaster?.course && (!last || dist(t, last)) && game.buildAt(t)) game.stroke(true)
        } else if (track && drag.lineStart) {
          if (game.layTrack(drag.lineStart, t, true)) drag.lineStart = t
        } else if (ui.tab === '墙体' && drag.lineStart) {
          const area = areaOf(s)
          const add = (p) => {
            if (inside(area, p.x, p.z) && !isWall(area.items[key(p.x, p.z)]) && game.buildAt(p))
              game.stroke(true)
          }
          if (!drag.painted) add(drag.lineStart)
          for (const p of wallPath(drag.lineStart, t)) add(p)
          drag.lineStart = t
        } else if (game.buildAt(t)) game.stroke(true)
        drag.painted = key(t.x, t.z)
      }
    }
    drag.last = coords
  }
  function up(e) {
    contacts.delete(e.pointerId)
    if (drag && !drag.moved && !drag.right && e.type === 'pointerup') tap(e)
    drag = null
    pinch = null
    game.stroke(false)
  }
  const events = {
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: up,
    pointerleave: (e) => {
      if (!drag && e.pointerType === 'mouse') ui.target = null
    },
    contextmenu: (e) => e.preventDefault(),
    wheel: (e) => {
      e.preventDefault()
      if (ui.camera) game.zoomCamera(-Math.sign(e.deltaY) * 0.25)
      else game.zoom(-Math.sign(e.deltaY) * 0.095)
    },
  }
  for (const [k, v] of Object.entries(events)) canvas.addEventListener(k, v)
  let prev = performance.now(),
    panel = ''
  function tick(now) {
    if (stopped) return
    dt = clamp((now - prev) / 1000, 0, 0.09)
    prev = now
    if (
      !document.hidden &&
      !locked.matches &&
      (!ui.panel ||
        panel !== ui.panel ||
        ui.revision !== revision ||
        width !== canvas.clientWidth ||
        height !== canvas.clientHeight)
    ) {
      time += dt
      game.tick(dt, now)
      update()
    }
    panel = ui.panel
    frame = requestAnimationFrame(tick)
  }
  game.capturePhoto = (options = {}) => {
    // Render one synchronous frame so the WebGL drawing buffer is guaranteed live.
    update()
    return composePhoto({
      worldCanvas: canvas,
      skyCanvas,
      inside: s.inside,
      ...options,
    })
  }
  tick(prev)
  return () => {
    stopped = true
    if (game.capturePhoto) delete game.capturePhoto
    cancelAnimationFrame(frame)
    for (const [k, v] of Object.entries(events)) canvas.removeEventListener(k, v)
    engine.destroy()
  }
}
