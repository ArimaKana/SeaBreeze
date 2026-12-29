// Runtime 3D animations and visual state feedback for existing buildable items
// (lamps, fires, TV channels, music players, rocking chair, bath bubbles,
// rocket launch, spinning laundry, chocolate fountain, treasure chest, etc.).
import { UnlitMaterial, RenderFace } from '@galacean/engine-core'
import { group, box, ball, cyl, rod, ring, lathe, surface, turn, tau } from './shapes.js'
import { DEG } from './geometry.js'
import { dishPlacements } from './dishes.js'
import { dishByName } from '../game/cooking.js'
import { islandHour } from '../game/clock.js'
import { areaKey } from '../game/world.js'
import {
  RIDE_SPEC,
  LIGHT_ITEMS,
  FIRE_ITEMS,
  TV_CHANNELS,
  PROP_INTERACTIONS,
  isLightOn,
  isToggleOn,
} from '../game/interactions.js'

const LAMP_ANCHORS = {
  lamp: { pos: [0, 1.76, 0], r: 0.28, color: '#ffe694', motes: 3 },
  stoneLantern: { pos: [0, 0.96, 0], r: 0.25, color: '#ffe48c', motes: 3 },
  redLantern: { pos: [0.192, 1.168, 0], r: 0.3, color: '#ff9b5e', motes: 3 },
  lampstand: { pos: [0, 1.44, 0], r: 0.34, color: '#ffe69a', motes: 3 },
  lampdesk: { pos: [0, 0.44, 0], r: 0.28, color: '#ffdf88', motes: 2 },
  paperLantern: { pos: [0, 0.68, 0], r: 0.3, color: '#ffebaa', motes: 3 },
  laceLamp: { pos: [0, 1.02, 0], r: 0.25, color: '#ffd9e8', motes: 3 },
  moonLamp: { pos: [0.04, 1.08, 0], r: 0.32, color: '#fff0b2', motes: 4 },
  campLantern: { pos: [0, 0.45, 0], r: 0.21, color: '#ffe496', motes: 3 },
  starJar: { pos: [0, 0.56, 0], r: 0.27, color: '#ffea9a', motes: 5 },
}

function getFxMaterials(lib) {
  if (lib._fxMats) return lib._fxMats
  const bright = surface(lib.engine)
  bright.roughness = 0.9
  bright.emissiveColor.set(0.18, 0.15, 0.12, 1)
  bright.renderFace = RenderFace.Double
  const halo = new UnlitMaterial(lib.engine)
  halo.baseColor.set(1, 0.76, 0.24, 0.22)
  halo.isTransparent = true
  halo.renderFace = RenderFace.Double
  const steam = new UnlitMaterial(lib.engine)
  steam.baseColor.set(1, 1, 1, 0.44)
  steam.isTransparent = true
  lib._fxMats = { bright, halo, steam }
  return lib._fxMats
}

function noteShape(p, color, mat) {
  ball(p, color, -0.025, 0, 0, 0.042, 0.032, 0.024, 8).material = mat
  rod(p, color, [0.008, 0, 0], [0.008, 0.14, 0], 0.011, 0.011, 6).material = mat
  box(p, color, 0.04, 0.125, 0, 0.07, 0.032, 0.018).material = mat
}

function sparkleShape(p, color, r, mat) {
  box(p, color, 0, 0, 0, r * 2.2, r * 0.45, r * 0.45).material = mat
  box(p, color, 0, 0, 0, r * 0.45, r * 2.2, r * 0.45).material = mat
  box(p, color, 0, 0, 0, r * 0.45, r * 0.45, r * 2.2).material = mat
}

function spawnNotes(lib, entity, mat) {
  const palette = ['#ffd466', '#ff879c', '#76d9e8']
  return palette.map((c, i) => {
    const e = lib.spawn(entity, 'fx-note-' + i, (p) => noteShape(p, c, mat), false, false)
    e.isActive = false
    return e
  })
}

