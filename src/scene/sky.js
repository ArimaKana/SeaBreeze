import { rand } from '../game/catalog.js'
import { canvas2d, tau } from './shapes.js'

// A static star field behind the transparent world canvas, plus a few
// independently twinkling points. Nothing is drawn over trees or roofs.
export function nightSky(canvas) {
  const ctx = canvas.getContext('2d')
  let backdrop, beacons, w, h, frame
  function halo(c, x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, 'rgba(52,78,175,0)')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  function rebuild(width, height) {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    w = width
    h = height
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const c = canvas2d(canvas.width, canvas.height),
      r = rand(9138)
    backdrop = c.canvas
    c.scale(dpr, dpr)
    const sky = c.createLinearGradient(0, 0, 0, 0.32 * h)
    sky.addColorStop(0, '#0c1645')
    sky.addColorStop(0.5, '#1a2a61')
    sky.addColorStop(1, '#203064')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 24; i++) {
      const x = r() * w
      halo(
        c,
        x,
        (0.242 - (x / w) * 0.284 + 0.146 * (r() - 0.5)) * h,
        h * (0.06 + r() * 0.199),
        i % 2 ? '#9b70fa23' : '#3878ea25',
      )
    }
    beacons = []
    const n = Math.max(165, Math.round((w * h) / 3600))
    for (let i = 0; i < n; i++) {
      const x = r() * w,
        y = r() * h * 0.315
      const size = (0.37 + 1.06 * r() ** 3) * Math.min(1.48, Math.max(0.78, h / 768))
      c.globalAlpha = (0.45 + r() * 0.55) * (1 - (0.69 * y) / (h * 0.315))
      c.fillStyle = ['#fef5c4', '#fff8e7', '#bddcff', '#dde3ff'][i % 4]
      c.beginPath()
      c.arc(x, y, size, 0, tau)
      c.fill()
      if (i % 12 === 0) beacons.push({ x, y, size: size * 2.7 + 1.65, phase: r() * tau })
    }
    frame = -1
  }
  return ({ day }, time, width, height, cloud = 0) => {
    const opacity = (1 - day) ** 1.49 * (1 - cloud * 0.78)
    canvas.style.opacity = opacity
    if (opacity < 0.005) return
    if (w !== width || h !== height) rebuild(width, height)
    const next = Math.floor(time * 12)
    if (frame === next) return
    frame = next
    ctx.globalAlpha = 1
    ctx.drawImage(backdrop, 0, 0, w, h)
    for (const { x, y, size, phase } of beacons) {
      const k = 0.73 + 0.27 * Math.sin(time * 1.96 + phase),
        radius = k * size
      ctx.globalAlpha = k
      halo(ctx, x, y, radius * 3.3, '#8cbdffb0')
      ctx.fillStyle = '#fff7d7'
      ctx.beginPath()
      ctx.moveTo(x, y - radius * 1.5)
      for (const [dx, dy] of [
        [0.23, -0.25],
        [1, 0],
        [0.23, 0.25],
        [0, 1.5],
        [-0.23, 0.25],
        [-1, 0],
        [-0.23, -0.25],
      ])
        ctx.lineTo(x + dx * radius, y + dy * radius)
      ctx.closePath()
      ctx.fill()
    }
  }
}
