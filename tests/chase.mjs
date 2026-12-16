import assert from 'node:assert/strict'
import { newsSeen } from './news.mjs'
import { chromium } from 'playwright-core'
import { enter } from './enter.mjs'
import { createServer, preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import { freshWorld, SAVE } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'

const address = { host: '127.0.0.1', port: 5196 }
const dist = process.argv.includes('dist')
const server = dist ? await preview({ preview: address }) : await createServer({ server: { ...address, hmr: false } })
if (!dist) await server.listen()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
await mkdir('.checks', { recursive: true })
const errors = []
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
function seed() {
  const s = { ...freshWorld(), newsSeen }
  s.sound = false
  s.look = defaultLook()
  s.player = { x: 17, z: 27, angle: 0 }
  // Open a flat practice field so movement directions are not clipped by
  // trees, flowers or terraces during the browser run.
  for (let x = 10; x <= 25; x++)
    for (let z = 23; z <= 36; z++) {
      delete s.island.items[x + ',' + z]
      s.island.ground[z * 50 + x] = 'grass'
      if (s.island.heights) s.island.heights[z * 50 + x] = 0
    }
  return s
}
async function open(options) {
  const page = await browser.newPage(options)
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
  await page.addInitScript(
    ([key, state]) => {
      localStorage.setItem(key, JSON.stringify(state))
      window.toy = {
        isSupport: async (id) => ['getAuthorRelation', 'getUserProfile'].includes(id),
        getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: true } }),
        getUserProfile: async () => ({ nickname: '栗子' }),
      }
    },
    [SAVE, seed()],
  )
  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  page.setDefaultTimeout(12000)
  return page
}
async function touchDrag(client, from, to, steps = 16, hold = 0) {
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: from.x, y: from.y, id: 1 }],
  })
  for (let i = 1; i <= steps; i++) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        {
          x: from.x + ((to.x - from.x) * i) / steps,
          y: from.y + ((to.y - from.y) * i) / steps,
          id: 1,
        },
      ],
    })
    await new Promise((r) => setTimeout(r, 16))
  }
  if (hold) await new Promise((r) => setTimeout(r, hold))
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}
try {
  const page = await open({ viewport: { width: 1280, height: 760 } })
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('pomelo-isle-v1')))
  // Save the current player state mid-motion without waiting for autosave.
  const flush = async () => {
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await page.waitForTimeout(120)
  }
  const shot = async (name) => {
    await page.waitForTimeout(320)
    await page.screenshot({ path: '.checks/chase-' + name + '.png' })
  }
  const hold = async (key, ms) => {
    await page.keyboard.down(key)
    await page.waitForTimeout(ms)
    await page.keyboard.up(key)
    await page.waitForTimeout(160)
  }

  await button('建造').waitFor()
  await page.waitForTimeout(700)
  const toggle = page.locator('.view-switch')
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  await toggle.click()
  await page.waitForTimeout(300)
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
  assert.equal((await read()).chase, true)
  const start = await read()
  assert.deepEqual([start.player.x, start.player.z], [17, 27])
  await shot('toggle')

  // W walks along the camera heading (initially +z) without turning.
  await hold('w', 450)
  await flush()
  const walked = await read()
  assert(walked.player.z - start.player.z > 0.8, 'W drives away along the camera heading')
  assert(Math.abs(walked.player.x - start.player.x) < 0.01)
  assert(Math.abs(angleDiff(walked.player.angle, 0)) < 0.05)
  await shot('walk')

  // Drag the mouse right and down: the view turns right and tilts down.
  await page.mouse.move(560, 360)
  await page.mouse.down()
  await page.mouse.move(760, 390, { steps: 20 })
  await page.mouse.up()
  await page.waitForTimeout(200)
  await shot('look')
  await hold('w', 450)
  await flush()
  const looked = await read()
  const turn = Math.atan2(looked.player.x - walked.player.x, looked.player.z - walked.player.z)
  // Facing +z, the camera's screen right is world -x, so turning right
  // decreases the yaw.
  const yaw = -200 * 0.0055
  assert(
    Math.abs(angleDiff(turn, yaw)) < 0.2,
    'W follows the rotated camera heading: ' + turn + ' vs ' + yaw,
  )
  assert(Math.abs(angleDiff(looked.player.angle, turn)) < 0.05)
  await shot('look-walk')

  // D moves to the camera's right without changing the camera heading.
  await hold('d', 320)
  await flush()
  const strafed = await read()
  const side = Math.atan2(strafed.player.x - looked.player.x, strafed.player.z - looked.player.z)
  assert(
    Math.abs(angleDiff(side, yaw - Math.PI / 2)) < 0.22,
    'D strafes right relative to the camera: ' + side,
  )
  await shot('strafe')
  await hold('w', 320)
  await flush()
  const again = await read()
  const forward = Math.atan2(again.player.x - strafed.player.x, again.player.z - strafed.player.z)
  assert(
    Math.abs(angleDiff(forward, yaw)) < 0.22,
    'the camera keeps its heading after strafing and moving: ' + forward,
  )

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
  await page.close()

  // Touch layout: drag the screen to turn the camera, then use the joystick
  // to walk in that new camera direction.
  const touch = await open({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })
  const client = await touch.context().newCDPSession(touch)
  const touchRead = () => touch.evaluate(() => JSON.parse(localStorage.getItem('pomelo-isle-v1')))
  await touch.getByRole('button', { name: '建造', exact: true }).waitFor()
  await touch.waitForTimeout(700)
  await touch.getByRole('button', { name: '追尾视角', exact: true }).tap()
  await touch.waitForTimeout(350)
  assert.equal((await touchRead()).chase, true)
  await touch.screenshot({ path: '.checks/chase-m-toggle.png' })

  const before = await touchRead()
  await touchDrag(client, { x: 300, y: 170 }, { x: 500, y: 200 }, 20)
  await touch.waitForTimeout(250)
  await touch.screenshot({ path: '.checks/chase-m-look.png' })

  const pad = await touch.locator('.stick').boundingBox()
  assert(pad, 'touch joystick is visible')
  const cx = pad.x + pad.width / 2,
    cy = pad.y + pad.height / 2
  const touchYaw = -200 * 0.0055
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 2 }] })
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: cx, y: cy - pad.height * 0.36, id: 2 }],
  })
  await touch.waitForTimeout(700)
  await touch.screenshot({ path: '.checks/chase-m-walk.png' })
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await touch.waitForTimeout(200)
  await touch.evaluate(() => window.dispatchEvent(new Event('blur')))
  await touch.waitForTimeout(150)
  const moved = await touchRead()
  const dx = moved.player.x - before.player.x,
    dz = moved.player.z - before.player.z
  const heading = Math.atan2(dx, dz)
  assert(Math.hypot(dx, dz) > 0.8, 'the joystick moves the character')
  assert(
    Math.abs(angleDiff(heading, touchYaw)) < 0.25,
    'the joystick moves along the dragged camera heading: ' + heading + ' vs ' + touchYaw,
  )
  assert(Math.abs(angleDiff(moved.player.angle, heading)) < 0.06)
  await touch.close()

  assert.deepEqual(errors, [])
  console.log('chase ok')
} finally {
  await browser.close()
  await server.close()
}
