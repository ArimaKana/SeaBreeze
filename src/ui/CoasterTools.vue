<script setup>
import { computed } from 'vue'
import {
  ArrowDown, ArrowUp, Check, ChevronLeft, ChevronRight, CircleDashed,
  Flag, Gauge, PencilLine, RollerCoaster, RotateCcw, RotateCw, Route, X, Zap,
} from 'lucide-vue-next'
import { DRIVES, MAX_LIFT, STUNTS } from '../game/coaster.js'

const { game } = defineProps({ game: Object })
const { ui, coaster } = game
const draft = computed(() => ui.coaster)
const track = computed(() => draft.value?.course)
const count = computed(() => draft.value?.path.length || 0)
const index = computed(() => draft.value?.selected)
const segment = computed(() => draft.value?.path[index.value])
const ceiling = computed(() => Math.min(MAX_LIFT, index.value, count.value - index.value))
const icons = { normal: Route, boost: Zap, brake: Gauge, left: RotateCcw, right: RotateCw, loop: RollerCoaster }
const feature = computed(() => track.value?.sections[index.value]?.feature)
const hint = computed(() => {
  void ui.revision
  if (feature.value) return STUNTS[feature.value].label + ' · 再点一次可移除特技'
  if (track.value) return index.value ? '点轨道或曲线选段 · 翻滚需 3 格直轨，回环需 5 格' : '起点为车站 · 固定在地面'
  if (!count.value) return coaster.routes.size ? '点空地画新线路，或点已有轨道修改' : '点同层空地设车站，依次点转角或用鼠标拖画'
  return '再点转角续画 · 点起点或按「闭环」连回车站'
})
const profile = computed(() => track.value.sections.flatMap(({ samples }, i) =>
  samples.map((p, j) => [(i + j / (samples.length - 1)) / count.value * 100, 32 - p.y * 5.2])))
const marker = computed(() => {
  const { samples } = track.value.sections[index.value]
  return { x: (index.value + 0.5) / count.value * 100, y: 32 - samples[samples.length >> 1].y * 5.2 }
})
function choose(e) {
  const r = e.currentTarget.getBoundingClientRect()
  coaster.select(Math.floor((e.clientX - r.left) / r.width * count.value))
}
</script>

<template>
  <div class="build-info">
    <p>
      {{ track ? '② 调整分段' : '① 地面画线' }}
      <span>{{ hint }}</span>
    </p>
    <button v-if="track" class="pill" @click="coaster.redraw()">
      <PencilLine />{{ draft.editing ? '重画路线' : '返回画线' }}
    </button>
    <button v-if="draft" class="pill" @click="coaster.discard()"><X />放弃草稿</button>
  </div>
  <div v-if="!track" class="coaster-tools draw line">
    <div class="route-ticket line">
      <RollerCoaster />
      <div aria-live="polite">
        <b>{{ count ? '已画 ' + count + ' 格' : '规划过山车' }}</b>
        <div>至少围 4 格 · 翻滚留 3 格直轨，回环留 5 格直轨</div>
      </div>
    </div>
    <button class="pill primary" :disabled="count < 3" @click="coaster.close()"><CircleDashed />闭环</button>
  </div>
  <div v-else class="coaster-tools line">
    <div class="line segments">
      <button class="pill" aria-label="上一段" @click="coaster.select(index - 1)"><ChevronLeft /></button>
      <div class="coaster-profile">
        <button aria-label="选择轨道分段" @click="choose">
          <svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">
            <polygon :points="[...profile, [100, 30], [100, 34], [0, 34]].join(' ')" fill="#bde9cd" />
            <polyline :points="[...profile, [100, 30]].join(' ')" stroke="#158973" stroke-width="2" fill="none" />
            <line :x1="marker.x" :x2="marker.x" y1="0" y2="34" stroke="#e65836" stroke-width="1.5" />
          </svg>
          <i :style="{ left: marker.x + '%', top: marker.y / 34 * 100 + '%' }"></i>
        </button>
        <b>{{ index ? '第 ' + (index + 1) + ' / ' + count + ' 段' : '起点站' }}</b>
      </div>
      <button class="pill" aria-label="下一段" @click="coaster.select(index + 1)"><ChevronRight /></button>
    </div>
    <div class="line lift">
      <button class="pill" aria-label="降低轨道" :disabled="!segment.lift" @click="coaster.adjust(-1)"><ArrowDown /></button>
      <b aria-live="polite">{{ segment.lift }} 级</b>
      <button class="pill" aria-label="抬高轨道" :disabled="segment.lift >= ceiling" @click="coaster.adjust(1)"><ArrowUp /></button>
    </div>
    <div class="drives">
      <button v-for="(label, id) in DRIVES" :key="id" class="pill"
        :class="{ primary: segment.drive === id }" :disabled="!index"
        :aria-pressed="segment.drive === id" @click="coaster.adjust(0, id)">
        <component :is="icons[id]" />{{ label }}
      </button>
      <button v-for="({ label, width }, id) in STUNTS" :key="id" class="pill"
        :class="{ primary: feature === id }" :disabled="!index"
        :title="feature === id ? '移除特技' : '需要连续 ' + width + ' 格直轨'"
        :aria-pressed="feature === id" @click="coaster.stunt(feature === id ? '' : id)">
        <component :is="icons[id]" />{{ label }}
      </button>
    </div>
    <button class="pill" @click="coaster.commit()"><Check />{{ draft.editing ? '保存修改' : '铺设轨道' }}</button>
    <button class="pill primary" @click="game.finish(true)"><Flag />建好乘坐</button>
  </div>
