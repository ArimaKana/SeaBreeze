import { chromium } from 'playwright-core'
import { enter } from './enter.mjs'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { closeNews } from './news.mjs'
import { mkdir } from 'node:fs/promises'
import { SAVE, freshWorld } from '../src/game/world.js'
import { DAY_MS } from '../src/game/clock.js'
import { unpackSave } from '../src/game/toy.js'
import { colors, defaultLook, groups } from '../src/game/look.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 5196 } })
const tablet = process.argv.includes('tablet')
const mobile = tablet || process.argv.includes('mobile')
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
try {
  await mkdir('.checks', { recursive: true })
  const viewport = tablet
    ? { width: 1024, height: 768 }
    : mobile
      ? { width: 844, height: 390 }
      : { width: 1280, height: 740 }
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(0, 350))
    }
  })
  page.setDefaultTimeout(18000)
  await page.clock.setFixedTime(new Date('2026-12-13T02:00:00Z'))
  const local = JSON.stringify({ ...freshWorld(), look: defaultLook(), name: '旧名' })
  await page.addInitScript(
    ([key, value]) => {
      localStorage.setItem(key, value)
      window.__TOY_META__ = { author_mid: 1234 }
      window.toy = {
        isSupport: async () => true,
        getCloudStorage: async () => JSON.parse(sessionStorage.cloud || '{}'),
        setCloudStorage: async (items) => {
          sessionStorage.cloud = JSON.stringify(items)
        },
        getUserProfile: async () => {
          if (!sessionStorage.authorized) throw new Error('user_denied')
          return { nickname: '蓝莓' }
        },
        getAuthorRelation: async () => {
          window.relationChecks = (window.relationChecks || 0) + 1
          return { status: 'ok', data: { isFollowing: !!sessionStorage.following } }
        },
        navigate: async (target) => {
          window.target = target
        },
      }
    },
    [SAVE, local],
  )
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  const tap = async (el) => (mobile ? el.tap() : el.click())
  const click = (name) => tap(btn(name))
  const shot = async (id) => {
    await page.waitForTimeout(400)
    await page.screenshot({ path: '.checks/' + (tablet ? 'pad-' : mobile ? 'small-' : '') + 'island-' + id + '.png' })
  }
  const read = async () =>
    JSON.parse(await unpackSave(await page.evaluate(() => JSON.parse(sessionStorage.cloud))))
  const time = async (expected) => assert.equal(await page.locator('.time-badge b').innerText(), expected)
  const date = async (expected) => {
    const badge = page.locator('.time-badge')
    await badge.getByText(expected, { exact: true }).waitFor()
    assert.doesNotMatch(await badge.innerText(), /月|周|星期/)
  }
  const skip = async (expected) => {
    await click('快进 3 小时')
    await time(expected)
  }
  await page.goto(server.resolvedUrls.local[0])
  await enter(page)
  await btn('出发上岛').waitFor()
  assert.equal(await page.locator('.islander').innerText(), '小柚')
  const gate = page.getByRole('dialog', { name: '关注 UP 主解锁所有捏脸部件' })
  const locks = page.locator('.selection .lock-badge')
  const chosen = async (name) => assert.equal(await btn(name).getAttribute('aria-pressed'), 'true', name)
  for (const group of groups) {
    await click(group.name)
    const names = Object.values(group.choices)
    assert.equal(await page.locator('.styles img').count(), names.length)
    assert.equal(await locks.count(), names.length + colors[group.color].length)
    await chosen(group.choices[defaultLook()[group.id]])
    assert.equal(await gate.count(), 0)
    await click(names[1])
    await gate.waitFor()
    await click('关闭')
    await chosen(group.choices[defaultLook()[group.id]])
  }
  await click('发型')
  await shot('preview')
  await click('随机造型')
  await gate.waitFor()
  await page.keyboard.press('Escape')
  await gate.waitFor({ state: 'hidden' })
  await chosen('侧分双辫')
  await click('换装')
  await click('海风水手')
  await chosen('海风水手')
  assert.equal(await locks.count(), 0)
  await click('装饰')
  assert.equal(await locks.count(), 0)
  await click('圆眼镜')
  await chosen('圆眼镜')
  await click('捏脸')
  await click('眼睛')
  await click('瞳色1')
  await gate.waitFor()
  await shot('lock')
  const calls = await page.evaluate(() => window.relationChecks)
  await click('刷新状态')
  await gate.getByText(/还未关注/).waitFor()
  assert.equal(await page.evaluate(() => window.relationChecks), calls + 1)
  await shot('unfollowed')
  await click('前往 UP 主页')
  assert.deepEqual(await page.evaluate(() => window.target), { type: 'space', id: '1234' })
  await page.evaluate(() => {
    sessionStorage.following = 'yes'
    sessionStorage.authorized = 'yes'
  })
  await click('刷新状态')
  await gate.waitFor({ state: 'hidden' })
  await chosen('眼睛')
  await chosen('瞳色3')
  assert.equal(await locks.count(), 0)
  await click('瞳色1')
  await click('杏眼')
  await chosen('杏眼')
  await shot('unlocked')
  await click('发型')
  await click('蓬松短发')
  await click('出发上岛')
  await closeNews(page)
  await btn('建造').waitFor()
  await time('10:00')
  await date('春1日')
  await skip('13:00')
  await skip('16:00')
  await skip('19:00')
  await shot('dusk')
  await skip('22:00')
  await shot('night')
  await click('房屋')
  await shot('night-home')
  await page.keyboard.press('Escape')
  await skip('01:00')
  await date('春2日')
  await page.waitForTimeout(420)
  const saved = await read()
  assert.equal(saved.look.hair, 'fluffy')
  assert.equal(saved.look.eyeColor, colors.eyeColor[0])
  assert.equal(saved.look.eyes, 'almond')
  assert.equal(saved.look.top, 'sailor')
  assert.equal(saved.look.extra, 'glasses')
  assert.equal(saved.fastForward, 15)
  assert.equal(saved.name, undefined)
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), SAVE), local)
  await page.reload()
  await enter(page)
  await btn('建造').waitFor()
  await time('01:00')
  await date('春2日')
  await skip('04:00')
  await skip('07:00')
  await skip('10:00')
  // Eight skips have already advanced the island by one full day.
  for (const [days, label, id] of [
    [13, '春15日', 'spring'],
    [14, '夏1日', 'summer'],
    [29, '秋1日', 'autumn'],
    [58, '冬15日', 'winter'],
    [59, '春1日', 'spring-return'],
  ]) {
    await page.clock.setFixedTime(new Date(saved.dayStart + days * DAY_MS))
    await date(label)
    await time('10:00')
    await shot(id)
  }
  await click('设置')
  assert.equal(await page.locator('.profile h3').innerText(), '蓝莓')
  await page.keyboard.press('Escape')
  await click('房屋')
  for (const style of ['蔷薇花舍', '江南水乡']) {
    await click(style)
    assert.equal(await btn(style).getAttribute('aria-pressed'), 'true')
    await shot(style === '蔷薇花舍' ? 'rose-view' : 'river-view')
    await page.keyboard.press('Escape')
    await shot(style === '蔷薇花舍' ? 'rose' : 'river')
    await click('房屋')
  }
  await click('自由扩建 关')
  for (let i = 0; i < 5; i++) await tap(page.getByRole('button', { name: /^扩建至/ }))
  await shot('home')
  await page.keyboard.press('Escape')
  await shot('house')
  await click('房屋')
  await click('蔷薇花舍')
  await shot('rose-home')
  await page.keyboard.press('Escape')
  await shot('rose-loft')
  await click('房屋')
  await click('江南水乡')
  await click('进入家中')
  await btn('上楼').waitFor()
  await shot('downstairs')
  await skip('13:00')
  await click('上楼')
  await btn('下楼').waitFor()
  await shot('upstairs')
  await click('装修')
  await click('蜜瓜沙发')
  const place = () =>
    mobile
      ? page.touchscreen.tap(viewport.width * 0.48, viewport.height * 0.42)
      : page.mouse.click(viewport.width * 0.48, viewport.height * 0.42)
  await place()
  await click('完成')
  await page.waitForTimeout(450)
  const expanded = await read()
  assert.equal(expanded.house.style, 'river')
  assert.equal(expanded.house.level, 5)
  assert(expanded.upstairs)
  assert.equal(Object.values(expanded.loft.items)[0]?.id, 'sofa')
  await page.reload()
  await enter(page)
  await btn('下楼').waitFor()
  await time('13:00')
  await date('春1日')
  await click('下楼')
  await btn('上楼').waitFor()
  await click('出门')
  await click('房屋')
  await click('户外家具')
  await click('庭院')
  await click('园林')
  await click('月洞门')
  await shot('garden')
  await click('完成')
  await page.evaluate(() => {
    delete sessionStorage.following
  })
  await page.reload()
  await enter(page)
  await btn('建造').waitFor()
  await click('换装')
  await btn('保存穿搭').waitFor()
  await click('装饰')
  await chosen('圆眼镜')
  await click('无装饰')
  await click('捏脸')
  await chosen('侧分双辫')
  await click('齐刘海')
  await gate.waitFor()
  await page.keyboard.press('Escape')
  await gate.waitFor({ state: 'hidden' })
  await chosen('侧分双辫')
  await click('保存造型')
  await btn('建造').waitFor()
  assert.equal((await read()).look.hair, 'fluffy')
  assert.equal((await read()).look.extra, 'none')
  await click('设置')
  await click('关注解锁捏脸')
  await btn('保存造型').waitFor()
  await click('嘴巴')
  await click('开心')
  await gate.waitFor()
  await page.evaluate(() => {
    sessionStorage.following = 'yes'
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await gate.waitFor({ state: 'hidden' })
  await chosen('嘴巴')
  assert.equal(await locks.count(), 0)
  await click('发型')
  await chosen('蓬松短发')
  assert.deepEqual(errors, [])
  console.log(
    'Passed',
    tablet ? 'tablet' : mobile ? 'touch' : 'desktop',
    'Toy profile, follow gate, cloud, day/night skips, seasons, floors, facade and garden',
  )
} finally {
  await browser.close()
  await server.close()
}
