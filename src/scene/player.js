import { Skin, SkinnedMeshRenderer } from '@galacean/engine-core'
import { Matrix, Quaternion, Vector3, Vector4 } from '@galacean/engine-math'
import { group, box, ball, lathe, rod, cyl, ring, turn, tau, canvas2d, surface, picture } from './shapes.js'
import { body, sleeveCuff, forearm, thigh, shin, shoe } from './clothing.js'
import { rig, shirtMesh } from './shirt.js'
import { SKIRT_WAIST_Y, skirtWeights, skirtSeatedBones } from './skirtRig.js'
import { outfits } from '../game/outfits.js'
import { makeFace } from './face.js'
import { DEG, clamp, lerp, smooth, computeVertexNormals, createModelMesh, paintGeom } from './geometry.js'
import { MODEL_SCALE, ANKLE, footOf, hipOf, spring, strideOf, strokeOf } from './gait.js'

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

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1)
const turned = (axis, angle) => {
  const q = new Quaternion()
  Quaternion.rotationAxisAngle(axis, angle, q)
  return q
}
const along = (...list) =>
  list.reduce((a, b) => {
    Quaternion.multiply(a, b, a)
    return a
  })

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
  // The belt stays on the torso while front and back hem bones pivot about the
  // waist independently so skirts billow during a stride AND drape cleanly over
  // the lap without sinking through seats or clipping thighs when sitting/swinging.
  const frontHem = torso.createChild('FrontHem')
  const backHem = torso.createChild('BackHem')
  frontHem.transform.setPosition(0, SKIRT_WAIST_Y, 0)
  backHem.transform.setPosition(0, SKIRT_WAIST_Y, 0)
  const invWaist = new Matrix()
  Matrix.translation(new Vector3(0, -SKIRT_WAIST_Y, 0), invWaist)
  const skin = new Skin('Skirt')
  skin.rootBone = torso
  skin.bones = [torso, frontHem, backHem]
  skin.inverseBindMatrices = [new Matrix(), invWaist, invWaist.clone()]
  const renderer = torso.createChild('Skirt').addComponent(SkinnedMeshRenderer)
  const { weights, minY, maxR } = skirtWeights(skirt.mesh.positions)
  renderer.mesh = createModelMesh(lib.engine, skirt.mesh, {
    boneIndices: weights.map(() => new Vector4(0, 1, 2, 0)),
    boneWeights: weights.map(([w0, w1, w2]) => new Vector4(w0, w1, w2, 0)),
  })
  renderer.skin = skin
  renderer.setMaterial(skirt.fabric || lib.base)
  if (skirt.vertexColor) renderer.enableVertexColor = true
  renderer.localBounds.min.set(-0.68, 0.1, -0.68)
  renderer.localBounds.max.set(0.68, 0.78, 0.82)
  return { front: frontHem.transform, back: backHem.transform, minY, maxR, mesh: renderer.mesh }
}