</template>

<style scoped>
.coaster-tools {
  gap: 0.8em;
  justify-content: center;
  margin: 0.75em auto 0.18em;
  white-space: nowrap;
}
.coaster-tools .pill {
  padding: 0.64em 0.78em;
  gap: 0.3em;
}
.coaster-tools .pill:not(.primary) {
  background: #f6ebd0;
}
.draw { gap: 1.3em }
.draw .pill { padding-inline: 1.3em }
.route-ticket {
  background: #dff3df;
  color: #276354;
  padding: 0.53em 1.6em 0.53em 0.9em;
  border-radius: 1.3em;
  font-size: 0.95em;
  line-height: 1.58;
  gap: 1em;
}
.route-ticket > svg {
  color: #128a72;
  width: 3.7em;
  height: 3em;
  border-right: 0.16em dashed #a4c9ad;
  padding-right: 0.74em;
}
.route-ticket b { font-size: 1.12em }
.segments { gap: 0.28em }
.drives {
  display: grid;
  grid-template-columns: repeat(3, auto);
  gap: 0.49em 0.4em;
}
.drives .pill { padding: 0.48em 0.8em }
.drives .pill.primary:nth-child(n+4) { background: #e97635; box-shadow: 0 0.2em 0 #ba542a }
.segments .pill, .lift .pill { padding: 0.52em }
.coaster-profile { text-align: center; color: #227e6e; font-size: 0.9em }
.coaster-profile button {
  position: relative;
  display: block;
  width: 9.4em;
  height: 3.1em;
  margin: 0 0.43em 0.16em;
  background: #e8f4df;
  border-radius: 0.58em;
}
.coaster-profile svg { width: 100%; height: 100% }
.coaster-profile i {
  position: absolute;
  transform: translate(-50%, -50%);
  background: #ec633e;
  border: 0.13em solid white;
  border-radius: 50%;
  width: 0.82em;
  height: 0.82em;
  pointer-events: none;
}
@media (max-width: 900px), (max-aspect-ratio: 3/2) {
  .coaster-tools { gap: 0.52em }
  .drives svg { display: none }
  .coaster-profile button { width: 7em }
}
@media (max-width: 700px) {
  .coaster-tools .pill { padding-inline: 0.55em }
  .coaster-tools > .pill svg { display: none }
}
</style>
