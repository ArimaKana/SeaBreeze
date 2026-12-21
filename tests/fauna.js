import { Vector3 } from '@galacean/engine-math'
import { stage } from '../src/scene/light.js'
import { library, cyl } from '../src/scene/shapes.js'
import { animalRig } from '../src/scene/animals.js'
import { animalRoster, animalKinds } from '../src/game/catalog.js'
import { habits, delight, seats } from '../src/scene/moves.js'

// Contact sheet of every animal across one stride, to tune the gait by eye.
// `mode` is idle, stroll, walk or run; `only` keeps a single kind for a closer look
// and `view` is quarter (default), side, front or high (the in-game angle).
// Mode `turn` turns each animal around on the spot instead, to judge its shape
// from every side, and `acts` has one of each kind do everything it knows: its
// habits, then how it shows joy, then how it sits at tea.
export async function render({ mode = 'walk', only = null, cell = 150, frames = 8, view = 'quarter' } = {}) {
  const canvas = document.createElement('canvas')
  const { engine, root, camera, scene } = await stage(canvas)
  scene.castShadows = false
  engine.canvas.width = cell
  engine.canvas.height = cell
  const lib = library(engine)
  const eye = { quarter: [2.5, 0.95, 1.35], side: [3, 0.42, 0.01], front: [0.01, 0.55, 3], high: [0.9, 2.6, 2.0] }[view] || [2.5, 0.95, 1.35]
  camera.isOrthographic = true
  // Framed for the largest of them (deer, alpaca and fanned peacock) so sizes
  // compare across rows.
  camera.orthographicSize = 0.94
  camera.entity.transform.setPosition(eye[0], eye[1], eye[2])
  camera.entity.transform.lookAt(new Vector3(0, 0.62, -0.08))
  lib.spawn(root, 'floor', (p) => cyl(p, '#a8d48a', 0, -0.011, 0, 1.0, 0.02, 1.0, 40), false, true)
  const acting = mode === 'acts'
  const list = animalRoster.filter((a, i) => (!only || a.kind === only) && (!acting || animalRoster.findIndex((b) => b.kind === a.kind) === i))
  if (acting) frames = 14
  const turning = mode === 'turn'
  const sheet = document.createElement('canvas')
  sheet.width = cell * frames
  sheet.height = cell * list.length
  const ctx = sheet.getContext('2d')
  ctx.fillStyle = '#dff3e4'
  ctx.fillRect(0, 0, sheet.width, sheet.height)
  ctx.font = '13px sans-serif'
  ctx.fillStyle = '#35543c'
  const speed = { idle: 0, turn: 0, acts: 0, stroll: 0.55, walk: 1, run: 1.9 }[mode] ?? 1
  const dt = 1 / 120
  list.forEach((r, row) => {
    const a = { ...r, x: 0, z: 0, angle: 0, joy: 0 }
    const rig = animalRig(lib, root, a, animalRoster.indexOf(r))
    rig.dress()
    const v = speed * animalKinds[a.kind].speed
    let time = 0
    const step = () => {
      a.z += v * dt
      time += dt
      return rig.tick(a, time, dt)
    }
    if (acting) {
      const shows = [...habits[r.kind].map(([what]) => what), '+' + delight[r.kind], ...(seats[r.kind] ? ['seat'] : [])]
      shows.slice(0, frames / 2).forEach((what, n) => {
        a.joy = 0
        a.seated = what === 'seat'
        rig.perform(what[0] === '+' || a.seated ? null : what)
        for (const part of [0, 1]) {
          for (let i = 0; i < (part ? 37 : 110); i++) {
            if (what[0] === '+') a.joy = 1
            step()
          }
          engine.update()
          ctx.drawImage(canvas, (n * 2 + part) * cell, row * cell)
          ctx.fillText(part ? what : r.name, (n * 2 + part) * cell + 6, row * cell + 15)
        }
        rig.perform(null)
        a.joy = 0
        for (let i = 0; i < 90; i++) step()
      })
      rig.entity.destroy()
      return
    }
    // Settle into the stride first, then space the frames over one cycle.
    for (let i = 0; i < 240; i++) step()
    const start = step()
    let phase = start
    for (let f = 0; f < frames; f++) {
      if (turning) rig.entity.transform.setRotation(0, (f / frames) * 360, 0)
      else while (phase < start + (f / frames) * Math.PI * 2) phase = step()
      engine.update()
      ctx.drawImage(canvas, f * cell, row * cell)
      ctx.fillText(r.name, f * cell + 6, row * cell + 15)
    }
    rig.entity.destroy()
  })
  engine.destroy()
  return sheet.toDataURL('image/png').split(',')[1]
}
