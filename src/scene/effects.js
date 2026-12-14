import { UnlitMaterial } from '@galacean/engine'
import { createCanvasTexture } from './geometry.js'
import { place } from './terrain.js'
import { ground } from '../game/world.js'
import { round } from '../game/catalog.js'
import { ball, box, tau, turn, picture, canvas2d, surface } from './shapes.js'
import { smooth } from './geometry.js'

// Pooled meshes for tool contact. Timing is relative to the same wind-up
// used by the character, with no timers surviving room changes or pauses.
export function toolEffects(lib, world, curve, avatar) {
  const colors = {
    axe: ['#f9c778', '#cd733d'],
    hammer: ['#f8d678', '#a0b7ba'],
    shovel: ['#9f6145', '#deb572'],
    hand: ['#b2d748', '#78bf50'],
    rod: ['#83e1f4', '#effcff'],
    can: ['#72d2ed', '#bbefff'],
    net: ['#fff8bb', '#ffcd43'],
  }
  let token,
    pool = [],
    start = 0
  const groups = new Map()
  function pieces(kind) {
    if (groups.has(kind)) return groups.get(kind)
    const bits = Array.from({ length: 10 }, (_, i) =>
      lib.spawn(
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
      ),
    )
    groups.set(kind, bits)
    return bits
  }
  return (impact, time) => {
    if (token !== impact) {
      for (const piece of pool) piece.isActive = false
      token = impact
      start = time
      pool = impact ? pieces(impact.kind) : []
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
    markers.push(
      lib.spawn(
        world,
        'aim' + i,
        (p) => {
          picture(p, mat, 0, 0, 0, 1.02, 1.02).rotation.x = -turn
        },
        false,
        false,
      ),
    )
  }
  return (game, time) => {
    const a = game.toolArea()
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
        picture(p, mat, 0, 0.017, 0, 0.277, 0.408).rotation.x = -turn
      },
      false,
      false,
    )
    return { print, mat, born: -20 }
  })
  const grains = Array.from({ length: 24 }, (_, i) => ({
    piece: lib.spawn(
      world,
      'sand-grain' + (i % 2),
      (p) => ball(p, i % 2 ? '#fff1bc' : '#efb864', 0, 0, 0, 0.04, 0.031, 0.034, 6),
      false,
      false,
    ),
    born: -20,
  }))
  let next = 0,
    grain = 0,
    wasAir = false
  return (state, ui, strike, time) => {
    const { player, island } = state
    const active = !state.inside && ui.mode === 'walk'
    const land = wasAir && !ui.air && ui.landing > 0
    wasAir = !!ui.air
    const step = (side) => {
      const angle = player.angle,
        c = Math.cos(angle),
        d = Math.sin(angle)
      const x = player.x + side * 0.136 * c + 0.086 * d,
        z = player.z - side * 0.136 * d + 0.086 * c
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
    if (active && !ui.air) {
      if (land) {
        step(-1)
        step(1)
      } else if (strike) step(strike)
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
  }
}
