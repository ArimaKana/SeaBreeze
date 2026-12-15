import { group, ball, box, cyl, rod, shape, turn, PI } from './shapes.js'
import { coneGeom, smooth } from './geometry.js'
import { fish, seaFish, butterflies, beetles, animalKinds } from '../game/catalog.js'

const sides = [-1, 1]
const FISH = new Set([...fish, ...seaFish])
const BUG = new Set([...butterflies, ...beetles])
const CRAWLERS = new Set(['瓢虫', '独角仙'])

// ---------- small shared helpers ----------
function fishEye(p, x, y, z, r = 0.036, dark = '#2d2a2a') {
  for (const s of sides) {
    ball(p, '#fffdf4', x, y, s * z, r * 0.95, r, r * 0.6, 8)
    ball(p, dark, x + r * 0.14, y, s * (z + r * 0.32), r * 0.62, r * 0.72, r * 0.42, 8)
    ball(p, '#ffffff', x + r * 0.34, y + r * 0.3, s * (z + r * 0.52), r * 0.22, r * 0.22, r * 0.16, 6)
  }
}
function forkTail(p, c, x, y, spread, w, h, thick = 0.026, angle = 0.45) {
  for (const s of sides)
    ball(p, c, x, y + s * spread, 0, w, h, thick, 10).rotation.z = -s * angle
}
function sideFins(p, c, x, y, z, w = 0.11, h = 0.05, thick = 0.022) {
  for (const s of sides)
    ball(p, c, x, y, s * z, w, h, thick, 8).setRotation(0, -s * 0.5, -s * 0.35)
}
function spikesAlong(p, c, xs, fy, len, r = 0.022) {
  for (const x of xs) {
    const y0 = fy(x)
    rod(p, c, [x, y0 - 0.02, 0], [x - len * 0.25, y0 + len, 0], r, 0.002, 5)
  }
}

