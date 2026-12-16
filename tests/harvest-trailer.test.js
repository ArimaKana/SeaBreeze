import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { animalRoster, furniture } from '../src/game/catalog.js'
import { CROP_IDS } from '../src/game/farm.js'
import { NEWS } from '../src/game/news.js'

// The 0.3.1 film lives with the other promotional material, outside the repository.
const film = (file) => new URL('../promo/harvest/' + file, import.meta.url)
const ready = ['timeline.mjs', 'takes.js', 'captions.mjs'].every((file) => existsSync(film(file)))
const remade = Object.values(furniture).flatMap((room) => Object.keys(room))
const skip = 'promo 不在版本库中，跳过宣传片检查'

test('the 0.3.1 trailer is cut to one unbroken stretch of its song', async (t) => {
  if (!ready) return t.skip(skip)
  const { beatOf, cut, fps, frames, lengthOf, musicFrom, seconds, startBeat, startFrame, timeOf } = await import(film('timeline.mjs'))
  const names = cut.map(([name]) => name)
  assert.equal(new Set(names).size, names.length)
  assert.equal(names.at(-1), 'title')
  // The song is 198.02 seconds long and ends with the picture.
  assert(musicFrom > 0 && musicFrom + seconds <= 198.02 && musicFrom + seconds > 197)
  for (const beat of [0, 7.3, 32, 80, 111.5, 130]) assert(Math.abs(beatOf(timeOf(beat)) - beat) < 1e-6)
  let next = 0
  for (const name of names) {
    assert.equal(startFrame[name], next, name)
    if (next) assert(Math.abs(startFrame[name] / fps - timeOf(startBeat[name])) <= 0.5 / fps + 1e-9, name)
    next += lengthOf[name]
  }
  assert.equal(next, frames)
  assert.equal(frames, Math.round(seconds * fps))
})

test('the captions of the 0.3.1 trailer say what the game has', async (t) => {
  if (!ready) return t.skip(skip)
  const { cut } = await import(film('timeline.mjs'))
  const { lines } = await import(film('captions.mjs'))
  const length = Object.fromEntries(cut)
  for (const [take, from, to, words] of lines) {
    assert(from >= 0 && from < to && to <= length[take], words)
    assert.equal(words.split('*').length % 2, 1, words)
  }
  const text = lines.map((line) => line[3].replaceAll('*', '')).join('\n')
  assert(text.includes(CROP_IDS.length + ' 种作物'))
  assert(text.includes(animalRoster.length + ' 只小动物'))
  const news = NEWS.find((one) => one.version === '0.3.1').items.map((item) => item.text).join('\n')
  assert.equal(remade.length, 40)
  assert(text.includes('40 件原木家具') && news.includes('奶油原木系列 40 件家具'))
})

test('the 0.3.1 trailer is played by the rules of the game', async (t) => {
  if (!ready) return t.skip(skip)
  const { beatOf, cut, fps, lengthOf, startBeat, startFrame } = await import(film('timeline.mjs'))
  const { take } = await import(film('takes.js'))
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  t.mock.method(Date, 'now', () => 1797127200000 + Math.round(now))
  // Pages are not needed here. Where the film clicks a button, the test calls
  // what that button calls.
  globalThis.document = { querySelector: () => null, querySelectorAll: () => [] }
  t.after(() => delete globalThis.document)
  const buttons = {
    bin: (g) => [null, () => Object.entries(g.s.bag).forEach(([name, n]) => g.binPut(name, n)), () => g.recycle()],
    kitchen: (g) => [() => g.brew('strawberry'), () => g.placeTea('strawberry'), () => (g.ui.partyTab = '烘焙'), () => g.brew('strawberryCake'), () => g.placeTreat('strawberryCake')],
    tea: (g) => [() => g.tapGuest('alpaca'), null, () => g.tapGuest('redpanda'), () => g.partyChoose('strawberryCake'), () => g.tapGuest('rabbit-grey'), () => g.partyChoose('flower'), () => g.tapGuest('bird-red'), () => g.partyChoose('peachTart'), () => g.cheer()],
  }
  for (const [name] of cut) {
    if (name === 'title') continue
    now = 1000
    const set = take(name),
      { game } = set,
      { s, ui } = game
    const warm = set.warm ?? 12
    const coins = s.journal.coins
    const taps = (set.taps || []).map(([at, , act], i) => [at, act || buttons[name](game)[i]])
    const seasons = new Set()
    let petted = false
    for (let frame = -warm; frame < lengthOf[name]; frame++) {
      now = 1000 + ((frame + warm) * 1000) / fps
      const at = (f) => beatOf((startFrame[name] + f) / fps) - startBeat[name]
      const clock = { frame, t: frame / fps, beat: at(frame), prev: frame ? at(frame - 1) : -1e-9 }
      clock.hit = (b) => clock.prev < b && clock.beat >= b && frame >= 0
      const shot = set.frame(clock)
      assert(['x', 'z', 'y', 'span', 'pitch', 'yaw'].every((k) => Number.isFinite(shot[k])) && shot.span > 1 && shot.span < 12, name)
      game.tick(1 / fps, now)
      while (taps.length && clock.beat >= taps[0][0]) taps.shift()[1]()
      if (frame >= 0) seasons.add(ui.season)
      petted ||= !!ui.heart
    }
    assert.equal(taps.length, 0, name)
    const crops = Object.values(s.island.items).filter((o) => o.id === 'strawberry')
    if (name === 'sow') assert(crops.filter((o) => o.z === 33).length >= 6)
    if (name === 'grow') assert(crops.filter((o) => o.z === 33).every((o) => !o.ready))
    if (name === 'seasons') {
      assert.equal([...seasons].join(''), '春夏秋冬')
      for (const id of ['strawberry', 'wheat', 'tomato', 'blueberry', 'watermelon', 'pumpkin', 'corn', 'carrot']) assert(s.journal.farm[id] > 0, id)
    }
    if (name === 'bin') assert(s.journal.coins > coins && s.bag['堆肥'] > 0)
    if (name === 'cast') assert.deepEqual(new Set(set.cast.map((a) => a.id)), new Set(animalRoster.map((a) => a.id)))
    if (name === 'visit') assert(petted)
    if (name === 'rooms') for (const o of Object.values(s.room.items)) assert(remade.includes(o.id), o.id)
    if (name === 'fish' || name === 'net') assert(s.bag[set.caught.name] > 0)
    if (name === 'kitchen') {
      const table = s.island.items['19,4']
      assert.equal(table.tea, 'strawberry')
      assert(table.treats.includes('strawberryCake'))
    }
    if (name === 'tea') {
      const { result } = ui.party
      assert.equal(result.tier, 3)
      assert(result.guests.every((g) => g.done))
      assert.deepEqual([result.stats.pour, result.stats.cheer, result.stats.topic], [2, 1, 4])
    }
  }
})