function spawnSteam(lib, entity, mat, count = 4) {
  return Array.from({ length: count }, (_, i) => {
    const e = lib.spawn(
      entity,
      'fx-steam-' + i,
      (p) => {
        ball(p, '#ffffff', 0, 0, 0, 0.065 + (i % 2) * 0.018, 0.055, 0.065, 8).material = mat
      },
      false,
      false,
    )
    e.isActive = false
    return e
  })
}

// A soft curl with tapered ends. The stove's unlit material lets all the
// bowls share one mesh, even as their wisps rise out of phase.
function steamWisp(p, mat) {
  const profile = Array.from({ length: 13 }, (_, i) => [0.014 * Math.sin(i * Math.PI / 12), (i - 6) * 0.016])
  const wisp = lathe(p, '#ffffff', 0, 0, 0, profile, 6)
  wisp.material = mat
  const { positions, colors } = wisp.geom
  for (let i = 0; i < positions.length; i += 3) {
    const y = positions[i + 1]
    positions[i] += 0.018 * Math.sin(y * 35)
    colors[i / 3 * 4 + 3] = 1 - Math.abs(y) / 0.096
  }
}

function soupSteam(lib, entity, o, mat) {
  const wisp = () => lib.spawn(entity, 'fx-soup-steam', (p) => steamWisp(p, mat), false, false)
  const bowls = dishPlacements(o)
    .filter(({ name }) => dishByName(name)?.look.kind === 'soup')
    .map((place) => ({ ...place, puffs: [wisp(), wisp()] }))
  if (!bowls.length) return null
  return (time) => {
    for (const { x, y, z, scale, puffs } of bowls) {
      for (let i = 0; i < puffs.length; i++) {
        const t = (time * 0.58 + 1 + x * 0.57 + i * 0.5) % 1
        const drift = (i ? 0.036 : -0.044) + 0.014 * Math.sin(t * tau + i)
        const size = scale * Math.sin(t * Math.PI)
        const tr = puffs[i].transform
        puffs[i].isActive = size > 0.01
        if (!puffs[i].isActive) continue
        tr.setPosition(x + drift * scale, y + (0.19 + t * 0.24) * scale, z - 0.035 * scale)
        tr.setScale(size, size, size)
      }
    }
  }
}

function tvChannelScreen(p, channel, mat) {
  const col = TV_CHANNELS[channel]?.color || '#6fd0e8'
  box(p, col, 0, 0, 0, 0.72, 0.48, 0.014).material = mat
  if (channel === 1) {
    // Weather channel: golden sun + puffy cloud
    ball(p, '#ffe46b', -0.17, 0.09, 0.012, 0.08, 0.08, 0.015, 10).material = mat
    ball(p, '#ffffff', 0.1, -0.02, 0.012, 0.14, 0.075, 0.015, 10).material = mat
    ball(p, '#ffffff', 0.02, 0.03, 0.012, 0.085, 0.065, 0.015, 8).material = mat
  } else if (channel === 2) {
    // Cooking show: warm pie & steam
    cyl(p, '#fff6df', 0, -0.1, 0.012, 0.19, 0.03, 0.19, 14).setRotation(turn, 0, 0).material = mat
    ball(p, '#e87846', 0, -0.04, 0.015, 0.15, 0.09, 0.02, 10).material = mat
    ball(p, '#ffd876', 0, 0.02, 0.018, 0.09, 0.04, 0.015, 8).material = mat
  } else if (channel === 3) {
    // Bunny cartoon
    ball(p, '#fff7ec', 0, -0.04, 0.012, 0.11, 0.1, 0.016, 10).material = mat
    for (const s of [-1, 1]) {
      ball(p, '#fff7ec', s * 0.055, 0.11, 0.012, 0.032, 0.09, 0.014, 8).material = mat
      ball(p, '#f9a3b6', s * 0.055, 0.11, 0.017, 0.016, 0.055, 0.01, 6).material = mat
    }
  } else if (channel === 4) {
    // Midnight starry sky
    ball(p, '#fff1b5', -0.16, 0.08, 0.012, 0.07, 0.07, 0.015, 10).material = mat
    for (const [x, y] of [
      [0.14, 0.12],
      [0.2, -0.06],
      [-0.04, -0.1],
      [0.05, 0.02],
    ])
      sparkleShape(group(p, x, y, 0.014), '#ffe884', 0.032, mat)
  }
}

