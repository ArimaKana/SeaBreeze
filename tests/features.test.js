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
import { WEATHERS, WEATHER_IDS, weatherAt, weatherForSlot, weatherLabel, forecast } from '../src/game/weather.js'
import {
  ALBUM_KEY,
  MAX_PHOTOS,
  PHOTO_FILTERS,
  PHOTO_FRAMES,
  PHOTO_POSES,
  CAMERA_PRESETS,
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

test('weather starts sunny on day 1, follows seasonal pools, forecasts ahead, and persists manual overrides', () => {
  const g = setup()
  assert.equal(g.ui.weather, 'sunny')
  assert.equal(g.ui.weatherName, '晴朗')
  assert.equal(g.ui.weatherManual, false)

  // Every season produces valid weather states; winter can snow and never rains naturally.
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
  assert.equal(weatherLabel('breeze', '春'), '落樱')
  assert.equal(weatherLabel('breeze', '秋'), '落叶')
  assert.equal(weatherLabel('breeze', '冬'), '轻雪')

  // Forecast covers next 4 periods cleanly across day boundaries.
  const list = forecast(g.s, g.s.dayStart, 4)
  assert.equal(list.length, 4)
  assert.equal(list[0].slot, '午后')
  assert.equal(list[1].slot, '傍晚')
  assert.equal(list[2].slot, '深夜')
  assert.equal(list[2].day, 2)

  // Manual weather persists through save/parse and resets to auto cleanly.
  g.setWeather('rain')
  assert.equal(g.ui.weather, 'rain')
  assert.equal(g.ui.weatherManual, true)
  assert.equal(g.restore().weather, 'rain')
  assert.equal(parseWorld(JSON.stringify({ ...g.s, weather: 'bogus' })).weather, undefined)

  g.setWeather('auto')
  assert.equal(g.ui.weatherManual, false)
  assert.equal(g.restore().weather, undefined)

  // Advancing into winter updates season and natural weather.
  g.s.dayStart -= 45 * DAY_MS
  const winterNow = weatherAt(g.s)
  assert.equal(winterNow.season, '冬')
  assert(Object.hasOwn(WEATHERS, winterNow.id))
})

test('rain automatically waters outdoor growing crops and saplings', () => {
  const g = setup()
  const a = g.s.island
  delete a.items['23,27']
  paint(a, 23, 27, 'soil')
  put(a, 'strawberry', 23, 27, 0, { ready: Date.now() + 40000, span: 40000, stage: 0 })
  assert.equal(a.items['23,27'].wet, undefined)
  g.setWeather('rain')
  assert.equal(a.items['23,27'].wet, true)
})

test('four-season outfits cover every season, seasonal randomizer respects filter, and saved outfits persist', () => {
  const expectedBySeason = {
    春: ['sakura', 'clover', 'wisteria', 'gardener'],
    夏: ['sunshine', 'fireworks', 'aloha', 'lemonade'],
    秋: ['maple', 'ginkgo', 'harvest', 'osmanthus'],
    冬: ['snowfall', 'frost', 'cocoa', 'plumSnow'],
  }
  const minCountBySeason = { 春: 8, 夏: 8, 秋: 8, 冬: 7 }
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

test('camera mode opens outdoors and indoors, orbits/zooms/pans/presets, swaps outfits, and stores album separately', () => {
  const prevWindow = globalThis.window
  globalThis.window = { matchMedia: () => ({ matches: false }) }
  try {
    const g = setup()
    assert.equal(g.ui.camera, null)
    assert.equal(g.openCamera(), true)
    assert(g.ui.camera)
    assert.equal(g.ui.camera.preset, 'classic')
    assert.equal(g.toggleView(), false, 'cannot toggle chase view while in camera mode')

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

    // Keyboard shortcuts in camera mode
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
    assert.equal(g.ui.camera.preset, 'classic')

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

    assert(PHOTO_FILTERS.length >= 6)
    assert(PHOTO_FRAMES.length >= 4)
    assert(PHOTO_POSES.length >= 6)
  } finally {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  }
})
