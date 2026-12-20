import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { enter } from './enter.mjs'
import { newsSeen } from './news.mjs'
import { freshWorld, SAVE } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 5198 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const errors = []

try {
  await mkdir('.checks', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } })
  const seed = { ...freshWorld(), newsSeen, name: '小柚', look: defaultLook(), sound: false }
  await page.addInitScript(
    ([key, state]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(state))
    },
    [SAVE, seed],
  )
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  page.setDefaultTimeout(14000)

  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE)
  const flush = () => page.evaluate(() => window.dispatchEvent(new Event('blur')))
  const shot = async (name) => {
    await page.waitForTimeout(450)
    await page.screenshot({ path: '.checks/town-' + name + '.png' })
  }
  const travel = async (x, z) => {
    await btn('地图').click()
    const map = page.locator('.map.large canvas')
    await page.waitForTimeout(240)
    const { width, height } = await map.boundingBox()
    await map.click({ position: { x: (width * (x + 4.5)) / 58, y: (height * (z + 4.5)) / 58 } })
    await page.waitForTimeout(550)
  }

  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  await btn('建造').waitFor()
  await page.waitForTimeout(450)

  // 1. Large coastal town map screenshot
  await btn('地图').click()
  await page.locator('.map.large canvas').waitFor()
  await shot('map')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(200)

  // 2. North boulevard + clock tower + stone arch bridge vista
  await travel(19, 1)
  await shot('north-hill')
  await page.keyboard.down('w')
  await page.waitForTimeout(750)
  await shot('north-airwall')
  await page.keyboard.up('w')
  await flush()
  await page.waitForTimeout(120)
  const afterNorth = (await read()).player
  assert(afterNorth.z >= -0.4 && afterNorth.z <= 0.4, 'north air wall blocks leaving buildable zone: ' + afterNorth.z)

  // 3. West seaside avenue + invisible wall push
  await travel(0, 25)
  await page.keyboard.down('a')
  await page.waitForTimeout(750)
  await shot('west-airwall')
  await page.keyboard.up('a')
  await flush()
  await page.waitForTimeout(120)
  const afterWest = (await read()).player
  assert(afterWest.x >= -0.4 && afterWest.x <= 0.4, 'west air wall blocks leaving buildable zone: ' + afterWest.x)

  // 4. East harbor street + invisible wall push
  await travel(49, 23)
  await page.keyboard.down('d')
  await page.waitForTimeout(750)
  await shot('east-harbor')
  await page.keyboard.up('d')
  await flush()
  await page.waitForTimeout(120)
  const afterEast = (await read()).player
  assert(afterEast.x <= 49.4 && afterEast.x >= 48.6, 'east air wall blocks leaving buildable zone: ' + afterEast.x)

  // 5. South-east beach & curving bay coastline
  await travel(47, 49)
  await shot('se-coast')

  // 6. Chase view looking out over the southern bay toward sailboats, harbor pier & lighthouse
  await travel(45, 48)
  await page.keyboard.press('v')
  await page.waitForTimeout(450)
  // Turn camera to face east-southeast toward the lighthouse cape, pier & boats
  const { width, height } = page.viewportSize()
  await page.mouse.move(width * 0.5, height * 0.5)
  await page.mouse.down()
  await page.mouse.move(width * 0.5 - 235, height * 0.5 + 10, { steps: 12 })
  await page.mouse.up()
  await shot('bay-lighthouse')
  // Turn camera north to see hillside town skyline
  await page.mouse.move(width * 0.5, height * 0.5)
  await page.mouse.down()
  await page.mouse.move(width * 0.5 - 420, height * 0.5 - 10, { steps: 14 })
  await page.mouse.up()
  await page.keyboard.press('v')
  await page.waitForTimeout(300)

  // 7. Build mode perimeter border near NW corner
  await travel(4, 4)
  await btn('建造').click()
  await page.waitForTimeout(400)
  await shot('build-border')
  await btn('完成').click()

  // 8. Dusk/evening glow over northern town street, bridge lamps & glowing house windows
  await travel(28, 2)
  for (let i = 0; i < 3; i++) {
    await btn('快进 3 小时').click()
    await page.waitForTimeout(150)
  }
  await shot('dusk')

  assert.deepEqual(errors, [])
  console.log('Passed seaside coastal town & air wall browser check')
} finally {
  await browser.close()
  await server.close()
}
