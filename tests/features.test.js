import assert from 'node:assert/strict'
import test from 'node:test'
import { createGame } from '../src/game/play.js'
import { freshWorld, loadWorld, parseWorld, put, paint } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'
import {
  SEASONS,
  outfits,
  outfitSeason,
  outfitKeysForSeason,
  randomOutfit,
  currentOutfit,
  accessoryGroup,
} from '../src/game/outfits.js'
import { DAY_MS } from '../src/game/clock.js'
import {
  WEATHERS,
  WEATHER_IDS,
  SEASON_WEATHERS,
  isWeatherAllowedInSeason,
  weatherAt,
  weatherForSlot,
  isWeatherId,
  forecast,
} from '../src/game/weather.js'
import {
  ALBUM_KEY,
  MAX_PHOTOS,
  PHOTO_FILTERS,
  PHOTO_FRAMES,
  PHOTO_POSES,
  CAMERA_LENSES,
  CAMERA_PRESETS,
  REAR_CAMERA_PRESETS,
  filterCss,
  computePhotoCameraPose,
  isPointInCameraLens,
  loadAlbum,
  savePhotoToAlbum,
  deletePhotoFromAlbum,
} from '../src/game/camera.js'

function memoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    map,
  }
}

function setup(state = freshWorld()) {
  const storage = memoryStorage()
  state.sound = false
  state.look = defaultLook()
  const g = createGame(state, storage)
  return { ...g, storage, restore: () => loadWorld(storage) }
}

test('beach footprint plane aims toes forward (+Z), heel backward (-Z), and normal upward (+Y)', async () => {
  const prevWindow = globalThis.window
  if (!globalThis.window) globalThis.window = {}
  try {
    const [{ sandPrintNode }, { group }] = await Promise.all([
      import('../src/scene/effects.js'),
      import('../src/scene/shapes.js'),
    ])
    const root = group()
    sandPrintNode(root, 'mat')
    const parts = []
    root.collect(null, parts)
    assert.equal(parts.length, 1)
    const { positions, normals, uvs } = parts[0].geom
    let toeCount = 0,
      heelCount = 0
    for (let i = 0; i < positions.length / 3; i++) {
      const z = positions[i * 3 + 2]
      const ny = normals[i * 3 + 1]
      const v = uvs[i * 2 + 1]
      assert(Math.abs(ny - 1) < 1e-5, 'footprint normal must point upward (+Y)')
      if (v > 0.5) {
        assert(z > 0.15, 'canvas top (forefoot/toe, v=1) must sit at +Z (player forward)')
        toeCount++
      } else {
        assert(z < -0.15, 'canvas bottom (heel, v=0) must sit at -Z (player backward)')
        heelCount++
      }
    }
    assert.equal(toeCount, 2)
    assert.equal(heelCount, 2)
  } finally {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  }
})