// ---------- fish (nose +x, tail -x, symmetric in z) ----------
const fishMakers = {
  鲫鱼(p) {
    ball(p, '#b8a66c', 0.02, 0, 0, 0.46, 0.27, 0.15, 12)
    ball(p, '#7e8a53', 0.0, 0.14, 0, 0.34, 0.115, 0.152, 10)
    ball(p, '#f2e6c2', 0.04, -0.115, 0, 0.39, 0.15, 0.155, 10)
    fishEye(p, 0.31, 0.075, 0.138, 0.04)
    forkTail(p, '#a58f58', -0.48, 0, 0.065, 0.135, 0.06, 0.028, 0.42)
    ball(p, '#8c7c4d', 0.0, 0.3, 0, 0.16, 0.075, 0.025, 8).rotation.z = -0.15
    sideFins(p, '#cdbb86', 0.16, -0.04, 0.15, 0.11, 0.045, 0.022)
  },
  鲤鱼(p) {
    ball(p, '#d8a44e', 0.0, 0, 0, 0.5, 0.31, 0.155, 12)
    ball(p, '#7f8a45', -0.03, 0.15, 0, 0.39, 0.15, 0.158, 10)
    ball(p, '#ffe3a2', 0.04, -0.13, 0, 0.42, 0.16, 0.16, 10)
    fishEye(p, 0.32, 0.08, 0.142, 0.042)
    forkTail(p, '#e2703a', -0.49, 0, 0.085, 0.14, 0.07, 0.03, 0.5)
    ball(p, '#c85e32', -0.04, 0.34, 0, 0.27, 0.085, 0.026, 8).rotation.z = -0.08
    ball(p, '#c85e32', 0.16, 0.33, 0, 0.1, 0.06, 0.024, 8).rotation.z = 0.2
    sideFins(p, '#e0894a', 0.18, -0.07, 0.155, 0.12, 0.05, 0.024)
    for (const s of sides) rod(p, '#b9833e', [0.43, -0.09, s * 0.07], [0.49, -0.15, s * 0.12], 0.015, 0.006, 5)
  },
  金鱼(p) {
    ball(p, '#ff8b2e', 0.18, 0.02, 0, 0.32, 0.28, 0.165, 12)
    ball(p, '#ffd27a', 0.2, -0.1, 0, 0.24, 0.15, 0.17, 10)
    ball(p, '#ff8f3a', -0.18, 0.01, 0, 0.13, 0.13, 0.055, 10)
    fishEye(p, 0.37, 0.09, 0.145, 0.052)
    ball(p, '#ff7a2e', -0.4, 0.02, 0, 0.2, 0.16, 0.045, 10)
    ball(p, '#ffa24a', -0.44, 0.13, 0, 0.2, 0.085, 0.035, 10).rotation.z = -0.65
    ball(p, '#ff8f3a', -0.45, -0.12, 0, 0.16, 0.08, 0.035, 10).rotation.z = 0.5
    ball(p, '#ff7f2e', -0.02, 0.34, 0, 0.16, 0.1, 0.03, 8).rotation.z = 0.25
    sideFins(p, '#ffa24a', 0.25, -0.07, 0.16, 0.1, 0.05, 0.022)
  },
  黑鲈(p) {
    ball(p, '#5d6b3d', 0.02, 0, 0, 0.47, 0.22, 0.14, 12)
    ball(p, '#2f3a28', -0.02, 0.1, 0, 0.38, 0.13, 0.143, 10)
    ball(p, '#d6cf9a', 0.03, -0.09, 0, 0.4, 0.11, 0.144, 10)
    ball(p, '#2e3827', 0.02, -0.005, 0, 0.3, 0.05, 0.146, 10)
    fishEye(p, 0.31, 0.06, 0.128, 0.042)
    ball(p, '#cfc991', 0.4, -0.075, 0, 0.08, 0.045, 0.105, 8)
    forkTail(p, '#3f4a30', -0.48, 0, 0.055, 0.13, 0.065, 0.028, 0.35)
    spikesAlong(p, '#2f3a28', [0.14, 0.05, -0.04, -0.13], (x) => 0.2 + (0.14 - Math.abs(x + 0.02)) * 0.2, 0.11, 0.024)
    ball(p, '#37432b', -0.18, 0.24, 0, 0.1, 0.07, 0.024, 8).rotation.z = 0.3
    sideFins(p, '#8a9458', 0.16, -0.04, 0.138, 0.11, 0.045, 0.022)
  },
  彩虹鳟(p) {
    ball(p, '#9dbfc9', 0.02, 0, 0, 0.47, 0.21, 0.105, 12)
    ball(p, '#3f6f86', -0.02, 0.085, 0, 0.38, 0.135, 0.107, 10)
    ball(p, '#f4efe4', 0.03, -0.075, 0, 0.4, 0.125, 0.108, 10)
    for (const s of sides) ball(p, '#ff7f93', 0, -0.015, s * 0.095, 0.34, 0.036, 0.02, 8)
    for (const [x, y, z, r] of [
      [0.18, 0.15, 0.06, 0.026],
      [0.02, 0.17, 0.0, 0.028],
      [-0.14, 0.14, 0.055, 0.025],
      [0.27, 0.11, 0.065, 0.022],
      [-0.26, 0.1, 0.05, 0.022],
    ])
      for (const s of z ? sides : [1]) ball(p, '#2e4a55', x, y, s * z, r, r * 0.7, r * 0.8, 6)
    fishEye(p, 0.31, 0.045, 0.097, 0.036)
    forkTail(p, '#6f98a8', -0.48, 0, 0.05, 0.125, 0.06, 0.025, 0.38)
    ball(p, '#4f8298', 0.02, 0.25, 0, 0.1, 0.07, 0.022, 8).rotation.z = -0.2
    ball(p, '#4f8298', -0.22, 0.17, 0, 0.05, 0.035, 0.02, 8)
    sideFins(p, '#a9c7d0', 0.17, -0.04, 0.1, 0.1, 0.04, 0.02)
  },
  泥鳅(p) {
    ball(p, '#86763f', -0.32, -0.01, 0, 0.2, 0.075, 0.068, 10)
    ball(p, '#8f7f4c', -0.1, -0.015, 0, 0.24, 0.095, 0.088, 10)
    ball(p, '#96864f', 0.15, -0.005, 0, 0.24, 0.105, 0.095, 10)
    ball(p, '#8a7a48', 0.36, 0.0, 0, 0.15, 0.105, 0.098, 10)
    ball(p, '#d6c68c', 0.1, -0.07, 0, 0.34, 0.035, 0.075, 8)
    for (const [x, y] of [
      [0.29, 0.085],
      [0.14, 0.092],
      [-0.01, 0.085],
      [-0.16, 0.072],
      [-0.27, 0.06],
    ])
      ball(p, '#5f5330', x, y, 0, 0.032, 0.018, 0.04, 6)
    fishEye(p, 0.42, 0.055, 0.088, 0.024)
    ball(p, '#6b5c36', -0.48, 0, 0, 0.12, 0.06, 0.025, 8).rotation.z = 0.1
    ball(p, '#6b5c36', -0.05, 0.085, 0, 0.1, 0.035, 0.018, 8)
    sideFins(p, '#7c6c3e', 0.25, -0.03, 0.09, 0.08, 0.03, 0.018)
    for (const s of sides) {
      rod(p, '#6a5a36', [0.47, -0.03, s * 0.05], [0.5, -0.09, s * 0.11], 0.01, 0.005, 5)
      rod(p, '#6a5a36', [0.47, 0.0, s * 0.06], [0.5, 0.02, s * 0.12], 0.009, 0.004, 5)
    }
  },
  草鱼(p) {
    ball(p, '#a8b295', 0.0, 0, 0, 0.5, 0.22, 0.13, 12)
    ball(p, '#60774f', -0.03, 0.09, 0, 0.4, 0.14, 0.132, 10)
    ball(p, '#eef0dd', 0.03, -0.08, 0, 0.42, 0.13, 0.133, 10)
    fishEye(p, 0.32, 0.05, 0.12, 0.038)
    forkTail(p, '#7f9070', -0.49, 0, 0.065, 0.14, 0.065, 0.026, 0.42)
    ball(p, '#5d7350', 0.0, 0.26, 0, 0.13, 0.075, 0.022, 8).rotation.z = -0.12
    sideFins(p, '#b9c2a5', 0.18, -0.05, 0.128, 0.11, 0.045, 0.022)
  },
  鲶鱼(p) {
    ball(p, '#7b6c58', -0.06, 0.0, 0, 0.34, 0.14, 0.155, 12)
    ball(p, '#6e604e', -0.33, 0.01, 0, 0.2, 0.095, 0.095, 10)
    ball(p, '#6f6252', 0.27, -0.02, 0, 0.24, 0.155, 0.23, 12)
    ball(p, '#5b5043', 0.3, 0.065, 0, 0.16, 0.1, 0.18, 10)
    ball(p, '#d9ccb4', 0.12, -0.085, 0, 0.36, 0.085, 0.17, 10)
    fishEye(p, 0.34, 0.085, 0.175, 0.03)
    ball(p, '#3a302a', 0.485, -0.09, 0, 0.022, 0.022, 0.065, 6)
    forkTail(p, '#6b5d4b', -0.53, 0.01, 0.045, 0.09, 0.055, 0.026, 0.55)
    ball(p, '#5b5043', -0.1, 0.18, 0, 0.08, 0.06, 0.022, 8)
    sideFins(p, '#6e604e', 0.16, -0.06, 0.17, 0.11, 0.04, 0.022)
    for (const s of sides) {
      rod(p, '#4f4337', [0.4, -0.05, s * 0.15], [0.46, -0.09, s * 0.3], 0.013, 0.009, 5)
      rod(p, '#4f4337', [0.46, -0.09, s * 0.3], [0.36, -0.14, s * 0.38], 0.009, 0.005, 5)
      rod(p, '#4f4337', [0.42, -0.09, s * 0.12], [0.45, -0.17, s * 0.22], 0.011, 0.006, 5)
    }
    for (const s of sides) rod(p, '#4f4337', [0.46, -0.12, s * 0.04], [0.49, -0.2, s * 0.06], 0.01, 0.005, 5)
  },
  锦鲤(p) {
    ball(p, '#fff6e8', 0.0, 0, 0, 0.5, 0.25, 0.15, 12)
    ball(p, '#fffdf5', 0.03, -0.09, 0, 0.43, 0.13, 0.153, 10)
    ball(p, '#e6452c', 0.27, 0.16, 0, 0.1, 0.085, 0.105, 8)
    ball(p, '#e6452c', -0.02, 0.19, 0, 0.14, 0.085, 0.12, 8)
    for (const s of sides) ball(p, '#e6452c', -0.02, 0.05, s * 0.135, 0.15, 0.1, 0.03, 8)
    ball(p, '#e6452c', -0.3, 0.13, 0, 0.11, 0.085, 0.1, 8)
    ball(p, '#2d2a2d', 0.1, 0.21, 0, 0.065, 0.055, 0.075, 8)
    for (const s of sides) ball(p, '#2d2a2d', -0.22, 0.02, s * 0.13, 0.085, 0.075, 0.032, 8)
    ball(p, '#2d2a2d', -0.34, 0.1, 0, 0.05, 0.05, 0.06, 8)
    fishEye(p, 0.32, 0.075, 0.135, 0.038)
    forkTail(p, '#ffeeda', -0.49, 0, 0.085, 0.14, 0.075, 0.03, 0.5)
    ball(p, '#e6452c', -0.36, 0, 0, 0.06, 0.1, 0.09, 8)
    ball(p, '#fff1e0', -0.05, 0.3, 0, 0.2, 0.085, 0.025, 8).rotation.z = -0.12
    sideFins(p, '#fff1e0', 0.17, -0.06, 0.15, 0.12, 0.05, 0.024)
    for (const s of sides) {
      ball(p, '#e6452c', 0.2, -0.06, s * 0.166, 0.04, 0.032, 0.018, 6)
      rod(p, '#f5e6cd', [0.44, -0.07, s * 0.05], [0.49, -0.12, s * 0.09], 0.009, 0.005, 5)
    }
  },
  鳜鱼(p) {
    ball(p, '#b78a4f', 0.02, 0, 0, 0.47, 0.31, 0.135, 12)
    ball(p, '#7c5633', -0.08, 0.16, 0, 0.34, 0.17, 0.137, 10)
    ball(p, '#f2dcab', 0.03, -0.16, 0, 0.4, 0.17, 0.138, 10)
    for (const [x, y, z, rx, ry, rz] of [
      [0.18, 0.24, 0, 0.075, 0.055, 0.075],
      [-0.16, 0.27, 0, 0.07, 0.05, 0.065],
      [0.1, 0.06, 0.115, 0.075, 0.065, 0.035],
      [-0.18, 0.02, 0.115, 0.09, 0.075, 0.035],
      [-0.32, 0.1, 0.085, 0.055, 0.05, 0.03],
    ])
      for (const s of z ? sides : [1]) ball(p, '#3e3229', x, y, s * z, rx, ry, rz, 7)
    fishEye(p, 0.31, 0.08, 0.118, 0.042)
    ball(p, '#dcbf8a', 0.4, -0.1, 0, 0.075, 0.045, 0.09, 8)
    ball(p, '#3a2d22', 0.455, -0.055, 0, 0.028, 0.016, 0.06, 6)
    spikesAlong(p, '#6b4a2c', [0.2, 0.12, 0.03, -0.06], (x) => 0.28 - Math.max(0, x - 0.05) * 0.25, 0.11, 0.024)
    ball(p, '#8a643c', -0.17, 0.32, 0, 0.12, 0.075, 0.024, 8).rotation.z = 0.25
    ball(p, '#a97c48', -0.49, 0, 0, 0.11, 0.13, 0.03, 10)
    sideFins(p, '#c79c62', 0.16, -0.05, 0.135, 0.11, 0.045, 0.022)
  },
  海鲈鱼(p) {
    ball(p, '#b6c3c8', 0.0, 0, 0, 0.49, 0.215, 0.12, 12)
    ball(p, '#4e6470', -0.03, 0.095, 0, 0.4, 0.135, 0.123, 10)
    ball(p, '#f6f7f1', 0.03, -0.08, 0, 0.42, 0.13, 0.124, 10)
    for (const [x, y] of [
      [0.16, 0.15],
      [0.0, 0.17],
      [-0.16, 0.14],
    ])
      for (const s of sides) ball(p, '#40545e', x, y, s * 0.085, 0.024, 0.02, 0.02, 6)
    fishEye(p, 0.32, 0.05, 0.108, 0.038)
    ball(p, '#e6ebe6', 0.4, -0.075, 0, 0.075, 0.045, 0.09, 8)
    forkTail(p, '#6f8794', -0.48, 0, 0.055, 0.13, 0.065, 0.026, 0.42)
    spikesAlong(p, '#4e6470', [0.16, 0.07, -0.02], (x) => 0.2 + (0.12 - Math.abs(x - 0.03)) * 0.2, 0.09, 0.022)
    ball(p, '#4e6470', -0.14, 0.25, 0, 0.1, 0.065, 0.022, 8).rotation.z = 0.25
    sideFins(p, '#c9d5d8', 0.17, -0.04, 0.118, 0.11, 0.045, 0.022)
  },
  小丑鱼(p) {
    ball(p, '#ff7a1c', 0.05, 0, 0, 0.44, 0.2, 0.12, 12)
    ball(p, '#ffa245', 0.08, -0.07, 0, 0.36, 0.12, 0.122, 10)
    for (const [x, ry, rz] of [
      [0.25, 0.19, 0.115],
      [0.06, 0.213, 0.132],
      [-0.2, 0.178, 0.112],
    ]) {
      ball(p, '#2c2829', x, 0, 0, 0.05, ry + 0.006, rz + 0.003, 10)
      ball(p, '#fffaf0', x, 0, 0, 0.028, ry + 0.02, rz + 0.015, 10)
    }
    fishEye(p, 0.37, 0.055, 0.085, 0.034)
    ball(p, '#2c2829', -0.5, 0, 0, 0.105, 0.125, 0.022, 10)
    ball(p, '#ff8a2a', -0.515, 0, 0, 0.092, 0.108, 0.03, 10)
    ball(p, '#ff8a2a', 0.02, 0.19, 0, 0.17, 0.07, 0.024, 8).rotation.z = -0.12
    sideFins(p, '#ff922e', 0.19, -0.05, 0.115, 0.1, 0.045, 0.022)
  },
  比目鱼(p) {
    ball(p, '#e3c89a', 0.02, 0, 0, 0.5, 0.33, 0.028, 12)
    ball(p, '#c7a777', 0.02, 0, 0, 0.48, 0.31, 0.046, 12)
    ball(p, '#e9d6ae', 0.05, -0.02, 0, 0.34, 0.2, 0.05, 10)
    for (const [x, y, r, c] of [
      [-0.15, 0.09, 0.04, '#7b6042'],
      [0.1, -0.09, 0.045, '#7b6042'],
      [-0.05, 0.17, 0.032, '#7b6042'],
      [0.22, 0.12, 0.036, '#7b6042'],
      [-0.27, -0.05, 0.035, '#f3e4c6'],
      [0.02, 0.03, 0.03, '#f3e4c6'],
    ])
      for (const s of sides) ball(p, c, x, y, s * 0.036, r, r, 0.016, 6)
    fishEye(p, 0.34, 0.12, 0.035, 0.032)
    forkTail(p, '#c7a777', -0.51, 0, 0.06, 0.095, 0.065, 0.028, 0.45)
  },
  竹荚鱼(p) {
    ball(p, '#b9cdd4', 0.01, 0, 0, 0.48, 0.17, 0.085, 12)
    ball(p, '#3c7d8f', -0.03, 0.065, 0, 0.4, 0.115, 0.088, 10)
    ball(p, '#fcf7e8', 0.03, -0.06, 0, 0.41, 0.105, 0.089, 10)
    for (const s of sides) ball(p, '#f7cf4a', 0.0, -0.005, s * 0.078, 0.36, 0.022, 0.014, 8)
    fishEye(p, 0.32, 0.035, 0.078, 0.042)
    forkTail(p, '#7d9fae', -0.49, 0, 0.085, 0.14, 0.05, 0.022, 0.55)
    ball(p, '#3c7d8f', 0.1, 0.205, 0, 0.09, 0.06, 0.02, 8).rotation.z = -0.25
    ball(p, '#3c7d8f', -0.12, 0.19, 0, 0.06, 0.045, 0.02, 8).rotation.z = -0.35
    for (const s of sides) ball(p, '#f7cf4a', -0.28, s * 0.1, 0, 0.022, 0.018, 0.025, 6)
    sideFins(p, '#d7e2e6', 0.17, -0.04, 0.08, 0.1, 0.04, 0.02)
  },
  鲭鱼(p) {
    ball(p, '#8fafbb', 0.0, 0, 0, 0.48, 0.185, 0.095, 12)
    ball(p, '#2b6474', -0.03, 0.07, 0, 0.4, 0.125, 0.098, 10)
    ball(p, '#f5f5e8', 0.03, -0.065, 0, 0.41, 0.11, 0.099, 10)
    for (const [x, y] of [
      [-0.26, 0.09],
      [-0.15, 0.095],
      [-0.04, 0.095],
      [0.07, 0.095],
      [0.18, 0.09],
    ])
      ball(p, '#173f4c', x, y, 0, 0.026, 0.095, 0.102, 8)
    fishEye(p, 0.32, 0.04, 0.085, 0.038)
    forkTail(p, '#6e96a4', -0.49, 0, 0.07, 0.14, 0.05, 0.022, 0.5)
    for (const x of [-0.27, -0.33]) {
      ball(p, '#f4c84e', x, 0.125, 0, 0.024, 0.022, 0.018, 6)
      ball(p, '#f4c84e', x, -0.135, 0, 0.024, 0.022, 0.018, 6)
    }
    ball(p, '#2b6474', 0.04, 0.225, 0, 0.11, 0.06, 0.02, 8).rotation.z = -0.3
    ball(p, '#2b6474', -0.18, 0.19, 0, 0.06, 0.04, 0.02, 8)
    sideFins(p, '#a9c0c8', 0.17, -0.035, 0.09, 0.1, 0.04, 0.02)
  },
  河豚(p) {
    const cx = 0.14,
      ry = 0.33,
      rz = 0.29,
      rx = 0.34
    ball(p, '#e8c46a', cx, 0, 0, rx, ry, rz, 14)
    ball(p, '#fff0c0', cx + 0.03, -0.12, 0, 0.28, 0.24, 0.295, 10)
    for (const [x, y, z] of [
      [0.02, 0.31, 0],
      [-0.1, 0.27, 0.11],
      [0.1, 0.28, -0.1],
    ])
      ball(p, '#a9823e', x, y, z, 0.045, 0.02, 0.045, 6)
    for (const t of [-0.55, -0.2, 0.15, -0.82]) {
      const k = Math.sqrt(1 - t * t)
      const n = t === -0.82 ? 6 : 8
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n
        const px = cx + rx * t,
          py = ry * k * Math.cos(a),
          pz = rz * k * Math.sin(a)
        const nx = t / rx,
          ny = (k * Math.cos(a)) / ry,
          nz = (k * Math.sin(a)) / rz
        const len = Math.hypot(nx, ny, nz)
        const bx = cx + (px - cx) * 0.93,
          by = py * 0.93,
          bz = pz * 0.93
        rod(p, '#b08a45', [bx, by, bz], [bx + (nx / len) * 0.075, by + (ny / len) * 0.075, bz + (nz / len) * 0.075], 0.024, 0.002, 5)
      }
    }
    fishEye(p, 0.35, 0.09, 0.2, 0.052)
    ball(p, '#8a6335', 0.465, -0.05, 0, 0.022, 0.02, 0.055, 6)
    ball(p, '#e8c46a', -0.27, 0.01, 0, 0.1, 0.07, 0.06, 10)
    ball(p, '#d9b35c', -0.47, 0.02, 0, 0.13, 0.1, 0.026, 10)
    sideFins(p, '#f0d48c', 0.12, -0.03, 0.28, 0.09, 0.05, 0.02)
  },
  红鲷鱼(p) {
    ball(p, '#e64a3d', 0.0, 0, 0, 0.48, 0.29, 0.135, 12)
    ball(p, '#c02f32', -0.03, 0.13, 0, 0.38, 0.17, 0.138, 10)
    ball(p, '#ffb7a0', 0.03, -0.12, 0, 0.41, 0.16, 0.139, 10)
    fishEye(p, 0.31, 0.075, 0.125, 0.044)
    ball(p, '#ffc2ad', 0.4, -0.09, 0, 0.075, 0.045, 0.09, 8)
    forkTail(p, '#d43a35', -0.49, 0, 0.09, 0.145, 0.06, 0.026, 0.55)
    spikesAlong(p, '#a62a2d', [0.18, 0.1, 0.01, -0.07], (x) => 0.26 - Math.max(0, x - 0.04) * 0.3, 0.12, 0.024)
    ball(p, '#c93435', -0.15, 0.31, 0, 0.1, 0.075, 0.024, 8).rotation.z = 0.28
    sideFins(p, '#ff8f78', 0.17, -0.05, 0.132, 0.11, 0.045, 0.022)
  },
  石斑鱼(p) {
    ball(p, '#9b7c50', 0.0, 0, 0, 0.49, 0.3, 0.185, 14)
    ball(p, '#6d5838', -0.04, 0.14, 0, 0.38, 0.17, 0.188, 10)
    ball(p, '#ead4a8', 0.04, -0.13, 0, 0.42, 0.16, 0.189, 10)
    for (const [x, y, r] of [
      [0.15, 0.1, 0.036],
      [-0.02, 0.16, 0.04],
      [-0.15, 0.02, 0.038],
      [0.05, -0.02, 0.032],
      [-0.28, 0.1, 0.03],
      [0.2, -0.05, 0.032],
    ])
      for (const s of sides) ball(p, '#4d3a25', x, y, s * 0.17, r, r, 0.032, 6)
    for (const [x, y] of [
      [0.08, 0.275],
      [-0.12, 0.295],
    ])
      ball(p, '#4d3a25', x, y, 0, 0.035, 0.022, 0.04, 6)
    fishEye(p, 0.32, 0.09, 0.155, 0.042)
    ball(p, '#d9bf8e', 0.37, -0.1, 0, 0.11, 0.075, 0.13, 8)
    ball(p, '#4a3626', 0.445, -0.04, 0, 0.04, 0.024, 0.09, 6)
    ball(p, '#8a6a42', -0.49, 0.02, 0, 0.115, 0.16, 0.04, 10)
    spikesAlong(p, '#5c4a30', [0.18, 0.09, 0.0, -0.09], (x) => 0.27 - Math.max(0, x - 0.03) * 0.25, 0.11, 0.024)
    ball(p, '#81633f', -0.13, 0.33, 0, 0.13, 0.08, 0.026, 8).rotation.z = 0.22
    sideFins(p, '#b39262', 0.16, -0.06, 0.18, 0.12, 0.055, 0.025)
  },
  金枪鱼(p) {
    ball(p, '#cbd8de', 0.01, 0, 0, 0.49, 0.18, 0.105, 12)
    ball(p, '#254a73', -0.03, 0.075, 0, 0.42, 0.125, 0.108, 10)
    ball(p, '#eef3f4', 0.03, -0.07, 0, 0.42, 0.12, 0.109, 10)
    fishEye(p, 0.33, 0.04, 0.092, 0.038)
    ball(p, '#223e63', -0.5, 0.135, 0, 0.17, 0.045, 0.03, 10).rotation.z = -0.96
    ball(p, '#223e63', -0.5, -0.135, 0, 0.17, 0.045, 0.03, 10).rotation.z = 0.96
    ball(p, '#223e63', -0.43, 0, 0, 0.075, 0.06, 0.03, 8)
    for (const x of [-0.2, -0.26, -0.32]) {
      const k = Math.sqrt(Math.max(0, 1 - ((x - 0.01) / 0.49) ** 2))
      ball(p, '#f5c542', x, 0.18 * k + 0.015, 0, 0.02, 0.02, 0.03, 6)
      ball(p, '#f5c542', x, -0.18 * k - 0.015, 0, 0.02, 0.02, 0.03, 6)
    }
    ball(p, '#254a73', 0.01, 0.235, 0, 0.13, 0.08, 0.022, 8).rotation.z = -0.35
    ball(p, '#254a73', -0.17, 0.21, 0, 0.06, 0.05, 0.02, 8).rotation.z = -0.45
    for (const s of sides) ball(p, '#3a6288', 0.13, -0.04, s * 0.1, 0.15, 0.042, 0.02, 8).setRotation(0, -s * 0.35, 0.2)
  },
}
export function fishModel(p, name) {
  ;(fishMakers[name] || fishMakers['鲫鱼'])(p)
}

