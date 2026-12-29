import { MeshRenderer } from '@galacean/engine-core'
import { Matrix } from '@galacean/engine-math'
import { key, cell, dist } from '../game/catalog.js'
import { elevation } from '../game/landform.js'
import { GAUGE, SEAT, railOffset } from '../game/coaster.js'
import { createModelMesh } from './geometry.js'
import { ball, box, cyl, group, join, ring, rod, shape, tau, turn } from './shapes.js'
import { place } from './terrain.js'

const coral = '#f2553c', wine = '#b63236', gold = '#ffbd39', cream = '#fff4d7'
const blue = '#179da6', deep = '#135668', steel = '#36465c'
const degrees = 180 / Math.PI
const middle = (section) => section.samples[section.samples.length >> 1]

// Sweep a shared ring of vertices per sample so the highlights follow the
// bank through a bend. Both rails and the centre spine use the car frame.
function tube(root, samples, side, height, radius, color) {
  const positions = [], normals = [], indices = []
  const count = 8
  for (const [i, pt] of samples.entries()) {
    const c = railOffset(pt, side, height)
    for (let j = 0; j < count; j++) {
      const a = j * tau / count
      const v = railOffset(pt, side + Math.cos(a) * radius, height + Math.sin(a) * radius)
      positions.push(v.x, v.y, v.z)
      normals.push((v.x - c.x) / radius, (v.y - c.y) / radius, (v.z - c.z) / radius)
      if (i) {
        const n = i * count + j, m = i * count + (j + 1) % count
        indices.push(n - count, m - count, m, n - count, m, n)
      }
    }
  }
  shape(root, {
    positions: new Float32Array(positions), normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
  }, color)
}

function flag(p, x, z, dir = 1) {
  const pole = group(p, x, 0, z)
  cyl(pole, deep, 0, 0.86, 0, 0.032, 1.72)
  cyl(pole, gold, 0, 0.25, 0, 0.066, 0.42)
  ball(pole, gold, 0, 1.76, 0, 0.078)
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 3; i++)
      box(pole, (i + row) % 2 ? cream : coral, dir * (0.08 + i * 0.14), 1.6 - row * 0.14, 0, 0.143, 0.144, 0.044)
}

export function coasterSectionModel(root, section) {
  const { samples, x, z, drive, feature } = section
  const m = middle(section)
  const p = group(root, -m.x, -m.y, -m.z)
  const railColor = drive === 'boost' ? gold : drive === 'brake' ? '#7568c9' : feature ? '#ff832f' : coral
  tube(p, samples, 0, -0.14, 0.066, wine)
  for (const side of [-1, 1]) tube(p, samples, side * GAUGE / 2, 0, 0.049, railColor)
  for (let j = 1; j < samples.length; j += 2) {
    const pt = samples[j]
    const yaw = group(p, pt.x, pt.y, pt.z)
    yaw.rotation.y = pt.angle
    const tie = group(yaw)
    tie.setRotation(pt.pitch, 0, pt.roll)
    box(tie, cream, 0, -0.072, 0, 0.64, 0.064, 0.088)
    box(tie, railColor, 0, -0.112, 0, 0.18, 0.09, 0.1)
    if (drive !== 'normal') {
      for (const d of [-1, 1])
        box(tie, railColor, d * 0.07, -0.028, 0, 0.17, 0.038, 0.07).rotation.y = drive === 'boost' ? d * 0.58 : 0
    }
  }
  if (!m.index) {
    box(p, deep, x, 0.065, z, 1.02, 0.15, 1.02, 0.06)
    for (let j = -2; j <= 2; j++) box(p, j % 2 ? '#ec9057' : '#ffc16c', x, 0.15, z + j * 0.19, 0.98, 0.053, 0.181)
    const dir = m.x < x ? -1 : 1
    flag(p, x - dir * 0.43, z + (m.z < z ? 0.43 : -0.43), -dir)
    return
  }
  // Leave the inside of the loop and the underside of a twist clear for
  // the inverted rider. Brace each vertical on the outside of its rails.
  if (feature) {
    if (feature === 'loop' && Math.abs(Math.sin(m.pitch)) > 0.96) {
      const brace = group(p, m.x, 0, m.z)
      brace.rotation.y = m.angle
      const side = Math.sign(Math.sin(m.pitch))
      const h = m.y - 0.12
      for (const d of [-1, 1])
        rod(brace, blue, [0, 0, d * 0.32 - side * 0.23], [0, h, -side * 0.14], 0.086, 0.06)
      box(brace, deep, 0, 0.06, -side * 0.23, 0.34, 0.14, 0.88)
      ball(brace, gold, 0, h, -side * 0.14, 0.12)
    }
    return
  }
  // A trestle at alternating joints leaves the underside of each hill open.
  if (m.index % 2 === 0 || m.y < 0.65 || section.bank) {
    const pier = group(p, m.x, 0, m.z)
    pier.rotation.y = m.angle
    const h = m.y - 0.17
    box(pier, deep, 0, 0.045, 0, 0.5, 0.12, 0.32)
    cyl(pier, blue, 0, h / 2, 0, 0.098, h, 0.075, 10)
    cyl(pier, gold, 0, 0.134, 0, 0.115, 0.08)
    if (h > 0.34) {
      cyl(pier, gold, 0, h - 0.17, 0, 0.094, 0.055)
      for (const d of [-1, 1]) rod(pier, blue, [0, h - 0.28, 0], [d * 0.234, h + 0.085, 0], 0.035)
    }
  }
}