export function propAnim(lib, entity, id, o, s, game) {
  if (!o) return null
  const { bright, halo, steam } = getFxMaterials(lib)
  const baseMeshes = [...entity.children]
  const isRiding = () => {
    const act = game?.ui?.activity
    return !!act && act.id === id && act.x === o.x && act.z === o.z && act.area === areaKey(s)
  }

  // ── 1. Lights (warm glow aura + floating firefly motes when ON) ────────────
  if (LIGHT_ITEMS.has(id)) {
    if (id === 'gingerbread') {
      const win = lib.spawn(
        entity,
        'fx-ginger-glow',
        (p) => {
          for (const side of [-1, 1]) {
            box(p, '#ffe694', side * 0.17, 0.24, 0.242, 0.095, 0.095, 0.012).material = bright
            ball(p, '#ffd872', side * 0.17, 0.24, 0.26, 0.11, 0.11, 0.06, 8).material = halo
          }
        },
        false,
        false,
      )
      return (time) => {
        const lit = isLightOn(o, islandHour(s), s.inside)
        win.isActive = lit
        if (lit) {
          const pulse = 0.96 + Math.sin(time * 3.1) * 0.05
          win.transform.setScale(pulse, pulse, 1)
        }
      }
    }
    const spec = LAMP_ANCHORS[id]
    if (spec) {
      const aura = lib.spawn(
        entity,
        'fx-lamp-aura-' + id,
        (p) => {
          ball(p, spec.color, 0, 0, 0, spec.r * 1.15, spec.r * 1.18, spec.r * 1.15, 12).material = halo
        },
        false,
        false,
      )
      aura.transform.setPosition(...spec.pos)
      const motes = Array.from({ length: spec.motes }, (_, i) => {
        const m = lib.spawn(
          entity,
          'fx-lamp-mote-' + id + '-' + i,
          (p) => sparkleShape(p, '#fff3b0', 0.036, bright),
          false,
          false,
        )
        m.isActive = false
        return m
      })
      return (time) => {
        const lit = isLightOn(o, islandHour(s), s.inside)
        aura.isActive = lit
        if (lit) {
          const pulse = 0.95 + Math.sin(time * 3.4 + o.x) * 0.07
          aura.transform.setScale(pulse, pulse, pulse)
        }
        motes.forEach((m, i) => {
          m.isActive = lit
          if (!lit) return
          const a = time * (1.1 + i * 0.25) + i * 2.1
          const r = spec.r * 0.85 + Math.sin(time * 2 + i) * 0.05
          m.transform.setPosition(
            spec.pos[0] + Math.sin(a) * r,
            spec.pos[1] + Math.sin(time * 2.3 + i * 1.7) * 0.14,
            spec.pos[2] + Math.cos(a) * r,
          )
          m.transform.setRotation(0, time * 75 + i * 50, 0)
        })
      }
    }
  }

  // ── 2. Fires & Heating Appliances ──────────────────────────────────────────
  if (FIRE_ITEMS[id]) {
    if (id === 'fire' || id === 'fireplace') {
      const isHear = id === 'fireplace'
      const fy = isHear ? 0.34 : 0.3
      const fz = isHear ? -0.04 : 0
      const flames = Array.from({ length: 3 }, (_, i) => {
        const f = lib.spawn(
          entity,
          'fx-flame-' + i,
          (p) => {
            cyl(p, i === 1 ? '#fff288' : '#ff8c24', 0, 0.14, 0, 0.095 - i * 0.01, 0.32, 0.012, 8).material = bright
          },
          false,
          false,
        )
        return f
      })
      const embers = Array.from({ length: 4 }, (_, i) =>
        lib.spawn(
          entity,
          'fx-ember-' + i,
          (p) => {
            ball(p, i % 2 ? '#ffd659' : '#ff7b24', 0, 0, 0, 0.026, 0.026, 0.026, 6).material = bright
          },
          false,
          false,
        ),
      )
      const ash = lib.spawn(
        entity,
        isHear ? 'fx-hearth-off' : 'fx-fire-off',
        (p) => {
          if (isHear) {
            box(p, '#3c3638', 0, 0.42, -0.01, 0.94, 0.56, 0.24, 0.03)
          } else {
            ball(p, '#4b4542', 0, 0.26, 0, 0.3, 0.28, 0.3, 10)
            ball(p, '#635c57', 0, 0.16, 0, 0.34, 0.12, 0.34, 10)
          }
        },
        false,
        false,
      )
      return (time) => {
        const on = isToggleOn(o)
        ash.isActive = !on
        flames.forEach((f, i) => {
          f.isActive = on
          if (!on) return
          const x = (i - 1) * (isHear ? 0.16 : 0.1)
          const flick = 0.85 + Math.sin(time * (11 + i * 3) + i * 2) * 0.24
          f.transform.setPosition(x, fy, fz + Math.sin(time * 7 + i) * 0.02)
          f.transform.setScale(0.95 + (1 - flick) * 0.2, flick * 1.15, 0.95)
        })
        embers.forEach((e, i) => {
          e.isActive = on
          if (!on) return
          const t = (time * 0.65 + i * 0.25) % 1
          const a = time * 2.5 + i * 1.9
          e.transform.setPosition(Math.sin(a) * (0.14 + t * 0.12), fy + 0.18 + t * 0.72, fz + Math.cos(a) * 0.1)
          const sc = Math.sin(t * Math.PI)
          e.transform.setScale(sc, sc, sc)
        })
      }
    }
    if (id === 'woodStove') {
      const glow = lib.spawn(
        entity,
        'fx-woodstove-on',
        (p) => {
          box(p, '#ffaa38', 0, 0.43, 0.276, 0.135, 0.115, 0.012).material = bright
          ball(p, '#ff8d2c', 0, 0.43, 0.29, 0.14, 0.12, 0.06, 8).material = halo
        },
        false,
        false,
      )
      const offCover = lib.spawn(
        entity,
        'fx-woodstove-off',
        (p) => box(p, '#33363d', 0, 0.43, 0.275, 0.14, 0.12, 0.014),
        false,
        false,
      )
      const puffs = spawnSteam(lib, entity, steam, 4)
      return (time) => {
        const on = isToggleOn(o)
        glow.isActive = on
        offCover.isActive = !on
        if (on) {
          const fl = 0.92 + Math.sin(time * 10) * 0.1
          glow.transform.setScale(fl, fl, 1)
        }
        puffs.forEach((pf, i) => {
          pf.isActive = on
          if (!on) return
          const t = (time * 0.55 + i / puffs.length) % 1
          pf.transform.setPosition(0.24 + Math.sin(time * 2 + i) * 0.05, 0.94 + t * 0.48, 0.1)
          const sc = Math.sin(t * Math.PI) * (0.65 + t * 0.55)
          pf.transform.setScale(sc, sc, sc)
        })
      }
    }
    if (id === 'campStove') {
      const rings = lib.spawn(
        entity,
        'fx-campstove-fire',
        (p) => {
          for (const side of [-1, 1]) {
            ring(p, '#55c7ff', side * 0.2, 0.305, 0.03, 0.095, 0.018, 16).setRotation(turn, 0, 0).material = bright
            ring(p, '#ffab3d', side * 0.2, 0.312, 0.03, 0.075, 0.014, 14).setRotation(turn, 0, 0).material = bright
          }
        },
        false,
        false,
      )
      const puffs = spawnSteam(lib, entity, steam, 4)
      return (time) => {
        const on = isToggleOn(o)
        rings.isActive = on
        if (on) {
          const sc = 0.96 + Math.sin(time * 15) * 0.06
          rings.transform.setScale(sc, 1, sc)
        }
        puffs.forEach((pf, i) => {
          pf.isActive = on
          if (!on) return
          const t = (time * 0.6 + i / puffs.length) % 1
          const bx = i % 2 ? 0.2 : -0.12
          pf.transform.setPosition(bx + Math.sin(time * 2.4 + i) * 0.04, 0.5 + t * 0.44, 0.03)
          const sc = Math.sin(t * Math.PI) * (0.55 + t * 0.5)
          pf.transform.setScale(sc, sc, sc)
        })
      }
    }
  }

  // ── 2b. Stove (always simmering; recipes open from its cooking panel) ──────
  if (id === 'oven') {
    const win = lib.spawn(
      entity,
      'fx-stove-glow',
      (p) => {
        box(p, '#ffbf54', 0, 0.35, 0.378, 0.46, 0.26, 0.012).material = halo
        ball(p, '#ffd87a', 0, 0.35, 0.385, 0.24, 0.14, 0.05, 8).material = halo
      },
      false,
      false,
    )
    const puffs = spawnSteam(lib, entity, steam, 3)
    return (time) => {
      win.isActive = true
      puffs.forEach((pf, i) => {
        pf.isActive = true
        const t = (time * 0.52 + i / puffs.length) % 1
        pf.transform.setPosition(-0.2 + Math.sin(time * 2 + i) * 0.04, 1.1 + t * 0.42, 0.05)
        const sc = Math.sin(t * Math.PI) * (0.6 + t * 0.4)
        pf.transform.setScale(sc, sc, sc)
      })
    }
  }

  // ── 3. TV (4 animated colored channels) ────────────────────────────────────
  if (id === 'tv') {
    const screens = [1, 2, 3, 4].map((ch) => {
      const scr = lib.spawn(entity, 'fx-tv-ch-' + ch, (p) => tvChannelScreen(p, ch, bright), false, false)
      scr.transform.setPosition(-0.14, 0.97, 0.248)
      scr.isActive = false
      return scr
    })
    return (time) => {
      const ch = o.channel || 0
      screens.forEach((scr, i) => {
        const active = ch === i + 1
        scr.isActive = active
        if (active) {
          const bob = 0.995 + Math.sin(time * 9) * 0.008
          scr.transform.setScale(bob, bob, 1)
        }
      })
    }
  }

  // ── 4. Music & Audio Props (radio, gramophone, piano, birdcage) ────────────
  if (id === 'radio' || id === 'gramophone') {
    const notes = spawnNotes(lib, entity, bright)
    const disc =
      id === 'gramophone'
        ? lib.spawn(
            entity,
            'fx-vinyl-spin',
            (p) => {
              cyl(p, '#2f3d44', 0, 0, 0, 0.228, 0.006, 0.228, 22)
              box(p, '#f7d16a', 0.1, 0.006, 0, 0.12, 0.004, 0.018).material = bright
            },
            false,
            false,
          )
        : null
    if (disc) disc.transform.setPosition(0.02, 0.806, 0.03)
    let spin = 0
    return (time, dt) => {
      const on = !!o.on
      if (disc) {
        disc.isActive = on
        if (on) {
          spin += dt * 190
          disc.transform.setRotation(0, spin, 0)
        }
      }
      notes.forEach((n, i) => {
        n.isActive = on
        if (!on) return
        const t = (time * 0.48 + i / notes.length) % 1
        const ox = id === 'gramophone' ? -0.02 : 0
        const oy = id === 'gramophone' ? 1.48 : 1.24
        n.transform.setPosition(ox + Math.sin(t * 5 + i * 2) * 0.18, oy + t * 0.65, 0.08 + Math.cos(t * 4 + i) * 0.08)
        const sc = Math.sin(t * Math.PI) * 1.05
        n.transform.setScale(sc, sc, sc)
        n.transform.setRotation(0, time * 55 + i * 60, Math.sin(time * 4 + i) * 14)
      })
    }
  }

  if (id === 'piano' || id === 'birdcage') {
    const notes = spawnNotes(lib, entity, bright)
    let burst = 0
    return (time, dt, touch) => {
      if (touch) burst = 2.6
      burst = Math.max(0, burst - dt)
      const oy = id === 'piano' ? 1.15 : 1.42
      const oz = id === 'piano' ? 0.24 : 0
      notes.forEach((n, i) => {
        n.isActive = burst > 0.05
        if (!n.isActive) return
        const t = ((2.6 - burst) * 0.65 + i * 0.3) % 1
        n.transform.setPosition(Math.sin(t * 5 + i * 2.1) * 0.26, oy + t * 0.72, oz + Math.cos(t * 3 + i) * 0.08)
        const sc = Math.sin(t * Math.PI) * Math.min(1, burst)
        n.transform.setScale(sc, sc, sc)
        n.transform.setRotation(0, time * 70 + i * 80, 0)
      })
    }
  }

  // ── 5. Rocking Chair (smooth synchronized pitching) ────────────────────────
  if (id === 'rockingChair') {
    const spec = RIDE_SPEC.rockingChair
    let phase = 0
    let amp = 0
    let kick = 0
    return (time, dt, touch) => {
      if (touch) kick = 0.8
      kick = Math.max(0, kick - dt * 0.8)
      if (isRiding()) {
        const act = game.ui.activity
        const rideAge = act.mount ? 0 : Math.max(0, (act.age || 0) - (act.mountDuration || 0))
        const ramp = Math.min(1, Math.max(0, rideAge / 0.35))
        const sr = ramp * ramp * (3 - 2 * ramp)
        phase = act.phase
        amp = spec.idleAmp + (spec.rideAmp - spec.idleAmp) * sr + act.boost * spec.boostAmp
      } else {
        phase += dt * spec.idleSpeed
        const targetAmp = kick > 0 ? 0.14 * kick : spec.idleAmp * 0.45
        amp += (targetAmp - amp) * Math.min(1, dt * 4)
      }
      const rock = Math.sin(phase) * amp * DEG
      for (const m of baseMeshes) m.transform.setRotation(rock, 0, 0)
    }
  }

  // ── 6. Washing Machine (spinning tumble clothes + gentle hum vibration) ────
  if (id === 'laundry') {
    const drum = lib.spawn(
      entity,
      'fx-laundry-spin',
      (p) => {
        ball(p, '#ef7d62', 0.065, 0.03, 0, 0.068, 0.05, 0.022, 8)
        ball(p, '#ffd680', -0.055, -0.04, 0, 0.065, 0.05, 0.022, 8)
        ball(p, '#fffbef', 0.01, -0.065, 0, 0.058, 0.048, 0.022, 8)
        ball(p, '#86cfb0', -0.04, 0.055, 0, 0.052, 0.042, 0.022, 8)
      },
      false,
      false,
    )
    drum.transform.setPosition(0, 0.375, 0.415)
    let spin = 0
    return (time, dt) => {
      const on = !!o.on
      drum.isActive = on
      if (on) {
        spin += dt * 420
        drum.transform.setRotation(0, 0, spin)
        const jx = Math.sin(time * 42) * 0.008
        for (const m of baseMeshes) m.transform.setPosition(jx, 0, 0)
      } else {
        for (const m of baseMeshes) m.transform.setPosition(0, 0, 0)
      }
    }
  }

  // ── 7. Treasure Chest (rising golden sparkles & gleam when opened) ─────────
  if (id === 'treasure') {
    const gleamOrb = lib.spawn(
      entity,
      'fx-treasure-glow',
      (p) => {
        ball(p, '#ffe066', 0, 0.56, 0, 0.36, 0.24, 0.24, 10).material = halo
        for (let i = -2; i <= 2; i++) cyl(p, '#ffd24c', i * 0.11, 0.55, 0.06, 0.05, 0.03, 0.05, 10).material = bright
      },
      false,
      false,
    )
    const stars = Array.from({ length: 5 }, (_, i) =>
      lib.spawn(entity, 'fx-treasure-star-' + i, (p) => sparkleShape(p, '#fff08a', 0.05, bright), false, false),
    )
    return (time) => {
      const on = !!o.on
      gleamOrb.isActive = on
      stars.forEach((st, i) => {
        st.isActive = on
        if (!on) return
        const t = (time * 0.6 + i / stars.length) % 1
        const a = i * 1.6 + time * 1.4
        st.transform.setPosition(Math.sin(a) * (0.14 + t * 0.22), 0.56 + t * 0.65, Math.cos(a) * 0.14)
        const sc = Math.sin(t * Math.PI) * 1.1
        st.transform.setScale(sc, sc, sc)
        st.transform.setRotation(0, time * 110 + i * 40, 0)
      })
    }
  }

  // ── 8. Chocolate Fountain (flowing cocoa droplets down tiers) ──────────────
  if (id === 'chocFountain') {
    const drops = Array.from({ length: 8 }, (_, i) =>
      lib.spawn(entity, 'fx-choc-drop-' + i, (p) => ball(p, '#8a5236', 0, 0, 0, 0.026, 0.044, 0.026, 7), false, false),
    )
    return (time) => {
      const on = isToggleOn(o)
      drops.forEach((d, i) => {
        d.isActive = on
        if (!on) return
        const t = (time * 0.95 + i / drops.length) % 1
        const a = (i * tau) / drops.length
        const r = 0.13 + t * 0.16
        d.transform.setPosition(Math.sin(a) * r, 0.95 - t * 0.68, Math.cos(a) * r)
        const sc = Math.sin(t * Math.PI) * 1.1
        d.transform.setScale(sc, sc, sc)
      })
    }
  }

  // ── 9. Bathtub (floating soap bubbles, livelier while soaking!) ────────────
  if (id === 'tub') {
    const bubbles = Array.from({ length: 6 }, (_, i) =>
      lib.spawn(
        entity,
        'fx-tub-bub-' + i,
        (p) => {
          ball(p, i % 2 ? '#e2f9ff' : '#fff4fa', 0, 0, 0, 0.048, 0.048, 0.048, 9).material = steam
        },
        false,
        false,
      ),
    )
    return (time) => {
      const soaking = isRiding()
      const speed = soaking ? 0.68 : 0.34
      bubbles.forEach((b, i) => {
        b.isActive = soaking || i < 3
        if (!b.isActive) return
        const t = (time * speed + i / bubbles.length) % 1
        b.transform.setPosition(
          0.18 + Math.sin(time * 1.8 + i * 2.1) * 0.24,
          0.66 + t * (soaking ? 0.85 : 0.55),
          Math.cos(time * 1.5 + i * 1.7) * 0.16,
        )
        const sc = Math.sin(t * Math.PI) * (soaking ? 1.15 : 0.85)
        b.transform.setScale(sc, sc, sc)
      })
    }
  }

  // ── 10. Orrery & Globe (orbiting stars & spin burst) ───────────────────────
  if (id === 'orrery' || id === 'globe') {
    const orbit = lib.spawn(
      entity,
      'fx-orbit-' + id,
      (p) => {
        const r = id === 'orrery' ? 0.38 : 0.35
        ring(p, '#f7d26a', 0, 0, 0, r, 0.008, 28).setRotation(turn, 0, 0).material = halo
        for (let i = 0; i < 3; i++) {
          const a = (i * tau) / 3
          sparkleShape(group(p, Math.sin(a) * r, 0.04 * (i - 1), Math.cos(a) * r), '#ffe885', 0.036, bright)
        }
      },
      false,
      false,
    )
    orbit.transform.setPosition(0, id === 'orrery' ? 0.72 : 0.76, 0)
    let ang = 0,
      boost = 0
    return (time, dt, touch) => {
      if (touch) boost = 1
      boost = Math.max(0, boost - dt * 0.55)
      ang += dt * (42 + boost * 320)
      orbit.transform.setRotation(id === 'globe' ? 18 : 8, ang, 0)
    }
  }

  // ── 11. Rocket (fiery exhaust & liftoff bounce on launch!) ─────────────────
  if (id === 'rocket') {
    const flame = lib.spawn(
      entity,
      'fx-rocket-flame',
      (p) => {
        cyl(p, '#ff7b24', 0, -0.1, 0, 0.015, 0.36, 0.11, 10).material = bright
        cyl(p, '#fff178', 0, -0.04, 0, 0.01, 0.24, 0.07, 10).material = bright
      },
      false,
      false,
    )
    flame.isActive = false
    const puffs = spawnSteam(lib, entity, steam, 5)
    return (time) => {
      const age = o.launchAt ? (Date.now() - o.launchAt) / 1000 : 99
      const active = age >= 0 && age < 2.4
      flame.isActive = active
      if (!active) {
        for (const m of baseMeshes) m.transform.setPosition(0, 0, 0)
        for (const pf of puffs) pf.isActive = false
        return
      }
      const arc = Math.sin(Math.min(1, age / 2.4) * Math.PI)
      const lift = arc * 0.62
      const jitter = Math.sin(time * 55) * 0.016 * (1 - arc * 0.5)
      for (const m of baseMeshes) m.transform.setPosition(jitter, lift, 0)
      flame.transform.setPosition(jitter, 0.22 + lift, 0)
      const sc = 0.7 + arc * 0.7 + Math.sin(time * 32) * 0.18
      flame.transform.setScale(sc, sc * 1.2, sc)
      puffs.forEach((pf, i) => {
        pf.isActive = true
        const t = (age * 1.4 + i / puffs.length) % 1
        const a = i * 1.3 + age * 2
        pf.transform.setPosition(Math.sin(a) * (0.12 + t * 0.28), 0.14 + t * 0.35, Math.cos(a) * (0.12 + t * 0.28))
        const psc = Math.sin(t * Math.PI) * (0.9 + t * 0.8)
        pf.transform.setScale(psc, psc, psc)
      })
    }
  }

  // ── 12. Lollipop Tree (joyful spin on touch) ───────────────────────────────
  if (id === 'lollipopTree') {
    let spin = 0,
      vel = 0
    return (time, dt, touch) => {
      if (touch) vel = 540
      if (vel > 0.5) {
        spin += vel * dt
        vel *= Math.exp(-2.4 * dt)
        for (const m of baseMeshes) m.transform.setRotation(0, spin, 0)
      }
    }
  }

  // ── 13. Hanging Basket (gentle swing on touch) ─────────────────────────────
  if (id === 'hangingBasket') {
    let kick = 0
    return (time, dt, touch) => {
      if (touch) kick = 1
      kick = Math.max(0, kick - dt * 0.7)
      const sway = (Math.sin(time * 1.6) * 1.5 + Math.sin(time * 8.5) * 8.5 * kick)
      for (const m of baseMeshes) m.transform.setRotation(0, 0, sway)
    }
  }

  // ── 14. Clocks & Generic Interactive Props (touch burst feedback) ──────────
  const prop = PROP_INTERACTIONS[id]
  if (prop) {
    const simmer = o.dishes?.length ? soupSteam(lib, entity, o, steam) : null
    const isWater = prop.kind === 'splash' || prop.kind === 'mist' || prop.kind === 'well'
    const burstColor = isWater ? '#9ceeff' : '#ffe47a'
    const sparks = Array.from({ length: 4 }, (_, i) => {
      const sp = lib.spawn(
        entity,
        isWater ? 'fx-splash-' + i : 'fx-spark-' + i,
        (p) => {
          if (isWater) ball(p, burstColor, 0, 0, 0, 0.036, 0.052, 0.036, 7).material = bright
          else sparkleShape(p, burstColor, 0.042, bright)
        },
        false,
        false,
      )
      sp.isActive = false
      return sp
    })
    let burst = 0
    return (time, dt, touch) => {
      simmer?.(time)
      if (touch) burst = 1.2
      if (burst <= 0) return
      burst = Math.max(0, burst - dt)
      const u = 1 - burst / 1.2
      const baseH = prop.kind === 'clock' ? 1.25 : 0.72
      sparks.forEach((sp, i) => {
        sp.isActive = burst > 0.04
        if (!sp.isActive) return
        const a = (i * tau) / sparks.length + u * 1.8
        const r = 0.18 + u * 0.34
        const y = isWater ? baseH + Math.sin(u * Math.PI) * 0.42 : baseH + u * 0.56
        sp.transform.setPosition(Math.sin(a) * r, y, Math.cos(a) * r)
        const sc = Math.sin(u * Math.PI)
        sp.transform.setScale(sc, sc, sc)
        sp.transform.setRotation(0, time * 140 + i * 60, 0)
      })
    }
  }

  return null
}
