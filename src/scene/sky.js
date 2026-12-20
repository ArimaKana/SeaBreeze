import { rand } from '../game/catalog.js'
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

// Unified sky canvas behind the transparent WebGL scene:
// - Clear night: deep indigo sky, soft nebula halos, and twinkling stars.
// - Overcast & rainy weather (day, dusk, or night): drifting painterly raincloud
//   layers, delicate distant rain shafts, and horizon mist seamlessly matching fog.
export function nightSky(canvas) {
  const ctx = canvas.getContext('2d')
  let starLayer, beacons, cloudSeeds, w, h, frame
  let lastStamp = ''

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

    // Seed two parallax bands of stylized soft rainclouds.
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
    frame = -1
    lastStamp = ''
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

  return ({ day, sunset = 0 }, time, width, height, cloud = 0, rain = 0) => {
    const { night, stars, deck } = skyLayerAlpha(day, cloud, rain)
    const active = night > 0.005 || deck > 0.005
    canvas.style.opacity = active ? '1' : '0'
    if (!active) return
    if (w !== width || h !== height) rebuild(width, height)

    const next = Math.floor(time * 12)
    const stamp = `${day.toFixed(2)}|${sunset.toFixed(2)}|${cloud.toFixed(2)}|${rain.toFixed(2)}`
    if (frame === next && stamp === lastStamp) return
    frame = next
    lastStamp = stamp

    ctx.clearRect(0, 0, w, h)

    // 1. Night sky base (always covers daytime sky cleanly when day -> 0, even during heavy rain).
    if (night > 0.005) {
      const stormMix = clamp01(rain * 0.85 + cloud * 0.35)
      const nTop = mixRgb([0.047, 0.086, 0.271], [0.055, 0.094, 0.165], stormMix)
      const nMid = mixRgb([0.102, 0.165, 0.38], [0.114, 0.176, 0.271], stormMix)
      const nHor = mixRgb([0.125, 0.188, 0.392], [0.176, 0.247, 0.357], stormMix)
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.56)
      g.addColorStop(0, rgbCss(...nTop))
      g.addColorStop(0.42, rgbCss(...nMid))
      g.addColorStop(1, rgbCss(...nHor))
      ctx.globalAlpha = night
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    }

    // 2. Clear-night stars & twinkling beacons (fully hidden behind rainclouds).
    if (stars > 0.008) {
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

    // 3. Overcast & rainy sky deck + drifting cloud layers + horizon rain mist.
    if (deck > 0.005) {
      const sunsetTint = sunset * (1 - cloud * 0.55)
      // Harmonize horizon color directly with linear->sRGB fogColor in light.js.
      let zenCol = mixRgb([0.075, 0.122, 0.205], [0.405, 0.525, 0.625], day)
      let midCol = mixRgb([0.122, 0.188, 0.292], [0.525, 0.655, 0.745], day)
      let horCol = mixRgb([0.176, 0.247, 0.357], [0.632, 0.762, 0.832], day)
      if (sunsetTint > 0.01) {
        zenCol = mixRgb(zenCol, [0.38, 0.35, 0.48], sunsetTint * 0.45)
        midCol = mixRgb(midCol, [0.56, 0.47, 0.54], sunsetTint * 0.48)
        horCol = mixRgb(horCol, [0.76, 0.61, 0.56], sunsetTint * 0.52)
      }

      // Smooth full-height sky wash so daytime sunny breeze.svg clouds never peek through rain.
      const washAlpha = clamp01(rain * 0.92 + Math.max(0, cloud - 0.18) * 0.52) * (0.28 + 0.72 * day)
      if (washAlpha > 0.008) {
        const sg = ctx.createLinearGradient(0, 0, 0, h * 0.58)
        sg.addColorStop(0, rgbCss(...zenCol))
        sg.addColorStop(0.46, rgbCss(...midCol))
        sg.addColorStop(1, rgbCss(...horCol))
        ctx.globalAlpha = washAlpha
        ctx.fillStyle = sg
        ctx.fillRect(0, 0, w, h)
      }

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
      mistG.addColorStop(0, rgbCss(...horCol, 0))
      mistG.addColorStop(0.58, rgbCss(...horCol, deck * (0.42 + 0.24 * rain)))
      mistG.addColorStop(1, rgbCss(...horCol, deck * (0.58 + 0.26 * rain)))
      ctx.globalAlpha = 1
      ctx.fillStyle = mistG
      ctx.fillRect(0, h * 0.22, w, h * 0.78)
    }

    ctx.globalAlpha = 1
  }
}