export function coasterCarModel(p) {
  box(p, steel, 0, 0.154, 0, 0.58, 0.152, 0.58, 0.05)
  box(p, wine, 0, 0.24, 0, 0.754, 0.164, 0.882, 0.07)
  box(p, coral, 0, 0.32, 0.016, 0.842, 0.19, 0.931, 0.08)
  box(p, deep, 0, SEAT - 0.065, -0.07, 0.6, 0.13, 0.52, 0.063)
  box(p, blue, 0, 0.562, -0.312, 0.65, 0.54, 0.15, 0.074).rotation.x = -0.12
  box(p, deep, 0, 0.61, -0.239, 0.52, 0.346, 0.055, 0.026).rotation.x = -0.12
  for (const d of [-1, 1]) {
    for (const axle of [-0.205, 0.205]) {
      cyl(p, steel, d * GAUGE / 2, 0.137, axle, 0.09, 0.106).rotation.z = turn
      cyl(p, gold, d * 0.29, 0.137, axle, 0.053, 0.018).rotation.z = turn
    }
    box(p, coral, d * 0.363, 0.48, -0.014, 0.135, 0.297, 0.91, 0.066)
    box(p, gold, d * 0.368, 0.613, -0.014, 0.14, 0.067, 0.885, 0.033)
    box(p, cream, d * 0.433, 0.408, -0.015, 0.02, 0.058, 0.76)
    cyl(p, gold, d * 0.45, 0.43, -0.121, 0.132, 0.04).rotation.z = turn
    cyl(p, cream, d * 0.477, 0.43, -0.121, 0.083, 0.019).rotation.z = turn
    rod(p, steel, [d * 0.32, 0.44, 0.29], [d * 0.32, 0.663, 0.187], 0.028)
  }
  rod(p, deep, [-0.333, 0.663, 0.187], [0.333, 0.663, 0.187], 0.048)
  box(p, gold, 0, 0.47, 0.405, 0.82, 0.32, 0.244, 0.116)
  ball(p, cream, 0, 0.477, 0.52, 0.231, 0.104, 0.06)
  for (const d of [-1, 1]) {
    ball(p, deep, d * 0.104, 0.488, 0.573, 0.024, 0.038, 0.014)
    ball(p, '#ff9468', d * 0.169, 0.45, 0.557, 0.031, 0.02, 0.014)
    ball(p, cream, d * 0.301, 0.491, 0.519, 0.055, 0.055, 0.033).material = 'lit'
  }
}

