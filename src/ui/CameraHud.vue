<script setup>
import { ref, computed, watch } from 'vue'
import {
  X,
  Camera,
  SwitchCamera,
  Images,
  Grid3x3,
  Eye,
  EyeOff,
  RotateCcw,
  UserCheck,
  Users,
  ZoomIn,
  ZoomOut,
  ArrowUp,
  ArrowDown,
  Download,
  CloudSun,
  Clock,
  Shirt,
  Sparkles,
  Frame,
  Smile,
  SlidersHorizontal,
} from 'lucide-vue-next'
import {
  PHOTO_FILTERS,
  PHOTO_FRAMES,
  PHOTO_POSES,
  presetsForLens,
  savePhotoToAlbum,
  loadAlbum,
} from '../game/camera.js'
import { outfits, outfitGroups, outfitKeysForSeason } from '../game/outfits.js'
import { formatDate, formatHour } from '../game/clock.js'

const { game } = defineProps({ game: Object })
const { s, ui } = game

const flash = ref(false)
const latest = ref(null)
let latestTimer = null

const cam = computed(() => ui.camera)
const presets = computed(() => presetsForLens(cam.value?.lens || 'rear'))
const tabs = [
  ['机位', SlidersHorizontal],
  ['动作', Smile],
  ['滤镜', Sparkles],
  ['画框', Frame],
  ['场景', CloudSun],
  ['换装', Shirt],
]

const selfieFriends = computed(() => (cam.value?.lens === 'front' ? ui.selfieFriends || [] : []))
const selfieBanner = computed(() => {
  const list = selfieFriends.value
  if (!list.length) return ''
  const names = list.slice(0, 3).map((x) => x.name).join('、') + (list.length > 3 ? ` 等 ${list.length} 人` : '')
  return list.every((x) => x.ready) ? `${names} 正在和你一起合影！` : `${names} 正凑过来一起合影…`
})

const quickSets = computed(() => {
  const seasonal = outfitKeysForSeason(ui.season)
  const rest = Object.keys(outfits).filter((id) => !seasonal.includes(id)).slice(0, 4)
  return [...seasonal, ...rest].map((id) => ({ id, name: outfitGroups[0].choices[id], outfit: outfits[id] }))
})

const captionText = computed(() => '海风茶话会')
const subCaptionText = computed(() => `${formatDate(ui)} ${formatHour(ui.hour)} · ${ui.weatherName}`)

function triggerFlash() {
  flash.value = false
  requestAnimationFrame(() => {
    flash.value = true
    setTimeout(() => {
      flash.value = false
    }, 320)
  })
}

function selectPose(id) {
  if (!cam.value) return
  cam.value.pose = id
  if (cam.value.lens === 'rear') game.setCameraLens('front')
  else game.sound()
}

function selectOutfit(outfit) {
  if (!cam.value) return
  game.wearOutfit(outfit)
  if (cam.value.lens === 'rear') game.setCameraLens('front')
}

function snap() {
  if (!cam.value || typeof game.capturePhoto !== 'function') return
  const dataUrl = game.capturePhoto({
    filterId: cam.value.filter,
    frameId: cam.value.frame,
    caption: captionText.value,
    subCaption: subCaptionText.value,
  })
  const companions = typeof game.onPhotoCaptured === 'function' ? game.onPhotoCaptured() : []
  game.shutterSound()
  triggerFlash()
  const photo = {
    id: 'photo-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    dataUrl,
    date: formatDate(ui),
    time: formatHour(ui.hour),
    season: ui.season,
    weather: ui.weatherName,
    filter: cam.value.filter,
    frame: cam.value.frame,
    lens: cam.value.lens,
    createdAt: Date.now(),
  }
  const list = savePhotoToAlbum(photo)
  ui.albumCount = list.length
  latest.value = photo
  clearTimeout(latestTimer)
  latestTimer = setTimeout(() => {
    latest.value = null
  }, 5500)
  if (companions.length) {
    const names = companions.slice(0, 3).join('、') + (companions.length > 3 ? '等' : '')
    game.note(`已拍下与${names}的合影并存入相册`, 2.4)
  } else {
    game.note('已拍下照片并存入相册', 2)
  }
}

