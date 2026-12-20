import { clamp } from './catalog.js'

export const ALBUM_KEY = 'pomelo-isle-album-v1'
export const MAX_PHOTOS = 12

export const PHOTO_FILTERS = [
  { id: 'none', name: '原色', css: 'none' },
  { id: 'warm', name: '暖阳', css: 'brightness(1.05) contrast(1.04) saturate(1.2) sepia(0.16)' },
  { id: 'sea', name: '海盐', css: 'brightness(1.04) contrast(1.03) saturate(1.12) hue-rotate(-9deg)' },
  { id: 'film', name: '胶片', css: 'contrast(1.08) saturate(0.84) sepia(0.24) brightness(0.98)' },
  { id: 'sakura', name: '粉樱', css: 'brightness(1.06) saturate(1.16) hue-rotate(-14deg) sepia(0.1)' },
]

export const PHOTO_FRAMES = [
  { id: 'none', name: '无画框' },
  { id: 'polaroid', name: '拍立得' },
  { id: 'postcard', name: '明信片' },
  { id: 'film', name: '电影感' },
]

export const PHOTO_POSES = [
  { id: 'idle', name: '自然' },
  { id: 'wave', name: '招手' },
  { id: 'cheer', name: '开心' },
  { id: 'hips', name: '叉腰' },
  { id: 'shy', name: '害羞' },
  { id: 'peek', name: '张望' },
]

export const CAMERA_LENSES = [
  { id: 'rear', name: '后置' },
  { id: 'front', name: '前置自拍' },
]

export const CAMERA_PRESETS = {
  selfie: { id: 'selfie', name: '自拍', distance: 3.1, pitch: 0.13, height: 1.2, fov: 48 },
  classic: { id: 'classic', name: '标准', distance: 5.8, pitch: 0.28, height: 1.15, fov: 38 },
  closeup: { id: 'closeup', name: '特写', distance: 3.1, pitch: 0.14, height: 1.32, fov: 32 },
  wide: { id: 'wide', name: '广角', distance: 10.8, pitch: 0.44, height: 1.05, fov: 46 },
  low: { id: 'low', name: '仰拍', distance: 4.2, pitch: 0.03, height: 1.28, fov: 40 },
}

export const REAR_CAMERA_PRESETS = {
  classic: { id: 'classic', name: '标准', distance: 0, pitch: 0.06, height: 1.42, fov: 42 },
  closeup: { id: 'closeup', name: '长焦', distance: 0, pitch: 0.04, height: 1.42, fov: 24 },
  wide: { id: 'wide', name: '广角', distance: 0, pitch: 0.08, height: 1.46, fov: 58 },
  low: { id: 'low', name: '仰拍', distance: 0, pitch: -0.2, height: 0.94, fov: 46 },
}

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export function filterCss(id) {
  return PHOTO_FILTERS.find((f) => f.id === id)?.css || 'none'
}

export function presetsForLens(lens = 'rear') {
  return Object.values(lens === 'rear' ? REAR_CAMERA_PRESETS : CAMERA_PRESETS)
}

export function createCameraState(player, inside = false, { lens = 'rear', yaw } = {}) {
  const mode = lens === 'front' ? 'front' : 'rear'
  const base =
    mode === 'rear'
      ? REAR_CAMERA_PRESETS.classic
      : inside
        ? { ...CAMERA_PRESETS.selfie, pitch: 0.18, height: 1.18 }
        : CAMERA_PRESETS.selfie
  const fallbackYaw = mode === 'rear' ? (player?.angle ?? (inside ? Math.PI : 0)) : inside ? 0 : (player?.angle ?? 0)
  return {
    lens: mode,
    yaw: wrapAngle(Number.isFinite(yaw) ? yaw : fallbackYaw),
    pitch: base.pitch,
    distance: base.distance,
    fov: base.fov,
    height: base.height,
    offsetX: 0,
    offsetZ: 0,
    preset: base.id,
    filter: 'none',
    frame: 'none',
    pose: 'wave',
    grid: false,
    lookAtCam: true,
    hideUi: false,
    tab: '机位',
  }
}

