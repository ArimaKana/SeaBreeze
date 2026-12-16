import { Vector3 } from '@galacean/engine-math'
import { stage } from '../src/scene/light.js'
import { library, cyl } from '../src/scene/shapes.js'
import { playerModel } from '../src/scene/player.js'
import { defaultLook } from '../src/game/look.js'

const eyes = {
  side: [4, 0.75, 0.01],
  front: [0.01, 0.9, 4],
  back: [0.01, 1.6, -4],
  quarter: [3, 1.2, 2.4],
  high: [0.6, 3.4, 2.6],
}
// The sole under the heel and under the ball of the foot, in a shoe's own space.
const soles = [
  [0, -0.105, -0.1],
  [0, -0.105, 0.14],
]
const at = (entity, p) => new Vector3(...p).transformCoordinate(entity.transform.worldMatrix)

// Contact sheet of the player across one full stride, to tune the gait by eye.
// Each row has a speed in tiles per second and may have a look and a tool. Next to the pictures it returns how far the planted foot
// slides and how deep a sole sinks, both in tiles.
export async function render({ rows, view = 'side', cell = 220, frames = 12 }) {
  const canvas = document.createElement('canvas')
  const { engine, root, camera, scene } = await stage(canvas)
  scene.castShadows = false
  engine.canvas.width = engine.canvas.height = cell
  const lib = library(engine)
  camera.isOrthographic = true
  camera.orthographicSize = 0.98
  camera.entity.transform.setPosition(...eyes[view])
  camera.entity.transform.lookAt(new Vector3(0, 0.76, 0))
  const floor = lib.spawn(root, 'floor', (p) => {
    for (let i = -2; i < 3; i++) cyl(p, i % 2 ? '#a8d48a' : '#9ac97c', 0, -0.011, i * 0.5, 0.5, 0.02, 0.5, 4).rotation.y = Math.PI / 4
  }, false, true)
  const sheet = document.createElement('canvas')
  sheet.width = cell * frames
  sheet.height = cell * rows.length
  const ctx = sheet.getContext('2d')
  ctx.fillStyle = '#dff3e4'
  ctx.fillRect(0, 0, sheet.width, sheet.height)
  ctx.font = '13px sans-serif'
  const dt = 1 / 240
  const report = rows.map(({ v, look, tool = 'hand' }, row) => {
    const player = { x: 0, z: 0, angle: 0 }
    const ui = { moving: v > 0, velocity: v, tool, swing: 0 }
    const tick = playerModel(root, lib, { ...defaultLook(), ...look }, false, 0)
    const shoes = [-1, 1].map((s) => tick.root.findByName('shoe' + s))
    let time = 0
    const step = () => {
      player.z += v * dt
      time += dt
      tick(player, time, dt, ui)
    }
    const landing = () => {
      for (let i = 0; i < 2000; i++) {
        step()
        if (tick.strike === 1) return time
      }
      return time
    }
    for (let i = 0; i < 480; i++) step()
    const from = v ? landing() : time
    const period = v ? landing() - from : 2.4
    const trail = []
    let next = 0
    const begin = time
    while (time - begin < period - 1e-6) {
      if (time - begin >= (next / frames) * period - 1e-6 && next < frames) {
        camera.entity.transform.setPosition(eyes[view][0], eyes[view][1], eyes[view][2] + player.z)
        floor.transform.setPosition(0, 0, Math.round(player.z))
        engine.update()
        ctx.drawImage(canvas, next * cell, row * cell)
        ctx.fillStyle = '#35543c'
        if (!next) ctx.fillText(v + ' 格/秒  一个步幅 ' + period.toFixed(2) + ' 秒', 6, row * cell + 15)
        next++
      }
      trail.push(shoes.map((shoe) => soles.map((p) => at(shoe, p))))
      step()
    }
    // A planted sole is the lower end of a shoe while it touches the ground.
    let slide = 0,
      planted = 0,
      low = 1,
      air = 0
    for (let i = 1; i < trail.length; i++) {
      let touching = false
      for (const f of [0, 1])
        for (const e of [0, 1]) {
          const a = trail[i - 1][f][e],
            b = trail[i][f][e]
          low = Math.min(low, b.y)
          if (b.y < 0.022 && a.y < 0.022 && b.y <= trail[i][f][1 - e].y + 1e-4) {
            slide += Math.abs(b.z - a.z)
            planted += v * dt
            touching = true
          }
        }
      if (!touching) air++
    }
    tick.dispose()
    return { v, period: +period.toFixed(3), slide: +(slide / (planted || 1)).toFixed(3), lowest: +low.toFixed(3), airborne: +(air / trail.length).toFixed(2) }
  })
  engine.destroy()
  return { report, picture: sheet.toDataURL('image/png').split(',')[1] }
}
