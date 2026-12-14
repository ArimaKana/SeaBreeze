<script setup>
import { watchEffect, ref } from 'vue'
import { ground } from '../game/world.js'
import { floors, isTree, clamp } from '../game/catalog.js'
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
  const c = canvas.value.getContext('2d')
  c.setTransform(10, 0, 0, 10, 40, 40)
  c.fillStyle = '#65c9d3'
  c.fillRect(-4, -4, 58, 58)
  c.beginPath()
  c.roundRect(-0.64, -0.64, 51.28, 51.28, 5)
  c.fillStyle = '#b1eee2'
  c.fill()
  c.save()
  c.beginPath()
  c.roundRect(0, 0, 50, 50, 4.6)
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
    } else if (props.large) {
      c.fillStyle = '#62794177'
      c.fillRect(o.x + 0.12, o.z + 0.12, 0.76, 0.76)
    }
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
