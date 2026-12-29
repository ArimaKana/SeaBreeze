import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { statSync } from 'node:fs'
import { cut, duration, fps } from '../promo/tide/cut.js'
import { captions } from '../promo/tide/graphics.js'
import { scene } from '../promo/tide/scenes.js'
import { NEWS } from '../src/game/news.js'
import { DISH_IDS } from '../src/game/cooking.js'
import { STUNTS } from '../src/game/coaster.js'

test('the 0.5.2 film covers the releases after 0.4.5 and runs for at least one minute', () => {
  const start = NEWS.findIndex(n => n.version === '0.5.2')
  const before = NEWS.findIndex(n => n.version === '0.4.5')
  assert.deepEqual(NEWS.slice(start, before).map(n => n.version), ['0.5.2', '0.5.1', '0.5.0'])
  const names = new Set()
  let cursor = 0
  for (const shot of cut) {
    assert(!names.has(shot.name))
    names.add(shot.name)
    assert.equal(shot.start, cursor)
    assert(shot.frames > 0 && Number.isInteger(shot.frames))
    cursor += shot.frames
  }
  assert.equal(cursor, duration * fps)
  assert(duration >= 60)
  assert.equal(cut.at(-1).name, 'cover')
  for (const [name, text] of Object.entries(captions)) {
    assert(names.has(name), name)
    assert.equal(text.split('*').length % 2, 1, text)
  }
  assert(captions.window.includes('有轨电车'))
  assert(captions.deer.includes('手机和平板'))
  assert(captions.plan.includes('过山车'))
  assert.equal(captions.roll, STUNTS.left.label)
  assert.equal(captions.loop, STUNTS.loop.label)
  assert(captions.table.includes(DISH_IDS.length + ' 道菜谱'))
})

test('the camera follows working vehicles, building edits and meals in the game', t => {
  let now
  t.mock.method(performance, 'now', () => now)
  t.mock.method(Date, 'now', () => 1798423200000 + Math.round(now))
  const inversions = new Set()
  const sizes = new Set()
  const courses = new Set()
  const served = []
  let cleared = false, undo = false, heart = false, soup = false
  for (const { name, frames } of cut) {
    if (name === 'cover') continue
    now = 1000
    const { frame, game } = scene(name)
    const { s, ui } = game
    for (let i = -5; i < frames; i++) {
      now += 1000 / fps
      const camera = frame(i, frames)
      for (const field of ['x', 'y', 'z', 'pitch', 'yaw', 'span']) assert(Number.isFinite(camera[field]), name)
      assert(camera.span > 0)
      if (i < 0) continue
      if (name === 'deer' && ui.heart?.kind === 'deer') heart = true
      if (name === 'connect' && i === frames - 1) {
        const { stops, nodes, lines } = game.trams
        assert.equal(stops, 2)
        assert.equal(lines.length, 1)
        assert(!nodes.has('19,26'), 'auto-link must go around the tree')
      }
      if (['window', 'depart', 'bridge', 'coast', 'sunset'].includes(name)) {
        assert.equal(ui.activity?.kind, 'tram')
        assert.equal(ui.activity.waiting, false)
        if (i === frames - 1) assert.equal(ui.activity.car.at, -1)
      }
      if (name === 'clear') {
        if (!s.island.items['15,27'] && !s.island.items['26,31']) cleared = true
        if (cleared && s.island.items['15,27'] && s.island.items['26,31']) undo = true
      }
      if (name === 'grade' && i === frames - 1) {
        assert(ui.coaster.course)
        assert(ui.coaster.path.some(tile => tile.drive === 'boost'))
        assert(ui.coaster.path.some(tile => tile.drive === 'brake'))
      }
      if (ui.activity?.kind === 'coaster') {
        const { car, course } = ui.activity
        if (Math.cos(car.pitch) * Math.cos(car.roll) < -0.8) inversions.add(course.sections[car.index].feature)
      }
      if (name === 'rooms') sizes.add(s.house.space)
      if (name === 'stairs' && i === frames - 1) assert.deepEqual(s.loft.stairs, { x: 1, z: 3, rot: 1 })
      if (name === 'cook' && s.bag.番茄鱼汤 === 1) soup = true
      if (name === 'table') {
        const dishes = s.room.items['5,2'].dishes
        if (dishes.length !== served.length) served.push(dishes.at(-1))
        courses.add(dishes.length)
      }
    }
  }
  assert(heart && cleared && undo && soup)
  assert.deepEqual(inversions, new Set(['left', 'loop']))
  assert.deepEqual([...sizes], ['small', 'medium', 'large'])
  assert.deepEqual([...courses], [1, 2, 3, 4])
  assert.deepEqual(served, ['番茄鱼汤', '香煎鱼排', '草莓果酱', '缤纷水果沙拉'])
})

test('the published MP4 carries the complete picture and stereo soundtrack', t => {
  const path = fileURLToPath(new URL('../promo/tide/SeaBreeze-0.5.2.mp4', import.meta.url))
  assert(statSync(path).size > 0)
  const probe = spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', path], { encoding: 'utf8' })
  if (probe.error?.code === 'ENOENT') return t.skip('Install ffprobe to examine the encoded streams')
  assert.equal(probe.status, 0, probe.stderr)
  const { streams } = JSON.parse(probe.stdout)
  const video = streams.find(s => s.codec_type === 'video')
  const audio = streams.find(s => s.codec_type === 'audio')
  assert.deepEqual([video.codec_name, video.width, video.height, video.pix_fmt], ['h264', 1920, 1080, 'yuv420p'])
  assert.equal(video.avg_frame_rate, fps + '/1')
  assert.equal(Number(video.nb_frames), duration * fps)
  assert.deepEqual([audio.codec_name, audio.sample_rate, audio.channels], ['aac', '48000', 2])
  for (const stream of [video, audio]) assert(Math.abs(Number(stream.duration) - duration) < 1 / fps)
})