export function setCameraLensState(cam, lens, inside = false) {
  if (!cam || (lens !== 'rear' && lens !== 'front')) return false
  if (cam.lens === lens) return false
  // Flipping yaw by PI preserves the scenic background direction in frame:
  // rear looks along +(sin, cos), while front sits at +(sin, cos)*d looking along -(sin, cos).
  cam.yaw = wrapAngle(cam.yaw + Math.PI)
  cam.lens = lens
  cam.offsetX = 0
  cam.offsetZ = 0
  if (lens === 'front') {
    const p = CAMERA_PRESETS.selfie
    cam.preset = p.id
    cam.distance = inside ? Math.min(p.distance, 8.2) : p.distance
    cam.pitch = inside ? 0.18 : p.pitch
    cam.height = inside ? 1.18 : p.height
    cam.fov = p.fov
    cam.lookAtCam = true
  } else {
    const p = REAR_CAMERA_PRESETS.classic
    cam.preset = p.id
    cam.distance = 0
    cam.pitch = p.pitch
    cam.height = p.height
    cam.fov = p.fov
  }
  return true
}

export function applyCameraPreset(cam, presetId, inside = false) {
  const table = cam?.lens === 'rear' ? REAR_CAMERA_PRESETS : CAMERA_PRESETS
  const p = table[presetId]
  if (!p) return false
  cam.preset = p.id
  cam.distance = cam.lens === 'rear' ? 0 : inside ? Math.min(p.distance, 8.2) : p.distance
  cam.pitch = cam.lens === 'rear' ? p.pitch : inside ? Math.max(0.12, p.pitch) : p.pitch
  cam.height = p.height
  cam.fov = p.fov
  cam.offsetX = 0
  cam.offsetZ = 0
  return true
}

export function orbitCameraState(cam, dx, dy, inside = false) {
  cam.yaw = wrapAngle(cam.yaw - dx * 0.0062)
  if (cam.lens === 'rear') {
    cam.pitch = clamp(cam.pitch + dy * 0.0046, -0.52, 0.72)
  } else {
    cam.pitch = clamp(cam.pitch + dy * 0.0046, inside ? 0.08 : -0.06, 1.02)
  }
}

export function zoomCameraState(cam, delta, inside = false) {
  if (cam.lens === 'rear') {
    cam.fov = clamp(cam.fov - delta * 8.5, 18, 64)
    return
  }
  const maxD = inside ? 9.5 : 15.5
  cam.distance = clamp(cam.distance - delta * 2.8, 2.2, maxD)
}

export function panCameraState(cam, dx, dz, dy = 0) {
  const c = Math.cos(cam.yaw),
    s = Math.sin(cam.yaw)
  const sign = cam.lens === 'rear' ? -1 : 1
  // Front camera looks along (-s, -c) with screen right (c, -s);
  // rear camera looks along (+s, +c) with screen right (-c, +s).
  cam.offsetX = clamp(cam.offsetX + sign * (dx * c - dz * s) * 2.6, -5.5, 5.5)
  cam.offsetZ = clamp(cam.offsetZ + sign * (-dx * s - dz * c) * 2.6, -5.5, 5.5)
  cam.height = clamp(cam.height + dy * 1.4, 0.45, 3.2)
}

