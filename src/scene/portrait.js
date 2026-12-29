import { ShadowResolution, FogMode } from '@galacean/engine-core'
import { Vector3, Color, Matrix } from '@galacean/engine-math'
import { stage } from './light.js'
import { paintSkyGradient, skyPalette } from './sky.js'
import { library, box, ball, cyl, group, tau, ring, turn, canvas2d, surface, picture } from './shapes.js'
import { playerModel } from './player.js'
import { nature, bloom, leafPair } from './nature.js'
import { cottage, outdoor } from './cottage.js'
import { rand } from '../game/catalog.js'
import { landscape } from './ground.js'

function backdrop(p, engine, season = '春') {
  const ctx = canvas2d(1120)
  const area = { w: 20, h: 20, ground: Array(400).fill('grass'), items: {} }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 20; j++) area.ground[i * 20 + j] = 'water'
  for (let i = 8; i < 10; i++) for (let j = 0; j < 20; j++) area.ground[i * 20 + j] = 'sand'
  landscape(ctx, area, { inside: false, house: { x: 13, z: 10 } }, season)
  picture(p, surface(engine, ctx.canvas), 0, -0.016, -4, 20, 20).rotation.x = -turn
  const r = rand(888)
  const hillA = season === '秋' ? '#d4a65a' : season === '冬' ? '#b8d7ea' : '#7ecf95'
  const hillB = season === '秋' ? '#be8653' : season === '冬' ? '#9bc2da' : '#7abfaf'
  for (let i = 0; i < 12; i++) {
    const x = -18 + i * 3.6
    ball(p, i % 2 ? hillA : hillB, x, -1.22, -19 + r() * 2, 3.56, 1.93 + r() * 1.3, 3.2, 16)
  }
  for (const [x, y, z, s] of [
    [-5, 3.37, -8, 1.2],
    [0.11, 2.83, -8, 0.76],
    [4.6, 4.2, -11, 1.03],
    [9, 2.41, -9, 0.72],
    [1.9, 4.1, -16, 0.36],
  ]) {
    const g = group(p, x, y, z).setScale(s)
    for (const [a, b, c] of [
      [-1.01, 0.06, 0.429],
      [-0.541, 0.204, 0.549],
      [0.058, 0.362, 0.697],
      [0.748, 0.182, 0.451],
      [1.19, 0.035, 0.361],
    ])
      ball(g, '#fffef6', a, b, 0, c, c * 0.888, c, 16)
    ball(g, '#fffef5', 0, 0, 0, 1.676, 0.273, 0.41)
  }
  for (const [id, x, z, s] of [
    ['apple', -2.812, -2.29, 1.068],
    ['orange', 2.95, -1.57, 1.052],
    ['pine', -4.41, -3.05, 0.839],
    ['pine', -0.01, -4.71, 0.539],
    ['pine', -1.03, -4.66, 0.489],
    ['orange', -4.6, 0.079, 1],
    ['pine', 5.41, -3.4, 1],
  ]) {
    nature(group(p, x, 0, z).setScale(s), { id }, season)
  }
  cottage(group(p, 2.15, 0, -4.28).setRotation(0, -0.188, 0).setScale(0.729), 0)
  for (let i = 0; i < 13; i++) outdoor(group(p, (i - 6) * 0.777, 0, -2.122).setScale(0.78), 'fence')
  for (let i = 0; i < 19; i++) {
    const x = (i - 9) * 0.609,
      z = -1.587 + Math.cos(i * 3.27) * 0.26
    if (Math.abs(x) > 0.79)
      nature(group(p, x, 0, z).setScale(0.66 + 0.29 * r()), { id: i % 3 ? 'bush' : 'hydrangea' }, season)
  }
  for (let i = 0; i < 80; i++) {
    const x = r() * 10 - 5,
      z = r() * 3.85 - 2.04
    if (Math.hypot(x, z) < 1.34) continue
    const g = group(p, x, 0, z).setScale(0.35 + r() * 0.512)
    nature(g, { id: ['daisy', 'daisy', 'tulip', 'sunflower', 'poppy', 'mushroom'][i % 6] }, season)
  }
  for (let i = 0; i < 60; i++) {
    const x = r() * 7 - 3.5,
      z = r() * 4 - 2
    if (Math.hypot(x, z) > 1.21) leafPair(p, x, 0.033, z, 0.49 + r() * 0.35)
  }
}
function podium(p) {
  cyl(p, '#87502e', 0, 0.102, 0, 1.098, 0.186, 1.062, 56)
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    box(
      p,
      ['#ab6436', '#bc773d', '#b46c35', '#9f5935'][i % 4],
      1.032 * Math.sin(a),
      0.111,
      1.032 * Math.cos(a),
      0.21,
      0.206,
      0.122,
      0.038,
    ).rotation.y = a
  }
  cyl(p, '#e4994d', 0, 0.234, 0, 1.113, 0.08, 1.089, 56)
  cyl(p, '#ffda8d', 0, 0.278, 0, 1.034, 0.026, 1.02, 56)
  for (let i = 0; i < 6; i++) ring(p, '#eeb773', -0.046, 0.291, 0, 0.143 * i + 0.16, 0.009, 48).rotation.x = turn
  for (const d of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = d * (0.979 + i * 0.068),
        z = 0.667 - 0.014 * i
      leafPair(p, x, 0.097 + (i % 2) * 0.069, z, 0.85)
    }
    for (const [x, y, z, s] of [
      [1, 0.164, 0.752, 0.769],
      [1.163, 0.254, 0.645, 0.935],
      [1.324, 0.121, 0.655, 0.637],
    ]) {
      bloom(p, x * d, y, z, d === 1 || s === 0.769 ? '#fffdf2' : '#ffba37', s, 7)
    }
  }
}
const ZONES = {
  full: { y: 1.245, zoom: 1 },
  head: { y: 1.56, zoom: 1.38 },
  upper: { y: 1.34, zoom: 1.18 },
  shoes: { y: 0.72, zoom: 1.36 },
}

