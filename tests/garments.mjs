import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

// Draw the actual player, including the arm/hem animation and textured PBR
// materials. The static wardrobe thumbnails never go through skinning.
async function render({ webgl1, reference }) {
  const { stage } = await import('/src/scene/light.js')
  const { library } = await import('/src/scene/shapes.js')
  const { playerModel } = await import('/src/scene/player.js')
  const { outfits } = await import('/src/game/outfits.js')
  const { defaultLook } = await import('/src/game/look.js')
  const cell = 224, cols = 7
  const canvas = document.createElement('canvas')
  const get = canvas.getContext.bind(canvas)
  if (webgl1) canvas.getContext = (type, ...args) => type === 'webgl2' ? null : get(type, ...args)
  const { engine, root, camera, scene } = await stage(canvas)
  const gl = get(webgl1 ? 'webgl' : 'webgl2')
  const compile = gl.shaderSource.bind(gl)
  let skins = 0
  gl.shaderSource = (shader, source) => {
    if (source.includes('#define RENDERER_HAS_SKIN')) skins++
    compile(shader, source)
  }
  scene.castShadows = false
  engine.canvas.width = engine.canvas.height = cell
  camera.isOrthographic = true
  camera.orthographicSize = 1.14
  camera.entity.transform.setPosition(0, 0.84, 4)
  const lib = library(engine)
  const sheet = document.createElement('canvas')
  const cases = Object.keys(outfits).map((name) => [name, 'idle'])
  for (const action of ['run', 'wave', 'sit', 'swing']) cases.push(['fireworks', action])
  sheet.width = cell * cols
  sheet.height = cell * Math.ceil(cases.length / cols)
  const ctx = sheet.getContext('2d', { willReadFrequently: true })
  const player = { x: 0, z: 0, angle: 0 }
  const diffs = {}
  if (reference) {
    const img = new Image()
    img.src = reference
    await img.decode()
    ctx.drawImage(img, 0, 0)
  }
  for (const [i, [name, action]] of cases.entries()) {
    const x = (i % cols) * cell, y = Math.floor(i / cols) * cell
    const tick = playerModel(root, lib, { ...defaultLook(), ...outfits[name] })
    const ui = { tool: 'hand', moving: action === 'run', velocity: 5.6, wave: action === 'wave' }
    const pose = ['sit', 'swing'].includes(action) ? { ...player, pose: action, swingTheta: 0.7 } : null
    for (let frame = 0; frame < 12; frame++) tick(player, frame / 30, 1 / 30, ui, null, 0, 0, pose)
    engine.update()
    const before = reference && ctx.getImageData(x, y, cell, cell).data
    ctx.clearRect(x, y, cell, cell)
    ctx.drawImage(canvas, x, y)
    if (before) {
      const pixels = ctx.getImageData(x, y, cell, cell).data
      let changed = 0
      for (let j = 0; j < pixels.length; j += 4) {
        // Different anti-aliasing and filtering on WebGL 1. Check opaque
        // areas for holes or black texels instead of matching print edges.
        if (webgl1) {
          if (before[j + 3] < 250 || before[j] + before[j + 1] + before[j + 2] < 90) continue
          if (pixels[j + 3] < 64 || pixels[j] + pixels[j + 1] + pixels[j + 2] < 36) changed++
        } else {
          let delta = 0
          for (let c = 0; c < 4; c++) delta += Math.abs(before[j + c] - pixels[j + c])
          if (delta > 60) changed++
        }
      }
      diffs[name + '-' + action] = changed
    }
    tick.dispose()
  }
  const error = gl.getError()
  engine.destroy()
  return { image: sheet.toDataURL(), skins, error, diffs, count: cases.length }
}

const server = await createServer({ server: { host: '127.0.0.1', hmr: false } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  await mkdir('.checks', { recursive: true })
  let reference
  for (const mode of ['desktop', 'touch', 'webgl1']) {
    const mobile = mode !== 'desktop'
    const page = await browser.newPage({ viewport: { width: 800, height: 360 }, isMobile: mobile, hasTouch: mobile })
    await page.route('**/garments', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(server.resolvedUrls.local[0] + 'garments')
    const result = await page.evaluate(render, { webgl1: mode === 'webgl1', reference })
    await writeFile('.checks/garments-' + mode + '.png', Buffer.from(result.image.split(',')[1], 'base64'))
    assert.equal(result.error, 0, mode + ' WebGL error')
    assert.equal(result.skins > 0, !mobile, mode + ' skin shader use')
    if (!mobile) reference = result.image
    console.log(mode, result.count, 'poses, maximum flagged pixels', Math.max(0, ...Object.values(result.diffs)))
    for (const [name, changed] of Object.entries(result.diffs))
      assert(changed < 100, mode + ' ' + name + ' changed ' + changed + ' pixels')
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