// ---------- insects (body along z, head +z, wings spread in xz) ----------
function butterfly(p, o) {
  const tilt = o.tilt ?? 0.4
  for (const s of sides) {
    const g = group(p).setRotation(0, 0, s * tilt)
    const f = o.fore,
      h = o.hind
    ball(g, o.edge, s * f[0], 0, f[1], f[2] + 0.016, 0.02, f[3] + 0.014, 10)
    ball(g, o.edge, s * h[0], 0, h[1], h[2] + 0.014, 0.018, h[3] + 0.012, 10)
    ball(g, o.main, s * f[0], 0.008, f[1], f[2], 0.024, f[3], 10)
    ball(g, o.main, s * h[0], 0.008, h[1], h[2], 0.022, h[3], 10)
    if (o.accent) {
      ball(g, o.accent, s * (f[0] - 0.025), 0.018, f[1] + 0.004, f[2] * 0.58, 0.016, f[3] * 0.58, 8)
      ball(g, o.accent, s * (h[0] - 0.022), 0.018, h[1], h[2] * 0.58, 0.015, h[3] * 0.58, 8)
    }
    o.deco?.(g, s)
  }
  ball(p, o.body, 0, 0, -0.006, 0.026, 0.028, 0.13, 10)
  ball(p, o.body, 0, 0.004, 0.118, 0.036, 0.034, 0.036, 8)
  for (const s of sides) {
    rod(p, o.body, [s * 0.014, 0.014, 0.14], [s * 0.042, 0.03, 0.182], 0.006, 0.004, 5)
    ball(p, o.body, s * 0.044, 0.032, 0.186, 0.011, 0.011, 0.011, 6)
  }
  o.extra?.(p)
}
function bee(p) {
  ball(p, '#f5b82e', 0, 0, -0.055, 0.055, 0.052, 0.085, 10)
  ball(p, '#f9c84c', 0, 0, -0.115, 0.032, 0.032, 0.03, 8)
  for (const [z, rx, ry] of [
    [-0.085, 0.058, 0.055],
    [-0.04, 0.06, 0.057],
    [-0.012, 0.056, 0.053],
  ])
    ball(p, '#2f2a24', 0, 0, z, rx, ry, 0.014, 8)
  ball(p, '#5a4025', 0, 0.004, 0.035, 0.06, 0.058, 0.05, 10)
  ball(p, '#f0b62e', 0, 0.006, 0.005, 0.054, 0.054, 0.026, 8)
  ball(p, '#2c2622', 0, 0, 0.095, 0.042, 0.042, 0.038, 8)
  for (const s of sides) {
    ball(p, '#fffdf2', s * 0.026, 0.014, 0.122, 0.012, 0.014, 0.01, 6)
    ball(p, '#262220', s * 0.027, 0.014, 0.128, 0.007, 0.008, 0.006, 6)
    rod(p, '#2c2622', [s * 0.015, 0.04, 0.11], [s * 0.045, 0.075, 0.155], 0.007, 0.004, 5)
    const g = group(p, 0, 0.056, 0.03).setRotation(0, s * 0.38, s * 0.3)
    ball(g, '#b7dcf2', s * 0.108, 0, 0.012, 0.078, 0.012, 0.042, 8)
    ball(g, '#f2fbff', s * 0.11, 0.006, 0.012, 0.065, 0.013, 0.032, 8)
    ball(g, '#b7dcf2', s * 0.088, -0.004, -0.04, 0.055, 0.011, 0.03, 8)
    ball(g, '#f2fbff', s * 0.09, 0.002, -0.04, 0.045, 0.012, 0.022, 8)
    for (const [x, z] of [
      [0.03, 0.05],
      [0.034, 0.03],
      [0.03, 0.01],
    ])
      rod(p, '#2f2a24', [s * x, -0.02, z], [s * (x + 0.028), -0.075, z - 0.01], 0.008, 0.005, 5)
  }
}
function firefly(p) {
  ball(p, '#3a2f28', 0, 0, -0.06, 0.045, 0.042, 0.085, 10)
  ball(p, '#4a3a2c', 0, 0.004, 0.02, 0.05, 0.044, 0.05, 10)
  ball(p, '#f07a3c', 0, 0.02, 0.058, 0.052, 0.038, 0.05, 10)
  ball(p, '#2f2620', 0, 0.004, 0.095, 0.036, 0.032, 0.032, 8)
  for (const s of sides) {
    ball(p, '#4a3a2c', s * 0.022, 0.036, -0.03, 0.026, 0.016, 0.085, 8)
    ball(p, '#fffdf2', s * 0.022, 0.018, 0.112, 0.01, 0.012, 0.008, 6)
    ball(p, '#262220', s * 0.023, 0.018, 0.117, 0.006, 0.007, 0.005, 6)
    rod(p, '#2f2620', [s * 0.013, 0.012, 0.1], [s * 0.036, 0.03, 0.152], 0.006, 0.004, 5)
    const g = group(p, 0, 0.036, 0.025).setRotation(0, s * 0.48, s * 0.28)
    ball(g, '#c9dfe8', s * 0.062, 0, 0.006, 0.075, 0.011, 0.034, 8)
    ball(g, '#f2fbff', s * 0.064, 0.005, 0.006, 0.06, 0.012, 0.025, 8)
    for (const [x, z] of [
      [0.03, 0.04],
      [0.032, 0.018],
      [0.028, -0.002],
    ])
      rod(p, '#2f2620', [s * x, -0.018, z], [s * (x + 0.026), -0.064, z - 0.01], 0.007, 0.004, 5)
  }
  const tail = ball(p, '#e4ff5e', 0, 0, -0.132, 0.046, 0.046, 0.055, 10)
  tail.material = 'lit'
  const core = ball(p, '#fbffb4', 0, 0, -0.15, 0.028, 0.028, 0.032, 8)
  core.material = 'lit'
}
function dragonfly(p) {
  ball(p, '#2f9bc0', 0, 0, -0.105, 0.028, 0.026, 0.115, 10)
  for (const z of [-0.075, -0.145]) ball(p, '#1f6f8f', 0, 0, z, 0.031, 0.029, 0.012, 8)
  ball(p, '#3db7d4', 0, 0, -0.225, 0.022, 0.02, 0.05, 8)
  ball(p, '#5fb85a', 0, 0.005, 0.035, 0.052, 0.05, 0.055, 10)
  ball(p, '#5fb85a', 0, 0, 0.088, 0.04, 0.036, 0.035, 8)
  for (const s of sides) {
    ball(p, '#3a7d9e', s * 0.038, 0.018, 0.11, 0.042, 0.042, 0.04, 10)
    ball(p, '#ffffff', s * 0.046, 0.042, 0.132, 0.011, 0.011, 0.008, 6)
    const g = group(p, 0, 0.035, 0).setRotation(0, s * 0.15, s * 0.22)
    ball(g, '#b5d9e8', s * 0.14, 0, 0.055, 0.145, 0.009, 0.032, 10)
    ball(g, '#eef9ff', s * 0.14, 0.006, 0.055, 0.135, 0.011, 0.024, 10)
    ball(g, '#b5d9e8', s * 0.13, -0.002, -0.005, 0.13, 0.009, 0.036, 10)
    ball(g, '#eef9ff', s * 0.13, 0.004, -0.005, 0.12, 0.011, 0.028, 10)
    ball(g, '#4a7d92', s * 0.245, 0.014, 0.055, 0.022, 0.008, 0.012, 6)
    for (const z of [0.06, 0.035, 0.01])
      rod(p, '#2b4f5c', [s * 0.028, -0.02, z], [s * 0.06, -0.075, z + 0.015], 0.008, 0.005, 5)
  }
}
function ladybug(p) {
  ball(p, '#2e2a2a', 0, 0.04, -0.005, 0.088, 0.045, 0.10, 10)
  ball(p, '#e23b2e', 0, 0.065, -0.005, 0.098, 0.062, 0.112, 12)
  ball(p, '#7c1b16', 0, 0.122, -0.005, 0.009, 0.014, 0.104, 8)
  for (const [x, y, z, r] of [
    [0.048, 0.108, 0.045, 0.028],
    [0.06, 0.098, -0.025, 0.028],
    [0.036, 0.104, -0.075, 0.026],
  ])
    for (const s of sides) ball(p, '#262324', s * x, y, z, r, 0.018, r, 6)
  ball(p, '#262324', 0, 0.06, 0.085, 0.07, 0.05, 0.04, 8)
  ball(p, '#262324', 0, 0.055, 0.115, 0.052, 0.045, 0.045, 8)
  for (const s of sides) {
    ball(p, '#ffffff', s * 0.03, 0.068, 0.148, 0.012, 0.013, 0.01, 6)
    ball(p, '#1d1a1a', s * 0.031, 0.068, 0.153, 0.007, 0.008, 0.006, 6)
    rod(p, '#262324', [s * 0.028, 0.07, 0.148], [s * 0.06, 0.1, 0.185], 0.007, 0.004, 5)
    for (const [z, dx, dz] of [
      [0.055, 0.13, 0.07],
      [0.0, 0.14, 0.0],
      [-0.055, 0.13, -0.07],
    ])
      rod(p, '#262324', [s * 0.072, 0.028, z], [s * dx, 0.006, z + dz], 0.01, 0.007, 5)
  }
}
function rhinoBeetle(p) {
  ball(p, '#7d482a', 0, 0.1, -0.03, 0.105, 0.095, 0.145, 12)
  ball(p, '#4a2a17', 0, 0.188, -0.03, 0.011, 0.014, 0.125, 8)
  ball(p, '#6b3d24', 0, 0.105, 0.095, 0.095, 0.08, 0.075, 10)
  ball(p, '#573019', 0, 0.085, 0.17, 0.055, 0.05, 0.05, 8)
  rod(p, '#4a2a17', [0, 0.12, 0.19], [0, 0.21, 0.26], 0.028, 0.022, 7)
  rod(p, '#4a2a17', [0, 0.21, 0.26], [0, 0.3, 0.245], 0.022, 0.006, 6)
  rod(p, '#4a2a17', [0, 0.15, 0.16], [0, 0.205, 0.23], 0.017, 0.007, 6)
  for (const s of sides) {
    ball(p, '#fffdf2', s * 0.042, 0.09, 0.202, 0.01, 0.011, 0.008, 6)
    ball(p, '#21140d', s * 0.043, 0.09, 0.207, 0.006, 0.006, 0.005, 6)
    rod(p, '#3d2416', [s * 0.018, 0.11, 0.205], [s * 0.05, 0.14, 0.245], 0.007, 0.004, 5)
    for (const [z, fx, fz] of [
      [0.06, 0.16, 0.11],
      [-0.015, 0.17, 0.0],
      [-0.085, 0.15, -0.14],
    ])
      rod(p, '#2f1d12', [s * 0.08, 0.065, z], [s * fx, 0.008, fz], 0.014, 0.009, 5)
  }
}
export function bugModel(p, name) {
  if (name === '柠檬蝶')
    butterfly(p, {
      main: '#ffe24e',
      edge: '#f0b53a',
      accent: '#fff3a8',
      body: '#5b4530',
      tilt: 0.4,
      fore: [0.1, 0.045, 0.085, 0.075],
      hind: [0.085, -0.065, 0.072, 0.068],
      deco: (g, s) => {
        ball(g, '#ff9d2e', s * 0.125, 0.026, 0.07, 0.022, 0.012, 0.022, 6)
        ball(g, '#fff8d6', s * 0.07, 0.026, -0.07, 0.024, 0.012, 0.024, 6)
      },
    })
  else if (name === '蓝闪蝶')
    butterfly(p, {
      main: '#2e78ff',
      edge: '#1a2a5c',
      accent: '#6fd0ff',
      body: '#2d2f3d',
      tilt: 0.42,
      fore: [0.112, 0.04, 0.1, 0.08],
      hind: [0.095, -0.068, 0.085, 0.075],
      deco: (g, s) => {
        ball(g, '#eaf8ff', s * 0.18, 0.024, 0.055, 0.018, 0.011, 0.02, 6)
        ball(g, '#eaf8ff', s * 0.16, 0.024, -0.085, 0.02, 0.011, 0.02, 6)
        ball(g, '#16306e', s * 0.19, 0.022, 0.01, 0.014, 0.01, 0.016, 6)
      },
    })
  else if (name === '桃红蝶')
    butterfly(p, {
      main: '#ff8fb5',
      edge: '#f26b98',
      accent: '#ffd4c4',
      body: '#5a3b40',
      tilt: 0.4,
      fore: [0.095, 0.042, 0.08, 0.068],
      hind: [0.082, -0.06, 0.07, 0.062],
      deco: (g, s) => {
        ball(g, '#fff3ea', s * 0.13, 0.025, 0.055, 0.016, 0.01, 0.016, 6)
        ball(g, '#fff3ea', s * 0.11, 0.025, -0.07, 0.018, 0.01, 0.018, 6)
      },
    })
  else if (name === '凤蝶')
    butterfly(p, {
      main: '#ffe151',
      edge: '#2c2b2e',
      body: '#2e2c30',
      tilt: 0.38,
      fore: [0.1, 0.045, 0.09, 0.075],
      hind: [0.082, -0.05, 0.07, 0.062],
      deco: (g, s) => {
        ball(g, '#2c2b2e', s * 0.125, 0.026, 0.03, 0.032, 0.014, 0.018, 6)
        ball(g, '#2c2b2e', s * 0.16, 0.026, 0.055, 0.03, 0.014, 0.018, 6)
        ball(g, '#2c2b2e', s * 0.115, 0.026, -0.04, 0.022, 0.014, 0.05, 6)
        ball(g, '#ff7e2e', s * 0.1, 0.027, -0.07, 0.022, 0.012, 0.022, 6)
        ball(g, '#4a8cff', s * 0.115, 0.029, -0.045, 0.012, 0.01, 0.012, 6)
        ball(g, '#2c2b2e', s * 0.072, 0, -0.135, 0.026, 0.016, 0.056, 8)
        ball(g, '#ffe151', s * 0.072, 0.008, -0.14, 0.017, 0.016, 0.049, 8)
      },
    })
  else if (name === '白粉蝶')
    butterfly(p, {
      main: '#fffdf2',
      edge: '#d8ccb0',
      body: '#4f443a',
      tilt: 0.4,
      fore: [0.09, 0.045, 0.075, 0.07],
      hind: [0.078, -0.055, 0.064, 0.058],
      deco: (g, s) => {
        ball(g, '#4a4744', s * 0.14, 0.025, 0.072, 0.035, 0.013, 0.03, 7)
        ball(g, '#4a4744', s * 0.12, 0.025, 0.048, 0.02, 0.012, 0.02, 6)
        ball(g, '#f2e6c8', s * 0.1, 0.024, -0.065, 0.02, 0.011, 0.02, 6)
      },
    })
  else if (name === '蜜蜂') bee(p)
  else if (name === '萤火虫') firefly(p)
  else if (name === '蜻蜓') dragonfly(p)
  else if (name === '瓢虫') ladybug(p)
  else if (name === '独角仙') rhinoBeetle(p)
  else
    butterfly(p, {
      main: '#ffbd21',
      edge: '#5a3a4a',
      accent: '#fff0b5',
      body: '#563a2d',
      tilt: 0.4,
      fore: [0.1, 0.045, 0.085, 0.075],
      hind: [0.085, -0.06, 0.07, 0.065],
    })
}

