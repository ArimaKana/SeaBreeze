import { UnlitMaterial } from '@galacean/engine-core'
import { createCanvasTexture, smooth } from './geometry.js'
import { place } from './terrain.js'
import { ground } from '../game/world.js'
import { round, isPlant } from '../game/catalog.js'
import { ball, box, tau, turn, picture, canvas2d, surface } from './shapes.js'

// A camera-facing, unlit heart keeps its silhouette and colour even at dusk.
export function heartEffect(lib, world) {
  const c = canvas2d(256)
  const pink = c.createLinearGradient(0, 30, 0, 226)
  pink.addColorStop(0, '#ff9dad')
  pink.addColorStop(0.52, '#ff597f')
  pink.addColorStop(1, '#e93967')
  c.beginPath()
  c.moveTo(128, 61)
  c.bezierCurveTo(92, 4, 19, 26, 19, 89)
  c.bezierCurveTo(19, 143, 79, 190, 119, 221)
  c.quadraticCurveTo(128, 228, 137, 221)
  c.bezierCurveTo(177, 190, 237, 143, 237, 89)
  c.bezierCurveTo(237, 26, 164, 4, 128, 61)
  c.closePath()
  c.lineJoin = 'round'
  c.lineWidth = 20
  c.strokeStyle = '#fff8ec'
  c.stroke()
  c.fillStyle = pink
  c.fill()
  c.beginPath()
  c.moveTo(46, 84)
  c.quadraticCurveTo(49, 59, 73, 55)
  c.lineWidth = 14
  c.lineCap = 'round'
  c.strokeStyle = '#fff6f3'
  c.stroke()

  const mat = new UnlitMaterial(lib.engine)
  mat.baseTexture = createCanvasTexture(lib.engine, c.canvas)
  mat.isTransparent = true
  const entity = lib.spawn(world, 'heart', (p) => picture(p, mat, 0, 0, 0, 0.46, 0.46), false, false)
  return { entity, mat }
}

