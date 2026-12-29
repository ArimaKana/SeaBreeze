<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { RotateCw } from 'lucide-vue-next'
import { startTour } from '../scene/tour.js'
import titleLogo from '../assets/title-logo.webp'
const props = defineProps({ world: Object, look: Object, busy: Boolean })
const emit = defineEmits(['start', 'fail'])
// [top, width, seconds to cross, how far along it starts]
const clouds = [
  [4, 25, 150, 0.12],
  [20, 14, 210, 0.36],
  [2, 17, 180, 0.58],
  [24, 20, 165, 0.8],
]
const canvas = ref(),
  sky = ref(),
  still = ref(),
  frozen = ref(false)
let tour,
  gone = false
function keydown(e) {
  if (!props.busy && !e.repeat && ['Enter', 'NumpadEnter', 'Space'].includes(e.code)) emit('start')
}
// Let the title paint first: building the island holds the main thread.
const painted = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
onMounted(async () => {
  window.addEventListener('keydown', keydown)
  await painted()
  if (gone) return
  try {
    const started = await startTour(canvas.value, sky.value, props.world, props.look)
    if (gone) started.dispose()
    else tour = started
  } catch (e) {
    emit('fail', e)
  }
})
function leave() {
  gone = true
  if (!tour) return
  tour.freeze(still.value)
  frozen.value = true
  tour = null
}
watch(
  () => props.busy,
  (busy) => busy && leave(),
)
onBeforeUnmount(() => {
  window.removeEventListener('keydown', keydown)
  gone = true
  tour?.dispose()
})
</script>
<template>
  <main class="start-page" @click="!busy && emit('start')">
    <svg
      v-for="[top, width, seconds, along] in clouds"
      :key="top"
      class="cloud"
      viewBox="-2 -2 284 92"
      aria-hidden="true"
      :style="{
        top: top + '%',
        width: width + '%',
        animationDuration: seconds + 's',
        animationDelay: -seconds * along + 's',
      }"
    >
      <path d="M0 66Q4 42 37 46Q51 9 92 25C118 -17 174 -3 185 25Q222 14 230 46Q272 42 278 65Q162 73 0 66" />
      <path d="M40 82Q78 75 132 80T220 80Q217 87 104 85Z" opacity=".7" />
    </svg>
    <canvas ref="sky" class="stars" aria-hidden="true"></canvas>
    <canvas v-show="!frozen" ref="canvas" class="island" aria-hidden="true"></canvas>
    <canvas v-show="frozen" ref="still" class="island" aria-hidden="true"></canvas>
    <h1 aria-label="海风小镇">
      <img :src="titleLogo" alt="" width="1224" height="1024" decoding="sync" fetchpriority="high" draggable="false" />
    </h1>
    <div class="prompt" :class="{ busy }">
      <!-- A click anywhere on the page starts the game, this one included. -->
      <button :disabled="busy"><RotateCw v-if="busy" class="spin" />{{ busy ? '正在上岛…' : '点击开始' }}</button>
    </div>
  </main>
</template>
<style scoped>
.start-page {
  position: absolute;
  inset: 0;
  z-index: 900;
  overflow: hidden;
  cursor: pointer;
  background:
    linear-gradient(rgba(255, 133, 112, var(--sunset, 0)), rgba(255, 210, 144, var(--sunset, 0))),
    linear-gradient(#67c5fa, #c4f3fc 38%, #e0f9fa 55%);
}
.start-page.title-leave-active {
  pointer-events: none;
  transition: opacity 0.6s;
}
.start-page.title-leave-to {
  opacity: 0;
}
.cloud {
  position: absolute;
  left: 0;
  fill: #fffdf5;
  opacity: 0.86;
  animation: drift linear infinite;
}
@keyframes drift {
  from {
    transform: translateX(-30vw);
  }
  to {
    transform: translateX(104vw);
  }
}
.island,
.stars {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
/* The stars are drawn for the game's higher horizon, so spread them down. */
.stars {
  opacity: 0;
  transform: scale(1.5);
  transform-origin: 50% 0;
}
h1 {
  position: absolute;
  top: 13%;
  left: max(4.5vw, env(safe-area-inset-left));
  width: min(35vw, 64vh);
  margin: 0;
  animation: pop-in 0.5s ease-out;
}
h1 img {
  display: block;
  width: 100%;
  height: auto;
  user-select: none;
  pointer-events: none;
  filter: drop-shadow(0 10px 20px rgba(13, 77, 48, 0.2));
}
.prompt {
  position: absolute;
  left: 0;
  right: 0;
  bottom: max(8.5%, env(safe-area-inset-bottom));
  display: grid;
  justify-items: center;
  font-size: clamp(15px, min(1.9vw, 4vh), 36px);
  animation: breathe 2.4s ease-in-out infinite;
}
.prompt.busy {
  animation: none;
}
@keyframes breathe {
  50% {
    transform: scale(1.05);
  }
}
.prompt button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.45em;
  min-width: 10em;
  padding: 0.56em 1.6em 0.62em;
  border: 0.15em solid #fffdf0;
  border-radius: 3em;
  background: linear-gradient(#ffe277, #ffc83f);
  box-shadow:
    0 0.24em 0 #d98f26,
    0 0.5em 1.1em #2f5a2c66;
  color: #6b3f1d;
  font-weight: 1000;
  letter-spacing: 0.12em;
  white-space: nowrap;
}
.prompt button:disabled {
  opacity: 1;
}
.prompt svg {
  width: 1.15em;
  height: 1.15em;
  stroke-width: 3;
}
@media (prefers-reduced-motion: reduce) {
  .cloud {
    animation-play-state: paused;
  }
  .prompt {
    animation: none;
  }
}
</style>
