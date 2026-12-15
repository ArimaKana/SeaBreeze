import { Skin, SkinnedMeshRenderer } from '@galacean/engine-core'
import { Matrix, Vector3, Vector4 } from '@galacean/engine-math'
import { group, box, ball, lathe, rod, cyl, ring, turn, tau, canvas2d, surface, picture } from './shapes.js'
import { body, sleeveCuff, forearm, thigh, shin, shoe } from './clothing.js'
import { rig, shirtMesh } from './shirt.js'
import { outfits } from '../game/outfits.js'
import { makeFace } from './face.js'
import { DEG, clamp, lerp, smooth, computeVertexNormals, createModelMesh, paintGeom } from './geometry.js'

const cream = '#fff5d9',
  leather = '#d67a3f',
  brass = '#ffbf42'
export function sunHat(p) {
  const hat = group(p, 0, 0.371, -0.046).setScale(1, 1, 1.105).setRotation(-0.12, 0, -0.055)
  lathe(
    hat,
    '#f6be60',
    0,
    0,
    0,
    [
      [0, -0.03],
      [0.6, -0.025],
      [0.74, -0.055],
      [0.777, -0.03],
      [0.779, 0],
      [0.756, 0.018],
      [0.56, 0.051],
      [0.5, 0.055],
      [0.49, 0.18],
      [0.438, 0.283],
      [0.34, 0.32],
      [0, 0.325],
    ],
    40,
  )
  for (let i = 0; i < 4; i++)
    ring(hat, i % 2 ? '#ffd987' : '#f7bf5f', 0, 0.046 - i * 0.012, 0, 0.56 + i * 0.056, 0.011, 40).rotation.x =
      turn
  cyl(hat, '#e45b3b', 0, 0.122, 0, 0.536, 0.136, 0.497, 36)
  ring(hat, '#ff8b5a', 0, 0.18, 0, 0.501, 0.009, 40).rotation.x = turn
  const pin = group(hat, 0.38, 0.13, 0.36).setRotation(-0.3, 0.66, 0)
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7
    ball(pin, cream, 0.077 * Math.sin(a), 0.077 * Math.cos(a), 0, 0.038, 0.064, 0.033, 9).rotation.z = -a
  }
  ball(pin, brass, 0, 0, 0.026, 0.057, 0.057, 0.035)
  ball(pin, '#56975a', 0.12, 0.07, 0, 0.052, 0.137, 0.034).rotation.z = -0.85
  ball(pin, '#85bf57', 0.13, -0.015, 0, 0.043, 0.113, 0.032).rotation.z = -1.8
}
function tool(p, id) {
  const brown = '#aa673a',
    metal = '#85a5b6',
    red = '#e55536'
  if (id === 'can') {
    cyl(p, '#3eaaa8', 0, 0.04, 0.25, 0.18, 0.35, 0.2)
    cyl(p, '#286d83', 0, 0.22, 0.25, 0.166, 0.016)
    rod(p, '#58cfc1', [0, -0.01, 0.39], [0, 0.2, 0.68], 0.074, 0.036)
    rod(p, brass, [0, 0.195, 0.67], [0, 0.243, 0.732], 0.045, 0.099)
    ring(p, '#3eaaa8', 0, 0.08, 0.053, 0.136, 0.03).rotation.y = turn
    return
  }
  const h = id === 'rod' ? 1.6 : id === 'net' ? 1.02 : 0.82
  rod(p, brown, [0, -0.26, 0], [0, h, 0], 0.038, 0.026)
  cyl(p, leather, 0, -0.09, 0, 0.05, 0.34)
  cyl(p, brass, 0, 0.11, 0, 0.049, 0.058)
  if (id === 'rod') {
    rod(p, red, [0, h - 0.43, 0], [0, h, 0], 0.031, 0.017)
    cyl(p, '#395764', 0.063, 0.187, 0, 0.088, 0.072).rotation.z = turn
    ring(p, brass, 0.103, 0.187, 0, 0.058, 0.014).rotation.y = turn
    rotLine(p, h)
  } else if (id === 'net') {
    ring(p, red, 0, h + 0.265, 0, 0.31, 0.034, 28)
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      rod(p, cream, [Math.sin(a) * 0.31, h + 0.265 + Math.cos(a) * 0.31, 0], [0, h + 0.078, -0.36], 0.007)
    }
    for (let i = 1; i < 4; i++) ring(p, cream, 0, h + 0.265 - 0.044 * i, -0.09 * i, 0.31 * (1 - 0.25 * i), 0.009)
  } else if (id === 'axe') {
    box(p, '#496074', 0, h - 0.09, 0.076, 0.148, 0.209, 0.36, 0.032)
    box(p, metal, 0, h - 0.09, 0.243, 0.139, 0.273, 0.098, 0.023)
  } else if (id === 'hammer') {
    cyl(p, '#734634', 0, h - 0.04, 0, 0.159, 0.473).rotation.x = turn
    for (const s of [-1, 1]) cyl(p, '#efac60', 0, h - 0.04, 0.21 * s, 0.165, 0.052).rotation.x = turn
  } else if (id === 'shovel') {
    ball(p, metal, 0, h, 0, 0.155, 0.23, 0.043)
    cyl(p, '#4c7e8d', 0, h - 0.186, 0, 0.052, 0.18)
    ring(p, red, 0, -0.276, 0, 0.099, 0.027)
  }
}
function rotLine(p, h) {
  rod(p, '#ffeed3', [0, 0.18, 0.07], [0, h, 0.012], 0.006)
}
// Anticipation, contact and follow-through in seconds normalized to each action.
const gestures = {
  hand: [26, 64, 12, 0, 7],
  axe: [73, 76, 37, 90, 15],
  hammer: [85, 54, 19, 103, 23],
  shovel: [36, 58, 16, 126, 25],
  rod: [77, 59, 18, 57, 9],
  net: [66, 88, 26, 91, 17],
  can: [17, 36, 9, 39, 12],
}