// ---------- small animals (face +z, feet on y = 0) ----------
function animalEye(p, x, y, z, r, iris = '#2e2a2a', white = true) {
  for (const s of sides) {
    if (white) ball(p, '#fffdf6', s * x, y, z, r * 0.92, r * 1.05, r * 0.55, 8)
    ball(p, iris, s * x, y, z + r * 0.35, r * 0.62, r * 0.74, r * 0.45, 8)
    ball(p, '#ffffff', s * (x + r * 0.2), y + r * 0.3, z + r * 0.6, r * 0.22, r * 0.24, r * 0.16, 6)
  }
}
function whiskers(p, color, x, y, z, len = 0.11) {
  for (const s of sides) {
    rod(p, color, [s * x, y, z], [s * (x + len), y + 0.015, z - 0.02], 0.006, 0.004, 5)
    rod(p, color, [s * x, y - 0.018, z], [s * (x + len * 0.92), y - 0.03, z - 0.02], 0.006, 0.004, 5)
  }
}
// Every animal is a few rigid parts drawn in model space, each hinged at its
// own pivot: a body, a head, one part per leg and sometimes a tail.
// Legs are [front-left, front-right, hind-left, hind-right]; a bird has two.
const legNode = (legs, hind, s) => legs[(hind ? 2 : 0) + (s > 0 ? 1 : 0)]
function rabbit(parts, look) {
  const { body, head, legs } = parts
  const grey = look === 'grey'
  const fur = grey ? '#a9aeb7' : '#fffdf6',
    shade = grey ? '#8a909c' : '#f1e8d8',
    belly = grey ? '#e9ecf1' : '#ffffff',
    earIn = grey ? '#e7b9c0' : '#ffc4cd'
  ball(body, belly, 0, 0.16, -0.25, 0.062, 0.062, 0.058, 10)
  ball(body, fur, 0, 0.21, -0.06, 0.155, 0.165, 0.19, 12)
  ball(body, belly, 0, 0.18, 0.06, 0.115, 0.125, 0.1, 10)
  for (const s of sides) {
    ball(legNode(legs, true, s), shade, s * 0.105, 0.14, -0.08, 0.075, 0.115, 0.12, 10)
    ball(legNode(legs, false, s), fur, s * 0.085, 0.045, 0.1, 0.06, 0.048, 0.115, 10)
    ball(body, fur, s * 0.09, 0.235, 0.09, 0.045, 0.06, 0.05, 8)
    const ear = group(head, s * 0.085, 0.545, 0.05).setRotation(0, 0, -s * 0.12)
    ball(ear, fur, 0, 0, 0, 0.048, 0.145, 0.038, 10)
    ball(ear, earIn, 0, -0.005, 0.028, 0.026, 0.105, 0.022, 8)
  }
  ball(head, fur, 0, 0.36, 0.075, 0.195, 0.175, 0.175, 14)
  ball(head, belly, 0, 0.325, 0.225, 0.075, 0.06, 0.045, 10)
  ball(head, '#ff9aa8', 0, 0.345, 0.268, 0.022, 0.017, 0.015, 8)
  animalEye(head, 0.095, 0.385, 0.215, 0.038)
}
function bird(parts, look) {
  const { body, head, legs } = parts
  const pal = {
    blue: ['#4d9fe8', '#2f7cc4', '#bfe6ff', '#fff4d6'],
    yellow: ['#ffd24a', '#e8ab2c', '#fff0b0', '#fff6dd'],
    red: ['#ea5a4c', '#c43a35', '#ffb6a8', '#ffe9d6'],
  }[look] || ['#4d9fe8', '#2f7cc4', '#bfe6ff', '#fff4d6']
  const [main, dark, light, belly] = pal
  for (const s of sides) {
    const leg = legNode(legs, false, s)
    cyl(leg, '#f09a34', s * 0.055, 0.045, 0.015, 0.017, 0.09, 0.015, 8)
    ball(leg, '#f09a34', s * 0.062, 0.012, 0.05, 0.03, 0.012, 0.05, 8)
  }
  ball(body, dark, 0, 0.15, -0.22, 0.055, 0.045, 0.14, 10).rotation.x = -0.25
  for (const s of sides) ball(body, main, s * 0.045, 0.15, -0.2, 0.042, 0.04, 0.13, 8).rotation.x = -0.2
  ball(body, main, 0, 0.21, -0.02, 0.16, 0.17, 0.185, 14)
  ball(body, belly, 0, 0.175, 0.065, 0.115, 0.13, 0.115, 12)
  for (const s of sides) {
    ball(body, dark, s * 0.145, 0.215, -0.035, 0.045, 0.115, 0.13, 10).rotation.z = -s * 0.18
    ball(body, light, s * 0.165, 0.21, -0.02, 0.018, 0.07, 0.075, 8).rotation.z = -s * 0.18
  }
  ball(head, main, 0, 0.395, 0.055, 0.125, 0.12, 0.12, 12)
  for (const [x, y, z, r] of [
    [0, 0.505, 0.03, 0.035],
    [-0.028, 0.495, 0.025, 0.028],
    [0.028, 0.495, 0.025, 0.028],
  ])
    ball(head, dark, x, y, z, r, r * 1.25, r * 0.8, 8).rotation.z = x * 3
  ball(head, belly, 0, 0.36, 0.14, 0.075, 0.058, 0.05, 8)
  shape(head, coneGeom(0.055, 0.14, 8), '#ffae3c', 0, 0.385, 0.2).rotation.x = turn
  animalEye(head, 0.068, 0.42, 0.148, 0.03)
  for (const s of sides) ball(head, '#ffb6c1', s * 0.085, 0.37, 0.13, 0.028, 0.02, 0.02, 6)
}
function cat(parts, look) {
  const { body, head, legs } = parts
  const orange = look !== 'tuxedo'
  const fur = orange ? '#f59d3f' : '#3a3b44',
    dark = orange ? '#dd7a28' : '#2a2b32',
    cream = orange ? '#fff1d8' : '#ffffff',
    earIn = '#ffb3bd'
  // tail
  const tail = [
    [0, 0.15, -0.26, 0.042],
    [0.012, 0.24, -0.31, 0.04],
    [0.022, 0.34, -0.31, 0.038],
    [0.026, 0.42, -0.27, 0.036],
  ]
  for (let i = 0; i < tail.length; i++) {
    const [x, y, z, r] = tail[i]
    ball(parts.tail, i === tail.length - 1 ? cream : fur, x, y, z, r, r * 1.3, r, 8)
    if (orange && (i === 1 || i === 2)) ball(parts.tail, dark, x, y, z, r * 1.04, r * 0.4, r * 1.04, 8)
  }
  ball(body, fur, 0, 0.205, -0.075, 0.15, 0.155, 0.205, 12)
  ball(body, cream, 0, 0.2, 0.035, 0.108, 0.14, 0.1, 10)
  for (const s of sides) {
    ball(legNode(legs, false, s), fur, s * 0.075, 0.085, 0.045, 0.048, 0.085, 0.05, 10)
    ball(legNode(legs, false, s), cream, s * 0.078, 0.035, 0.085, 0.055, 0.038, 0.07, 10)
    ball(legNode(legs, true, s), fur, s * 0.09, 0.09, -0.15, 0.055, 0.095, 0.065, 10)
    ball(legNode(legs, true, s), cream, s * 0.092, 0.035, -0.115, 0.058, 0.038, 0.075, 10)
  }
  ball(head, fur, 0, 0.375, 0.115, 0.19, 0.17, 0.17, 14)
  if (!orange) {
    ball(head, cream, 0, 0.32, 0.235, 0.115, 0.085, 0.06, 10)
  }
  ball(head, cream, 0, 0.33, 0.25, 0.085, 0.06, 0.05, 10)
  for (const s of sides) {
    const ear = group(head, s * 0.105, 0.525, 0.085).setRotation(0, 0, -s * 0.2)
    ball(ear, fur, 0, 0, 0, 0.062, 0.09, 0.045, 8)
    ball(ear, earIn, 0, 0.002, 0.026, 0.036, 0.058, 0.022, 8)
  }
  if (orange)
    for (const x of [-0.045, 0, 0.045])
      ball(head, dark, x, 0.495, 0.17, 0.012, 0.036, 0.028, 6).rotation.z = x * 3.5
  ball(head, '#ff9aa5', 0, 0.355, 0.295, 0.028, 0.02, 0.018, 8)
  ball(head, '#7a4a3f', 0, 0.322, 0.288, 0.014, 0.008, 0.008, 6)
  animalEye(head, 0.088, 0.405, 0.235, 0.043)
  whiskers(head, orange ? '#fff8ea' : '#fffdf6', 0.075, 0.338, 0.27, 0.105)
}
function dog(parts, look) {
  const { body, head, legs } = parts
  const shiba = look !== 'white'
  const fur = shiba ? '#e8a051' : '#fffbf2',
    dark = shiba ? '#c97f36' : '#f0e6d6',
    cream = shiba ? '#fff4dd' : '#ffffff',
    earIn = shiba ? '#fff0d6' : '#ffd7dc'
  // tail
  if (shiba) {
    const tail = [
      [0.0, 0.28, -0.27, 0.046],
      [0.008, 0.37, -0.285, 0.046],
      [0.018, 0.445, -0.235, 0.043],
      [0.02, 0.46, -0.16, 0.038],
    ]
    for (let i = 0; i < tail.length; i++) {
      const [x, y, z, r] = tail[i]
      ball(parts.tail, i === tail.length - 1 ? cream : fur, x, y, z, r, r * 1.1, r, 8)
    }
  } else {
    const tail = [
      [0, 0.26, -0.26, 0.05],
      [0, 0.35, -0.295, 0.05],
      [0, 0.45, -0.3, 0.046],
    ]
    tail.forEach(([x, y, z, r], i) => ball(parts.tail, i === 2 ? cream : fur, x, y, z, r, r * 1.25, r, 8))
  }
  ball(body, fur, 0, 0.245, -0.06, 0.17, 0.17, 0.225, 12)
  ball(body, cream, 0, 0.225, 0.05, 0.12, 0.14, 0.11, 10)
  for (const s of sides) {
    ball(legNode(legs, false, s), fur, s * 0.085, 0.1, 0.055, 0.055, 0.1, 0.06, 10)
    ball(legNode(legs, false, s), cream, s * 0.088, 0.035, 0.1, 0.06, 0.038, 0.075, 10)
    ball(legNode(legs, true, s), fur, s * 0.095, 0.105, -0.15, 0.06, 0.105, 0.07, 10)
    ball(legNode(legs, true, s), cream, s * 0.098, 0.035, -0.11, 0.062, 0.038, 0.078, 10)
  }
  ball(body, cream, 0, 0.31, 0.095, 0.135, 0.1, 0.09, 10)
  ball(head, fur, 0, 0.41, 0.12, 0.195, 0.17, 0.17, 14)
  for (const s of sides) ball(head, cream, s * 0.105, 0.36, 0.205, 0.085, 0.075, 0.075, 10)
  ball(head, cream, 0, 0.355, 0.255, 0.09, 0.065, 0.065, 10)
  if (shiba)
    for (const s of sides) ball(head, cream, s * 0.06, 0.478, 0.235, 0.028, 0.022, 0.02, 6)
  ball(head, '#2e2a29', 0, 0.385, 0.318, 0.036, 0.028, 0.025, 8)
  ball(head, '#5a4034', 0, 0.345, 0.3, 0.014, 0.008, 0.008, 6)
  animalEye(head, 0.085, 0.44, 0.245, 0.036)
  for (const s of sides) {
    if (shiba) {
      const ear = group(head, s * 0.115, 0.59, 0.115).setRotation(0, 0, -s * 0.2)
      shape(ear, coneGeom(0.072, 0.135, 8), fur)
      shape(ear, coneGeom(0.038, 0.08, 8), earIn, 0, -0.015, 0.035)
    } else {
      ball(head, '#f2dfc6', s * 0.195, 0.42, 0.1, 0.055, 0.135, 0.065, 10).rotation.z = s * 0.22
      ball(head, earIn, s * 0.185, 0.4, 0.15, 0.03, 0.085, 0.03, 8).rotation.z = s * 0.22
    }
  }
}
function redpanda(parts) {
  const { body, head, legs } = parts
  const rust = '#c9532b',
    rustDark = '#a53f20',
    dark = '#3a2621',
    cream = '#fff3e2',
    white = '#fffaf2'
  // ringed tail: curls up and to the side so every band reads from the front
  const tail = [
    [0.0, 0.15, -0.2, 0.058, rust],
    [0.045, 0.22, -0.28, 0.062, cream],
    [0.085, 0.31, -0.32, 0.06, rust],
    [0.115, 0.4, -0.3, 0.055, cream],
    [0.13, 0.475, -0.24, 0.047, rustDark],
  ]
  for (const [x, y, z, r, c] of tail) ball(parts.tail, c, x, y, z, r, r, r * 1.05, 8)
  ball(body, rust, 0, 0.24, -0.04, 0.15, 0.165, 0.21, 12)
  ball(body, dark, 0, 0.14, 0.0, 0.135, 0.115, 0.2, 10)
  ball(body, dark, 0, 0.19, 0.09, 0.105, 0.135, 0.115, 10)
  for (const s of sides) {
    ball(legNode(legs, false, s), dark, s * 0.075, 0.09, 0.055, 0.052, 0.095, 0.055, 10)
    ball(legNode(legs, false, s), dark, s * 0.078, 0.035, 0.095, 0.058, 0.038, 0.07, 10)
    ball(legNode(legs, true, s), dark, s * 0.09, 0.09, -0.15, 0.058, 0.095, 0.07, 10)
    ball(legNode(legs, true, s), dark, s * 0.092, 0.035, -0.115, 0.06, 0.038, 0.075, 10)
  }
  ball(head, rust, 0, 0.4, 0.09, 0.19, 0.17, 0.17, 14)
  ball(head, white, 0, 0.355, 0.195, 0.125, 0.095, 0.08, 12)
  for (const s of sides) {
    ball(head, white, s * 0.125, 0.385, 0.175, 0.085, 0.085, 0.07, 10)
    ball(head, white, s * 0.062, 0.505, 0.185, 0.032, 0.034, 0.035, 8)
    const ear = group(head, s * 0.13, 0.55, 0.06).setRotation(0, 0, -s * 0.25)
    ball(ear, rust, 0, 0, 0, 0.068, 0.068, 0.04, 10)
    ball(ear, white, 0, -0.005, 0.024, 0.045, 0.045, 0.03, 8)
    ball(ear, rustDark, 0, -0.008, 0.04, 0.024, 0.024, 0.02, 6)
  }
  ball(head, '#2f2320', 0, 0.39, 0.285, 0.035, 0.028, 0.025, 8)
  ball(head, '#4a2f2a', 0, 0.355, 0.275, 0.016, 0.008, 0.008, 6)
  animalEye(head, 0.082, 0.43, 0.235, 0.036)
}
// Hinges in model space (`at`) and how each kind moves.
//   stride  leg swing in degrees           lift   how far a swinging foot rises
//   bob     body bounce per step            lean   nose-down tilt at a run
//   waddle  body roll while walking         twist  body yaw per step
//   nod     head bob
//   rock    nose pitch of a hopping rabbit  reach  head thrust, for birds
//   sway    tail sway in degrees            wag    tail sways per stride
// A rabbit bounds: its front pair and hind pair move together, half a step
// apart. Everything else trots on diagonal pairs.
const RIGS = {
  rabbit: {
    build: rabbit,
    at: {
      body: [0, 0.21, -0.06],
      head: [0, 0.27, 0.02],
      legs: [
        [-0.085, 0.13, 0.08],
        [0.085, 0.13, 0.08],
        [-0.105, 0.2, -0.08],
        [0.105, 0.2, -0.08],
      ],
    },
    bound: true,
    stride: 34,
    lift: 0.034,
    bob: 0.055,
    rock: 10,
    nod: 6,
  },
  bird: {
    build: bird,
    at: {
      body: [0, 0.21, -0.02],
      head: [0, 0.3, 0.03],
      legs: [
        [-0.055, 0.095, 0.015],
        [0.055, 0.095, 0.015],
      ],
    },
    stride: 36,
    lift: 0.024,
    bob: 0.028,
    lean: 9,
    waddle: 9,
    twist: 9,
    nod: 10,
    reach: 0.02,
  },
  cat: {
    build: cat,
    at: {
      body: [0, 0.205, -0.075],
      head: [0, 0.27, 0.05],
      legs: [
        [-0.075, 0.16, 0.045],
        [0.075, 0.16, 0.045],
        [-0.09, 0.17, -0.15],
        [0.09, 0.17, -0.15],
      ],
      tail: [0, 0.15, -0.24],
    },
    stride: 34,
    lift: 0.03,
    bob: 0.034,
    lean: 6,
    waddle: 3.5,
    twist: 5,
    nod: 6,
    sway: 18,
    wag: 1,
  },
  dog: {
    build: dog,
    at: {
      body: [0, 0.245, -0.06],
      head: [0, 0.3, 0.06],
      legs: [
        [-0.085, 0.19, 0.055],
        [0.085, 0.19, 0.055],
        [-0.095, 0.2, -0.15],
        [0.095, 0.2, -0.15],
      ],
      tail: [0, 0.27, -0.25],
    },
    stride: 36,
    lift: 0.032,
    bob: 0.038,
    lean: 8,
    waddle: 4,
    twist: 6,
    nod: 7,
    sway: 24,
    wag: 1.7,
  },
  redpanda: {
    build: redpanda,
    at: {
      body: [0, 0.24, -0.04],
      head: [0, 0.29, 0.04],
      legs: [
        [-0.075, 0.17, 0.055],
        [0.075, 0.17, 0.055],
        [-0.09, 0.17, -0.15],
        [0.09, 0.17, -0.15],
      ],
      tail: [0, 0.15, -0.2],
    },
    stride: 32,
    lift: 0.03,
    bob: 0.034,
    lean: 5,
    waddle: 5,
    twist: 6,
    nod: 6,
    sway: 15,
    wag: 0.9,
  },
}
// One root entity per animal with every part as a child mesh hinged at its
// pivot. `tick` plays the stride from the distance the animal really covers,
// so wandering, fleeing and walking to a tea seat all move the legs. It
// returns the stride phase, which the contact sheet spaces its frames by.
export function animalRig(lib, parent, a, index = 0) {
  const g = { waddle: 0, twist: 0, lean: 0, rock: 0, reach: 0, sway: 0, wag: 1, ...(RIGS[a.kind] || RIGS.rabbit) }
  const at = g.at
  const parts = { body: group(), head: group(), legs: at.legs.map(() => group()), tail: at.tail ? group() : null }
  g.build(parts, a.look)
  const entity = parent.createChild('animal-' + a.id)
  const rel = (pivot, from) => [pivot[0] - from[0], pivot[1] - from[1], pivot[2] - from[2]]
  function mount(name, node, pivot, under) {
    if (!node.children.length) return null
    const part = lib.spawn(under, 'animal-' + a.id + ':' + name, (p) =>
      group(p, -pivot[0], -pivot[1], -pivot[2]).add(node),
    )
    part.transform.setPosition(...rel(pivot, under === entity ? [0, 0, 0] : at.body))
    return part
  }
  const body = mount('body', parts.body, at.body, entity)
  const head = mount('head', parts.head, at.head, body)
  const legs = parts.legs.map((node, i) => mount('leg' + i, node, at.legs[i], body))
  const tail = parts.tail && mount('tail', parts.tail, at.tail, body)
  const headAt = rel(at.head, at.body),
    legAt = at.legs.map((pivot) => rel(pivot, at.body))
  const seed = index * 1.7 + 0.4
  let phase = seed,
    gait = 0,
    sprint = 0,
    seen = false,
    lastX = 0,
    lastZ = 0
  function tick(a, time, dt) {
    const pace = animalKinds[a.kind]?.speed || 2
    // A jump across the map (taking a seat, coming back into view) is no stride.
    const moved = seen && dt > 0 ? Math.hypot(a.x - lastX, a.z - lastZ) : 0
    const v = moved < 1.5 ? Math.min(pace * 2.2, moved / (dt || 1)) : 0
    seen = true
    lastX = a.x
    lastZ = a.z
    const ease = (rate) => 1 - Math.exp(-rate * dt)
    gait += (smooth(0.12, 0.6, v) - gait) * ease(10)
    sprint += (smooth(1.25, 1.75, v / pace) - sprint) * ease(7)
    phase += dt * (12 + 10 * sprint) * (0.6 + 0.4 * Math.min(1.5, v / pace))
    const still = 1 - gait
    const joy = a.joy > 0 ? Math.abs(Math.sin(time * 12)) * Math.min(1, a.joy) : 0
    const pitch = g.bound ? g.rock * Math.sin(phase) * gait * (1 + 0.4 * sprint) : g.lean * sprint
    const bounce = 0.5 + 0.5 * Math.cos(g.bound ? phase : phase * 2)
    body.transform.setPosition(at.body[0], at.body[1] + g.bob * bounce * gait * (1 + 0.9 * sprint) + joy * 0.14, at.body[2])
    const turn = Math.sin(phase) * gait
    body.transform.setRotation(pitch, g.twist * turn, g.waddle * turn)
    body.transform.setScale(1, 1 + 0.016 * Math.sin(time * 2.5 + seed) * still, 1)
    head.transform.setPosition(headAt[0], headAt[1], headAt[2] + g.reach * Math.sin(phase * 2) * gait)
    head.transform.setRotation(
      g.nod * Math.cos(phase * 2) * gait - pitch * 0.4,
      5 * Math.sin(time * 0.7 + seed) * still - g.twist * 0.5 * turn,
      0,
    )
    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i]
      if (!leg) continue
      const hind = i >= 2
      const phi = phase + (g.bound ? (hind ? 0 : PI) : i === 0 || i === 3 ? 0 : PI)
      // The foot is in the air while it swings forward and planted while it
      // travels back under the body.
      const forward = Math.max(0, Math.cos(phi))
      leg.transform.setPosition(legAt[i][0], legAt[i][1] + forward * g.lift * gait * (1 + 0.6 * sprint), legAt[i][2])
      leg.transform.setRotation(
        -Math.sin(phi) * g.stride * gait * (1 + 0.35 * sprint) + (hind ? 1 : -1) * 18 * joy,
        0,
        0,
      )
    }
    if (tail) tail.transform.setRotation(0, g.sway * (Math.sin(phase * g.wag) * gait + 0.3 * Math.sin(time * 1.6 + seed) * still), 0)
    return phase
  }
  tick(a, 0, 0)
  return { entity, tick }
}

