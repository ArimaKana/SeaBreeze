import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { enter } from './enter.mjs'
import { closeNews } from './news.mjs'
import { CHEAT_QUERY } from '../src/game/backdoor.js'

const devServer = await createServer({ server: { host: '127.0.0.1', port: 5198 } })
await devServer.listen()
const devUrl = devServer.resolvedUrls.local[0]

const previewServer = await preview({ preview: { host: '127.0.0.1', port: 5199 } })
const previewUrl = previewServer.resolvedUrls.local[0]

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })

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
  // 1. Production build dist/ must not include backdoor code or strings at all.
  const assetFiles = await readdir('dist/assets')
  const jsFiles = assetFiles.filter((name) => name.endsWith('.js'))
  assert(jsFiles.length > 0, 'dist/assets contains built js bundles')
  assert(!jsFiles.some((name) => /backdoor/i.test(name)), 'no backdoor chunk emitted in dist/assets')
  for (const name of jsFiles) {
    const code = await readFile(join('dist/assets', name), 'utf8')
    for (const marker of ['cheat=1', 'unlockAllContent', 'backdoorUnlocked', '已解锁全部内容']) {
      assert(!code.includes(marker), `dist/assets/${name} must not contain ${marker}`)
    }
  }

  // 2. Production preview ignores ?cheat=1 completely (stays locked).
  {
    const { context, page, errors } = await openContext()
    const btn = (name) => page.getByRole('button', { name, exact: true }).first()
    await page.goto(`${previewUrl}?${CHEAT_QUERY}`)
    await enter(page)
    await btn('出发上岛').waitFor()
    assert((await page.locator('.selection .lock-badge').count()) > 0, 'prod preview ignores ?cheat=1')
    assert.deepEqual(errors, [])
    await context.close()
  }

  // 3. Dev server ?cheat=1 unlocks face creator, house+loft, codex, crafts, companions, visitors & tea recipes.
  {
    const { context, page, errors } = await openContext()
    const btn = (name) => page.getByRole('button', { name, exact: true }).first()

    await page.goto(`${devUrl}?${CHEAT_QUERY}`)
    await enter(page)
    await btn('出发上岛').waitFor()
    assert.equal(await page.locator('.selection .lock-badge').count(), 0, 'dev creator has no locks')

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

    // Reload WITHOUT ?cheat=1 in dev: unlocked save stays unlocked.
    await page.goto(devUrl)
    await enter(page)
    await btn('设置').waitFor()
    await btn('设置').click()
    await page.getByRole('button', { name: '重新捏脸', exact: true }).click()
    await btn('保存造型').waitFor()
    assert.equal(await page.locator('.selection .lock-badge').count(), 0, 'dev reload keeps creator unlocked')

    assert.deepEqual(errors, [])
    await context.close()
  }

  // 4. Normal dev URL stays locked, and appending #cheat=1 live unlocks via hashchange.
  {
    const { context, page, errors } = await openContext()
    const btn = (name) => page.getByRole('button', { name, exact: true }).first()

    await page.goto(devUrl)
    await enter(page)
    await btn('出发上岛').waitFor()
    assert((await page.locator('.selection .lock-badge').count()) > 0, 'normal dev URL stays locked')

    await page.evaluate((q) => {
      window.location.hash = '#' + q
    }, CHEAT_QUERY)
    await page.waitForFunction(() => document.querySelectorAll('.selection .lock-badge').length === 0)
    assert.equal(await page.locator('.selection .lock-badge').count(), 0, 'live hashchange unlocks in dev')

    assert.deepEqual(errors, [])
    await context.close()
  }

  console.log('backdoor dev-only e2e & dist exclusion ok')
} finally {
  await browser.close()
  await devServer.close()
  previewServer.httpServer.close()
}
