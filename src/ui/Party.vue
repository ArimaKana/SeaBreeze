<script setup>
import { computed, ref } from 'vue'
import {
  Check,
  X,
  Coffee,
  Cookie,
  Flame,
  Heart,
  Users,
  Megaphone,
  BookOpen,
  Construction,
  Armchair,
  ClipboardList,
  Sparkles,
} from 'lucide-vue-next'
import {
  TEAS,
  TREATS,
  RECIPES,
  TEA_IDS,
  TREAT_IDS,
  favoriteOf,
  favoriteTopicOf,
  TOPICS,
  learnText,
  tierHeat,
  anyFishCount,
} from '../game/tea.js'
import { FRIEND, BEST } from '../game/journal.js'
import { stickers } from './stickers.js'
import { lookImage } from './lookImages.js'
const { game } = defineProps({ game: Object })
const { s, ui, journal } = game
const j = s.journal
const report = ref('')
const guestFilter = ref('全部')
const tabs = ['茶席', '煮茶', '烘焙', '邀请']
const setup = computed(() => {
  void ui.revision
  void ui.visitorRevision
  return game.partySetup()
})
const visitors = computed(() => game.partyVisitors())
const invitableVisitors = computed(() => visitors.value.filter((v) => v.invitable).length)
const invitableAnimals = computed(() => game.animals.filter((a) => hearts(a.id) >= 1).length)
const orders = computed(() => journal.orders())
const hearts = (id) => j.friends[id] || 0
const bagOf = (id) => s.bag[RECIPES[id]?.name] || 0
const tastes = (id) => j.tea.tastes?.[id] || {}
const picked = (id) => ui.partyGuests.includes(id)
const crowd = computed(() => Math.max(2, ui.partyGuests.length))
const fish = computed(() => anyFishCount(s.bag))
function show(tab) {
  report.value = ''
  ui.partyTab = tab
  game.sound()
}
function filterGuests(kind) {
  guestFilter.value = kind
  game.sound()
}
function lockText(id) {
  const recipe = RECIPES[id]
  if (recipe.season && recipe.season !== ui.season) return recipe.season + '季限定'
  return learnText(id)
}
function unlocked(id) {
  return journal.availableTea(id, ui.season)
}
function mix(id) {
  report.value = ''
  if (game.brew(id)) report.value = '做好了 ' + RECIPES[id].name + ' ×1，已经放进背包'
  else report.value = '材料还不够呢'
}
function putTea(id) {
  report.value = ''
  if (game.placeTea(id)) report.value = '把 ' + TEAS[id].name + ' 摆上了桌'
}
function putTreat(id) {
  report.value = ''
  if (game.placeTreat(id)) report.value = '把 ' + TREATS[id].name + ' 摆上了桌'
  else if (setup.value.treats.length >= 3) report.value = '桌上最多摆 3 款点心'
}
function invite(a) {
  report.value = ''
  game.toggleGuest(a.id)
}
function start() {
  report.value = ''
  game.startParty()
}
</script>
<template>
  <div class="party" v-if="setup">
    <svg class="defs" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id="party-die" x="-20%" y="-25%" width="140%" height="150%" color-interpolation-filters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="wide" />
        <feGaussianBlur in="wide" stdDeviation="1.1" result="soft" />
        <feComponentTransfer in="soft" result="solid"
          ><feFuncA type="linear" slope="7" intercept="-1.2"
        /></feComponentTransfer>
        <feFlood flood-color="#fffef9" result="paper" />
        <feComposite in="paper" in2="solid" operator="in" result="edge" />
        <feMerge><feMergeNode in="edge" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </svg>
    <div class="line groups tabs">
      <button v-for="tab in tabs" :key="tab" :class="{ on: ui.partyTab === tab }" @click="show(tab)">
        {{ tab }}
        <small v-if="tab === '邀请'">{{ ui.partyGuests.length }}/4</small>
      </button>
      <button class="journal-link" @click="game.openJournal('茶会')"><BookOpen />茶会手账</button>
    </div>
    <div class="paper" :key="ui.partyTab">
      <p class="report" v-if="report">{{ report }}</p>
      <template v-if="ui.partyTab === '茶席'">
        <div class="on-table">
          <b>桌上</b>
          <span class="chip tea" v-if="setup.tea">
            <Coffee />{{ TEAS[setup.tea].name }}
          </span>
          <span class="chip none" v-else>还没摆茶</span>
          <span class="chip" v-for="(id, i) in setup.treats" :key="id">
            <Cookie />{{ TREATS[id].name }}
          </span>
          <span class="chip none" v-if="!setup.treats.length">还没摆点心</span>
        </div>
        <div class="orders">
          <b><ClipboardList />今日茶单</b>
          <span v-for="o in orders" :key="o.id" :class="{ done: o.done }"
            ><Check v-if="o.done" />{{ o.text }}<i>{{ o.done ? '已完成' : '+' + o.coins + ' 柚币' }}</i></span
          >
        </div>
        <div class="seat-line">
          <b><Users />{{ setup.seats.length }} 个座位</b>
          <span>{{ setup.seats.length ? '茶桌 2.5 格内的椅子、坐垫和长凳都能入座' : '在茶桌 2.5 格内摆上座椅或坐垫吧' }}</span>
          <button v-if="setup.seats.length < 2" class="pill" @click="game.buildTea('cushion')">
            <Armchair />去摆座椅
          </button>
        </div>
        <div class="comfort">
          <div class="score">
            <b>{{ setup.comfort.total }}</b><span>/ 7 舒适度</span>
          </div>
          <ul>
            <li v-for="it in setup.comfort.items" :key="it.key" :class="{ ok: it.ok }">
              <Check v-if="it.ok" /><X v-else />{{ it.label }}<i>+{{ it.points }}</i>
            </li>
          </ul>
        </div>
        <div class="heat">
          <b><Flame />开局热度 {{ setup.heat.total }}</b>
          <span>舒适度 {{ setup.comfort.total }} × 3 = {{ setup.heat.base }}</span>
          <span v-if="setup.heat.afternoon">午后时光（14:00–17:00）+{{ setup.heat.afternoon }}</span>
          <span v-if="setup.heat.seasonal">当季限定茶 +{{ setup.heat.seasonal }}</span>
          <small>招待客人 +8，给到最爱再 +4；茶倒七分满、猜中点心、聊对话题各 +4，连着招待还有默契加成</small>
        </div>
        <div class="hints">
          <p>茶会需要 1 壶茶、2–3 款点心和 2–4 位朋友（至少 1 颗心的小动物，或来访/已结识的海岛客人）。</p>
          <p>请 {{ crowd }} 位客人时，热度到 {{ tierHeat(crowd)[2] }} 是两星，到 {{ tierHeat(crowd)[3] }} 是三星。客人越多，门槛越高。</p>
          <p>客人尽兴后会送上回礼；每位朋友每天最多通过茶会增加 1 颗心，最多 5 颗心成为知己。</p>
        </div>
      </template>
      <template v-else-if="ui.partyTab === '煮茶'">
        <div class="on-table">
          <b>桌上</b>
          <span class="chip tea" v-if="setup.tea">
            <Coffee />{{ TEAS[setup.tea].name }}
            <button aria-label="把茶取回背包" @click="game.takeTea()"><X /></button>
          </span>
          <span class="chip none" v-else>还没摆茶</span>
          <span class="chip" v-for="(id, i) in setup.treats" :key="id">
            <Cookie />{{ TREATS[id].name }}
            <button aria-label="把点心取回背包" @click="game.takeTreat(i)"><X /></button>
          </span>
          <span class="chip none" v-if="!setup.treats.length">还没摆点心</span>
        </div>
        <div class="recipe" v-for="id in TEA_IDS" :key="id" :class="{ locked: !unlocked(id), on: setup.tea === id }">
          <div class="info">
            <b>{{ TEAS[id].name }}<small>{{ TEAS[id].note }}</small></b>
            <div class="cost">
              <span v-for="(n, name) in TEAS[id].cost" :key="name" :class="{ lack: journal.count(name) < n }">
                {{ name }} {{ journal.count(name) }}/{{ n }}
              </span>
              <span v-if="TEAS[id].season" class="season">{{ TEAS[id].season }}季限定</span>
            </div>
            <small class="lock" v-if="!unlocked(id)">{{ lockText(id) }}</small>
            <small class="own" v-else-if="bagOf(id)">背包里有 {{ bagOf(id) }} 壶</small>
          </div>
          <div class="acts">
            <button
              class="pill"
              :disabled="!unlocked(id) || !journal.affordableTea(id)"
              @click="mix(id)"
            >
              煮茶
            </button>
            <button
              class="pill primary"
              v-if="bagOf(id) > 0 && setup.tea !== id"
              @click="putTea(id)"
            >
              {{ setup.tea ? '换上桌' : '摆上桌' }}
            </button>
            <span class="badge" v-else-if="setup.tea === id">已在桌上</span>
          </div>
        </div>
        <p class="hints-line">煮好的茶会放进背包，再点「摆上桌」放到茶桌。</p>
      </template>
      <template v-else-if="ui.partyTab === '烘焙'">
        <div class="on-table">
          <b>桌上</b>
          <span class="chip tea" v-if="setup.tea">
            <Coffee />{{ TEAS[setup.tea].name }}
            <button aria-label="把茶取回背包" @click="game.takeTea()"><X /></button>
          </span>
          <span class="chip none" v-else>还没摆茶</span>
          <span class="chip" v-for="(id, i) in setup.treats" :key="id">
            <Cookie />{{ TREATS[id].name }}
            <button aria-label="把点心取回背包" @click="game.takeTreat(i)"><X /></button>
          </span>
          <span class="chip none" v-if="!setup.treats.length">还没摆点心</span>
        </div>
        <div
          class="recipe"
          v-for="id in TREAT_IDS"
          :key="id"
          :class="{ locked: !unlocked(id), on: setup.treats.includes(id) }"
        >
          <div class="info">
            <b>{{ TREATS[id].name }}<small>{{ TREATS[id].note }}</small></b>
            <div class="cost">
              <span v-for="(n, name) in TREATS[id].cost" :key="name" :class="{ lack: journal.count(name) < n }">
                {{ name }} {{ journal.count(name) }}/{{ n }}
              </span>
              <span v-if="TREATS[id].anyFish" :class="{ lack: fish < TREATS[id].anyFish }">
                任意鱼 {{ fish }}/{{ TREATS[id].anyFish }}
              </span>
            </div>
            <small class="lock" v-if="!unlocked(id)">{{ lockText(id) }}</small>
            <small class="own" v-else-if="bagOf(id)">背包里有 {{ bagOf(id) }} 份</small>
          </div>
          <div class="acts">
            <button
              class="pill"
              :disabled="!unlocked(id) || !journal.affordableTea(id)"
              @click="mix(id)"
            >
              烘焙
            </button>
            <span class="badge" v-if="setup.treats.includes(id)">已在桌上</span>
            <button
              class="pill primary"
              v-else-if="bagOf(id) > 0"
              :disabled="setup.treats.length >= 3"
              @click="putTreat(id)"
            >
              摆上桌
            </button>
          </div>
        </div>
        <p class="hints-line">小鱼饼干会用掉背包里最便宜的一条鱼。桌上最多摆 3 款不同的点心。</p>
      </template>
      <template v-else>
        <p class="tip">
          选择 2–4 位朋友一起喝茶：小动物需至少 1 颗心，来岛游玩或已结识的海岛客人也可直接邀请。每位朋友每天首次茶会最多增加 1 颗心，尽兴还会送你回礼。
        </p>
        <div class="line groups guest-filter">
          <button :class="{ on: guestFilter === '全部' }" @click="filterGuests('全部')">
            全部<small>{{ invitableVisitors + invitableAnimals }} 可邀</small>
          </button>
          <button :class="{ on: guestFilter === '海岛客人' }" @click="filterGuests('海岛客人')">
            海岛客人<small>{{ invitableVisitors }}/{{ visitors.length }}</small>
          </button>
          <button :class="{ on: guestFilter === '小动物' }" @click="filterGuests('小动物')">
            小动物<small>{{ invitableAnimals }}/{{ game.animals.length }}</small>
          </button>
        </div>
        <template v-if="guestFilter === '全部' || guestFilter === '海岛客人'">
          <h4 class="section"><Sparkles />海岛客人</h4>
          <div class="guests">
            <button
              v-for="v in visitors"
              :key="v.id"
              class="guest visitor-guest"
              :class="{ on: picked(v.id), off: !v.invitable }"
              :disabled="!v.invitable"
              :aria-pressed="picked(v.id)"
              @click="invite(v)"
            >
              <span class="face visitor-face">
                <img class="visitor-avatar" :src="lookImage('hair-' + v.look.hair)" :alt="v.name" />
              </span>
              <b class="name-row">
                {{ v.name }}
                <em class="role">{{ v.title }}</em>
                <span v-if="v.onIsland" class="status-pill live">岛上游玩中</span>
                <span v-else-if="v.met" class="status-pill met">已结识</span>
              </b>
              <span class="hearts" :aria-label="v.hearts + ' 颗心'">
                <Heart
                  v-for="n in BEST"
                  :key="n"
                  :class="{ on: n <= v.hearts, best: n > FRIEND && n <= v.hearts }"
                />
              </span>
              <small v-if="!v.invitable">还没来岛上做客（摆放游乐设施可吸引）</small>
              <small v-else>
                <span v-if="tastes(v.id).tea">爱喝 {{ TEAS[favoriteOf(v.id)?.tea]?.name }}</span>
                <span v-else>茶口味待发现</span>
                ·
                <span v-if="tastes(v.id).treat">爱吃 {{ TREATS[favoriteOf(v.id)?.treat]?.name }}</span>
                <span v-else>点心口味待发现</span>
                <template v-if="tastes(v.id).topic"> · 爱聊 {{ TOPICS[favoriteTopicOf(v.id)] }}</template>
              </small>
              <span class="pick" v-if="picked(v.id)">已邀请</span>
            </button>
          </div>
        </template>
        <template v-if="guestFilter === '全部' || guestFilter === '小动物'">
          <h4 class="section"><Heart />小动物伙伴</h4>
          <div class="guests">
            <button
              v-for="a in game.animals"
              :key="a.id"
              class="guest"
              :class="{ on: picked(a.id), off: hearts(a.id) < 1 }"
              :disabled="hearts(a.id) < 1"
              :aria-pressed="picked(a.id)"
              @click="invite(a)"
            >
              <span class="face">
                <svg viewBox="0 0 80 60" role="img" :aria-label="a.name">
                  <g filter="url(#party-die)" v-html="stickers[a.name]"></g>
                </svg>
              </span>
              <b>{{ a.name }}</b>
              <span class="hearts" :aria-label="hearts(a.id) + ' 颗心'">
                <Heart
                  v-for="n in BEST"
                  :key="n"
                  :class="{ on: n <= hearts(a.id), best: n > FRIEND && n <= hearts(a.id) }"
                />
              </span>
              <small v-if="hearts(a.id) < 1">还不够熟悉（至少 1 颗心）</small>
              <small v-else>
                <span v-if="tastes(a.id).tea">爱喝 {{ TEAS[favoriteOf(a.id)?.tea]?.name }}</span>
                <span v-else>茶口味待发现</span>
                ·
                <span v-if="tastes(a.id).treat">爱吃 {{ TREATS[favoriteOf(a.id)?.treat]?.name }}</span>
                <span v-else>点心口味待发现</span>
                <template v-if="tastes(a.id).topic"> · 爱聊 {{ TOPICS[favoriteTopicOf(a)] }}</template>
              </small>
              <span class="pick" v-if="picked(a.id)">已邀请</span>
            </button>
          </div>
        </template>
      </template>
    </div>
    <footer class="foot">
      <p v-if="setup.error" class="warn">{{ setup.error }}</p>
      <p v-else class="ready"><Megaphone />茶席已经备好啦</p>
      <button class="pill primary" :disabled="!!setup.error" @click="start">开始茶会</button>
    </footer>
  </div>
  <div class="party empty" v-else>
    <div class="empty-card">
      <span class="empty-icon"><Coffee /></span>
      <h3>先摆一张茶桌吧</h3>
      <p>
        当前区域还没有茶桌。在「建造 → 家具 → 听雨茶寮」摆一张矮茶桌，再在茶桌 2.5
        格内放上椅子、坐垫、圆凳或长凳，就能在这里举办茶会。
      </p>
      <div class="empty-acts">
        <button class="pill primary" @click="game.buildTea()"><Construction />去摆放矮茶桌</button>
        <button class="pill" @click="game.openJournal('茶会')"><BookOpen />打开茶会手账</button>
      </div>
      <small>摆好茶桌后，点右上角「茶会」或按 T 就能直接回来。</small>
    </div>
  </div>