// ---------- display furniture ----------
const BOWL_PREVIEW = ['鲫鱼', '金鱼', '锦鲤']
const FRAME_PREVIEW = ['蓝闪蝶', '鲫鱼', '瓢虫', '凤蝶']
const VIVARIUM_PREVIEW = ['柠檬蝶', '独角仙', '蜜蜂']

function bowlModel(p, o, preview) {
  const wood = '#c98a55',
    woodDark = '#9b6039',
    woodLight = '#e0aa74',
    cream = '#fff4dc',
    trim = '#395e69',
    glass = '#cfeef2'
  // cabinet
  box(p, woodDark, 0, 0.06, 0, 1.72, 0.12, 0.86, 0.03)
  box(p, wood, 0, 0.32, 0, 1.78, 0.4, 0.9, 0.045)
  box(p, cream, 0, 0.535, 0, 1.86, 0.07, 0.97, 0.025)
  for (const s of sides) {
    box(p, woodLight, s * 0.43, 0.32, 0.455, 0.76, 0.31, 0.035, 0.02)
    box(p, '#cf9a63', s * 0.43, 0.32, 0.47, 0.58, 0.19, 0.018, 0.012)
    ball(p, '#f2d38a', s * 0.09, 0.33, 0.475, 0.028, 0.028, 0.02, 8)
  }
  for (const sx of sides)
    for (const sz of sides) box(p, woodDark, sx * 0.72, 0.03, sz * 0.32, 0.14, 0.06, 0.14, 0.03)
  // tank frame
  box(p, trim, 0, 0.59, 0, 1.8, 0.07, 0.94, 0.03)
  box(p, trim, 0, 1.3, 0.42, 1.78, 0.055, 0.055, 0.02)
  box(p, trim, 0, 1.3, -0.42, 1.78, 0.055, 0.055, 0.02)
  for (const s of sides) {
    box(p, trim, s * 0.86, 1.3, 0, 0.055, 0.055, 0.86, 0.02)
    box(p, trim, s * 0.86, 0.93, 0.42, 0.055, 0.67, 0.055, 0.02)
    box(p, trim, s * 0.86, 0.93, -0.42, 0.055, 0.67, 0.055, 0.02)
    box(p, glass, s * 0.848, 0.93, 0, 0.018, 0.62, 0.8, 0.01)
    box(p, '#d8f5f7', s * 0.745, 0.925, 0.432, 0.045, 0.56, 0.014, 0.006)
  }
  box(p, glass, 0, 0.93, -0.432, 1.7, 0.62, 0.018, 0.01)
  // water sits at the back; the front half stays clear for fish and decor
  box(p, '#5ecbd6', 0, 0.925, -0.25, 1.64, 0.57, 0.28, 0.03)
  box(p, '#8ce2e7', 0, 1.195, -0.25, 1.6, 0.045, 0.26, 0.02)
  // gravel bed
  box(p, '#e6cf9b', 0, 0.655, 0.15, 1.66, 0.07, 0.56, 0.025)
  for (let i = 0; i < 6; i++) {
    const x = -0.66 + i * 0.265
    ball(p, i % 2 ? '#c9ad7b' : '#f4e3bb', x, 0.678, 0.34 - (i % 2) * 0.05, 0.05, 0.026, 0.04, 6)
  }
  // plants and rocks at the sides/back, outside the fish swimming lane
  const plant = (x, z, h, c, leaf) => {
    rod(p, c, [x, 0.68, z], [x + 0.02, 0.68 + h, z], 0.022, 0.016, 6)
    for (let i = 0; i < 3; i++) {
      const y = 0.74 + (h * i) / 3.2
      ball(p, leaf, x + (i % 2 ? 0.05 : -0.05), y, z, 0.075, 0.032, 0.045, 7).rotation.z = i % 2 ? 0.5 : -0.5
    }
    ball(p, leaf, x + 0.02, 0.7 + h, z, 0.06, 0.085, 0.05, 8)
  }
  plant(-0.74, 0.02, 0.32, '#3f8a4a', '#6cb841')
  plant(-0.66, -0.04, 0.22, '#4f9a50', '#8fd05a')
  plant(0.74, 0.0, 0.34, '#3f8a4a', '#6cb841')
  plant(0.65, -0.05, 0.2, '#4f9a50', '#8fcf5a')
  plant(0.02, -0.03, 0.42, '#438e4c', '#74bd45')
  ball(p, '#b7a089', -0.48, 0.7, -0.01, 0.11, 0.075, 0.08, 8)
  ball(p, '#a48d78', 0.48, 0.695, -0.03, 0.08, 0.06, 0.06, 8)
  ball(p, '#e86146', -0.02, 0.74, -0.06, 0.055, 0.04, 0.04, 7)
  if (preview) {
    const fishSet = [
      ['鲫鱼', -0.3, 0.9, 0.27, 0, 0.4],
      ['金鱼', 0.29, 0.97, 0.29, PI, 0.42],
      ['锦鲤', 0.0, 0.83, 0.2, 0, 0.4],
    ]
    for (const [name, x, y, z, yaw, s] of fishSet) {
      const g = group(p, x, y, z).setRotation(0, yaw, 0).setScale(s)
      fishModel(g, name)
    }
  }
}

