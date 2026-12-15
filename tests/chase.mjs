import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'
import { mkdir } from 'node:fs/promises'

const address = { host: '127.0.0.1', port: 5196 }
const dist = process.argv.includes('dist')
const server = dist ? await preview({ preview: address }) : await createServer({ server: { ...address, hmr: false } })
if (!dist) await server.listen()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
await mkdir('.checks', { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 300))
    }
  })
  await page.addInitScript(() => {
    window.toy = {
      isSupport: async (id) => ['getAuthorRelation', 'getUserProfile'].includes(id),
      getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: true } }),
      getUserProfile: async () => ({ nickname: '栗子' }),
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  page.setDefaultTimeout(12000)
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('pomelo-isle-v1')))
  // Turning in place does not move the player, so force the same save the
  // game runs on blur before reading the stored state.
  const flush = async () => {
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await page.waitForTimeout(120)
  }
  const shot = async (name) => {
    await page.waitForTimeout(420)
    await page.screenshot({ path: '.checks/chase-' + name + '.png' })
  }
  const hold = async (key, ms) => {
    await page.keyboard.down(key)
    await page.waitForTimeout(ms)
    await page.keyboard.up(key)
    await page.waitForTimeout(160)
  }

  await button('出发上岛').click()
  await button('建造').waitFor()
  await page.waitForTimeout(900)
  const toggle = page.locator('.view-switch')
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  await toggle.click()
  await page.waitForTimeout(300)
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
  assert.equal((await read()).chase, true)
  const start = await read()
  await shot('toggle')

  await hold('w', 650)
  await flush()
  const walked = await read()
  const moved = Math.hypot(walked.player.x - start.player.x, walked.player.z - start.player.z)
  assert(moved > 0.8, 'W drives the character forward')
  assert(Math.abs(walked.player.angle - start.player.angle) < 0.05, 'W keeps the heading')
  await shot('walk')

  await hold('d', 420)
  await flush()
  const turned = await read()
  assert(Math.abs(turned.player.angle - walked.player.angle) > 0.6, 'D turns the heading')
  await hold('s', 420)
  await flush()
  const backed = await read()
  assert(Math.abs(backed.player.angle - turned.player.angle) < 0.05, 'S backs up without turning')
  assert(
    Math.hypot(backed.player.x - turned.player.x, backed.player.z - turned.player.z) > 0.4,
    'S walks backwards',
  )
  await shot('back')

  await page.keyboard.press('v')
  await page.waitForTimeout(300)
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  assert.equal((await read()).chase, false)
  await page.keyboard.press('v')
  await page.waitForTimeout(300)
  assert.equal((await read()).chase, true)

  await button('地图').click()
  await button('回到家门口').click()
  await page.waitForTimeout(650)
  let state = await read()
  assert.equal(state.inside, false)
  assert.equal(state.chase, true)
  await shot('home')

  await page.keyboard.press('e')
  await page.waitForTimeout(1100)
  state = await read()
  assert.equal(state.inside, true, 'E enters the cottage at the door')
  assert.equal(await page.locator('.view-switch').count(), 0, 'chase button hides indoors')
  await shot('inside')

  await page.keyboard.press('e')
  await page.waitForTimeout(1100)
  state = await read()
  assert.equal(state.inside, false, 'E leaves the cottage')
  assert.equal(state.chase, true)
  assert.equal(await page.locator('.view-switch').count(), 1)
  await shot('exit')

  await page.keyboard.press('b')
  await page.waitForTimeout(650)
  assert.equal(await page.locator('.view-switch').count(), 0, 'chase button hides while building')
  await shot('build')
  await page.keyboard.press('b')
  await page.waitForTimeout(520)
  assert.equal(await page.locator('.view-switch').count(), 1)
  assert.equal(await page.locator('.view-switch').getAttribute('aria-pressed'), 'true')
  await shot('build-back')

  assert.deepEqual(errors, [])
  console.log('chase ok')
} finally {
  await browser.close()
  await server.close()
}
