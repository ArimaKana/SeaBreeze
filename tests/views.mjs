import assert from 'node:assert/strict'
import { closeNews } from './news.mjs'
import { chromium } from 'playwright-core'
import { enter } from './enter.mjs'
import { createServer, preview } from 'vite'
import { mkdir } from 'node:fs/promises'
const address = { host: '127.0.0.1', port: 5191 }
const dist = process.argv.includes('dist')
const server = dist
  ? await preview({ preview: address })
  : await createServer({ server: { ...address, hmr: false } })
if (!dist) await server.listen()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const prefix = process.argv[2] || 'review'
await mkdir('.checks', { recursive: true })
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 760 },
    deviceScaleFactor: process.argv.includes('retina') ? 2 : 1,
  })
  let messages = 0
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    if (messages++ < 5) console.log(e.stack)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    if (messages++ < 12 && (m.type() === 'error' || m.type() === 'warning')) console.log(m.text().slice(0, 400))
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
  const shot = async (n, clip) => {
    await page.waitForTimeout(520)
    await page.screenshot({ path: '.checks/' + prefix + '-' + n + '.png', clip })
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('pomelo-isle-v1')))
  const crop = { x: 180, y: 80, width: 420, height: 550 }
  await button('出发上岛').waitFor()
  await shot('front', crop)
  const styles = ['清爽短发', '蓬松短发', '双马尾', '高马尾', '丸子头', '小卷毛', '中分长发', '齐刘海']
  if (process.argv.includes('wardrobe')) {
    await button('换装').click()
    await button('装饰').click()
    await button('奶油软帽').click()
    await button('捏脸').click()
    for (const style of [...styles, '侧分双辫']) {
      await button(style).click()
      await shot('cap-' + style, crop)
    }
    await button('换装').click()
    await button('装饰').click()
    await button('无装饰').click()
    await shot('no-hat', crop)
    await button('圆眼镜').click()
    await shot('glasses', crop)
    await button('奶油软帽').click()
    await button('套装').click()
    for (const set of [
      '柚子果园',
      '海风水手',
      '莓果兔兔',
      '森林远足',
      '蓝白浪花',
      '雨后小蛙',
      '葡萄汽水',
      '秋日野餐',
      '咖啡时光',
    ]) {
      await button(set).click()
      await shot(set, crop)
    }
    await button('捏脸').click()
  }
  for (const n of ['side', 'back']) {
    await button('向右转').click()
    await shot(n === 'side' ? 'angle' : 'rear-angle', crop)
    await button('向右转').click()
    await shot(n, crop)
    if (n === 'side' && process.argv.includes('hair')) {
      for (const name of [...styles, '侧分双辫']) {
        await button(name).click()
        await shot(name, crop)
      }
    }
  }
  await button('出发上岛').click()
  await closeNews(page)
  await button('建造').waitFor()
  await shot('island')
  await page.keyboard.down('d')
  await shot('walk', { x: 480, y: 245, width: 355, height: 315 })
  await page.keyboard.up('d')
  await button('地图').click()
  await button('回到家门口').click()
  await page.keyboard.down('w')
  await page.waitForTimeout(1150)
  await page.keyboard.up('w')
  await shot('door')
  const s = await read()
  assert(s.inside, 'Walking into the doorway should enter the house')
  assert.deepEqual(errors, [])
  console.log('Door via walking', s.inside, s.player)
} finally {
  await browser.close()
  await server.close()
}
