import { rand } from '../game/catalog.js'
import { parseHexSRGB } from './geometry.js'
import { canvas2d, tau } from './shapes.js'

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const mix = (a, b, t) => a + (b - a) * t

function rgbCss(r, g, b, a = 1) {
  const R = Math.round(clamp01(r) * 255)
  const G = Math.round(clamp01(g) * 255)
  const B = Math.round(clamp01(b) * 255)
  return a >= 0.999 ? `rgb(${R},${G},${B})` : `rgba(${R},${G},${B},${clamp01(a).toFixed(3)})`
}

function mixRgb(a, b, t) {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}

// Pure atmosphere visibility weights for unit tests & sky rendering.
// Night darkness stays opaque regardless of clouds/rain so daytime clouds never leak
// into rainy nights, while stars fade completely beneath rainclouds.
export function skyLayerAlpha(day, cloud = 0, rain = 0) {
  const d = clamp01(day)
  const c = clamp01(cloud)
  const r = clamp01(rain)
  const night = Math.pow(1 - d, 1.48)
  const stars = night * Math.max(0, 1 - c * 0.94 - r * 0.45)
  const deck = clamp01(r * 0.96 + Math.max(0, c - 0.16) * 0.62)
  return { night, stars, deck }
}

// From zenith to horizon, in sRGB. The 3D fog uses the same horizon in linear space.
const bands = [
  // Clear,    twilight, overcast,  night,     stormy night
  [0x48b5f5, 0x898cdb, 0x6687a3, 0x09173d, 0x0e182a],
  [0x8fe0fa, 0xff99a6, 0x85a8c2, 0x142e5e, 0x1d2d45],
  [0xd4f7fa, 0xffd59f, 0xadd1e0, 0x214573, 0x2d3f5b],
].map((row) => row.map(parseHexSRGB))

export function skyPalette({ day, sunset = 0 }, { cloud = 0, rain = 0, snow = 0 } = {}) {
  const { night, stars, deck } = skyLayerAlpha(day, cloud, rain)
  const glow = sunset * (1 - cloud * 0.62)
  const overcast = clamp01(cloud * 0.48 + rain * 0.55)
  const storm = clamp01(rain * 0.85 + cloud * 0.35)
  const [top, mid, horizon] = bands.map(([sun, dusk, grey, moon, dark]) => {
    const light = mixRgb(mixRgb(sun, dusk, glow), grey, overcast)
    const sky = mixRgb(light, [0.93, 0.97, 1], snow * 0.58)
    return mixRgb(sky, mixRgb(moon, dark, storm), night * (1 - 0.55 * glow))
  })
  return {
    top, mid, horizon, stars, deck, glow, day, rain,
    clouds: (1 - night) * (1 - deck) * (1 - snow),
  }
}

export function paintSkyGradient(ctx, { top, mid, horizon }, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.42)
  g.addColorStop(0, rgbCss(...top))
  g.addColorStop(0.52, rgbCss(...mid))
  g.addColorStop(1, rgbCss(...horizon))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

// Horizontal position, height, width and seconds per crossing.
const fairClouds = [
  [-0.12, 0.05, 0.24, 180],
  [0.18, 0.19, 0.14, 224],
  [0.45, 0.025, 0.16, 206],
  [0.67, 0.135, 0.2, 188],
  [0.93, 0.065, 0.14, 230],
]

