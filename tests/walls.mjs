import { chromium } from 'playwright-core'
import { enter } from './enter.mjs'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { newsSeen } from './news.mjs'
import { freshWorld, put, SAVE } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'
import { wallMask } from '../src/game/walls.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 5194 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const mobile = process.argv.includes('mobile')
const viewport = mobile ? { width: 844, height: 390 } : { width: 1280, height: 760 }
const errors = []
try {
  await mkdir('.checks', { recursive: true })
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile })
  const state = { ...freshWorld(), newsSeen, name: '蜜桃', look: defaultLook(), sound: false }
  const { island, room } = state
  state.player = { x: 23, z: 36, angle: 0 }
  for (let z = 31; z <= 41; z++)
    for (let x = 15; x <= 31; x++) {
      island.ground[z * 50 + x] = 'grass'
      island.heights[z * 50 + x] = 0
      delete island.items[x + ',' + z]
    }
  put(island, 'closet', 23, 35)
  room.items = {}
  for (const [x, z] of [
    [1, 1],
    [2, 1],
    [3, 1],
    [3, 2],
    [3, 3],
    [4, 3],
    [5, 3],
    [5, 2],
    [6, 2],
  ])
    put(room, 'panel', x, z)
  await page.addInitScript(
    ([key, state]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(state))
    },
    [SAVE, state],
  )
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  page.setDefaultTimeout(14000)
  const shot = async (name) => {
    await page.waitForTimeout(400)
    await page.screenshot({ path: '.checks/' + (mobile ? 'touch-' : '') + name + '.png' })
  }
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = async (name) => (mobile ? btn(name).tap() : btn(name).click())
  const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE)
  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  await btn('建造').waitFor()
  await page.locator('.act').filter({ hasText: '换装' }).waitFor()
  if (mobile) await page.locator('.act').tap()
  else await page.keyboard.press('e')
  await click('雨后小蛙')
  await click('保存穿搭')
  await btn('建造').waitFor()
  assert.equal((await read()).look.bag, 'frog')
  await click('建造')
  await click('墙体')
  await click('奶油墙')
  await page.waitForTimeout(360)
  const unit = viewport.height / 10.6
  const coords = (dx, dz) => [viewport.width / 2 + dx * unit, viewport.height * 0.401 + dz * unit * 0.875]
  const point = async (x, z) =>
    mobile ? page.touchscreen.tap(...coords(x, z)) : page.mouse.click(...coords(x, z))
  const line = async () => {
    if (mobile) {
      for (const [x, z] of [
        [-4, -2],
        [-3, -2],
        [-2, -2],
        [-2, -1],
        [-2, 0],
        [-2, 1],
      ])
        await point(x, z)
    } else {
      await page.mouse.move(...coords(-4, -2))
      await page.mouse.down()
      await page.mouse.move(...coords(-2, -2))
      await page.mouse.move(...coords(-2, 1))
      await page.mouse.up()
    }
  }
  await line()
  if (!mobile) {
    await click('撤销')
    assert(await btn('撤销').isDisabled())
    await line()
  }
  await click('白木栅栏')
  for (const [x, z] of [
    [2, -2],
    [3, -2],
    [4, -2],
    [3, -1],
    [3, 0],
    [2, 0],
    [4, 0],
    [3, 1],
  ])
    await point(x, z)
  await click('完成')
  const updated = (await read()).island
  assert.equal(Object.values(updated.items).filter((o) => o.id === 'plaster').length, 6)
  assert.equal(wallMask(updated, updated.items['21,34']), 9)
  assert.equal(wallMask(updated, updated.items['26,34']), 11)
  assert.equal(wallMask(updated, updated.items['26,36']), 15)
  await shot('walls')
  await page.reload()
  await enter(page)
  await btn('房屋').waitFor()
  await click('房屋')
  await click('进入家中')
  await btn('装修').waitFor()
  await shot('partitions')
  assert.deepEqual(errors, [])
  console.log(
    'Passed',
    mobile ? 'touch' : 'desktop',
    'closet, connected partitions, T and four-way junctions, save and reload',
  )
} finally {
  await browser.close()
  await server.close()
}
