import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { freshWorld, SAVE } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'
import { tramNetwork } from '../src/game/tram.js'
import { newsSeen } from './news.mjs'
import { enter } from './enter.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 5196 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const mobile = process.argv.includes('mobile')
const viewport = mobile ? { width: 844, height: 390 } : { width: 1280, height: 760 }
const errors = []
try {
  await mkdir('.checks', { recursive: true })
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile })
  const state = { ...freshWorld(), newsSeen, look: defaultLook(), sound: false }
  state.player = { x: 19, z: 27, angle: Math.PI }
  for (let z = 25; z <= 29; z++)
    for (let x = 18; x <= 25; x++) {
      if ((z >= 26 && z <= 28) || x === 19 || x === 24) delete state.island.items[x + ',' + z]
    }
  await page.addInitScript(([key, s]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(s))
  }, [SAVE, state])
  page.on('pageerror', (e) => { errors.push(e.message); console.error(e.message) })
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) })
  page.setDefaultTimeout(25000)
  const shot = async (name) => {
    await page.waitForTimeout(350)
    await page.screenshot({ path: '.checks/' + (mobile ? 'touch-' : '') + 'tram-' + name + '.png' })
  }
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = (name) => mobile ? btn(name).tap() : btn(name).click()
  const act = () => mobile ? page.locator('.act').tap() : page.keyboard.press('e')
  const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SAVE)
  const unit = viewport.height / 10.6
  const coords = (x, z) => [viewport.width / 2 + (x - 19) * unit, viewport.height * 0.401 + (z - 27) * unit * 0.875]
  const point = (x, z) => mobile ? page.touchscreen.tap(...coords(x, z)) : page.mouse.click(...coords(x, z))
  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  await click('建造')
  await click('电车')
  await page.waitForTimeout(400)
  const draw = async () => {
    if (mobile) {
      await point(19, 26)
      await point(24, 26)
    } else {
      await page.mouse.move(...coords(19, 26))
      await page.mouse.down()
      await page.mouse.move(...coords(24, 26))
      await page.mouse.up()
    }
  }
  if (mobile) await click('连铺直线')
  await draw()
  await click('撤销')
  assert(await btn('撤销').isDisabled())
  await draw()
  if (mobile) await click('连铺直线')
  await point(24, 27)
  await point(24, 28)
  await click('电车站')
  await point(19, 26)
  await point(24, 28)
  await shot('build')
  assert.match(await page.locator('.tram-ticket').textContent(), /轨道 8 格 · 车站 2 座 · 1 条线通车/)
  await click('完成')
  assert.equal(tramNetwork((await read()).island).lines.length, 1)
  await page.locator('.act').filter({ hasText: '乘车' }).waitFor()
  await shot('service')
  // Board from the parked car's roof on touch and from its side on desktop.
  if (mobile) await page.touchscreen.tap(viewport.width / 2, viewport.height * 0.36)
  else await page.mouse.click(viewport.width / 2, viewport.height * 0.45)
  await page.locator('.tram-ride').waitFor()
  if (await page.locator('.act').filter({ hasText: '立即上车' }).isVisible()) await act()
  await page.locator('.tram-ride').filter({ hasText: '下一站 2 号站' }).waitFor()
  await shot('ride')
  await page.locator('.tram-ride').filter({ hasText: '停靠 2 号站' }).waitFor()
  await act()
  await page.locator('.tram-ride').waitFor({ state: 'hidden' })
  await click('建造')
  await click('完成')
  const { player } = await read()
  assert(Math.hypot(player.x - 24, player.z - 28) <= 1.1)
  await page.reload()
  await enter(page)
  await btn('建造').waitFor()
  await shot('reload')
  // The car restarts at stop 1. Tap the relocated badge at stop 2, above
  // its platform and well away from the track tile underneath the car.
  const sign = [viewport.width / 2 - viewport.height * 0.296, viewport.height * 0.373]
  if (mobile) await page.touchscreen.tap(...sign)
  else await page.mouse.click(...sign)
  await page.locator('.tram-ride').filter({ hasText: '2 号站' }).waitFor()
  await click('地图')
  await shot('map')
  assert(await page.getByText(/绿圈为通车站/).isVisible())
  assert.deepEqual(errors, [])
  console.log('Passed', mobile ? 'touch' : 'desktop', 'track stroke, stops, boarding, ride, dismount, reload and platform sign')
} finally {
  await browser.close()
  await server.close()
}