function drawPlan(p, cells, area, preview, error) {
  for (const [i, pt] of cells.entries()) {
    const t = group(p, pt.x, elevation(area, pt.x, pt.z) + 0.055, pt.z)
    const color = preview ? (error ? '#fa513e' : '#ffe473') : !i ? coral : blue
    box(t, color, 0, 0, 0, 0.87, 0.056, 0.87, 0.025)
    if (!preview && !i) {
      flag(t, -0.34, -0.33)
      ring(t, cream, 0, 0.05, 0, 0.253, 0.035).rotation.x = turn
    } else {
      const next = cells[i + 1]
      if (next && !preview) {
        t.rotation.y = Math.atan2(next.x - pt.x, next.z - pt.z)
        for (const d of [-1, 1])
          box(t, cream, d * 0.11, 0.038, 0, 0.312, 0.04, 0.114).rotation.y = d * 0.66
      } else cyl(t, preview ? cream : gold, 0, 0.052, 0, 0.167, 0.046)
    }
  }
}

// A rigid tilt around each tile centre pulls the ends of a slope apart.
// Expand the island parabola around the centre instead. Bake its quadratic
// part when curvature changes. Camera motion only changes the linear shear
// and translation, so following the player needs no extra vertex uploads.
export function railPlacement(section, mesh, { positions, normals }) {
  const { x, y, z } = middle(section)
  const points = mesh.getPositions(), directions = mesh.getNormals()
  const matrix = new Matrix()
  let depth = 0, side = 0 // The initial mesh already matches build mode.
  return (curve, ground) => {
    if (depth !== curve.depth || side !== curve.side) {
      depth = curve.depth
      side = curve.side
      let min = Infinity, max = -Infinity
      for (let i = 0; i < points.length; i++) {
        const p = points[i], j = i * 3
        p.y = positions[j + 1] - side * p.x ** 2 - depth * p.z ** 2
        min = Math.min(min, p.y)
        max = Math.max(max, p.y)
        // Transform normals by the inverse transpose of the local bend.
        const ny = normals[j + 1]
        directions[i].set(normals[j] + 2 * side * p.x * ny, ny, normals[j + 2] + 2 * depth * p.z * ny).normalize()
      }
      mesh.bounds.min.y = min
      mesh.bounds.max.y = max
      mesh.setPositions(points)
      mesh.setNormals(directions)
      mesh.uploadData(false)
    }
    const e = matrix.elements
    e[1] = -2 * side * (x - curve.x)
    e[9] = -2 * depth * (z - curve.z)
    e[12] = x
    e[13] = ground + y + curve.height(x, z)
    e[14] = z
    return matrix
  }
}

function railTile(lib, root, tile, section) {
  const model = group(), parts = []
  coasterSectionModel(model, section)
  model.collect(null, parts)
  const { positions, normals, colors, indices } = join(parts.map((p) => p.geom))
  const mesh = createModelMesh(lib.engine, { positions, normals, colors, indices }, { releaseData: false })
  const entity = root.createChild('coaster-rail-' + tile)
  const renderer = entity.addComponent(MeshRenderer)
  renderer.mesh = mesh
  renderer.setMaterial(lib.base)
  renderer.enableVertexColor = true
  return {
    section, entity, placement: railPlacement(section, mesh, { positions, normals }),
    destroy() {
      entity.destroy()
      mesh.destroy()
    },
  }
}