export function playerModel(parent, lib, look, portrait = false, initialAngle = 0, cachePrefix = '') {
  const wear = { ...outfits.orchard, ...look }
  let blinkOffset = 0
  for (let i = 0; i < cachePrefix.length; i++) blinkOffset = (blinkOffset * 31 + cachePrefix.charCodeAt(i)) % 997
  blinkOffset *= 0.0173
  const root = parent.createChild(cachePrefix ? 'Visitor-' + cachePrefix : 'Player')
  const hips = root.createChild('Hip')
  const spine = hips.createChild('Spine')
  const neck = spine.createChild('Neck')
  const owned = []
  function piece(mount, name, build) {
    const part = lib.spawn(mount, cachePrefix + name, build)
    owned.push(part)
    return part
  }
  let blink, strands
  const head = piece(neck, 'head', (p) => {
    blink = makeFace(lib.engine, p, look)
    strands = blink.unpin()
    if (look.extra === 'hat') sunHat(p)
  })
  // Chin sits at the pivot. Looking around never lengthens the neck.
  head.transform.setScale(0.875, 0.929, 0.877)
  head.transform.setPosition(0, 0.423, 0.013)
  // Braids and tails swing from the head on springs of their own.
  const tails = strands.map(({ at, node }, i) => {
    const entity = piece(head, 'Tail' + i, (p) => p.add(node))
    entity.transform.setPosition(...at)
    return { entity, side: Math.sign(at[0]) || 1, high: at[1] > 0, x: { x: 0, v: 0 }, z: { x: 0, v: 0 } }
  })
  let skirt
  const torso = piece(spine, 'clothes', (p) => {
    skirt = body(p, wear, lib.engine)
  })
  const { chest, hip, legLength, armLength, shoulder, stance } = rig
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
  const scale = MODEL_SCALE
  root.transform.setScale(scale, scale, scale)
  let held,
    id,
    phase = 0,
    speed = 0,
    yaw = portrait || cachePrefix ? initialAngle : -0.13,
    bank = 0,
    toolWeight = 0,
    calm = 1,
    pour = 0
  const lean = { x: 0, v: 0 }
  function update(player, time, dt, ui, groundItem, elevation = 0, groundY = elevation, actPose = null) {
    const approach = (a, b, k) => lerp(a, b, 1 - Math.exp(-k * dt))
    if (actPose) {
      yaw = actPose.angle
      speed = 0
      bank = 0
      update.strike = 0
      if (id !== ui.tool) {
        held?.destroy()
        id = ui.tool
        held = id === 'hand' ? null : lib.spawn(grip, id, (p) => tool(p, id))
      }
      if (held) held.isActive = false
      toolWeight = 0
      const blend = clamp(actPose.poseBlend ?? 1, 0, 1)
      const hop = clamp(actPose.hop || 0, 0, 1)
      const breath = Math.sin(time * 2.67)
      const photoPose = ui.camera?.pose || (ui.cheer ? 'cheer' : ui.wave ? 'wave' : '')
      const mode = actPose.pose || 'sit'
      const lying = mode === 'lie'
      const bouncing = mode === 'bounce'
      const riding = mode === 'ride'
      const swinging = mode === 'swing'
      const sliding = mode === 'slide'
      const climb = smooth(0, 0.5, actPose.climbStep || 0)
      const step = Math.sin((actPose.climbStep || 0) * Math.PI)
      const air = actPose.airFrac ?? 0.55
      const standHipY = 2 * legLength + ANKLE - 0.006 - hop * 0.045
      root.transform.setPosition(actPose.x, elevation, actPose.z)
      root.transform.setRotation(0, yaw * DEG, 0)

      let targetHipY = 0.13,
        targetHipZ = 0,
        targetHipPitch = actPose.pitch || 0,
        targetHipRoll = actPose.roll || 0,
        targetSpinePitch = 0,
        targetSpineRoll = 0
      if (lying) {
        targetHipY = 0.21 + breath * 0.006
        targetHipZ = 0.1
        targetHipPitch = -88
        targetHipRoll = 0
        targetSpinePitch = breath * 1.2
      } else if (bouncing) {
        // At contact both shins and thighs flex by the same angle about
        // vertical. Account for the shorter reach without burying the shoes.
        targetHipY = 2 * legLength * Math.cos(0.32) + ANKLE - air * 0.06
        targetHipPitch = 0
        targetHipRoll = 0
        targetSpinePitch = -4 * air + breath * 0.6
        targetSpineRoll = Math.sin(time * 3) * 2.2
      } else if (sliding) {
        targetHipY = 0.15
        targetHipPitch = actPose.pitch ?? -18
        targetHipRoll = 0
        targetSpinePitch = -8 - targetHipPitch + breath * 0.6
      } else {
        targetHipY = 0.13
        targetHipPitch = actPose.pitch || 0
        targetHipRoll = actPose.roll || 0
        const posePitch = photoPose === 'shy' ? 4 : photoPose === 'cheer' ? -4 : riding ? 4 - targetHipPitch * 0.55 : 0
        const poseRoll = photoPose === 'shy' ? 4.5 : photoPose === 'hips' ? 2.5 * Math.sin(time * 2.1) : 0
        // On the swing, hips stay parallel to the board while spine relaxes gently upright.
        const swingCounter = swinging ? (actPose.swingTheta || 0) * 15 : 0
        targetSpinePitch = posePitch + swingCounter + breath * 0.8
        targetSpineRoll = poseRoll + Math.sin(time * 1.6) * 1.2
      }
      const standSpinePitch = 4 * hop + breath * 0.57
      if (swinging || riding) {
        // Offset the hip along the seat normal as the board tilts.
        targetHipZ = targetHipY * Math.sin(targetHipPitch / DEG)
        targetHipY *= Math.cos(targetHipPitch / DEG)
      }
      hips.transform.setPosition(0, lerp(standHipY, targetHipY, blend), lerp(0, targetHipZ, blend))
      hips.transform.setRotation(lerp(0, targetHipPitch, blend), 0, lerp(0, targetHipRoll, blend))
      spine.transform.setRotation(
        lerp(standSpinePitch, targetSpinePitch, blend),
        0,
        lerp(0, targetSpineRoll, blend),
      )

      if (skirtRig) {
        const seated = skirtSeatedBones({
          pose: mode,
          swingTheta: actPose.swingTheta || 0,
          airFrac: air,
          minY: skirtRig.minY,
          maxR: skirtRig.maxR,
        })
        const standPush = 0.045 * hop
        const standLift = 0.015 * hop
        const standScaleX = 1 + 0.06 * hop
        const standScaleZ = 1 + 0.12 * hop
        const applyBone = (bone, target) => {
          bone.setPosition(
            lerp(0, target.pos[0], blend),
            SKIRT_WAIST_Y + lerp(standLift, target.pos[1], blend),
            lerp(standPush, target.pos[2], blend),
          )
          bone.setRotation(lerp(0, target.rot[0], blend), lerp(0, target.rot[1], blend), lerp(0, target.rot[2], blend))
          bone.setScale(
            lerp(standScaleX, target.scale[0], blend),
            lerp(1, target.scale[1], blend),
            lerp(standScaleZ, target.scale[2], blend),
          )
        }
        applyBone(skirtRig.front, seated.front)
        applyBone(skirtRig.back, seated.back)
        pendant?.transform.setRotation(lerp(-14 * hop, seated.pendantX, blend), 0, 0)
      }

      neck.transform.setPosition(0, (rig.neck - hip) * chest[1] + breath * 0.004, 0.026)
      const headYaw =
        photoPose === 'peek'
          ? Math.sin(time * 1.8) * 18
          : lying
            ? Math.sin(time * 0.9) * 4
            : Math.sin(time * 1.2) * 8
      const headPitch =
        lying
          ? 6
          : sliding || bouncing
            ? -12
            : photoPose === 'cheer'
              ? -8
              : photoPose === 'shy'
                ? 7
                : -8 + breath * 1.4
      const headRoll = photoPose === 'shy' ? -11 : photoPose === 'wave' ? 6 : Math.sin(time * 1.4) * 2.4
      neck.transform.setRotation(
        lerp(-12 + breath * 1.4, headPitch, blend),
        lerp(0, headYaw, blend),
        lerp(0, headRoll, blend),
      )
      for (const { entity, side, x, z } of tails) {
        const back = lying
          ? -8
          : swinging
            ? 14 + Math.abs(actPose.swingTheta || 0) * 28
            : sliding
              ? 24
              : bouncing
                ? 18 * air
                : 4 + 12 * hop
        spring(x, clamp(lerp(4 + 12 * hop, back, blend) + breath * 2, -25, 52), 12, 0.4, dt)
        spring(z, side * lerp(4 + 6 * hop, bouncing || sliding ? 10 : 4, blend), 12, 0.4, dt)
        entity.transform.setRotation(x.x, 0, z.x)
      }
      const bt = time + blinkOffset
      blink((lying && blend > 0.7 && !photoPose) || bt % 4.38 > 4.256 || bt % 10.1 > 9.971)
      for (const { s, upper, lower, leg, calf, foot } of limbs) {
        let actLegQ, actCalfX, actFootQ
        if (lying) {
          actLegQ = along(turned(Z, s * 0.04), turned(X, -0.05))
          actCalfX = 8
          actFootQ = turned(X, 0.16)
        } else if (bouncing) {
          const flex = 0.32 + air * 0.29
          actLegQ = along(turned(Z, s * 0.08 * air), turned(X, -flex))
          actCalfX = flex * 2 * DEG
          actFootQ = turned(X, lerp(-flex, 0.22, air))
        } else if (sliding) {
          actLegQ = along(turned(Z, s * 0.07), turned(X, -1.52))
          actCalfX = 18
          actFootQ = turned(X, 0.25)
        } else if (riding) {
          // Straddle the saddle or seesaw, keeping the boots outside the beam.
          actLegQ = along(turned(Y, s * 0.42), turned(Z, s * 0.26), turned(X, -1.02))
          actCalfX = 62
          actFootQ = along(turned(X, -0.06), turned(Z, -s * 0.26))
        } else if (swinging) {
          const th = actPose.swingTheta || 0
          actLegQ = along(turned(Z, s * 0.05), turned(X, -1.46 - th * 0.14))
          actCalfX = clamp(74 - th * 34, 18, 108)
          actFootQ = turned(X, 0.14)
        } else {
          // sit / soak
          const kick = Math.sin(time * 2.1 + (s > 0 ? 0 : 1.7)) * 4
          actLegQ = along(turned(Z, s * 0.06), turned(X, -1.46))
          actCalfX = 84 + kick
          actFootQ = turned(X, 0.1)
        }
        if (blend < 0.999) {
          const hopFlex = Math.max(0, s * step) * 0.81 + hop * 0.48
          const standLegQ = along(turned(Z, s * 0.03 * hop), turned(X, -hopFlex))
          const standCalfX = hopFlex * 1.9 * DEG
          const standFootQ = turned(X, hop * 0.14)
          const legOut = new Quaternion()
          const footOut = new Quaternion()
          Quaternion.slerp(standLegQ, actLegQ, blend, legOut)
          Quaternion.slerp(standFootQ, actFootQ, blend, footOut)
          leg.transform.rotationQuaternion = legOut
          calf.transform.setRotation(lerp(standCalfX, actCalfX, blend), 0, 0)
          foot.transform.rotationQuaternion = footOut
        } else {
          leg.transform.rotationQuaternion = actLegQ
          calf.transform.setRotation(actCalfX, 0, 0)
          foot.transform.rotationQuaternion = actFootQ
        }
        const lead = s === -1
        let swingX,
          swingY = 0,
          swingZ,
          swingLX,
          swingLZ
        if (photoPose === 'cheer') {
          swingX = -56 - 6 * Math.sin(time * 4.4)
          swingZ = s * (82 + 8 * Math.sin(time * 4.4))
          swingLX = -24
          swingLZ = s * 10
        } else if (photoPose === 'shy') {
          swingX = -32
          swingZ = s * 8
          swingLX = -44
          swingLZ = -s * 42
        } else if (photoPose === 'wave' && lead) {
          swingX = -45
          swingZ = s * 83
          swingLX = -48
          swingLZ = s * (24 * Math.cos(time * 10) - 5)
        } else if (photoPose === 'peek' && lead) {
          swingX = -78
          swingZ = s * 42
          swingLX = -68
          swingLZ = -s * 44
        } else if (lying) {
          swingX = -10
          swingZ = s * 14
          swingLX = -32
          swingLZ = -s * 24
        } else if (sliding) {
          swingX = -62
          swingZ = s * 84
          swingLX = -20
          swingLZ = s * 8
        } else if (bouncing) {
          swingX = -14 - air * 52
          swingZ = s * (24 + air * 58)
          swingLX = -24 - air * 14
          swingLZ = s * 6
        } else if (swinging) {
          const th = actPose.swingTheta || 0
          swingX = -16 + 42 * th
          swingZ = s * clamp(49 + 26 * th, 33, 64)
          swingLX = -51 - 40 * th
          swingLZ = s * Math.max(0, th - 0.36) * 41
        } else if (riding) {
          swingX = -46 + targetHipPitch * 0.5
          swingZ = s * 18
          swingLX = -36
          swingLZ = -s * 22
        } else {
          // sit / soak
          swingX = -24
          swingZ = s * (18 + breath * 1.4)
          swingLX = -46
          swingLZ = -s * 16
        }
        const standArmX = lerp(4 - 22 * hop, -38 + s * step * 21, climb)
        const standArmZ = s * (19 + 1.9 * breath + 20 * hop)
        const standArmLX = lerp(-13 - 14 * hop, -58, climb)
        const standArmLZ = s * (-5 - 1.5 * breath)
        upper.transform.setRotation(lerp(standArmX, swingX, blend), swingY * blend, lerp(standArmZ, swingZ, blend))
        lower.transform.setRotation(lerp(standArmLX, swingLX, blend), 0, lerp(standArmLZ, swingLZ, blend))
      }
      shadow.isActive = bouncing || blend < 0.85
      if (shadow.isActive) {
        const distance = Math.max(0, elevation - groundY)
        const softness = (1 / (1 + distance * 0.48)) * (bouncing ? 1 : 1 - blend * 0.7)
        shadow.transform.setScale(softness, 1, softness)
        shadow.transform.setPosition(0, -distance / scale, 0)
      }
      return
    }
    shadow.isActive = true
    hips.transform.setRotation(0, 0, 0)
    const turnAngle = Math.atan2(Math.sin(player.angle - yaw), Math.cos(player.angle - yaw))
    yaw += turnAngle * (1 - Math.exp(-17 * dt))
    // Tiles per second, so the legs keep pace with the ground.
    const before = speed
    speed = approach(speed, ui.moving ? clamp(ui.velocity || 3.59, 0, 7.4) : 0, ui.moving ? 13 : 17)
    const flying = ui.air ? smooth(0, 0.07, ui.air.age) : 0
    const grounded = 1 - flying
    const tuck = flying * (1 - smooth(3, 9, Math.abs(ui.air?.speed || 0)) * 0.75)
    const landing = ui.landing || 0
    const stride = strideOf(speed)
    const walk = stride.step * grounded,
      run = stride.run * grounded,
      sprint = stride.sprint * grounded,
      dash = smooth(5.8, 7, speed) * grounded
    bank = approach(bank, clamp(turnAngle, -1, 1) * walk, 9)
    const previous = phase
    phase += ((dt * tau) / stride.period) * smooth(0.02, 0.3, speed) * grounded
    const contact = Math.floor(phase / Math.PI)
    update.strike = walk > 0.25 && contact !== Math.floor(previous / Math.PI) ? (contact % 2 ? 1 : -1) : 0
    update.ahead = (stride.travel * 0.5 - 0.06) * scale
    // Limbs and cloth each follow the legs a little later than the last.
    const beat = 2 * phase - tau * stride.support,
      drive = walk * Math.cos(phase + 0.25),
      sway = walk * Math.cos(phase - Math.PI * stride.support),
      fall = -Math.sin(beat - 0.5),
      breath = Math.sin(time * 2.67)
    // Running leans into the wind and lets both arms trail out like wings.
    const bob = Math.cos(2 * phase - 2.6),
      sideSway = Math.sin(phase - 0.7)
    // Leaning into a start and rocking back at a stop.
    const surge = dt > 0 ? clamp((speed - before) / dt, -40, 40) : 0
    const pitch = spring(lean, 2 * walk + 9.5 * run + 5.1 * sprint + 4 * dash * (1 - sprint) + surge * 0.12, 15, 0.5, dt)
    if (id !== ui.tool) {
      held?.destroy()
      id = ui.tool
      held = id === 'hand' ? null : lib.spawn(grip, id, (p) => tool(p, id))
      toolWeight = 0
    }
    if (held) held.isActive = !ui.camera
    toolWeight = approach(toolWeight, held && !ui.camera ? 1 : 0, 16)
    // Whoever arrives somewhere to do something has just stopped, so a gesture
    // may still begin. One given up on the way does not come back at the end.
    const swing = ui.swing || 0
    calm = approach(calm, ui.moving ? 0 : !swing || swing > 0.65 ? 1 : calm, 22)
    pour = approach(pour, swing ? 1 : 0, 14)
    const { prep, hit, after, tip } = strokeOf(id, 1 - swing, calm, pour)
    const [lift, reach, twist, toolPitch, bend] = gestures[id]
    const hipY =
      2 * legLength + ANKLE - 0.006 + hipOf(stride, phase) * grounded + tuck * 0.018 - 0.038 * hit - 0.021 * prep - landing * 0.077
    const photoPose = ui.camera?.pose || (ui.cheer ? 'cheer' : ui.wave ? 'wave' : '')
    const poseBounce = photoPose === 'cheer' ? Math.abs(Math.sin(time * 4.4)) * 0.042 : 0
    const idle = (1 - walk) * Math.sin(time * 1.52)
    const yawTwist = (hit - prep) * twist
    root.transform.setPosition(player.x, elevation + (groundItem?.id === 'bridge' ? 0.135 : 0) + 0.004 + poseBounce, player.z)
    root.transform.setRotation(0, yaw * DEG, 0)
    const shift = -lerp(0.03, 0.014, run) * sway + 0.009 * idle
    hips.transform.setPosition(shift, hipY, 0)
    // Running rocks side to side with each step instead of vaulting over a leg.
    const poseRoll = photoPose === 'shy' ? 4.5 : photoPose === 'hips' ? 2.5 * Math.sin(time * 2.1) : 0
    const roll =
      1.25 * idle +
      poseRoll +
      lerp(lerp(3.2, 2.2, run) * sway, 4.3 * Math.sin(phase - 0.3) * walk, sprint) -
      11 * bank -
      3 * hit
    // The shoulders turn with the arms and against the legs.
    const twistY = lerp(-lerp(5, 11, run) * drive, -0.07 * DEG * Math.cos(phase - 0.35) * walk, sprint)
    const posePitch = photoPose === 'shy' ? 4 : photoPose === 'cheer' ? -4 : 0
    spine.transform.setRotation(
      pitch + posePitch + 1.8 * run * fall + 4 * tuck + landing * 13 + bend * hit - 7 * prep + breath * 0.57,
      twistY + yawTwist,
      roll,
    )
    if (skirtRig) {
      const lift = 0.34 * walk + 0.4 * run + tuck + 0.38 * landing
      const push = 0.026 * walk + 0.03 * run + 0.074 * tuck + 0.035 * landing
      const flare = run * Math.max(0, fall)
      // Below the belt the cloth hangs down instead of leaning along, turns
      // with the hips and billows as the body drops. Both hem bones pivot at the waist.
      const hang = (-0.5 * pitch - 2.5 * run * fall) / DEG,
        turnY = (lerp(6, 17, run) * drive) / DEG
      for (const bone of [skirtRig.front, skirtRig.back]) {
        bone.setRotation(hang * DEG, turnY * DEG, 0)
        bone.setPosition(-0.6 * shift, SKIRT_WAIST_Y + 0.018 * lift + 0.022 * flare, push)
        bone.setScale(1 + 0.08 * lift + 0.07 * flare, 1, 1 + 0.2 * lift + 0.07 * flare)
      }
      pendant?.transform.setRotation(-30 * lift - 7 * run * fall, 0, 7 * drive)
    }
    neck.transform.setPosition(0, (rig.neck - hip) * chest[1] + breath * 0.004 - 0.006 * run * fall, 0.026)
    const glance =
      photoPose === 'peek'
        ? Math.sin(time * 1.8) * 18
        : photoPose
          ? idle * 2
          : idle * 4 + smooth(0.55, 1, Math.cos(time * 1.19)) * 6 * (1 - walk)
    const headPitchPose = photoPose === 'cheer' ? -6 : photoPose === 'shy' ? 7 : 0
    const headRollPose = photoPose === 'shy' ? -11 : photoPose === 'wave' ? 6 : 0
    neck.transform.setRotation(
      (portrait || photoPose ? -5 : -14) +
        headPitchPose +
        breath * 1.7 -
        0.72 * pitch -
        7 * tuck +
        landing * 3 +
        hit * 8 -
        bend * hit * 0.4 +
        after * 3 -
        1.43 * sprint +
        lerp(1.2, 3.2, run) * walk * Math.cos(beat - 0.9),
      glance -
        twistY * 0.85 -
        yawTwist * 0.74 +
        clamp(turnAngle * DEG, -15, 15) -
        (portrait || photoPose ? 0 : Math.sin(yaw) * 14),
      headRollPose +
        idle * 2.2 -
        lerp(1.6, 3.4, run) * walk * Math.cos(phase - Math.PI * stride.support - 0.7) +
        bank * 5,
    )
    for (const { entity, side, high, x, z } of tails) {
      // Trailing in the wind, thrown up by each drop of the body and swung out
      // by a turn.
      const back = (high ? 20 : 25) * run + 18 * sprint + 6 * dash + 3 * walk + 8 * run * Math.cos(beat - 1.5) + surge * 0.5 - 12 * landing
      const out = 6 * run + 9 * tuck + 5 * run * Math.max(0, fall)
      spring(x, clamp(back - 0.2 * pitch + 2.4 * breath * (1 - walk), -30, 58), 13, 0.36, dt)
      spring(z, side * out + lerp(5, 8, run) * walk * Math.cos(phase - 1.6) + clamp(turnAngle, -1, 1) * 16, 12, 0.38, dt)
      entity.transform.setRotation(x.x, 0, z.x)
    }
    const bt = time + blinkOffset
    blink(bt % 4.38 > 4.256 || bt % 10.1 > 9.971)
    for (const { s, upper, lower, leg, calf, foot } of limbs) {
      // Solve two equal-length segments from the hip to the ankle the stride
      // asks for. In the air the legs hold a leap instead.
      const at = footOf(stride, (phase / tau + (s === 1 ? 0.5 : 0)) % 1)
      const forward = at.z * grounded + flying * (s === 1 ? 0.124 : -0.177)
      const height = lerp(at.y, ANKLE, flying) + tuck * (s === 1 ? 0.174 : 0.125)
      // Running feet land closer to the middle.
      const inward = s * (-0.02 * walk - 0.024 * run) - shift * walk
      const drop = hipY - height
      const below = Math.hypot(drop, inward)
      const splay = Math.atan2(inward, drop)
      const flex = Math.acos(clamp(Math.hypot(below, forward) / (2 * legLength), 0, 1))
      const angle = Math.atan2(-forward, below) - flex
      leg.transform.rotationQuaternion = along(turned(Z, splay), turned(X, angle))
      calf.transform.setRotation(2 * flex * DEG, 0, 0)
      foot.transform.rotationQuaternion = along(
        turned(X, -angle - 2 * flex),
        turned(Z, -splay),
        turned(Y, ((3 + 2 * run) * s) / DEG),
        turned(X, at.pitch * grounded + (flying * 14) / DEG),
      )
      const lead = s === -1
      const emphasis = lead ? 1 : id === 'hand' ? 0.88 : id === 'shovel' ? 0.79 : 0.36
      const photoWave = photoPose === 'wave' && lead ? 1 : 0
      const wave =
        photoWave ||
        (portrait && lead ? smooth(0, 0.55, (time % 8.2) - 3.31) * (1 - smooth(1.85, 2.46, (time % 8.2) - 3.31)) : 0)
      const carrying = photoPose ? 0 : lead ? toolWeight : 0
      const pose = portrait || photoPose === 'hips' ? 1 - wave : 0
      // Opposite the leg on its own side: 1 is all the way forward. The elbow
      // closes as the hand comes up and the fist crosses towards the middle.
      const free = 1 - carrying * 0.69
      const pump = s * drive * free,
        late = s * walk * Math.cos(phase - 0.25) * free
      const shoulder =
        4 +
        run * 10 * free -
        pump * lerp(25, 47, run) -
        carrying * (ui.fishing ? 61 : 37) -
        emphasis * (lift * prep + reach * tip) +
        5 * after
      let swingX = shoulder - 9 * pose - wave * 49 - (18 + 20 * s) * tuck
      let swingY = -s * run * free * (7 + 7 * late)
      let swingZ =
        s * (19 + pose * 15 + 1.9 * breath + run * (9 + 4 * Math.max(0, fall)) + carrying * 11 + wave * 64 + flying * 17)
      let swingLX =
        -13 -
        9 * walk -
        56 * run * free -
        30 * run * (1 - free) -
        late * lerp(11, 17, run) -
        carrying * 13 -
        21 * prep * emphasis -
        wave * 35 -
        pose * 22
      let swingLZ = s * (-5 - pose * 38 - 1.5 * breath - 8 * run + wave * 24 * Math.cos(time * 10))
      if (photoPose === 'cheer') {
        swingX = -56 - 6 * Math.sin(time * 4.4)
        swingZ = s * (82 + 8 * Math.sin(time * 4.4))
        swingLX = -24
        swingLZ = s * 10
      } else if (photoPose === 'shy') {
        swingX = -32
        swingZ = s * 8
        swingLX = -44
        swingLZ = -s * 42
      } else if (photoPose === 'peek' && lead) {
        swingX = -78
        swingZ = s * 42
        swingLX = -68
        swingLZ = -s * 44
      }
      // Running: both arms stretch out to the sides and back, where they only
      // bob along with the steps instead of pumping across the chest.
      const armRun = sprint * (lead ? 1 - carrying : 1)
      const wingX =
        (0.5 + 0.05 * bob + 0.06 * s * sideSway) * DEG -
        emphasis * (lift * prep + reach * tip) +
        5 * after -
        9 * pose -
        wave * 49 -
        (18 + 20 * s) * tuck
      const wingZ =
        s * (0.9 + 0.08 * bob + 0.07 * s * sideSway) * DEG +
        s * (pose * 15 + 1.9 * breath + carrying * 11 + wave * 64 + flying * 17)
      const wingLX = -(0.1 + 0.05 * bob) * DEG - carrying * 13 - 21 * prep * emphasis - wave * 35 - pose * 22
      const wingLZ = s * (-5 - pose * 38 - 1.5 * breath + wave * 24 * Math.cos(time * 10))
      upper.transform.setRotation(lerp(swingX, wingX, armRun), swingY * (1 - armRun), lerp(swingZ, wingZ, armRun))
      lower.transform.setRotation(lerp(swingLX, wingLX, armRun), 0, lerp(swingLZ, wingLZ, armRun))
    }
    grip.transform.worldPosition = limbs[0].hand.transform.worldPosition
    const rest = id === 'can' ? 0 : ui.fishing ? 46 : 14
    grip.transform.setRotation(
      rest * (1 - tip) + toolPitch * tip - 35 * prep + 8 * after,
      yawTwist * 0.54,
      id === 'can' ? 0 : ui.fishing ? 5 : 26 - tip * 21 + prep * 16,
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
