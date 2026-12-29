<script setup>
import { ref, computed, inject, watch, onMounted, onBeforeUnmount } from 'vue'
import {
  ChevronLeft,
  ChevronRight,
  Dices,
  LockKeyhole,
  Heart,
  Check,
  X,
  ArrowRight,
  RotateCw,
  Shirt,
  Smile,
  Ban,
  Undo2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Bookmark,
  Trash2,
} from 'lucide-vue-next'
import { createPortrait } from '../scene/portrait.js'
import { groups, colors, defaultLook, randomLook } from '../game/look.js'
import {
  SEASONS,
  wearGroups,
  outfitGroups,
  wearColors,
  outfits,
  outfitSeason,
  outfitKeysForSeason,
  currentOutfit,
  randomOutfit,
} from '../game/outfits.js'
import Icon from './Icon.vue'
import Feature from './Feature.vue'
import { lookImage } from './lookImages.js'

import { effectiveLook } from '../game/toy.js'
const props = defineProps({
  initial: Object,
  wardrobe: Boolean,
  season: { type: String, default: '春' },
  savedOutfits: { type: Array, default: () => [] },
})
const toy = inject('toy')
const { user } = toy
const dressing = ref(props.wardrobe)
const locked = computed(() => !dressing.value && !user.following)
const gate = ref()
function showGate() {
  user.feedback = ''
  gate.value.showModal()
  emit('sound')
}
watch(
  () => user.following,
  (ok) => {
    if (ok) {
      if (props.initial)
        for (const { id, color } of groups) {
          look.value[id] = props.initial[id] ?? look.value[id]
          look.value[color] = props.initial[color] ?? look.value[color]
        }
      gate.value?.close()
    } else {
      look.value = effectiveLook(look.value, false)
    }
  },
)
const emit = defineEmits(['ready', 'save', 'cancel', 'sound', 'fail'])
const initialSnapshot = { ...defaultLook(), ...effectiveLook(props.initial, user.following) }
const selected = ref(0),
  seasonFilter = ref('全部'),
  zoomed = ref(false),
  facingBack = ref(false),
  history = ref([]),
  favorites = ref(props.savedOutfits.slice(0, 4).map((o) => ({ ...o }))),
  look = ref({ ...initialSnapshot })
const tabs = computed(() => (dressing.value ? wearGroups : groups))
const group = computed(() => tabs.value[selected.value])
const picked = computed(() => (group.value.id === 'set' ? currentOutfit(look.value) : look.value[group.value.id]))
const palette = computed(() => (dressing.value ? wearColors : colors)[group.value.color])
const showColors = computed(() => palette.value && !(group.value.id === 'bag' && look.value.bag === 'none'))
const visibleChoices = computed(() => {
  if (!dressing.value || group.value.id !== 'set') return group.value.choices
  if (seasonFilter.value === '全部') return group.value.choices
  const keys = outfitKeysForSeason(seasonFilter.value)
  return Object.fromEntries(keys.map((k) => [k, group.value.choices[k]]))
})
const outfitFields = ['top', 'topColor', 'bottom', 'bottomColor', 'shoes', 'shoesColor', 'bag', 'bagColor', 'extra']
const changed = computed(() =>
  Object.keys(initialSnapshot).some((k) => look.value[k] !== initialSnapshot[k]),
)
function pushHistory() {
  if (history.value.length >= 24) history.value.shift()
  history.value.push({ ...look.value })
}
function undoLook() {
  const prev = history.value.pop()
  if (!prev) return
  look.value = prev
  emit('sound')
}
function resetLook() {
  if (!changed.value) return
  pushHistory()
  look.value = { ...initialSnapshot }
  emit('sound')
}
function zoneFor(id) {
  if (['hair', 'eyes', 'nose', 'mouth', 'extra'].includes(id)) return 'head'
  if (['top', 'bag'].includes(id)) return 'upper'
  if (id === 'shoes') return 'shoes'
  return 'full'
}
function syncCameraFocus() {
  if (!preview) return
  preview.focusOn(zoomed.value ? 'head' : zoneFor(group.value.id))
}
function toggleZoom() {
  zoomed.value = !zoomed.value
  syncCameraFocus()
  emit('sound')
}
function toggleBack() {
  facingBack.value = !facingBack.value
  preview?.faceBack(facingBack.value)
  emit('sound')
}
function extractOutfit(src) {
  return Object.fromEntries(outfitFields.map((k) => [k, src[k]]))
}
function matchesFavorite(fav) {
  return !!fav && outfitFields.every((k) => (k === 'bagColor' && fav.bag === 'none') || look.value[k] === fav[k])
}
function saveFavorite(slot) {
  const next = favorites.value.slice(0, 4)
  next[slot] = extractOutfit(look.value)
  favorites.value = next
  emit('sound')
}
function applyFavorite(fav) {
  if (!fav) return
  pushHistory()
  Object.assign(look.value, extractOutfit(fav))
  emit('sound')
}
function removeFavorite(slot) {
  const next = favorites.value.slice(0, 4)
  next.splice(slot, 1)
  favorites.value = next
  emit('sound')
}
function toggleDress() {
  selected.value = 0
  seasonFilter.value = '全部'
  dressing.value = !dressing.value
  facingBack.value = false
  preview?.faceBack(false)
  syncCameraFocus()
  emit('sound')
}
const canvas = ref(),
  bg = ref(),
  loaded = ref(false)
