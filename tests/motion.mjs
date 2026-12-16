import { newsSeen } from './news.mjs'
import { chromium } from 'playwright-core'
import { enter } from './enter.mjs'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import { freshWorld, SAVE, put } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 5197 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
try {
  await mkdir('.checks', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 1050, height: 690 } })
  const s = { ...freshWorld(), newsSeen, name: '小栗', look: defaultLook(), sound: false, zoom: 1.48 }
  s.player.angle = Math.PI / 2
  put(s.island, 'orange', 24, 26)
  await page.addInitScript(([key, state]) => localStorage.setItem(key, JSON.stringify(state)), [SAVE, s])
  await page.clock.install({ time: new Date('2026-12-12T10:00:00') })
  page.on('pageerror', (e) => console.error(e.stack))
  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  await page.getByRole('button', { name: '手账' }).waitFor()
  await page.clock.pauseAt(new Date('2026-12-12T10:00:40'))
  const shot = async (name) =>
    page.screenshot({ path: '.checks/motion-' + name + '.png', clip: { x: 320, y: 115, width: 450, height: 370 } })
  await page.keyboard.press('Digit4')
  await page.clock.runFor(380)
  await shot('idle')
  await page.keyboard.press('KeyE')
  await page.clock.runFor(146)
  await shot('lift')
  await page.clock.runFor(151)
  await shot('swing')
  await page.clock.runFor(151)
  await shot('after')
  await page.keyboard.press('Digit1')
  await page.keyboard.down('a')
  await page.clock.runFor(285)
  await shot('walk')
  await page.clock.runFor(129)
  await shot('stride')
} finally {
  await browser.close()
  await server.close()
}
