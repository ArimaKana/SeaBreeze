import { terraceLevel } from '../game/terraces.js'
import { BOTTOM, TOP, STEP } from '../game/landform.js'
// A rolling paraboloid in world coordinates. Build mode and rooms use the
// same picking code with zero curvature, keeping the saved grid Euclidean.
export class Horizon {
  constructor() {
    this.x = this.z = this.side = this.depth = 0
    this.version = 0
  }
  follow(x, z, span, flat) {
    const depth = flat ? 0 : 0.195 / span
    const moved = Math.abs(x - this.x) >= 0.0005 || Math.abs(z - this.z) >= 0.0005
    if (this.depth === depth && !moved) return
    const reshape = this.depth !== depth
    this.x = x
    this.z = z
    this.depth = depth
    this.side = depth * 0.29
    // A flat world has no curvature to re-upload, but its centre still has
    // to follow the camera for grass fading and picking.
    if (reshape || depth) this.version++
  }
  height(x, z) {
    return -this.depth * (z - this.z) ** 2 - this.side * (x - this.x) ** 2
  }
  surface(x, z) {
    return this.area ? this.height(x, z) + terraceLevel(this.area, x, z) * STEP : this.height(x, z)
  }
  pick(ray, offset = 0) {
    if (!this.area?.heights) return this.intersect(ray, offset)
    // Test from highest terrace down. The first solid tile also covers
    // screen pixels on the vertical bank in front of it.
    for (let n = TOP; n >= BOTTOM; n--) {
      const p = this.intersect(ray, offset + n * STEP)
      if (p && terraceLevel(this.area, p.x, p.z) >= n) return p
    }
    return null
  }
  intersect({ origin: o, direction: d }, level = 0) {
    const a = this.side * d.x * d.x + this.depth * d.z * d.z
    const b = d.y + 2 * (this.side * (o.x - this.x) * d.x + this.depth * (o.z - this.z) * d.z)
    const c = o.y - level - this.height(o.x, o.z)
    const disc = b * b - 4 * a * c
    if (disc < 0 || b >= 0) return null
    // Smaller root on the visible half, stable as curvature tends to zero.
    const t = (2 * c) / (-b + Math.sqrt(disc))
    return t < 0 ? null : { x: o.x + t * d.x, z: o.z + t * d.z }
  }
}