test('weather is strictly automatic by season, never snows in summer/spring/autumn, and strips legacy manual overrides', () => {
  const g = setup()
  assert.equal(g.ui.weather, 'sunny')
  assert.equal(g.ui.weatherName, '晴朗')
  assert.equal(g.setWeather, undefined, 'manual weather switching API is removed')

  // Every season stays strictly within its allowed pool: spring/summer/autumn NEVER snow; winter NEVER rains.
  for (const season of ['春', '夏', '秋']) {
    const seen = new Set()
    for (let d = 1; d <= 15; d++) {
      for (let p = 0; p < 4; p++) {
        const w = weatherForSlot(season, d, p)
        assert(WEATHER_IDS.includes(w))
        assert(SEASON_WEATHERS[season].includes(w), `${season} weather ${w} must be in seasonal pool`)
        assert.notEqual(w, 'snow', `${season} must never snow`)
        seen.add(w)
      }
    }
    assert(seen.has('sunny'))
    assert(seen.has('rain'))
    assert.equal(isWeatherAllowedInSeason('snow', season), false)
  }

  const winterSeen = new Set()
  for (let d = 1; d <= 15; d++) {
    for (let p = 0; p < 4; p++) {
      const w = weatherForSlot('冬', d, p)
      assert(WEATHER_IDS.includes(w))
      assert.notEqual(w, 'rain')
      winterSeen.add(w)
    }
  }
  assert(winterSeen.has('snow'), 'winter schedule includes snow')
  assert.equal(isWeatherAllowedInSeason('snow', '冬'), true)
  assert.equal(isWeatherId('breeze'), false)
  assert.deepEqual(WEATHER_IDS, ['sunny', 'cloudy', 'rain', 'snow'])
  for (const season of '春夏秋冬') {
    assert.equal(isWeatherAllowedInSeason('breeze', season), false)
    assert.deepEqual(SEASON_WEATHERS[season], ['sunny', 'cloudy', season === '冬' ? 'snow' : 'rain'])
  }

  // Forecast covers next 4 periods cleanly across day boundaries and never predicts snow in summer.
  const list = forecast(g.s, g.s.dayStart, 4)
  assert.equal(list.length, 4)
  assert.equal(list[0].slot, '午后')
  assert.equal(list[1].slot, '傍晚')
  assert.equal(list[2].slot, '深夜')
  assert.equal(list[2].day, 2)

  // Legacy saves with manual weather (even snow in summer!) are stripped and ignored cleanly.
  const summerState = { ...g.s, dayStart: g.s.dayStart - 15 * DAY_MS, weather: 'snow' }
  const summerNow = weatherAt(summerState)
  assert.equal(summerNow.season, '夏')
  assert.equal(summerNow.manual, false)
  assert.notEqual(summerNow.id, 'snow', 'summer must never snow even if legacy save had weather: snow')
  for (const slot of forecast(summerState, g.s.dayStart, 240)) {
    assert.notEqual(slot.id, 'breeze')
    assert.equal(slot.name, WEATHERS[slot.id].name)
    if (slot.season !== '冬') assert.notEqual(slot.id, 'snow')
  }
  assert.equal(parseWorld(JSON.stringify(summerState)).weather, undefined)
  assert.equal(parseWorld(JSON.stringify({ ...g.s, weather: 'breeze' })).weather, undefined)
  assert.equal(parseWorld(JSON.stringify({ ...g.s, weather: 'rain' })).weather, undefined)

  // Advancing into winter updates season and natural weather.
  g.s.dayStart -= 45 * DAY_MS
  const winterNow = weatherAt(g.s)
  assert.equal(winterNow.season, '冬')
  assert(Object.hasOwn(WEATHERS, winterNow.id))
})

test('natural rain automatically waters outdoor growing crops and saplings', () => {
  const g = setup()
  const a = g.s.island
  delete a.items['23,27']
  paint(a, 23, 27, 'soil')
  put(a, 'strawberry', 23, 27, 0, { ready: Date.now() + 40000, span: 40000, stage: 0 })
  assert.equal(a.items['23,27'].wet, undefined)
  let hitRain = false
  for (let i = 0; i < 40; i++) {
    g.advanceTime()
    if (g.ui.weather === 'rain') {
      hitRain = true
      break
    }
  }
  assert(hitRain, 'advancing time in spring naturally reaches rain')
  assert.equal(a.items['23,27'].wet, true)
})