function downloadPhoto(photo) {
  if (!photo?.dataUrl) return
  const a = document.createElement('a')
  const ext = photo.dataUrl.startsWith('data:image/webp') ? 'webp' : 'jpg'
  a.href = photo.dataUrl
  a.download = `海风茶话会-${photo.date}-${photo.time.replace(':', '')}.${ext}`
  document.body.append(a)
  a.click()
  a.remove()
  game.sound(2)
}

function openAlbum() {
  ui.albumCount = loadAlbum().length
  game.panel('album')
}

watch(
  () => ui.shutterTick,
  () => {
    if (ui.camera && !ui.panel) snap()
  },
)
</script>

<template>
  <div v-if="cam" class="camera-hud" :class="{ clean: cam.hideUi, ['frame-' + cam.frame]: true }">
    <!-- Live frame preview overlay -->
    <div v-if="cam.frame === 'film'" class="film-bars" aria-hidden="true">
      <div class="bar top"></div>
      <div class="bar bottom">
        <span>{{ captionText }} {{ subCaptionText }}</span>
      </div>
    </div>
    <div v-else-if="cam.frame === 'polaroid'" class="polaroid-frame" aria-hidden="true">
      <div class="polaroid-foot">
        <b>{{ captionText }}</b>
        <span>{{ subCaptionText }}</span>
      </div>
    </div>
    <div v-else-if="cam.frame === 'postcard'" class="postcard-frame" aria-hidden="true">
      <div class="postcard-stamp">{{ captionText }} · {{ subCaptionText }}</div>
    </div>

    <!-- Rule-of-thirds grid & corner viewfinder marks -->
    <div v-if="cam.grid && !cam.hideUi" class="vf-grid" aria-hidden="true">
      <i class="v1"></i><i class="v2"></i><i class="h1"></i><i class="h2"></i>
    </div>
    <div v-if="!cam.hideUi" class="vf-corners" aria-hidden="true">
      <i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i>
    </div>

    <!-- White shutter flash -->
    <div v-if="flash" class="shutter-flash" aria-hidden="true"></div>

    <!-- Minimal floating restore pill when UI is hidden -->
    <button
      v-if="cam.hideUi"
      class="cam-pill restore-ui"
      aria-label="显示取景界面"
      title="显示界面 (H)"
      @click="cam.hideUi = false"
    >
      <Eye />显示界面
    </button>

    <template v-else>
      <header class="cam-top">
        <div class="cam-top-left">
          <button class="cam-pill" aria-label="退出相机" title="退出拍照模式 (Esc / P)" @click="game.closeCamera()">
            <X />退出
          </button>
          <button class="cam-pill" aria-label="打开相册" title="查看我的相册" @click="openAlbum">
            <Images />相册 <b v-if="ui.albumCount">{{ ui.albumCount }}</b>
          </button>
          <div class="lens-switch" role="group" aria-label="镜头切换">
            <button
              class="lens-opt"
              :class="{ on: cam.lens === 'rear' }"
              :aria-pressed="cam.lens === 'rear'"
              title="后置镜头 · 拍摄海岛风景 (F)"
              @click="game.setCameraLens('rear')"
            >
              后置
            </button>
            <button
              class="lens-opt"
              :class="{ on: cam.lens === 'front' }"
              :aria-pressed="cam.lens === 'front'"
              title="前置自拍 · 镜头里的访客会凑过来合影 (F)"
              @click="game.setCameraLens('front')"
            >
              前置自拍
            </button>
          </div>
          <span class="cam-meta">{{ subCaptionText }}</span>
        </div>
        <div class="cam-top-right">
          <button
            v-if="cam.lens === 'front'"
            class="cam-icon-btn"
            :class="{ on: cam.lookAtCam }"
            :aria-pressed="cam.lookAtCam"
            aria-label="看镜头"
            title="角色面向镜头"
            @click="
              () => {
                cam.lookAtCam = !cam.lookAtCam
                game.sound()
              }
            "
          >
            <UserCheck /><span>看镜头</span>
          </button>
          <button
            class="cam-icon-btn"
            :class="{ on: cam.grid }"
            :aria-pressed="cam.grid"
            aria-label="构图网格"
            title="三分构图线 (G)"
            @click="
              () => {
                cam.grid = !cam.grid
                game.sound()
              }
            "
          >
            <Grid3x3 /><span>网格</span>
          </button>
          <button class="cam-icon-btn" aria-label="重置机位" title="重置机位 (R)" @click="game.resetCameraShot()">
            <RotateCcw /><span>重置</span>
          </button>
          <button
            class="cam-icon-btn"
            aria-label="隐藏取景界面"
            title="隐藏界面 (H)"
            @click="cam.hideUi = true"
          >
            <EyeOff /><span>纯净</span>
          </button>
        </div>
      </header>

      <!-- Live group-selfie companion indicator -->
      <div v-if="selfieBanner" class="selfie-banner" role="status" aria-live="polite">
        <Users /><span>{{ selfieBanner }}</span>
      </div>

      <!-- Fresh capture preview card -->
      <div v-if="latest" class="shot-card">
        <img :src="latest.dataUrl" alt="刚拍下的照片" @click="openAlbum" />
        <div class="shot-actions">
          <button class="mini-pill" aria-label="下载照片" @click="downloadPhoto(latest)">
            <Download />下载
          </button>
          <button class="mini-pill" @click="openAlbum">相册</button>
        </div>
      </div>

      <footer class="cam-bottom">
        <div class="cam-deck cream">
          <div class="cam-tabs" role="tablist" aria-label="相机设置">
            <button
              v-for="[name, IconComp] in tabs"
              :key="name"
              :class="{ on: cam.tab === name }"
              :aria-selected="cam.tab === name"
              @click="
                () => {
                  cam.tab = name
                  game.sound()
                }
              "
            >
              <component :is="IconComp" /><span>{{ name }}</span>
            </button>
          </div>

          <div class="cam-strip">
            <template v-if="cam.tab === '机位'">
              <button
                v-for="p in presets"
                :key="p.id"
                class="cam-opt"
                :class="{ on: cam.preset === p.id }"
                @click="game.setCameraPreset(p.id)"
              >
                {{ p.name }}
              </button>
              <span class="cam-sep"></span>
              <button class="cam-opt icon-only" aria-label="拉近镜头" title="拉近" @click="game.zoomCamera(0.45)">
                <ZoomIn />
              </button>
              <button class="cam-opt icon-only" aria-label="拉远镜头" title="拉远" @click="game.zoomCamera(-0.45)">
                <ZoomOut />
              </button>
              <button class="cam-opt icon-only" aria-label="升高机位" title="升高 (Q)" @click="game.panCamera(0, 0, 0.25)">
                <ArrowUp />
              </button>
              <button class="cam-opt icon-only" aria-label="降低机位" title="降低 (E)" @click="game.panCamera(0, 0, -0.25)">
                <ArrowDown />
              </button>
            </template>

            <template v-else-if="cam.tab === '动作'">
              <button
                v-for="p in PHOTO_POSES"
                :key="p.id"
                class="cam-opt"
                :class="{ on: cam.lens === 'front' && cam.pose === p.id }"
                @click="selectPose(p.id)"
              >
                {{ p.name }}
              </button>
            </template>

            <template v-else-if="cam.tab === '滤镜'">
              <button
                v-for="f in PHOTO_FILTERS"
                :key="f.id"
                class="cam-opt"
                :class="{ on: cam.filter === f.id }"
                @click="
                  () => {
                    cam.filter = f.id
                    game.sound()
                  }
                "
              >
                {{ f.name }}
              </button>
            </template>

            <template v-else-if="cam.tab === '画框'">
              <button
                v-for="f in PHOTO_FRAMES"
                :key="f.id"
                class="cam-opt"
                :class="{ on: cam.frame === f.id }"
                @click="
                  () => {
                    cam.frame = f.id
                    game.sound()
                  }
                "
              >
                {{ f.name }}
              </button>
            </template>

            <template v-else-if="cam.tab === '场景'">
              <span class="cam-status">
                <CloudSun />{{ ui.season }}季 · {{ ui.weatherName }}（自动变换）
              </span>
              <span class="cam-sep"></span>
              <button class="cam-opt with-icon" @click="game.advanceTime()"><Clock />+3小时</button>
              <button class="cam-opt" @click="game.panel('weather')">天气预报</button>
            </template>

            <template v-else-if="cam.tab === '换装'">
              <button
                v-for="(fav, i) in s.savedOutfits || []"
                :key="'fav-' + i"
                class="cam-opt"
                @click="selectOutfit(fav)"
              >
                收藏{{ i + 1 }}
              </button>
              <button
                v-for="set in quickSets"
                :key="set.id"
                class="cam-opt"
                :class="{ on: s.look?.top === set.outfit.top && s.look?.bottom === set.outfit.bottom }"
                @click="selectOutfit(set.outfit)"
              >
                {{ set.name }}
              </button>
            </template>
          </div>
          <p class="cam-tip">
            {{
              cam.lens === 'front'
                ? '前置自拍 · 镜头里的访客会凑过来合影 · F 切换后置 · 空格拍照'
                : '后置镜头 · 拖动调整视角 · 滚轮缩放焦距 · F 切到前置自拍 · 空格拍照'
            }}
          </p>
        </div>

        <div class="cam-shoot-group">
          <button
            class="flip-btn"
            aria-label="切换前后摄像头"
            :title="cam.lens === 'rear' ? '切换到前置自拍 (F)' : '切换到后置镜头 (F)'"
            @click="game.toggleCameraLens()"
          >
            <SwitchCamera />
          </button>
          <button class="shutter-btn" aria-label="拍照" title="按下快门 (Space)" @click="snap">
            <span><Camera /></span>
          </button>
        </div>
      </footer>
    </template>
  </div>
