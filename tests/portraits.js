import { Vector3 } from '@galacean/engine-math'
import { stage } from '../src/scene/light.js'
import { library } from '../src/scene/shapes.js'
import { makeFace } from '../src/scene/face.js'
import { outfitGroups, accessoryGroup, outfits } from '../src/game/outfits.js'
import { clothingSample } from '../src/scene/clothing.js'
import { sunHat } from '../src/scene/player.js'
import { groups, defaultLook } from '../src/game/look.js'
import {
  oriental,
  facilities,
  houseStyles,
  rooms,
  handmade,
  furnitureNames,
  walls,
  plants,
  garden,
  floors,
  displays,
  tramParts,
  isTree,
} from '../src/game/catalog.js'
import { craftModel } from '../src/scene/crafts.js'
import { nature } from '../src/scene/nature.js'
import { furnitureModel } from '../src/scene/furniture.js'
import { gardenModel } from '../src/scene/garden.js'
import { playgroundModel } from '../src/scene/playground.js'
import { coasterCarModel } from '../src/scene/coaster.js'
import { trackModel, tramModel, tramCanopy } from '../src/scene/tram.js'
import { displayModel } from '../src/scene/creatures.js'
import { cottage, outdoor, partition } from '../src/scene/cottage.js'
import { recycler } from '../src/scene/recycler.js'
import { canvas2d } from '../src/scene/shapes.js'
import { tile } from '../src/scene/ground.js'