function emptySlot(board, x, y, z) {
  box(board, '#e9d6b4', x, y, z, 0.2, 0.12, 0.014, 0.01)
  box(board, '#c9a97a', x, y + 0.02, z + 0.01, 0.13, 0.018, 0.008, 0.004)
  box(board, '#c9a97a', x - 0.01, y - 0.015, z + 0.01, 0.1, 0.012, 0.008, 0.004)
  ball(board, '#d9a441', x + 0.075, y, z + 0.015, 0.016, 0.016, 0.01, 6)
}
function specimen(board, name, x, y) {
  const isFish = FISH.has(name),
    isBug = BUG.has(name)
  if (!isFish && !isBug) {
    emptySlot(board, x, y, 0.045)
    return
  }
  const probe = group()
  if (isFish) fishModel(probe, name)
  else bugModel(probe, name)
  const b = probe.computeBounds()
  const bw = b.max.x - b.min.x,
    bh = b.max.y - b.min.y,
    bz = b.max.z - b.min.z
  const cx = (b.min.x + b.max.x) / 2,
    cy = (b.min.y + b.max.y) / 2,
    cz = (b.min.z + b.max.z) / 2
  const w = isFish ? bh : bw,
    h = isFish ? bw : bz
  const s = Math.min((0.34 * 0.9) / w, (0.3 * 0.86) / h)
  const edge = group(board, x, y, 0.046)
  if (isFish) {
    const g = group(edge).setRotation(0, 0, turn).setScale(s, s, s * 0.34)
    g.add(probe.setPosition(-cx, -cy, -cz))
  } else {
    // Rotate the bug so its head points up (+y) and its back faces the viewer (+z).
    const g1 = group(edge).setRotation(0, 0, PI)
    const g2 = group(g1).setRotation(turn, 0, 0).setScale(s, s * 0.34, s)
    g2.add(probe.setPosition(-cx, -cy, -cz))
  }
  ball(edge, '#e2b24d', 0, 0.01, 0.03, 0.017, 0.017, 0.012, 6)
}
function frameModel(p, o, preview) {
  const wood = '#b98556',
    woodDark = '#8a5c3a',
    light = '#d9ab7a'
  // easel stand
  rod(p, woodDark, [0, 0.0, -0.26], [0, 0.86, -0.03], 0.035, 0.028)
  for (const s of sides) rod(p, wood, [s * 0.3, 0.0, 0.16], [s * 0.23, 0.84, -0.01], 0.033, 0.027)
  box(p, woodDark, 0, 0.34, 0.078, 0.63, 0.055, 0.05, 0.02)
  box(p, wood, 0, 0.405, 0.055, 0.72, 0.05, 0.09, 0.02)
  // tilted board
  const board = group(p, 0, 0.77, 0).setRotation(-0.13, 0, 0)
  box(board, woodDark, 0, 0, 0, 0.86, 0.76, 0.055, 0.025)
  box(board, '#fbf1dc', 0, 0, 0.02, 0.78, 0.68, 0.05, 0.015)
  box(board, light, 0, 0.375, 0.03, 0.8, 0.035, 0.03, 0.012)
  box(board, light, 0, -0.375, 0.03, 0.8, 0.035, 0.03, 0.012)
  ball(board, '#d9a441', 0, 0.39, 0.045, 0.028, 0.028, 0.02, 8)
  const show = Array.isArray(o.show) ? o.show : []
  for (let i = 0; i < 4; i++) {
    const x = (i % 2 ? 1 : -1) * 0.178,
      y = (i < 2 ? 1 : -1) * 0.162
    const entry = show[i]
    const name = (entry && (typeof entry === 'string' ? entry : entry.name)) || (preview ? FRAME_PREVIEW[i] : null)
    if (name) specimen(board, name, x, y)
    else emptySlot(board, x, y, 0.045)
  }
}

