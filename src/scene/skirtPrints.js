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
  fade(ctx, tintHex(color, 0.16), tintHex(color, -0.16))
  // Sweeping spring breeze ribbons carrying falling white & blush sakura blossoms
  ctx.strokeStyle = '#ffffff36'
  ctx.lineWidth = 2.4
  for (let row = 0; row < 2; row++) {
    ctx.beginPath()
    for (let x = 0; x <= 512; x += 4) ctx.lineTo(x, 48 + row * 34 + 10 * Math.sin((x * tau) / 128 + row * 1.6))
    ctx.stroke()
  }
  for (let i = 0; i < 8; i++) {
    const x = i * 64
    blossom(ctx, x + 22, 74, 13.5, '#ffffff', '#ffd65c', 5)
    blossom(ctx, x + 50, 42, 9.5, '#ffe0ec', '#ffd65c', 5)
    for (const [dx, y, a] of [
      [8, 92, 0.55],
      [42, 88, -0.75],
      [34, 26, 0.82],
      [56, 66, -0.35],
    ])
      oval(ctx, '#fff2f7', x + dx, y, 3, 6.2, a)
  }
  // Crisp ivory & gold spring outing hem border
  ctx.fillStyle = '#fff9f0'
  ctx.fillRect(0, 113, 512, 15)
  ctx.fillStyle = gold
  ctx.fillRect(0, 115, 512, 2.5)
  ctx.fillStyle = tintHex(color, -0.28)
  ctx.fillRect(0, 122, 512, 6)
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

function cloverPrint(ctx, color) {
  fade(ctx, tintHex(color, 0.34), color)
  // Soft spring gingham checks
  ctx.fillStyle = '#ffffff26'
  for (let i = 0; i < 16; i++) ctx.fillRect(i * 32, 0, 14, 128)
  for (let j = 0; j < 4; j++) ctx.fillRect(0, j * 32, 512, 14)
  // Clovers & tiny white spring daisies
  for (let i = 0; i < 8; i++) {
    const x = i * 64
    for (const [dx, y, r, leaves] of [
      [18, 72, 10, 4],
      [48, 42, 8.5, 3],
    ]) {
      for (let k = 0; k < leaves; k++) {
        const a = (k * tau) / leaves + 0.4
        oval(ctx, '#468d4b', x + dx + Math.sin(a) * r * 0.54, y - Math.cos(a) * r * 0.54, r * 0.38, r * 0.52, a)
        oval(ctx, '#7ac668', x + dx + Math.sin(a) * r * 0.46, y - Math.cos(a) * r * 0.46, r * 0.22, r * 0.34, a)
      }
      oval(ctx, '#386f3e', x + dx, y, r * 0.16)
    }
    blossom(ctx, x + 46, 86, 8.5, '#fffdf5', '#ffcb4d', 6)
    blossom(ctx, x + 16, 30, 6.5, '#fffdf5', '#ffcb4d', 6)
  }
  ctx.fillStyle = ivory
  ctx.fillRect(0, 113, 512, 15)
  for (let i = 0; i < 32; i++) {
    const cx = i * 16 + 8
    oval(ctx, ivory, cx, 113, 8.2, 7.5)
    oval(ctx, color, cx, 117, 2.1, 2.6)
  }
}

