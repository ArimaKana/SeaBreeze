import { chromium } from 'playwright-core'
import { enter } from './enter.mjs'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { newsSeen } from './news.mjs'
import { freshWorld, SAVE, put } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 5199 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const mobile = process.argv.includes('mobile')
const viewport = mobile ? { width: 844, height: 390 } : { width: 1280, height: 760 }
const errors = []
try {
  await mkdir('.checks', { recursive: true })
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile })
  const old = { ...freshWorld(), newsSeen, name: '蓝莓', look: defaultLook(), sound: false }
  delete old.island.heights
  delete old.island.waterwaysUpdated
  delete old.island.items['37,37']
  delete old.island.items['38,37']
  await page.addInitScript(
    ([key, state]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(state))
    },
    [SAVE, old],
  )
  page.on('pageerror', (e) => {
    if (!errors.length) console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  page.setDefaultTimeout(14000)
  const shot = async (name) =>
    page.screenshot({ path: '.checks/' + (mobile ? 'mobile-' : 'landform-') + name + '.png' })
  // Sample across the mesh join in the two daylight views. Both the hard
  // river/sea seam and the stray dark bank caused a sharp green-channel step.
  const checkShore = async (name, offset) => {
    const png = await shot(name)
    const jump = await page.evaluate(async ([src, offset]) => {
      const image = new Image()
      image.src = src
      await image.decode()
      const { width, height } = image
      const ctx = new OffscreenCanvas(width, height).getContext('2d')
      ctx.drawImage(image, 0, 0)
      // Horizontal distances scale with view height on both screen sizes.
      const strip = ctx.getImageData(width / 2 + offset * height, height * 0.605, height * 0.1, height * 0.07)
      const stride = strip.width * 4
      let max = 0
      for (let i = 1 + 2 * stride; i < strip.data.length; i += 4)
        max = Math.max(max, Math.abs(strip.data[i] - strip.data[i - 2 * stride]))
      return max
    }, ['data:image/png;base64,' + png.toString('base64'), offset])
    assert(jump < 40, name + ' has an abrupt colour change of ' + jump)
  }
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const tap = async (el) => (mobile ? el.tap() : el.click())
  const click = (name) => tap(btn(name))
  const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE)
  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  await btn('建造').waitFor()
  await page.waitForTimeout(410)
  await shot('home')
  if (mobile) await click('跳跃')
  else await page.keyboard.press('Space')
  await page.locator('.jump.airborne').waitFor()
  await page.waitForTimeout(210)
  await shot('jump')
  await page.locator('.jump.airborne').waitFor({ state: 'hidden' })
  await click('建造')
  await click('地形')
  await click('3 × 3')
  await click('抬高')
  await page.waitForTimeout(370)
  const hit = async () => {
    const { width, height } = viewport
    const x = width * 0.5 - (2 * height) / 10.6,
      y = height * 0.39
    if (mobile) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    await page.waitForTimeout(260)
  }
  await hit()
  await shot('edit')
  await click('挖低')
  await hit()
  await click('撤销')
  await click('完成')
  const edited = (await read()).island
  const changed = old.island.ground.filter(
    (_, i) => i >= 25 * 50 && i < 28 * 50 && i % 50 >= 20 && i % 50 <= 22 && edited.heights[i] === 1,
  )
  assert.equal(changed.length, 9)
  assert.deepEqual(edited.ground, old.island.ground)
  await page.reload()
  await enter(page)
  await btn('建造').waitFor()
  await page.waitForTimeout(480)
  await shot('raised')
  await click('建造')
  await click('地形')
  await click('3 × 3')
  await click('整平')
  await hit()
  await click('完成')
  assert.equal((await read()).island.heights[26 * 50 + 21], 0)
  const travel = async (x, z) => {
    await click('地图')
    const map = page.locator('.map.large canvas')
    await page.waitForTimeout(240)
    const { width, height } = await map.boundingBox()
    await map.click({ position: { x: (width * (x + 4.5)) / 58, y: (height * (z + 4.5)) / 58 } })
    await page.waitForTimeout(540)
  }
  await travel(33, 37)
  const pond = (await read()).island
  for (let x = 34; x <= 38; x++) assert.equal(pond.items[x + ',37']?.id, 'bridge')
  await shot('bridge')
  await travel(27, 1)
  await shot('north-river')
  await travel(34, 49)
  await checkShore('river-mouth', -0.3)
  await travel(47, 49)
  await checkShore('beach-corner', 0.24)
  await travel(10, 48)
  await shot('coast')
  await page.waitForTimeout(560)
  await shot('waves')
  await page.keyboard.down('d')
  await page.waitForTimeout(1150)
  await page.keyboard.up('d')
  await shot('prints')
  const meadow = await read()
  // Inspect a quiet meadow, a shaded tree and a four-corner sunken path.
  for (let x = 3; x < 19; x++)
    for (let z = 19; z < 35; z++) {
      const pit = (x === 12 && z >= 26 && z <= 27) || (x === 11 && z === 27)
      const i = z * 50 + x
      meadow.island.ground[i] = pit ? 'sand' : 'grass'
      meadow.island.heights[i] = pit ? -1 : 0
    }
  meadow.island.items = Object.fromEntries(
    Object.entries(meadow.island.items).filter(([, o]) => o.x < 3 || o.x >= 19 || o.z < 19 || o.z >= 35),
  )
  put(meadow.island, 'orange', 7, 24)
  put(meadow.island, 'bamboo', 13, 22)
  put(meadow.island, 'stoneLantern', 12, 23)
  put(meadow.island, 'pavilion', 9, 20)
  put(meadow.island, 'moonGate', 6, 21)
  put(meadow.island, 'gardenWall', 4, 21)
  put(meadow.island, 'rockery', 14, 24)
  put(meadow.island, 'redLantern', 8, 21)
  put(meadow.island, 'lotusBowl', 8, 22)
  meadow.player = { x: 10, z: 26, angle: 0 }
  meadow.zoom = 1.12
  await page.addInitScript(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [SAVE, meadow])
  await page.reload()
  await enter(page)
  await btn('建造').waitFor()
  await page.waitForTimeout(500)
  assert.equal((await read()).player.x, 10)
  await shot('meadow')
  await click('铲子')
  await page.waitForTimeout(250)
  await shot('aim')
  await click('空手')
  await page.keyboard.down('a')
  await page.waitForTimeout(370)
  await shot('meadow-run')
  await page.keyboard.up('a')
  assert.deepEqual(errors, [])
  console.log('Passed', mobile ? 'mobile' : 'desktop', 'jump, terrain editing, undo, old save and persistence')
} finally {
  await browser.close()
  await server.close()
}