export function createSky(canvas) {
  const ctx = canvas.getContext('2d')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const puff = new Path2D('M0 66Q4 42 37 46Q51 9 92 25C118 -17 174 -3 185 25Q222 14 230 46Q272 42 278 65Q162 73 0 66')
  const wisp = new Path2D('M40 82Q78 75 132 80T220 80Q217 87 104 85Z')
  let starLayer, beacons, cloudSeeds, w, h, frame, lastPalette

  function drawFairClouds(time, alpha, glow) {
    for (const [x, y, width, period] of fairClouds) {
      const left = ((x + 0.28 + (time / period) * 1.32) % 1.32) - 0.28
      ctx.save()
      ctx.translate(left * w, y * h)
      const scale = width * w / 280
      ctx.scale(scale, Math.min(scale, h / 660))
      const g = ctx.createLinearGradient(0, 0, 0, 70)
      g.addColorStop(0, rgbCss(1, 1 - 0.12 * glow, 0.99 - 0.27 * glow))
      g.addColorStop(1, rgbCss(0.89 + 0.11 * glow, 0.97 - 0.28 * glow, 1 - 0.35 * glow, 0.58))
      ctx.fillStyle = g
      ctx.globalAlpha = alpha * 0.96
      ctx.fill(puff)
      ctx.globalAlpha = alpha * 0.65
      ctx.fill(wisp)
      ctx.restore()
    }
  }

  function halo(c, x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, 'rgba(52,78,175,0)')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }

  function resize(width, height, dpr) {
    w = width
    h = height
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    starLayer = null
    lastPalette = null
  }

  function buildStars(dpr) {
    // Bake transparent nebula + static stars layer so clouds can veil stars
    // without thinning out the dark night sky underneath.
    const c = canvas2d(canvas.width, canvas.height)
    const r = rand(9138)
    starLayer = c.canvas
    c.scale(dpr, dpr)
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
      const x = r() * w
      const y = r() * h * 0.315
      const size = (0.37 + 1.06 * r() ** 3) * Math.min(1.48, Math.max(0.78, h / 768))
      c.globalAlpha = (0.45 + r() * 0.55) * (1 - (0.69 * y) / (h * 0.315))
      c.fillStyle = ['#fef5c4', '#fff8e7', '#bddcff', '#dde3ff'][i % 4]
      c.beginPath()
      c.arc(x, y, size, 0, tau)
      c.fill()
      if (i % 12 === 0) beacons.push({ x, y, size: size * 2.7 + 1.65, phase: r() * tau })
    }
  }

  function buildClouds() {
    const cr = rand(48271)
    cloudSeeds = []
    for (let layer = 0; layer < 2; layer++) {
      const count = layer === 0 ? 6 : 7
      for (let i = 0; i < count; i++) {
        cloudSeeds.push({
          layer,
          u: (i + 0.15 + cr() * 0.7) / count,
          yFrac: layer === 0 ? 0.055 + cr() * 0.14 : 0.12 + cr() * 0.18,
          wFrac: (layer === 0 ? 0.28 : 0.2) + cr() * (layer === 0 ? 0.14 : 0.11),
          hFrac: (layer === 0 ? 0.085 : 0.068) + cr() * 0.036,
          speed: layer === 0 ? 0.0045 + cr() * 0.0022 : 0.0095 + cr() * 0.0042,
          puffs: 3 + Math.floor(cr() * 3),
          seed: cr() * 10,
        })
      }
    }
  }

  function drawCloudBank(cx, cy, cw, ch, puffs, seed, topCol, bodyCol, baseCol, alpha) {
    ctx.save()
    ctx.globalAlpha = alpha
    const grad = ctx.createLinearGradient(cx, cy - ch * 0.72, cx, cy + ch * 0.62)
    grad.addColorStop(0, topCol)
    grad.addColorStop(0.55, bodyCol)
    grad.addColorStop(1, baseCol)
    ctx.fillStyle = grad

    // Soft overlapping storybook cloud domes
    ctx.beginPath()
    const baseY = cy + ch * 0.38
    ctx.ellipse(cx, cy + ch * 0.12, cw * 0.52, ch * 0.42, 0, 0, tau)
    for (let k = 0; k < puffs; k++) {
      const t = puffs === 1 ? 0.5 : k / (puffs - 1)
      const px = cx + (t - 0.5) * cw * 0.72
      const arch = 1 - Math.pow((t - 0.5) * 1.85, 2)
      const py = cy - ch * (0.08 + 0.32 * Math.max(0, arch)) + Math.sin(seed + k * 2.1) * ch * 0.07
      const rx = cw * (0.17 + 0.09 * Math.max(0, arch))
      const ry = ch * (0.34 + 0.18 * Math.max(0, arch))
      ctx.moveTo(px + rx, py)
      ctx.ellipse(px, py, rx, ry, 0, 0, tau)
    }
    ctx.fill()

    // Soft flat misty underbelly shadow blended smoothly without a hard oval crease
    const under = ctx.createRadialGradient(cx, baseY - ch * 0.08, ch * 0.05, cx, baseY, cw * 0.48)
    under.addColorStop(0, baseCol)
    under.addColorStop(1, 'rgba(30,45,66,0)')
    ctx.globalAlpha = alpha * 0.42
    ctx.fillStyle = under
    ctx.beginPath()
    ctx.ellipse(cx, baseY, cw * 0.48, ch * 0.22, 0, 0, tau)
    ctx.fill()
    ctx.restore()
  }

  return (palette, time, width, height) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    if (w !== width || h !== height || canvas.width !== Math.round(width * dpr)) resize(width, height, dpr)
    const next = calm.matches ? 0 : Math.floor(time * 12)
    if (frame === next && palette === lastPalette) return
    frame = next
    lastPalette = palette
    if (calm.matches) time = 0

    const { horizon, stars, clouds, glow, day, deck, rain } = palette
    paintSkyGradient(ctx, palette, w, h)
    if (clouds > 0.005) drawFairClouds(time, clouds, glow)

    if (stars > 0.008) {
      if (!starLayer) buildStars(dpr)
      ctx.globalAlpha = stars
      ctx.drawImage(starLayer, 0, 0, w, h)
      for (const { x, y, size, phase } of beacons) {
        const k = 0.73 + 0.27 * Math.sin(time * 1.96 + phase)
        const radius = k * size
        ctx.globalAlpha = k * stars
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

    ctx.globalAlpha = 1
    if (deck > 0.005) {
      if (!cloudSeeds) buildClouds()
      // Faint diagonal misty rain shafts hanging below the distant clouds (visible in chase & camera views).
      if (rain > 0.12) {
        ctx.save()
        const shaftAlpha = rain * mix(0.055, 0.105, day)
        const shaftCol = mixRgb([0.28, 0.38, 0.52], [0.78, 0.88, 0.94], day)
        for (let i = 0; i < 6; i++) {
          const sx = (((i * 0.19 + 0.06 - time * 0.006) % 1.2) + 1.2) % 1.2 - 0.1
          const x0 = sx * w
          const bandW = w * (0.075 + (i % 3) * 0.028)
          const g = ctx.createLinearGradient(x0, h * 0.12, x0 - w * 0.055, h * 0.48)
          g.addColorStop(0, rgbCss(...shaftCol, 0))
          g.addColorStop(0.35, rgbCss(...shaftCol, shaftAlpha))
          g.addColorStop(0.75, rgbCss(...shaftCol, shaftAlpha * 0.55))
          g.addColorStop(1, rgbCss(...shaftCol, 0))
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.moveTo(x0, h * 0.12)
          ctx.lineTo(x0 + bandW, h * 0.12)
          ctx.lineTo(x0 + bandW - w * 0.065, h * 0.48)
          ctx.lineTo(x0 - w * 0.065, h * 0.48)
          ctx.closePath()
          ctx.fill()
        }
        ctx.restore()
      }

      // Two parallax layers of drifting rainclouds moving right-to-left with the wind.
      const backTop = rgbCss(...mixRgb([0.16, 0.23, 0.34], [0.72, 0.81, 0.87], day), 0.92)
      const backBody = rgbCss(...mixRgb([0.12, 0.18, 0.28], [0.56, 0.67, 0.76], day), 0.94)
      const backBase = rgbCss(...mixRgb([0.09, 0.14, 0.22], [0.43, 0.55, 0.65], day), 0.88)

      const foreTop = rgbCss(...mixRgb([0.19, 0.27, 0.39], [0.8, 0.88, 0.93], day), 0.95)
      const foreBody = rgbCss(...mixRgb([0.13, 0.2, 0.31], [0.6, 0.72, 0.8], day), 0.95)
      const foreBase = rgbCss(...mixRgb([0.08, 0.13, 0.21], [0.39, 0.51, 0.62], day), 0.92)

      for (const c of cloudSeeds) {
        const span = 1.45
        const u = (((c.u - time * c.speed) % span) + span) % span - 0.22
        const cx = u * w
        const cy = c.yFrac * h
        const cw = c.wFrac * w
        const ch = c.hFrac * h
        const isBack = c.layer === 0
        const alpha = deck * (isBack ? 0.52 : 0.66) * (0.65 + 0.35 * rain)
        drawCloudBank(
          cx,
          cy,
          cw,
          ch,
          c.puffs,
          c.seed,
          isBack ? backTop : foreTop,
          isBack ? backBody : foreBody,
          isBack ? backBase : foreBase,
          alpha,
        )
      }

      // Soft horizon mist band blending seamlessly into distant 3D rain fog.
      const mistG = ctx.createLinearGradient(0, h * 0.22, 0, h * 0.54)
      mistG.addColorStop(0, rgbCss(...horizon, 0))
      mistG.addColorStop(0.58, rgbCss(...horizon, deck * (0.42 + 0.24 * rain)))
      mistG.addColorStop(1, rgbCss(...horizon, deck * (0.58 + 0.26 * rain)))
      ctx.fillStyle = mistG
      ctx.fillRect(0, h * 0.22, w, h * 0.78)
    }
  }
}