let preview,
  disposed = false,
  start = null
function keydown(event) {
  if (gate.value?.open) return
  if (event.key === 'Escape' && props.initial) emit('cancel')
  else if (event.key === 'ArrowLeft') rotate(-Math.PI / 6)
  else if (event.key === 'ArrowRight') rotate(Math.PI / 6)
  else if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ' && history.value.length) {
    event.preventDefault()
    undoLook()
  }
}
onMounted(async () => {
  window.addEventListener('keydown', keydown)
  try {
    preview = await createPortrait(canvas.value, bg.value, look.value, props.season)
    if (disposed) preview.dispose()
    else {
      loaded.value = true
      syncCameraFocus()
      emit('ready')
    }
  } catch (err) {
    emit('fail', err)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', keydown)
  disposed = true
  preview?.dispose()
})
watch(look, (v) => preview?.dress(v), { deep: true })
function rotate(delta) {
  preview?.rotate(delta)
}
function move(e) {
  if (start === null) return
  rotate((e.clientX - start) * 0.016)
  start = e.clientX
}
function switchGroup(index) {
  const wasBag = group.value.id === 'bag'
  selected.value = index
  if (wasBag || group.value.id === 'bag') {
    facingBack.value = group.value.id === 'bag'
    preview?.faceBack(facingBack.value)
  }
  syncCameraFocus()
  emit('sound')
}
function choose(field, value) {
  if (locked.value) return showGate()
  pushHistory()
  if (field === 'set') Object.assign(look.value, outfits[value])
  else look.value[field] = value
  emit('sound')
}
function spin() {
  if (locked.value) return showGate()
  pushHistory()
  if (dressing.value) {
    const activeSeason = SEASONS.includes(seasonFilter.value) ? seasonFilter.value : ''
    Object.assign(look.value, randomOutfit(look.value, activeSeason))
    selected.value = 0
    facingBack.value = false
    preview?.faceBack(false)
    syncCameraFocus()
  } else look.value = randomLook(look.value)
  emit('sound')
}
function confirm() {
  if (!loaded.value) return
  emit('save', { look: { ...look.value }, savedOutfits: favorites.value.filter(Boolean).slice(0, 4) })
}
</script>
<template>
  <section class="creator" :class="{ dressing }">
    <canvas ref="bg" class="background"></canvas>
    <canvas ref="canvas" class="portrait" :class="{ visible: loaded }"></canvas>
    <div class="specks">
      <i
        v-for="i in 24"
        :key="i"
        :style="{ left: ((i * 37) % 100) + '%', top: ((i * 73) % 100) + '%', animationDelay: -i * 0.7 + 's' }"
      ></i>
    </div>
    <div
      class="turn-area"
      @pointerdown="
        (e) => {
          start = e.clientX
          e.currentTarget.setPointerCapture(e.pointerId)
        }
      "
      @pointermove="move"
      @lostpointercapture="start = null"
    ></div>
    <div class="brand"><img src="/isle.svg" alt="" /><b>海风小镇</b><span>✦</span></div>
    <button v-if="initial" class="cancel-look round" aria-label="取消修改" @click="emit('cancel')"><X /></button>
    <div class="turn-buttons">
      <button aria-label="向左转" @click="rotate(-Math.PI / 4)"><ChevronLeft /></button>
      <button aria-label="向右转" @click="rotate(Math.PI / 4)"><ChevronRight /></button>
    </div>
    <div class="stage-tools">
      <button :aria-label="zoomed ? '全景预览' : '近景预览'" :title="zoomed ? '全景预览' : '近景预览'" @click="toggleZoom">
        <ZoomOut v-if="zoomed" /><ZoomIn v-else />
      </button>
      <button aria-label="转至背面" title="转至背面/正面" @click="toggleBack"><RotateCw /></button>
      <button v-if="history.length" aria-label="撤销试穿" title="撤销 (Ctrl+Z)" @click="undoLook"><Undo2 /></button>
      <button v-if="changed" aria-label="还原初始" title="还原初始穿搭" @click="resetLook"><RotateCcw /></button>
    </div>
    <div class="islander" :title="user.name">{{ user.name }}</div>
    <section class="look-panel">
      <header>
        <h1>
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <path d="M18 30Q11 4 34 4Q36 22 18 19" fill="#65b764" />
            <path d="M17 22Q0 24 1 9Q16 8 17 22" fill="#95ca42" />
            <path
              d="M18 30Q15 20 25 13M17 24L9 17"
              fill="none"
              stroke="#569554"
              stroke-width="2.6"
              stroke-linecap="round"
            /></svg
          >{{ dressing ? '岛民衣橱' : '岛民造型' }}
        </h1>
        <button class="random toggle" @click="toggleDress">
          <Smile v-if="dressing" /><Shirt v-else />{{ dressing ? '捏脸' : '换装' }}
        </button>
        <button
          class="random"
          :aria-label="dressing ? '随机穿搭' : '随机造型'"
          :aria-haspopup="locked ? 'dialog' : undefined"
          @click="spin"
        >
          <LockKeyhole v-if="locked" /><Dices v-else />随机
        </button>
      </header>
      <nav :aria-label="dressing ? '服装分类' : '发型和五官'">
        <button
          v-for="(item, i) in tabs"
          :key="item.id"
          :class="{ active: i === selected }"
          :aria-pressed="i === selected"
          @click="switchGroup(i)"
        >
          <Icon
            v-if="item.id === 'top' || item.id === 'bag'"
            :id="item.id === 'top' ? 'wardrobe' : 'bag'"
          /><Feature v-else :id="item.id" />{{ item.name }}
        </button>
      </nav>
      <div class="selection" :key="group.id">
        <div v-if="dressing && group.id === 'set'" class="season-bar" role="group" aria-label="季节筛选">
          <button
            v-for="tab in ['全部', ...SEASONS, '收藏']"
            :key="tab"
            :class="{ on: seasonFilter === tab, current: tab === season }"
            :aria-pressed="seasonFilter === tab"
            @click="
              () => {
                seasonFilter = tab
                emit('sound')
              }
            "
          >
            <Bookmark v-if="tab === '收藏'" />{{ tab }}
            <em v-if="tab === season" class="season-dot" aria-hidden="true"></em>
          </button>
        </div>
        <div v-if="dressing && group.id === 'set' && seasonFilter === '收藏'" class="saved-slots">
          <div v-for="slot in 4" :key="slot" class="saved-card" :class="{ chosen: matchesFavorite(favorites[slot - 1]) }">
            <template v-if="favorites[slot - 1]">
              <button class="saved-apply" @click="applyFavorite(favorites[slot - 1])">
                <img :src="lookImage('top-' + favorites[slot - 1].top)" alt="" draggable="false" />
                <span>搭配 {{ slot }}</span>
              </button>
              <div class="saved-actions">
                <button class="mini-btn" :aria-label="'覆盖搭配' + slot" title="存为当前穿搭" @click="saveFavorite(slot - 1)">
                  <Bookmark />
                </button>
                <button class="mini-btn danger" :aria-label="'删除搭配' + slot" title="删除" @click="removeFavorite(slot - 1)">
                  <Trash2 />
                </button>
              </div>
            </template>
            <button v-else class="saved-empty" @click="saveFavorite(slot - 1)">
              <Bookmark /><span>收藏为搭配 {{ slot }}</span>
            </button>
          </div>
        </div>
        <div
          v-else
          class="styles"
          :class="{
            clothes: dressing,
            wide: Object.keys(visibleChoices).length > 8,
            many: !dressing && Object.keys(visibleChoices).length > 10,
            large: group.id === 'shoes',
          }"
        >
          <button
            v-for="(label, id) in visibleChoices"
            :key="id"
            :title="label"
            :aria-label="label"
            :aria-haspopup="locked ? 'dialog' : undefined"
            :aria-pressed="picked === id"
            :class="{ chosen: picked === id }"
            @click="choose(group.id, id)"
          >
            <b
              v-if="dressing && group.id === 'set' && seasonFilter === '全部' && outfitSeason[id]"
              class="season-pill"
              :data-season="outfitSeason[id]"
              >{{ outfitSeason[id] }}</b
            >
            <Ban v-if="group.id === 'bag' && id === 'none'" class="empty-pack" /><img
              v-else
              alt=""
              :src="lookImage(group.id + '-' + id)"
              draggable="false"
            />
            <span v-if="dressing">{{ label }}</span>
            <i v-if="locked" class="lock-badge"><LockKeyhole /></i>
            <i v-else-if="picked === id"><Check /></i>
          </button>
        </div>
        <template v-if="showColors">
          <div class="paint-title">{{ group.label }}</div>
          <div class="swatches">
            <button
              v-for="(c, i) in palette"
              :key="c"
              :style="{ backgroundColor: c }"
              :class="{ picked: c === look[group.color] }"
              :aria-label="group.label + (i + 1)"
              :aria-haspopup="locked ? 'dialog' : undefined"
              :aria-pressed="c === look[group.color]"
              @click="choose(group.color, c)"
            >
              <i v-if="locked" class="lock-badge"><LockKeyhole /></i>
              <Check v-else-if="c === look[group.color]" />
            </button>
          </div>
        </template>
        <template v-else>
          <div class="paint-title">{{ outfitGroups[0].choices[currentOutfit(look)] || '自由搭配' }}</div>
          <div class="swatches pieces">
            <button
              v-for="(piece, i) in outfitGroups.slice(1)"
              :key="piece.id"
              :aria-label="'修改' + piece.name"
              @click="switchGroup(i + 1)"
            >
              <i
                :style="{
                  backgroundColor: piece.id === 'bag' && look.bag === 'none' ? 'transparent' : look[piece.color],
                }"
              ></i
              >{{ piece.choices[look[piece.id]] }}
            </button>
          </div>
        </template>
      </div>
      <button class="confirm" :disabled="!loaded" @click="confirm">
        <RotateCw v-if="!loaded" class="spin" />{{
          loaded ? (initial ? (dressing ? '保存穿搭' : '保存造型') : '出发上岛') : '准备中'
        }}<ArrowRight v-if="loaded && !initial" /><Check v-else-if="loaded" />
      </button>
    </section>
    <dialog ref="gate" class="gate" aria-labelledby="gate-title" @click.self="gate.close()">
      <section>
        <button class="round dismiss" aria-label="关闭" @click="gate.close()"><X /></button>
        <div class="gate-icon"><LockKeyhole /></div>
        <h2 id="gate-title">关注 UP 主解锁所有捏脸部件</h2>
        <p role="status" :class="{ notice: user.feedback && !user.checking }">
          {{
            user.checking
              ? '正在检查关注状态…'
              : user.feedback ||
                (user.canVisit
                  ? '关注后回到这里，点击「刷新状态」。'
                  : '请在 B 站作品页关注 UP 主，再回来刷新状态。')
          }}
        </p>
        <div class="gate-actions">
          <button v-if="user.canVisit" class="confirm follow" @click="toy.visit"><Heart />前往 UP 主页</button>
          <button class="confirm" :disabled="user.checking" @click="toy.refresh">
            <RotateCw :class="{ spin: user.checking }" />刷新状态
          </button>
        </div>
      </section>
    </dialog>
  </section>
