import { chromium } from 'playwright-core'
import { enter } from './enter.mjs'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { newsSeen } from './news.mjs'
import { freshWorld, SAVE } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'

// The browser gets its own origin and a one-time legacy save with materials.
const server = await preview({ preview: { host: '127.0.0.1', port: 5198 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const tablet = process.argv.includes('tablet')
const mobile = tablet || process.argv.includes('mobile')
const viewport = tablet
  ? { width: 1024, height: 768 }
  : mobile
    ? { width: 844, height: 390 }
    : { width: 1280, height: 760 }
const errors = []
try {
  await mkdir('.checks', { recursive: true })
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile })
  const old = {
    ...freshWorld(),
    newsSeen,
    name: '小栗',
    look: defaultLook(),
    sound: false,
    bag: { 向日葵: 1, 木材: 9, 柑橘: 3, 锦鲤: 2, 蓝闪蝶: 1, 石材: 2, 铁矿石: 1, 小丑鱼: 1, 黏土: 2 },
  }
  // Sowing needs soil, so reserve a cleared dirt field for the planting steps.
  for (let x = 2; x <= 13; x++)
    for (let z = 16; z <= 32; z++) {
      delete old.island.items[x + ',' + z]
      old.island.ground[z * 50 + x] = 'dirt'
      old.island.heights[z * 50 + x] = 0
    }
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
  page.setDefaultTimeout(14000)
  const shot = async (name) => {
    await page.waitForTimeout(450)
    await page.screenshot({ path: '.checks/' + (tablet ? 'tab-' : mobile ? 'touch-' : 'review-') + name + '.png' })
  }
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const tap = async (el) => (mobile ? el.tap() : el.click())
  const click = (name) => tap(btn(name))
  const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE)
  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  await btn('手账').waitFor()
  await shot('landing')
  if (!mobile) {
    await page.mouse.click(403, 226)
    await btn('装修').waitFor()
    await shot('enter')
    await page.keyboard.down('s')
    await btn('建造').waitFor()
    await page.keyboard.up('s')
    await page.waitForTimeout(480)
    await shot('return')
  } else {
    await click('地图')
    await click('回到家门口')
    await click('斧子')
    const pad = await page.locator('.stick').boundingBox()
    await page.mouse.move(pad.x + pad.width * 0.5, pad.y + pad.height * 0.5)
    await page.mouse.down()
    await page.mouse.move(pad.x + pad.width * 0.5, pad.y + pad.height * 0.05)
    await btn('装修').waitFor()
    await page.mouse.up()
    await shot('enter')
    await click('出门')
    await btn('建造').waitFor()
  }
  await click('手账')
  await shot('goals')
  await click('图鉴')
  await shot('book')
  await click('出货')
  await click('全卖 +230')
  assert.equal((await read()).journal.coins, 230)
  await click('手作')
  await shot('recipes')
  await click('制作')
  await click('摆放')
  await page.waitForTimeout(460)
  await page.mouse.click(viewport.width * 0.55, viewport.height * 0.46)
  await click('完成')
  assert(Object.values((await read()).island.items).some((o) => o.id === 'mill'))
  await shot('mill')
  // A second recipe consumes its own materials and appears on the craft page.
  await click('手账')
  await click('手作')
  await click('制作')
  assert((await read()).journal.known.includes('bubble'))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(350)
  // Batch planting, on an open patch away from the house and the treasure spots.
  const fresh = async () => {
    await page.waitForTimeout(2500)
    return read()
  }
  const crops = async (id) => Object.values((await fresh()).island.items).filter((o) => o.id === id).length
  const hit = (x, y) => (mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  const travel = async (p) => {
    const map = page.locator('.map.large canvas')
    const { width, height } = await map.boundingBox()
    await map.click({ position: { x: ((p.x + 4.5) * width) / 58, y: ((p.z + 4.5) * height) / 58 } })
  }
  const state = await read()
  const open = (() => {
    const a = state.island,
      free = (x, z) =>
        ['dirt', 'soil'].includes(a.ground[z * 50 + x]) && !a.items[x + ',' + z] && !a.heights?.[z * 50 + x]
    for (let w = 6; w >= 3; w--)
      for (let z = 6; z < 45; z++)
        for (let x = 4; x < 45 - w; x++) {
          let ok = Math.abs(x - state.house.x) > 5 || Math.abs(z - state.house.z) > 5
          for (let i = -1; i <= w && ok; i++) for (let j = -4; j <= 4 && ok; j++) ok = free(x + i, z + j)
          if (ok && !state.journal.spots.some((p) => p.x > x - 3 && p.x < x + w + 3 && Math.abs(p.z - z) < 3)) return { x, z }
        }
  })()
  assert(open, 'the island has an open patch for planting')
  await click('地图')
  await travel(open)
  // The seedling stays in hand, so a second press plants again.
  await click('背包')
  await click('幼苗')
  await click('南瓜')
  const sprouts = await crops('pumpkin')
  await tap(page.locator('.act'))
  await page.waitForTimeout(520)
  assert.equal(await page.locator('.dock button.active span').innerText(), '南瓜', 'the seedling stays in hand')
  await tap(page.locator('.act'))
  assert.equal((await crops('pumpkin')) - sprouts, 2, 'two presses plant two sprouts')
  if (!mobile) {
    await page.keyboard.down('d')
    await page.keyboard.down('e')
    await page.waitForTimeout(650)
    await page.keyboard.up('e')
    await page.keyboard.up('d')
    assert((await crops('pumpkin')) - sprouts >= 4, 'holding the action key sows while walking')
  }
  await click('空手')
  assert.equal(await page.locator('.dock button.active span').innerText(), '空手')
  // Build mode: a mouse stroke plants a row, the range tool a rectangle on a confirming tap.
  await click('建造')
  await click('植物')
  await click('郁金香')
  const tulips = await crops('tulip')
  if (!mobile) {
    // One row above the walker, whose own row is full of the sprouts just sown.
    await page.mouse.move(viewport.width * 0.36, viewport.height * 0.3)
    await page.mouse.down()
    await page.mouse.move(viewport.width * 0.64, viewport.height * 0.3, { steps: 20 })
    await page.mouse.up()
    assert((await crops('tulip')) - tulips >= 3, 'a stroke plants every free cell it crosses')
  }
  const stroked = await crops('tulip')
  await click('种一片')
  await hit(viewport.width * 0.32, viewport.height * 0.3)
  await hit(viewport.width * 0.48, viewport.height * 0.5)
  assert.match(await page.locator('.build-info').innerText(), /再点一次确认/)
  assert.equal(await crops('tulip'), stroked, 'nothing is planted before the confirming tap')
  await hit(viewport.width * 0.48, viewport.height * 0.5)
  const ranged = await crops('tulip')
  assert(ranged > stroked, 'the confirming tap plants the range')
  await shot('range')
  await click('撤销')
  assert.equal(await crops('tulip'), stroked, 'one undo clears the whole range')
  await click('完成')
  await click('地图')
  await shot('stars')
  const star = (await read()).journal.spots[0]
  await travel(star)
  await click('铲子')
  await page.waitForTimeout(430)
  await tap(page.locator('.act'))
  await click('手账')
  await click('出货')
  await shot('shipping')
  await click('卖出 +58')
  await click('关闭')
  await page.reload()
  await enter(page)
  await btn('建造').waitFor()
  const saved = await read()
  assert.equal(saved.journal.coins, 288)
  assert.equal(saved.journal.book.锦鲤.count, 2)
  assert.equal(saved.journal.today.dig, 1)
  const spots = saved.journal.spots.filter((p) => !p.dug)
  assert(!spots.some((p) => p.x === star.x && p.z === star.z))
  assert.equal(spots.filter((p) => p.prize === '星砂').length, 3)
  assert.equal(spots.filter((p) => p.prize === '琥珀').length, 2)
  assert.deepEqual(saved.journal.known, ['mill', 'bubble'])
  assert.deepEqual(errors, [])
  console.log(
    'Passed',
    tablet ? 'tablet' : mobile ? 'landscape touch' : 'desktop',
    'door, journal, crafting, placing, digging, sale and reload',
  )
} finally {
  await browser.close()
  await server.close()
}