test('rain visuals: sky layers keep rainy nights dark & starless, rain streaks align orthogonally in 3D, and puddles hug flat open paths', async () => {
  const prevWindow = globalThis.window
  if (!globalThis.window) globalThis.window = {}
  try {
    const [{ skyLayerAlpha }, { RAIN_VELOCITY, rainStreakBasis, collectPuddleSpots }] = await Promise.all([
      import('../src/scene/sky.js'),
      import('../src/scene/weather.js'),
    ])

    // 1. Sky layer visibility across clear day, clear night, rainy day, and rainy night
    const clearDay = skyLayerAlpha(1, 0, 0)
    assert.equal(clearDay.night, 0)
    assert.equal(clearDay.stars, 0)
    assert.equal(clearDay.deck, 0)

    const clearNight = skyLayerAlpha(0, 0, 0)
    assert.equal(clearNight.night, 1)
    assert.equal(clearNight.stars, 1)
    assert.equal(clearNight.deck, 0)

    const rainyNight = skyLayerAlpha(0, 0.88, 1)
    assert.equal(rainyNight.night, 1, 'rainy night must stay opaque so daytime sky never leaks through')
    assert.equal(rainyNight.stars, 0, 'stars must stay completely veiled behind rainclouds')
    assert(rainyNight.deck > 0.9, 'raincloud deck must cover rainy night sky')

    const rainyDay = skyLayerAlpha(1, 0.88, 1)
    assert.equal(rainyDay.night, 0)
    assert.equal(rainyDay.stars, 0)
    assert(rainyDay.deck > 0.9, 'raincloud deck must cover rainy daytime sky')

    // 2. Cylindrical 3D rain streak billboard alignment & near-camera fade across viewing angles
    for (const [camX, camY, camZ] of [
      [10, 14, 24], // top-down
      [10, 3, 18], // chase facing north
      [10, 3, -6], // chase facing south
      [22, 3, 6], // chase facing west
    ]) {
      const b = rainStreakBasis(RAIN_VELOCITY.x, RAIN_VELOCITY.y, RAIN_VELOCITY.z, camX, camY, camZ, 10, 3, 6)
      const rLen = Math.hypot(b.rx, b.ry, b.rz)
      const uLen = Math.hypot(b.ux, b.uy, b.uz)
      assert(Math.abs(rLen - 1) < 1e-5, 'billboard width axis must be unit length')
      assert(Math.abs(uLen - 1) < 1e-5, 'billboard height axis must be unit length')
      const dotRU = b.rx * b.ux + b.ry * b.uy + b.rz * b.uz
      assert(Math.abs(dotRU) < 1e-5, 'width axis must be orthogonal to 3D rain velocity')
      const toCamX = camX - 10,
        toCamY = camY - 3,
        toCamZ = camZ - 6
      const dotRC = (b.rx * toCamX + b.ry * toCamY + b.rz * toCamZ) / b.camDist
      assert(Math.abs(dotRC) < 1e-5, 'width axis must be orthogonal to camera view ray')
      assert(b.nearFade > 0.99, 'distant drop must be fully visible')
    }
    const tooClose = rainStreakBasis(RAIN_VELOCITY.x, RAIN_VELOCITY.y, RAIN_VELOCITY.z, 10, 3, 7.5, 10, 3, 6)
    assert.equal(tooClose.nearFade, 0, 'raindrop right in front of lens must fade out cleanly')

    // 3. Deterministic rain puddles only on flat open non-water paths away from house, cliffs, and items
    const g = setup()
    const area = g.s.island
    const spots = collectPuddleSpots(area, g.s.house, 92)
    assert(spots.length >= 10, `expected natural rain puddles across island paths, got ${spots.length}`)
    const allowed = new Set(['dirt', 'stone', 'brick', 'clay', 'fan', 'oak', 'wood'])
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i]
      const tx = Math.round(sp.x),
        tz = Math.round(sp.z)
      const idx = tz * area.w + tx
      assert(allowed.has(area.ground[idx]), `puddle tile (${tx},${tz}) ground ${area.ground[idx]} must be valid path/plaza`)
      assert(
        !(Math.abs(tx - g.s.house.x) <= 3 && Math.abs(tz - g.s.house.z) <= 2),
        'puddle must stay clear of cottage footprint',
      )
      assert.equal(area.items[`${tx},${tz}`], undefined, 'puddle must not spawn on occupied item tile')
      const h0 = area.heights[idx]
      for (const [dx, dz] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const nIdx = (tz + dz) * area.w + (tx + dx)
        assert.equal(area.heights[nIdx], h0, 'puddle must sit on flat terrace away from cliff edges')
        assert.notEqual(area.ground[nIdx], 'water', 'puddle must stay clear of water banks')
      }
      for (let j = i + 1; j < spots.length; j++) {
        assert(Math.hypot(sp.x - spots[j].x, sp.z - spots[j].z) >= 1.61, 'puddles must maintain comfortable spacing')
      }
    }
  } finally {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  }
})

