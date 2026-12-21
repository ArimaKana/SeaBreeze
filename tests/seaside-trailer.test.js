import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { animalKinds, facilities } from '../src/game/catalog.js'
import { groups as lookGroups } from '../src/game/look.js'
import { NEWS } from '../src/game/news.js'
import { outfits } from '../src/game/outfits.js'
import { VISITOR_ROSTER } from '../src/game/visitors.js'

// The 0.4.1 trailer lives in local promo/seaside/ outside git. Skip cleanly when absent.
const film = (file) => new URL('../promo/seaside/' + file, import.meta.url)
const ready = ['cut.mjs', 'shots.js', 'graphics.js', 'score.mjs'].every((file) => existsSync(film(file)))
const skip = 'promo 不在版本库中，跳过 0.4.1 宣传片检查'

test('the 0.4.1 trailer timeline, wipes and synthesized score stay aligned', async (t) => {
  if (!ready) return t.skip(skip)
  const { bar, cut, fps, frames, lengthOf, seconds, startFrame, wipes } = await import(film('cut.mjs'))
  const { music, rate, score, tune } = await import(film('score.mjs'))

  const names = cut.map(([name]) => name)
  assert.equal(new Set(names).size, names.length)
  assert.equal(names[0], 'town')
  assert.equal(names.at(-1), 'finale')
  for (const required of [
    'town',
    'title',
    'park',
    'rides',
    'cozy',
    'visitors',
    'teaparty',
    'quiet',
    'selfie',
    'weather',
    'rain',
    'hanfu',
    'action',
    'animals',
    'finale',
  ]) {
    assert(names.includes(required), 'Missing required 0.4.1 take: ' + required)
  }

  let cursor = 0
  for (const [name, bars] of cut) {
    assert.equal(startFrame[name], cursor, name)
    assert.equal(lengthOf[name], bars * bar, name)
    assert.equal(music[name]?.length, bars, 'Music bars mismatch for ' + name)
    cursor += bars * bar
  }
  assert.equal(cursor, frames)
  assert.equal(tune.length * bar, frames)
  assert(seconds >= 75 && seconds <= 90, `Expected 75–90s trailer, got ${seconds}s`)
  assert(wipes.every((f) => f > 0 && f < frames && f % bar === 0))

  const mix = score()
  assert.equal(mix.length, Math.round(seconds * rate) * 2 * Float32Array.BYTES_PER_ELEMENT)
})

test('the 0.4.1 trailer captions accurately match 0.4.1 release features and counts', async (t) => {
  if (!ready) return t.skip(skip)
  const { lengthOf } = await import(film('cut.mjs'))
  const { captions } = await import(film('graphics.js'))

  for (const [takeName, from, to, raw] of captions) {
    assert(Object.hasOwn(lengthOf, takeName), 'Unknown caption take: ' + takeName)
    assert(from >= 0 && from < to && to <= lengthOf[takeName], raw)
    assert.equal(raw.split('*').length % 2, 1, 'Unbalanced highlight marker: ' + raw)
  }

  const allText = captions.map(([, , , raw]) => raw.replaceAll('*', '')).join('\n')
  const news041 = NEWS.find((n) => n.version === '0.4.1')
  assert(news041, 'Expected 0.4.1 release notes in NEWS')
  const newsText = news041.items.map((item) => item.text).join('\n')

  assert.equal(Object.keys(facilities).length, 10)
  assert(allText.includes('10 座游乐设施') && newsText.includes('10 座游乐设施'))
  assert.equal(VISITOR_ROSTER.length, 12)
  assert(allText.includes('12 位小城访客') && newsText.includes('12 位小城访客'))
  assert.equal(Object.keys(outfits).length, 35)
  assert(allText.includes('35 套四季衣橱') && newsText.includes('35 套'))
  assert(allText.includes('前置自拍') && allText.includes('后置取景'))
  assert(allText.includes('3D 雨丝') && allText.includes('水洼涟漪'))
  assert(allText.includes('海风独处时光'))
  assert(allText.includes('6 款新发型 4 款新眼型'))
  assert(allText.includes('边跑边种边收'))
  assert(allText.includes('体型优化'))
})