function vivariumModel(p, o, preview) {
  const wood = '#c98a55',
    woodDark = '#9b6039',
    brass = '#d9a441',
    glass = '#cfeaf2',
    leaf = '#5fae5a',
    leafDark = '#3f8a4a',
    leafLight = '#9ad67a',
    soil = '#7a5238'
  // low wooden base
  box(p, wood, 0, 0.075, 0, 0.9, 0.15, 0.9, 0.035)
  for (const sx of sides)
    for (const sz of sides) box(p, woodDark, sx * 0.36, 0.02, sz * 0.36, 0.12, 0.04, 0.12, 0.02)
  box(p, '#b0703f', 0, 0.152, 0, 0.86, 0.03, 0.86, 0.015)
  // glass box frame
  for (const sx of sides)
    for (const sz of sides) box(p, brass, sx * 0.405, 0.55, sz * 0.405, 0.04, 0.76, 0.04, 0.012)
  for (const y of [0.185, 0.935]) {
    box(p, brass, 0, y, 0.405, 0.83, 0.04, 0.04, 0.012)
    box(p, brass, 0, y, -0.405, 0.83, 0.04, 0.04, 0.012)
    for (const s of sides) box(p, brass, s * 0.405, y, 0, 0.04, 0.04, 0.83, 0.012)
  }
  box(p, glass, 0, 0.56, -0.395, 0.78, 0.72, 0.016, 0.008)
  for (const s of sides) box(p, glass, s * 0.395, 0.56, 0, 0.016, 0.72, 0.76, 0.008)
  box(p, '#e2f6f8', 0, 0.69, 0.412, 0.035, 0.36, 0.012, 0.006)
  for (const s of sides) box(p, '#e2f6f8', s * 0.37, 0.67, 0.416, 0.03, 0.3, 0.012, 0.006)
  // soil floor whose top is y = 0.42
  box(p, soil, 0, 0.3, 0, 0.76, 0.24, 0.76, 0.02)
  box(p, '#8a6042', 0, 0.405, 0, 0.74, 0.03, 0.74, 0.015)
  // moss and plants around the edges / back
  for (const [x, z, s, c] of [
    [-0.27, -0.26, 0.1, leafDark],
    [0.27, -0.23, 0.085, leaf],
    [-0.27, 0.2, 0.075, leaf],
    [0.26, 0.25, 0.08, leafLight],
    [0.02, 0.29, 0.07, leafDark],
    [-0.1, -0.31, 0.075, leaf],
  ])
    ball(p, c, x, 0.42, z, s, 0.022, s, 8)
  // twig and little plants at the back
  rod(p, '#8a5c3a', [-0.26, 0.42, -0.26], [-0.08, 0.62, -0.3], 0.022, 0.014, 6)
  rod(p, '#8a5c3a', [-0.08, 0.62, -0.3], [0.14, 0.7, -0.31], 0.014, 0.009, 6)
  for (const [x, y, z] of [
    [-0.17, 0.55, -0.28],
    [0.02, 0.67, -0.31],
    [0.12, 0.7, -0.3],
  ])
    ball(p, leafLight, x, y, z, 0.06, 0.028, 0.045, 7).rotation.z = x * 2.3
  const tuft = (x, z, h, c, lc) => {
    rod(p, c, [x, 0.42, z], [x + 0.02, 0.42 + h, z], 0.018, 0.012, 6)
    for (let i = 0; i < 3; i++)
      ball(p, lc, x + (i % 2 ? 0.045 : -0.04), 0.48 + (h * i) / 3.2, z + 0.01, 0.06, 0.028, 0.04, 7).rotation.z =
        i % 2 ? 0.5 : -0.5
    ball(p, lc, x + 0.02, 0.44 + h, z, 0.05, 0.07, 0.045, 8)
  }
  tuft(-0.28, -0.2, 0.2, leafDark, leaf)
  tuft(0.28, -0.25, 0.24, leafDark, leafLight)
  tuft(0.29, 0.08, 0.13, leafDark, leaf)
  ball(p, '#b9a088', 0.2, 0.435, 0.28, 0.055, 0.035, 0.045, 7)
  ball(p, '#e8dcc2', -0.22, 0.43, 0.26, 0.04, 0.026, 0.035, 6)
  // tiny mushroom at back-left
  cyl(p, '#fff6e6', -0.18, 0.45, 0.28, 0.016, 0.06, 0.013, 6)
  ball(p, '#e86146', -0.18, 0.485, 0.28, 0.045, 0.028, 0.045, 8)
  if (preview) {
    const g1 = group(p, -0.13, 0.67, 0.05).setRotation(0, 0.6, 0).setScale(0.6)
    bugModel(g1, '柠檬蝶')
    const g2 = group(p, 0.03, 0.42, 0.19).setRotation(0, -0.75, 0).setScale(0.68)
    bugModel(g2, '独角仙')
    const g3 = group(p, 0.11, 0.64, 0.08).setRotation(0, 2.2, 0).setScale(0.76)
    bugModel(g3, '蜜蜂')
  }
}