function bindShirt(spine, limbs, lib, wear) {
  const geom = paintGeom(computeVertexNormals(shirtMesh(wear.top)), wear.topColor)
  const arms = limbs.map(({ upper }) => upper)
  const skin = new Skin('Shirt')
  skin.rootBone = spine
  skin.bones = [spine, ...arms]
  skin.inverseBindMatrices = [new Matrix(), ...arms.map((arm) => arm.transform.localMatrix.clone().invert())]
  const renderer = spine.createChild('Shirt').addComponent(SkinnedMeshRenderer)
  renderer.mesh = createModelMesh(lib.engine, geom, {
    boneIndices: geom.weights.map((_, i) => new Vector4(0, geom.positions[3 * i] < 0 ? 1 : 2, 0, 0)),
    boneWeights: geom.weights.map((w) => new Vector4(1 - w, w, 0, 0)),
  })
  renderer.skin = skin
  renderer.setMaterial(lib.base)
  renderer.enableVertexColor = true
  // Cover the full reach of either sleeve, including a raised arm.
  renderer.localBounds.min.set(-0.5, 0, -0.32)
  renderer.localBounds.max.set(0.5, 0.85, 0.32)
  return renderer.mesh
}

function bindSkirt(torso, lib, skirt) {
  // The belt stays on the torso. The pleats below it gradually follow a
  // second bone so a lifted knee can push the fabric out during a stride.
  const hem = torso.createChild('Hem')
  const skin = new Skin('Skirt')
  skin.rootBone = torso
  skin.bones = [torso, hem]
  skin.inverseBindMatrices = [new Matrix(), new Matrix()]
  const renderer = torso.createChild('Skirt').addComponent(SkinnedMeshRenderer)
  const { positions } = skirt.mesh
  const weights = Array.from({ length: positions.length / 3 }, (_, i) => {
    const waist = smooth(0.37, 0.643, positions[i * 3 + 1])
    return new Vector4(waist, 1 - waist, 0, 0)
  })
  renderer.mesh = createModelMesh(lib.engine, skirt.mesh, {
    boneIndices: weights.map(() => new Vector4(0, 1, 0, 0)),
    boneWeights: weights,
  })
  renderer.skin = skin
  renderer.setMaterial(skirt.fabric)
  renderer.localBounds.min.set(-0.63, 0.12, -0.62)
  renderer.localBounds.max.set(0.63, 0.75, 0.74)
  return { hem: hem.transform, mesh: renderer.mesh }
}

