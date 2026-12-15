<script setup>
import { computed, ref } from 'vue'
import { Coins, Check, ChevronRight, MapPinned, Heart } from 'lucide-vue-next'
import { butterflies, beetles, fish, seaFish, handmade, animalKinds } from '../game/catalog.js'
import { price, recipes, species, FRIEND } from '../game/journal.js'
import { stickers } from './stickers.js'
import Icon from './Icon.vue'
const { game } = defineProps({ game: Object })
const { s, ui, journal } = game
const j = s.journal
const pages = ['目标', '图鉴', '伙伴', '手作', '出货']
const kinds = [
  ['淡水鱼', fish],
  ['海鱼', seaFish],
  ['蝴蝶', butterflies],
  ['昆虫', beetles],
]
const tilts = [-5, 3, -2, 4, -3, 2]
const tasks = computed(() => journal.tasks().sort((a, b) => Number(a.done) - Number(b.done)))
const count = computed(() => Object.keys(j.book).length)
const current = computed(() => kinds.find(([name]) => name === ui.bookTab)?.[1] || fish)
const found = (list) => list.filter((name) => j.book[name]).length
const hearts = (id) => j.friends[id] || 0
const likes = (a) => (animalKinds[a.kind].fish ? '鱼' : animalKinds[a.kind].food.join('、'))
const report = ref('')
function show(tab) {
  report.value = ''
  ui.journalTab = tab
  game.sound()
}
function kind(name) {
  ui.bookTab = name
  game.sound()
}
function make(id) {
  if (journal.craft(id)) report.value = '学会了' + handmade[id] + '！在庭院或客厅可以反复摆放'
}
function place(id) {
  game.build()
  game.tab(s.inside ? '家具' : '庭院', '客厅')
  ui.pick = id
}
function ship(name, n) {
  if (journal.sell(name, n)) report.value = '已出货 ' + name + ' × ' + n + '，收到 ' + price(name) * n + ' 柚币'
}
</script>
<template>
  <div class="journal">
    <!-- White die-cut edge shared by every collected sticker. -->
    <svg class="defs" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id="die" x="-20%" y="-25%" width="140%" height="150%" color-interpolation-filters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="wide" />
        <feGaussianBlur in="wide" stdDeviation="1.1" result="soft" />
        <feComponentTransfer in="soft" result="solid"><feFuncA type="linear" slope="7" intercept="-1.2" /></feComponentTransfer>
        <feFlood flood-color="#fffef9" result="paper" />
        <feComposite in="paper" in2="solid" operator="in" result="edge" />
        <feMerge><feMergeNode in="edge" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </svg>
    <div class="bar">
      <div class="line groups">
        <button v-for="page in pages" :key="page" :class="{ on: ui.journalTab === page }" @click="show(page)">
          {{ page }}
        </button>
      </div>
      <b class="balance"><Coins /> {{ j.coins }} 柚币</b>
    </div>
    <div class="paper" :key="ui.journalTab">
      <p class="report" v-if="report">{{ report }}</p>
      <template v-if="ui.journalTab === '目标'">
        <div class="day">
          <div>
            <b>今日寻宝</b>
            <p>用铲子挖开金星标记的地面，今天还有 {{ journal.spots().length }} 处。</p>
          </div>
          <button v-if="!ui.inside" class="pill" @click="game.panel('map')"><MapPinned />看地图</button>
        </div>
        <div class="task" v-for="task in tasks" :key="task.id">
          <Icon :id="task.icon" />
          <div class="desc">
            <b>{{ task.title }}</b
            ><small>{{ task.daily ? '每日' : '成就' }}</small>
            <p>{{ task.hint }}</p>
            <div class="progress">
              <i><em :style="{ width: (task.n / task.goal) * 100 + '%' }"></em></i>{{ task.n }} / {{ task.goal }}
            </div>
          </div>
          <button
            class="pill"
            :class="{ primary: task.n === task.goal && !task.done }"
            :disabled="task.done || task.n < task.goal"
            @click="journal.claim(task.id)"
          >
            <Check v-if="task.done" />{{
              task.done ? '已领取' : (task.n === task.goal ? '领取 ' : '奖励 ') + task.pay + ' 币'
            }}
          </button>
        </div>
      </template>
      <template v-else-if="ui.journalTab === '图鉴'">
        <p class="tip">已发现 {{ count }} / {{ species.length }} 种 · 咬钩后 0.8 秒内收竿，更容易钓到稀有大鱼</p>
        <div class="line groups kinds" role="tablist" aria-label="图鉴分类">
          <button
            v-for="[name, list] in kinds"
            :key="name"
            role="tab"
            :aria-selected="ui.bookTab === name"
            :class="{ on: ui.bookTab === name }"
            @click="kind(name)"
          >
            {{ name }}<small>{{ found(list) }}/{{ list.length }}</small>
          </button>
        </div>
        <div class="sheet" role="tabpanel" :key="ui.bookTab">
          <figure
            v-for="(name, i) in current"
            :key="name"
            class="sticker"
            :class="{ unknown: !j.book[name] }"
            :style="{ '--tilt': tilts[i % tilts.length] + 'deg', '--i': i }"
          >
            <div class="slot">
              <svg viewBox="0 0 80 60" role="img" :aria-label="j.book[name] ? name : '未发现'">
                <g :filter="j.book[name] ? 'url(#die)' : undefined" v-html="stickers[name]"></g>
              </svg>
            </div>
            <figcaption>
              <b>{{ j.book[name] ? name : '未发现' }}</b>
              <small v-if="j.book[name]">{{ j.book[name].count }} 次 · {{ j.book[name].best || '—' }} cm</small>
            </figcaption>
          </figure>
        </div>
      </template>
      <template v-else-if="ui.journalTab === '伙伴'">
        <p class="tip">
          空手走近小动物可以抚摸，喂它爱吃的东西更亲近。跑着靠近会把胆小的动物吓跑。集满
          {{ FRIEND }} 颗心就是朋友。
        </p>
        <div class="sheet pals">
          <figure v-for="(a, i) in game.animals" :key="a.id" class="sticker pal">
            <div class="slot">
              <svg viewBox="0 0 80 60" role="img" :aria-label="a.name">
                <g filter="url(#die)" v-html="stickers[a.name]"></g>
              </svg>
            </div>
            <figcaption>
              <b>{{ a.name }}</b>
              <span class="hearts" :aria-label="hearts(a.id) + ' 颗心'">
                <Heart v-for="n in FRIEND" :key="n" :class="{ on: n <= hearts(a.id) }" />
              </span>
              <small>爱吃 {{ likes(a) }} · 朋友会送{{ animalKinds[a.kind].gift }}</small>
            </figcaption>
          </figure>
        </div>
      </template>
      <template v-else-if="ui.journalTab === '手作'">
        <p v-if="!report" class="tip">集齐材料学会配方，就能在庭院和客厅反复摆放。</p>
        <div class="task" v-for="(r, id) in recipes" :key="id">
          <img :src="'./look/object-' + id + '.webp'" alt="" />
          <div class="desc">
            <b>{{ handmade[id] }}</b>
            <p>{{ r.hint }}</p>
            <div class="bill" v-if="!j.known.includes(id)">
              <span v-if="r.species" :class="{ need: count < r.species }">图鉴 {{ count }}/{{ r.species }}</span>
              <span v-if="r.known" :class="{ need: j.known.length < r.known }"
                >已学手作 {{ j.known.length }}/{{ r.known }}</span
              >
              <span v-for="(n, name) in r.cost" :key="name" :class="{ need: journal.count(name) < n }"
                >{{ name }} {{ journal.count(name) }}/{{ n }}</span
              >
            </div>
          </div>
          <button v-if="j.known.includes(id)" class="pill primary" @click="place(id)">摆放<ChevronRight /></button>
          <button
            v-else
            class="pill primary"
            :disabled="!journal.affordable(r.cost) || r.species > count || (r.known || 0) > j.known.length"
            @click="make(id)"
          >
            制作
          </button>
        </div>
      </template>
      <template v-else>
        <p v-if="!report" class="tip">出货获得柚币，用于手作和扩建。卖出的鱼虫会留在图鉴里。</p>
        <div class="empty" v-if="!Object.keys(s.bag).length">
          <Icon id="bag" />
          <h3>暂时没有可出货的物品</h3>
          <p>试试空手摇树，或去河边抛一竿吧</p>
        </div>
        <div v-else class="task shipment" v-for="(n, name) in s.bag" :key="name">
          <div class="desc">
            <b>{{ name }} × {{ n }}</b>
            <p>每份 {{ price(name) }} 柚币</p>
          </div>
          <button class="pill" v-if="n > 1" @click="ship(name, 1)">卖一份</button>
          <button class="pill primary" @click="ship(name, n)">
            {{ n === 1 ? '卖出' : '全卖' }} +{{ price(name) * n }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
<style scoped>
.journal {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.bar,
.balance,
.day,
.task,
.progress,
.bill {
  display: flex;
  align-items: center;
  gap: 0.7em;
}
.bar,
.day {
  justify-content: space-between;
}
.bar {
  padding-bottom: 1em;
  gap: 0.38em;
}
.bar .groups {
  gap: 0.45em;
}
.bar button {
  padding: 0.56em 1em;
}
.balance {
  gap: 0.3em;
  white-space: nowrap;
  color: #96622c;
  background: #ffedbd;
  border-radius: 2em;
  padding: 0.52em 0.9em;
}
.balance svg {
  width: 1.31em;
  height: 1.31em;
  color: #df8b22;
}
.paper {
  overflow-y: auto;
  touch-action: pan-y;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #e2cea2 transparent;
  padding: 0 0.65em 0.3em 0;
}
.day {
  border-radius: 1.2em;
  padding: 1em 1.2em;
  background: #e1f3dc;
  color: #357d62;
}
.day .pill {
  background: #fffdf3;
  font-size: 0.91em;
}
.journal p {
  margin: 0.25em 0 0;
  font-size: 0.88em;
  color: #936b49;
}
.journal p.tip,
.journal p.report {
  margin: 0 0 0.3em;
  border-radius: 1em;
  padding: 0.72em 1em;
  background: #f9edcf;
}
.journal p.report,
.day p {
  color: #3c8366;
}
.journal p.report {
  background: #e1f3dc;
}
.task {
  padding: 1.08em 0.48em;
  border-bottom: 2px dashed #eadfc6;
  gap: 1em;
}
.task:last-child {
  border: none;
}
.task small {
  background: #f5e6c7;
  color: #997046;
  padding: 0.14em 0.53em;
  border-radius: 0.6em;
  margin-left: 0.66em;
  font-size: 0.72em;
}
.task .art {
  width: 3em;
}
.task img {
  width: 4.8em;
  height: 4.8em;
  object-fit: contain;
}
.desc {
  flex: 1;
}
.task .pill {
  font-size: 0.91em;
  min-width: 7em;
  padding: 0.73em 0.82em;
}
.task .pill:disabled {
  opacity: 1;
  box-shadow: none;
  color: #9e8769;
  background: #f2ebda;
}
.progress {
  font-size: 0.8em;
  margin-top: 0.35em;
}
.progress i,
.progress em {
  display: block;
  height: 0.65em;
  border-radius: 2em;
}
.progress i {
  width: 70%;
  background: #eee3c8;
}
.progress em {
  background: #69c3a1;
}
.bill {
  font-size: 0.81em;
  color: #28856d;
  flex-wrap: wrap;
  gap: 0.19em 0.7em;
  margin-top: 0.38em;
}
.bill .need {
  color: #be563e;
}
.defs {
  position: absolute;
}
.journal h3 {
  margin-top: 0.95em;
  font-size: 1em;
  color: #408c76;
}
.kinds {
  gap: 0.45em;
  margin: 0.15em 0 0.75em;
}
.kinds button {
  padding: 0.5em 0.95em;
}
.kinds small {
  font-size: 0.78em;
  font-weight: 700;
  color: #a58a68;
}
.kinds button.on small {
  color: #e9fff7;
}
.sheet {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.35em 0.3em;
  padding: 1em 0.7em 1.15em;
  border-radius: 1.3em;
  background-color: #fffaf0;
  background-image: radial-gradient(#e7d9b6 1.1px, transparent 1.4px);
  background-size: 1.15em 1.15em;
  box-shadow: inset 0 0 0 2px #f0e3c2;
}
.sticker {
  margin: 0;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 0.12em;
  transform: rotate(var(--tilt));
  animation: stick 0.36s cubic-bezier(0.2, 1.3, 0.4, 1) backwards;
  animation-delay: calc(var(--i) * 45ms);
}
.slot {
  width: 8.5em;
  aspect-ratio: 4 / 3;
  display: grid;
  place-items: center;
}
.sticker svg {
  width: 7.5em;
  overflow: visible;
  filter: drop-shadow(0 0.2em 0.2em #6b442355);
}
.sticker figcaption {
  display: grid;
  justify-items: center;
  gap: 0.1em;
}
.sticker b {
  background: #fffdf6;
  border-radius: 0.65em;
  padding: 0.1em 0.72em;
  box-shadow: 0 0.1em 0 #e6d7b3;
}
.sticker small {
  font-size: 0.74em;
  font-weight: 600;
  color: #936b49;
}
.sticker.unknown .slot {
  border: 2px dashed #dccba3;
  border-radius: 1.2em;
  background: #fffaf0cc;
}
.sticker.unknown svg {
  width: 5.6em;
  filter: brightness(0);
  opacity: 0.14;
}
.sticker.unknown b {
  background: none;
  box-shadow: none;
  color: #a6997e;
}
.pals {
  grid-template-columns: repeat(2, 1fr);
  gap: 0.7em 0.5em;
}
.pal {
  transform: none;
  animation: none;
  grid-template-columns: auto 1fr;
  align-items: center;
  justify-items: start;
  gap: 0.5em;
  text-align: left;
}
.pal .slot {
  width: 6.4em;
}
.pal figcaption {
  justify-items: start;
}
.pal small {
  font-size: 0.72em;
  line-height: 1.35;
}
.hearts {
  display: flex;
  gap: 0.12em;
}
.hearts svg {
  width: 1.05em;
  height: 1.05em;
  color: #e6d7b3;
  filter: none;
}
.hearts svg.on {
  color: #f0685a;
}
@keyframes stick {
  from {
    opacity: 0;
    transform: rotate(calc(var(--tilt) * 2.6)) scale(1.4);
  }
}
@media (prefers-reduced-motion: reduce) {
  .sticker {
    animation: none;
  }
}
@media (max-height: 490px), (max-width: 720px) {
  .bar button {
    padding: 0.55em 0.8em;
  }
  .bar {
    padding-bottom: 0.75em;
  }
  .task {
    padding: 0.8em 0.2em;
  }
  .journal p.tip {
    padding: 0.45em 0.8em;
    margin-bottom: 0.45em;
  }
  .kinds {
    margin-bottom: 0.5em;
  }
  .kinds button {
    padding: 0.4em 0.8em;
  }
  .sheet {
    padding: 0.6em 0.5em 0.7em;
  }
  .slot {
    width: 6.6em;
  }
  .sticker svg {
    width: 5.9em;
  }
  .sticker.unknown svg {
    width: 4.4em;
  }
}
</style>
