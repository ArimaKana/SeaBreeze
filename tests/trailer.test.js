import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { fish } from '../src/game/catalog.js'

const cutUrl = new URL('../promo/video/cut.mjs', import.meta.url)
const shotsUrl = new URL('../promo/video/shots.js', import.meta.url)
const promoReady = existsSync(cutUrl) && existsSync(shotsUrl)
const skipReason = 'promo 不在版本库中，跳过宣传片检查'

test('the trailer moves gathering and growing flowers just before the invitation', async (t) => {
  if (!promoReady) return t.skip(skipReason)
  const { bar, cut, fps, frames, startFrame, wipes } = await import(cutUrl.href)
  const shots = cut.map(([name]) => name)
  assert.equal(new Set(shots).size, shots.length)
  assert.deepEqual(shots.slice(-6), ['fishing', 'butterfly', 'orchard', 'seed', 'mill', 'invitation'])
  assert(startFrame.house < startFrame.seasons && startFrame.seasons < startFrame.fishing)
  assert(wipes.includes(startFrame.fishing) && wipes.includes(startFrame.invitation))
  assert(wipes.every((frame) => frame > 0 && frame < frames && frame % bar === 0))
})

test('the trailer keeps its camera, seasons and rewards in sync with gameplay', async (t) => {
  if (!promoReady) return t.skip(skipReason)
  const { bar, cut, fps, frames, startFrame } = await import(cutUrl.href)
  const { take } = await import(shotsUrl.href)
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  t.mock.method(Date, 'now', () => 1797127200000 + Math.round(now))
  const seasons = new Set()
  let count = 0
  for (const [name, bars] of cut) {
    assert.equal(startFrame[name], count, name)
    now = 1000
    const { frame, game } = take(name)
    const { s, ui } = game
    const length = bars * bar
    for (let f = -12; f < length; f++) {
      now = 1000 + ((f + 12) * 1000) / fps
      const { shot, time } = frame(f, length)
      if (f < 0) continue
      count++
      assert([shot.x, shot.z, shot.y, shot.pitch, shot.yaw, shot.span, time].every(Number.isFinite), name)
      assert(shot.span > 0 && shot.span < 12, name)
      if (name === 'seasons') seasons.add(ui.season)
    }
    if (name === 'bridge') assert(s.player.x > 30 && !ui.air)
    if (name === 'fishing') assert(fish.some((id) => s.bag[id] === 1))
    if (name === 'butterfly') assert.equal(s.bag['蓝闪蝶'], 1)
    if (name === 'orchard') assert.equal(s.bag['柑橘'], 3)
    if (name === 'seed') {
      const flower = s.island.items['21,27']
      assert(flower.id === 'sunflower' && !flower.ready)
    }
    if (name === 'garden') assert(s.player.x > 14)
  }
  assert.equal(Array.from(seasons).join(''), '春夏秋冬')
  assert.equal(count, frames)
  assert(count / fps > 60)
})
