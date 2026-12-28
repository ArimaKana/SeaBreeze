import { chromium } from 'playwright-core'
import { enter } from './enter.mjs'
import { createServer, preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { closeNews } from './news.mjs'
import pkg from '../package.json' with { type: 'json' }
const dist = process.argv.includes('dist')
const address = { host: '127.0.0.1', port: 5195 }
const server = dist ? await preview({ preview: address }) : await createServer({ server: address })
if (!dist) await server.listen()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
await mkdir('.checks', { recursive: true })
const errors = []
try {
  const tablet = process.argv.includes('tablet'),
    mobile = process.argv.includes('mobile') || tablet
  const page = await browser.newPage({
    viewport: tablet
      ? { width: 1024, height: 768 }
      : mobile
        ? { width: 844, height: 390 }
        : { width: 1366, height: 768 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  page.on('console', (m) => {
    if (['error', 'warning', 'log'].includes(m.type())) console.log(m.text().slice(0, 450))
  })
  page.on('pageerror', (e) => {
    console.log(e.stack)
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
  const shot = async (name) => {
    await page.waitForTimeout(300)
    await page.screenshot({
      path: '.checks/' + (tablet ? 'pad-' : mobile ? 'm-' : '') + name + '.png',
      timeout: 20000,
    })
  }
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const click = async (name) => (mobile ? button(name).tap() : button(name).click())
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('pomelo-isle-v1')))
  const checkTopRight = (box) => {
    const { width } = page.viewportSize()
    const inset = width - (box.x + box.width)
    // The share/close control covers the last 370 px of the 2750 px wide phone screenshot.
    if (mobile) assert(inset >= Math.max(112, (width * 370) / 2750) + 8, 'Keep clear of the system controls')
    else assert(inset <= width * 0.04, 'Keep desktop controls near the right edge')
  }
  const checkHud = async (belowClock) => {
    const clock = await page.locator('.time-badge').boundingBox()
    const lower = await page.locator(belowClock).boundingBox()
    const menu = await page.locator('.quick').boundingBox()
    assert(lower.y - (clock.y + clock.height) >= 8, 'Keep a visible gap below the clock')
    assert(menu.x >= clock.x + clock.width + 8, 'Keep shortcuts clear of the clock')
    checkTopRight(menu)
  }
  await button('出发上岛').waitFor()
  assert.equal(await page.title(), '海风茶话会')
  assert.equal(await page.locator('.brand b').innerText(), await page.title())
  const version = page.locator('.game-version')
  assert.equal(await version.innerText(), pkg.version)
  await shot('start')
  await click('双马尾')
  await click('眼睛')
  await click('杏眼')
  assert.equal(await button('装饰').count(), 0)
  await click('换装')
  await click('装饰')
  await click('草帽')
  assert.equal(await button('肤色1').count(), 0)
  assert.equal(await page.getByRole('textbox').count(), 0)
  assert.equal(await page.locator('.islander').innerText(), '栗子')
  await shot('look')
  await click('套装')
  for (const name of ['蜜桃千层', '青瓷花信', '星夜舞会', '红茶学院', '向阳花田', '樱桃苏打']) {
    await click(name)
    assert.equal(await button(name).getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('.paint-title').innerText(), name)
  }
  await click('海风水手')
  await shot('outfits')
  await click('捏脸')
  assert.equal(await button('双马尾').getAttribute('aria-pressed'), 'true')
  await page.getByText('出发上岛').click({ timeout: 12000 })
  await closeNews(page)
  await button('背包').waitFor()
  assert.equal(await page.locator('canvas.world').getAttribute('aria-label'), '3D 海岛场景')
  assert(await version.isVisible())
  assert.equal((await read()).look.hair, 'twintails')
  assert.equal((await read()).name, undefined)
  assert.equal((await read()).look.top, 'sailor')
  await checkHud('.minimap')
  if (mobile && !tablet) {
    const viewport = page.viewportSize()
    for (const [width, height] of [
      [825, 378],
      [568, 320],
      [480, 320],
    ]) {
      await page.setViewportSize({ width, height })
      await checkHud('.minimap')
    }
    await page.setViewportSize(viewport)
  }
  await shot('game')
  if (mobile) await click('换装')
  else await page.keyboard.press('c')
  await click('青瓷花信')
  await click('下装')
  await click('星轨礼裙')
  await click('下装颜色13')
  await click('套装')
  assert.equal(await page.locator('.paint-title').innerText(), '自由搭配')
  await click('保存穿搭')
  await button('建造').waitFor()
  const custom = (await read()).look
  assert.deepEqual([custom.top, custom.bottom, custom.bottomColor, custom.shoes], ['wrap', 'gala', '#ffbf36', 'flats'])
  await click('换装')
  await click('莓果兔兔')
  await click('上装')
  await click('上装颜色8')
  await shot('tops')
  await click('下装')
  await click('长裤')
  await shot('bottoms')
  await click('鞋子')
  await click('雨靴')
  await click('背包')
  await click('青蛙包')
  await click('背包颜色7')
  await shot('backpack')
  await click('装饰')
  assert.equal(await button('草帽').getAttribute('aria-pressed'), 'true')
  await click('保存穿搭')
  await button('建造').waitFor()
  const outfit = (await read()).look
  assert.deepEqual(
    [outfit.top, outfit.topColor, outfit.bottom, outfit.shoes, outfit.bag, outfit.bagColor],
    ['hoodie', '#42b197', 'pants', 'boots', 'frog', '#397e86'],
  )
  assert.equal(outfit.extra, 'hat')
  await click('换装')
  await click('装饰')
  await click('无装饰')
  await click('套装')
  await click('森林远足')
  const previousSize = page.viewportSize()
  if (mobile && !tablet) {
    await page.setViewportSize({ width: 568, height: 320 })
    await shot('compact')
    const panel = await page.locator('.look-panel').boundingBox()
    const close = await button('取消修改').boundingBox()
    assert(panel.y >= 0 && panel.y + panel.height <= 320)
    assert(panel.x + panel.width <= close.x)
  }
  if (mobile) await click('取消修改')
  else await page.keyboard.press('Escape')
  if (mobile && !tablet) await page.setViewportSize(previousSize)
  await button('建造').waitFor()
  assert.deepEqual((await read()).look, outfit)
  await click('钓竿')
  await shot('rod')
  await click('空手')
  await click('建造')
  checkTopRight(await button('完成').boundingBox())
  assert(await button('取消').isVisible())
  await click('取消')
  await button('建造').waitFor()
  await click('建造')
  checkTopRight(await button('完成').boundingBox())
  await click('砖块')
  await shot('build')
  const { width: w, height: h } = page.viewportSize()
  await page.mouse.click(w * 0.5, h * 0.43)
  await click('墙体')
  assert.equal(await page.getByText(/自定义/).count(), 0)
  await click('护木墙')
  await page.mouse.click(w * 0.41, h * 0.43)
  await click('完成')
  const afterBuild = await read()
  assert(afterBuild.island.ground.includes('brick'))
  assert(Object.values(afterBuild.island.items).some((o) => o.id === 'panel'))
  await click('房屋')
  const homeDialog = page.getByRole('dialog', { name: '我的房屋' })
  const homeBox = await homeDialog.boundingBox()
  assert(homeBox.width <= w * 0.5, 'Keep the home dialog compact on desktop')
  await click('进入家中')
  await button('装修').waitFor()
  await checkHud('.exit-room')
  await shot('room')
  await click('装修')
  await click('卧室')
  await shot('furniture')
  // A theme has its own tab with every piece flat and no room row.
  const short = mobile && !tablet
  const saved = (id, present) =>
    page.waitForFunction(
      ([id, present]) =>
        Object.values(JSON.parse(localStorage.getItem('pomelo-isle-v1')).room.items).some((o) => o.id === id) ===
        present,
      [id, present],
      { timeout: 8000 },
    )
  await click(short ? '船舱' : '海盐船舱')
  assert.equal(await page.getByRole('button', { name: short ? '茶寮' : '听雨茶寮', exact: true }).count(), 1)
  assert.equal(await page.getByRole('button', { name: short ? '蔷薇' : '蔷薇客厅', exact: true }).count(), 1)
  assert.equal(await page.getByRole('button', { name: short ? '星夜' : '星夜阁楼', exact: true }).count(), 1)
  assert.equal(await page.getByRole('button', { name: short ? '松果' : '松果营地', exact: true }).count(), 1)
  assert.equal(await page.getByRole('button', { name: short ? '蜜糖' : '蜜糖甜品屋', exact: true }).count(), 1)
  assert.equal(await page.getByRole('button', { name: short ? '花房' : '玻璃花房', exact: true }).count(), 1)
  assert.equal(await page.getByRole('button', { name: short ? '暖炉' : '暖炉冬屋', exact: true }).count(), 1)
  assert.equal(await page.getByRole('button', { name: '卧室', exact: true }).count(), 0)
  await shot('theme')
  await click('救生圈')
  await page.mouse.click(w * 0.466, h * 0.5)
  await saved('lifeRing', true)
  await click('撤销')
  await saved('lifeRing', false)
  await click(short ? '原木' : '奶油原木')
  await click('卧室')
  await click('圆凳')
  await page.mouse.click(w * 0.466, h * 0.5)
  await click('移动')
  await page.mouse.click(w * 0.466, h * 0.5)
  await button('放回').waitFor()
  await page.mouse.click(w * 0.466, h * 0.4)
  await click('撤销')
  await click('完成')
  assert(Object.values((await read()).room.items).filter((o) => o.id === 'stool').length > 1)
  await click('房屋')
  await click('自由扩建 关')
  await click('扩建至 11 × 8 格')
  assert.equal((await read()).room.w, 11)
  await page.getByRole('dialog').getByRole('button', { name: '出门', exact: true }).click()
  await page.getByText('回到户外', { exact: true }).waitFor()
  await click('背包')
  await click('幼苗')
  await shot('bag')
  await click('南瓜')
  await click('地图')
  await page.getByText('小岛地图', { exact: true }).waitFor()
  await shot('map')
  await click('关闭')
  await click('设置')
  assert.match(await page.locator('.profile').innerText(), /海风茶话会 · /)
  await click('重新捏脸')
  await click('蓬松短发')
  await click('保存造型')
  await button('建造').waitFor()
  await page.reload()
  await enter(page)
  await button('建造').waitFor()
  assert.deepEqual((await read()).look, { ...outfit, hair: 'fluffy' })
  assert.equal((await read()).room.w, 11)
  if (!tablet) {
    const travel = async (x, z) => {
      await click('地图')
      const map = page.locator('.map.large canvas')
      await page.waitForTimeout(240)
      const bounds = await map.boundingBox()
      await map.click({ position: { x: (bounds.width * (x + 4.5)) / 58, y: (bounds.height * (z + 4.5)) / 58 } })
    }
    const act = async () => {
      await page.waitForTimeout(560)
      await page.locator('.act').click()
    }
    await travel(26, 26)
    await click('钓竿')
    await act()
    await shot('fishing')
    await page.locator('.act.bite').waitFor()
    await page.locator('.act').click()
    await click('设置')
    await click('保存进度')
    assert.equal(
      Object.values((await read()).bag).reduce((a, b) => a + b, 0),
      1,
    )
    await travel(26, 28)
    await click('锤子')
    await act()
    await travel(26, 22)
    await click('空手')
    await act()
    await click('斧子')
    await act()
    await act()
    await act()
    await click('设置')
    await click('保存进度')
    assert.equal((await read()).island.items['25,22'].id, 'stump')
    await click('铲子')
    await act()
    await travel(23, 27)
    await click('背包')
    await click('幼苗')
    await click('南瓜')
    await act()
    await click('水壶')
    await act()
    await click('设置')
    await click('保存进度')
    assert(Object.values((await read()).island.items).some((o) => o.id === 'pumpkin' && o.wet))
    // Arrive facing south, one tile north of the butterfly's flight path.
    await travel(24, 25)
    await click('捕虫网')
    await act()
    await click('设置')
    await click('保存进度')
    assert(Object.keys((await read()).bag).some((name) => name.endsWith('蝶')))
    if (!mobile) {
      await page.keyboard.down('s')
      await page.waitForTimeout(560)
      await page.keyboard.up('s')
    } else {
      const stick = await page.locator('.stick').boundingBox()
      await page.touchscreen.tap(stick.x + stick.width / 2, stick.y + stick.height / 2)
      await page.mouse.move(stick.x + stick.width / 2, stick.y + stick.height / 2)
      await page.mouse.down()
      await page.mouse.move(stick.x + stick.width / 2, stick.y + stick.height * 0.94)
      await page.waitForTimeout(560)
      await page.mouse.up()
    }
    await page.waitForTimeout(300)
    assert((await read()).player.z > 25)

    // Empty hands can collect a mapped shell. Its pearl is ready to ship from the bag.
    await click('空手')
    const { shells } = (await read()).journal
    assert.equal(shells.length, 3)
    await travel(shells[0].x, shells[0].z)
    const collect = page.locator('.act').filter({ hasText: '捡贝壳' })
    await collect.waitFor()
    if (mobile) await collect.tap()
    else await page.keyboard.press('e')
    await page.getByText('捡起贝壳，找到一颗珍珠！').waitFor()
    await click('地图')
    const markers = page.locator('.map.large .shell')
    assert.equal(await markers.count(), 3)
    const positions = await markers.evaluateAll((nodes) =>
      nodes.map(({ style }) => [style.left, style.top].map((v) => Math.round((parseFloat(v) * 58) / 100 - 4.5))),
    )
    assert(!positions.some(([x, z]) => x === shells[0].x && z === shells[0].z))
    await click('关闭')
    await click('背包')
    await click('采集')
    await shot('bag-goods')
    const items = page.locator('.w-bag .harvest > div')
    assert.match(await items.filter({ hasText: '珍珠' }).innerText(), /× 1/)
    const ship = await button('前往出货').boundingBox()
    assert((await items.first().boundingBox()).y > ship.y + ship.height + 4, 'leave room for the button shadow')
    assert(await page.locator('.w-bag .content').evaluate((el) => el.scrollWidth === el.clientWidth))
    await click('前往出货')
    await page.locator('.w-journal .groups button.on').filter({ hasText: '出货' }).waitFor()
    await click('关闭')
  }
  if (mobile) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByText('请横屏游玩').waitFor()
    await page.getByText('旋转设备，一起上岛吧', { exact: true }).waitFor()
  }
  if (errors.length) throw Error(errors.join(', '))
} finally {
  await browser.close()
  await server.close()
}