export function playerModel(parent, lib, look, portrait = false, initialAngle = 0) {
  const wear = { ...outfits.orchard, ...look }
  const root = parent.createChild('Player')
  const hips = root.createChild('Hip')
  const spine = hips.createChild('Spine')
  const neck = spine.createChild('Neck')
  const owned = []
  function piece(mount, name, build) {
    const part = lib.spawn(mount, name, build)
    owned.push(part)
    return part
  }
  let blink
  const head = piece(neck, 'head', (p) => {
    blink = makeFace(lib.engine, p, look)
    if (look.extra === 'hat') sunHat(p)
  })
  // Chin sits at the pivot. Looking around never lengthens the neck.
  head.transform.setScale(0.875, 0.929, 0.877)
  head.transform.setPosition(0, 0.423, 0.013)
  let skirt
  const torso = piece(spine, 'clothes', (p) => {
    skirt = body(p, wear, lib.engine)
  })
  const { chest, hip, legLength, armLength, shoulder, stance, ankle } = rig
  torso.transform.setScale(...chest)
  torso.transform.setPosition(0, -hip * chest[1], 0)
  const skirtRig = skirt && bindSkirt(torso, lib, skirt)
  let pendant
  if (skirt?.pendant) {
    const { x, y, z } = skirt.pendant.position
    pendant = piece(torso, 'Sash', (p) => p.add(skirt.pendant.setPosition(0, 0, 0)))
    pendant.transform.setPosition(x, y, z)
  }
  const limbs = [-1, 1].map((s) => {
    const upper = piece(spine, 'cuff' + s, (p) => sleeveCuff(p, wear))
    upper.transform.setPosition(s * shoulder[0], shoulder[1], 0)
    upper.transform.setRotation(0, 0, s * rig.sleeveAngle * DEG)
    const lower = piece(upper, 'arm' + s, (p) => forearm(p, wear))
    lower.transform.setPosition(0, -armLength, 0)
    const hand = lower.createChild('Palm')
    hand.transform.setPosition(0, -armLength + 0.008, 0.013)
    const leg = piece(hips, 'thigh' + s, (p) => thigh(p, wear))
    leg.transform.setPosition(s * stance, 0, 0)
    const calf = piece(leg, 'calf' + s, (p) => shin(p, wear))
    calf.transform.setPosition(0, -legLength, 0)
    const foot = piece(calf, 'shoe' + s, (p) => shoe(p, wear, s))
    foot.transform.setPosition(0, -legLength, 0)
    return { s, upper, lower, hand, leg, calf, foot }
  })
  const shirt = bindShirt(spine, limbs, lib, wear)
  const grip = root.createChild('Grip')
  const shadow = lib.spawn(
    root,
    'footprint',
    (p) => {
      const ctx = canvas2d(64),
        g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, '#53342184')
      g.addColorStop(0.43, '#53342167')
      g.addColorStop(1, '#53432100')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 64, 64)
      const mat = surface(lib.engine, ctx.canvas)
      mat.isTransparent = true
      picture(p, mat, 0, 0.009, 0, 1.16, 0.813).rotation.x = -turn
    },
    false,
    false,
  )
  const scale = 0.804
  root.transform.setScale(scale, scale, scale)
  let held,
    id,
    phase = 0,
    speed = 0,
    yaw = portrait ? initialAngle : -0.13,
    bank = 0,
    toolWeight = 0
  function update(player, time, dt, ui, groundItem, elevation = 0, groundY = elevation) {
    const approach = (a, b, k) => lerp(a, b, 1 - Math.exp(-k * dt))
    const turnAngle = Math.atan2(Math.sin(player.angle - yaw), Math.cos(player.angle - yaw))
    yaw += turnAngle * (1 - Math.exp(-17 * dt))
    speed = approach(speed, ui.moving ? clamp((ui.velocity || 3.59) / 3.59, 0, 1.54) : 0, ui.moving ? 13 : 19)
    bank = approach(bank, clamp(turnAngle, -1, 1) * Math.min(1, speed), 9)
    const flying = ui.air ? smooth(0, 0.07, ui.air.age) : 0
    const tuck = flying * (1 - smooth(3, 9, Math.abs(ui.air?.speed || 0)) * 0.75)
    const landing = ui.landing || 0
    const walk = clamp(speed, 0, 1) * (1 - flying),
      run = smooth(0.86, 1.44, speed) * (1 - flying)
    const previous = phase
    phase += dt * (9.2 + 3.4 * walk + 4.9 * run) * Math.min(1, speed * 3.8) * (1 - flying)
    const contact = Math.floor(phase / Math.PI)
    update.strike = walk > 0.25 && contact !== Math.floor(previous / Math.PI) ? (contact % 2 ? 1 : -1) : 0
    const cycle = Math.cos(phase),
      swing = walk * cycle,
      drive = walk * Math.cos(phase - 0.37),
      breath = Math.sin(time * 2.67)
    if (id !== ui.tool) {
      held?.destroy()
      id = ui.tool
      held = id === 'hand' ? null : lib.spawn(grip, id, (p) => tool(p, id))
      toolWeight = 0
    }
    toolWeight = approach(toolWeight, held ? 1 : 0, 16)
    const t = 1 - (ui.swing || 0)
    const prep = smooth(0, 0.26, t) * (1 - smooth(0.26, 0.49, t))
    const hit = smooth(0.26, 0.53, t) * (1 - smooth(id === 'can' ? 0.81 : 0.6, 1, t))
    const after = smooth(0.54, 0.72, t) * (1 - smooth(0.72, 1, t))
    const [lift, reach, twist, toolPitch, bend] = gestures[id]
    // Dip shortly after touchdown and rebound through the flight phase.
    const weightShift = walk * Math.sin(phase * 2 - 0.43)
    const bob = -walk * 0.026 - weightShift * (0.022 + 0.026 * run) + tuck * 0.018
    const hipY = 2 * legLength + ankle - 0.006 + bob - 0.038 * hit - 0.021 * prep - landing * 0.077
    const idle = (1 - walk) * Math.sin(time * 1.52)
    const yawTwist = (hit - prep) * twist
    root.transform.setPosition(player.x, elevation + (groundItem?.id === 'bridge' ? 0.135 : 0) + 0.004, player.z)
    root.transform.setRotation(0, yaw * DEG, 0)
    hips.transform.setPosition(-0.039 * drive + 0.009 * idle, hipY, 0)
    spine.transform.setRotation(
      3.6 * walk + run * 8.9 + 2.9 * weightShift + 4 * tuck + landing * 13 + bend * hit - 7 * prep + breath * 0.57,
      (8 + 9 * run) * drive + yawTwist,
      1.25 * idle - 5.8 * drive - 11 * bank - 3 * hit,
    )
    if (skirtRig) {
      const lift = 0.45 * walk + 0.55 * run + tuck + 0.38 * landing
      const push = 0.04 * walk + 0.051 * run + 0.074 * tuck + 0.035 * landing
      skirtRig.hem.setPosition(0.021 * drive, 0.024 * lift, push + 0.012 * weightShift)
      skirtRig.hem.setScale(1 + 0.09 * lift, 1, 1 + 0.21 * lift)
      pendant?.transform.setRotation(-39 * lift - 3 * weightShift, 0, -7 * drive)
    }
    neck.transform.setPosition(0, (rig.neck - hip) * chest[1] + breath * 0.004, 0.026)
    const glance = idle * 4 + smooth(0.55, 1, Math.cos(time * 1.19)) * 6 * (1 - walk)
    neck.transform.setRotation(
      (portrait ? -5 : -14) +
        breath * 1.7 -
        3 * walk -
        7 * tuck +
        landing * 3 +
        hit * 8 -
        bend * hit * 0.4 +
        after * 3 +
        -weightShift * 1.95,
      glance -
        drive * (6 + 7 * run) -
        yawTwist * 0.74 +
        clamp(turnAngle * DEG, -15, 15) -
        (portrait ? 0 : Math.sin(yaw) * 14),
      idle * 2.2 + 3.1 * swing + bank * 5,
    )
    blink(time % 4.38 > 4.256 || time % 10.1 > 9.971)
    for (const { s, upper, lower, leg, calf, foot } of limbs) {
      // Solve two equal-length segments to a ground-relative ankle target.
      // The planted foot travels backwards, the other clears the surface.
      const u = (phase / tau + (s === 1 ? 0.5 : 0)) % 1
      const support = 0.48 - 0.145 * run
      const travel = clamp((u - support) / (1 - support), 0, 1)
      const recovery = Math.sin(Math.PI * travel)
      const strideLength = walk * (0.202 + 0.092 * run)
      const stride =
        (u < support ? 1 - (2 * u) / support : -Math.cos(Math.PI * travel) - 0.34 * run * Math.sin(travel * tau)) *
          strideLength +
        flying * (s === 1 ? 0.124 : -0.177)
      const kneeLift =
        walk * recovery * (0.115 + 0.094 * run + 0.048 * run * Math.cos(Math.PI * travel)) +
        tuck * (s === 1 ? 0.174 : 0.125)
      const drop = hipY - ankle - kneeLift
      const flex = Math.acos(clamp(Math.hypot(drop, stride) / (2 * legLength), 0, 1)) * DEG
      const angle = Math.atan2(-stride, drop) * DEG
      leg.transform.setRotation(angle - flex, 0, 0)
      calf.transform.setRotation(2 * flex, 0, 0)
      foot.transform.setRotation(
        -angle - flex + walk * recovery * (20 + 22 * run) * Math.cos(travel * Math.PI) + flying * 14,
        (3 + 4 * run) * s,
        0,
      )
      const lead = s === -1
      const emphasis = lead ? 1 : id === 'hand' ? 0.88 : id === 'shovel' ? 0.79 : 0.36
      const wave =
        portrait && lead ? smooth(0, 0.55, (time % 8.2) - 3.31) * (1 - smooth(1.85, 2.46, (time % 8.2) - 3.31)) : 0
      const carrying = lead ? toolWeight : 0
      const pose = portrait ? 1 - wave : 0
      const pump = -(1 - carrying * 0.69) * s * drive * (24 + 18 * run)
      const shoulder =
        4 +
        run * 12 +
        pump -
        carrying * (ui.fishing ? 61 : 37) -
        emphasis * (lift * prep + reach * hit) +
        5 * after
      upper.transform.setRotation(
        shoulder - 9 * pose - wave * 49 - (18 + 20 * s) * tuck,
        0,
        s * (19 + pose * 15 + 1.9 * breath + run * 5 + carrying * 11 + wave * 64 + flying * 17),
      )
      lower.transform.setRotation(
        -13 -
          13 * walk -
          30 * run +
          s * walk * Math.sin(phase - 0.9) * (9 + 11 * run) -
          carrying * 13 -
          21 * prep * emphasis -
          wave * 35 -
          pose * 22,
        0,
        s * (-5 - pose * 38 - 1.5 * breath - 8 * run + wave * 24 * Math.cos(time * 10)),
      )
    }
    grip.transform.worldPosition = limbs[0].hand.transform.worldPosition
    const rest = id === 'can' ? 0 : ui.fishing ? 46 : 14
    grip.transform.setRotation(
      rest * (1 - hit) + toolPitch * hit - 35 * prep + 8 * after,
      yawTwist * 0.54,
      id === 'can' ? 0 : ui.fishing ? 5 : 26 - hit * 21 + prep * 16,
    )
    const distance = Math.max(0, elevation - groundY)
    const softness = 1 / (1 + distance * 0.48)
    shadow.transform.setScale(softness, 1, softness)
    shadow.transform.setPosition(
      0,
      (groundItem?.id === 'rug' || groundItem?.id === 'carpet' ? 0.082 : 0) - distance / scale,
      0,
    )
  }
  update.spout = () => new Vector3(0, 0.245, 0.733).transformCoordinate(grip.transform.worldMatrix)
  update.rodTip = () => new Vector3(0, 1.6, 0).transformCoordinate(grip.transform.worldMatrix)
  update.dispose = () => {
    for (const e of owned.reverse()) lib.release(e)
    root.destroy()
    shirt.destroy()
    skirtRig?.mesh.destroy()
    skirt?.dispose()
    blink.dispose()
  }
  update.root = root
  return update
}
