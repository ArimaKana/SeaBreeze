import { cut, fps } from './cut.js'
import { stickers } from '../../src/ui/stickers.js'

// Asterisks mark the words in the warm accent colour.
export const captions = {
  coast: '海边通车啦！',
  window: '坐上*有轨电车*，去吹吹海风',
  title: '小岛有了新名字',
  deer: '手机和平板上的*小动物*回来啦！',
  connect: '选好起点和终点，轨道*自动绕开障碍*',
  depart: '两站相连，电车*自动发车*',
  bridge: '下一站，*游乐园！*',
  clear: '*5 × 5 笔刷*批量拆除',
  plan: '画个闭环，造一座*过山车*',
  grade: '分段调坡，再加上*加速和刹车*',
  roll: '左翻滚',
  loop: '垂直回环',
  home: '玩累了，*回家开饭！*',
  rooms: '套内面积',
  stairs: '*楼梯*也能移动和旋转',
  cook: '*两颗番茄*，一条鱼',
  soup: '热腾腾的*番茄鱼汤*出锅啦！',
  table: '*13 道菜谱*，今晚摆哪四道？',
  sunset: '明天，换条路去看海吧',
  cover: '坐完过山车，回家开饭！',
}
const W = 1920, H = 1080
const ink = '#104d56', milk = '#fffcee', yellow = '#ffe485', coral = '#ff885a'
const clamp = x => Math.min(1, Math.max(0, x))
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t))
const bounce = t => 1 + 2.25 * (clamp(t) - 1) ** 3 + 1.25 * (clamp(t) - 1) ** 2

