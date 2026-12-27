// Exercise the real, warmed island and count GL submissions. No timing results
// are taken in this test because readbacks and wrappers change frame times.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { build, preview } from 'vite'
import { engineSource } from '../scripts/galacean.js'

async function compareImages([left, right]) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const read = async (url) => {
    const image = new Image()
    image.src = url
    await image.decode()
    canvas.width = image.width
    canvas.height = image.height
    ctx.drawImage(image, 0, 0)
    return ctx.getImageData(0, 0, canvas.width, canvas.height).data
  }
  const a = await read(left), b = await read(right)
  if (a.length !== b.length) throw Error('Canvas size changed')
  let pixels = 0, maxDelta = 0
  for (let i = 0; i < a.length; i += 4) {
    let diff = 0
    for (let j = i; j < i + 4; j++) diff = Math.max(diff, Math.abs(a[j] - b[j]))
    maxDelta = Math.max(maxDelta, diff)
    if (diff > 3) pixels++
  }
  return { pixels, maxDelta }
}

async function inspectIsland() {
  const stats = {}, shots = {}
  let gl, frame
  const fresh = () => ({ draws: 0, instanced: 0, triangles: 0, vao: 0, programs: 0 })
  const result = await window.runBench(120, {
    init(context) {
      gl = context
      frame = fresh()
      for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'bindVertexArray', 'useProgram']) {
        const original = gl[name].bind(gl)
        gl[name] = (...args) => {
          if (name === 'bindVertexArray') frame.vao++
          else if (name === 'useProgram') frame.programs++
          else {
            const vertices = name.startsWith('drawArrays') ? args[2] : args[1]
            const instanced = name.endsWith('Instanced')
            const count = instanced ? args.at(-1) : 1
            frame.draws++
            if (instanced) frame.instanced++
            if (args[0] === gl.TRIANGLES) frame.triangles += vertices / 3 * count
            else if (args[0] === gl.TRIANGLE_STRIP || args[0] === gl.TRIANGLE_FAN)
              frame.triangles += (vertices - 2) * count
          }
          return original(...args)
        }
      }
    },
    frame(scene, i) {
      // Discard the counters for the initial frame which include warm-up.
      if (i > 0) (stats[scene] ??= []).push(frame)
      if (!(i % 30)) shots[scene + '-' + i] = gl.canvas.toDataURL()
      frame = fresh()
    },
  })
  return { gpu: result.gpu, resolution: result.resolution, stats, shots }
}

const outDir = '.checks/render-test'
const { output } = await build({ logLevel: 'error', build: { outDir, rollupOptions: { input: 'tests/engine-scene.js' } } })
const entry = output.find((f) => f.type === 'chunk' && f.isEntry).fileName
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-frame-rate-limit', '--enable-unsafe-swiftshader'] })
const server = await preview({ configFile: false, build: { outDir }, preview: { host: '127.0.0.1' } })
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 360 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.route('**/island', (route) => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><script type="module" src="/' + entry + '"></script>',
  }))
  await page.goto(server.resolvedUrls.local[0] + 'island')
  const { gpu, resolution, stats, shots } = await page.evaluate(inspectIsland)
  assert.deepEqual(errors, [])
  assert.deepEqual(resolution, [1400, 630])
  const rows = {}
  for (const [scene, frames] of Object.entries(stats)) {
    assert.equal(frames.length, 119)
    const row = rows[scene] = {}
    for (const name of Object.keys(frames[0]))
      row[name] = +(frames.reduce((sum, f) => sum + f[name], 0) / frames.length).toFixed(2)
    assert(row.draws > 0 && row.triangles > 0)
    if (process.argv.includes('--expect-instancing')) assert(row.instanced > 0)
  }
  console.table(rows)
  const folder = '.checks/render-' + (process.argv[2]?.match(/^[a-z0-9]+$/i)?.[0] || 'current')
  await mkdir(folder, { recursive: true })
  await writeFile(folder + '/stats.json', JSON.stringify({ engineSource, gpu, resolution, rows, stats }))
  for (const [name, url] of Object.entries(shots))
    await writeFile(folder + '/' + name + '.png', Buffer.from(url.split(',')[1], 'base64'))
  const reference = process.argv.find((arg) => arg.startsWith('--compare='))?.slice(10)
  if (reference) {
    assert.match(reference, /^[a-z0-9]+$/i)
    const differences = {}
    for (const [name, url] of Object.entries(shots)) {
      const baseline = await readFile('.checks/render-' + reference + '/' + name + '.png', 'base64')
      differences[name] = await page.evaluate(compareImages, ['data:image/png;base64,' + baseline, url])
    }
    console.table(differences)
    assert(Object.values(differences).every((d) => d.pixels === 0), 'Changed pixels outside rounding tolerance')
  }
} finally {
  await server.close()
  await browser.close()
}