// Compute exact world-space camera position, target, and orthonormal view basis
// for both rear (first-person viewfinder) and front (selfie/portrait) lenses.
export function computePhotoCameraPose(cam, anchor, { inside = false, surfaceY = null, aspect = 16 / 9 } = {}) {
  const groundAt = (x, z) => (typeof surfaceY === 'function' ? surfaceY(x, z) : anchor.groundY || 0)
  const actLift = anchor.actLift || 0
  let cx, cy, cz, tx, ty, tz, span
  if (cam.lens === 'rear') {
    cx = anchor.x + (cam.offsetX || 0)
    cz = anchor.z + (cam.offsetZ || 0)
    const baseGround = inside ? 0 : groundAt(cx, cz)
    const floorAtCam = inside ? 0.45 : baseGround + 0.45
    cy = Math.max(baseGround + cam.height + actLift * 0.85, floorAtCam)
    const lookDist = 10
    const horiz = Math.cos(cam.pitch) * lookDist
    tx = cx + Math.sin(cam.yaw) * horiz
    tz = cz + Math.cos(cam.yaw) * horiz
    ty = cy - Math.sin(cam.pitch) * lookDist
    span = 2 * 6 * Math.tan((cam.fov * Math.PI) / 360)
  } else {
    tx = anchor.x + (cam.offsetX || 0)
    tz = anchor.z + (cam.offsetZ || 0)
    const baseGround = inside ? 0 : groundAt(tx, tz)
    ty = baseGround + cam.height + actLift * 0.72
    const reach = Math.cos(cam.pitch) * cam.distance
    cx = tx + Math.sin(cam.yaw) * reach
    cz = tz + Math.cos(cam.yaw) * reach
    const floorAtCam = inside ? 0.35 : groundAt(cx, cz) + 0.35
    cy = Math.max(ty + Math.sin(cam.pitch) * cam.distance, floorAtCam)
    span = 2 * cam.distance * Math.tan((cam.fov * Math.PI) / 360)
  }
  const dx = tx - cx,
    dy = ty - cy,
    dz = tz - cz
  const len = Math.hypot(dx, dy, dz) || 1
  const fx = dx / len,
    fy = dy / len,
    fz = dz / len
  const hLen = Math.hypot(fx, fz) || 1
  const rx = -fz / hLen,
    ry = 0,
    rz = fx / hLen
  const ux = ry * fz - rz * fy,
    uy = rz * fx - rx * fz,
    uz = rx * fy - ry * fx
  return {
    lens: cam.lens || 'rear',
    cx,
    cy,
    cz,
    tx,
    ty,
    tz,
    fx,
    fy,
    fz,
    rx,
    ry,
    rz,
    ux,
    uy,
    uz,
    flatFx: fx / hLen,
    flatFz: fz / hLen,
    fov: cam.fov,
    aspect: aspect > 0.2 ? aspect : 16 / 9,
    span,
  }
}

export function isPointInCameraLens(pose, point, { minDist = 0.6, maxDist = 18, padX = 1.02, padY = 1.08 } = {}) {
  if (!pose || !point) return false
  const vx = point.x - pose.cx
  const vy = (point.y ?? 0) - pose.cy
  const vz = point.z - pose.cz
  const depth = vx * pose.fx + vy * pose.fy + vz * pose.fz
  if (depth < minDist || depth > maxDist) return false
  const tanV = Math.tan((pose.fov * Math.PI) / 360)
  const tanH = tanV * pose.aspect
  const projX = vx * pose.rx + vy * pose.ry + vz * pose.rz
  const projY = vx * pose.ux + vy * pose.uy + vz * pose.uz
  return Math.abs(projX) <= depth * tanH * padX && Math.abs(projY) <= depth * tanV * padY
}