function wisteriaPrint(ctx, color) {
  fade(ctx, tintHex(color, -0.06), tintHex(color, 0.54))
  // Cascading wisteria racemes dripping gently down the long skirt
  for (let i = 0; i < 8; i++) {
    const x = i * 64 + 32
    const len = i % 2 ? 78 : 96
    ctx.strokeStyle = '#5c7c56'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.quadraticCurveTo(x + (i % 2 ? 4 : -4), len * 0.5, x, len)
    ctx.stroke()
    for (let row = 0; row < 10; row++) {
      const t = row / 9
      const y = 8 + t * (len - 6)
      const spread = (1 - t * 0.72) * 14
      const col = row < 3 ? '#7c5bb8' : row < 7 ? '#b797ea' : '#f4ecff'
      oval(ctx, col, x - spread * 0.55, y, 4.4, 6.2, 0.28)
      oval(ctx, col, x + spread * 0.55, y + 1, 4.4, 6.2, -0.28)
      oval(ctx, row > 5 ? '#ffffff' : '#d6c1f8', x, y + 3, 4.2, 5.8)
    }
    oval(ctx, gold, x + 22, 54 + (i % 2) * 18, 2.5, 4, 0.6)
    oval(ctx, '#fff8ff', x - 20, 74 - (i % 2) * 12, 2.2, 3.6, -0.5)
  }
  ctx.fillStyle = tintHex(color, -0.34)
  ctx.fillRect(0, 116, 512, 12)
  ctx.fillStyle = gold
  ctx.fillRect(0, 118, 512, 2.5)
}

function fireworksPrint(ctx, color) {
  fade(ctx, tintHex(color, -0.24), tintHex(color, 0.08))
  // Shimmering summer festival night-water ripples near the lower skirt
  ctx.strokeStyle = '#7da2e042'
  ctx.lineWidth = 1.8
  for (let row = 0; row < 2; row++) {
    ctx.beginPath()
    for (let x = 0; x <= 512; x += 4) ctx.lineTo(x, 96 + row * 12 + 3.5 * Math.sin((x * tau) / 64 + row * 2))
    ctx.stroke()
  }
  const palettes = [
    ['#ff7a96', '#ffe378'],
    ['#7ae8e2', '#fff8d4'],
    ['#ffb35c', '#ff6d7a'],
    ['#c5a3ff', '#ffe994'],
  ]
  for (let i = 0; i < 8; i++) {
    const cx = i * 64 + 32
    const cy = i % 2 ? 42 : 66
    const r = i % 2 ? 17 : 22
    const [c1, c2] = palettes[i % palettes.length]
    ctx.lineCap = 'round'
    for (let k = 0; k < 12; k++) {
      const a = (k * tau) / 12
      ctx.strokeStyle = k % 2 ? c1 : c2
      ctx.lineWidth = 1.7
      ctx.beginPath()
      ctx.moveTo(cx + Math.sin(a) * r * 0.28, cy + Math.cos(a) * r * 0.28)
      ctx.lineTo(cx + Math.sin(a) * r, cy + Math.cos(a) * r)
      ctx.stroke()
      oval(ctx, c2, cx + Math.sin(a) * (r + 3.5), cy + Math.cos(a) * (r + 3.5), 1.9)
    }
    oval(ctx, '#fffef2', cx, cy, 3)
    // Tiny red festival goldfish swimming below
    const gx = i * 64 + 18,
      gy = 98 + (i % 2) * 8
    oval(ctx, '#ff594d', gx, gy, 6.2, 3.6, -0.1)
    oval(ctx, '#ff9885', gx + 7.5, gy - 1.5, 4.2, 2.1, -0.5)
    oval(ctx, '#ff9885', gx + 7.5, gy + 1.8, 4.2, 2.1, 0.5)
  }
  ctx.fillStyle = '#d9424b'
  ctx.fillRect(0, 116, 512, 12)
  ctx.fillStyle = gold
  ctx.fillRect(0, 118, 512, 2.5)
}