</template>
<style scoped>
.party {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
}
.defs {
  position: absolute;
}
.tabs {
  gap: 0.45em;
  padding-bottom: 0.9em;
  flex-wrap: wrap;
}
.tabs button {
  padding: 0.56em 1.05em;
}
.tabs small {
  font-size: 0.78em;
  margin-left: 0.2em;
  opacity: 0.75;
}
.tabs .journal-link {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.3em;
  padding: 0.48em 0.85em;
  border-radius: 2em;
  background: #fff5dc;
  color: #96622c;
  font-size: 0.82em;
  box-shadow: inset 0 0 0 2px #f0e3c2;
  white-space: nowrap;
}
.tabs .journal-link svg {
  width: 1.1em;
  height: 1.1em;
}
.paper {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  touch-action: pan-y;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #e2cea2 transparent;
  padding: 0 0.4em 0.4em 0;
}
.report,
.tip {
  margin: 0 0 0.6em;
  border-radius: 1em;
  padding: 0.65em 1em;
  background: #f9edcf;
  font-size: 0.88em;
  font-weight: 600;
  color: #936b49;
}
.report {
  background: #e1f3dc;
  color: #3c8366;
}
.on-table {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.4em;
  padding: 0.6em 0.85em;
  border-radius: 1.1em;
  background: #fff5dc;
  box-shadow: inset 0 0 0 2px #f0e3c2;
  font-size: 0.9em;
}
.on-table > b {
  color: #96622c;
  margin-right: 0.2em;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.28em;
  border-radius: 2em;
  padding: 0.28em 0.7em;
  background: #ffe8b8;
  color: #7d5526;
  font-weight: 800;
  white-space: nowrap;
}
.chip.tea {
  background: #dff2df;
  color: #2f7f60;
}
.chip.none {
  background: #f1e9d5;
  color: #a08b6a;
  font-weight: 600;
}
.chip svg {
  width: 1.05em;
  height: 1.05em;
}
.chip button {
  display: grid;
  place-items: center;
  margin-left: 0.1em;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  opacity: 0.7;
}
.chip button svg {
  width: 0.9em;
  height: 0.9em;
}
.orders {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4em 0.55em;
  margin-top: 0.7em;
  padding: 0.6em 0.9em;
  border-radius: 1.1em;
  background: #e2f1f3;
  font-size: 0.88em;
}
.orders b,
.orders span {
  display: flex;
  align-items: center;
  gap: 0.3em;
}
.orders b {
  color: #2c6f86;
}
.orders svg {
  width: 1.15em;
  height: 1.15em;
}
.orders span {
  padding: 0.3em 0.8em;
  border-radius: 1em;
  background: #fffdf5;
  color: #6b4d35;
}
.orders i {
  font-style: normal;
  color: #c47a1d;
}
.orders .done {
  color: #2f7f60;
  opacity: 0.8;
}
.orders .done i {
  color: inherit;
}
.seat-line {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.35em 0.6em;
  margin: 0.8em 0 0.5em;
  font-size: 0.9em;
  color: #936b49;
}
.seat-line .pill {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.25em;
  padding: 0.35em 0.75em;
  font-size: 0.85em;
  white-space: nowrap;
}
.seat-line .pill svg {
  width: 1.05em;
  height: 1.05em;
}
.seat-line b {
  display: flex;
  align-items: center;
  gap: 0.3em;
  color: #3c8366;
  white-space: nowrap;
}
.seat-line svg,
.heat svg,
.section svg,
.foot svg {
  width: 1.15em;
  height: 1.15em;
}
.seat-line span {
  font-weight: 600;
}
.comfort {
  display: flex;
  gap: 1em;
  align-items: flex-start;
  padding: 0.8em 1em;
  border-radius: 1.2em;
  background: #fff9e9;
  box-shadow: inset 0 0 0 2px #f0e3c2;
}
.comfort .score {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 4.2em;
  padding-right: 0.9em;
  border-right: 2px dashed #eadfc6;
  color: #96622c;
}
.comfort .score b {
  font-size: 2.1em;
  line-height: 1;
  color: #2f8e6f;
}
.comfort .score span {
  font-size: 0.75em;
  white-space: nowrap;
}
.comfort ul {
  flex: 1;
  display: grid;
  gap: 0.28em;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.86em;
  font-weight: 600;
  color: #a08b6a;
}
.comfort li {
  display: flex;
  align-items: center;
  gap: 0.35em;
}
.comfort li svg {
  width: 1em;
  height: 1em;
  flex: none;
}
.comfort li i {
  margin-left: auto;
  font-style: normal;
  font-size: 0.85em;
  opacity: 0.7;
}
.comfort li.ok {
  color: #2f7f60;
}
.comfort li.ok i {
  color: #2f8e6f;
}
.heat {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3em 0.8em;
  margin-top: 0.7em;
  padding: 0.7em 1em;
  border-radius: 1.2em;
  background: #ffeede;
  color: #a25a2c;
  font-size: 0.88em;
}
.heat b {
  display: flex;
  align-items: center;
  gap: 0.3em;
  color: #d06a2a;
  font-size: 1.06em;
}
.heat span {
  padding: 0.12em 0.55em;
  border-radius: 1em;
  background: #fff8ea;
  font-weight: 700;
}
.heat small {
  flex-basis: 100%;
  font-weight: 600;
  color: #b08a66;
  font-size: 0.9em;
}
.hints {
  margin-top: 0.7em;
  font-size: 0.84em;
  color: #936b49;
  line-height: 1.55;
}
.hints p {
  margin: 0.25em 0;
}
.section {
  display: flex;
  align-items: center;
  gap: 0.35em;
  margin: 0.9em 0 0.4em;
  font-size: 1em;
  color: #2f7f60;
}
.recipe {
  display: flex;
  align-items: center;
  gap: 0.8em;
  padding: 0.65em 0.85em;
  border-radius: 1.1em;
  background: #fff9e9;
  margin-bottom: 0.42em;
  box-shadow: inset 0 0 0 2px #f3e8cf;
}
.recipe.on {
  background: #eaf6e2;
  box-shadow: inset 0 0 0 2px #a8d9ba;
}
.recipe.locked {
  background: #f7f1e3;
  box-shadow: none;
  opacity: 0.78;
}
.recipe .info {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 0.16em;
}
.recipe b {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.45em;
  font-size: 0.98em;
}
.recipe b small {
  font-size: 0.74em;
  font-weight: 600;
  color: #a08b6a;
}
.cost {
  display: flex;
  flex-wrap: wrap;
  gap: 0.2em 0.55em;
  font-size: 0.8em;
  font-weight: 700;
  color: #2f8e6f;
}
.cost .lack {
  color: #c1603f;
}
.cost .season {
  color: #b9662a;
}
.recipe .lock {
  font-size: 0.78em;
  font-weight: 700;
  color: #a08b6a;
}
.recipe .own {
  font-size: 0.78em;
  font-weight: 700;
  color: #2f7f60;
}
.acts {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.3em;
  min-width: 5.6em;
}
.acts .pill {
  font-size: 0.82em;
  padding: 0.55em 0.7em;
  white-space: nowrap;
}
.acts .pill:disabled {
  opacity: 1;
  box-shadow: none;
  color: #9e8769;
  background: #f2ebda;
}
.badge {
  font-size: 0.78em;
  font-weight: 800;
  color: #2f7f60;
  text-align: center;
}
.hints-line {
  margin-top: 0.6em;
  font-size: 0.82em;
  font-weight: 600;
  color: #a08b6a;
}
.guest-filter {
  gap: 0.42em;
  margin-bottom: 0.25em;
  flex-wrap: wrap;
}
.guest-filter button {
  padding: 0.42em 0.85em;
  font-size: 0.86em;
}
.guest-filter small {
  font-size: 0.8em;
  margin-left: 0.25em;
  opacity: 0.78;
}
.guests {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.55em;
}
.guest {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 0.6em;
  row-gap: 0.16em;
  padding: 0.5em 0.75em;
  border-radius: 1.15em;
  background: #fff9e9;
  text-align: left;
  box-shadow: inset 0 0 0 2px #f0e3c2;
}
.guest .face {
  grid-row: span 4;
  width: 4.6em;
  display: grid;
  place-items: center;
}
.guest .face svg {
  width: 100%;
  overflow: visible;
}
.guest .visitor-avatar {
  width: 3.4em;
  height: 3.4em;
  border-radius: 50%;
  background: #f5ebd1;
  border: 0.14em solid #fff;
  box-shadow: 0 0.12em 0 #d8c69b;
  object-fit: cover;
}
.guest b {
  font-size: 0.95em;
}
.guest .name-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.28em;
}
.guest.on .name-row {
  padding-right: 3.1em;
}
.guest .role {
  font-style: normal;
  font-size: 0.76em;
  font-weight: 700;
  color: #937455;
}
.guest .status-pill {
  font-size: 0.68em;
  font-weight: 800;
  padding: 0.1em 0.46em;
  border-radius: 1em;
}
.guest .status-pill.live {
  background: #d3f4e6;
  color: #1f7a64;
}
.guest .status-pill.met {
  background: #ffefc4;
  color: #945d17;
}
.guest .hearts {
  display: flex;
  gap: 0.1em;
}
.guest .hearts svg {
  width: 0.95em;
  height: 0.95em;
  color: #e6d7b3;
}
.guest .hearts svg.on {
  color: #f0685a;
}
.guest .hearts svg.on.best {
  color: #f0a93a;
}
.guest small {
  font-size: 0.72em;
  font-weight: 600;
  color: #936b49;
  line-height: 1.35;
}
.guest.off {
  opacity: 0.66;
}
.guest.on {
  background: #e6f6e4;
  box-shadow:
    inset 0 0 0 2px #58bf9e,
    0 0.18em 0 #c5e3cb;
}
.guest .pick {
  position: absolute;
  right: 0.6em;
  top: 0.5em;
  border-radius: 1em;
  padding: 0.12em 0.55em;
  background: #37b897;
  color: #fffdf3;
  font-size: 0.72em;
  font-weight: 800;
}
.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.8em;
  padding-top: 0.8em;
  margin-top: 0.5em;
  border-top: 0.14em dashed #ebdfc6;
}
.foot p {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.35em;
  font-size: 0.88em;
  font-weight: 700;
  color: #3c8366;
}
.foot p.warn {
  color: #c1603f;
}
.foot .pill {
  font-size: 0.95em;
  padding: 0.65em 1.15em;
  white-space: nowrap;
}
.foot .pill:disabled {
  opacity: 1;
  box-shadow: none;
  color: #9e8769;
  background: #f2ebda;
}
.party.empty {
  display: grid;
  place-items: center;
  min-height: 0;
}
.empty-card {
  max-width: 25em;
  display: grid;
  justify-items: center;
  gap: 0.75em;
  padding: 1.35em 1.25em 1.15em;
  border-radius: 1.6em;
  background: #fff9e9;
  box-shadow: inset 0 0 0 2px #f0e3c2;
  text-align: center;
}
.empty-icon {
  display: grid;
  place-items: center;
  width: 3.4em;
  height: 3.4em;
  border-radius: 50%;
  background: #e8f5e1;
  color: #2f8e6f;
}
.empty-icon svg {
  width: 1.9em;
  height: 1.9em;
}
.empty-card h3 {
  margin: 0;
  font-size: 1.12em;
  color: #3c8366;
}
.empty-card p {
  margin: 0;
  font-size: 0.88em;
  line-height: 1.6;
  color: #936b49;
  font-weight: 600;
}
.empty-acts {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5em;
}
.empty-acts .pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35em;
}
.empty-acts .pill svg {
  width: 1.15em;
  height: 1.15em;
}
.empty-card small {
  font-size: 0.78em;
  color: #a08b6a;
  font-weight: 600;
}
@media (max-height: 490px), (max-width: 720px) {
  .tabs {
    padding-bottom: 0.6em;
  }
  .comfort {
    padding: 0.6em 0.8em;
  }
  .guests {
    grid-template-columns: 1fr;
  }
  .guest .face {
    width: 3.8em;
  }
  .recipe {
    padding: 0.5em 0.65em;
  }
}
</style>
