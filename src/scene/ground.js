import { canvas2d } from './shapes.js'
import { floors, rand, isTree, center, size, small } from '../game/catalog.js'
import { levelAt } from '../game/landform.js'
import { ground } from '../game/world.js'
import { seasonColors } from './seasons.js'

function dab(ctx, c, x, y, rx, ry = rx) {
  ctx.fillStyle = c
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}
function grain(ctx, r, w, h, n, colors, water) {
  for (let i = 0; i < n; i++) {
    const x = r() * w,
      y = r() * h
    const c = colors[Math.floor(r() * colors.length)]
    dab(ctx, c, x, y, 0.019 + r() * (water ? 0.173 : 0.039), 0.009 + r() * 0.018)
  }
}
export function tile(ctx, id, x = 0, z = 0) {
  ctx.save()
  ctx.translate(x, z)
  ctx.fillStyle = floors[id][1]
  ctx.fillRect(0, 0, 1.002, 1.002)
  function block(a, b, w, h, c, border = 0.017) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.roundRect(a + border, b + border, w - border * 2, h - border * 2, Math.min(0.052, h * 0.154))
    ctx.fill()
    ctx.fillStyle = '#fff5d340'
    ctx.fillRect(a + 0.03, b + 0.021, w - 0.06, 0.022)
  }
  const r = rand(1293 + x * 657 + z * 737)
  ctx.beginPath()
  ctx.rect(0, 0, 1, 1)
  ctx.clip()
  if (id === 'brick' || id === 'stone') {
    const b = id === 'brick'
    ctx.fillStyle = b ? '#ffcca3' : '#829593'
    ctx.fillRect(0, 0, 1, 1)
    const colors = b ? ['#c57356', '#e6926e', '#d97965'] : ['#b4c2ba', '#bec9bc', '#c6ccc0']
    const n = b ? 4 : 2
    for (let i = 0; i < n; i++)
      for (let j = -1; j < 2; j++) block(j * 0.5 + (i % 2) * 0.25, i / n, 0.5, 1 / n, colors[Math.floor(r() * 3)])
  } else if (id === 'clay') {
    ctx.fillStyle = '#ffca97'
    ctx.fillRect(0, 0, 1, 1)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        block(0.5 * j, 0.5 * i, 0.5, 0.5, i === j ? '#d97d56' : '#ed9161')
        dab(ctx, '#ffe5ae', 0.25 + 0.5 * j, 0.25 + 0.5 * i, 0.049)
      }
  } else if (id === 'fan') {
    for (let i = -1; i < 5; i++)
      for (let j = -1; j < 3; j++) {
        for (let k = 0; k < 3; k++) {
          ctx.beginPath()
          ctx.arc(j * 0.5 + (i % 2) * 0.25, 0.25 * i + 0.346, 0.35 - k * 0.09, Math.PI, Math.PI * 2)
          ctx.fillStyle = ['#559e9b', '#82bbb9', '#9eceba'][k]
          ctx.fill()
          ctx.strokeStyle = '#eff2d5'
          ctx.lineWidth = 0.018
          ctx.stroke()
        }
      }
  } else if (id === 'oak' || id === 'wood') {
    ctx.fillStyle = id === 'oak' ? '#bb8351' : '#a6683d'
    ctx.fillRect(0, 0, 1, 1)
    const colors = id === 'oak' ? ['#eaba81', '#efc589', '#eeb679'] : ['#db955f', '#c9854f', '#e5ab69']
    for (let j = 0; j < 4; j++) {
      if (id === 'wood' && (x + z) % 2 === 0) block(j * 0.25, 0, 0.25, 1, colors[Math.floor(r() * 3)], 0.009)
      else block(0, j * 0.25, 1, 0.25, colors[Math.floor(r() * 3)], 0.009)
    }
    for (let j = 0; j < 7; j++) dab(ctx, '#994b211f', r(), r(), 0.123, 0.011)
  } else grain(ctx, r, 1, 1, 18, ['#55330c26', '#fffae666'], id === 'water')
  ctx.restore()
}
// Join neighboring terrain using rounded outer corners and inverse inner corners.
export function borderPath(a, id) {
  const path = new Path2D(),
    edge = new Path2D(),
    r = 0.465
  const has = (x, z) => ground(a, x, z) === id
  for (let z = 0; z < a.h; z++)
    for (let x = 0; x < a.w; x++) {
      const same = has(x, z)
      for (const dx of [-1, 1])
        for (const dz of [-1, 1]) {
          const c = x + 0.5 + dx * 0.5,
            d = z + 0.5 + dz * 0.5
          const h = has(x + dx, z),
            v = has(x, z + dz),
            diag = has(x + dx, z + dz)
          // At a height change the mesh itself owns the rounded contour.
          const h0 = levelAt(a, x, z)
          const flat =
            levelAt(a, x + dx, z) === h0 && levelAt(a, x, z + dz) === h0 && levelAt(a, x + dx, z + dz) === h0
          // Round a river into the ocean, but don't mistake two ocean
          // neighbors for a river or cut a hole in the beach at a map corner.
          const rimX = x + dx < 0 || x + dx >= a.w,
            rimZ = z + dz < 0 || z + dz >= a.h
          const bend = !h && !v && flat && !rimX && !rimZ
          if (same) {
            path.moveTo(x + 0.5, z + 0.5)
            path.lineTo(c, z + 0.5)
            if (bend) {
              path.lineTo(c, d - r * dz)
              path.quadraticCurveTo(c, d, c - r * dx, d)
              edge.moveTo(c, d - r * dz)
              edge.quadraticCurveTo(c, d, c - r * dx, d)
            } else path.lineTo(c, d)
            if (!h) {
              edge.moveTo(c, z + 0.5)
              edge.lineTo(c, d - (flat && (!v || diag) ? r * dz : 0))
            }
            if (!v) {
              edge.moveTo(x + 0.5, d)
              edge.lineTo(c - (flat && (!h || diag) ? r * dx : 0), d)
            }
            path.lineTo(x + 0.5, d)
            path.closePath()
          } else if (h && v && diag && flat && !(rimX && rimZ)) {
            path.moveTo(c, d)
            path.lineTo(c - r * dx, d)
            path.quadraticCurveTo(c, d, c, d - r * dz)
            edge.moveTo(c - r * dx, d)
            edge.quadraticCurveTo(c, d, c, d - r * dz)
            path.closePath()
          }
        }
    }
  return { path, edge }
}
// A seamless field of broad, meandering patches. Both the ground and the
// overlapping crowns sample this field, so distant grass keeps its colour.
function meadowTexture(px, season) {
  const random = rand(2174)
  const n = 12,
    size = n * px
  const ctx = canvas2d(size),
    img = ctx.createImageData(size, size)
  const noise = (count) => {
    const samples = Float32Array.from({ length: count * count }, () => random() - 0.5)
    const at = (x, y) => samples[(y % count) * count + (x % count)]
    const fade = (v) => v * v * (3 - 2 * v)
    return (u, v) => {
      const x = (u + 2) * count,
        y = (v + 2) * count
      const i = Math.floor(x),
        j = Math.floor(y),
        tx = fade(x - i),
        ty = fade(y - j)
      return (
        (1 - ty) * ((1 - tx) * at(i, j) + tx * at(i + 1, j)) +
        ty * ((1 - tx) * at(i, j + 1) + tx * at(i + 1, j + 1))
      )
    }
  }
  const broad = noise(7),
    tufts = noise(16),
    edges = noise(33),
    warp = noise(9)
  const colors = seasonColors[season].grass.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)))
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let u = x / size,
        v = y / size
      u += 0.071 * warp(u, v)
      v += 0.071 * warp(v, u)
      const t = Math.min(3.999, Math.max(0, 2.29 + broad(u, v) * 3.17 + tufts(u, v) * 1.82 + edges(u, v) * 0.52))
      const k = Math.floor(t),
        f = t - k,
        index = (x + y * size) * 4
      for (let c = 0; c < 3; c++) img.data[index + c] = colors[k][c] * (1 - f) + colors[k + 1][c] * f
      img.data[index + 3] = 255
    }
  ctx.putImageData(img, 0, 0)
  if (season === '冬') {
    ctx.scale(px, px)
    grain(ctx, random, n, n, 1250, ['#ffffffaa', '#86b2d342'])
  }
  return ctx.canvas
}
function surfaceTexture(id, px) {
  const n = 6,
    c = canvas2d(n * px),
    r = rand(4477)
  c.scale(px, px)
  c.fillStyle = floors[id][1]
  c.fillRect(0, 0, n, n)
  if (id === 'water') {
    const depth = c.createLinearGradient(0, 0, n, n)
    depth.addColorStop(0, '#348b71')
    depth.addColorStop(0.5, '#176969')
    depth.addColorStop(1, '#348b71')
    c.fillStyle = depth
    c.fillRect(0, 0, n, n)
  } else grain(c, r, n, n, 560, ['#ffefbf88', '#ca824942', '#ffdea28c', '#a26f3c26'])
  return c.canvas
}
const surfaces = new Map()
export function terrainSurface(id, season = '春') {
  const key = id === 'grass' ? season : id
  if (!surfaces.has(key)) surfaces.set(key, id === 'grass' ? meadowTexture(56, season) : surfaceTexture(id, 56))
  return surfaces.get(key)
}
export function landscape(ctx, a, s, season = '春') {
  const px = ctx.canvas.width / a.w
  ctx.setTransform(px, 0, 0, px, 0, 0)
  if (!s.inside) {
    for (const id of ['grass', 'sand', 'dirt', 'soil', 'water']) {
      const pattern = ctx.createPattern(terrainSurface(id, season), 'repeat')
      pattern.setTransform(new DOMMatrix().scale(1 / 56))
      ctx.fillStyle = pattern
      if (id === 'grass') {
        ctx.fillRect(0, 0, a.w, a.h)
        continue
      }
      const { path, edge } = borderPath(a, id)
      ctx.lineCap = 'round'
      ctx.fill(path)
      ctx.save()
      ctx.clip(path)
      if (id === 'water') {
        // Layered banks, glints and a shallow-water band.
        ctx.lineJoin = 'round'
        const grass = seasonColors[season].grass
        for (const [col, width] of [
          ['#174f45', 0.3],
          [grass[0], 0.182],
          [grass[1], 0.128],
          [grass[3], 0.074],
        ]) {
          ctx.lineWidth = width
          ctx.strokeStyle = col
          ctx.stroke(edge)
        }
      } else {
        ctx.lineWidth = 0.069
        ctx.strokeStyle = '#97633237'
        ctx.stroke(edge)
      }
      ctx.restore()
    }
  }
  for (let z = 0; z < a.h; z++)
    for (let x = 0; x < a.w; x++) {
      const id = ground(a, x, z)
      if (s.inside || !['dirt', 'grass', 'sand', 'water', 'soil'].includes(id)) tile(ctx, id, x, z)
    }
  function shade(x, z, w, h, color) {
    ctx.save()
    ctx.translate(x + 0.5, z + 0.5)
    ctx.scale(w, h)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(0.4, color)
    g.addColorStop(1, '#38453800')
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  if (!s.inside) shade(s.house.x, s.house.z, 3.56, 2.47, '#47412577')
  for (const o of Object.values(a.items)) {
    const { x, z } = center(o),
      [w, h] = size(o.id, o.rot)
    if (o.id === 'bridge') continue
    if (isTree(o) && !o.ready) shade(x + 0.161, z - 0.089, 1.42, 1.261, '#28553056')
    const r = small.includes(o.id) ? 0.445 : 0.637
    shade(x, z, w * r, h * r, '#3c382952')
  }
}
