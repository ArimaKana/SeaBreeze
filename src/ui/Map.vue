<script setup>
import { watchEffect, ref } from 'vue'
import { ground } from '../game/world.js'
import { floors, isTree, isFacility, isTrack, isCoaster, size, clamp } from '../game/catalog.js'
import { trackEnds, trackPoint } from '../game/tram.js'
import { coastZ, outerBeachTopZ, riverCenter, riverHalfWidth, townLayout } from '../game/town.js'
import { seasonColors } from '../scene/seasons.js'
const props = defineProps({ game: Object, large: Boolean })
const emit = defineEmits(['goto'])
const canvas = ref()
watchEffect(() => {
  if (!canvas.value) return
  const { s, ui } = props.game
  const a = s.island
  const colors = seasonColors[ui.season]
  const terrain = { grass: colors.grass[3], water: '#64cbd9', dirt: '#f7d58c' }
  void ui.mapRevision
  void ui.visitorRevision
  const c = canvas.value.getContext('2d')
  c.setTransform(10, 0, 0, 10, 40, 40)

  // 1. Surrounding seaside town land (north, west, east) instead of a square island.
  c.fillStyle = colors.grass[2]
  c.fillRect(-4, -4, 58, 58)

  // Outer town sandy shoreline continuing smoothly west and east.
  c.beginPath()
  c.moveTo(-4, 54)
  for (let x = -4; x <= 54; x += 0.5) c.lineTo(x, outerBeachTopZ(x - 0.5) + 0.5)
  c.lineTo(54, 54)
  c.closePath()
  c.fillStyle = floors.sand[1]
  c.fill()

  // Outer coastal town boulevards & lanes visible around the perimeter.
  c.fillStyle = '#c4ccc6'
  c.fillRect(-4, -4, 58, 1.8)
  c.fillRect(17.9, -4, 2.2, 4.1)
  c.fillRect(-4, 24.1, 4.1, 2.2)
  c.fillRect(49.9, 22.3, 4.1, 2.2)

  // Northern river continuation & stone arch bridge.
  c.beginPath()
  for (let z = -4.5; z <= 0.4; z += 0.4) {
    const cx = riverCenter(z) + 0.5,
      hw = riverHalfWidth(z)
    if (z === -4.5) c.moveTo(cx - hw, z + 0.5)
    else c.lineTo(cx - hw, z + 0.5)
  }
  for (let z = 0.4; z >= -4.5; z -= 0.4) {
    const cx = riverCenter(z) + 0.5,
      hw = riverHalfWidth(z)
    c.lineTo(cx + hw, z + 0.5)
  }
  c.closePath()
  c.fillStyle = '#64cbd9'
  c.fill()
  c.fillStyle = '#d3d7cf'
  c.fillRect(riverCenter(-3.5) - 2.2, -4, 5.4, 1.9)

  // Outer neighborhood rooftops visible inside the map frame.
  for (const b of townLayout().buildings) {
    if (b.x < -5 || b.x > 55 || b.z < -5 || b.z > 55) continue
    c.fillStyle = b.roof || '#df5940'
    c.fillRect(b.x - 1.1, b.z - 0.9, 2.4, 2.0)
  }

  // Southern coastal bay with shallow turquoise shorefoam.
  const drawBay = (offset, color) => {
    c.beginPath()
    c.moveTo(-4, 54)
    for (let x = -4; x <= 54; x += 0.5) c.lineTo(x, coastZ(x - 0.5) + 0.5 + offset)
    c.lineTo(54, 54)
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  drawBay(-0.55, '#b1eee2')
  drawBay(0.1, '#65c9d3')

  // Gently soften the outer coastal town so the 50x50 buildable district pops clearly.
  c.fillStyle = 'rgba(255,252,240,0.22)'
  c.fillRect(-4, -4, 58, 4)
  c.fillRect(-4, 0, 4, 50)
  c.fillRect(50, 0, 4, 50)

  // 2. Playable & buildable 50x50 town district.
  c.save()
  c.beginPath()
  c.rect(0, 0, 50, 50)
  c.clip()
  for (let x = 0; x < 50; x++)
    for (let z = 0; z < 50; z++) {
      const id = ground(a, x, z)
      c.fillStyle = terrain[id] || floors[id][1]
      c.fillRect(x, z, 1.017, 1.017)
      const level = a.heights[z * a.w + x]
      if (level) {
        c.fillStyle = level > 0 ? 'rgba(33,113,65,' + level * 0.17 + ')' : '#69412644'
        c.fillRect(x, z, 1, 1)
        if (level > (a.heights[(z + 1) * a.w + x] || 0)) {
          c.fillStyle = '#ac784b'
          c.fillRect(x, z + 0.65, 1, 0.35)
        }
      }
    }
  for (const o of Object.values(a.items)) {
    if (isTree(o)) {
      c.fillStyle = colors[o.id][0]
      c.beginPath()
      c.arc(o.x + 0.5, o.z + 0.5, props.large ? 0.77 : 1, 0, 7)
      c.fill()
    } else if (o.id === 'bridge') {
      c.fillStyle = '#ba774a'
      c.fillRect(o.x, o.z, 1, 1)
    } else if (isFacility(o)) {
      const [w, h] = size(o.id, o.rot || 0)
      c.fillStyle = '#f07c64cc'
      c.fillRect(o.x + 0.08, o.z + 0.08, w - 0.16, h - 0.16)
    } else if (props.large && !isTrack(o) && !isCoaster(o)) {
      const [w, h] = size(o.id, o.rot || 0)
      c.fillStyle = '#62794177'
      c.fillRect(o.x + 0.12, o.z + 0.12, w - 0.24, h - 0.24)
    }
  }
  const { nodes, byStop } = props.game.trams
  if (nodes.size) {
    c.beginPath()
    for (const n of nodes.values()) {
      const ends = trackEnds(n.mask)
      for (let i = 0; i <= 4; i++) {
        const pt = trackPoint(ends, i / 4)
        const x = n.x + 0.5 + pt.x, z = n.z + 0.5 + pt.z
        if (!i) c.moveTo(x, z)
        else c.lineTo(x, z)
      }
    }
    c.lineCap = 'round'
    c.strokeStyle = '#fff6d8'
    c.lineWidth = props.large ? 0.92 : 1.4
    c.stroke()
    c.strokeStyle = '#087569'
    c.lineWidth = props.large ? 0.51 : 0.84
    c.stroke()
    for (const [k, n] of nodes) {
      if (!n.stop) continue
      c.beginPath()
      c.arc(n.x + 0.5, n.z + 0.5, props.large ? 0.74 : 1.05, 0, Math.PI * 2)
      c.fillStyle = '#fffcef'
      c.fill()
      c.lineWidth = props.large ? 0.4 : 0.6
      c.strokeStyle = byStop.has(k) ? '#087569' : '#e26930'
      c.stroke()
    }
  }
  for (const { points, sections } of props.game.coaster.routes.values()) {
    c.beginPath()
    for (const p of points) c.lineTo(p.x + 0.5, p.z + 0.5)
    c.closePath()
    c.strokeStyle = '#fff6d8'
    c.lineWidth = props.large ? 0.93 : 1.42
    c.stroke()
    c.strokeStyle = '#d94b37'
    c.lineWidth = props.large ? 0.54 : 0.87
    c.stroke()
    c.beginPath()
    c.arc(sections[0].x + 0.5, sections[0].z + 0.5, props.large ? 0.82 : 1.12, 0, Math.PI * 2)
    c.fillStyle = '#ffda58'
    c.fill()
    c.lineWidth = 0.32
    c.stroke()
  }
  if (props.large)
    for (const p of props.game.journal.spots()) {
      c.beginPath()
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.79 : 1.63,
          angle = (i * Math.PI) / 5
        c.lineTo(p.x + 0.5 + Math.sin(angle) * r, p.z + 0.5 - Math.cos(angle) * r)
      }
      c.closePath()
      c.strokeStyle = '#975225'
      c.lineWidth = 0.51
      c.lineJoin = 'round'
      c.stroke()
      c.fillStyle = '#ffdf55'
      c.fill()
    }
  if (props.large && props.game.visitors?.length) {
    for (const v of props.game.visitors) {
      if (v.state === 'leaving') continue
      c.beginPath()
      c.arc(v.x + 0.5, v.z + 0.5, 1.05, 0, Math.PI * 2)
      c.fillStyle = '#47b5e8'
      c.fill()
      c.strokeStyle = '#fffdf5'
      c.lineWidth = 0.42
      c.stroke()
    }
  }
  c.restore()

  // 3. Crisp dashed boundary line marking the air wall along North, West, and East land borders.
  c.save()
  c.beginPath()
  c.moveTo(0, 50)
  c.lineTo(0, 0)
  c.lineTo(50, 0)
  c.lineTo(50, 50)
  c.strokeStyle = 'rgba(116,80,46,0.58)'
  c.lineWidth = props.large ? 0.65 : 0.9
  c.setLineDash([1.6, 1.2])
  c.stroke()
  c.strokeStyle = 'rgba(255,250,224,0.92)'
  c.lineWidth = props.large ? 0.36 : 0.5
  c.stroke()
  c.restore()
})
function point(e) {
  const rect = canvas.value.getBoundingClientRect()
  const coord = (v) => clamp(Math.floor(v * 58 - 4), 0, 49)
  emit('goto', { x: coord((e.clientX - rect.x) / rect.width), z: coord((e.clientY - rect.y) / rect.height) })
}
const pos = (o) => ({ left: ((o.x + 4.5) / 58) * 100 + '%', top: ((o.z + 4.5) / 58) * 100 + '%' })
</script>
<template>
  <div class="map" :class="{ large }" @click="point">
    <canvas ref="canvas" width="580" height="580" />
    <template v-if="large">
      <svg
        v-for="p in game.journal.shells()"
        :key="p.x + ',' + p.z"
        class="shell"
        viewBox="0 0 24 24"
        :style="pos(p)"
        aria-label="珍珠贝壳"
      >
        <path
          d="M9 21 2 12Q0 7 5 7Q5 3 9 4Q12 0 15 4Q19 3 19 7Q24 7 22 12L15 21Z"
          fill="#ff97a6" stroke="#ae4960" stroke-width="1.8" stroke-linejoin="round"
        />
        <path d="M6 9 10 16M12 6V16M18 9 14 16" fill="none" stroke="#ffe4d3" stroke-width="1.6" stroke-linecap="round" />
        <circle cx="12" cy="16" r="3.5" fill="#fffdf5" />
      </svg>
    </template>
    <svg class="house" viewBox="0 0 21 19" :style="pos(game.s.house)">
      <path d="M3 8V18H18V8L10.5 2Z" fill="#fff6c9" stroke="#916544" stroke-width="1.8" />
      <path d="M9 12H13V18H9Z" fill="#a16849" />
      <path d="M1 9L10.5 1L20 9" fill="none" stroke="#cb6245" stroke-width="3.4" />
    </svg>
    <div class="pin" :style="pos(game.ui.mode === 'build' ? game.ui.pan : game.ui.pos)"></div>
  </div>
</template>
<style scoped>
.map {
  position: relative;
  cursor: pointer;
  width: 100%;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 24%;
  background: #65c9d3;
}
.map.large {
  width: min(58vh, 48vw, 440px);
  border-radius: 10%;
  border: 5px solid #f2e8cd;
  margin: auto;
  cursor: crosshair;
}
.map canvas {
  width: 100%;
  height: 100%;
  display: block;
}
.shell {
  position: absolute;
  width: 5.5%;
  transform: translate(-50%, -50%);
  pointer-events: none;
}
.house,
.pin {
  position: absolute;
  width: 11%;
  transform: translate(-50%, -60%);
  pointer-events: none;
}
.pin {
  border-radius: 55% 55% 5% 55%;
  background: #ff7050;
  border: 2px solid #fff;
  box-shadow: -1px 1px 3px #6d401c55;
  aspect-ratio: 1;
  transform: translate(-50%, -113%) rotate(45deg);
  width: 12%;
  display: grid;
  place-items: center;
}
.pin::before {
  content: '';
  width: 36%;
  height: 36%;
  border-radius: 50%;
  background: #fffef2;
}
.large .pin {
  width: 6%;
}
.large .house {
  width: 6%;
}
</style>