// Pooled meshes for tool contact. Timing is relative to the same wind-up
// used by the character, with no timers surviving room changes or pauses.
export function toolEffects(lib, world, curve, avatar) {
  const colors = {
    axe: ['#f9c778', '#cd733d'],
    hammer: ['#f8d678', '#a0b7ba'],
    shovel: ['#9f6145', '#deb572'],
    hand: ['#b2d748', '#78bf50'],
    shell: ['#fff5de', '#ffbed1'],
    rod: ['#83e1f4', '#effcff'],
    can: ['#72d2ed', '#bbefff'],
    net: ['#fff8bb', '#ffcd43'],
  }
  let token,
    pool = [],
    start = 0
  const groups = new Map()
  // Soft rings spread over the tile as the water lands; they stay separate
  // from the droplets so they read as a ground-level answer.
  const rippleTexture = createCanvasTexture(lib.engine, rippleCanvas())
  const ripples = Array.from({ length: 3 }, (_, i) => {
    const mat = surface(lib.engine)
    mat.baseTexture = rippleTexture
    mat.isTransparent = true
    const entity = lib.spawn(
      world,
      'water-ripple-' + i,
      (p) => {
        picture(p, mat, 0, 0, 0, 1.34, 1.34).rotation.x = -turn
      },
      false,
      false,
    )
    entity.isActive = false
    return { entity, mat, at: -1, x: 0, z: 0 }
  })
  function pieces(kind) {
    if (groups.has(kind)) return groups.get(kind)
    const bits = Array.from({ length: 10 }, (_, i) => {
      const piece = lib.spawn(
        world,
        'impact-' + kind + (i % 2),
        (p) => {
          const color = colors[kind][i % 2]
          if (kind === 'axe') box(p, color, 0, 0, 0, 0.121, 0.065, 0.039, 0.015)
          else if (kind === 'hand') ball(p, color, 0, 0, 0, 0.068, 0.024, 0.121, 7)
          else if (kind === 'can' || kind === 'rod') ball(p, color, 0, 0, 0, 0.033, 0.063, 0.033, 7)
          else if (kind === 'net') {
            for (let d = 0; d < 2; d++)
              ball(p, color, 0, 0, 0, 0.021, 0.081, 0.021, 7).rotation.z = (d * Math.PI) / 2
          } else ball(p, color, 0, 0, 0, 0.059, 0.053, 0.052, 5)
        },
        false,
        false,
      )
      piece.isActive = false
      return piece
    })
    groups.set(kind, bits)
    return bits
  }
  return (impact, time, area) => {
    if (token !== impact) {
      for (const piece of pool) piece.isActive = false
      token = impact
      start = time
      pool = impact ? pieces(impact.kind) : []
      for (const [i, ripple] of ripples.entries()) {
        ripple.at = impact?.kind === 'can' ? time + 0.3 + i * 0.085 : -1
        if (ripple.at >= 0) {
          ripple.x = impact.x
          ripple.z = impact.z
        }
      }
    }
    for (const ripple of ripples) {
      const age = ripple.at < 0 ? -1 : time - ripple.at
      ripple.entity.isActive = age >= 0 && age < 0.6
      if (!ripple.entity.isActive) continue
      const k = age / 0.6,
        grow = 1 - Math.pow(1 - k, 2.1),
        scale = 0.34 + 0.9 * grow
      ripple.mat.baseColor.a = 0.86 * Math.pow(1 - k, 1.35)
      const lift = area && ground(area, round(ripple.x), round(ripple.z)) === 'grass' ? 0.14 : 0.08
      place(curve, ripple.entity, ripple.x, ripple.z, 0, lift)
      ripple.entity.transform.setScale(scale, scale, scale)
    }
    if (!pool.length) return
    const { kind, x, z } = token
    const water = kind === 'can',
      leaf = kind === 'hand'
    const elapsed = time - start - (water ? 0.265 : 0.201)
    const spout = water ? avatar.spout() : null
    for (const [i, piece] of pool.entries()) {
      const t = (elapsed - i * (water ? 0.022 : 0.009)) / (water ? 0.34 : leaf ? 0.79 : 0.47)
      piece.isActive = t >= 0 && t < 1
      if (!piece.isActive) continue
      const a = i * 2.39996,
        radius = (0.28 + i * 0.055) * (water ? 0.46 : t)
      let px = x + Math.sin(a) * radius,
        pz = z + Math.cos(a) * radius
      let y = curve.surface(px, pz) + 0.044
      if (water) {
        px = spout.x + (px - spout.x) * t
        pz = spout.z + (pz - spout.z) * t
        y = spout.y + (y - spout.y) * t * t + 0.145 * Math.sin(Math.PI * t)
      } else {
        const lift = leaf ? 1.81 : kind === 'net' ? 0.83 : kind === 'axe' ? 0.68 : kind === 'hammer' ? 0.43 : 0
        y += lift * (1 - t * t) + (0.32 + i * 0.041) * 4 * t * (1 - t)
      }
      const scale = (0.77 + (i % 4) * 0.153) * (1 - smooth(0.61, 1, t))
      piece.transform.setPosition(px, y, pz)
      piece.transform.setScale(scale, scale, scale)
      piece.transform.setRotation(water ? 0 : t * 435, (i * 360) / tau, t * (water ? 27 : 192))
    }
    if (elapsed > 1) pool = []
  }
}
function rippleCanvas() {
  const c = canvas2d(128),
    ctx = c,
    mid = 64
  ctx.filter = 'blur(5px)'
  ctx.strokeStyle = '#8fe6f0a8'
  ctx.lineWidth = 13
  ctx.beginPath()
  ctx.arc(mid, mid, 41, 0, tau)
  ctx.stroke()
  ctx.filter = 'none'
  ctx.strokeStyle = '#f2fdffed'
  ctx.lineWidth = 5.4
  ctx.beginPath()
  ctx.arc(mid, mid, 41, 0, tau)
  ctx.stroke()
  ctx.strokeStyle = '#c9f7fb9e'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(mid, mid, 28, -2.35, -0.55)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(mid, mid, 28, 0.7, 2.1)
  ctx.stroke()
  return c.canvas
}
// A dark damp patch with a few glossy beads stays under every watered
// seedling until it grows up. Drawn once as a shared transparent decal and
// recycled across the island, so large beds do not create extra textures.
export function wetSoil(lib, world, curve) {
  const texture = createCanvasTexture(lib.engine, wetSoilCanvas())
  const mat = surface(lib.engine)
  mat.baseTexture = texture
  mat.isTransparent = true
  mat.baseColor.set(1, 1, 1, 1)
  const patches = Array.from({ length: 96 }, (_, i) => {
    const patch = lib.spawn(
      world,
      'wet-soil-' + i,
      (p) => {
        picture(p, mat, 0, 0, 0, 1.16, 1.1).rotation.x = -turn
      },
      false,
      false,
    )
    patch.isActive = false
    return patch
  })
  const born = new Map()
  return (game, time) => {
    const { s, ui } = game
    if (s.inside || ui.mode === 'build') {
      for (const patch of patches) patch.isActive = false
      return
    }
    const live = new Set(),
      wet = []
    for (const o of Object.values(s.island.items)) if (isPlant(o) && o.ready && o.wet) wet.push(o)
    wet.sort((a, b) => a.z - b.z || a.x - b.x)
    let slot = 0
    for (const o of wet) {
      const id = o.x + ',' + o.z
      live.add(id)
      if (!born.has(id)) born.set(id, time)
      if (slot >= patches.length) continue
      const patch = patches[slot++],
        age = time - born.get(id),
        t = Math.min(1, age / 0.32),
        scale = 1 - 0.32 * Math.pow(1 - t, 3)
      patch.isActive = true
      const lift = ground(s.island, o.x, o.z) === 'grass' ? 0.12 : 0.075
      place(curve, patch, o.x, o.z, (o.x * 73 + o.z * 191) % 360, lift)
      patch.transform.setScale(scale, scale, scale)
    }
    for (const id of born.keys()) if (!live.has(id)) born.delete(id)
    for (let i = slot; i < patches.length; i++) patches[i].isActive = false
  }
}
function wetSoilCanvas() {
  const c = canvas2d(160),
    ctx = c,
    mid = 80
  ctx.save()
  ctx.translate(mid, mid + 2)
  // Irregular damp blotch: a soft central pool with two lobes so the edge
  // reads as soaked earth instead of a perfect disc.
  ctx.filter = 'blur(3.5px)'
  const damp = ctx.createRadialGradient(0, 0, 8, 0, 0, 66)
  damp.addColorStop(0, '#2c2517a8')
  damp.addColorStop(0.48, '#2f2a1b94')
  damp.addColorStop(0.8, '#33312063')
  damp.addColorStop(1, '#38372400')
  ctx.fillStyle = damp
  ctx.beginPath()
  ctx.ellipse(0, 0, 62, 56, 0.05, 0, tau)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(-37, 19, 32, 26, 0.45, 0, tau)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(33, -25, 31, 25, -0.35, 0, tau)
  ctx.fill()
  ctx.filter = 'none'
  // Cool damp rims and scattered little beads.
  ctx.strokeStyle = '#bfeee93d'
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, 0, 48, -2.62, -1.38)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, 49, 0.36, 1.14)
  ctx.stroke()
  const beads = [
    [-19, -13, 15, 9.5, -0.35],
    [18, 15, 10, 6.5, 0.3],
    [9, -28, 6, 4, 0.1],
    [-31, 12, 5, 3.4, 0.6],
  ]
  for (const [x, y, rx, ry, a] of beads) {
    ctx.fillStyle = '#79d9e68f'
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, a, 0, tau)
    ctx.fill()
    ctx.strokeStyle = '#c9f4f47a'
    ctx.lineWidth = 1.7
    ctx.beginPath()
    ctx.ellipse(x - rx * 0.16, y - ry * 0.2, rx * 0.62, ry * 0.5, a, Math.PI * 1.05, Math.PI * 1.72)
    ctx.stroke()
  }
  ctx.fillStyle = '#e9ffffc4'
  for (const [x, y, r] of [
    [-22, -15, 2.1],
    [17, 13, 1.6],
    [-29, 13, 1.3],
  ]) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
  }
  // Speckled grit keeps it grounded in the same hand-painted soil style.
  ctx.fillStyle = '#1c19104d'
  for (const [x, y, r] of [
    [-34, -18, 2.2],
    [26, -8, 1.8],
    [8, 30, 2.4],
    [37, 20, 1.6],
    [-6, -38, 1.5],
  ]) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
  }
  ctx.restore()
  return c.canvas
}
// One decal for each outline and state, independent of scene brightness.
export function aimMarker(lib, world, curve) {
  const markers = []
  for (let i = 0; i < 4; i++) {
    const valid = i % 2 === 1,
      c = canvas2d(160)
    c.lineCap = c.lineJoin = 'round'
    c.beginPath()
    if (i >= 2) c.arc(80, 80, 68, 0, tau)
    else c.roundRect(12, 12, 136, 136, 28)
    c.fillStyle = valid ? '#43efae47' : '#ffbe4934'
    c.fill()
    if (!valid) c.setLineDash([17, 10])
    c.lineWidth = 10
    c.strokeStyle = valid ? '#159e74' : '#c57436'
    c.stroke()
    c.lineWidth = 5
    c.strokeStyle = valid ? '#d9fff2' : '#ffefac'
    c.stroke()
    c.setLineDash([])
    if (valid) {
      c.fillStyle = '#ebfff6'
      for (const [x, z] of [
        [80, 12],
        [80, 148],
        [12, 80],
        [148, 80],
      ]) {
        c.beginPath()
        c.arc(x, z, 7, 0, tau)
        c.fill()
      }
    }
    const mat = new UnlitMaterial(lib.engine)
    mat.baseTexture = createCanvasTexture(lib.engine, c.canvas)
    mat.isTransparent = true
    const marker = lib.spawn(
      world,
      'aim' + i,
      (p) => {
        picture(p, mat, 0, 0, 0, 1.02, 1.02).rotation.x = -turn
      },
      false,
      false,
    )
    marker.isActive = false
    markers.push(marker)
  }
  return (game, time, hidden = false) => {
    const a = hidden ? null : game.toolArea()
    const id = a ? (a.round ? 2 : 0) + Number(a.valid) : -1
    markers.forEach((m, i) => {
      m.isActive = i === id
    })
    if (!a) return
    const marker = markers[id]
    const size = (game.ui.tool === 'net' ? 1.49 : 1) + 0.024 * Math.sin(time * 4.7)
    marker.transform.setScale(size, 1, size)
    const grassy = ground(game.s.island, round(a.x), round(a.z)) === 'grass'
    place(curve, marker, a.x, a.z, 0, a.sea ? -0.056 : grassy ? 0.203 : 0.071)
  }
}

