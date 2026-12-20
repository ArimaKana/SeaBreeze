import { canvas2d, tau } from './shapes.js'
import { tintHex } from './geometry.js'

const ivory = '#fff9e6'
const gold = '#ffdc82'

function oval(ctx, color, x, y, rx, ry = rx, angle = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, angle, 0, tau)
  ctx.fillStyle = color
  ctx.fill()
}

function blossom(ctx, x, y, r, color, center, petals) {
  for (let i = 0; i < petals; i++) {
    const a = (i * tau) / petals
    oval(ctx, color, x + r * 0.57 * Math.sin(a), y - r * 0.57 * Math.cos(a), r * 0.29, r * 0.52, a)
  }
  oval(ctx, center, x, y, r * 0.37)
}

function fade(ctx, top, bottom) {
  const dye = ctx.createLinearGradient(0, 0, 0, 128)
  dye.addColorStop(0, top)
  dye.addColorStop(1, bottom)
  ctx.fillStyle = dye
  ctx.fillRect(0, 0, 512, 128)
}

function frosting(ctx, color) {
  fade(ctx, tintHex(color, -0.14), tintHex(color, 0.25))
  ctx.fillStyle = ivory
  ctx.fillRect(0, 109, 512, 19)
  ctx.fillRect(0, 99, 512, 3)
  for (let i = 0; i < 32; i++) {
    const x = i * 16 + 8
    oval(ctx, ivory, x, 112, 8.4, 13)
    oval(ctx, color, x, 114, 2.1, 4)
    oval(ctx, ivory, x, i % 2 ? 44 : 72, 2.8, 6)
  }
}

function plum(ctx, color) {
  fade(ctx, tintHex(color, 0.74), color)
  const ink = tintHex(color, -0.61)
  ctx.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const x = i * 128 + 4
    ctx.strokeStyle = ink
    ctx.lineWidth = 2.7
    ctx.beginPath()
    ctx.moveTo(x, 118)
    ctx.quadraticCurveTo(x + 31, 83, x + 61, 86)
    ctx.quadraticCurveTo(x + 88, 85, x + 101, 50)
    ctx.moveTo(x + 36, 89)
    ctx.lineTo(x + 48, 63)
    ctx.moveTo(x + 76, 80)
    ctx.lineTo(x + 109, 82)
    ctx.stroke()
    for (const [dx, y, tilt] of [
      [26, 97, 0.2],
      [56, 75, 0.9],
      [88, 60, -0.65],
      [99, 88, -0.9],
    ])
      oval(ctx, ink, x + dx, y, 3, 7, tilt)
    for (const [dx, y, r] of [
      [30, 88, 10],
      [47, 61, 6],
      [68, 84, 7],
      [97, 57, 11],
      [111, 82, 5],
    ])
      blossom(ctx, x + dx, y, r, ivory, '#ec9c56', 5)
    oval(ctx, ivory, x + 65, 51, 2.5, 4, 0.72)
    oval(ctx, ivory, x + 14, 71, 2.5, 4, -0.9)
  }
  ctx.fillStyle = ink
  ctx.fillRect(0, 113, 512, 15)
  ctx.fillStyle = gold
  ctx.fillRect(0, 116, 512, 2)
  ctx.fillRect(0, 124, 512, 4)
}

function sparkle(ctx, x, y, r, color) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    const size = i % 2 ? r * 0.32 : r
    ctx.lineTo(x + Math.sin(a) * size, y + Math.cos(a) * size * 1.38)
  }
  ctx.fillStyle = color
  ctx.fill()
}

function starlight(ctx, color) {
  fade(ctx, tintHex(color, -0.42), tintHex(color, 0.16))
  ctx.strokeStyle = gold
  ctx.lineWidth = 1.6
  for (let j = 0; j < 2; j++) {
    ctx.beginPath()
    for (let i = 0; i <= 512; i++) ctx.lineTo(i, 88 + 12 * Math.cos((i * tau) / 128 + j * Math.PI))
    ctx.stroke()
  }
  for (let i = 0; i < 8; i++) {
    const x = i * 64
    sparkle(ctx, x + 32, 88, i % 2 ? 6 : 10, gold)
    sparkle(ctx, x + 13, i % 2 ? 39 : 54, 6, ivory)
    sparkle(ctx, x + 46, i % 2 ? 61 : 28, 3, gold)
    for (const [dx, y] of [
      [7, 65],
      [30, 46],
      [23, 24],
      [52, 70],
      [55, 37],
      [59, 106],
      [16, 102],
    ])
      oval(ctx, ivory, x + dx, y, 1.6)
  }
  ctx.fillStyle = gold
  ctx.fillRect(0, 114, 512, 2)
  ctx.fillRect(0, 121, 512, 7)
}

function tartan(ctx, color) {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 512, 128)
  for (const [ink, opacity, offset, width] of [
    ['#291b36', 0.57, 0, 14],
    [ivory, 0.47, 20, 6],
    ['#ffcc77', 0.86, 6, 1.6],
  ]) {
    ctx.fillStyle = ink
    ctx.globalAlpha = opacity
    for (let i = 0; i < 16; i++) ctx.fillRect(i * 32 + offset, 0, width, 128)
    for (let i = 0; i < 3; i++) ctx.fillRect(0, i * 44 + offset * 1.375, 512, width * 1.375)
  }
}