async function asset(url) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}
function font(c, size) {
  c.font = '800 ' + size + 'px "PingFang SC", "Hiragino Sans GB", sans-serif'
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineCap = 'round'
}
function star(c, x, y, r, color = yellow) {
  c.save()
  c.translate(x, y)
  c.scale(r * 0.84, r)
  c.fillStyle = color
  c.beginPath()
  c.moveTo(0, -1)
  for (let n = 0; n < 4; n++) {
    c.quadraticCurveTo(0.14, -0.14, 1, 0)
    c.rotate(Math.PI / 2)
  }
  c.closePath()
  c.lineWidth = 0.16
  c.strokeStyle = milk
  c.stroke()
  c.fill()
  c.restore()
}
// Typeset the entire line before stroking it, so the border never covers a neighbour.
function words(c, raw, x, y, size, border = ink) {
  font(c, size)
  const bits = raw.split('*')
  const widths = bits.map(s => c.measureText(s).width)
  const width = widths.reduce((a, b) => a + b)
  if (width > W - 150) throw Error('Text exceeds title safe area: ' + raw)
  const text = bits.join('')
  c.save()
  c.strokeStyle = border
  c.lineWidth = size * 0.185
  c.shadowColor = '#072f4270'
  c.shadowBlur = size * 0.18
  c.shadowOffsetY = size * 0.11
  c.strokeText(text, x, y + size * 0.045)
  c.restore()
  c.strokeStyle = border
  c.lineWidth = size * 0.165
  c.strokeText(text, x, y)
  let left = x - width / 2
  bits.forEach((s, i) => {
    c.fillStyle = c.strokeStyle = i % 2 ? yellow : '#fffff5'
    c.lineWidth = size * 0.038
    c.strokeText(s, left + widths[i] / 2, y)
    c.fillText(s, left + widths[i] / 2, y)
    left += widths[i]
  })
  return width
}
function ticket(c, x, y, label, size, fill = ink, color = milk) {
  font(c, size)
  const w = c.measureText(label).width + 2.6 * size
  const h = size * 1.75
  c.save()
  c.translate(x, y)
  c.fillStyle = fill
  c.strokeStyle = milk
  c.lineWidth = 5
  c.beginPath()
  c.roundRect(-w / 2, -h / 2, w, h, h * 0.45)
  c.stroke()
  c.fill()
  c.fillStyle = color
  c.fillText(label, 0, -1)
  for (const d of [-1, 1]) {
    c.fillStyle = yellow
    c.beginPath()
    c.arc((w / 2 - 0.59 * size) * d, 0, size * 0.115, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}
function animate(c, x, y, t, wait, paint) {
  const phase = (t - wait) / 0.42
  if (phase <= 0) return
  c.save()
  c.globalAlpha *= ease(phase * 2.7)
  c.translate(x, y + 24 * (1 - ease(phase)))
  const b = 0.67 + 0.33 * bounce(phase)
  c.scale(b, b)
  paint()
  c.restore()
}
function heading(c, raw, x, y, size, t, tint = '#126c76') {
  c.save()
  c.translate(x, y)
  c.rotate(-0.067)
  const w = words(c, raw, 0, 0, size, tint)
  for (const d of [-1, 1]) {
    const pulse = 1 + 0.18 * Math.sin(6 * t + d)
    star(c, d * (w / 2 + 0.48 * size), -d * size * 0.25, size * 0.19 * pulse)
    star(c, d * (w / 2 + 0.69 * size), -d * size * 0.6, size * 0.1 * pulse, milk)
  }
  c.restore()
}
function caption(c, text, t, end) {
  c.save()
  const alpha = ease((t - 0.03) / 0.21) * ease((end - t - 0.03) / 0.17)
  c.globalAlpha = alpha
  const shade = c.createLinearGradient(0, 780, 0, H)
  shade.addColorStop(0, '#09313b00')
  shade.addColorStop(1, '#08243460')
  c.fillStyle = shade
  c.fillRect(0, 780, W, 300)
  const y = 946 + 30 * (1 - bounce((t - 0.03) / 0.36))
  words(c, text, W / 2, y, 66)
  c.restore()
}
function roomSizes(c, i) {
  const active = i < 32 ? 0 : i < 66 ? 1 : 2
  c.save()
  c.translate(279, 528)
  heading(c, captions.rooms, 0, -101, 67, 1)
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * 120
    const on = active === k
    const r = on ? 57 : 48
    c.beginPath()
    c.arc(x, 30, r, 0, 2 * Math.PI)
    c.fillStyle = on ? '#16727a' : '#f8fff3ad'
    c.fill()
    c.strokeStyle = milk
    c.lineWidth = 6
    c.stroke()
    font(c, on ? 64 : 52)
    c.fillStyle = on ? yellow : ink
    c.fillText('小中大'[k], x, 28)
  }
  font(c, 46)
  c.fillStyle = ink
  c.fillText(['8 × 6 格', '11 × 8 格', '14 × 10 格'][active], 0, 149)
  c.restore()
}
function ingredients(c, t, fish) {
  for (const [j, at] of [12, 29, 51].entries()) {
    animate(c, 184 + j * 166, 168, t, at / fps, () => {
      c.rotate(-0.1 + Math.sin(t * 4 + j) * 0.08)
      c.fillStyle = milk
      c.strokeStyle = '#226b70'
      c.lineWidth = 6
      c.beginPath()
      c.arc(0, 0, 72, 0, Math.PI * 2)
      c.stroke()
      c.fill()
      if (j === 2) {
        c.drawImage(fish, -68, -51, 136, 102)
        return
      }
      c.fillStyle = '#ed5742'
      c.strokeStyle = '#a03c23'
      c.lineWidth = 4
      c.beginPath()
      c.ellipse(0, 7, 46, 40, 0, 0, 2 * Math.PI)
      c.stroke()
      c.fill()
      c.fillStyle = '#538846'
      c.fill(new Path2D('M-6 -25 Q-22 -29 -35 -16 L-15 -16 L-21 -4 Q-6 -9 0 -19 L23 -9 L16 -22 L32 -22 Q23 -32 4 -28 L8 -46 L-3 -48Z'))
      c.fillStyle = '#ffbc96'
      c.beginPath()
      c.ellipse(-29, 6, 6, 10, 0.5, 0, Math.PI * 2)
      c.fill()
    })
  }
}
// A crest of spray crosses the entire cut. Images on either side keep moving.
function surf(c, u) {
  if (u <= 0 || u >= 1) return
  const edge = u <= 0.5 ? 1 - ease(2 * u) : ease(2 * u - 1)
  for (const [n, fill] of ['#47c6be', '#97e7d6', '#fffced'].entries()) {
    const y = (u < 0.5 ? -1 : 1) * (edge * (H + 420) - 235 + n * 52)
    c.beginPath()
    c.moveTo(0, u < 0.5 ? 0 : H)
    for (let x = 0; x <= W; x += 4) {
      const wave = 64 * Math.sin(0.005 * x + u * 6.3) + 24 * Math.cos(x * 0.009 - u * 8) - 0.048 * (x - W / 2)
      c.lineTo(x, (u < 0.5 ? H : 0) + y + wave)
    }
    c.lineTo(W, u < 0.5 ? 0 : H)
    c.closePath()
    c.fillStyle = fill
    c.fill()
  }
}

export async function compositor(canvas, glass) {
  const c = canvas.getContext('2d', { alpha: false })
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 80 60">' + stickers.海鲈鱼 + '</svg>'
  const [cover, logo, fish] = await Promise.all([
    asset('/promo/coaster/coaster-cover-16x9.png'), asset('/src/assets/title-logo.webp'),
    asset('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)),
  ])
  document.body.insertAdjacentHTML('beforeend', glass)
  const mark = document.createElement('canvas')
  mark.width = logo.width
  mark.height = logo.height
  const g = mark.getContext('2d')
  g.filter = 'url(#title-glass)'
  g.drawImage(logo, 0, 0)
  c.imageSmoothingQuality = 'high'
  return async (index, i) => {
    const { name, frames, start } = cut[index]
    const t = i / fps, end = frames / fps
    const text = captions[name]
    const isCover = name === 'cover'
    const frame = isCover ? cover : await asset('/.checks/tide/' + name + '/' + String(i).padStart(3, '0') + '.jpg')
    c.drawImage(frame, 0, 0, W, H)
    c.save()
    if (name === 'coast') {
      animate(c, 459, 301, t, 0.2, () => {
        c.rotate(-0.09)
        words(c, '叮叮！', -105, -99, 89, '#cb573b')
        heading(c, text, 50, 29, 121, t)
      })
    } else if (name === 'title') {
      animate(c, 532, 485, t, 0.13, () => {
        c.rotate(-0.05)
        c.save()
        c.shadowOffsetY = 11
        c.shadowBlur = 16
        c.shadowColor = '#07355375'
        c.drawImage(mark, -463, -155, 926, 310)
        c.restore()
        star(c, 412, -139, 21 + 4 * Math.sin(t * 6))
        star(c, -432, 124, 22 + 6 * Math.cos(t * 7))
      })
      animate(c, 493, 276, t, 0.32, () => heading(c, text, 0, 0, 54, t))
      animate(c, 540, 708, t, 0.54, () => ticket(c, 0, 0, '0.5.0 – 0.5.2  更新回顾', 43))
    } else if (isCover) {
      animate(c, 516, 775, t, 0.27, () => {
        c.rotate(-0.057)
        ticket(c, 0, 0, text, 56)
      })
      animate(c, 501, 922, t, 0.64, () => heading(c, '0.5.2  ·  上岛玩吧！', 0, 0, 52, t))
      for (const [x, y, offset] of [[255, 373, 0], [821, 376, 1.3], [975, 597, 2.8]]) {
        star(c, x, y, 17 + Math.sin(t * 4 + offset) * 10)
      }
    } else if (name === 'rooms') roomSizes(c, i)
    else if (name === 'roll' || name === 'loop') {
      const roll = name === 'roll'
      animate(c, 344, 889, t, 0.03, () => {
        heading(c, text, 0, 0, 85, t, '#bc4d39')
        ticket(c, -29, -108, (roll ? '3' : '5') + ' 格直轨', 39)
      })
    } else if (name === 'bridge') {
      animate(c, W / 2, 913, t, 0.35, () => heading(c, text, 0, 0, 87, t))
    } else if (name === 'clear') {
      caption(c, text, t, end)
      animate(c, W / 2, 402, t, 51 / fps, () => heading(c, '整笔撤销！', 0, 0, 84, t, '#bc4d39'))
    } else if (text) {
      if (name === 'cook') ingredients(c, t, fish)
      caption(c, text, t, end)
    }
    c.restore()
    const now = (start + i) / fps
    for (const at of [6, 22, 38, 59]) surf(c, (now - at + 0.26) / 0.52)
  }
}
