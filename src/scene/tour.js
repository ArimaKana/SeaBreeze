import { createIsland } from './island.js'
import { createGame } from '../game/play.js'
import { createTour, keepInView } from '../game/tour.js'
import { elevation } from '../game/landform.js'
import { clamp } from '../game/catalog.js'
import { smooth } from './geometry.js'

const STAY = 9.5
const FADE = 0.75
// How each kind of stop is framed: [visible height, height of the aim, pitch].
const LENS = {
  home: [7.4, 1.75, 17],
  friend: [3.5, 0.95, 20],
  garden: [6, 1.3, 23],
  shore: [6.2, 1.35, 18],
  brook: [6.4, 1.2, 23],
}

// The island behind the start page: the player's own, at its own hour and
// season, with its animals going about their day. It runs on a copy of the
// save, so nothing that happens here is kept.
export async function startTour(canvas, sky, save, look) {
  const s = JSON.parse(JSON.stringify(save))
  Object.assign(s, { inside: false, upstairs: false, chase: false, sound: false })
  // The islander waves from the doorstep.
  Object.assign(s.player, { x: s.house.x, z: s.house.z + 2.35, angle: -0.12 })
  const game = createGame(s, { setItem() {} })
  game.appearance = () => look
  const next = createTour(s, game.animals)
  const stage = await createIsland(canvas, game, sky, { portrait: true, live: true })
  const locked = matchMedia(
    '(orientation:portrait) and (pointer:coarse), (orientation:portrait) and (max-width:760px)',
  )
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let stop = next(),
    left = 0,
    time = 0,
    prev = performance.now(),
    frame
  const eye = {}
  function shoot(dt) {
    const [span, rise, pitch] = LENS[stop.kind],
      tall = stop.kind === 'home' ? 1 + s.house.level * 0.075 : 1,
      { x, z } = stop.at
    // Glide after an animal instead of copying each step it takes.
    const ease = left ? 1 - Math.exp(-2.2 * dt) : 1
    const floor = elevation(s.island, Math.round(x), Math.round(z))
    for (const [axis, to] of Object.entries({ x, z, floor })) eye[axis] = left ? eye[axis] + (to - eye[axis]) * ease : to
    const along = calm.matches ? 0 : (left / STAY - 0.5) * stop.turn
    const yaw = stop.yaw + along * 7,
      turn = (yaw * Math.PI) / 180
    // The title hangs on the left, so what the camera came for sits right of it.
    const wide = canvas.clientWidth / Math.max(1, canvas.clientHeight)
    const slide = along * 1.5 - span * tall * wide * 0.11
    return {
      x: eye.x + Math.cos(turn) * slide,
      z: eye.z - Math.sin(turn) * slide,
      y: eye.floor + rise * tall,
      span: span * tall,
      pitch,
      yaw,
    }
  }
  function render(dt) {
    stage.render(dt, time, shoot(dt))
    canvas.style.opacity = Math.min(smooth(0, FADE, left), 1 - smooth(STAY - FADE, STAY, left))
  }
  function tick(now) {
    const dt = clamp((now - prev) / 1000, 0, 0.09)
    prev = now
    if (!document.hidden && !locked.matches) {
      keepInView(s, stop)
      game.tick(dt, now)
      render(dt)
      time += dt
      left += dt
      if (left >= STAY) {
        stop = next()
        left = 0
      }
    }
    frame = requestAnimationFrame(tick)
  }
  tick(prev)
  function dispose() {
    cancelAnimationFrame(frame)
    stage.dispose()
  }
  return {
    dispose,
    // Leaves the current view as a picture and lets go of the scene, so the
    // game does not have to load next to a second one.
    freeze(picture) {
      stage.render(0, time, shoot(0))
      picture.width = canvas.width
      picture.height = canvas.height
      picture.getContext('2d').drawImage(canvas, 0, 0)
      dispose()
    },
  }
}
