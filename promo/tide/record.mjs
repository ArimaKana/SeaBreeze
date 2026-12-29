// Run from the repository root. The contact pass only renders a few frames per take.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { cut, fps } from './cut.js'

const [mode, ...names] = process.argv.slice(2)
const proof = mode === 'proof'
if (!proof && mode !== 'record') throw Error('Use proof or record, followed by optional take names.')
const width = proof ? 768 : 1920
const server = await createServer({ server: { host: '127.0.0.1', hmr: false }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true,
    args: ['--enable-unsafe-swiftshader', '--force-color-profile=srgb'] })
  for (const take of cut) {
    if (take.name === 'cover' || (names.length && !names.includes(take.name))) continue
    const folder = '.checks/tide/' + (proof ? 'proof/' : '') + take.name
    await mkdir(folder, { recursive: true })
    const page = await browser.newPage({ viewport: { width, height: width * 9 / 16 } })
    const start = Date.now()
    const errors = []
    page.on('pageerror', e => errors.push(e))
    page.on('console', m => { if (m.type() === 'error') errors.push(Error(m.text())) })
    await page.route('**/__film', r => r.fulfill({ contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>canvas{position:fixed;inset:0;width:100%;height:100%}</style><canvas></canvas>' }))
    await page.goto(server.resolvedUrls.local[0] + '__film')
    const gpu = await page.evaluate(async ({ take, fps }) => {
      let seed = 523
      Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
      let now = 1000
      Date.now = () => 1798423200000 + Math.round(now)
      performance.now = () => now
      const { scene } = await import('/promo/tide/scenes.js')
      const { createIsland } = await import('/src/scene/island.js')
      const canvas = document.querySelector('canvas')
      const sky = document.createElement('canvas')
      const out = document.createElement('canvas')
      out.width = innerWidth
      out.height = innerHeight
      const ctx = out.getContext('2d', { alpha: false })
      const { game, frame } = scene(take.name)
      const view = await createIsland(canvas, game, sky, {})
      const gl = canvas.getContext('webgl2')
      let last = -6
      window.render = index => {
        while (last < index) {
          const i = ++last
          now += 1000 / fps
          const camera = frame(i, take.frames)
          if (i < 0 || i === index) view.render(1 / fps, 4 + i / fps, camera)
        }
        if (canvas.width !== out.width || !gl || gl.isContextLost() || gl.getError()) throw Error('Bad render')
        ctx.fillStyle = '#a5ded6'
        ctx.fillRect(0, 0, out.width, out.height)
        if (!game.s.inside) ctx.drawImage(sky, 0, 0, out.width, out.height)
        ctx.drawImage(canvas, 0, 0)
        return out.toDataURL('image/jpeg', 0.985).split(',')[1]
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
    }, { take, fps })
    console.log(take.name, gpu)
    const indices = proof ? [0, 0.25, 0.5, 0.75, 1].map(u => Math.round(u * (take.frames - 1))) :
      Array.from({ length: take.frames }, (_, i) => i)
    for (const i of indices) {
      const raw = await page.evaluate(n => window.render(n), i)
      if (errors.length) throw errors[0]
      await writeFile(folder + '/' + String(i).padStart(3, '0') + '.jpg', Buffer.from(raw, 'base64'))
    }
    await page.close()
    console.log(take.name, indices.length, 'frames in', (Date.now() - start) / 1000, 's')
  }
} finally {
  await browser?.close()
  await server.close()
}