function sandSole() {
  const c = canvas2d(96, 144)
  c.filter = 'blur(3.6px)'
  c.beginPath()
  c.moveTo(28, 103)
  c.bezierCurveTo(30, 81, 13, 64, 19, 37)
  c.bezierCurveTo(25, 9, 71, 10, 76, 39)
  c.bezierCurveTo(79, 59, 64, 75, 69, 102)
  c.bezierCurveTo(73, 134, 25, 137, 28, 103)
  c.closePath()
  c.shadowBlur = 7
  c.shadowColor = '#ffeec299'
  c.shadowOffsetY = 4
  const depth = c.createLinearGradient(0, 19, 0, 125)
  depth.addColorStop(0, '#a06839ae')
  depth.addColorStop(0.27, '#b6794383')
  depth.addColorStop(0.66, '#cc975f55')
  depth.addColorStop(1, '#ad774694')
  c.fillStyle = depth
  c.fill()
  c.clip()
  c.shadowBlur = 0
  c.filter = 'blur(1px)'
  c.fillStyle = '#ffe19b50'
  for (let i = 0; i < 3; i++) c.fillRect(15, 39 + i * 9, 64, 3)
  return c.canvas
}
export function sandPrintNode(p, mat) {
  const node = picture(p, mat, 0, 0.017, 0, 0.277, 0.408)
  // planeGeom puts canvas top (forefoot/toe) at +Y (v = 1). Rotating -90 deg
  // around X alone maps +Y to -Z (backward), opposite the player's +Z facing;
  // spinning 180 deg around Z first keeps the normal at +Y while aiming toes +Z.
  return node.setRotation(-turn, 0, Math.PI)
}
// World-space impressions stay behind when the camera rolls. Recycle a small
// fixed pool and fade the prints as the sand settles.
export function beachSteps(lib, world, curve) {
  const texture = createCanvasTexture(lib.engine, sandSole())
  const tracks = Array.from({ length: 24 }, (_, i) => {
    const mat = surface(lib.engine)
    mat.baseTexture = texture
    mat.isTransparent = true
    const print = lib.spawn(
      world,
      'sand-print' + i,
      (p) => {
        sandPrintNode(p, mat)
      },
      false,
      false,
    )
    print.isActive = false
    return { print, mat, born: -20 }
  })
  const grains = Array.from({ length: 24 }, (_, i) => {
    const piece = lib.spawn(
      world,
      'sand-grain' + (i % 2),
      (p) => ball(p, i % 2 ? '#fff1bc' : '#efb864', 0, 0, 0, 0.04, 0.031, 0.034, 6),
      false,
      false,
    )
    piece.isActive = false
    return { piece, born: -20 }
  })
  // Subtle water splash rings & micro-droplets kicked up when walking in rain.
  const rainRingTex = createCanvasTexture(lib.engine, rippleCanvas())
  const rainRings = Array.from({ length: 8 }, (_, i) => {
    const mat = surface(lib.engine)
    mat.baseTexture = rainRingTex
    mat.isTransparent = true
    const ringEntity = lib.spawn(
      world,
      'rain-step-ring-' + i,
      (p) => {
        picture(p, mat, 0, 0, 0, 0.62, 0.62).rotation.x = -turn
      },
      false,
      false,
    )
    ringEntity.isActive = false
    return { entity: ringEntity, mat, born: -20, x: 0, z: 0, lift: 0.04, power: 1 }
  })
  const rainDrops = Array.from({ length: 18 }, (_, i) => {
    const piece = lib.spawn(
      world,
      'rain-step-drop-' + (i % 2),
      (p) => ball(p, i % 2 ? '#e4f8ff' : '#a8e3f5', 0, 0, 0, 0.028, 0.038, 0.028, 6),
      false,
      false,
    )
    piece.isActive = false
    return { piece, born: -20 }
  })
  let next = 0,
    grain = 0,
    rainRingNext = 0,
    rainDropNext = 0,
    wasAir = false
  return (state, ui, strike, time, ahead = 0.086, rain = 0, seated = false) => {
    const { player, island } = state
    const active = !state.inside && ui.mode === 'walk'
    const land = !seated && wasAir && !ui.air && ui.landing > 0
    wasAir = !seated && !!ui.air
    const step = (side, ahead = 0.086) => {
      const angle = player.angle,
        c = Math.cos(angle),
        d = Math.sin(angle)
      const x = player.x + side * 0.1 * c + ahead * d,
        z = player.z - side * 0.1 * d + ahead * c
      const gType = ground(island, round(x), round(z))
      if (rain > 0.25 && gType !== 'water') {
        const lift = gType === 'grass' ? 0.115 : 0.036
        Object.assign(rainRings[rainRingNext++ % rainRings.length], {
          born: time,
          x,
          z,
          lift,
          power: Math.min(1, rain) * (land ? 1.25 : 0.85),
        })
        const dropCount = land ? 6 : 3
        for (let j = 0; j < dropCount; j++) {
          const a = angle + Math.PI + (j - (dropCount - 1) * 0.5) * 0.78
          Object.assign(rainDrops[rainDropNext++ % rainDrops.length], {
            born: time,
            x,
            z,
            dx: Math.sin(a) * (0.58 + (j % 3) * 0.34),
            dz: Math.cos(a) * (0.58 + (j % 3) * 0.34),
            rise: (land ? 1.95 : 1.28) + 0.26 * (j % 3),
          })
        }
      }
      for (const [dx, dz] of [
        [0, 0],
        [0.103, 0.161],
        [-0.103, 0.161],
        [0.103, -0.161],
        [-0.103, -0.161],
      ]) {
        if (ground(island, round(x + dx * c + dz * d), round(z + dz * c - dx * d)) !== 'sand') return
      }
      Object.assign(tracks[next++ % tracks.length], { born: time, x, z, angle: (angle * 360) / tau + side * 6 })
      for (let j = 0; j < (land ? 10 : 5); j++) {
        const a = angle + Math.PI + (j - 2) * 0.59
        Object.assign(grains[grain++ % grains.length], {
          born: time,
          x,
          z,
          dx: Math.sin(a) * (0.8 + (j % 3) * 0.47),
          dz: Math.cos(a) * (0.8 + (j % 3) * 0.47),
          rise: (land ? 2.22 : 1.4) + 0.34 * (j % 3),
        })
      }
    }
    if (active && !seated && !ui.air) {
      if (land) {
        step(-1)
        step(1)
      } else if (strike) step(strike, ahead)
    }
    for (const t of tracks) {
      const age = time - t.born
      if (!active || (age < 5 && ground(island, round(t.x), round(t.z)) !== 'sand')) t.born = -20
      t.print.isActive = t.born >= 0 && age < 5
      if (!t.print.isActive) continue
      place(curve, t.print, t.x, t.z, t.angle, 0.006)
      t.mat.baseColor.a = 0.694 * (1 - smooth(0.57, 5, age))
    }
    for (const g of grains) {
      const age = time - g.born,
        y = age * (g.rise - 6 * age)
      g.piece.isActive = active && y > 0
      if (!g.piece.isActive) continue
      const size = 1.17 - age * 2.3
      g.piece.transform.setScale(size, size, size)
      g.piece.transform.setPosition(g.x + age * g.dx, curve.surface(g.x, g.z) + 0.036 + y, g.z + age * g.dz)
    }
    for (const r of rainRings) {
      const age = time - r.born
      r.entity.isActive = active && r.born >= 0 && age >= 0 && age < 0.48
      if (!r.entity.isActive) continue
      const k = age / 0.48
      const sc = (0.28 + 0.85 * (1 - Math.pow(1 - k, 2.2))) * r.power
      place(curve, r.entity, r.x, r.z, 0, r.lift)
      r.entity.transform.setScale(sc, sc, sc)
      r.mat.baseColor.a = 0.52 * r.power * Math.pow(1 - k, 1.5)
    }
    for (const d of rainDrops) {
      const age = time - d.born,
        y = age * (d.rise - 6.8 * age)
      d.piece.isActive = active && y > 0
      if (!d.piece.isActive) continue
      const size = Math.max(0.1, 1.05 - age * 2.6)
      d.piece.transform.setScale(size, size, size)
      d.piece.transform.setPosition(d.x + age * d.dx, curve.surface(d.x, d.z) + 0.04 + y, d.z + age * d.dz)
    }
  }
}
