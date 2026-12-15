import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { fish } from '../src/game/catalog.js'

const cutUrl = new URL('../promo/video/cut.mjs', import.meta.url)
const shotsUrl = new URL('../promo/video/shots.js', import.meta.url)
const scoreUrl = new URL('../promo/video/score.mjs', import.meta.url)
const promoReady = existsSync(cutUrl) && existsSync(shotsUrl)
const skipReason = 'promo 不在版本库中，跳过宣传片检查'

test('the trailer covers the 0.1.0 highlights with aligned wipes and music', async (t) => {
  if (!promoReady) return t.skip(skipReason)
  const { bar, cut, fps, frames, startFrame, wipes } = await import(cutUrl.href)
  const shots = cut.map(([name]) => name)
  assert.equal(new Set(shots).size, shots.length)
  assert.deepEqual(shots.slice(-4), ['seasons', 'dusk', 'teaparty', 'invitation'])
  for (const required of ['chase', 'animals', 'befriend', 'room', 'crafts', 'fishing', 'seed', 'teaparty']) {
    assert(shots.includes(required), 'Missing required 0.1.0 shot: ' + required)
  }
  assert(startFrame.chase < startFrame.animals && startFrame.animals < startFrame.house)
  assert(startFrame.house < startFrame.seasons && startFrame.seasons < startFrame.teaparty)
  assert(wipes.includes(startFrame.teaparty) && wipes.includes(startFrame.invitation))
  assert(wipes.every((frame) => frame > 0 && frame < frames && frame % bar === 0))
  if (existsSync(scoreUrl)) {
    const { music, tune } = await import(scoreUrl.href)
    assert.equal(tune.length * bar, frames)
    for (const [name, bars] of cut) assert.equal(music[name]?.length, bars, name)
  }
  assert(frames / fps > 60)
})

test('the trailer keeps its camera, 0.1.0 features, seasons and rewards in sync with gameplay', async (t) => {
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
    let sawHeart = false
    let sawWet = false
    let sawPartyHost = false
    let maxPartyHeat = 0
    for (let f = -12; f < length; f++) {
      now = 1000 + ((f + 12) * 1000) / fps
      const { shot, time } = frame(f, length)
      if (f < 0) continue
      count++
      assert([shot.x, shot.z, shot.y, shot.pitch, shot.yaw, shot.span, time].every(Number.isFinite), name)
      assert(shot.span > 0 && shot.span < 12, name)
      if (name === 'seasons') seasons.add(ui.season)
      if (ui.heart) sawHeart = true
      if (name === 'seed' && s.island.items['21,27']?.wet) sawWet = true
      if (name === 'teaparty' && ui.party) {
        if (ui.party.phase === 'hosting') sawPartyHost = true
        maxPartyHeat = Math.max(maxPartyHeat, ui.party.heat)
      }
    }
    if (name === 'chase') assert(s.player.z < 15 && !ui.air, 'chase should run north across bridge')
    if (name === 'animals') {
      const peacock = game.animals.find((an) => an.id === 'peacock')
      assert(peacock && !peacock.tight, 'peacock should fan its train in the open')
    }
    if (name === 'befriend') assert(sawHeart, 'befriend should trigger petting heart')
    if (name === 'room') {
      const displays = Object.values(s.room.items).filter((o) => ['bowl', 'vivarium', 'frame'].includes(o.id))
      assert.equal(displays.length, 3, 'room should showcase bowl, vivarium and frame')
    }
    if (name === 'garden') assert(s.player.x > 14)
    if (name === 'crafts') assert(s.island.items['16,26']?.id === 'bubble' && s.island.items['18,25']?.id === 'fountain')
    if (name === 'fishing') assert(fish.some((id) => s.bag[id] === 1))
    if (name === 'butterfly') assert.equal(s.bag['蓝闪蝶'], 1)
    if (name === 'orchard') assert.equal(s.bag['柑橘'], 3)
    if (name === 'seed') {
      const flower = s.island.items['21,27']
      assert(flower.id === 'sunflower' && !flower.ready && sawWet, 'seed should sow on soil, water wet, and bloom')
    }
    if (name === 'teaparty') {
      assert(sawPartyHost && ui.party && ui.party.guests.length === 4, 'teaparty should host 4 seated guests')
      assert(maxPartyHeat > ui.party.startHeat.total, 'teaparty should serve guests and raise heat')
      assert(sawHeart, 'teaparty should show serving heart')
    }
  }
  assert.equal(Array.from(seasons).join(''), '春夏秋冬')
  assert.equal(count, frames)
  assert(count / fps > 60)
})