function meadow(ctx, color) {
  fade(ctx, tintHex(color, 0.31), color)
  for (let i = 0; i < 8; i++) {
    const x = i * 64
    oval(ctx, '#518152', x + 38, 92, 4.2, 10, -1.04)
    oval(ctx, '#76a450', x + 42, 82, 4, 9, 1.06)
    blossom(ctx, x + 24, 78, 14, ivory, '#e79526', 8)
    blossom(ctx, x + 54, 43, 9, ivory, '#e79526', 7)
    oval(ctx, ivory, x + 15, 28, 2.7)
    oval(ctx, ivory, x + 57, 92, 2.7)
    oval(ctx, ivory, x + 5, 58, 2.2)
    oval(ctx, ivory, x + 32, 52, 2.2)
  }
  ctx.fillStyle = ivory
  ctx.fillRect(0, 109, 512, 4)
  ctx.fillRect(0, 120, 512, 8)
}

function sakuraPrint(ctx, color) {
  fade(ctx, tintHex(color, 0.48), color)
  for (let i = 0; i < 8; i++) {
    const x = i * 64
    blossom(ctx, x + 22, 68, 14, '#fff4f8', '#ffcf6e', 5)
    blossom(ctx, x + 50, 38, 10, '#ffe3ee', '#ffcf6e', 5)
    for (const [dx, y, a] of [
      [8, 92, 0.5],
      [42, 86, -0.7],
      [34, 24, 0.8],
      [56, 66, -0.3],
    ])
      oval(ctx, '#fff0f6', x + dx, y, 3.2, 6, a)
  }
  ctx.fillStyle = ivory
  ctx.fillRect(0, 114, 512, 14)
  for (let i = 0; i < 32; i++) oval(ctx, ivory, i * 16 + 8, 114, 8.2, 7.5)
}

function seaWavePrint(ctx, color) {
  fade(ctx, tintHex(color, 0.52), color)
  // Layered scalloped ocean waves along the lower skirt
  for (const [rowY, fill, r] of [
    [82, tintHex(color, 0.22), 18],
    [98, '#f0fbff', 17],
    [110, tintHex(color, -0.18), 16],
  ]) {
    ctx.fillStyle = fill
    for (let i = 0; i < 16; i++) {
      ctx.beginPath()
      ctx.arc(i * 32 + 16, rowY + 12, r, Math.PI, tau)
      ctx.fill()
    }
    ctx.fillRect(0, rowY + 11, 512, 128 - rowY)
  }
  // Tiny pearl bubbles & gold shell accents
  for (let i = 0; i < 16; i++) {
    const x = i * 32 + 16
    oval(ctx, '#fffdf5', x, 46 + (i % 2) * 14, 2.8)
    oval(ctx, gold, x + 8, 105, 4.2, 3.2)
  }
  ctx.fillStyle = '#fff9e6'
  ctx.fillRect(0, 121, 512, 7)
}

function maplePrint(ctx, color) {
  fade(ctx, tintHex(color, 0.14), tintHex(color, -0.18))
  // Fine vertical corduroy ribs
  ctx.fillStyle = '#ffffff16'
  for (let x = 0; x < 512; x += 6) ctx.fillRect(x, 0, 2, 128)
  for (let i = 0; i < 8; i++) {
    const x = i * 64
    for (const [dx, y, r, leafCol] of [
      [20, 74, 12, '#d8452a'],
      [48, 44, 9, '#f59c2d'],
      [52, 88, 8, '#b83226'],
    ]) {
      for (let k = -2; k <= 2; k++) {
        const a = k * 0.56
        oval(ctx, leafCol, x + dx + Math.sin(a) * r * 0.55, y - Math.cos(a) * r * 0.55, r * 0.28, r * 0.65, a)
      }
      oval(ctx, gold, x + dx, y, r * 0.22)
    }
  }
  ctx.fillStyle = tintHex(color, -0.42)
  ctx.fillRect(0, 111, 512, 17)
  ctx.fillStyle = gold
  ctx.fillRect(0, 114, 512, 2.5)
}

function snowflakePrint(ctx, color) {
  fade(ctx, tintHex(color, -0.16), tintHex(color, 0.08))
  // Nordic Fair-Isle diamond band + crisp 6-point snowflakes + plush cream hem
  ctx.fillStyle = '#fffaf248'
  for (let i = 0; i < 32; i++) {
    const cx = i * 16 + 8
    ctx.beginPath()
    ctx.moveTo(cx, 54)
    ctx.lineTo(cx + 6, 62)
    ctx.lineTo(cx, 70)
    ctx.lineTo(cx - 6, 62)
    ctx.closePath()
    ctx.fill()
  }
  ctx.strokeStyle = '#ffffff'
  ctx.lineCap = 'round'
  for (let i = 0; i < 16; i++) {
    const cx = i * 32 + 16,
      cy = i % 2 ? 84 : 88,
      r = i % 2 ? 9 : 11
    ctx.lineWidth = 2
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3
      ctx.beginPath()
      ctx.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r)
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      ctx.stroke()
    }
    oval(ctx, '#fff9ee', cx, 36 + (i % 2) * 10, 2.4)
  }
  ctx.fillStyle = '#f8fbff'
  ctx.fillRect(0, 108, 512, 20)
  for (let i = 0; i < 32; i++) oval(ctx, '#f8fbff', i * 16 + 8, 108, 9, 7)
}

export const prints = {
  tiers: frosting,
  blossom: plum,
  gala: starlight,
  plaid: tartan,
  field: meadow,
  sakura: sakuraPrint,
  breeze: seaWavePrint,
  corduroy: maplePrint,
  winter: snowflakePrint,
}

// One repeat wraps the full circumference. Leave the seam at the back.
export function skirtPrint(style, color) {
  const ctx = canvas2d(1024, 256)
  ctx.scale(2, 2)
  prints[style](ctx, color)
  return ctx.canvas
}
