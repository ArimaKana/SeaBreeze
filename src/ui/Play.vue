<script setup>
import { ref, computed, inject, onMounted, onBeforeUnmount } from 'vue'
import { DAYS_PER_SEASON, formatDate, formatHour } from '../game/clock.js'
import {
  Map as MapIcon,
  MoonStar,
  Sunset,
  Layers,
  Hand,
  Camera,
  DoorOpen,
  ChevronsUp,
  Flower2,
  Sun,
  Leaf,
  Snowflake,
  Cloud,
  CloudRain,
  CloudSnow,
  Aperture,
  TramFront,
  RollerCoaster,
  Users,
} from 'lucide-vue-next'
import { NEWS } from '../game/news.js'
import { tools, plants } from '../game/catalog.js'
import { filterCss } from '../game/camera.js'
import { STUNTS } from '../game/coaster.js'
import { createIsland } from '../scene/island.js'
import Icon from './Icon.vue'
import MapView from './Map.vue'
import Workshop from './Workshop.vue'
import PartyHud from './PartyHud.vue'
import CameraHud from './CameraHud.vue'
import VisitorChat from './VisitorChat.vue'
const { game } = defineProps({ game: Object })
const { inToy, user } = inject('toy')
const { s, ui } = game
const emit = defineEmits(['ready', 'fail', 'edit'])
const sky = ref(),
  canvas = ref(),
  loaded = ref(false)
let cleanup,
  disposed = false