// Only rebake tiles whose sampled profile changed, releasing their old meshes.
export function coasterScene(lib, world, game) {
  const { s, ui, coaster } = game
  const root = world.createChild('Coasters')
  const track = new Map(), cars = new Map()
  let routes, draft, drawing, preview, hover
  const marker = lib.spawn(root, 'coaster-selected', (p) => {
    ring(p, gold, 0, 0, 0, 0.43, 0.042).rotation.x = turn
    cyl(p, gold, 0, 0.45, 0, 0.012, 0.24, 0.145)
    ball(p, cream, 0, 0.63, 0, 0.11)
  }, false)

  function sync(d) {
    const wanted = new Map(coaster.routes)
    if (d?.editing) wanted.delete(d.editing)
    if (d?.course) wanted.set(key(d.path[0].x, d.path[0].z), d.course)
    const used = new Set()
    for (const [k, course] of wanted) {
      if (!cars.has(k)) cars.set(k, lib.spawn(root, 'coaster-car', coasterCarModel))
      for (const part of course.sections) {
        for (let start = 0; start < part.samples.length - 1; start += 8) {
          const tile = key(part.x, part.z) + '-' + start
          used.add(tile)
          const previous = track.get(tile)
          const old = previous?.section
          const samples = part.samples.slice(start, start + 9)
          if (old && old.drive === part.drive && old.feature === part.feature && samples.every((v, j) => {
            const a = old.samples[j]
            return v.index === a.index && v.x === a.x && v.z === a.z && v.angle === a.angle &&
              v.y === a.y && v.pitch === a.pitch && v.roll === a.roll
          })) continue
          previous?.destroy()
          track.set(tile, railTile(lib, root, tile, { ...part, samples }))
        }
      }
    }
    for (const [tile, value] of track) {
      if (used.has(tile)) continue
      value.destroy()
      track.delete(tile)
    }
    for (const [k, entity] of cars) {
      if (wanted.has(k)) continue
      entity.destroy()
      cars.delete(k)
    }
    if (drawing) lib.release(drawing)
    drawing = d && !d.course ? lib.spawn(root, 'coaster-plan', (p) => drawPlan(p, d.path, s.island, false), false) : null
    routes = coaster.routes
    draft = d
    hover = null
  }
  function update(curve, visible, time) {
    root.isActive = !s.inside
    if (s.inside) return
    const d = ui.coaster
    if (routes !== coaster.routes || d !== draft) sync(d)
    const target = ui.tab === '过山车' && ui.mode === 'build' && !d?.course && ui.target
    const next = target ? key(target.x, target.z) : ''
    if (hover !== next) {
      if (preview) lib.release(preview)
      preview = null
      hover = next
      if (target) {
        const { cells, error } = coaster.plan(target)
        if (cells.length) preview = lib.spawn(root, 'coaster-hover', (p) => drawPlan(p, cells, s.island, true, error), false)
      }
    }
    for (const { section, entity, placement } of track.values()) {
      const { x, z } = middle(section)
      entity.isActive = visible(x, z, 2.5)
      if (entity.isActive) entity.transform.localMatrix = placement(curve, elevation(s.island, section.x, section.z))
    }
    for (const [k, entity] of cars) {
      const course = d?.course && key(d.path[0].x, d.path[0].z) === k ? d.course : routes.get(k)
      const rider = ui.activity
      const car = rider?.course === course ? rider.car : course.points[0]
      entity.isActive = visible(car.x, car.z, 2)
      if (!entity.isActive) continue
      entity.transform.setPosition(car.x, curve.surface(car.x, car.z) + car.y, car.z)
      entity.transform.setRotation(car.pitch * degrees, car.angle * degrees, car.roll * degrees)
    }
    marker.isActive = !!d?.course
    if (marker.isActive) {
      const m = middle(d.course.sections[d.selected])
      place(curve, marker, m.x, m.z, 0, m.y + 0.12 + 0.045 * Math.sin(time * 5))
    }
  }
  function hit(screen, project, reach, building) {
    let best = null
    const test = (p, h, section) => {
      const gap = dist(project(p.x, p.z, h), screen)
      if (gap < reach) {
        best = cell(section)
        reach = gap
      }
    }
    if (building) {
      const courses = ui.coaster?.course ? [ui.coaster.course] : coaster.routes.values()
      for (const course of courses)
        for (const section of course.sections)
          for (let j = 1; j < section.samples.length; j += 3)
            test(section.samples[j], section.samples[j].y, section)
    } else {
      for (const course of coaster.routes.values()) {
        const m = course.points[0]
        test(m, m.y + 0.2, course.sections[0])
        test(m, m.y + 0.58, course.sections[0])
      }
    }
    return best
  }
  return { update, hit }
}