export function displayModel(p, o, preview = false) {
  if (!o) return
  if (o.id === 'bowl') bowlModel(p, o, preview)
  else if (o.id === 'frame') frameModel(p, o, preview)
  else if (o.id === 'vivarium') vivariumModel(p, o, preview)
}

export function displayMovers(lib, entity, o) {
  if (!o || o.id === 'frame') return undefined
  const list = (Array.isArray(o.show) ? o.show : [])
    .map((e) => (typeof e === 'string' ? e : e && e.name))
    .filter(Boolean)
  if (!list.length) return undefined
  if (o.id === 'bowl') {
    const rowPhase = [1.5, 4.0, 3.6],
      rowSpeed = [0.66, 0.82, 0.58]
    const actors = list.map((name, i) => {
      const e = lib.spawn(entity, 'fish-' + name, (p) => fishModel(p, name))
      const row = i % 3,
        pair = Math.floor(i / 3)
      return {
        e,
        scale: 0.31 + row * 0.02,
        x0: (pair % 2 ? 0.11 : -0.11) + (row - 1) * 0.02,
        amp: 0.2 + (row % 2) * 0.025,
        y: 0.78 + row * 0.1,
        z: 0.21 + row * 0.03,
        speed: rowSpeed[row] + (pair % 2) * 0.04,
        phase: rowPhase[row] + (pair % 2) * 0.28,
        bob: i * 0.7,
      }
    })
    const tick = (time) => {
      for (const a of actors) {
        const ang = time * a.speed + a.phase
        const v = Math.cos(ang)
        const turnT = Math.max(0, Math.min(1, (v / 0.18 + 1) / 2))
        const yaw = (1 - turnT) * 180
        a.e.transform.setPosition(a.x0 + Math.sin(ang) * a.amp, a.y + Math.sin(time * 1.6 + a.bob) * 0.016, a.z)
        a.e.transform.setRotation(0, yaw, 0)
        a.e.transform.setScale(a.scale, a.scale, a.scale)
      }
    }
    tick(0)
    return tick
  }
  if (o.id === 'vivarium') {
    const fliers = list.filter((name) => !CRAWLERS.has(name)).length
    let fi = 0,
      ci = 0
    const actors = list.map((name) => {
      const e = lib.spawn(entity, 'bug-' + name, (p) => bugModel(p, name))
      if (CRAWLERS.has(name)) {
        const big = name === '独角仙',
          idx = ci++
        return {
          e,
          crawler: true,
          scale: big ? 0.66 : 0.85,
          rx: big ? 0.11 : 0.15,
          rz: big ? 0.1 : 0.13,
          cx: ((idx % 3) - 1) * 0.03,
          cz: idx % 2 ? 0.05 : -0.03,
          speed: big ? 0.42 : 0.58,
          phase: idx * Math.PI + 0.6,
        }
      }
      const idx = fi++
      const scale = name === '蜻蜓' ? 0.46 : name === '蜜蜂' ? 0.64 : name === '萤火虫' ? 0.72 : 0.52
      const radius = name === '蜻蜓' ? 0.12 : name === '蜜蜂' ? 0.15 : name === '萤火虫' ? 0.15 : 0.15
      return {
        e,
        crawler: false,
        scale,
        radius,
        cx: idx % 2 ? 0.02 : -0.02,
        cz: idx % 3 === 0 ? -0.02 : 0.02,
        y: 0.54 + (idx % 3) * 0.07,
        speed: 1.02 + (idx % 3) * 0.08,
        phase: (idx * Math.PI * 2) / Math.max(1, fliers),
        bob: idx * 0.9,
        flap: 12 + idx * 1.6,
      }
    })
    const tick = (time) => {
      for (const a of actors) {
        if (a.crawler) {
          const ang = time * a.speed + a.phase
          const vx = -Math.sin(ang) * a.rx * a.speed
          const vz = Math.cos(ang) * a.rz * a.speed
          const yaw = (Math.atan2(vx, vz) * 180) / PI
          a.e.transform.setPosition(a.cx + Math.cos(ang) * a.rx, 0.42, a.cz + Math.sin(ang) * a.rz)
          a.e.transform.setRotation(0, yaw, 0)
          a.e.transform.setScale(a.scale, a.scale, a.scale)
        } else {
          const ang = time * a.speed + a.phase
          const vx = -Math.sin(ang) * a.radius * a.speed
          const vz = Math.cos(ang) * a.radius * a.speed
          const yaw = (Math.atan2(vx, vz) * 180) / PI
          const k = 0.72 + 0.28 * Math.sin(time * a.flap + a.phase)
          a.e.transform.setPosition(a.cx + Math.cos(ang) * a.radius, a.y + Math.sin(time * 2.1 + a.bob) * 0.035, a.cz + Math.sin(ang) * a.radius)
          a.e.transform.setRotation(0, yaw, 0)
          a.e.transform.setScale(a.scale * k, a.scale, a.scale)
        }
      }
    }
    tick(0)
    return tick
  }
  return undefined
}
