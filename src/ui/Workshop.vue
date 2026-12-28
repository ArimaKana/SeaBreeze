<script setup>
import { ref, computed, watch, nextTick, inject } from 'vue'
import {
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  Undo2,
  RotateCw,
  Plus,
  Minus,
  Map as MapIcon,
  ArrowUpRight,
  House,
  MapPinned,
  Sprout,
  Grid2x2,
  Construction,
  Trash2,
  Settings,
  Volume2,
  VolumeX,
  Save,
  UserRound,
  DoorOpen,
  Maximize,
  Minimize,
  BookOpen,
  Armchair,
  BrickWall,
  Layers,
  Mountain,
  ArrowUpFromLine,
  ArrowDownToLine,
  Equal,
  Move,
  Backpack,
  Camera,
  Frame,
  Coffee,
  Recycle,
  Megaphone,
  CloudSun,
  Images,
  Aperture,
  FerrisWheel,
  RollerCoaster,
  TramFront,
  Route,
  Users,
  Flame,
} from 'lucide-vue-next'
import {
  tools,
  plants,
  rooms,
  spaces,
  housePlan,
  houseStyles,
  furniture,
  furnitureSubs,
  gardenSubs,
  facilities,
  tramParts,
  themes,
  floors,
  names,
  size,
  showcase,
  accepts,
} from '../game/catalog.js'
import { DAYS_PER_SEASON } from '../game/clock.js'
import { CROPS } from '../game/farm.js'
import { levelAt } from '../game/landform.js'
import { entry, stairSize } from '../game/world.js'
import MapView from './Map.vue'
import CoasterTools from './CoasterTools.vue'
import Icon from './Icon.vue'
import Journal from './Journal.vue'
import Party from './Party.vue'
import Bin from './Bin.vue'
import Cook from './Cook.vue'
import Surface from './Surface.vue'
import News from './News.vue'
import Weather from './Weather.vue'
import Album from './Album.vue'
import Visitors from './Visitors.vue'
import { stickers } from './stickers.js'
import { lookImage } from './lookImages.js'
import { housingCosts } from '../game/journal.js'
const { game } = defineProps({ game: Object })
const { s, ui } = game
const toy = inject('toy')
const user = toy.user
const emit = defineEmits(['edit'])
const list = ref(),
  left = ref(false),
  right = ref(false),
  bag = ref('采集'),
  full = ref(false)