test('four-season outfits cover every season, seasonal randomizer respects filter, and saved outfits persist', () => {
  const expectedBySeason = {
    春: ['sakura', 'clover', 'wisteria', 'gardener', 'huazhao'],
    夏: ['sunshine', 'fireworks', 'aloha', 'lemonade', 'qinghe'],
    秋: ['maple', 'ginkgo', 'harvest', 'osmanthus', 'jinqiu'],
    冬: ['snowfall', 'frost', 'cocoa', 'plumSnow', 'xueji'],
  }
  const minCountBySeason = { 春: 9, 夏: 9, 秋: 9, 冬: 8 }
  for (const season of SEASONS) {
    const keys = outfitKeysForSeason(season)
    assert(keys.length >= minCountBySeason[season], `season ${season} should have at least ${minCountBySeason[season]} outfits`)
    for (const k of keys) {
      assert.equal(outfitSeason[k], season)
      assert(Object.hasOwn(outfits, k))
    }
    for (const id of expectedBySeason[season]) {
      assert(keys.includes(id), `missing seasonal outfit ${id} in season ${season}`)
    }
    const sample = { ...defaultLook(), ...outfits[keys[0]] }
    const picked = randomOutfit(sample, season)
    const pickedId = currentOutfit({ ...sample, ...picked })
    assert.equal(outfitSeason[pickedId], season)
    assert.notEqual(pickedId, keys[0])
  }
  for (const extra of ['sakuraPin', 'sunglasses', 'beret', 'beanie']) {
    assert(Object.hasOwn(accessoryGroup.choices, extra), `missing seasonal accessory ${extra}`)
  }

  const g = setup()
  g.s.savedOutfits = [{ ...outfits.sakura, extra: 'sakuraPin' }, null, { bad: true }]
  const parsed = parseWorld(JSON.stringify(g.s))
  assert.equal(parsed.savedOutfits.length, 1)
  assert.equal(parsed.savedOutfits[0].top, 'bolero')
  assert.equal(parsed.savedOutfits[0].extra, 'sakuraPin')
})