const clock = computed(() => formatHour(ui.hour))
const date = computed(() => formatDate(ui))
const seasonIcon = { 春: Flower2, 夏: Sun, 秋: Leaf, 冬: Snowflake }
const weatherIcon = { sunny: Sun, cloudy: Cloud, rain: CloudRain, snow: CloudSnow }
const cameraFilter = computed(() => (ui.camera ? filterCss(ui.camera.filter) : 'none'))
const jumpLabel = computed(() => ui.activity?.waiting ? '离开' : ui.activity ? '下来' : '跳跃')
const stuntLabel = computed(() => STUNTS[ui.activity?.course?.sections[ui.activity.car.index].feature]?.label)
function keyup(e) {
  game.keys.delete(e.code)
}
function blur() {
  game.resetMove()
  game.save(true)
}
function hide() {
  if (document.hidden) blur()
}
onMounted(async () => {
  try {
    cleanup = await createIsland(canvas.value, game, sky.value)
    if (disposed) {
      cleanup()
      return
    }
    loaded.value = true
    emit('ready')
    // Without the account's save there is no telling what it has already read.
    if (!user.detached) game.announce(NEWS[0].version)
    window.addEventListener('keydown', game.keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('pagehide', blur)
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', hide)
  } catch (e) {
    emit('fail', e)
  }
})
onBeforeUnmount(() => {
  disposed = true
  cleanup?.()
  window.removeEventListener('keydown', game.keydown)
  window.removeEventListener('keyup', keyup)
  window.removeEventListener('pagehide', blur)
  window.removeEventListener('blur', blur)
  document.removeEventListener('visibilitychange', hide)
})
const ready = computed(() => game.journal.tasks().some((t) => !t.done && t.n === t.goal))
const quick = [
  ['tea', '茶会', 'T'],
  ['cook', '烹饪', 'K'],
  ['journal', '手账', 'J'],
  ['bag', '背包', 'I'],
  ['wardrobe', '换装', 'C'],
  ['build', '建造', 'B'],
  ['home', '房屋', 'H'],
  ['settings', '设置', 'Esc'],
]
const knob = ref({ x: 0, z: 0 })
function joystick(e) {
  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
  const r = e.currentTarget.getBoundingClientRect(),
    x = (e.clientX - r.left - r.width / 2) / (r.width * 0.332),
    z = (e.clientY - r.top - r.height / 2) / (r.height * 0.332),
    len = Math.max(1, Math.hypot(x, z))
  knob.value = { x: x / len, z: z / len }
  Object.assign(game.stick, knob.value)
}
function release() {
  knob.value = { x: 0, z: 0 }
  Object.assign(game.stick, knob.value)
}
// The action fires on press, not on release, so a held button can keep sowing.
function press() {
  game.hold(true)
  game.action()
}
</script>
<template>
  <main class="play" :class="{ 'in-toy': inToy, 'in-camera': !!ui.camera }">
    <canvas ref="sky" class="sky" :style="{ filter: cameraFilter }" aria-hidden="true"></canvas>
    <canvas
      class="world"
      :class="{ look: (ui.chase && !ui.inside && ui.mode === 'walk') || !!ui.camera }"
      :style="{ filter: cameraFilter }"
      ref="canvas"
      aria-label="3D 海岛场景"
    ></canvas>
    <div v-if="!loaded" class="loading"><img src="/isle.svg" width="77" />正在上岛…</div>
    <template v-else>
      <template v-if="ui.mode === 'walk' && ui.panel !== 'home' && !ui.camera">
        <div
          class="visitor-nametags"
          v-if="!ui.inside && !ui.party && !ui.panel && ui.visitorTags?.length"
          aria-hidden="true"
        >
          <span
            v-for="tag in ui.visitorTags"
            :key="tag.id"
            class="visitor-nametag"
            :class="{ near: tag.near }"
            :style="{ left: tag.left + '%', top: tag.top + '%' }"
          >
            {{ tag.name }}
          </span>
        </div>
        <div class="island-info" v-if="!ui.party">
          <button
            class="time-badge cream"
            @click="game.advanceTime()"
            aria-label="快进 3 小时"
            :aria-description="date + ' ' + clock"
            :title="'点击快进 3 小时 · 30 分钟一个昼夜 · 每季 ' + DAYS_PER_SEASON + ' 天'"
          >
            <CloudRain v-if="ui.weather === 'rain'" class="art weather-rain" />
            <CloudSnow v-else-if="ui.weather === 'snow'" class="art weather-snow" />
            <MoonStar v-else-if="ui.hour < 5 || ui.hour >= 19.5" class="art moon" />
            <Sunset v-else-if="ui.hour < 7 || ui.hour >= 17" class="art dusk" />
            <Cloud v-else-if="ui.weather === 'cloudy'" class="art weather-cloud" />
            <Icon v-else id="sun" />
            <div>
              <b>{{ clock }}</b>
              <div class="badge-meta">
                <span class="island-date" :data-season="ui.season">
                  <component :is="seasonIcon[ui.season]" aria-hidden="true" />{{ date }}
                </span>
                <span class="weather-tag" :data-weather="ui.weather">{{ ui.weatherName }}</span>
              </div>
            </div>
          </button>
          <div v-if="ui.inside" class="exit-room cream">
            <button @click="game.door()"><DoorOpen /> 出门</button>
            <button v-if="ui.hasLoft" @click="game.stairs()"><Layers />{{ ui.upstairs ? '下楼' : '上楼' }}</button>
            <button title="打开相机拍照 (P)" aria-label="拍照" @click="game.openCamera()"><Aperture />拍照</button>
          </div>
          <div v-else class="corner">
            <button class="minimap cream" title="地图 (M)" aria-label="地图" @click="game.panel('map')">
              <MapView :game="game" /><i><MapIcon /></i>
            </button>
            <div class="corner-bar">
              <button
                class="view-switch cream"
                :class="{ on: ui.chase }"
                :aria-pressed="ui.chase"
                :title="ui.chase ? '切换为俯瞰视角 (V)' : '切换为第三人称追尾视角 (V)'"
                @click="game.toggleView()"
              >
                <Camera />追尾视角
              </button>
              <button
                class="view-switch cream"
                title="打开相机拍照 (P)"
                aria-label="拍照"
                @click="game.openCamera()"
              >
                <Aperture />拍照
              </button>
              <button
                class="view-switch cream weather-btn"
                :data-weather="ui.weather"
                title="查看小岛天气与预报"
                aria-label="天气"
                @click="game.panel('weather')"
              >
                <component :is="weatherIcon[ui.weather] || Sun" />{{ ui.weatherName }}
              </button>
              <button
                class="corner-chip cream visitor-btn"
                :title="
                  ui.visitorPhase === 'quiet' && ui.visitorTarget > 0
                    ? `海岛访客 · 独处时光 (0/${ui.visitorMax})`
                    : `海岛访客 · ${ui.visitorTier} (${ui.visitorCount}/${ui.visitorMax})`
                "
                aria-label="访客"
                @click="game.panel('visitors')"
              >
                <Users />访客 {{ ui.visitorCount }}
              </button>
            </div>
          </div>
        </div>
        <nav class="quick" v-if="!ui.party">
          <button
            v-for="[id, label, k] in quick"
            :key="id"
            :aria-label="ui.inside && id === 'build' ? '装修' : label"
            :title="label + ' (' + k + ')'"
            @click="
              id === 'build'
                ? game.build()
                : id === 'tea'
                  ? game.openTea()
                  : id === 'cook'
                    ? game.openCook()
                    : game.panel(id)
            "
          >
            <i v-if="id === 'journal' && ready" class="ready-prize"></i>
            <span class="cream"><Icon :id="id" /></span><b>{{ ui.inside && id === 'build' ? '装修' : label }}</b>
          </button>
        </nav>
        <div class="tram-ride cream line" v-if="ui.activity?.kind === 'tram'">
          <b class="line"><TramFront />{{ ui.activity.line }} 号{{ ui.activity.loop ? '环线' : '线' }}</b>
          <span v-if="ui.activity.waiting">{{ ui.activity.station + 1 }} 号站候车 · 到站自动上车</span>
          <span v-else-if="ui.activity.at >= 0">停靠 {{ ui.activity.at + 1 }} 号站</span>
          <span v-else>下一站 {{ ui.activity.next + 1 }} 号站</span>
        </div>
        <div class="tram-ride coaster-ride cream line" v-else-if="ui.activity?.kind === 'coaster'">
          <b class="line"><RollerCoaster />{{ stuntLabel || '过山车' }}</b>
          <span>{{ ui.activity.dwell > 0 ? (ui.activity.laps ? '回站停靠' : '准备出发') : '第 ' + (ui.activity.laps + 1) + ' 圈' }}</span>
          <span>{{ ui.activity.speed.toFixed(1) }} 格/秒</span>
        </div>
        <div class="dock cream" v-else-if="!ui.party && !ui.visitorChat">
          <button
            v-for="(t, i) in tools"
            :key="t.id"
            :class="{ active: ui.tool === t.id }"
            :title="t.name + ' · ' + t.tip"
            :aria-label="t.name"
            :aria-pressed="ui.tool === t.id"
            @click="game.tool(t.id)"
          >
            <Icon :id="t.id" /><kbd>{{ i + 1 }}</kbd>
            <span v-if="ui.tool === t.id">{{ ui.seed ? plants[ui.seed] : t.name }}</span>
          </button>
        </div>
        <div class="actions">
          <b v-if="ui.boost > 0 && !ui.party" class="rush">汽水加速 {{ Math.ceil(ui.boost) }}s</b>
          <div class="movement" v-if="!ui.party">
            <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>
            {{ ui.activity?.waiting ? '取消候车' : ui.activity?.car ? '下车' : ui.chase ? '移动 · 拖动鼠标转视角' : '跑步' }}
          </div>
          <button
            class="jump"
            :aria-label="jumpLabel"
            :title="jumpLabel + ' (Space)'"
            :class="{ airborne: ui.air }"
            @pointerdown="game.jump()"
            @click="
              (e) => {
                if (!e.detail) game.jump()
              }
            "
          >
            <kbd>空格</kbd><ChevronsUp />{{ jumpLabel }}
          </button>
          <button
            v-if="!ui.party"
            class="act"
            :class="{ bite: ui.fishing?.bite }"
            @pointerdown="press()"
            @pointerup="game.hold(false)"
            @pointerleave="game.hold(false)"
            @pointercancel="game.hold(false)"
            @click="
              (e) => {
                if (!e.detail) game.action()
              }
            "
          >
            <kbd>E</kbd><Hand />{{ ui.action }}
          </button>
        </div>
        <div
          class="stick"
          @pointerdown="
            (e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              joystick(e)
            }
          "
          @pointermove="joystick"
          @lostpointercapture="release"
        >
          <b :style="{ transform: 'translate(' + knob.x * 82 + '%,' + knob.z * 82 + '%)' }"></b>
        </div>
        <div v-if="ui.flash" :key="ui.flash" class="earned">{{ ui.flash }}</div>
      </template>
      <div
        v-if="ui.crossing"
        class="door-fade"
        :style="{ opacity: Math.min(1, (ui.crossing.elapsed - 0.17) * 5.8, (0.68 - ui.crossing.elapsed) * 4.8) }"
      ></div>
      <CameraHud :game="game" />
      <Workshop :game="game" @edit="emit('edit')" />
      <PartyHud :game="game" />
      <VisitorChat :game="game" />
      <div
        class="toast"
        v-if="ui.toast && ui.party?.phase !== 'result' && !ui.visitorChat"
        :key="ui.toast"
        :class="{ alert: ui.fishing?.bite }"
      >
        {{ ui.toast }}
      </div>
    </template>
  </main>
</template>