function resolveStorage(storage) {
  if (storage) return storage
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

export function loadAlbum(storage) {
  const store = resolveStorage(storage)
  if (!store) return []
  try {
    const raw = store.getItem(ALBUM_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((p) => p && typeof p.id === 'string' && typeof p.dataUrl === 'string').slice(0, MAX_PHOTOS)
  } catch {
    return []
  }
}

function writeAlbum(list, storage) {
  const store = resolveStorage(storage)
  if (!store) return list
  const copy = list.slice(0, MAX_PHOTOS)
  while (copy.length >= 0) {
    try {
      store.setItem(ALBUM_KEY, JSON.stringify(copy))
      return copy
    } catch {
      if (!copy.length) return []
      copy.pop()
    }
  }
  return []
}

export function savePhotoToAlbum(photo, storage) {
  const existing = loadAlbum(storage).filter((p) => p.id !== photo.id)
  return writeAlbum([photo, ...existing].slice(0, MAX_PHOTOS), storage)
}

export function deletePhotoFromAlbum(id, storage) {
  const next = loadAlbum(storage).filter((p) => p.id !== id)
  return writeAlbum(next, storage)
}

// Composite the live sky backdrop, stars, 3D WebGL scene, color filter and
// decorative frame into a crisp shareable image.
export function composePhoto({
  worldCanvas,
  skyCanvas,
  daylight = { day: 1, sunset: 0 },
  weather = { cloud: 0, rain: 0, snow: 0 },
  inside = false,
  filterId = 'none',
  frameId = 'none',
  caption = '海风茶话会',
  subCaption = '',
  maxWidth = 1280,
}) {
  const srcW = worldCanvas.width || 1280
  const srcH = worldCanvas.height || 720
  const scale = Math.min(1, maxWidth / srcW)
  const imgW = Math.max(320, Math.round(srcW * scale))
  const imgH = Math.max(180, Math.round(srcH * scale))

  // Stage 1: render the scene + sky + filter onto a clean scene buffer.
  const sceneBuf = document.createElement('canvas')
  sceneBuf.width = imgW
  sceneBuf.height = imgH
  const sctx = sceneBuf.getContext('2d')

  if (inside) {
    sctx.fillStyle = '#58afa0'
    sctx.fillRect(0, 0, imgW, imgH)
  } else {
    // Daytime clear sky gradient matching public/breeze.svg & .play background
    const sky = sctx.createLinearGradient(0, 0, 0, imgH * 0.48)
    sky.addColorStop(0, '#5ac4fa')
    sky.addColorStop(0.55, '#aeeefb')
    sky.addColorStop(1, '#e0f9fa')
    sctx.fillStyle = sky
    sctx.fillRect(0, 0, imgW, imgH)

    const day = daylight.day ?? 1
    const sunset = (daylight.sunset ?? 0) * (1 - (weather.cloud || 0) * 0.62) * 0.92
    if (sunset > 0.01) {
      const g = sctx.createLinearGradient(0, 0, 0, imgH)
      g.addColorStop(0, `rgba(255,133,112,${sunset.toFixed(3)})`)
      g.addColorStop(1, `rgba(255,210,144,${sunset.toFixed(3)})`)
      sctx.fillStyle = g
      sctx.fillRect(0, 0, imgW, imgH)
    }
    const overcast = (weather.cloud || 0) * (0.25 + 0.75 * day)
    if (overcast > 0.01) {
      const g = sctx.createLinearGradient(0, 0, 0, imgH)
      g.addColorStop(0, `rgba(176,198,212,${(overcast * 0.42).toFixed(3)})`)
      g.addColorStop(1, `rgba(214,229,236,${(overcast * 0.25).toFixed(3)})`)
      sctx.fillStyle = g
      sctx.fillRect(0, 0, imgW, imgH)
    }
    const snow = (weather.snow || 0) * (0.3 + 0.7 * day)
    if (snow > 0.01) {
      const g = sctx.createLinearGradient(0, 0, 0, imgH)
      g.addColorStop(0, `rgba(216,232,248,${(snow * 0.68).toFixed(3)})`)
      g.addColorStop(1, `rgba(238,247,255,${(snow * 0.5).toFixed(3)})`)
      sctx.fillStyle = g
      sctx.fillRect(0, 0, imgW, imgH)
    }
    const rain = (weather.rain || 0) * (0.3 + 0.7 * day)
    if (rain > 0.01) {
      const g = sctx.createLinearGradient(0, 0, 0, imgH)
      g.addColorStop(0, `rgba(116,144,168,${(rain * 0.72).toFixed(3)})`)
      g.addColorStop(1, `rgba(162,186,204,${(rain * 0.52).toFixed(3)})`)
      sctx.fillStyle = g
      sctx.fillRect(0, 0, imgW, imgH)
    }
    if (skyCanvas) {
      const starAlpha = parseFloat(skyCanvas.style?.opacity || '0') || 0
      if (starAlpha > 0.01 && skyCanvas.width > 0 && skyCanvas.height > 0) {
        sctx.save()
        sctx.globalAlpha = starAlpha
        sctx.drawImage(skyCanvas, 0, 0, imgW, imgH)
        sctx.restore()
      }
    }
  }

  sctx.drawImage(worldCanvas, 0, 0, imgW, imgH)

  // Stage 2: apply filter & decorative frame onto output canvas.
  const out = document.createElement('canvas')
  const css = filterCss(filterId)
  const pad = Math.round(imgW * 0.042)
  const footer = Math.round(imgH * 0.16)
  const bar = Math.round(imgH * 0.1)

  if (frameId === 'polaroid') {
    out.width = imgW + pad * 2
    out.height = imgH + pad + footer
    const ctx = out.getContext('2d')
    ctx.fillStyle = '#fffdf7'
    ctx.fillRect(0, 0, out.width, out.height)
    ctx.save()
    ctx.filter = css
    ctx.drawImage(sceneBuf, pad, pad, imgW, imgH)
    ctx.restore()
    ctx.strokeStyle = '#ece2cc'
    ctx.lineWidth = Math.max(2, Math.round(imgW * 0.002))
    ctx.strokeRect(pad, pad, imgW, imgH)
    ctx.fillStyle = '#6f4e34'
    ctx.font = `700 ${Math.round(footer * 0.31)}px "PingFang SC", "Microsoft YaHei", sans-serif`
    ctx.textBaseline = 'middle'
    ctx.fillText(caption, pad + 6, imgH + pad + footer * 0.52)
    if (subCaption) {
      ctx.fillStyle = '#9a7859'
      ctx.textAlign = 'right'
      ctx.font = `600 ${Math.round(footer * 0.25)}px "PingFang SC", "Microsoft YaHei", sans-serif`
      ctx.fillText(subCaption, out.width - pad - 6, imgH + pad + footer * 0.52)
    }
  } else if (frameId === 'postcard') {
    out.width = imgW + pad * 2
    out.height = imgH + pad * 2
    const ctx = out.getContext('2d')
    ctx.fillStyle = '#fff9ea'
    ctx.fillRect(0, 0, out.width, out.height)
    ctx.save()
    ctx.filter = css
    ctx.drawImage(sceneBuf, pad, pad, imgW, imgH)
    ctx.restore()
    ctx.strokeStyle = '#d9bf8d'
    ctx.lineWidth = Math.max(3, Math.round(imgW * 0.003))
    ctx.strokeRect(pad * 0.5, pad * 0.5, out.width - pad, out.height - pad)
    // Corner island stamp badge
    const badgeW = Math.round(imgW * 0.28)
    const badgeH = Math.round(imgH * 0.088)
    const bx = out.width - pad - badgeW - 14
    const by = out.height - pad - badgeH - 14
    ctx.fillStyle = 'rgba(255,251,236,0.92)'
    ctx.beginPath()
    ctx.roundRect(bx, by, badgeW, badgeH, badgeH * 0.45)
    ctx.fill()
    ctx.strokeStyle = '#dfcaa0'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = '#6e4d32'
    ctx.font = `700 ${Math.round(badgeH * 0.44)}px "PingFang SC", "Microsoft YaHei", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${caption} · ${subCaption}`, bx + badgeW / 2, by + badgeH / 2 + 1)
  } else if (frameId === 'film') {
    out.width = imgW
    out.height = imgH
    const ctx = out.getContext('2d')
    ctx.save()
    ctx.filter = css
    ctx.drawImage(sceneBuf, 0, 0, imgW, imgH)
    ctx.restore()
    ctx.fillStyle = '#141210'
    ctx.fillRect(0, 0, imgW, bar)
    ctx.fillRect(0, imgH - bar, imgW, bar)
    ctx.fillStyle = '#f3d48a'
    ctx.font = `600 ${Math.round(bar * 0.34)}px monospace`
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${caption}  ${subCaption}`, imgW - 22, imgH - bar * 0.48)
  } else {
    out.width = imgW
    out.height = imgH
    const ctx = out.getContext('2d')
    ctx.save()
    ctx.filter = css
    ctx.drawImage(sceneBuf, 0, 0, imgW, imgH)
    ctx.restore()
  }

  // Use WebP when supported for compact storage, fallback to JPEG.
  let dataUrl = out.toDataURL('image/webp', 0.88)
  if (!dataUrl.startsWith('data:image/webp')) dataUrl = out.toDataURL('image/jpeg', 0.88)
  return dataUrl
}