test('camera mode supports rear/front lens switching, omits B&W filter, orbits/zooms/pans/presets, swaps outfits, and stores album separately', () => {
  const prevWindow = globalThis.window
  globalThis.window = { matchMedia: () => ({ matches: false }) }
  try {
    const g = setup()
    assert.equal(g.ui.camera, null)
    assert.equal(g.openCamera(), true)
    assert(g.ui.camera)
    assert.equal(g.ui.camera.lens, 'rear')
    assert.equal(g.ui.camera.preset, 'classic')
    assert.equal(g.toggleView(), false, 'cannot toggle chase view while in camera mode')

    // Rear camera zooms focal length (FOV) and preserves look direction when flipping to front selfie.
    const rearFov = g.ui.camera.fov
    assert.equal(g.zoomCamera(0.5), true)
    assert(g.ui.camera.fov < rearFov, 'zooming in on rear lens tightens FOV')
    assert.equal(g.setCameraPreset('wide'), true)
    assert.equal(g.ui.camera.fov, REAR_CAMERA_PRESETS.wide.fov)

    const rearPose = computePhotoCameraPose(g.ui.camera, { x: g.s.player.x, z: g.s.player.z, groundY: 0 })
    assert.equal(g.setCameraLens('front'), true)
    assert.equal(g.ui.camera.lens, 'front')
    assert.equal(g.ui.camera.preset, 'selfie')
    const frontPose = computePhotoCameraPose(g.ui.camera, { x: g.s.player.x, z: g.s.player.z, groundY: 0 })
    assert(
      rearPose.flatFx * frontPose.flatFx + rearPose.flatFz * frontPose.flatFz > 0.99,
      'flipping rear -> front preserves the scenic background direction in frame',
    )

    const startYaw = g.ui.camera.yaw
    const startDist = g.ui.camera.distance
    assert.equal(g.orbitCamera(100, 30), true)
    assert.notEqual(g.ui.camera.yaw, startYaw)
    assert.equal(g.zoomCamera(0.5), true)
    assert(g.ui.camera.distance < startDist)
    assert.equal(g.panCamera(0.2, 0.1, 0.3), true)
    assert(g.ui.camera.offsetX !== 0 || g.ui.camera.offsetZ !== 0)

    assert.equal(g.setCameraPreset('closeup'), true)
    assert.equal(g.ui.camera.distance, CAMERA_PRESETS.closeup.distance)
    assert.equal(g.ui.camera.offsetX, 0)

    // Keyboard shortcuts in camera mode (including F for front/rear toggle)
    const press = (code) =>
      g.keydown({ code, altKey: false, metaKey: false, ctrlKey: false, repeat: false, target: null, preventDefault() {} })
    const beforeShutter = g.ui.shutterTick
    press('Space')
    assert.equal(g.ui.shutterTick, beforeShutter + 1)
    press('KeyG')
    assert.equal(g.ui.camera.grid, true)
    press('KeyH')
    assert.equal(g.ui.camera.hideUi, true)
    press('KeyR')
    assert.equal(g.ui.camera.preset, 'selfie')
    press('KeyF')
    assert.equal(g.ui.camera.lens, 'rear')
    press('KeyF')
    assert.equal(g.ui.camera.lens, 'front')

    // Live outfit swap in camera mode
    const beforeRev = g.ui.avatarRevision
    assert.equal(g.wearOutfit(outfits.snowfall), true)
    assert.equal(g.ui.avatarRevision, beforeRev + 1)
    assert.equal(g.s.look.top, 'coat')

    press('Escape')
    assert.equal(g.ui.camera, null)

    // Works indoors too via P shortcut
    g.door()
    assert.equal(g.s.inside, true)
    press('KeyP')
    assert(g.ui.camera)
    press('KeyP')
    assert.equal(g.ui.camera, null)

    // Refused during build
    g.build()
    assert.equal(g.openCamera(), false)
    g.finish()

    // Album storage enforces MAX_PHOTOS and lives in its own key separate from world save.
    const store = memoryStorage()
    for (let i = 0; i < MAX_PHOTOS + 3; i++) {
      savePhotoToAlbum({ id: 'p' + i, dataUrl: 'data:image/webp;base64,AA==', date: '春1日', weather: '晴朗' }, store)
    }
    const loaded = loadAlbum(store)
    assert.equal(loaded.length, MAX_PHOTOS)
    assert.equal(loaded[0].id, 'p' + (MAX_PHOTOS + 2))
    assert(store.map.has(ALBUM_KEY))
    deletePhotoFromAlbum(loaded[0].id, store)
    assert.equal(loadAlbum(store).length, MAX_PHOTOS - 1)

    assert.equal(CAMERA_LENSES.length, 2)
    assert.equal(PHOTO_FILTERS.length, 5)
    assert.equal(PHOTO_FILTERS.some((f) => f.id === 'mono' || f.name === '黑白'), false, 'B&W filter must be removed')
    assert.equal(filterCss('mono'), 'none')
    assert(PHOTO_FRAMES.length >= 4)
    assert(PHOTO_POSES.length >= 6)
  } finally {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  }
})

