import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { enter } from './enter.mjs'
import { closeNews } from './news.mjs'

const server = await createServer({ server: { host: '127.0.0.1', port: 5197 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
await mkdir('.checks', { recursive: true })
const errors = []

try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  page.on('pageerror', (e) => {
    console.error(e.stack)
    errors.push(e.message)
  })
  await page.addInitScript(() => {
    window.toy = {
      isSupport: async (id) => ['getAuthorRelation', 'getUserProfile'].includes(id),
      getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: true } }),
      getUserProfile: async () => ({ nickname: '栗子' }),
    }
  })

  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  page.setDefaultTimeout(12000)
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = (name) => button(name).click()
  const shot = async (name) => {
    await page.waitForTimeout(450)
    await page.screenshot({ path: `.checks/feat-${name}.png`, timeout: 20000 })
  }

  // ── 1. Four-season outfits & upgraded wardrobe interaction ──
  await button('出发上岛').waitFor()
  await click('换装')
  await click('冬')
  await click('暖雪绒绒')
  assert.equal(await button('暖雪绒绒').getAttribute('aria-pressed'), 'true')
  await click('装饰')
  await click('绒球毛帽')
  await shot('wardrobe-winter')

  await click('套装')
  await click('春')
  await click('樱风踏青')
  await click('收藏')
  await page.getByRole('button', { name: '收藏为搭配 1', exact: true }).click()
  await click('夏')
  await click('盛夏海滩')
  await click('撤销试穿')
  await click('秋')
  await click('枫叶茶会')
  await click('装饰')
  await click('秋日贝雷')
  await click('套装')
  await click('春')
  await click('樱风踏青')
  await click('装饰')
  await click('樱花发夹')
  await shot('wardrobe-spring')
  await click('出发上岛')
  await closeNews(page)
  await button('背包').waitFor()

  // ── 2. Weather system (panel, forecast, breeze/petals, rain, snow) ──
  await click('天气')
  await page.getByRole('dialog', { name: '小岛天气' }).waitFor()
  await click('落樱')
  await shot('weather-panel')
  await click('关闭')
  await page.waitForTimeout(700)
  await shot('weather-petals')

  await click('天气')
  await click('小雨')
  await click('关闭')
  await page.waitForTimeout(700)
  await shot('weather-rain')

  await click('天气')
  await click('飘雪')
  await click('关闭')
  await page.waitForTimeout(700)
  await shot('weather-snow')

  await click('天气')
  await click('晴朗')
  await click('关闭')
  await page.waitForTimeout(600)

  // ── 3. Beach footprints orientation (walk along southern beach) ──
  await click('地图')
  const map = page.locator('.map.large canvas')
  await page.waitForTimeout(240)
  const bounds = await map.boundingBox()
  // Teleport onto the southern sandy beach (x=22, z=48)
  await map.click({ position: { x: (bounds.width * (22 + 4.5)) / 58, y: (bounds.height * (48 + 4.5)) / 58 } })
  await page.waitForTimeout(350)
  await page.keyboard.down('d')
  await page.waitForTimeout(900)
  await page.keyboard.up('d')
  await page.waitForTimeout(150)
  // Zoom in to inspect footprints closely
  await click('设置')
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: '放大', exact: true }).click()
  await click('关闭')
  await page.keyboard.down('a')
  await page.waitForTimeout(700)
  await page.keyboard.up('a')
  await shot('beach-footprints')

  // ── 4. Camera photo mode, filter, frame, shutter capture & album ──
  await page.keyboard.press('p')
  await button('退出相机').waitFor()
  await page.getByRole('button', { name: '特写', exact: true }).click()
  await page.getByRole('button', { name: '动作', exact: true }).click()
  await page.getByRole('button', { name: '招手', exact: true }).click()
  await page.getByRole('button', { name: '滤镜', exact: true }).click()
  await page.getByRole('button', { name: '暖阳', exact: true }).click()
  await page.getByRole('button', { name: '画框', exact: true }).click()
  await page.getByRole('button', { name: '拍立得', exact: true }).click()
  await page.waitForTimeout(500)
  await shot('camera-mode')

  await page.getByRole('button', { name: '拍照', exact: true }).click()
  await page.waitForTimeout(600)

  // Verify the saved photo in localStorage is a real non-empty image!
  const album = await page.evaluate(() => JSON.parse(localStorage.getItem('pomelo-isle-album-v1') || '[]'))
  assert.equal(album.length, 1, 'should save snapped photo to album')
  assert(album[0].dataUrl.startsWith('data:image/'), 'photo must be an encoded image dataUrl')
  assert(album[0].dataUrl.length > 5000, 'photo must contain real rendered pixels, not blank canvas')
  const base64 = album[0].dataUrl.split(',')[1]
  const ext = album[0].dataUrl.startsWith('data:image/webp') ? 'webp' : 'jpg'
  await writeFile(`.checks/feat-captured-photo.${ext}`, Buffer.from(base64, 'base64'))

  // Open Album from Camera HUD and inspect
  await button('打开相册').click()
  await page.getByRole('dialog', { name: '我的相册' }).waitFor()
  await shot('album')
  await click('关闭')
  await page.keyboard.press('Escape')
  await button('背包').waitFor()

  if (errors.length) throw new Error(errors.join('; '))
  console.log('All feature e2e checks passed! Captured photo bytes:', album[0].dataUrl.length)
} finally {
  await browser.close()
  await server.close()
}
