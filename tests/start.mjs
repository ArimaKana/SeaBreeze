import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { enter, startButton } from './enter.mjs'
import { newsSeen } from './news.mjs'
import { freshWorld, SAVE } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'

// The start page: the living island behind it, how it fits each screen, and
// the ways into the game. Run `npm run build` first.
const server = await preview({ preview: { host: '127.0.0.1', port: 5198 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const errors = []
const button = (page, name) => page.getByRole('button', { name, exact: true }).first()
const read = (page) => page.evaluate((key) => localStorage.getItem(key), SAVE)
const gone = (page) => page.locator('.start-page').waitFor({ state: 'detached' })
// The island fades in once it is built.
const live = (page) =>
  page.waitForFunction(() => +document.querySelector('.start-page .island').style.opacity > 0.99, null, { polling: 60 })
async function open(viewport, { save, mobile = false } = {}) {
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile })
  page.setDefaultTimeout(20000)
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  if (save)
    await page.addInitScript(
      ([key, state]) => localStorage.getItem(key) || localStorage.setItem(key, state),
      [SAVE, JSON.stringify(save)],
    )
  await page.goto(server.resolvedUrls.local[0])
  await startButton(page).waitFor()
  return page
}
try {
  await mkdir('.checks', { recursive: true })
  const save = { ...freshWorld(), newsSeen, look: defaultLook(), sound: false, dayStart: Date.now() }

  // ── Layout ──
  for (const [name, width, height, mobile] of [
    ['desktop', 1440, 810],
    ['wide', 1920, 800],
    ['tablet', 1024, 768, true],
    ['phone', 844, 390, true],
    ['small', 480, 320, true],
  ]) {
    const page = await open({ width, height }, { mobile })
    await live(page)
    assert.equal(await page.getByRole('heading', { name: '海风小镇' }).count(), 1)
    assert(
      await page.locator('.start-page h1 img').evaluate((img) => img.complete && img.naturalWidth > 0),
      name + ' title logo loaded',
    )
    const title = await page.locator('.start-page h1').boundingBox()
    const start = await startButton(page).boundingBox()
    assert(Math.abs(title.y + title.height / 2 - height / 2) < 1, name + ' title vertically centered')
    assert(Math.abs(title.width / title.height - 3) < 0.01, name + ' single-line logo proportions')
    assert(title.x >= 0 && title.y >= 0 && title.x + title.width <= width * 0.55, name + ' title fits')
    assert(start.y >= title.y + title.height && start.y + start.height <= height - 8, name + ' button fits')
    assert(start.height >= 34, name + ' button is easy to tap')
    await page.screenshot({ path: '.checks/start-' + name + '.png' })
    await page.close()
  }

  // ── A phone held upright only sees the rotation hint ──
  const upright = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await upright.goto(server.resolvedUrls.local[0])
  await upright.getByText('请横屏游玩').waitFor()
  assert.equal(await upright.locator('.start-page').isVisible(), false)
  await upright.close()

  // ── A new player goes on to the wardrobe. Any tap will do ──
  const first = await open({ width: 844, height: 390 }, { mobile: true })
  await live(first)
  await first.touchscreen.tap(700, 120)
  await gone(first)
  await button(first, '出发上岛').waitFor()
  assert.equal(await read(first), null, 'nothing is saved before the first character')
  await first.close()

  // ── The picture moves on its own and never touches the save ──
  // This one was saved indoors. The start page still shows the island.
  const home = await open({ width: 1280, height: 760 }, { save: { ...save, inside: true, player: { x: 4, z: 4, angle: 0 } } })
  await live(home)
  const before = await home.screenshot()
  await home.waitForTimeout(1500)
  assert(!before.equals(await home.screenshot()), 'the island is alive')
  await home.keyboard.press('m')
  await home.waitForTimeout(2600)
  assert.deepEqual(JSON.parse(await read(home)), JSON.parse(JSON.stringify({ ...save, inside: true, player: { x: 4, z: 4, angle: 0 } })))
  await enter(home)
  await button(home, '出门').waitFor()
  await gone(home)
  assert.equal(await home.getByRole('dialog').count(), 0, 'keys pressed on the start page do not reach the game')
  assert.equal(await home.locator('canvas.world').count(), 1)
  await home.screenshot({ path: '.checks/start-inside.png' })
  await home.close()

  // ── Returning by keyboard, also before the island has been built ──
  const back = await open({ width: 1280, height: 760 }, { save })
  for (const [key, wait] of [
    ['Enter', true],
    ['Space', false],
  ]) {
    if (wait) await live(back)
    await back.keyboard.press(key)
    await button(back, '手账').waitFor()
    await gone(back)
    assert.equal(await back.locator('canvas.world').count(), 1)
    if (wait) await back.screenshot({ path: '.checks/start-island.png' })
    await back.reload()
    await startButton(back).waitFor()
  }
  await back.close()
  assert.deepEqual(errors, [])
  console.log('start page ok')
} finally {
  await browser.close()
  await server.close()
}
