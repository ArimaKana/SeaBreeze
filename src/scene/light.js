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
  applyHemisphereAmbient(scene, 0xfff6ff, 0xffd7bd, 1.39)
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
  let stamp, current
  const target = new Vector3()
  function illuminate(hour, inside) {
    const key = inside ? -1 : hour
    if (key === stamp) return current
    stamp = key
    current = skyLight(inside ? 10 : hour)
    const { day, sunset, sun } = current
    const night = 1 - day
    const phase = (((inside ? 10 : hour) - 6) * Math.PI) / 12
    const gain = inside ? 1 : day * 0.78 + 0.22
    light.color.set(
      (0.19 + 0.59 * day + 0.39 * sunset) * gain,
      (0.37 + 0.32 * day - 0.16 * sunset) * gain,
      (0.91 - 0.36 * day - 0.42 * sunset) * gain,
      1,
    )
    light.entity.transform.setPosition(inside ? -4 : -6.6 * Math.cos(phase), 3.4 + Math.max(0, sun) * 4.5, 4.2)
    light.entity.transform.lookAt(target)
    fill.light.color.set(0.221 * day + 0.022 * night, 0.268 * day + 0.069 * night, 0.314 - 0.023 * night, 1)
    rim.light.color.set(
      0.266 * day + 0.045 * night + sunset * 0.15,
      0.206 * day + 0.038 * night,
      0.184 * day + 0.091 * night,
      1,
    )
    scene.ambientLight.diffuseIntensity = 0.353 + 1.037 * day
    // Fog is blended in linear colour. Match the deep blue at the horizon.
    const haze = day * day
    scene.fogColor.set(
      0.014 + 0.626 * haze + 0.359 * sunset,
      0.029 + 0.902 * haze + 0.106 * sunset,
      0.114 + 0.868 * haze + 0.061 * sunset,
      1,
    )
    canvas.parentElement?.style.setProperty('--sunset', sunset * 0.92)
    return current
  }
  return { engine, scene, root, camera, light, illuminate }
}
