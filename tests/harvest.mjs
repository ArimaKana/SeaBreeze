import { chromium } from 'playwright-core'
import { enter } from './enter.mjs'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { freshWorld, put, SAVE } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'
import { createJournal } from '../src/game/journal.js'
import { CROP_IDS, sprout } from '../src/game/farm.js'
import { NEWS } from '../src/game/news.js'
import { TREATS, TOPICS, TEA_IDS, TREAT_IDS } from '../src/game/tea.js'

// The release notes, a season on the farm, the recycling bin and a whole tea
// party, played through the built page. Run `npm run build` first.
const server = await preview({ preview: { host: '127.0.0.1', port: 5196 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const mobile = process.argv.includes('mobile')
const viewport = mobile ? { width: 844, height: 390 } : { width: 1280, height: 760 }
const errors = []
try {
  await mkdir('.checks', { recursive: true })
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => {
    console.error(e.stack)
    errors.push(e.message)
  })
  const s = { ...freshWorld(), look: defaultLook(), sound: false, zoom: 1.2, player: { x: 12, z: 24, angle: 0 } }
  for (let x = 3; x <= 21; x++)
    for (let z = 15; z <= 33; z++) {
      delete s.island.items[x + ',' + z]
      s.island.ground[z * 50 + x] = x < 8 || x > 16 || z < 21 ? 'grass' : 'dirt'
      s.island.heights[z * 50 + x] = 0
    }
  s.house = { ...s.house, x: 30, z: 21 }
  // A ripe row, a growing row, and a row left empty for sowing.
  CROP_IDS.forEach((id, i) => {
    put(s.island, id, 8 + i, 23)
    put(s.island, id, 8 + i, 25, 0, sprout(id, 'dirt', '春', Date.now() - i * 4000))
  })
  put(s.island, 'recycler', 14, 28)
  put(s.island, 'teaTable', 10, 18)
  put(s.island, 'teaStove', 8, 18)
  for (const [x, z] of [
    [10, 17],
    [11, 17],
    [10, 19],
    [11, 19],
  ])
    put(s.island, 'cushion', x, z)
  const names = ['strawberryCake', 'applePie', 'carrotCake']
  s.bag = { 堆肥: 2, 木材: 12, 南瓜: 5, 雏菊: 6, 苹果: 6, 胡萝卜: 6, 小麦: 12, 蜂蜜: 6, 草莓: 6 }
  s.bag = { ...s.bag, 雏菊清茶: 1, ...Object.fromEntries(names.map((id) => [TREATS[id].name, 1])) }
  createJournal(s, () => {})
  Object.assign(s.journal.friends, { 'cat-orange': 2, 'dog-shiba': 2, 'rabbit-white': 1, 'bird-blue': 1 })
  await page.addInitScript(
    ([key, state]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(state))
    },
    [SAVE, s],
  )
  const shot = async (name, wait = 350) => {
    await page.waitForTimeout(wait)
    await page.screenshot({ path: '.checks/harvest-' + (mobile ? 'touch-' : '') + name + '.png' })
  }
  const btn = (name, exact = true) => page.getByRole('button', { name, exact }).first()
  const tap = (el) => (mobile ? el.tap() : el.click())
  const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE)
  const dialog = (name) => page.getByRole('dialog', { name })

  // ── Release notes: once per announcement, then only from the settings ──
  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  await dialog('更新公告').waitFor()
  assert.deepEqual((await read()).newsSeen, [NEWS[0].version])
  const versions = await dialog('更新公告').locator('h3 b').allTextContents()
  assert.equal(versions.at(-1), NEWS[0].since ?? NEWS[0].version)
  assert.deepEqual(versions, NEWS.slice(0, versions.length).map((n) => n.version))
  assert.equal(await dialog('更新公告').locator('details:not([open])').count(), NEWS.length - versions.length)
  await shot('news')
  await page.reload()
  await enter(page)
  await btn('手账').waitFor()
  await page.waitForTimeout(600)
  assert.equal(await dialog('更新公告').count(), 0, 'the announcement does not come back')
  await tap(btn('设置'))
  await tap(btn('更新公告'))
  await tap(btn('知道了，去岛上看看'))
  await dialog('更新公告').waitFor({ state: 'detached' })
  await shot('field')

  // ── Harvest the row above by holding the action key ──
  if (!mobile) {
    // Turn to the row, then walk along it with the key held down.
    await page.keyboard.press('1')
    await page.keyboard.down('w')
    await page.waitForTimeout(160)
    await page.keyboard.up('w')
    await page.keyboard.down('e')
    await page.keyboard.down('a')
    await page.waitForTimeout(1300)
    await page.keyboard.up('a')
    await page.keyboard.up('e')
    await page.waitForTimeout(2300)
    const grown = (await read()).journal.farm || {}
    console.log('harvested', grown)
    assert(Object.keys(grown).length >= 2, 'holding the action key harvests along the row')
    await shot('harvested', 100)
  }
  await tap(btn('背包'))
  await tap(btn('幼苗'))
  await shot('seeds')
  assert.equal(await page.locator('.seeds.crops button').count(), CROP_IDS.length)
  await tap(btn('草莓'))
  await page.waitForTimeout(250)
  await shot('sowing')

  // ── Recycling bin ──
  await tap(btn('地图'))
  const map = page.locator('.map.large canvas')
  const size = await map.boundingBox()
  await map.click({ position: { x: ((14 + 4.5) * size.width) / 58, y: ((29.4 + 4.5) * size.height) / 58 } })
  await page.waitForTimeout(700)
  if (!mobile) {
    await page.keyboard.press('1')
    await page.keyboard.press('w')
    await page.waitForTimeout(300)
    await page.keyboard.press('e')
  } else {
    const hand = page.locator('.dock button').first()
    await hand.tap()
    const pad = await page.locator('.stick').boundingBox()
    await page.mouse.move(pad.x + pad.width / 2, pad.y + pad.height / 2)
    await page.mouse.down()
    await page.mouse.move(pad.x + pad.width / 2, pad.y + pad.height * 0.1)
    await page.waitForTimeout(120)
    await page.mouse.up()
    await page.locator('.act').tap()
  }
  await dialog('回收箱').waitFor()
  await shot('bin-empty')
  await tap(btn('放入全部农产', false))
  await shot('bin')
  const before = (await read()).journal.coins || 0
  await tap(btn('开始回收', false))
  await shot('bin-done')
  const after = await read()
  assert(after.journal.coins > before, 'recycling pays coins')
  assert(after.bag['堆肥'] > 2, 'produce leaves compost')
  await page.keyboard.press('Escape')

  // ── Tea party, answered from what the guests say ──
  await tap(btn('茶会'))
  await dialog('海风茶话会').waitFor()
  await shot('tea-seats')
  await tap(page.locator('.tabs button', { hasText: '煮茶' }))
  assert.equal(await page.locator('.recipe').count(), TEA_IDS.length)
  await tap(page.locator('.recipe', { hasText: '雏菊清茶' }).getByRole('button', { name: '摆上桌' }))
  await tap(page.locator('.tabs button', { hasText: '烘焙' }))
  assert.equal(await page.locator('.recipe').count(), TREAT_IDS.length)
  for (const id of names)
    await tap(page.locator('.recipe', { hasText: TREATS[id].name }).getByRole('button', { name: '摆上桌' }))
  await shot('tea-bake')
  await tap(page.locator('.tabs button', { hasText: '邀请' }))
  for (const g of await page.locator('.guest:not([disabled])').all()) await tap(g)
  await tap(page.locator('.tabs button', { hasText: '茶席' }))
  await shot('tea-ready')
  await tap(btn('开始茶会'))
  const taken = new Set()
  const once = async (name, wait) => {
    if (taken.has(name)) return
    taken.add(name)
    await shot(name, wait)
  }
  const result = dialog('茶会结算')
  let cups = 0,
    plates = 0,
    chats = 0
  for (const start = Date.now(); Date.now() - start < 110000 && !(await result.count()); ) {
    if (await page.locator('.toasting').count()) {
      await once('tea-cheer', 60)
      await page.locator('.toasting').click({ timeout: 2000, force: true }).catch(() => {})
      await once('tea-cheers', 200)
    }
    const mark = page.locator('.mark:not(.done):visible').first()
    if (!(await mark.count())) {
      await page.waitForTimeout(120)
      continue
    }
    await mark.click({ timeout: 1500, force: true }).catch(() => {})
    const pour = page.locator('.pick-bar.pour')
    if (await pour.count()) {
      // Watch the cup rather than the clock, like a player would.
      await page
        .waitForFunction(() => {
          const tea = document.querySelector('.pour .cup em')
          return !tea || new DOMMatrix(getComputedStyle(tea).transform).a > 0.64
        })
        .catch(() => {})
      if (!taken.has('tea-pour')) await once('tea-pour', 0)
      else await pour.dispatchEvent('pointerdown')
      cups++
    } else if (await page.locator('.pick-bar').count()) {
      const ask = await page.locator('.pick-bar > b').textContent()
      if (ask.includes('聊聊天')) {
        await once('tea-chat', 60)
        await page.locator('.pick-list button', { hasText: Object.values(TOPICS)[chats++ % 4] }).click({ timeout: 1500 }).catch(() => {})
      } else {
        await once('tea-treat', 60)
        const right = names.find((id) => ask.includes(TREATS[id].note))
        assert(right, 'the request describes one of the treats on the table: ' + ask)
        await page.locator('.pick-list button', { hasText: TREATS[right].name }).click({ timeout: 1500 }).catch(() => {})
        plates++
      }
      await once('tea-pops', 150)
    }
  }
  await result.waitFor()
  await shot('tea-result', 700)
  const end = await read()
  console.log({ cups, plates, chats, stats: await page.locator('.feats').textContent(), heat: await page.locator('.tier p').first().textContent() })
  assert(cups && plates && chats, 'every kind of wish came up')
  assert(end.journal.tea.history?.length || end.journal.tea.memories?.length || end.journal.total, 'the party is recorded')
  await tap(btn('收下回忆', false))
  await page.waitForTimeout(400)
  await shot('after')
  assert.deepEqual(errors, [])
  console.log('harvest ok', mobile ? 'mobile' : 'desktop')
} finally {
  await browser.close()
  await server.close()
}