</template>

<style scoped>
.camera-hud {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 8;
}
.camera-hud button {
  pointer-events: auto;
}
.vf-corners i {
  position: absolute;
  width: 1.8em;
  height: 1.8em;
  border-color: #ffffffcc;
  border-style: solid;
  border-width: 0;
  filter: drop-shadow(0 1px 3px #30271e66);
}
.vf-corners .tl {
  top: 1.2em;
  left: 1.2em;
  border-top-width: 0.16em;
  border-left-width: 0.16em;
  border-top-left-radius: 0.35em;
}
.vf-corners .tr {
  top: 1.2em;
  right: 1.2em;
  border-top-width: 0.16em;
  border-right-width: 0.16em;
  border-top-right-radius: 0.35em;
}
.vf-corners .bl {
  bottom: 1.2em;
  left: 1.2em;
  border-bottom-width: 0.16em;
  border-left-width: 0.16em;
  border-bottom-left-radius: 0.35em;
}
.vf-corners .br {
  bottom: 1.2em;
  right: 1.2em;
  border-bottom-width: 0.16em;
  border-right-width: 0.16em;
  border-bottom-right-radius: 0.35em;
}
.vf-grid i {
  position: absolute;
  background: #ffffff5c;
}
.vf-grid .v1 {
  top: 0;
  bottom: 0;
  left: 33.33%;
  width: 1px;
}
.vf-grid .v2 {
  top: 0;
  bottom: 0;
  left: 66.66%;
  width: 1px;
}
.vf-grid .h1 {
  left: 0;
  right: 0;
  top: 33.33%;
  height: 1px;
}
.vf-grid .h2 {
  left: 0;
  right: 0;
  top: 66.66%;
  height: 1px;
}
.film-bars .bar {
  position: absolute;
  left: 0;
  right: 0;
  height: 9.5%;
  background: #141210e8;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0 2em;
}
.film-bars .top {
  top: 0;
}
.film-bars .bottom {
  bottom: 0;
  color: #f3d48a;
  font-family: monospace;
  font-size: 0.9em;
}
.polaroid-frame {
  position: absolute;
  inset: 0;
  border: 2.2vw solid #fffdf7;
  border-bottom-width: 11vh;
  box-shadow: inset 0 0 0 2px #ebe0c8;
}
.polaroid-foot {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 2.5vh);
  display: flex;
  justify-content: space-between;
  color: #6f4e34;
  font-size: 1em;
}
.polaroid-foot span {
  color: #9b7a5a;
}
.postcard-frame {
  position: absolute;
  inset: 0;
  border: 1.8vw solid #fff9ea;
  box-shadow: inset 0 0 0 2px #d9bf8d;
}
.postcard-stamp {
  position: absolute;
  right: 1.2em;
  bottom: 1.2em;
  padding: 0.35em 1em;
  border-radius: 2em;
  background: #fffbece8;
  border: 1.5px solid #dfcaa0;
  color: #6e4d32;
  font-size: 0.85em;
}
.shutter-flash {
  position: absolute;
  inset: 0;
  background: white;
  animation: cam-flash 0.32s ease-out forwards;
}
@keyframes cam-flash {
  0% {
    opacity: 0.92;
  }
  100% {
    opacity: 0;
  }
}
.cam-top {
  position: absolute;
  top: var(--base);
  left: var(--pad);
  right: var(--hud-right);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6em;
  flex-wrap: wrap;
}
.cam-top-left,
.cam-top-right {
  display: flex;
  align-items: center;
  gap: 0.48em;
  flex-wrap: wrap;
}
.cam-pill,
.cam-icon-btn {
  display: flex;
  align-items: center;
  gap: 0.35em;
  padding: 0.46em 0.92em;
  border-radius: 2em;
  background: #fffbeae8;
  border: 0.14em solid #fffdf5;
  color: #6c4b31;
  box-shadow: 0 0.18em 0 #ddc99d;
  font-size: 0.92em;
  white-space: nowrap;
}
.cam-pill b {
  background: #38b795;
  color: #fff;
  border-radius: 1em;
  padding: 0.05em 0.48em;
  font-size: 0.85em;
}
.cam-pill svg,
.cam-icon-btn svg {
  width: 1.2em;
  height: 1.2em;
  stroke-width: 2.4;
}
.cam-icon-btn.on {
  background: #ffda6e;
  color: #6d4116;
  box-shadow: 0 0.18em 0 #dfa941;
}
.lens-switch {
  display: inline-flex;
  align-items: center;
  padding: 0.18em;
  border-radius: 2em;
  background: #fffbeae8;
  border: 0.14em solid #fffdf5;
  box-shadow: 0 0.18em 0 #ddc99d;
  pointer-events: auto;
}
.lens-opt {
  padding: 0.3em 0.78em;
  border-radius: 1.6em;
  color: #7c5838;
  font-size: 0.88em;
  font-weight: 800;
  white-space: nowrap;
}
.lens-opt.on {
  background: #38b795;
  color: #fff;
  box-shadow: 0 0.1em 0 #268c70;
}
.cam-meta {
  padding: 0.38em 0.85em;
  border-radius: 2em;
  background: #4e3b2ab8;
  color: #fffced;
  font-size: 0.84em;
  white-space: nowrap;
}
.selfie-banner {
  position: absolute;
  top: calc(var(--base) + 3.1em);
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 0.42em;
  padding: 0.44em 1.05em;
  border-radius: 2em;
  background: #fff8e2f0;
  border: 0.14em solid #fffdf7;
  color: #6b451f;
  font-size: 0.88em;
  font-weight: 800;
  box-shadow: 0 0.22em 0.8em #3e2b1730;
  white-space: nowrap;
  animation: pop-in 0.2s ease-out;
}
.selfie-banner svg {
  width: 1.15em;
  height: 1.15em;
  color: #36b593;
  stroke-width: 2.5;
}
.restore-ui {
  position: absolute;
  top: var(--base);
  right: var(--hud-right);
}
.shot-card {
  position: absolute;
  right: var(--hud-right);
  top: calc(var(--base) + 3.4em);
  width: 10.5em;
  padding: 0.45em;
  border-radius: 1.15em;
  background: #fffbece8;
  border: 0.16em solid #fffdf6;
  box-shadow: 0 0.35em 1.2em #39291944;
  animation: pop-in 0.2s ease-out;
  pointer-events: auto;
}
.shot-card img {
  width: 100%;
  border-radius: 0.7em;
  cursor: pointer;
  pointer-events: auto;
}
.shot-actions {
  display: flex;
  gap: 0.35em;
  margin-top: 0.4em;
}
.mini-pill {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25em;
  padding: 0.34em 0.4em;
  border-radius: 1em;
  background: #37b897;
  color: white;
  font-size: 0.8em;
}
.mini-pill:last-child {
  background: #f3e8ce;
  color: #725033;
}
.mini-pill svg {
  width: 1em;
  height: 1em;
}
.cam-bottom {
  position: absolute;
  left: var(--pad);
  right: var(--pad);
  bottom: max(12px, 2.4vh);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 0.9em;
}
.cam-deck {
  border-radius: 1.5em;
  padding: 0.56em 0.88em 0.52em;
  max-width: min(76vw, 44em);
  pointer-events: auto;
}
.cam-tabs {
  display: flex;
  justify-content: center;
  gap: 0.32em;
  margin-bottom: 0.48em;
}
.cam-tabs button {
  display: flex;
  align-items: center;
  gap: 0.28em;
  padding: 0.32em 0.74em;
  border-radius: 1.2em;
  color: #845e3c;
  font-size: 0.86em;
  white-space: nowrap;
}
.cam-tabs button svg {
  width: 1.1em;
  height: 1.1em;
  stroke-width: 2.3;
}
.cam-tabs button.on {
  background: #ffda6e;
  color: #6c4116;
  box-shadow: 0 0.14em 0 #e6ae49;
}
.cam-strip {
  display: flex;
  align-items: center;
  gap: 0.4em;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 0.1em;
}
.cam-opt {
  flex: none;
  padding: 0.38em 0.82em;
  border-radius: 1.1em;
  background: #f5ebd4;
  color: #765232;
  font-size: 0.86em;
  white-space: nowrap;
}
.cam-opt.with-icon {
  display: inline-flex;
  align-items: center;
  gap: 0.3em;
}
.cam-opt.with-icon svg {
  width: 1em;
  height: 1em;
}
.cam-opt.icon-only {
  padding: 0.38em 0.54em;
  display: grid;
  place-items: center;
}
.cam-opt.icon-only svg {
  width: 1.15em;
  height: 1.15em;
}
.cam-opt.on {
  background: #38b795;
  color: white;
}
.cam-status {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 0.35em;
  padding: 0.36em 0.82em;
  border-radius: 1.1em;
  background: #eef7f1;
  color: #267860;
  font-size: 0.84em;
  font-weight: 700;
  white-space: nowrap;
}
.cam-status svg {
  width: 1.1em;
  height: 1.1em;
}
.cam-sep {
  width: 1px;
  height: 1.4em;
  background: #e1d0a8;
  flex: none;
}
.cam-tip {
  margin: 0.38em 0 0;
  text-align: center;
  font-size: 0.74em;
  color: #997450;
  font-weight: 600;
}
.cam-shoot-group {
  display: flex;
  align-items: center;
  gap: 0.55em;
  flex: none;
}
.flip-btn {
  flex: none;
  width: 3.1em;
  height: 3.1em;
  border-radius: 50%;
  background: #fffbeae8;
  border: 0.14em solid #fffdf5;
  color: #6c4b31;
  display: grid;
  place-items: center;
  box-shadow:
    0 0.2em 0 #d8c499,
    0 0.35em 0.9em #33261a33;
}
.flip-btn svg {
  width: 1.45em;
  height: 1.45em;
  stroke-width: 2.3;
}
.shutter-btn {
  flex: none;
  width: 4.5em;
  height: 4.5em;
  border-radius: 50%;
  background: #fffdf6;
  padding: 0.34em;
  box-shadow:
    0 0.25em 0 #d8c499,
    0 0.5em 1.2em #33261a44;
}
.shutter-btn span {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: linear-gradient(180deg, #ff8f65, #ee6445);
  color: white;
  display: grid;
  place-items: center;
  box-shadow: inset 0 0.12em 0 #ffbe9e;
}
.shutter-btn svg {
  width: 1.85em;
  height: 1.85em;
  stroke-width: 2.5;
}
@media (max-width: 780px), (max-height: 480px) {
  .cam-meta,
  .cam-tip,
  .cam-icon-btn span {
    display: none;
  }
  .cam-deck {
    max-width: calc(100vw - 9.8em);
    padding: 0.44em 0.65em;
  }
  .flip-btn {
    width: 2.65em;
    height: 2.65em;
  }
  .shutter-btn {
    width: 3.8em;
    height: 3.8em;
  }
}
</style>
