import { createGame } from '../src/game/play.js'
import { freshWorld } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'
import { outfits } from '../src/game/outfits.js'
import { createIsland } from '../src/scene/island.js'

// Drive the real game and renderer at a fixed simulation step. Only the
// browser's frame intervals and submission times use the wall clock.
window.runBench = async (frames, inspect) => {
  let seed = 12345, time = 0
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  Date.now = () => 1798300800000 + Math.round(time * 1000)
  const canvas = document.body.appendChild(document.createElement('canvas'))
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'
  const s = { ...freshWorld(), sound: false, look: { ...defaultLook(), ...outfits.fireworks } }
  Object.assign(s.player, { x: 20, z: 27, angle: Math.PI })
  const game = createGame(s, { setItem() {} })
  game.appearance = () => s.look
  const island = await createIsland(canvas, game, document.createElement('canvas'), { live: true })
  const gl = canvas.getContext('webgl2')
  inspect?.init(gl)
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  const next = () => new Promise(requestAnimationFrame)
  const scenes = {}
  for (const scene of ['overview', 'chase']) {
    const chase = scene === 'chase'
    game.ui.chase = chase
    game.ui.zoom = s.zoom = chase ? 1.5 : 1
    // Lock in the starting camera yaw before horizontal input turns the player.
    island.render(0, time)
    const intervals = [], submit = []
    await next()
    let start = performance.now()
    for (let i = -360; i < frames; i++) {
      // A clear horizontal path across the starter island, reversing every second.
      const phase = (i + 360) % 120
      game.stick.x = chase ? (phase < 60 ? 1 : -1) : 0
      time += 1 / 60
      game.tick(1 / 60, time * 1000)
      island.render(1 / 60, time)
      const end = performance.now()
      if (inspect && i >= 0) inspect.frame(scene, i)
      const x = 20 + (chase ? Math.min(phase + 1, 119 - phase) * 5.6 / 60 : 0)
      if (s.inside || Math.abs(s.player.z - 27) > 0.01 || Math.abs(s.player.x - x) > 0.01)
        throw new Error('Unexpected route at ' + scene + ' frame ' + i)
      await next()
      const now = performance.now()
      if (i >= 0) {
        intervals.push(now - start)
        submit.push(end - start)
      }
      start = now
    }
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw new Error('WebGL error in ' + scene)
    scenes[scene] = { intervals, submit }
  }
  const resolution = [canvas.width, canvas.height]
  island.dispose()
  return { scenes, gpu, resolution }
}
