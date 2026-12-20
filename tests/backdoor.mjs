import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { enter } from './enter.mjs'
import { closeNews } from './news.mjs'
import { BACKDOOR_SUFFIX } from '../src/game/backdoor.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 5199 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const baseUrl = server.resolvedUrls.local[0]

async function openContext() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 740 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error('pageerror:', e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error('console.error:', m.text().slice(0, 350))
    }
  })
  page.setDefaultTimeout(18000)
  return { context, page, errors }
}

try {
  // 1. Hash suffix unlocks face creator, house+loft, journal codex, crafts, companions & tea recipes.
  {
    const { context, page, errors } = await openContext()
    const btn = (name) => page.getByRole('button', { name, exact: true }).first()

    await page.goto(`${baseUrl}#${BACKDOOR_SUFFIX}`)
    await enter(page)
    await btn('出发上岛').waitFor()
    assert.equal(await page.locator('.selection .lock-badge').count(), 0, 'creator has no locks')

    await btn('双马尾').click()
    assert.equal(await btn('双马尾').getAttribute('aria-pressed'), 'true')
    await btn('随机造型').click()
    assert.equal(await page.getByRole('dialog', { name: '关注 UP 主解锁所有捏脸部件' }).count(), 0)
    await btn('双马尾').click()
    await btn('出发上岛').click()

    await page.getByRole('button', { name: '手账', exact: true }).waitFor()
    const newsBtn = page.getByRole('button', { name: '知道了，去岛上看看' })
    if (await newsBtn.isVisible().catch(() => false)) await closeNews(page)

    // House max level + 2nd floor loft.
    await btn('房屋').click()
    const homeDialog = page.getByRole('dialog', { name: '我的房屋' })
    await homeDialog.waitFor()
    const homeText = await homeDialog.innerText()
    assert.match(homeText, /晴空双层宅邸 · 6 \/ 6/)
    assert.match(homeText, /二楼 20 × 16/)
    assert.match(homeText, /已达最大面积/)
    await btn('关闭').click()

    // Journal: coins, 29/29 codex, 15x5 hearts, 30/30 tastes, 22/22 recipes, 12 crafts placeable.
    await btn('手账').click()
    const journalDialog = page.getByRole('dialog', { name: '小岛手账' })
    await journalDialog.waitFor()
    const jBtn = (name) => journalDialog.getByRole('button', { name, exact: true }).first()
    assert.match(await journalDialog.locator('.balance').innerText(), /99999 柚币/)

    await jBtn('图鉴').click()
    assert.match(await journalDialog.innerText(), /已发现 29 \/ 29 种/)

    await jBtn('伙伴').click()
    assert.equal(await journalDialog.locator('.hearts svg.on').count(), 75)

    await jBtn('茶会').click()
    const teaText = await journalDialog.innerText()
    assert.match(teaText, /发现 30 \/ 30 个口味/)
    assert.match(teaText, /掌握 22 \/ 22 个配方/)

    await jBtn('手作').click()
    assert.equal(await journalDialog.getByRole('button', { name: '摆放', exact: true }).count(), 12)
    assert.equal(await journalDialog.getByRole('button', { name: '制作', exact: true }).count(), 0)
    await jBtn('关闭').click()

    // Visitors panel shows all 12 visitors met.
    await page.getByRole('button', { name: '访客', exact: true }).click()
    const visitorsDialog = page.getByRole('dialog', { name: '海岛访客' })
    await visitorsDialog.waitFor()
    assert.match(await visitorsDialog.innerText(), /12 \/ 12 位/)
    await visitorsDialog.getByRole('button', { name: '关闭', exact: true }).click()

    // Settings shows 重新捏脸 (unlocked).
    await btn('设置').click()
    await page.getByRole('button', { name: '重新捏脸', exact: true }).waitFor()
    await btn('关闭').click()

    // Reload WITHOUT the suffix: unlocked save stays unlocked.
    await page.goto(baseUrl)
    await enter(page)
    await btn('设置').waitFor()
    await btn('设置').click()
    await page.getByRole('button', { name: '重新捏脸', exact: true }).click()
    await btn('保存造型').waitFor()
    assert.equal(await page.locator('.selection .lock-badge').count(), 0, 'reload keeps creator unlocked')

    assert.deepEqual(errors, [])
    await context.close()
  }

  // 2. Normal URL stays locked, and appending #seabreeze-unlock live unlocks via hashchange.
  {
    const { context, page, errors } = await openContext()
    const btn = (name) => page.getByRole('button', { name, exact: true }).first()

    await page.goto(baseUrl)
    await enter(page)
    await btn('出发上岛').waitFor()
    assert((await page.locator('.selection .lock-badge').count()) > 0, 'normal URL stays locked')

    await page.evaluate((suffix) => {
      window.location.hash = '#' + suffix
    }, BACKDOOR_SUFFIX)
    await page.waitForFunction(() => document.querySelectorAll('.selection .lock-badge').length === 0)
    assert.equal(await page.locator('.selection .lock-badge').count(), 0, 'live hashchange unlocks creator')

    assert.deepEqual(errors, [])
    await context.close()
  }

  // 3. Query suffix (?seabreeze-unlock) and pathname suffix (/seabreeze-unlock) also work on dist preview.
  for (const url of [`${baseUrl}?${BACKDOOR_SUFFIX}`, `${baseUrl}${BACKDOOR_SUFFIX}`]) {
    const { context, page, errors } = await openContext()
    const btn = (name) => page.getByRole('button', { name, exact: true }).first()
    await page.goto(url)
    await enter(page)
    await btn('出发上岛').waitFor()
    assert.equal(await page.locator('.selection .lock-badge').count(), 0, `unlocked via ${url}`)
    assert.deepEqual(errors, [])
    await context.close()
  }

  console.log('backdoor e2e ok')
} finally {
  await browser.close()
  server.httpServer.close()
}