function citrusPrint(ctx, color) {
  fade(ctx, tintHex(color, 0.42), color)
  for (let i = 0; i < 8; i++) {
    const x = i * 64
    // Juicy lemon & lime slices with crisp citrus wedges
    for (const [dx, y, r, rind, pulp] of [
      [22, 74, 15, '#ffcf33', '#fff078'],
      [50, 42, 11, '#79cc52', '#c8f084'],
    ]) {
      oval(ctx, '#3e965c', x + dx + r * 0.8, y - r * 0.65, 4, 8.5, 0.78)
      oval(ctx, rind, x + dx, y, r)
      oval(ctx, '#fffef5', x + dx, y, r * 0.82)
      oval(ctx, pulp, x + dx, y, r * 0.68)
      ctx.strokeStyle = '#fffef5'
      ctx.lineWidth = 1.6
      for (let k = 0; k < 6; k++) {
        const a = (k * tau) / 6
        ctx.beginPath()
        ctx.moveTo(x + dx, y)
        ctx.lineTo(x + dx + Math.sin(a) * r * 0.72, y + Math.cos(a) * r * 0.72)
        ctx.stroke()
      }
    }
    // Fizzy white soda bubbles
    for (const [bx, by, br] of [
      [10, 34, 4.2],
      [40, 86, 3.6],
      [56, 70, 2.6],
      [32, 22, 2.4],
    ]) {
      ctx.strokeStyle = '#ffffffcc'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(x + bx, by, br, 0, tau)
      ctx.stroke()
      oval(ctx, '#ffffff', x + bx - br * 0.35, by - br * 0.35, br * 0.28)
    }
  }
  ctx.fillStyle = '#ffe052'
  ctx.fillRect(0, 108, 512, 4)
  ctx.fillStyle = '#fffef7'
  ctx.fillRect(0, 114, 512, 14)
  for (let i = 0; i < 32; i++) oval(ctx, '#fffef7', i * 16 + 8, 114, 8.2, 7)
}

function ginkgoPrint(ctx, color) {
  fade(ctx, tintHex(color, 0.24), tintHex(color, -0.18))
  // Fine subtle autumn tweed lines
  ctx.fillStyle = '#6c42231c'
  for (let i = 0; i < 32; i++) ctx.fillRect(i * 16, 0, 2, 128)
  for (let j = 0; j < 6; j++) ctx.fillRect(0, j * 22, 512, 1.5)
  const ginkgoLeaf = (cx, cy, r, tilt, fill) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(tilt)
    ctx.strokeStyle = '#8b5727'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, r * 0.75)
    ctx.stroke()
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, r, -Math.PI * 0.85, -Math.PI * 0.53)
    ctx.lineTo(0, -r * 0.52)
    ctx.arc(0, 0, r, -Math.PI * 0.47, -Math.PI * 0.15)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  for (let i = 0; i < 8; i++) {
    const x = i * 64
    ginkgoLeaf(x + 22, 82, 16, -0.25, '#ffd445')
    ginkgoLeaf(x + 50, 48, 13, 0.35, '#f4a22b')
    ginkgoLeaf(x + 48, 96, 11, -0.42, '#e27b29')
    oval(ctx, ivory, x + 12, 40, 2.2)
  }
  ctx.fillStyle = '#5e3823'
  ctx.fillRect(0, 111, 512, 17)
  ctx.fillStyle = gold
  ctx.fillRect(0, 114, 512, 2.5)
  ctx.fillRect(0, 121, 512, 2)
}

function osmanthusPrint(ctx, color) {
  fade(ctx, tintHex(color, -0.18), tintHex(color, 0.14))
  // Undulating golden autumn mist curves
  ctx.strokeStyle = '#ffdf8652'
  ctx.lineWidth = 2
  for (let r = 0; r < 2; r++) {
    ctx.beginPath()
    for (let x = 0; x <= 512; x += 4) ctx.lineTo(x, 62 + r * 26 + 8 * Math.sin((x * tau) / 128 + r * 1.4))
    ctx.stroke()
  }
  for (let i = 0; i < 4; i++) {
    const x = i * 128 + 10
    ctx.strokeStyle = '#4c3222'
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(x, 96)
    ctx.quadraticCurveTo(x + 42, 66, x + 98, 72)
    ctx.stroke()
    for (const [dx, y, tilt] of [
      [26, 84, -0.7],
      [64, 65, 0.65],
      [92, 78, -0.8],
    ])
      oval(ctx, '#4f6e44', x + dx, y, 3.6, 8.2, tilt)
    // Clusters of 4-petal golden osmanthus blossoms
    for (const [bx, by] of [
      [34, 72],
      [46, 66],
      [54, 76],
      [78, 60],
      [88, 68],
      [104, 66],
    ])
      blossom(ctx, x + bx, by, 6.5, '#ffd84d', '#fff7c2', 4)
  }
  ctx.fillStyle = '#472b1e'
  ctx.fillRect(0, 110, 512, 18)
  ctx.fillStyle = gold
  ctx.fillRect(0, 113, 512, 2.5)
  for (let i = 0; i < 32; i++) {
    const cx = i * 16 + 8
    ctx.beginPath()
    ctx.moveTo(cx, 118)
    ctx.lineTo(cx + 4, 122)
    ctx.lineTo(cx, 126)
    ctx.lineTo(cx - 4, 122)
    ctx.closePath()
    ctx.fill()
  }
}