</template>
<style scoped>
.creator {
  position: absolute;
  inset: 0;
  overflow: hidden;
  --center: 30;
  --mid: calc(var(--center) * 1%);
  background: #a6e9fb;
  font-size: min(1.18vw, 2.11vh, 19px);
}
canvas,
.specks,
.turn-area {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.background {
  filter: blur(0.17em);
  transform: scale(1.012);
}
.portrait {
  opacity: 0;
  transition: opacity 0.35s;
}
.portrait.visible {
  opacity: 1;
}
.turn-area {
  width: calc(2 * var(--mid));
  pointer-events: auto;
  cursor: grab;
  touch-action: none;
}
.turn-area:active {
  cursor: grabbing;
}
.brand {
  position: absolute;
  top: 4.4%;
  left: 3.7%;
  display: flex;
  align-items: center;
  transform: rotate(-5deg);
  gap: 0.25em;
  color: #fffcec;
  filter: drop-shadow(0 0.18em 0 #19596b65);
}
.brand b {
  font-size: 2.25em;
  font-weight: 1000;
  letter-spacing: 0.05em;
  -webkit-text-stroke: 0.16em #20627c;
  paint-order: stroke fill;
  text-shadow: 0.015em 0.061em 0 #1d6377;
}
.brand img {
  width: 3.58em;
  filter: drop-shadow(0.075em 0.075em 0 #fff) drop-shadow(-0.075em -0.075em 0 #fff);
}
.brand span {
  font-size: 1.39em;
  color: #fff6aa;
  transform: translateY(-0.56em);
}
.cancel-look {
  position: absolute;
  right: 2%;
  top: 3%;
}
.turn-buttons {
  position: absolute;
  left: var(--mid);
  top: 50%;
  transform: translate(-50%, -50%);
  width: min(43vw, 68vh);
  display: flex;
  justify-content: space-between;
  pointer-events: none;
}
.turn-buttons button {
  pointer-events: auto;
  border: 0.155em solid #fffdf0b0;
  color: var(--ink);
  background: var(--panel-glass);
  box-shadow:
    0 0.23em 0 #9c7c437a,
    0 0.4em 1em #40544028;
  border-radius: 50%;
  display: grid;
  place-items: center;
  width: 3.15em;
  height: 3.15em;
}
.turn-buttons svg {
  width: 2.03em;
  height: 2.03em;
  stroke-width: 3.6;
}
.stage-tools {
  position: absolute;
  left: 3.7%;
  top: 15.8%;
  display: flex;
  flex-direction: column;
  gap: 0.52em;
  z-index: 2;
}
.stage-tools button {
  border: 0.14em solid #fffdf0cc;
  color: var(--ink);
  background: var(--panel-glass);
  box-shadow:
    0 0.18em 0 #a9894f70,
    0 0.32em 0.8em #40544024;
  border-radius: 50%;
  display: grid;
  place-items: center;
  width: 2.5em;
  height: 2.5em;
}
.stage-tools svg {
  width: 1.32em;
  height: 1.32em;
  stroke-width: 2.5;
}
.season-bar {
  display: flex;
  align-items: center;
  gap: 0.36em;
  margin-top: 0.82em;
}
.season-bar button {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.22em;
  padding: 0.36em 0.2em;
  border-radius: 1.1em;
  background: var(--inset);
  color: var(--ink);
  font-size: 0.86em;
  line-height: 1.2;
}
.season-bar button svg {
  width: 0.96em;
  height: 0.96em;
  stroke-width: 2.5;
}
.season-bar button.on {
  background: #ffda6e;
  color: #6c4116;
  box-shadow: 0 0.14em 0 #e6ae49;
}
.season-dot {
  width: 0.42em;
  height: 0.42em;
  border-radius: 50%;
  background: #e66852;
  display: inline-block;
}
.season-pill {
  position: absolute;
  left: 0.22em;
  top: 0.18em;
  font-size: 0.62em;
  line-height: 1;
  padding: 0.18em 0.34em;
  border-radius: 0.6em;
  font-weight: 900;
  color: #9b3a55;
  background: #ffe0e9eb;
}
.season-pill[data-season='夏'] {
  color: #1f6753;
  background: #cef2dce8;
}
.season-pill[data-season='秋'] {
  color: #95441a;
  background: #ffe2afe8;
}
.season-pill[data-season='冬'] {
  color: #2c5b8c;
  background: #d8eeffe8;
}
.saved-slots {
  margin: 0.95em 0 0.15em;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.65em;
}
.saved-card {
  border-radius: 1.15em;
  background: var(--inset);
  box-shadow: inset 0 -0.17em 0 #c8a76b2e;
  padding: 0.55em;
  display: flex;
  align-items: center;
  gap: 0.45em;
  min-height: 5.2em;
}
.saved-card.chosen {
  background: var(--selected);
  box-shadow: inset 0 0 0 0.2em var(--accent);
}
.saved-apply {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 0.5em;
  color: var(--ink);
  text-align: left;
}
.saved-apply img {
  width: 3.1em;
  height: 3.1em;
  object-fit: contain;
}
.saved-actions {
  display: flex;
  flex-direction: column;
  gap: 0.32em;
}
.mini-btn {
  width: 2em;
  height: 2em;
  border-radius: 50%;
  background: var(--panel);
  color: var(--ink);
  display: grid;
  place-items: center;
  box-shadow: 0 0.12em 0 #d9c59d;
}
.mini-btn.danger {
  color: #bf4c3d;
}
.mini-btn svg {
  width: 1em;
  height: 1em;
  stroke-width: 2.5;
}
.saved-empty {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35em;
  color: #99744d;
  font-size: 0.88em;
}
.saved-empty svg {
  width: 1.55em;
  height: 1.55em;
  stroke-width: 2.3;
}
.islander {
  position: absolute;
  left: var(--mid);
  top: 87%;
  transform: translateX(-50%);
  background: #fffbec;
  color: #765539;
  min-width: 10em;
  border-radius: 2em;
  padding: 0.68em 2.9em 0.68em 2.4em;
  box-shadow:
    0 0.22em 0 #c4a671,
    0 0.38em 0.88em #426b4138;
  max-width: 39vw;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
  font-weight: 900;
}
.gate {
  font-size: clamp(13px, min(2.1vw, 2.25vh), 19px);
  color: #694a32;
  width: min(26em, 91vw);
  padding: 0;
  border: 0.24em solid #fffdf6;
  border-radius: 2.1em;
  background: var(--panel);
  box-shadow:
    0 0.35em 0 #dfc99f,
    0 1.2em 3em #34261044;
  text-align: center;
  touch-action: pan-y;
}
.gate[open] {
  animation: pop-in 0.18s ease-out;
}
.gate::backdrop {
  background: #30271e66;
  backdrop-filter: blur(2px);
}
.gate section {
  padding: 1.55em 1.65em 1.95em;
}
.gate .dismiss {
  position: absolute;
  right: 1.15em;
  top: 1em;
  width: 2.32em;
  height: 2.32em;
  box-shadow: 0 0.15em 0 #e7d4af;
  background: #f6ecd6;
}
.dismiss svg {
  width: 1.36em;
  height: 1.36em;
}
.gate-icon {
  display: grid;
  place-items: center;
  width: 4.6em;
  height: 4.6em;
  margin: 0 auto 1em;
  border-radius: 50%;
  background: #ffedbd;
  box-shadow: inset 0 -0.2em #f9db94;
  transform: rotate(-9deg);
}
.gate-icon svg {
  width: 2.65em;
  height: 2.65em;
  color: #9b5c24;
  fill: #ffbf47;
  stroke-width: 2.2;
}
.gate h2 {
  margin: 0;
  font-size: 1.42em;
  font-weight: 950;
}
.gate p {
  margin: 0.62em 0 1.42em;
  color: #89613f;
  line-height: 1.7;
}
.gate p.notice {
  color: #bb562e;
}
.gate-actions {
  display: flex;
  justify-content: center;
  gap: 0.88em;
}
.gate-actions .confirm {
  width: auto;
  flex: 1;
  max-width: 14em;
  font-size: 1.06em;
  letter-spacing: 0;
}
.gate-actions .follow {
  background: #ffda74;
  box-shadow:
    0 0.23em #e5a743,
    inset 0 0.12em #ffedac;
  color: #70401d;
  text-shadow: none;
}
@media (orientation: portrait) and (pointer: coarse), (orientation: portrait) and (max-width: 760px) {
  .gate[open],
  .gate::backdrop {
    display: none;
  }
}
.look-panel {
  width: 27.9em;
  position: absolute;
  right: 7.1%;
  top: 49.4%;
  transform: translateY(-50%);
  background: var(--panel);
  border: 0.26em solid #ffffff;
  border-radius: 2.26em;
  box-shadow:
    0 0.42em 0 var(--panel-edge),
    0 1.1em 2.6em #174d633b,
    inset 0 0 0 0.13em var(--inset);
  padding: 1.73em 1.82em 1.94em;
}
header,
header h1,
.random,
.confirm,
.swatches,
nav,
.paint-title {
  display: flex;
  align-items: center;
}
header {
  justify-content: space-between;
  margin-bottom: 1.34em;
}
h1 {
  font-size: 1.65em;
  letter-spacing: 0.034em;
  margin: 0;
  font-weight: 1000;
  line-height: 1.22;
  color: var(--ink);
  gap: 0.29em;
}
h1 svg {
  width: 1.26em;
  height: 1.26em;
}
.random {
  font-size: 0.929em;
  padding: 0.44em 0.91em;
  gap: 0.38em;
  border-radius: 1.4em;
  color: #956539;
  background: #ffecc5;
  box-shadow: 0 0.16em 0 #eed5a2;
}
.random.toggle {
  margin-left: auto;
  margin-right: 0.7em;
  background: #d1f0df;
  color: #23765d;
  box-shadow: 0 0.16em 0 #a9d7b9;
}
.random svg {
  width: 1.27em;
  height: 1.27em;
  stroke-width: 2.6;
}
nav {
  justify-content: space-between;
  gap: 0.3em;
  padding: 0 0 1.1em;
  border-bottom: 0.158em dashed #e8d9b5;
}
nav button {
  width: 4.48em;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.19em;
  padding: 0.46em 0 0.52em;
  font-size: 0.913em;
  color: #576b66;
  line-height: 1.28;
  border-radius: 1.21em;
}
nav button svg {
  width: 2.6em;
  height: 2.6em;
}
nav .active {
  color: #784b1a;
  background: #ffda6e;
  box-shadow: 0 0.19em 0 #eeb650;
}
.styles {
  margin: 1.29em 0 0.15em;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.659em;
  grid-auto-rows: 5.32em;
}
.styles.wide {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  column-gap: 0.47em;
}
.styles.many {
  grid-auto-rows: 4.55em;
  row-gap: 0.48em;
}
.styles button {
  border-radius: 1.15em;
  background: var(--inset);
  box-shadow: inset 0 -0.17em 0 #c8a76b2e;
  display: grid;
  place-items: center;
  position: relative;
}
.styles img {
  width: 91%;
  height: 92%;
  object-fit: contain;
  filter: drop-shadow(0 0.13em 0.05em #643e2f24);
}
.styles.clothes {
  max-height: 16.5em;
  overflow-y: auto;
  padding: 0.25em 0.22em 0.15em 0.05em;
  scrollbar-width: thin;
  scrollbar-color: var(--panel-edge) transparent;
  touch-action: pan-y;
}
.styles.clothes button {
  grid-template-rows: 1fr auto;
  padding: 0.28em 0.08em 0.46em;
  gap: 0.08em;
  color: var(--ink);
}
.styles.clothes img {
  min-height: 0;
  height: 100%;
  width: 100%;
  max-height: 3.47em;
}
.styles.clothes.large {
  grid-template-columns: repeat(3, 1fr);
}
.styles.clothes.large button {
  padding-inline: 0.3em;
}
.styles.clothes.large img {
  max-width: 5em;
}
.styles.clothes.wide {
  grid-auto-rows: 5em;
  row-gap: 0.49em;
}
.styles.clothes.wide img {
  max-height: 3.17em;
}
.dressing .swatches:not(.pieces) {
  gap: 0.49em;
}
.dressing .swatches:not(.pieces) button {
  min-width: 0;
  height: auto;
  aspect-ratio: 1;
}
.dressing .swatches:not(.pieces) svg {
  width: 70%;
  height: 70%;
}
.styles.clothes span {
  font-size: 0.81em;
  font-weight: 800;
  line-height: 1.2;
}
.styles.clothes .empty-pack {
  width: 2.3em;
  height: 2.3em;
  stroke-width: 2.3;
  color: #ba9c71;
}
.styles button.chosen {
  background: var(--selected);
  box-shadow: inset 0 0 0 0.22em var(--accent);
}
.styles i {
  position: absolute;
  right: -0.172em;
  top: -0.21em;
  width: 1.48em;
  height: 1.48em;
  display: grid;
  place-items: center;
  background: var(--accent);
  border-radius: 100%;
  color: white;
  outline: 0.12em solid var(--panel);
}
.styles svg {
  width: 1em;
  height: 1em;
  stroke-width: 4;
}
.paint-title {
  color: var(--ink);
  gap: 0.63em;
  font-weight: 900;
  margin-top: 1.16em;
  line-height: 1.4;
}
.paint-title::after {
  content: '';
  flex: 1;
  border-bottom: 0.14em dashed #e8d9b5;
}
.swatches {
  justify-content: space-between;
  margin: 0.84em 0.18em 1.68em;
}
.swatches button {
  position: relative;
  width: 2.26em;
  height: 2.26em;
  box-shadow: inset 0 -0.186em 0 #683b201f;
  border-radius: 50%;
  color: white;
  display: grid;
  place-items: center;
}
.swatches svg {
  width: 1.34em;
  height: 1.34em;
  stroke-width: 3.4;
  filter: drop-shadow(0 1px 2px #7c523e50);
}
.swatches .picked {
  outline: 0.185em solid #36af92;
  outline-offset: 0.148em;
}
.lock-badge,
.styles i.lock-badge {
  position: absolute;
  top: -0.12em;
  right: -0.12em;
  display: grid;
  place-items: center;
  width: 1.51em;
  height: 1.51em;
  color: #77491e;
  background: #ffd476;
  border-radius: 50%;
  outline: 0.115em solid var(--panel);
  box-shadow: 0 0.13em 0.2em #7f4e3033;
}
.lock-badge svg {
  width: 1em;
  height: 1em;
  stroke-width: 2.7;
  filter: none;
}
.swatches .lock-badge {
  font-size: 0.8em;
  right: -0.16em;
  top: -0.14em;
}
.swatches.pieces button {
  border: 0;
  box-shadow: none;
  font-size: 0.84em;
  border-radius: 1.35em;
  height: 2.69em;
  width: auto;
  padding: 0 0.59em;
  background: #f6ecd6;
  color: var(--ink);
  display: flex;
  align-items: center;
  gap: 0.31em;
}
.pieces i {
  width: 1em;
  height: 1em;
  border-radius: 50%;
  box-shadow: inset 0 0 0 0.1em #633f281f;
}
.confirm {
  justify-content: center;
  gap: 0.54em;
  background: var(--accent);
  color: white;
  letter-spacing: 0.09em;
  width: 100%;
  height: 2.78em;
  border-radius: 2em;
  box-shadow:
    0 0.23em 0 var(--accent-edge),
    inset 0 0.1em 0 #64cecf;
  font-size: 1.29em;
  font-weight: 1000;
  text-shadow: 0 0.09em #11586b66;
}
.confirm svg {
  width: 1.24em;
  height: 1.24em;
  stroke-width: 3.3;
}
.selection {
  animation: pop-in 0.23s ease-out;
}
.specks i {
  background: #ffffbd;
  box-shadow: 0 0 0.46em #fff89d;
  position: absolute;
  width: 0.32em;
  height: 0.32em;
  border-radius: 50%;
  animation: float 5s infinite ease-in-out;
}
.specks {
  mask-image: radial-gradient(ellipse 17vh 24vh at var(--mid) 46%, transparent 78%, black 100%);
}
@keyframes float {
  0%,
  100% {
    transform: translateY(1em);
    opacity: 0;
  }
  50% {
    transform: translate(0.7em, -1.6em);
    opacity: 0.85;
  }
}
@media (max-aspect-ratio: 8/5) {
  .creator {
    font-size: min(1.51vw, 2.24vh);
    --center: 27;
  }
  .look-panel {
    right: 4%;
  }
}
@media (max-height: 600px) and (orientation: landscape) {
  .creator {
    font-size: min(1.78vw, 2.43vh);
    --center: 26;
  }
  .look-panel {
    right: 7.5%;
    padding: 1.2em 1.55em 1.23em;
    width: 30.8em;
  }
  header {
    margin-bottom: 0.62em;
  }
  nav {
    padding-bottom: 0.75em;
  }
  .styles {
    margin-top: 0.84em;
    grid-auto-rows: 5.12em;
  }
  .styles.many {
    margin-top: 0.68em;
    grid-auto-rows: 4.18em;
    row-gap: 0.42em;
  }
  .paint-title {
    margin-top: 0.64em;
  }
  .swatches {
    margin-bottom: 1.18em;
  }
  .brand {
    font-size: 1.2em;
  }
  .islander {
    font-size: 1.28em;
  }
  .turn-buttons {
    font-size: 1.25em;
  }
}
@media (min-aspect-ratio: 2/1) {
  .creator {
    --center: 30;
    font-size: min(2.34vh, 20px);
  }
  .look-panel {
    right: 10%;
  }
}
@media (max-height: 600px) and (orientation: landscape) {
  .cancel-look.round {
    right: 1%;
    width: min(5.6vw, 42px);
    height: min(5.6vw, 42px);
  }
  .creator.dressing {
    font-size: min(1.56vw, 2.48vh);
  }
  .styles.clothes {
    max-height: 10.6em;
    margin-top: 0.6em;
  }
  .season-bar {
    margin-top: 0.55em;
  }
  .styles.clothes.wide {
    grid-auto-rows: 4.78em;
  }
  .styles.clothes.wide img {
    max-height: 2.73em;
  }
  .dressing .styles.clothes span,
  .dressing .swatches.pieces button {
    font-size: 1em;
  }
  .dressing .swatches.pieces button {
    padding: 0 0.4em;
  }
  .dressing nav button,
  .dressing .random,
  .dressing .paint-title {
    font-size: 1.04em;
  }
  .dressing .swatches:not(.pieces) button {
    width: 2.48em;
  }
}
</style>
