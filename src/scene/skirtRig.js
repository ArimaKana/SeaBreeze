// Pure-math 3-bone skirt skinning and seated/swing drape helpers (zero engine/DOM dependency).
const DEG = 180 / Math.PI
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

export const SKIRT_WAIST_Y = 0.65

// Split skinning weights across [torso, frontHem, backHem] so the waist stays
// anchored to the torso while the front and back drape independently when seated.
export function skirtWeights(positions) {
  const count = positions.length / 3
  let minY = Infinity
  let maxR = 0
  const weights = new Array(count)
  for (let i = 0; i < count; i++) {
    const x = positions[3 * i]
    const y = positions[3 * i + 1]
    const z = positions[3 * i + 2]
    if (y < minY) minY = y
    const r = Math.hypot(x, z / 0.89)
    if (r > maxR) maxR = r
    const waist = smooth(0.5, 0.645, y)
    const hem = 1 - waist
    const front = smooth(-0.12, 0.14, z)
    weights[i] = [waist, hem * front, hem * (1 - front)]
  }
  return {
    weights,
    minY: Number.isFinite(minY) ? minY : 0.28,
    maxR: maxR || 0.4,
  }
}

// Target transforms (relative to the waist pivot at y = SKIRT_WAIST_Y) for
// [frontHem, backHem] during seated, swinging, riding, lying and bouncing poses.
export function skirtSeatedBones({ pose = 'sit', swingTheta = 0, airFrac = 0.55, minY = 0.28, maxR = 0.42 } = {}) {
  const skirtLen = Math.max(0.18, SKIRT_WAIST_Y - minY)
  if (pose === 'lie') {
    return {
      front: { pos: [0, 0, 0.015], rot: [0, 0, 0], scale: [1, 0.96, 0.96] },
      back: { pos: [0, 0, 0.03], rot: [0, 0, 0], scale: [0.96, 0.94, 0.72] },
      pendantX: 0,
    }
  }
  if (pose === 'bounce') {
    const a = clamp(airFrac, 0, 1)
    const bone = { pos: [0, 0.02 * a, 0.035 * a], rot: [0, 0, 0], scale: [1 + 0.08 * a, 1, 1 + 0.14 * a] }
    return { front: bone, back: bone, pendantX: -12 * a }
  }
  if (pose === 'ride') {
    const backScaleY = clamp((SKIRT_WAIST_Y - 0.445) / skirtLen, 0.34, 0.74)
    const frontScaleY = clamp((SKIRT_WAIST_Y - 0.42) / skirtLen, 0.42, 0.76)
    return {
      front: {
        pos: [0, -0.005, 0.095],
        rot: [-7, 0, 0],
        scale: [
          clamp(0.47 / Math.max(maxR, 0.3), 1.0, 1.14),
          frontScaleY,
          clamp(0.4 / Math.max(maxR * 0.89, 0.28), 0.96, 1.14),
        ],
      },
      back: {
        pos: [0, 0, 0.025],
        rot: [0, 0, 0],
        scale: [clamp(0.45 / Math.max(maxR, 0.3), 0.92, 1.06), backScaleY, 0.82],
      },
      pendantX: -20,
    }
  }
  // sit, soak, swing, slide, rock
  const isSwing = pose === 'swing'
  const isSlide = pose === 'slide'
  const th = isSwing ? clamp(swingTheta, -1, 1) : 0
  const backTargetY = isSwing ? 0.448 : 0.448
  const backScaleY = clamp((SKIRT_WAIST_Y - backTargetY) / skirtLen, 0.34, 0.72)
  const backScaleX = isSwing ? clamp(0.35 / Math.max(maxR, 0.3), 0.74, 0.94) : clamp(0.43 / Math.max(maxR, 0.3), 0.88, 1.0)
  const frontTargetY = isSlide ? 0.435 : isSwing ? 0.445 + Math.max(0, th) * 0.025 : 0.428
  const frontScaleY = clamp((SKIRT_WAIST_Y - frontTargetY) / skirtLen, 0.42, 0.74)
  const frontScaleX = isSwing ? clamp(0.37 / Math.max(maxR, 0.3), 0.78, 1.0) : clamp(0.44 / Math.max(maxR, 0.3), 0.94, 1.08)
  const frontScaleZ = clamp(0.39 / Math.max(maxR * 0.89, 0.28), 0.92, 1.16)
  const frontRotX = isSlide ? -14 : isSwing ? -8 - Math.max(0, th) * 12 - Math.min(0, th) * 2 : -7
  const frontOffsetY = isSwing ? Math.max(0, th) * 0.022 : -0.004
  const frontOffsetZ = (isSlide ? 0.12 : 0.105) + (isSwing ? Math.max(0, th) * 0.032 : 0)
  return {
    front: {
      pos: [0, frontOffsetY, frontOffsetZ],
      rot: [frontRotX, 0, 0],
      scale: [frontScaleX, frontScaleY, frontScaleZ],
    },
    back: {
      pos: [0, 0, 0.035],
      rot: [0, 0, 0],
      scale: [backScaleX, backScaleY, 0.78],
    },
    pendantX: isSlide ? -30 : -24 - Math.max(0, th) * 12,
  }
}

// Pure CPU skinning evaluator for unit tests to verify seated/swinging clearance.
export function applySkirtSkin(positions, bonePoses, weightData = skirtWeights(positions)) {
  const out = new Float32Array(positions.length)
  const xform = (x, y, z, b) => {
    const sx = x * b.scale[0]
    const sy = (y - SKIRT_WAIST_Y) * b.scale[1]
    const sz = z * b.scale[2]
    const rx = (b.rot[0] || 0) / DEG
    const ry = (b.rot[1] || 0) / DEG
    const cx = Math.cos(rx),
      snx = Math.sin(rx)
    const y1 = sy * cx - sz * snx
    const z1 = sy * snx + sz * cx
    const cy = Math.cos(ry),
      sny = Math.sin(ry)
    const x2 = sx * cy + z1 * sny
    const z2 = -sx * sny + z1 * cy
    return [x2 + b.pos[0], y1 + SKIRT_WAIST_Y + b.pos[1], z2 + b.pos[2]]
  }
  const { weights } = weightData
  for (let i = 0; i < weights.length; i++) {
    const x = positions[3 * i],
      y = positions[3 * i + 1],
      z = positions[3 * i + 2]
    const [w0, w1, w2] = weights[i]
    const f = xform(x, y, z, bonePoses.front)
    const b = xform(x, y, z, bonePoses.back)
    out[3 * i] = w0 * x + w1 * f[0] + w2 * b[0]
    out[3 * i + 1] = w0 * y + w1 * f[1] + w2 * b[1]
    out[3 * i + 2] = w0 * z + w1 * f[2] + w2 * b[2]
  }
  return out
}