const landIcons = { raise: ArrowUpFromLine, lower: ArrowDownToLine, flatten: Equal }
const coarse = !!window.matchMedia?.('(pointer: coarse)').matches
const hasGoods = computed(() => Object.keys(s.bag).length > 0)
const hoverHeight = computed(() => {
  void ui.shapeRevision
  return ui.target ? levelAt(s.island, ui.target.x, ui.target.z) : null
})
const tabs = {
  地形: Mountain,
  地面: Layers,
  植物: Sprout,
  庭院: House,
  游乐园: FerrisWheel,
  过山车: RollerCoaster,
  电车: TramFront,
  墙体: BrickWall,
  家具: Armchair,
  移动: Move,
  拆除: Trash2,
}
const titles = {
  settings: '设置',
  journal: '小岛手账',
  bag: '随身背包',
  home: '我的房屋',
  map: '小岛地图',
  help: '游玩指南',
  display: '鱼虫陈列',
  party: '海风茶话会',
  bin: '回收箱',
  cook: '灶台烹饪',
  surface: '摆盘装饰',
  news: '更新公告',
  weather: '小岛天气',
  album: '我的相册',
  visitors: '海岛访客',
}
const takes = { bowl: '鱼', frame: '鱼或昆虫', vivarium: '昆虫' }
// Crops first, the ones in season at the front; flowers and trees below.
const cropList = computed(() =>
  Object.entries(CROPS)
    .map(([id, crop]) => ({ id, ...crop, now: crop.season === ui.season }))
    .sort((a, b) => Number(b.now) - Number(a.now)),
)
const greenery = Object.fromEntries(Object.entries(plants).filter(([id]) => !CROPS[id]))
const expansion = computed(() => {
  void ui.revision
  return housingCosts[s.house.level]
})
const icon = {
  journal: BookOpen,
  bag: Backpack,
  home: House,
  map: MapIcon,
  settings: Settings,
  help: BookOpen,
  display: Frame,
  party: Coffee,
  bin: Recycle,
  cook: Flame,
  surface: Armchair,
  news: Megaphone,
  weather: CloudSun,
  album: Images,
  visitors: Users,
}
// The showcase being managed, with what is in it and what else the bag could add.
const shown = computed(() => {
  void ui.revision
  const o = game.displayItem()
  if (!o) return null
  const list = (o.show || []).map((entry) => ({ ...entry }))
  return {
    id: o.id,
    list,
    size: showcase[o.id].size,
    full: list.length >= showcase[o.id].size,
    takes: takes[o.id],
    options: Object.keys(s.bag).filter((name) => accepts(o.id, name)),
  }
})
const choices = computed(() => game.choices())
const choiceCount = computed(() => Object.keys(choices.value).length)
const facilityTotal = Object.keys(facilities).length
const linkError = computed(() => {
  void ui.revision
  void ui.groundRevision
  if (ui.tab !== '电车' || !ui.linking || !ui.trackFrom || ui.pick !== 'tramTrack' || !ui.target) return ''
  return game.trackPlan(ui.trackFrom, ui.target).error || ''
})
const rail = computed(() => {
  void ui.groundRevision
  const { nodes, stops, byStop, lines } = game.trams
  const loops = lines.filter((l) => l.loop).length
  const pending = stops - byStop.size
  const tip = stops < 2 ? '用同层轨道连通两座车站就能发车'
    : pending ? `还有 ${pending} 座车站未通车，请检查断轨和高度`
    : `往返线 ${lines.length - loops} 条 · 环线 ${loops} 条 · 空手点站牌乘车`
  return { tracks: nodes.size, stops, count: lines.length, tip }
})
const house = computed(() => {
  void ui.revision
  return { ...rooms[s.house.level], ...housePlan(s.house.level, s.house.space || 'large') }
})
const selectedSpace = computed(() => {
  void ui.revision
  return s.house.space || 'large'
})
const nextHouse = computed(() => {
  void ui.revision
  if (!rooms[s.house.level + 1]) return null
  return housePlan(s.house.level + 1, selectedSpace.value)
})
function planSize(id) {
  const plan = housePlan(s.house.level, id)
  return `${plan.w} × ${plan.h}`
}
const selectedStyle = computed(() => {
  void ui.revision
  return s.house.style
})
const facadeImage = (style) => lookImage('home-' + s.house.level + '-' + style)
const moving = computed(() => ui.tab === '选址')
const grid = computed(() =>
  (ui.pick === 'stairs' ? stairSize(ui.rot) : size(ui.pick, ui.rot)).join(' × '),
)
const buildTitle = computed(() => (moving.value ? '房屋选址' : ui.inside ? '室内装修' : '海岛建造'))
function itemImage(id) {
  return lookImage('object-' + id)
}
function measure() {
  const el = list.value
  left.value = el && el.scrollLeft > 3
  right.value = el && el.scrollWidth - el.clientWidth - el.scrollLeft > 3
}
function slide(sign) {
  list.value?.scrollBy({ left: sign * list.value.clientWidth * 0.81, behavior: 'smooth' })
}
watch(
  () => [ui.tab, ui.sub, ui.theme, ui.mode],
  async () => {
    await nextTick()
    if (list.value) list.value.scrollLeft = 0
    measure()
  },
)
watch(choices, async (next) => {
  if (ui.mode === 'build' && !ui.lifted && !['拆除', '移动'].includes(ui.tab)) {
    const ids = Object.keys(next)
    if (!ids.length) ui.pick = ''
    else if (!next[ui.pick]) ui.pick = ids[0]
  }
  await nextTick()
  measure()
})
function select(id) {
  ui.linking = false
  ui.trackFrom = null
  ui.pick = id
  ui.rot = 0
  game.sound()
}
function equip(id) {
  game.panel()
  game.tool(id)
}
function openBag(id) {
  if (!ui.inside) game.seed(id)
}
function save() {
  game.panel()
  game.save(true)
  if (!ui.toast) game.note(user.status)
  game.sound(2)
}
function audio() {
  s.sound = !s.sound
  ui.sound = s.sound
  game.save(true)
  game.sound()
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
    full.value = !!document.fullscreenElement
  } catch {
    game.note('此浏览器不支持全屏模式')
  }
}
function changeZoom(v) {
  game.zoom(v)
  game.save(true)
}
function adjustStairs() {
  game.build()
  game.tab('移动')
  game.note('点击楼梯，再点新位置；按 R 旋转')
}
const canFull = !!document.fullscreenEnabled
</script>
<template>
  <template v-if="ui.mode === 'build'">
    <div class="build-head">
      <b class="cream"><Construction />{{ buildTitle }}</b>
      <div class="line">
        <button v-if="!ui.inside" class="pill" @click="game.panel('map')" title="地图"><MapIcon /></button>
        <button class="pill" @click="game.zoom(-0.12)" title="缩小"><Minus /></button>
        <button class="pill" @click="game.zoom(0.12)" title="放大"><Plus /></button>
        <button
          v-if="!moving"
          class="pill"
          :disabled="!ui.undo && !ui.lifted && !ui.trackFrom && !ui.coaster"
          @click="game.undo()"
          title="撤销 (Z)"
        >
          <Undo2 />{{ ui.lifted ? '放回' : '撤销' }}
        </button>
        <button v-if="!moving" class="pill" @click="game.cancelBuild()"><X />取消</button>
        <button class="pill primary" @click="game.finish()">
          <component :is="moving ? X : Check" />{{ moving ? '取消' : '完成' }}
        </button>
      </div>
    </div>
    <div v-if="moving" class="moving-hint cream">
      <MapPinned /><b>点击空地安放小屋</b><span>需 5 × 3 格，门前留一格</span>
    </div>
    <div v-else class="tray cream">
      <div v-if="ui.tab !== '过山车'" class="build-info">
        <p v-if="ui.tab === '拆除'">
          拆除 · {{ ui.brush }} × {{ ui.brush }}
          <span>{{ game.coaster.routes.size && !ui.inside ? '碰到过山车会拆除整条线路，可撤销' : '拖动批量拆除，点击地面恢复原状' }}</span>
        </p>
        <p v-else-if="ui.tab === '地形'">
          {{ choices[ui.pick] }} · {{ ui.brush }} × {{ ui.brush }}
          <span>{{ hoverHeight === null ? '选择地块' : '当前高度 ' + hoverHeight + ' 层' }}</span>
        </p>
        <p v-else-if="ui.tab === '移动' && !ui.lifted">
          {{ ui.inside && ui.hasLoft ? '选择要移动的物件或楼梯' : '选择要移动的物件' }}
        </p>
        <p v-else-if="ui.tab === '游乐园' && !choiceCount">游乐设施需先在手作页解锁</p>
        <p v-else-if="ui.tab === '电车'">
          {{ choices[ui.pick] }}
          <span v-if="ui.pick === 'tramStop'">点陆地或轨道设站 · 旁边留一格建站台</span>
          <span v-else-if="ui.linking" :class="{ 'link-error': !!linkError }">{{
            !ui.trackFrom ? '点一格选起点' : linkError || '再点终点自动连线'
          }}</span>
          <span v-else>{{ coarse ? '点格子铺轨' : '点击或拖动铺轨' }} · 自动转弯 · 可铺上栈桥</span>
        </p>
        <p v-else-if="ui.tab === '植物'">
          {{ choices[ui.pick] }}
          <span v-if="!ui.range"
            >{{ coarse ? '点一下种一株' : '拖动可以连着种' }}{{ CROPS[ui.pick] ? ' · 从幼苗长起' : '' }}</span
          >
          <span v-else-if="!ui.plantFrom">点一格选起点</span>
          <span v-else-if="!ui.plantTo">再点一格选终点 · 点起点取消</span>
          <span v-else
            >再点一次确认 · 种下 {{ ui.plantCount?.planted }} 株<template v-if="ui.plantCount?.skipped">，跳过 {{ ui.plantCount.skipped }} 格</template></span
          >
        </p>
        <p v-else>
          {{ choices[ui.pick] || names[ui.pick] }} <span> {{ ui.tab === '墙体' ? '相邻自动转角' : grid }} </span>
        </p>
        <button
          v-if="ui.tab === '电车' && ui.pick === 'tramTrack'"
          class="pill"
          :class="{ primary: ui.linking }"
          :aria-pressed="ui.linking"
          @click="ui.linking = !ui.linking; ui.trackFrom = null; game.sound()"
        >
          <Route />自动连线
        </button>
        <button
          v-if="ui.tab === '植物'"
          class="pill"
          :class="{ primary: ui.range }"
          :aria-pressed="ui.range"
          @click="game.range(!ui.range)"
        >
          <Grid2x2 />种一片
        </button>
        <button
          v-if="ui.tab === '游乐园' && choiceCount > 0 && choiceCount < facilityTotal"
          class="pill"
          @click="game.openJournal('手作', '设施')"
        >
          <BookOpen />手作解锁 ({{ choiceCount }}/{{ facilityTotal }})
        </button>
        <button
          v-if="!tramParts[ui.pick] && (ui.lifted || (!['地面', '地形', '拆除', '植物', '移动'].includes(ui.tab) && ui.pick))"
          class="pill"
          @click="ui.rot = (ui.rot + 1) % 4"
        >
          <RotateCw />旋转 {{ ui.rot * 90 }}°
        </button>
      </div>
      <div class="line groups">
        <button v-for="tab in game.categories()" :key="tab" :class="{ on: ui.tab === tab }" @click="game.tab(tab)">
          <component :is="tabs[tab]" />{{ tab }}
        </button>
      </div>
      <div v-if="ui.tab === '家具'" class="subs-wrap">
        <div class="line subs themes">
          <button
            v-for="t in themes"
            :key="t.name"
            :class="{ on: ui.theme === t.name }"
            @click="game.theme(t.name)"
          >
            <span class="wide">{{ t.name }}</span><span class="tight">{{ t.short }}</span>
          </button>
        </div>
        <div v-if="ui.theme === themes[0].name" class="line subs">
          <button
            v-for="category in furnitureSubs"
            :key="category"
            :class="{ on: ui.sub === category }"
            @click="game.tab('家具', category)"
          >
            {{ category }}
          </button>
        </div>
      </div>
      <div v-else-if="ui.tab === '庭院'" class="subs-wrap">
        <div class="line subs">
          <button
            v-for="category in gardenSubs"
            :key="category"
            :class="{ on: ui.sub === category }"
            @click="game.tab('庭院', category)"
          >
            {{ category }}
          </button>
        </div>
      </div>
      <CoasterTools v-if="ui.tab === '过山车'" :game="game" />
      <div v-else-if="ui.tab === '拆除'" class="relief line">
        <b>笔刷</b>
        <button
          v-for="n in [1, 3, 5]"
          :key="n"
          class="pill"
          :class="{ primary: ui.brush === n }"
          :aria-pressed="ui.brush === n"
          @click="ui.brush = n"
        >
          {{ n }} × {{ n }}
        </button>
      </div>
      <div v-else-if="ui.tab === '移动'" class="trash">
        <Move /> {{ tramParts[ui.pick] ? '点击新位置，轨道会自动连接' : ui.lifted ? (ui.pick === 'stairs' ? '点击空地放下楼梯，可按旋转调整朝向' : '点击空地放下，也可以原地旋转') : '先点选物件，再点击新位置' }}
      </div>
      <div v-else-if="ui.tab === '游乐园' && !choiceCount" class="trash facility-lock">
        <FerrisWheel /> 游乐设施需先在「小岛手账 → 手作」中集齐材料解锁
        <button class="pill primary" @click="game.openJournal('手作', '设施')"><BookOpen />前往手作解锁</button>
      </div>
      <div v-else-if="ui.tab === '地形'" class="relief line">
        <button
          class="pill"
          v-for="(label, id) in choices"
          :key="id"
          :class="{ primary: ui.pick === id }"
          :aria-pressed="ui.pick === id"
          @click="select(id)"
        >
          <component :is="landIcons[id]" />{{ label }}
        </button>
        <b>笔刷</b>
        <button
          v-for="n in [1, 3, 5]"
          :key="n"
          class="pill"
          :class="{ primary: ui.brush === n }"
          :aria-pressed="ui.brush === n"
          @click="ui.brush = n"
        >
          {{ n }} × {{ n }}
        </button>
      </div>
      <div v-else-if="ui.tab === '电车'" class="line tram-tools">
        <button
          v-for="(label, id) in choices"
          :key="id"
          class="sample"
          :class="{ on: ui.pick === id }"
          :aria-pressed="ui.pick === id"
          @click="select(id)"
        >
          <img :src="itemImage(id)" alt="" draggable="false" />
          <span>{{ label }}</span>
        </button>
        <div class="tram-ticket line">
          <img :src="itemImage('tramCar')" alt="" />
          <div aria-live="polite">
            <b>轨道 {{ rail.tracks }} 格 · 车站 {{ rail.stops }} 座 · {{ rail.count }} 条线通车</b>
            <div>{{ rail.tip }}</div>
          </div>
        </div>
      </div>
      <div v-else class="shelf">
        <button :disabled="!left" @click="slide(-1)" aria-label="上一页"><ChevronLeft /></button>
        <div
          ref="list"
          class="items"
          @scroll="measure"
          @wheel.prevent="(e) => (list.scrollLeft += e.deltaY + e.deltaX)"
        >
          <button
            class="sample"
            v-for="(label, id) in choices"
            :key="id"
            :class="{ on: ui.pick === id }"
            @click="select(id)"
          >
            <img :class="{ square: floors[id] }" :src="itemImage(id)" :alt="''" draggable="false" />
            <span>{{ label }}</span>
          </button>
        </div>
        <button :disabled="!right" @click="slide(1)" aria-label="下一页"><ChevronRight /></button>
      </div>
    </div>
  </template>
  <div
    class="shade"
    :class="{ showcase: ui.panel === 'home' && !ui.inside && ui.mode === 'walk' }"
    v-if="ui.panel"
    @pointerdown.self="game.panel()"
  >
    <section :class="['window', 'w-' + ui.panel]" role="dialog" :aria-label="titles[ui.panel]">
      <header>
        <h2><component :is="icon[ui.panel]" />{{ titles[ui.panel] }}</h2>
        <button aria-label="关闭" class="round" @click="game.panel()"><X /></button>
      </header>
      <div v-if="ui.panel === 'bag'" class="line bag-bar">
        <div class="line groups bag-tabs" role="group" aria-label="背包分类">
          <button
            v-for="tab in ['采集', '幼苗', '工具']"
            :key="tab"
            :class="{ on: bag === tab }"
            :aria-pressed="bag === tab"
            @click="bag = tab"
          >
            {{ tab }}
          </button>
        </div>
        <button v-if="bag === '采集' && hasGoods" class="pill primary" @click="game.openJournal('出货')">
          前往出货<ArrowUpRight />
        </button>
      </div>
      <div class="content" :key="ui.panel === 'bag' ? bag : ui.panel">
        <Journal v-if="ui.panel === 'journal'" :game="game" />
        <Party v-else-if="ui.panel === 'party'" :game="game" />
        <Bin v-else-if="ui.panel === 'bin'" :game="game" />
        <Cook v-else-if="ui.panel === 'cook'" :game="game" />
        <Surface v-else-if="ui.panel === 'surface'" :game="game" />
        <News v-else-if="ui.panel === 'news'" :game="game" />
        <Weather v-else-if="ui.panel === 'weather'" :game="game" />
        <Album v-else-if="ui.panel === 'album'" :game="game" />
        <Visitors v-else-if="ui.panel === 'visitors'" :game="game" />
        <template v-else-if="ui.panel === 'map'">
          <MapView :game="game" large @goto="(p) => game.travel(p)" />
          <p class="explain">
            <template v-if="rail.tracks">绿线为轨道 · 绿圈为通车站 · 橙圈为未通车站<br /></template>
            <template v-if="game.coaster.routes.size">珊瑚红环线为过山车 · 金点为车站<br /></template>
            虚线内 50 × 50 格可建 · 金星挖宝 · 南岸捡贝壳得珍珠 · 蓝点为访客 · 点击地图{{
              ui.mode === 'build' ? '移动建造视角' : '快速前往'
            }}
          </p>
          <button class="pill primary wide" @click="game.travel(entry(s))"><House />回到家门口</button>
        </template>
        <template v-else-if="ui.panel === 'bag'">
          <template v-if="bag === '采集'">
            <div class="empty" v-if="!hasGoods">
              <Icon id="bag" />
              <h3>背包还是空的</h3>
              <p>去摇摇果树，或到河边钓一条鱼吧</p>
              <button v-if="!ui.inside" class="pill primary" @click="bag = '幼苗'"><Sprout />挑选幼苗</button>
            </div>
            <div v-else class="harvest">
              <div v-for="(count, name) in s.bag" :key="name">
                <span>{{ name }}</span><b>× {{ count }}</b>
              </div>
            </div>
          </template>
          <template v-if="bag === '幼苗'">
            <p class="explain">{{ ui.inside ? '请到室外种植' : '任选幼苗，在泥土或黑土上种下，浇水和施堆肥长得更好' }}</p>
            <h3 class="seed-title">果蔬</h3>
            <div class="seeds crops">
              <button
                v-for="crop in cropList"
                class="sample"
                :key="crop.id"
                :aria-label="plants[crop.id]"
                :disabled="ui.inside"
                @click="openBag(crop.id)"
              >
                <i v-if="crop.now" class="in-season">应季</i>
                <img :src="itemImage(crop.id)" alt="" /><span>{{ plants[crop.id] }}</span
                ><small>{{ crop.grow }} 秒 · 收 {{ crop.yield }}<br />{{ crop.again ? '可反复收' : '收一次' }}</small>
              </button>
            </div>
            <h3 class="seed-title">花木</h3>
            <div class="seeds">
              <button
                v-for="(label, id) in greenery"
                class="sample"
                :key="id"
                :disabled="ui.inside"
                @click="openBag(id)"
              >
                <img :src="itemImage(id)" alt="" /><span>{{ label }}</span>
              </button>
            </div>
          </template>
          <div v-if="bag === '工具'" class="tool-list">
            <button v-for="(t, i) in tools" :key="t.id" @click="equip(t.id)">
              <Icon :id="t.id" /><b>{{ t.name }}</b
              ><span>{{ t.tip }}</span
              ><kbd>{{ i + 1 }}</kbd>
            </button>
          </div>
        </template>
        <template v-else-if="ui.panel === 'display'">
          <div v-if="shown" class="showcase">
            <p class="explain">
              {{ names[shown.id] }} · 已放 {{ shown.list.length }} / {{ shown.size
              }}<template v-if="shown.full"> · 已经放满了</template>
            </p>
            <div v-if="shown.list.length" class="harvest shown">
              <div v-for="(item, i) in shown.list" :key="i">
                <svg viewBox="0 0 80 60" aria-hidden="true" v-html="stickers[item.name]"></svg>
                <span><b>{{ item.name }}</b><small>{{ item.size }} cm</small></span>
                <button class="pill" @click="game.displayTake(i)">取出</button>
              </div>
            </div>
            <div v-else class="empty">
              <h3>还空着</h3>
              <p>把背包里的{{ shown.takes }}放进来，场景里就能看到它们</p>
            </div>
            <div v-if="shown.options.length" class="put">
              <button
                v-for="name in shown.options"
                :key="name"
                class="pill"
                :disabled="shown.full"
                @click="game.displayAdd(name)"
              >
                放入 {{ name }} × {{ s.bag[name] }}
              </button>
            </div>
            <p v-else class="explain">背包里暂时没有可以放进去的{{ shown.takes }}</p>
          </div>
        </template>
        <template v-else-if="ui.panel === 'home'">
          <div class="house-card">
            <img :src="facadeImage(selectedStyle)" alt="" />
            <div>
              <h3>{{ house.name }} · {{ s.house.level + 1 }} / {{ rooms.length }}</h3>
              {{ house.loft ? '一楼' : '室内' }} {{ house.w }} × {{ house.h }}
              <span v-if="house.loft"> · 二楼 {{ house.loft.w }} × {{ house.loft.h }}</span> <br />共
              {{ house.w * house.h + (house.loft ? house.loft.w * house.loft.h : 0) }} 格
            </div>
          </div>
          <div class="spaces" role="group" aria-label="套内面积">
            <span>套内面积</span>
            <button
              v-for="t in spaces"
              :key="t.id"
              class="pill"
              :aria-pressed="selectedSpace === t.id"
              @click="game.setSpace(t.id)"
            >
              {{ t.name }} {{ planSize(t.id) }}
            </button>
          </div>
          <div class="facades" role="group" aria-label="房屋外观">
            <button
              v-for="(title, id) in houseStyles"
              :key="id"
              :aria-pressed="selectedStyle === id"
              @click="game.setStyle(id)"
            >
              <img :src="facadeImage(id)" alt="" />{{ title }}
            </button>
          </div>
          <div class="options">
            <button class="pill primary" @click="game.door()">
              <DoorOpen />{{ ui.inside ? '出门' : '进入家中' }}
            </button>
            <button class="pill" v-if="ui.inside && ui.hasLoft" @click="game.stairs()">
              <Layers />{{ ui.upstairs ? '下楼' : '上楼' }}
            </button>
            <button class="pill" v-if="ui.inside && ui.hasLoft" @click="adjustStairs">
              <Move />调整楼梯位置
            </button>
            <button class="pill" v-if="!ui.inside" @click="game.furnish()"><Armchair />户外家具</button>
            <button class="pill" v-if="!ui.inside" @click="game.build(true)"><MapPinned />重新选址</button>
            <button class="pill" v-else @click="game.build()"><Armchair />开始装修</button>
            <button
              class="pill"
              :disabled="!expansion || (!s.journal.free && !game.journal.affordable(expansion))"
              @click="game.expand()"
            >
              <ArrowUpRight />{{
                nextHouse
                  ? '扩建至 ' + nextHouse.w + ' × ' + nextHouse.h + ' 格' + (nextHouse.loft ? ' ＋ 二楼' : '')
                  : '已达最大面积'
              }}
            </button>
          </div>
          <div v-if="expansion" class="upgrade">
            <button class="pill" :aria-pressed="s.journal.free" @click="game.freeHousing()">
              自由扩建 {{ s.journal.free ? '开' : '关' }}
            </button>
            <div v-if="!s.journal.free">
              <b
                v-for="(amount, name) in expansion"
                :key="name"
                :class="{ enough: game.journal.count(name) >= amount }"
                >{{ name }} {{ game.journal.count(name) }}/{{ amount }}</b
              >
            </div>
            <span v-else>扩建不消耗材料与柚币</span>
          </div>
          <p class="explain">
            最高档解锁独立二楼。扩建和搬家都会保留家具、隔断与地面。套内面积分小 / 中 / 大三档，只改变室内大小；切换时超出套内的家具会先收起，切回大尺寸再放回原位。楼梯也可以在室内「装修 → 移动」里点选后调整位置，旋转按钮或 R 换朝向。
          </p>
        </template>
        <template v-else-if="ui.panel === 'settings'">
          <div class="profile">
            <img :src="lookImage('hair-' + game.appearance().hair)" alt="" />
            <div>
              <h3>{{ user.name }}</h3>
              海风茶话会 · {{ user.status }}
            </div>
          </div>
          <div class="options">
            <button class="pill primary" @click="emit('edit')">
              <UserRound />{{ user.following ? '重新捏脸' : '关注解锁捏脸' }}
            </button>
            <button v-if="user.profile && user.name === '小柚'" class="pill" @click="toy.nickname">
              获取 B 站昵称
            </button>
            <button class="pill" @click="game.panel('weather')"><CloudSun />天气 · {{ ui.weatherName }}</button>
            <button v-if="ui.mode === 'walk'" class="pill" @click="game.openCamera()"><Aperture />拍照模式 (P)</button>
            <button class="pill" @click="game.panel('album')"><Images />我的相册 ({{ ui.albumCount }})</button>
            <button class="pill" @click="game.panel('help')"><BookOpen />游玩指南</button>
            <button class="pill" @click="game.panel('news')"><Megaphone />更新公告</button>
            <button class="pill" @click="audio">
              <component :is="ui.sound ? Volume2 : VolumeX" />音效 {{ ui.sound ? '开' : '关' }}
            </button>
            <div class="line zoom">
              <button class="pill" @click="changeZoom(-0.1)" aria-label="缩小"><Minus /></button>视角
              {{ Math.round(ui.zoom * 100) }}%<button class="pill" @click="changeZoom(0.1)" aria-label="放大">
                <Plus />
              </button>
            </div>
            <button v-if="!ui.inside && ui.mode === 'walk'" class="pill" :aria-pressed="ui.chase" @click="game.toggleView()">
              <Camera />{{ ui.chase ? '切换回俯瞰视角 (V)' : '切换为追尾视角 (V)' }}
            </button>
            <button v-if="canFull" class="pill" @click="fullscreen">
              <component :is="full ? Minimize : Maximize" />{{ full ? '退出全屏' : '全屏游玩' }}
            </button>
            <button class="pill" @click="save"><Save />保存进度</button>
          </div>
          <p class="explain">
            {{ user.cloud ? '进度优先同步至 B 站云端' : '当前使用浏览器本机存档' }} · {{ user.status }}
          </p>
        </template>
        <template v-else-if="ui.panel === 'help'">
          <div class="guide">
            <h3>散步与互动</h3>
            <p>
              点击地面自动寻路，点击物件靠近并互动。用 WASD 或方向键移动，默认跑步，按住 Shift 慢走。空格跳跃，1–7
              切换工具，E
              互动。触屏可用摇杆和右下角的跳跃、动作键。拿起工具或选好幼苗后，前方绿色实线表示可以操作，橙色虚线表示需要换个位置或朝向。
            </p>
            <p>
              按 V 或点左下角的「追尾视角」可切换为第三人称追尾镜头。追尾时用 WASD
              或摇杆按镜头方向移动，拖动鼠标或屏幕转动视角，滚轮或双指缩放；进屋或建造时会自动回到俯瞰视角。
            </p>
            <h3>岛上时间与天气</h3>
            <p>
              春、夏、秋、冬每季 {{ DAYS_PER_SEASON }} 天，过了冬{{ DAYS_PER_SEASON }}日就回到春1日。
              岛上每天零点换日，现实 30 分钟过一天，离线时也会计时。
              点左上角的时钟可快进 3 小时。每日目标、寻宝和作物生长仍按现实时间计算。
            </p>
            <p>
              天气随季节与时段自动变换。四季都有晴天和多云，春夏秋会下小雨，冬天会飘雪。
              下小雨时户外作物会自动浇水，鱼群也更活跃。点左下角天气按钮或在设置里可以查看当前天气与接下来的自然天气预报。
            </p>
            <h3>四季衣橱</h3>
            <p>
              点「换装」或按 C 打开衣橱，也可以空手与大衣柜互动。衣橱按春夏秋冬四季分类，支持近景/全景预览、转身、撤销与还原，还能收藏最多 4 套自定义穿搭随时换上。
            </p>
            <h3>相机与相册</h3>
            <p>
              按 P 或点「拍照」进入拍照模式（室外和室内皆可用）。支持按 F 或点击按钮在「后置」与「前置自拍」镜头之间切换：后置镜头适合取景拍风景，切到前置自拍时，如果镜头里面有其他海岛访客，他们会主动凑过来面向镜头一起合影！可拖动调整视角、滚轮缩放、WASD 与 Q/E 微调机位，自由搭配角色动作、5 款滤镜、拍立得/明信片/电影画框与穿搭。按空格或快门键拍下照片并存入本机相册，随时查看大图或下载保存。
            </p>
            <h3>种植与采集</h3>
            <p>
              在背包（I）选择幼苗，在附近泥土或黑土上种植。幼苗会一直拿在手里，可以连续种，按住动作键能边走边种。用水壶加速，空手采摘或摇树。斧子砍三次可伐倒树木，铲子能挖走树桩、植物或在泥土上挖坑。锤子能敲出矿物。挥网捉蝴蝶，水边抛竿后等提示收竿。
            </p>
            <h3>种田与回收箱</h3>
            <p>
              果蔬会从幼苗长到开花再成熟，每个阶段都可以浇一次水。当季作物和种在黑土上的作物长得更快。空手对着没熟的作物能施堆肥，长得快一些，还会多收一份。熟了就空手收获，按住动作键可以边走边收、边走边浇。草莓、番茄、蓝莓和葡萄收完还会再结果。第一次收获新作物，可能会学会新的茶或点心。
            </p>
            <p>
              回收箱在「建造 →
              庭院」里，摆好后空手点击打开。把果蔬、鱼虫、材料放进去，点「开始回收」换成柚币。农产品比直接出货多两成，每天急需的那一样翻倍，每 4 件花果还会变成 1 份堆肥。
            </p>
            <h3>灶台烹饪与摆盘装饰</h3>
            <p>
              在「建造 → 家具 → 餐厨」摆放灶台后，靠近空手点击或按 E，也可以点右上角「烹饪」或按 K
              打开烹饪面板（自动使用当前区域最近的灶台）。把背包里的果蔬和鱼放进锅里自由组合，最多 6
              份，按菜谱做出草莓果酱、香煎鱼排、南瓜浓汤等不同菜品；面板里的菜谱还能一键配好食材。做好的菜品可以在「手账
              → 出货」卖成柚币，也能在访客对话里当礼物送人；还能带到餐桌、茶几、书架、吧台、书桌等家具上摆出来当作装饰，拆除家具前记得先把摆好的菜品收起来。
            </p>
            <h3>小岛手账</h3>
            <p>
              按 J
              或查看信箱，领取目标奖励、查图鉴、出货和手作。用铲子挖开金星处的裂缝，能找到星砂或琥珀。到南岸沙滩空手点击粉色贝壳，或靠近按 E，可采集珍珠。只要有合适的空地，三种宝物各有至少两处，采集后会立刻在别处补上。黑土上种植长得更快。咬钩后
              0.8 秒内收竿更容易遇上稀有大鱼。
            </p>
            <h3>小城访客</h3>
            <p>
              在「小岛手账 → 手作」解锁游乐场设施并摆放到室外（解锁后可在「建造 → 游乐园」反复摆放），搭配庭院景观会陆续吸引来自海滨小城的访客穿过街口前来游玩（小城共有 12 位性格各异的固定访客，同时在岛最多 5 位，新设施建好后会循序渐进地到来）。靠近访客时头顶会显示对方的名字；访客会自主散步、观赏景点，并坐上旋转木马、摩天轮、旋转咖啡杯、秋千、滑梯、跷跷板、蹦床与摇摇木马尽情玩耍；空手点击或靠近按 E 即可和他们打招呼对话，每日首次招呼会送上 +15 柚币的心意。你还可以继续聊天或把背包里的物品作为礼物送给访客，提升他们的心情与好感；当访客心情达到 75 以上时，每日还会主动回赠一份海岛小礼物给你。点左下角的「访客」按钮可以查看当前游园人气、各位访客的心情与动向，还能一键前往访客身边。
            </p>
            <h3>小动物与陈列</h3>
            <p>
              岛上住着兔子、小鸟、猫、狗和小熊猫。空手点击它们会轻手轻脚地走过去，靠近后按 E
              抚摸，喂它们爱吃的东西更亲近。跑着靠近会把胆小的动物吓跑。集满 3
              颗心就是朋友，它会送你一份礼物；茶会相处还能升到 5 颗心的知己。手账的「伙伴」页可以查看。
            </p>
            <h3>海风茶话会</h3>
            <p>
              点右上角的「茶会」（或按 T）可以直接打开准备面板，也可以摆好矮茶桌或茶具桌后空手点击茶桌（或茶炉）打开。还没有茶桌时，面板里能一键去「听雨茶寮」摆放矮茶桌和座椅。煮好茶、摆上
              2–3 款点心，邀请 2–4 位至少 1
              颗心的朋友就能开始。茶会中点击客人或气泡，按心愿招待。倒茶时再点一下停住，七分满最好；点心看客人的提示来猜；聊天选它喜欢的话题。接连招待好会攒下默契，热度加得更多，答错或让客人久等就要重新攒。每位客人都招待过后，会有一次「一起举杯」的机会。合口味、舒适度和午后时光也会提高热度。准备面板上的两张「今日茶单」每天更换，做到就有额外柚币。所有人尽兴或点「散会」后结算，能获得柚币、口味笔记、新配方、回礼和每日好感，记忆卡会收进面板里的「茶会手账」和手账的「茶会」页。
            </p>
            <p>
              钓到的鱼和捉到的昆虫可以摆进「建造 → 家具 → 陈列」里的生态鱼缸、标本相框和生态箱。空手点击陈列架就能放入或取出，场景里能看到它们游动、停歇。拆除前需要先把里面的鱼虫取出来。
            </p>
            <h3>地势与跳跃</h3>
            <p>
              室外打开「建造 → 地形」，可抬高、挖低或整平，支持 1、3、5 格宽的笔刷。高度范围是 −1 到 3
              层，整平会恢复到 0 层。能直接走上一层，跳跃可以跨过两层台地、矮栅栏或窄水沟。落水会回到岸边。
            </p>
            <h3>海风过山车</h3>
            <p>
              室外打开「建造 → 过山车」，在同层空地上点出起点和转角，或拖动鼠标画线。第一格是车站，至少围 4 格，点回起点或按「闭环」。
              点轨道或下方曲线选择分段，用箭头调高度，邻段会自动顺坡。还可以设置加速段和刹车段。
              连续 3 格直轨能装左翻滚或右翻滚，5 格直轨能装垂直回环。车站和转角不计入直轨，特技不能重叠。再点选中的特技可移除。
            </p>
            <p>
              「铺设轨道」后可继续建造，也可以按「建好乘坐」直接出发。空手点车站的小车或靠近按 E 乘坐，绕一圈停靠后再出发。
              按 E、跳跃或移动可回站下车。到「过山车」点已有线路可以重新调整，拆除任一格会拆掉整条线路。
            </p>
            <h3>海风有轨电车</h3>
            <p>
              在室外「建造 → 电车」点格子或拖动鼠标铺轨，也可以开「自动连线」依次点起点和终点，轨道会自动绕开障碍连起来；终点连不上时预览会标红并提示。过河先架木栈桥。
              同层轨道会自动转弯，平行线路中间留一格。选「电车站」点陆地或轨道设站，连通两站就能发车。
              拆掉站牌会留下轨道，拆掉桥上轨道会留下栈桥。
            </p>
            <p>
              每条线一辆车，在首末站之间往返，围成环线就绕圈行驶。空手点站牌或靠近按 E 候车，到站自动上车。也可以直接点停靠的电车。
              不想等可点「立即上车」。乘车时能拍照，按 E、跳跃或移动即可下车。
            </p>
            <h3>建造与搬家</h3>
            <p>
              按 B 开始建造或装修。按 F
              摆放家具，室外也能摆；「家具 → 陈列」里可以找到生态鱼缸、标本相框和生态箱。在「庭院 → 园林」里可以找到亭子、月洞门和翠竹；旋转木马、海风摩天轮、旋转咖啡杯、彩虹秋千、彩虹滑梯、跷跷板、弹跳蹦床、摇摇木马、海星沙坑与气球小车等游乐场设施需先在「小岛手账 → 手作」中集齐材料解锁，解锁后可在室外「建造 → 游乐园」反复摆放。所有游乐设施以及已有的家具、灯具、壁炉、电视、钢琴、床铺、浴缸与庭院摆件都可以空手点击或按 E 互动体验（乘坐游乐设施、坐卧休息、开关灯火、换台、奏乐、堆沙堡或放飞气球）；坐上设施后按 E 可加速/用力，移动或按空格即可下来，还能打开相机边玩边拍。点击格子放置，R 旋转，Z
              撤销；「完成」左边的「取消」会放弃本次建造的改动并恢复原状。选择「移动」调整现有物件。用
              WASD、右键拖动或手指滑动平移视角，滚轮或双指缩放。拖动鼠标可连续铺地、建墙、种植物或批量拆除；「拆除」和「地形」一样支持 1、3、5 格笔刷，「植物」页的「种一片」可以框选一整片。同层相邻的围栏或隔断能自动转角。河水上可铺栈桥。
            </p>
            <p>
              朝门走或点击门就能进屋，朝门垫下方走可出门。房屋（H）可以换外观、扩建或搬家。最高档有二楼，点楼梯、朝楼梯按住方向走，或点「上楼」「下楼」可切换楼层；室内「建造 → 移动」里可以点选楼梯，换位置或按 R 旋转。地图（M）可以快速移动。Esc
              返回或打开设置。
            </p>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>
