import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { ALBUM_KEY } from '../src/game/camera.js'
import { DAY_MS } from '../src/game/clock.js'
import { defaultLook } from '../src/game/look.js'
import { freshWorld, SAVE } from '../src/game/world.js'
import { enter } from './enter.mjs'
import { newsSeen } from './news.mjs'

// Hold both clocks still, so the title, island and shutter see the very same clouds.
const now = Date.UTC(2026, 11, 1)
const server = await preview({ preview: { host: '127.0.0.1', port: 5199 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
try {
  await mkdir('.checks', { recursive: true })
  const skies = new Set()
  for (const [name, day, hour] of [
    ['day', 1, 10],
    ['sunset', 2, 18],
    ['night', 2, 22],
    ['rain', 4, 14],
    ['snow', 46, 14],
  ]) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.clock.setFixedTime(now)
    const save = { ...freshWorld(), look: defaultLook(), newsSeen, sound: false }
    save.dayStart = now - (day - 1 + (hour - 10) / 24) * DAY_MS
    Object.assign(save.player, { x: 15, z: 49, angle: 0 })
    await page.addInitScript(([key, data]) => localStorage.setItem(key, data), [SAVE, JSON.stringify(save)])
    await page.goto(server.resolvedUrls.local[0])
    await page.waitForFunction(() => +document.querySelector('.start-page .island')?.style.opacity > 0.99)
    const sky = () => page.locator('canvas.sky').evaluate((c) => c.toDataURL())
    const title = await sky()
    assert(!skies.has(title), name + ' did not change the sky')
    skies.add(title)
    await enter(page)
    await page.locator('.start-page').waitFor({ state: 'detached' })
    assert(title === (await sky()), name + ' title and game sky differ')

    // Aim out to sea. Compare the unobstructed top of the actual album photo
    // with the live sky, allowing for WebP compression and occasional rain streaks.
    await page.keyboard.press('p')
    await page.getByRole('button', { name: '仰拍', exact: true }).click()
    await page.getByRole('button', { name: '拍照', exact: true }).click()
    const { url, error } = await page.locator('canvas.sky').evaluate(async (canvas, key) => {
      const url = JSON.parse(localStorage.getItem(key))[0].dataUrl
      const image = new Image()
      image.src = url
      await image.decode()
      const copy = document.createElement('canvas')
      copy.width = canvas.width
      copy.height = Math.round(canvas.height / 4)
      const ctx = copy.getContext('2d')
      ctx.drawImage(image, 0, 0)
      const photo = ctx.getImageData(0, 0, copy.width, copy.height).data
      const live = canvas.getContext('2d').getImageData(0, 0, copy.width, copy.height).data
      let diff = 0
      for (let i = 0; i < live.length; i++) diff += Math.abs(live[i] - photo[i])
      return { url, error: diff / live.length }
    }, ALBUM_KEY)
    await writeFile(`.checks/sky-${name}.webp`, Buffer.from(url.split(',')[1], 'base64'))
    assert(error < 3, name + ' photo sky differs by ' + error)
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('Title, game and album skies match')
} finally {
  await browser.close()
  await server.close()
}