test('every 0.4.1 trailer take executes authentically under game rules', async (t) => {
  if (!ready) return t.skip(skip)
  const { bar, cut, fps, frames } = await import(film('cut.mjs'))
  const { take } = await import(film('shots.js'))

  let now = 1000
  t.mock.method(performance, 'now', () => now)
  t.mock.method(Date, 'now', () => 1797127200000 + Math.round(now))

  const hairIds = new Set(Object.keys(lookGroups.find((g) => g.id === 'hair').choices))
  const eyeIds = new Set(Object.keys(lookGroups.find((g) => g.id === 'eyes').choices))

  let totalFrames = 0
  for (const [name, bars] of cut) {
    now = 1000
    const set = take(name)
    const { game } = set
    const { s, ui } = game
    const length = bars * bar
    const warm = set.warm ?? 12

    const seasons = new Set()
    const weathers = new Set()
    const ridesSeen = new Set()
    const furnitureKinds = new Set()
    const hanfuLooks = new Set()
    let sawRearCam = false
    let sawFrontCam = false
    let maxSelfieReady = 0
    let sawSnap = false
    let sawHeart = false
    let sawGift = false
    let sawReturnGift = false
    let sawLeavingVisitor = false
    let sawRainNight = false
    let sawPartyCheer = false
    let wateredInRain = false

    for (let f = -warm; f < length; f++) {
      now = 1000 + ((f + warm) * 1000) / fps
      const { shot, time, snap } = set.frame(f, length)
      if (f < 0) continue
      totalFrames++
      assert(Number.isFinite(time), name)
      if (name === 'selfie') {
        assert.equal(shot, null, 'selfie take should drive the real in-game photo camera')
      } else {
        assert(
          ['x', 'z', 'y', 'span', 'pitch', 'yaw'].every((k) => Number.isFinite(shot[k])) &&
            shot.span > 1.5 &&
            shot.span < 14,
          name,
        )
      }

      seasons.add(ui.season)
      weathers.add(ui.weather)
      if (ui.activity) {
        ridesSeen.add(ui.activity.id)
        furnitureKinds.add(ui.activity.kind)
      }
      if (ui.heart) sawHeart = true
      if (ui.visitorChat?.givenReaction) sawGift = true
      if (ui.visitorChat?.receivedGift) sawReturnGift = true
      if (game.visitors.some((v) => v.state === 'leaving')) sawLeavingVisitor = true
      if (ui.camera?.lens === 'rear') sawRearCam = true
      if (ui.camera?.lens === 'front') {
        sawFrontCam = true
        const readyNow = (ui.selfieFriends || []).filter((x) => x.ready).length
        maxSelfieReady = Math.max(maxSelfieReady, readyNow)
      }
      if (snap) sawSnap = true
      if (ui.weather === 'rain' && ui.hour >= 20) sawRainNight = true
      if (ui.party?.stats?.cheer >= 1) sawPartyCheer = true
      if (name === 'rain' && Object.values(s.island.items).some((o) => o.id === 'strawberry' && o.wet)) {
        wateredInRain = true
      }
      if (name === 'hanfu') {
        const look = game.appearance()
        assert(hairIds.has(look.hair), 'invalid hair: ' + look.hair)
        assert(eyeIds.has(look.eyes), 'invalid eyes: ' + look.eyes)
        hanfuLooks.add(`${look.top}:${look.hair}:${look.eyes}`)
      }
    }

    if (name === 'park') {
      const placedFacilities = new Set(Object.values(s.island.items).filter((o) => facilities[o.id]).map((o) => o.id))
      assert.equal(placedFacilities.size, 10, 'park should showcase all 10 playground facilities')
      assert.equal(game.visitors.length, 5, 'park should attract up to 5 live visitors')
    }
    if (name === 'rides') {
      assert(ridesSeen.has('ferrisWheel') && ridesSeen.has('carousel') && ridesSeen.has('swing'), 'rides should ride ferris wheel, carousel, and swing')
    }
    if (name === 'cozy') {
      assert(furnitureKinds.has('rock') && furnitureKinds.has('lie'), 'cozy should demonstrate rocking & lying furniture interactions')
      assert(sawHeart, 'cozy piano should emit a musical heart')
    }
    if (name === 'visitors') {
      assert(sawGift && sawReturnGift && sawHeart, 'visitors take should show greeting, favorite gifting, and mutual return gift')
    }
    if (name === 'teaparty') {
      assert(ui.party && ui.party.guests.length === 4, 'teaparty should host 4 guests')
      const types = new Set(ui.party.guests.map((g) => g.type))
      assert(types.has('visitor') && types.has('animal'), 'teaparty should invite both visitors and animals together')
      assert(ui.party.guests.every((g) => g.arrived), 'all 4 tea party guests should be seated')
      assert(sawPartyCheer, 'teaparty should trigger group cheer')
    }
    if (name === 'quiet') {
      assert(sawLeavingVisitor, 'quiet take should show visitors waving goodbye and departing toward town gate')
      assert(furnitureKinds.has('sit'), 'quiet take should show player sitting peacefully on bench')
    }
    if (name === 'selfie') {
      assert(sawRearCam && sawFrontCam, 'selfie take should transition from rear viewfinder to front selfie')
      assert(maxSelfieReady >= 2, `expected nearby visitors to gather & pose for front selfie, got ${maxSelfieReady}`)
      assert(sawSnap, 'selfie take should trigger shutter snapshot')
    }
    if (name === 'weather') {
      assert.equal([...seasons].join(''), '春夏秋冬')
      assert(weathers.has('breeze') && weathers.has('snow'), 'weather take should showcase seasonal breeze & winter snow')
    }
    if (name === 'rain') {
      assert(weathers.has('rain'), 'rain take should use authentic rain weather')
      assert(wateredInRain, 'rain take should automatically water outdoor crops')
      assert(sawRainNight, 'rain take should transition into rainy night warm lighting')
    }
    if (name === 'hanfu') {
      assert.equal([...seasons].join(''), '春夏秋冬')
      assert.equal(hanfuLooks.size, 4, 'hanfu take should showcase all 4 seasonal Hanfu outfits with 4 new hairs & 4 new eye styles')
    }
    if (name === 'action') {
      const sown = Object.values(s.island.items).filter((o) => o.z === 25 && o.id === 'strawberry').length
      assert(sown >= 4, `expected fluid running sow of at least 4 strawberries, got ${sown}`)
      assert((s.bag['草莓'] || 0) + (s.bag['番茄'] || 0) >= 4, 'expected fluid running harvest of ripe crops')
    }
    if (name === 'animals') {
      assert(animalKinds.deer.scale >= 1.4 && animalKinds.alpaca.scale >= 1.4 && animalKinds.sheep.scale >= 1.4)
      assert(sawHeart, 'animals take should trigger petting heart on scaled-up animals')
    }
  }

  assert.equal(totalFrames, frames)
})