export async function createPortrait(canvas, bg, initial, season = '春') {
  const { engine, scene, camera, root } = await stage(canvas)
  // Keep a clear daytime backdrop for accurate outfit colours.
  const sky = skyPalette({ day: 1 })
  const locked = matchMedia(
    '(orientation:portrait) and (pointer:coarse), (orientation:portrait) and (max-width:760px)',
  )
  const lib = library(engine)
  const world = lib.spawn(root, 'Garden', (p) => backdrop(p, engine, season))
  const prop = lib.spawn(root, 'Stump', podium)
  scene.shadowResolution = ShadowResolution.Medium
  scene.shadowDistance = 11
  camera.fieldOfView = 30
  const focus = new Vector3(0, 1.245, 0)
  const player = { x: 0, z: 0, angle: 0 }
  const idle = { moving: false, tool: 'hand', swing: 0 }
  let avatar,
    time = 1.72,
    frame,
    last = performance.now(),
    stopped = false,
    baseDist = 6.39,
    camY = 1.245,
    targetY = 1.245,
    camZoom = 1,
    targetZoom = 1
  function dress(look) {
    avatar?.dispose()
    avatar = playerModel(root, lib, { ...look }, true, player.angle)
  }
  dress(initial)
  function aimCamera(distVal, yVal) {
    focus.y = yVal
    camera.entity.transform.setPosition(0, yVal + 0.208 * distVal, distVal)
    camera.entity.transform.lookAt(focus)
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h || stopped) return
    const scale = Math.min(2, Math.max(1, window.devicePixelRatio || 1), 1850 / w)
    engine.canvas.width = bg.width = Math.round(w * scale)
    engine.canvas.height = bg.height = Math.round(h * scale)
    const fraction = parseFloat(getComputedStyle(canvas.parentElement).getPropertyValue('--center')) / 100
    camera.resetProjectionMatrix()
    camera.aspectRatio = w / h
    const space = Math.min(1, (2 * fraction * w) / h / 1.01)
    baseDist = 6.39 / space
    aimCamera(baseDist, 1.245)
    const m = new Matrix()
    m.copyFrom(camera.projectionMatrix)
    m.elements[8] = 1 - 2 * fraction
    camera.projectionMatrix = m
    world.isActive = true
    prop.isActive = avatar.root.isActive = false
    scene.fogMode = FogMode.Linear
    scene.fogColor =
      season === '冬'
        ? new Color(0.84, 0.92, 0.98, 1)
        : season === '秋'
          ? new Color(0.92, 0.89, 0.84, 1)
          : new Color(0.68, 0.933, 0.982, 1)
    scene.fogStart = baseDist + 0.218
    scene.fogEnd = baseDist + 16
    engine.update()
    const ctx = bg.getContext('2d')
    paintSkyGradient(ctx, sky, bg.width, bg.height)
    ctx.drawImage(canvas, 0, 0)
    scene.fogMode = FogMode.None
    world.isActive = false
    prop.isActive = avatar.root.isActive = true
    draw(0)
  }
  function draw(dt) {
    const rate = dt ? 1 - Math.exp(-8.5 * dt) : 1
    camY += (targetY - camY) * rate
    camZoom += (targetZoom - camZoom) * rate
    aimCamera(baseDist / camZoom, camY)
    avatar(player, time, dt, idle)
    avatar.root.transform.setPosition(0, 0.298, 0)
    engine.update()
  }
  function tick(now) {
    if (stopped) return
    const dt = Math.max(0, Math.min(0.07, (now - last) / 1000))
    last = now
    time += dt
    if (canvas.clientWidth && canvas.clientHeight && !document.hidden && !locked.matches) draw(dt)
    frame = requestAnimationFrame(tick)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  frame = requestAnimationFrame(tick)
  return {
    dress,
    faceBack(back) {
      player.angle = back ? Math.PI : 0
    },
    focusOn(zone = 'full') {
      const z = ZONES[zone] || ZONES.full
      targetY = z.y
      targetZoom = z.zoom
    },
    rotate(delta) {
      player.angle += delta
    },
    dispose() {
      stopped = true
      observer.disconnect()
      cancelAnimationFrame(frame)
      engine.destroy()
    },
  }
}
