// Small table-ready models for cooked dishes: jam jars, soup bowls, salad bowls
// and plated fish. Each dish sits on y = 0 so a surface can place it on top.
import { group, box, ball, cyl, rod, lathe } from './shapes.js'
import { dishByName, surfaceSpec } from '../game/cooking.js'

function jam(p, look) {
  cyl(p, '#e9f4f2', 0, 0.055, 0, 0.058, 0.11, 0.062, 16)
  cyl(p, look.color || '#e85a6a', 0, 0.048, 0, 0.048, 0.078, 0.05, 14)
  cyl(p, '#fff8e8', 0, 0.118, 0, 0.064, 0.024, 0.066, 16)
  cyl(p, look.accent || '#ffd9dc', 0, 0.132, 0, 0.05, 0.012, 0.052, 14)
  box(p, '#fff6df', 0, 0.062, 0.058, 0.062, 0.05, 0.008, 0.002)
  ball(p, look.color || '#e85a6a', 0, 0.062, 0.064, 0.018, 0.018, 0.006, 8)
}

function soup(p, look) {
  const bowl = [
    [0, 0],
    [0.052, 0],
    [0.088, 0.032],
    [0.104, 0.072],
    [0.09, 0.078],
    [0.076, 0.05],
    [0, 0.044],
  ]
  lathe(p, '#fff8ea', 0, 0.004, 0, bowl, 18)
  cyl(p, look.color || '#e8693d', 0, 0.062, 0, 0.076, 0.014, 0.076, 16)
  ball(p, look.accent || '#ffd9a8', 0.024, 0.074, 0.018, 0.018, 0.008, 0.014, 7)
  ball(p, look.accent || '#ffd9a8', -0.026, 0.074, -0.012, 0.014, 0.007, 0.012, 7)
  rod(p, '#f3e4c4', [0.07, 0.05, 0.035], [0.14, 0.145, 0.105], 0.008, 0.008, 6)
}

function salad(p, look) {
  const bowl = [
    [0, 0],
    [0.048, 0],
    [0.08, 0.028],
    [0.098, 0.068],
    [0.086, 0.074],
    [0.07, 0.046],
    [0, 0.04],
  ]
  lathe(p, look.color || '#f7f1dc', 0, 0.004, 0, bowl, 18)
  const fruit = ['#e85a6a', '#f6b33d', '#6a63c9', '#7fbf58', look.accent || '#ef7d62']
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4
    ball(
      p,
      fruit[i % fruit.length],
      Math.sin(a) * 0.042,
      0.055 + (i % 2) * 0.012,
      Math.cos(a) * 0.04,
      0.022,
      0.02,
      0.022,
      8,
    )
  }
  ball(p, '#fff6d8', 0, 0.074, 0, 0.02, 0.014, 0.02, 8)
}

function platedFish(p, look) {
  cyl(p, '#fff9ec', 0, 0.008, 0, 0.105, 0.016, 0.105, 20)
  cyl(p, '#f1e8d4', 0, 0.018, 0, 0.086, 0.008, 0.086, 18)
  ball(p, look.color || '#e7b566', 0, 0.038, 0, 0.07, 0.022, 0.042, 12)
  ball(p, look.color || '#e7b566', 0.055, 0.036, 0.01, 0.03, 0.018, 0.026, 10)
  for (const d of [-0.03, 0, 0.03]) box(p, '#b9773e', d, 0.052, 0, 0.012, 0.006, 0.05, 0.003).rotation.y = 0.5
  ball(p, look.accent || '#f7d36b', -0.055, 0.034, 0.028, 0.022, 0.014, 0.02, 8)
  ball(p, '#7fbf58', 0.03, 0.032, -0.045, 0.018, 0.01, 0.016, 7)
}

export function dishModel(p, name, x = 0, y = 0, z = 0) {
  const dish = dishByName(name)
  if (!dish) return null
  const g = group(p, x, y, z)
  const look = dish.look || {}
  if (look.kind === 'jam') jam(g, look)
  else if (look.kind === 'soup') soup(g, look)
  else if (look.kind === 'salad') salad(g, look)
  else platedFish(g, look)
  return g
}

export function surfaceDishesModel(p, o) {
  const spec = surfaceSpec(o?.id)
  const list = Array.isArray(o?.dishes) ? o.dishes : []
  if (!spec || !list.length) return
  list.slice(0, spec.slots.length).forEach((name, i) => {
    const [x, z] = spec.slots[i]
    dishModel(p, name, x, spec.y, z)
  })
}