test('visitors inside the front selfie camera lens gather beside the player for a group photo while out-of-frame visitors stay put', () => {
  const g = setup()
  // Clear a flat open courtyard around player at (22, 30)
  for (let x = 14; x <= 30; x++) {
    for (let z = 20; z <= 38; z++) {
      delete g.s.island.items[`${x},${z}`]
      g.s.island.ground[z * 50 + x] = 'grass'
      g.s.island.heights[z * 50 + x] = 0
    }
  }
  put(g.s.island, 'carousel', 12, 22)
  put(g.s.island, 'swing', 12, 27)
  put(g.s.island, 'seesaw', 12, 31)
  g.change(true)
  // Let newly attracted visitors arrive gradually from town gates before testing selfie gathering.
  for (let i = 0; i < 45; i++) g.tick(1, Date.now())
  assert(g.visitors.length >= 3, `expected >= 3 visitors, got ${g.visitors.length}`)

  // Player stands at (22, 30) facing North (Math.PI) toward visitors A & B in front of them; visitor C stands behind to the South.
  g.s.player.x = 22
  g.s.player.z = 30
  g.s.player.angle = Math.PI

  const [vIn1, vIn2, vBehind, ...restVisitors] = g.visitors
  for (const v of [vIn1, vIn2, vBehind]) {
    v.activity = null
    v.transition = null
    v.state = 'idle'
    v.route = []
    v.timer = 99
  }
  for (const v of restVisitors) {
    v.activity = null
    v.transition = null
    v.state = 'idle'
    v.route = []
    v.timer = 99
    v.x = 46
    v.z = 46
  }
  vIn1.x = 20.5
  vIn1.z = 24.5
  vIn2.x = 23.5
  vIn2.z = 25.0
  vBehind.x = 22.0
  vBehind.z = 36.5

  // Rear lens does NOT summon visitors for a selfie
  assert.equal(g.openCamera(), true)
  assert.equal(g.ui.camera.lens, 'rear')
  for (let i = 0; i < 10; i++) g.tick(0.08, Date.now())
  assert.notEqual(vIn1.state, 'photo')
  assert.notEqual(vIn2.state, 'photo')
  assert.equal(g.ui.selfieFriends.length, 0)

  // Switch to front selfie: background still looks North so vIn1 & vIn2 are inside the selfie lens, vBehind is behind the camera!
  assert.equal(g.setCameraLens('front'), true)
  const selfiePose = computePhotoCameraPose(g.ui.camera, { x: g.s.player.x, z: g.s.player.z, groundY: 0 })
  assert.equal(isPointInCameraLens(selfiePose, { x: vIn1.x, y: 0.85, z: vIn1.z }), true)
  assert.equal(isPointInCameraLens(selfiePose, { x: vIn2.x, y: 0.85, z: vIn2.z }), true)
  assert.equal(isPointInCameraLens(selfiePose, { x: vBehind.x, y: 0.85, z: vBehind.z }), false)

  // Step frames so in-lens visitors trot over to flank the player and strike poses facing the camera
  for (let i = 0; i < 80; i++) g.tick(0.08, Date.now())
  assert.equal(vIn1.state, 'photo')
  assert.equal(vIn2.state, 'photo')
  assert.equal(vIn1.photoReady, true)
  assert.equal(vIn2.photoReady, true)
  assert.notEqual(vBehind.state, 'photo', 'visitor outside camera lens must not be pulled into selfie')
  assert(Math.hypot(vIn1.x - g.s.player.x, vIn1.z - g.s.player.z) < 2.3, 'vIn1 crowds near player')
  assert(Math.hypot(vIn2.x - g.s.player.x, vIn2.z - g.s.player.z) < 2.3, 'vIn2 crowds near player')
  assert(Math.hypot(vIn1.x - vIn2.x, vIn1.z - vIn2.z) >= 0.7, 'gathering visitors keep comfortable spacing')
  assert(g.ui.selfieFriends.length >= 2)
  assert(g.ui.selfieFriends.every((f) => f.ready))

  // Visitors face the selfie camera
  const expectedAng1 = Math.atan2(selfiePose.cx - vIn1.x, selfiePose.cz - vIn1.z)
  const diffAng1 = Math.abs(Math.atan2(Math.sin(expectedAng1 - vIn1.angle), Math.cos(expectedAng1 - vIn1.angle)))
  assert(diffAng1 < 0.25, `vIn1 should face camera (angle diff=${diffAng1})`)

  // Capturing the selfie lifts companions' mood once and celebrates
  const moodBefore = vIn1.mood
  const companions = g.onPhotoCaptured()
  assert(companions.includes(vIn1.name))
  assert(companions.includes(vIn2.name))
  assert(vIn1.mood > moodBefore)
  assert(vIn1.cheer > 0)

  // Switching back to rear lens releases visitors cleanly
  assert.equal(g.setCameraLens('rear'), true)
  assert.notEqual(vIn1.state, 'photo')
  assert.notEqual(vIn2.state, 'photo')
  assert.equal(g.ui.selfieFriends.length, 0)
  g.closeCamera()
})

test('toolArea hides in camera mode and indoors so aim decals never linger', () => {
  const g = setup()
  g.s.player.x = 25
  g.s.player.z = 25
  g.s.player.angle = 0
  g.ui.tool = 'shovel'
  assert.notEqual(g.toolArea(), null, 'shovel outdoors shows aim marker')

  assert.equal(g.openCamera(), true)
  assert.equal(g.toolArea(), null, 'camera mode must hide tool aim marker')
  g.closeCamera()
  assert.notEqual(g.toolArea(), null, 'closing camera restores aim marker')

  g.s.inside = true
  assert.equal(g.toolArea(), null, 'indoors must hide tool aim marker')
})