// Generate option thumbnails from the same Galacean meshes worn by the player.
// `selection` is empty for everything, the name of one group below, or a comma
// separated list of object ids such as `sofa,bed`.
export async function render(selection) {
  const canvas = document.createElement('canvas')
  const { engine, root, camera, scene } = await stage(canvas)
  scene.castShadows = false
  engine.canvas.width = 192
  engine.canvas.height = 176
  const lib = library(engine)
  const images = {}
  camera.isOrthographic = true
  camera.entity.transform.setPosition(0, 0.86, 3)
  camera.entity.transform.lookAt(new Vector3(0, 0, 0))
  if (!selection || selection === 'houses') {
    camera.entity.transform.setPosition(0, 1.426, 4)
    camera.entity.transform.lookAt(new Vector3())
    for (const style of Object.keys(houseStyles)) {
      for (let i = 0; i < rooms.length; i++) {
        let mid
        const model = lib.spawn(root, 'home', (p) => {
          cottage(p, i, true, style)
          const { min, max } = p.computeBounds()
          mid = (min.y + max.y) / 2
          camera.orthographicSize =
            Math.max(
              (max.y - min.y) * 0.97 + (max.z - min.z) * 0.29,
              (max.x - min.x) * 0.969 + (max.z - min.z) * 0.253,
            ) * 0.51
        })
        model.transform.setPosition(0, -mid, 0)
        model.transform.setRotation(0, -15, 0)
        engine.update()
        images['home-' + i + '-' + style] = canvas.toDataURL('image/webp', 0.94).split(',')[1]
        lib.release(model)
      }
    }
    camera.entity.transform.setPosition(0, 0.86, 3)
    camera.entity.transform.lookAt(new Vector3())
  }
  if (!selection || selection === 'clothes')
    for (const { id: part, choices } of outfitGroups) {
      for (const id in choices) {
        if (id === 'none') continue
        const outfit = part === 'set' ? outfits[id] : Object.values(outfits).find((o) => o[part] === id)
        const wear = { ...outfit, [part]: id }
        if (part === 'top') wear.bottom = 'shorts'
        let mid, releasePrint
        const model = lib.spawn(root, 'garment', (p) => {
          releasePrint = clothingSample(p, wear, part, engine)
          const { min, max } = p.computeBounds()
          mid = (min.y + max.y) * 0.5
          camera.orthographicSize =
            Math.max(
              (max.x - min.x) * 0.93 + (max.z - min.z) * 0.27,
              (max.y - min.y) * 0.99 + (max.z - min.z) * 0.23,
            ) * 0.52
        })
        model.transform.setPosition(0, -mid, 0)
        model.transform.setRotation(0, part === 'bag' ? 192 : part === 'shoes' ? 32 : 14, 0)
        engine.update()
        images[part + '-' + id] = canvas.toDataURL('image/webp', 0.95).split(',')[1]
        lib.release(model)
        releasePrint?.()
      }
    }
  if (selection === 'clothes') {
    engine.destroy()
    return images
  }
  camera.entity.transform.setPosition(0, 0.05, 3)
  camera.entity.transform.lookAt(new Vector3(0, 0.045, 0))
  if (!selection || selection === 'face')
    for (const g of [...groups, accessoryGroup])
      for (const choice of Object.keys(g.choices)) {
        const look = { ...defaultLook(), extra: 'none', [g.id]: choice }
        const hair = g.id === 'hair' || g.id === 'extra'
        const hairFrame =
          g.id === 'hair'
            ? {
                breeze: { size: 0.873, y: 0.293 },
                twintails: { size: 0.846 },
                ponytail: { size: 0.846 },
                doubleBun: { size: 0.81, y: -0.04 },
                hime: { size: 0.8, y: 0.14 },
                wolf: { size: 0.77, y: 0.08 },
                halfUp: { size: 0.8, y: 0.07, rot: 14 },
                wavy: { size: 0.84, y: 0.14 },
              }[choice]
            : null
        camera.orthographicSize = hairFrame?.size
          ? hairFrame.size
          : choice === 'beanie'
            ? 0.92
            : choice === 'hat' || choice === 'beret'
              ? 0.79
              : hair
                ? 0.703
                : 0.514
        let face
        const model = lib.spawn(root, 'option', (p) => {
          face = makeFace(engine, p, look)
          if (choice === 'hat') sunHat(p)
        })
        if (hairFrame?.y) model.transform.setPosition(0, hairFrame.y, 0)
        else if (choice === 'beanie') model.transform.setPosition(0, -0.09, 0)
        model.transform.setRotation(0, hairFrame?.rot ?? (hair ? 9 : g.id === 'nose' ? 23 : 0), 0)
        engine.update()
        images[g.id + '-' + choice] = canvas.toDataURL('image/webp', 0.94).split(',')[1]
        lib.release(model)
        face.dispose()
      }
  if (selection === 'face') {
    engine.destroy()
    return images
  }
  camera.entity.transform.setPosition(0, 1.65, 3)
  camera.entity.transform.lookAt(new Vector3(0, 0, 0))
  const objects = {
    ...tramParts,
    tramCar: '有轨电车',
    coasterCar: '过山车',
    ...oriental,
    ...facilities,
    ...handmade,
    ...plants,
    ...garden,
    ...walls,
    ...furnitureNames,
    ...displays,
  }
  const ids = selection?.split(',').filter((id) => objects[id])
  for (const id of ids?.length
    ? ids
    : Object.keys({ houses: oriental, facilities, displays, crafts: handmade }[selection] || objects)) {
    let mid, offsetX = 0
    const yaw = {
      ferrisWheel: 14, springHorse: 56, carousel: 16, slide: 32,
      tramCar: 55, tramTrack: -35, coasterCar: 38,
    }[id] ?? 23
    const model = lib.spawn(root, 'option', (p) => {
      const o = { id }
      if (tramParts[id]) trackModel(p, id)
      else if (id === 'coasterCar') coasterCarModel(p)
      else if (id === 'tramCar') {
        tramModel(p)
        tramCanopy(p)
      } else if (oriental[id]) gardenModel(p, id)
      else if (facilities[id]) playgroundModel(p, id, id === 'sandbox' ? { id, stage: 2 } : o, true)
      else if (handmade[id]) craftModel(p, id, true)
      else if (displays[id]) displayModel(p, o, true)
      else if (furnitureNames[id]) furnitureModel(p, id)
      else if (plants[id] || ['stump', 'mushroom', 'rocks'].includes(id)) nature(p, o)
      else if (id === 'recycler') recycler(p, false)
      else if (['plaster', 'screen', 'panel'].includes(id)) partition(p, id)
      else outdoor(p, id)
      if (facilities[id] || tramParts[id] || id === 'tramCar' || id === 'coasterCar') {
        // Measure the actual silhouette in the orthographic camera's plane.
        // Tall rides and asymmetric details like the balloon bouquet can
        // otherwise run off one edge while leaving space on the other.
        const pitch = Math.atan2(1.65, 3)
        p.setRotation(pitch, yaw * Math.PI / 180, 0)
        const { min, max } = p.computeBounds()
        p.setRotation(0, 0, 0)
        camera.orthographicSize = Math.max((max.x - min.x) * 176 / 192, max.y - min.y) * 0.55
        offsetX = (min.x + max.x) / 2
        mid = (min.y + max.y) / (2 * Math.cos(pitch))
        return
      }
      const { min, max } = p.computeBounds()
      camera.orthographicSize =
        Math.max(
          (max.y - min.y) * 0.923 + (max.z - min.z) * 0.441,
          (max.x - min.x) * 0.953 + (max.z - min.z) * 0.316,
        ) * 0.539
      mid = (min.y + max.y) / 2
    })
    model.transform.setPosition(-offsetX, -mid, 0)
    model.transform.setRotation(0, yaw, 0)
    engine.update()
    images['object-' + id] = canvas.toDataURL('image/webp', 0.93).split(',')[1]
    lib.release(model)
  }
  if (!selection)
    for (const id of Object.keys(floors)) {
      const ctx = canvas2d(128)
      ctx.scale(128, 128)
      tile(ctx, id)
      images['object-' + id] = ctx.canvas.toDataURL('image/webp', 0.9).split(',')[1]
    }
  engine.destroy()
  return images
}
