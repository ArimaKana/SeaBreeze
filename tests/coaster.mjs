import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { freshWorld, SAVE } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'
import { coasterNetwork } from '../src/game/coaster.js'
import { newsSeen } from './news.mjs'
import { enter } from './enter.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 5197 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const mobile = process.argv.includes('mobile')
const viewport = mobile ? { width: 844, height: 390 } : { width: 1280, height: 760 }
const errors = []
try {
  await mkdir('.checks', { recursive: true })
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile })
  const state = { ...freshWorld(), newsSeen, look: defaultLook(), sound: false }
  state.player = { x: 20, z: 27, angle: 0 }
  for (let z = 24; z <= 30; z++)
    for (let x = 16; x <= 25; x++) {
      delete state.island.items[x + ',' + z]
      state.island.heights[z * state.island.w + x] = 0
    }
  await page.addInitScript(([key, s]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(s))
  }, [SAVE, state])
  page.on('pageerror', (e) => { errors.push(e.message); console.error(e.message) })
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) })
  page.setDefaultTimeout(30000)
  const shot = async (name) => {
    await page.waitForTimeout(350)
    await page.screenshot({ path: '.checks/' + (mobile ? 'touch-' : '') + 'coaster-' + name + '.png' })
    assert.deepEqual(errors, [])
  }
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = (name) => mobile ? btn(name).tap() : btn(name).click()
  const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SAVE)
  const unit = viewport.height / 10.6
  const coords = (x, z, y = 0) => [viewport.width / 2 + (x - 20) * unit,
    viewport.height * 0.401 + ((z - 27) * 0.875 - y * 0.485) * unit]
  const tap = (...p) => mobile ? page.touchscreen.tap(...p) : page.mouse.click(...p)
  const point = (...p) => tap(...coords(...p))
  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  await click('建造')
  await click('过山车')
  await page.waitForTimeout(450)
  if (mobile) {
    await point(20, 28)
    await point(24, 28)
  } else {
    await page.mouse.move(...coords(20, 28))
    await page.mouse.down()
    await page.mouse.move(...coords(24, 28))
    await page.mouse.up()
  }
  await click('完成')
  await page.getByText(/路线还没闭环/).waitFor()
  assert.equal(coasterNetwork((await read()).island).size, 0)
  await point(24, 25)
  await point(17, 25)
  await point(17, 28)
  await shot('draw')
  if (mobile) await click('闭环')
  else await point(20, 28)
  await shot('closed')
  await click('抬高轨道')
  await click('撤销')
  await click('降低轨道')
  await click('撤销')
  await click('加速')
  await shot('edit')
  assert.match(await page.locator('.coaster-profile').textContent(), /第 7 \/ 20 段/)
  const editUnit = viewport.height / 12.4
  await tap(viewport.width / 2 + 2 * editUnit, viewport.height * 0.395 + (0.875 + (2.42 - 0.86) * 0.485) * editUnit)
  assert.match(await page.locator('.coaster-profile').textContent(), /第 3 \/ 20 段/)
  await click('刹车')
  await click('左翻滚')
  const profile = await btn('选择轨道分段').boundingBox()
  await tap(profile.x + profile.width * 0.525, profile.y + profile.height / 2)
  await click('垂直回环')
  await shot('stunts')
  assert.equal(await btn('垂直回环').getAttribute('aria-pressed'), 'true')
  await click('建好乘坐')
  const ride = page.locator('.coaster-ride')
  await ride.filter({ hasText: '第 1 圈' }).waitFor()
  const saved = await read()
  const line = coasterNetwork(saved.island).get('20,28')
  assert.equal(line.sections.length, 20)
  assert.equal(line.sections[6].lift, 5)
  assert.equal(line.sections[6].drive, 'boost')
  assert.equal(line.sections[2].drive, 'brake')
  assert.equal(line.sections[2].stunt, 'left')
  assert.equal(line.sections[10].stunt, 'loop')
  assert.equal(saved.player.z, 29)
  await ride.filter({ hasText: '左翻滚' }).waitFor()
  await shot('ride')
  await ride.filter({ hasText: '垂直回环' }).waitFor()
  await page.waitForTimeout(1000)
  await shot('loop')
  await ride.filter({ hasText: '第 2 圈' }).waitFor({ timeout: 80000 })
  if (mobile) await page.locator('.act').tap()
  else await page.keyboard.press('e')
  await ride.waitFor({ state: 'hidden' })
  await shot('station')
  await page.reload()
  await enter(page)
  await btn('建造').waitFor()
  await shot('reload')
  await tap(viewport.width / 2, viewport.height * 0.415)
  await ride.waitFor()
  await click('地图')
  await shot('map')
  assert(await page.getByText(/珊瑚红环线/).isVisible())
  assert.deepEqual(errors, [])
  console.log('Passed', mobile ? 'touch' : 'desktop', 'coaster drawing, closure, editing, boarding, two laps, reload and map')
} finally {
  await browser.close()
  await server.close()
}
