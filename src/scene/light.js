import { skyPalette } from './sky.js'
import { skyLight } from '../game/clock.js'
import { Camera, ShadowResolution, ShadowType } from '@galacean/engine-core'
import { Vector3, Color } from '@galacean/engine-math'
import { WebGLEngine } from '@galacean/engine-rhi-webgl'
import { applyHemisphereAmbient, addDirectLight } from './geometry.js'
export async function stage(canvas) {
  const engine = await WebGLEngine.create({
    canvas,
    graphicDeviceOptions: { alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' },
  })
  const scene = engine.sceneManager.activeScene
  const root = scene.createRootEntity('Island')
  const camera = root.createChild('Camera').addComponent(Camera)
  camera.isAlphaOutputRequired = true
  camera.enableHDR = false
  camera.enablePostProcess = false
  camera.nearClipPlane = 0.05
  camera.farClipPlane = 90
  scene.background.solidColor = new Color(0, 0, 0, 0)
  applyHemisphereAmbient(scene, 0xdff5ff, 0xffe9da, 1.39)
  const { light } = addDirectLight(root, 0xfff0d4, 2.49, [-4, 7, 4], [0, 0, 0], {
    type: ShadowType.SoftHigh,
    resolution: ShadowResolution.High,
    distance: 25,
    strength: 0.63,
    bias: 0.45,
    normalBias: 0.53,
  })
  const fill = addDirectLight(root, 0xd9efff, 0.97, [4, 3, -4])
  const rim = addDirectLight(root, 0xffe4da, 0.82, [1, 0, 5])
  let stamp, current, skyStamp, sky
  const target = new Vector3()
  function illuminate(hour, inside, weather = null) {
    const cloud = inside ? 0 : weather?.cloud || 0
    const rain = inside ? 0 : weather?.rain || 0
    const snow = inside ? 0 : weather?.snow || 0
    const weatherKey = `${cloud.toFixed(2)}|${rain.toFixed(2)}|${snow.toFixed(2)}`
    const key = inside ? -1 : `${hour.toFixed(3)}|${weatherKey}`
    if (key === stamp) return current
    stamp = key
    current = skyLight(inside ? 10 : hour)
    const { day, sun } = current
    const night = 1 - day
    const phase = (((inside ? 10 : hour) - 6) * Math.PI) / 12
    const weatherDim = 1 - cloud * 0.28 - rain * 0.14 - snow * 0.08
    const gain = (inside ? 1 : day * 0.78 + 0.22) * weatherDim
    // The sun keeps moving at noon even when the sky colours are unchanged.
    const skyKey = `${day}|${current.sunset}|${weatherKey}`
    if (skyStamp !== skyKey) {
      skyStamp = skyKey
      sky = skyPalette(current, { cloud, rain, snow })
      const [r, g, b] = sky.horizon
      scene.fogColor.set(Color.sRGBToLinearSpace(r), Color.sRGBToLinearSpace(g), Color.sRGBToLinearSpace(b), 1)
    }
    current.sky = sky
    const sunsetEff = sky.glow
    light.color.set(
      Math.max(0.02, (0.19 + 0.57 * day + 0.39 * sunsetEff - rain * 0.12 + snow * 0.06) * gain),
      Math.max(0.02, (0.37 + 0.34 * day - 0.15 * sunsetEff - rain * 0.01 + snow * 0.08) * gain),
      Math.max(0.02, (0.91 - 0.29 * day - 0.38 * sunsetEff + cloud * 0.14 + rain * 0.08 + snow * 0.12) * gain),
      1,
    )
    light.shadowStrength = 0.63 * Math.max(0.14, 1 - cloud * 0.48 - rain * 0.34)
    light.entity.transform.setPosition(inside ? -4 : -6.6 * Math.cos(phase), 3.4 + Math.max(0, sun) * 4.5, 4.2)
    light.entity.transform.lookAt(target)
    fill.light.color.set(
      (0.221 * day + 0.024 * night) * (1 + snow * 0.18 - rain * 0.12),
      (0.268 * day + 0.074 * night) * (1 + snow * 0.18 + rain * 0.02),
      (0.314 - 0.018 * night) * (1 + cloud * 0.14 + rain * 0.14 + snow * 0.2),
      1,
    )
    rim.light.color.set(
      (0.24 * day + 0.044 * night + sunsetEff * 0.15) * (1 - rain * 0.32),
      (0.221 * day + 0.061 * night) * (1 - rain * 0.08 + snow * 0.12),
      (0.218 * day + 0.12 * night) * (1 + cloud * 0.18 + rain * 0.26 + snow * 0.24),
      1,
    )
    scene.ambientLight.diffuseIntensity = (0.353 + 1.037 * day) * (1 - rain * 0.14 - cloud * 0.05 + snow * 0.08)
    return current
  }
  return { engine, scene, root, camera, light, illuminate }
}