function frostPrint(ctx, color) {
  fade(ctx, color, tintHex(color, 0.64))
  // Intricate ice-crystal snowflakes & glittering aqua glints
  ctx.lineCap = 'round'
  for (let i = 0; i < 16; i++) {
    const cx = i * 32 + 16
    const cy = i % 2 ? 78 : 56
    const r = i % 2 ? 12 : 9.5
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1.8
    for (let k = 0; k < 6; k++) {
      const a = (k * tau) / 6
      const ex = cx + Math.sin(a) * r,
        ey = cy + Math.cos(a) * r
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(ex, ey)
      ctx.stroke()
      oval(ctx, '#c8f5ff', ex, ey, 1.8)
    }
    sparkle(ctx, cx + 14, i % 2 ? 36 : 92, 5.5, '#e8fbff')
    oval(ctx, '#ffffffcc', cx - 10, 26 + (i % 3) * 14, 2)
  }
  // Scalloped frosted icicle lace hem
  ctx.fillStyle = '#f2fbff'
  ctx.fillRect(0, 110, 512, 18)
  for (let i = 0; i < 32; i++) {
    const cx = i * 16 + 8
    oval(ctx, '#f2fbff', cx, 110, 8.5, 7)
    oval(ctx, '#8cdcf7', cx, 119, 2.8, 4.2)
  }
}

function plumSnowPrint(ctx, color) {
  fade(ctx, tintHex(color, 0.36), color)
  // Winter crimson plum branches blooming against snowy cream silk
  const bark = '#59332c'
  ctx.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const x = i * 128 + 6
    ctx.strokeStyle = bark
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.moveTo(x, 106)
    ctx.quadraticCurveTo(x + 36, 78, x + 70, 74)
    ctx.quadraticCurveTo(x + 98, 68, x + 114, 42)
    ctx.moveTo(x + 44, 78)
    ctx.lineTo(x + 62, 50)
    ctx.stroke()
    for (const [dx, y, r, col] of [
      [26, 86, 11, '#d9384a'],
      [56, 54, 9.5, '#f06a7c'],
      [74, 76, 10, '#d9384a'],
      [104, 48, 11.5, '#cf2c40'],
      [114, 76, 7.5, '#f48596'],
    ])
      blossom(ctx, x + dx, y, r, col, '#ffd662', 5)
    for (const [sx, sy] of [
      [18, 36],
      [44, 30],
      [88, 28],
      [96, 92],
      [42, 96],
    ])
      oval(ctx, '#ffffff', x + sx, sy, 2.8)
  }
  ctx.fillStyle = '#c43140'
  ctx.fillRect(0, 110, 512, 18)
  ctx.fillStyle = gold
  ctx.fillRect(0, 113, 512, 2.8)
  ctx.fillRect(0, 122, 512, 3)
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
  clover: cloverPrint,
  wisteria: wisteriaPrint,
  yukataSkirt: fireworksPrint,
  citrus: citrusPrint,
  ginkgo: ginkgoPrint,
  osmanthus: osmanthusPrint,
  frostSkirt: frostPrint,
  plumSnow: plumSnowPrint,
}

// One repeat wraps the full circumference. Leave the seam at the back.
export function skirtPrint(style, color) {
  const ctx = canvas2d(1024, 256)
  ctx.scale(2, 2)
  prints[style](ctx, color)
  return ctx.canvas
}
