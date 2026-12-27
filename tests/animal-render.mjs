import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

async function render({ webgl1, reference }) {
  const { stage } = await import('/src/scene/light.js')
  const { library } = await import('/src/scene/shapes.js')
  const { animalRig } = await import('/src/scene/animals.js')
  const { animalRoster, animalKinds } = await import('/src/game/catalog.js')
  const canvas = document.createElement('canvas')
  const get = canvas.getContext.bind(canvas)
  if (webgl1) canvas.getContext = (type, ...args) => type === 'webgl2' ? null : get(type, ...args)
  const { engine, root, camera } = await stage(canvas)
  const gl = get(webgl1 ? 'webgl' : 'webgl2')
  const compile = gl.shaderSource.bind(gl)
  let skins = 0
  gl.shaderSource = (shader, source) => {
    if (source.includes('#define RENDERER_HAS_SKIN')) skins++
    compile(shader, source)
  }
  // No floor. A shadow alone must never count as a visible animal.
  const cell = 160, poses = ['idle', 'run', 'seat']
  engine.canvas.width = engine.canvas.height = cell
  camera.isOrthographic = true
  camera.orthographicSize = 1.05
  camera.entity.transform.setPosition(0, 0.74, 4)
  const lib = library(engine)
  const sheet = document.createElement('canvas')
  sheet.width = cell * animalRoster.length
  sheet.height = cell * poses.length
  const ctx = sheet.getContext('2d', { willReadFrequently: true })
  if (reference) {
    const image = new Image()
    image.src = reference
    await image.decode()
    ctx.drawImage(image, 0, 0)
  }
  const samples = []
  for (const [i, entry] of animalRoster.entries()) {
    const a = { ...entry, x: 0, z: 0 }
    const rig = animalRig(lib, root, a, i)
    rig.entity.transform.setRotation(0, -36, 0)
    if (rig.dress(0)) throw Error('Expected incremental sculpting')
    rig.dress()
    let time = 0
    for (const [row, pose] of poses.entries()) {
      a.seated = pose === 'seat'
      for (let f = 0; f < (pose === 'idle' ? 0 : 18); f++) {
        if (pose === 'run') a.z += animalKinds[a.kind].speed * 1.8 / 30
        time += 1 / 30
        rig.tick(a, time, 1 / 30)
      }
      engine.update()
      const x = i * cell, y = row * cell
      const read = () => ctx.getImageData(x, y, cell, cell).data
      const before = reference && read()
      ctx.clearRect(x, y, cell, cell)
      ctx.drawImage(canvas, x, y)
      const pixels = read()
      let opaque = 0, changed = 0
      for (let j = 0; j < pixels.length; j += 4) {
        if (pixels[j + 3] >= 250) opaque++
        if (!before) continue
        let delta = 0
        for (let c = 0; c < 4; c++) delta += Math.abs(pixels[j + c] - before[j + c])
        if (delta > 60) changed++
      }
      samples.push({ name: entry.id + '-' + pose, opaque, changed })
    }
    rig.entity.destroy()
  }
  const error = gl.getError()
  engine.destroy()
  return { image: sheet.toDataURL(), samples, error, skins }
}

const server = await createServer({ server: { host: '127.0.0.1', hmr: false } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  await mkdir('.checks', { recursive: true })
  // Compare each tablet with the same WebGL version and antialiasing.
  const references = {}
  for (const mode of ['desktop', 'tablet', 'hybrid', 'desktop-webgl1', 'tablet-webgl1']) {
    const touch = mode.startsWith('tablet'), desktop = mode.startsWith('desktop'), webgl1 = mode.endsWith('webgl1')
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, isMobile: touch, hasTouch: touch })
    // A tablet with a mouse can report a fine primary pointer.
    if (mode === 'hybrid') await page.addInitScript(() => {
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 })
      window.ontouchstart = null
    })
    await page.route('**/animals', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(server.resolvedUrls.local[0] + 'animals')
    const { image, samples, error, skins } = await page.evaluate(render, { webgl1, reference: references[webgl1] })
    await writeFile('.checks/animals-' + mode + '.png', Buffer.from(image.split(',')[1], 'base64'))
    await page.close()
    assert.equal(error, 0, mode + ' WebGL error')
    assert.equal(skins > 0, desktop, mode + ' skin shader use')
    if (desktop) references[webgl1] = image
    console.log(mode, samples.length, 'poses, maximum flagged pixels', Math.max(...samples.map((s) => s.changed)))
    for (const { name, opaque, changed } of samples) {
      assert(opaque > 300, mode + ' ' + name + ' missing animal')
      assert(changed < 5, mode + ' ' + name + ' changed ' + changed + ' pixels')
    }
  }
} finally {
  await browser.close()
  await server.close()
}
