<script setup>
import { computed, ref } from 'vue'
import { Coins, Check, ChevronRight, MapPinned, Heart, Star } from 'lucide-vue-next'
import { butterflies, beetles, fish, seaFish, handmade, facilities, names, size, animalKinds } from '../game/catalog.js'
import { price, recipes, species, FRIEND, BEST } from '../game/journal.js'
import {
  TEAS,
  TREATS,
  RECIPES,
  RECIPE_IDS,
  ALL_FAVORITES,
  favoriteOf,
  favoriteTopicOf,
  guestProfile,
  TOPICS,
  TIERS,
  learnText,
  isTeaName,
} from '../game/tea.js'
import { VISITOR_ROSTER } from '../game/visitors.js'
import { stickers } from './stickers.js'
import { lookImage } from './lookImages.js'
import Icon from './Icon.vue'
const { game } = defineProps({ game: Object })
const { s, ui, journal } = game
const j = s.journal
const pages = ['目标', '图鉴', '伙伴', '茶会', '手作', '出货']
const kinds = [
  ['淡水鱼', fish],
  ['海鱼', seaFish],
  ['蝴蝶', butterflies],
  ['昆虫', beetles],
]
const tilts = [-5, 3, -2, 4, -3, 2]
const tasks = computed(() => journal.tasks().sort((a, b) => Number(a.done) - Number(b.done)))
const finds = (prize) => journal.spots().filter((p) => p.prize === prize).length
const count = computed(() => Object.keys(j.book).length)
const current = computed(() => kinds.find(([name]) => name === ui.bookTab)?.[1] || fish)
const found = (list) => list.filter((name) => j.book[name]).length
const hearts = (id) => j.friends[id] || 0
const likes = (a) => (animalKinds[a.kind].fish ? '鱼' : animalKinds[a.kind].food.join('、'))
const report = ref('')
const sellable = computed(() => Object.entries(s.bag).filter(([name, n]) => n > 0 && !isTeaName(name)))
const memories = computed(() => [...j.tea.memories].reverse())
const known = (id) => !!RECIPES[id].season || j.tea.learned.includes(id)
const made = (id) => j.tea.made.includes(id)
const costText = (id) => {
  const recipe = RECIPES[id]
  const list = Object.entries(recipe.cost || {}).map(([name, n]) => name + '×' + n)
  if (recipe.anyFish) list.push('任意鱼×' + recipe.anyFish)
  return list.join(' + ')
}
const guess = (id, kind) =>
  j.tea.tastes?.[id]?.[kind] ? RECIPES[favoriteOf(id)?.[kind]]?.name : '？？？'
const guestName = (id) => guestProfile(id)?.name || id
const totalTastes = Object.keys(ALL_FAVORITES).length * 2
const handmadeIds = Object.keys(recipes).filter((id) => Object.hasOwn(handmade, id))
const facilityIds = Object.keys(recipes).filter((id) => Object.hasOwn(facilities, id))
const craftTabs = computed(() => {
  const knownHandmade = handmadeIds.filter((id) => j.known.includes(id)).length
  const knownFacilities = facilityIds.filter((id) => j.known.includes(id)).length
  return [
    { id: '全部', label: '全部', done: knownHandmade + knownFacilities, total: handmadeIds.length + facilityIds.length },
    { id: '庭院', label: '庭院手作', done: knownHandmade, total: handmadeIds.length },
    { id: '设施', label: '游乐设施', done: knownFacilities, total: facilityIds.length },
  ]
})
const craftGroups = computed(() => {
  if (ui.craftTab === '庭院') return [{ id: '庭院', title: '庭院手作', ids: handmadeIds }]
  if (ui.craftTab === '设施') return [{ id: '设施', title: '游乐设施', ids: facilityIds }]
  return [
    { id: '庭院', title: '庭院手作', ids: handmadeIds },
    { id: '设施', title: '游乐设施', ids: facilityIds },
  ]
})
function show(tab) {
  report.value = ''
  ui.journalTab = tab
  if (tab === '手作') ui.craftTab = '全部'
  game.sound()
}
function pickCraftTab(id) {
  report.value = ''
  ui.craftTab = id
  game.sound()
}
function kind(name) {
  ui.bookTab = name
  game.sound()
}
function make(id) {
  if (!journal.craft(id)) return
  report.value = facilities[id]
    ? '学会了' + names[id] + '！可在室外「建造 → 游乐园」反复摆放，吸引更多访客'
    : '学会了' + names[id] + '！在庭院或客厅可以反复摆放'
}
function place(id) {
  game.placeCraft(id)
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
            <b>岛上寻宝</b>
            <p>用铲子挖金星，能找到星砂 {{ finds('星砂') }} 处、琥珀 {{ finds('琥珀') }} 处。</p>
            <p>南岸有 {{ journal.shells().length }} 枚粉色贝壳，空手捡起就能得到珍珠。</p>
            <p>每采集一处，别处就会立刻出现同样的宝物。</p>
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
          {{ FRIEND }} 颗心就是朋友，在茶会上好好招待，还能升到 {{ BEST }} 颗心的知己。
        </p>
        <div class="sheet pals">
          <figure v-for="a in game.animals" :key="a.id" class="sticker pal">
            <div class="slot">
              <svg viewBox="0 0 80 60" role="img" :aria-label="a.name">
                <g filter="url(#die)" v-html="stickers[a.name]"></g>
              </svg>
            </div>
            <figcaption>
              <div class="pal-head">
                <b>{{ a.name }}</b>
                <span class="hearts" :aria-label="hearts(a.id) + ' 颗心'">
                  <Heart
                    v-for="n in BEST"
                    :key="n"
                    :class="{ on: n <= hearts(a.id), best: n > FRIEND && n <= hearts(a.id) }"
                  />
                </span>
              </div>
              <small>爱吃 {{ likes(a) }}</small>
              <small>朋友会送 {{ animalKinds[a.kind].gift }}</small>
            </figcaption>
          </figure>
        </div>
      </template>
      <template v-else-if="ui.journalTab === '茶会'">
        <p class="tip">
          已举办 {{ j.tea.parties }} 次茶会 · 发现 {{ journal.tastesFound() }} / {{ totalTastes }} 个口味
          · 掌握 {{ j.tea.learned.length }} / {{ RECIPE_IDS.length }} 个配方
        </p>
        <h3>茶会记忆卡</h3>
        <p v-if="!memories.length" class="muted">还没有茶会记录。摆好矮茶桌和座位，煮一壶茶，邀请小动物或海岛客人来喝茶吧。</p>
        <div class="memories">
          <div class="memory" v-for="(m, i) in memories" :key="j.tea.memories.length - i">
            <div class="mem-head">
              <span class="stars" :aria-label="m.tier + ' 星茶会'">
                <Star v-for="n in 3" :key="n" :class="{ on: n <= m.tier }" />
              </span>
              <b>{{ TIERS[m.tier] }}</b>
              <small>{{ m.season }}季 {{ m.day }} 日 · 热度 {{ m.heat }}</small>
            </div>
            <p class="mem-line"><em>茶</em>{{ TEAS[m.tea]?.name }}</p>
            <p class="mem-line"><em>点心</em>{{ m.treats.map((id) => TREATS[id]?.name).join('、') }}</p>
            <p class="mem-line"><em>客人</em>{{ m.guests.map(guestName).join('、') }}</p>
          </div>
        </div>
        <h3>口味笔记</h3>
        <p class="muted">在茶会上端上合口味的茶和点心、聊对话题，就能记下小动物和海岛客人的喜好。</p>
        <h4 class="sub-head">海岛客人</h4>
        <div class="tastes">
          <div class="taste" v-for="v in VISITOR_ROSTER" :key="v.id">
            <img class="taste-avatar" :src="lookImage('hair-' + v.look.hair)" :alt="v.name" />
            <div>
              <b>{{ v.name }}<em class="role">{{ v.title }}</em></b>
              <small :class="{ off: !j.tea.tastes?.[v.id]?.tea }">爱喝 {{ guess(v.id, 'tea') }}</small>
              <small :class="{ off: !j.tea.tastes?.[v.id]?.treat }">爱吃 {{ guess(v.id, 'treat') }}</small>
              <small :class="{ off: !j.tea.tastes?.[v.id]?.topic }"
                >爱聊 {{ j.tea.tastes?.[v.id]?.topic ? TOPICS[favoriteTopicOf(v.id)] : '？？？' }}</small
              >
            </div>
          </div>
        </div>
        <h4 class="sub-head">小动物伙伴</h4>
        <div class="tastes">
          <div class="taste" v-for="a in game.animals" :key="a.id">
            <svg viewBox="0 0 80 60" role="img" :aria-label="a.name">
              <g filter="url(#die)" v-html="stickers[a.name]"></g>
            </svg>
            <div>
              <b>{{ a.name }}</b>
              <small :class="{ off: !j.tea.tastes?.[a.id]?.tea }">爱喝 {{ guess(a.id, 'tea') }}</small>
              <small :class="{ off: !j.tea.tastes?.[a.id]?.treat }">爱吃 {{ guess(a.id, 'treat') }}</small>
              <small :class="{ off: !j.tea.tastes?.[a.id]?.topic }"
                >爱聊 {{ j.tea.tastes?.[a.id]?.topic ? TOPICS[favoriteTopicOf(a)] : '？？？' }}</small
              >
            </div>
          </div>
        </div>
        <h3>茶谱</h3>
        <div class="recipes">
          <div class="recipe" v-for="id in RECIPE_IDS" :key="id" :class="{ off: !known(id) }">
            <b>{{ RECIPES[id].name }}<small>{{ RECIPES[id].note }}</small></b>
            <p>
              <span v-if="!known(id)" class="lock">{{ learnText(id) }}</span>
              <span v-else class="ok">{{ RECIPES[id].season ? RECIPES[id].season + '季限定' : made(id) ? '已制作过' : '已学会' }}</span>
              <span class="cost">{{ costText(id) }}</span>
            </p>
          </div>
        </div>
      </template>
      <template v-else-if="ui.journalTab === '手作'">
        <p v-if="!report" class="tip">
          集齐材料学会配方即可反复摆放；庭院手作可摆在庭院与客厅，游乐设施摆在室外「建造 → 游乐园」中吸引访客。
        </p>
        <div class="line groups kinds" role="tablist" aria-label="手作分类">
          <button
            v-for="tab in craftTabs"
            :key="tab.id"
            role="tab"
            :aria-selected="ui.craftTab === tab.id"
            :class="{ on: ui.craftTab === tab.id }"
            @click="pickCraftTab(tab.id)"
          >
            {{ tab.label }}<small>{{ tab.done }}/{{ tab.total }}</small>
          </button>
        </div>
        <div class="craft-group" v-for="group in craftGroups" :key="group.id">
          <h3 v-if="ui.craftTab === '全部'">{{ group.title }}</h3>
          <div class="task" v-for="id in group.ids" :key="id">
            <img :src="lookImage('object-' + id)" alt="" />
            <div class="desc">
              <b>{{ names[id] }}</b
              ><small v-if="facilities[id]">室外设施 · {{ size(id).join(' × ') }}</small>
              <p>{{ recipes[id].hint }}</p>
              <div class="bill" v-if="!j.known.includes(id)">
                <span v-if="recipes[id].species" :class="{ need: count < recipes[id].species }"
                  >图鉴 {{ count }}/{{ recipes[id].species }}</span
                >
                <span v-if="recipes[id].known" :class="{ need: j.known.length < recipes[id].known }"
                  >已学手作 {{ j.known.length }}/{{ recipes[id].known }}</span
                >
                <span v-for="(n, name) in recipes[id].cost" :key="name" :class="{ need: journal.count(name) < n }"
                  >{{ name }} {{ journal.count(name) }}/{{ n }}</span
                >
              </div>
            </div>
            <button v-if="j.known.includes(id)" class="pill primary" @click="place(id)">摆放<ChevronRight /></button>
            <button
              v-else
              class="pill primary"
              :disabled="
                !journal.affordable(recipes[id].cost) ||
                (recipes[id].species || 0) > count ||
                (recipes[id].known || 0) > j.known.length
              "
              @click="make(id)"
            >
              制作
            </button>
          </div>
        </div>
      </template>
      <template v-else>
        <p v-if="!report" class="tip">
          出货获得柚币，用于手作和扩建。卖出的鱼虫会留在图鉴里，茶点和煮好的茶要留着开茶会，不能出货；灶台做好的菜品可以直接出货，也能送礼或摆到家具上装饰。
        </p>
        <div class="empty" v-if="!sellable.length">
          <Icon id="bag" />
          <h3>暂时没有可出货的物品</h3>
          <p>试试空手摇树，或去河边抛一竿吧</p>
        </div>
        <div v-else class="task shipment" v-for="[name, n] in sellable" :key="name">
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
  color: #7d5324;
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
.sticker .slot svg {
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
.sticker.unknown .slot svg {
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
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85em 0.7em;
  padding: 1em 0.85em 1.1em;
}
.pal {
  transform: none;
  animation: none;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  justify-items: stretch;
  gap: 0.42em 0.55em;
  padding: 0.7em 0.85em 0.7em 0.5em;
  border-radius: 1.2em;
  background: #fff8e8;
  box-shadow:
    inset 0 0 0 2px #f2e4c4,
    0 0.14em 0 #eadfc8;
  text-align: left;
}
.pal .slot {
  width: 4.7em;
}
.pal .slot svg {
  width: 5.35em;
}
.pal figcaption {
  justify-items: start;
  gap: 0.25em;
  min-width: 0;
}
.pal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.3em;
  width: 100%;
  margin-bottom: 0.12em;
}
.pal-head b {
  flex: none;
  font-size: 0.96em;
  padding: 0.06em 0.62em;
  white-space: nowrap;
}
.pal small {
  font-size: 0.7em;
  line-height: 1.45;
  color: #8f6a48;
}
.hearts {
  display: flex;
  flex: none;
  gap: 0.04em;
}
.hearts svg {
  width: 0.92em;
  height: 0.92em;
  color: #e0cfab;
  filter: none;
}
.hearts svg.on {
  color: #f0685a;
  fill: currentColor;
}
.hearts svg.on.best {
  color: #f0a93a;
  fill: currentColor;
}
.muted {
  font-size: 0.84em;
  font-weight: 600;
  color: #9b7653;
  margin: 0.2em 0 0.6em;
}
.memories {
  display: grid;
  gap: 0.45em;
  margin-bottom: 0.9em;
}
.memory {
  padding: 0.7em 0.95em;
  border-radius: 1.1em;
  background: #fff9e9;
  box-shadow: inset 0 0 0 2px #f0e3c2;
  font-size: 0.86em;
}
.memory .mem-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.4em 0.5em;
  margin-bottom: 0.25em;
}
.memory .stars {
  display: flex;
  gap: 0.1em;
}
.memory .stars svg {
  width: 1.05em;
  height: 1.05em;
  color: #e9dcc0;
  fill: #e9dcc0;
}
.memory .stars svg.on {
  color: #ffb83e;
  fill: #ffcf5c;
}
.memory .mem-head b {
  color: #a25a2c;
}
.memory .mem-head small {
  margin-left: auto;
  font-weight: 600;
  color: #a08b6a;
}
.mem-line {
  display: flex;
  gap: 0.45em;
  margin: 0.16em 0;
  color: #7d5f42;
  font-weight: 600;
}
.mem-line em {
  flex: none;
  min-width: 2.4em;
  font-style: normal;
  color: #2f7f60;
  font-weight: 800;
}
.sub-head {
  margin: 0.5em 0 0.35em;
  font-size: 0.86em;
  font-weight: 800;
  color: #8f6a48;
}
.tastes {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.4em 0.5em;
  margin-bottom: 0.9em;
}
.taste {
  display: flex;
  align-items: center;
  gap: 0.45em;
  padding: 0.35em 0.55em;
  border-radius: 1em;
  background: #fff9e9;
  box-shadow: inset 0 0 0 2px #f0e3c2;
}
.taste svg {
  width: 3.6em;
  height: 2.7em;
  flex: none;
  overflow: visible;
}
.taste .taste-avatar {
  width: 2.8em;
  height: 2.8em;
  margin: 0 0.4em;
  border-radius: 50%;
  background: #f5ebd1;
  border: 0.12em solid #fff;
  box-shadow: 0 0.1em 0 #d8c69b;
  object-fit: cover;
  flex: none;
}
.taste div {
  display: grid;
  gap: 0.06em;
}
.taste b {
  display: flex;
  align-items: baseline;
  gap: 0.3em;
  font-size: 0.88em;
}
.taste .role {
  font-style: normal;
  font-size: 0.78em;
  font-weight: 700;
  color: #937455;
}
.taste small {
  font-size: 0.74em;
  font-weight: 700;
  color: #2f7f60;
}
.taste small.off {
  color: #b3a487;
}
.recipes {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.4em 0.5em;
  padding-bottom: 0.4em;
}
.recipe {
  padding: 0.55em 0.75em;
  border-radius: 1em;
  background: #fff9e9;
  box-shadow: inset 0 0 0 2px #f0e3c2;
}
.recipe.off {
  opacity: 0.72;
  background: #f6f0e2;
  box-shadow: none;
}
.recipe b {
  display: flex;
  align-items: baseline;
  gap: 0.4em;
  font-size: 0.88em;
}
.recipe b small {
  font-size: 0.74em;
  font-weight: 600;
  color: #a08b6a;
}
.recipe p {
  display: flex;
  flex-wrap: wrap;
  gap: 0.2em 0.5em;
  margin: 0.2em 0 0;
  font-size: 0.76em;
  font-weight: 700;
}
.recipe .ok {
  color: #2f7f60;
}
.recipe .lock {
  color: #c1603f;
}
.recipe .cost {
  color: #936b49;
  font-weight: 600;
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
    padding: 0.55em 0.76em;
  }
  .recipes,
  .tastes {
    grid-template-columns: 1fr;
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
  .sticker .slot svg {
    width: 5.9em;
  }
  .sticker.unknown .slot svg {
    width: 4.4em;
  }
  .pal {
    padding: 0.58em 0.65em 0.58em 0.4em;
    gap: 0.34em 0.42em;
  }
  .pal .slot {
    width: 4.1em;
  }
  .pal .slot svg {
    width: 4.7em;
  }
  .pals {
    gap: 0.65em 0.5em;
    padding: 0.7em 0.6em 0.8em;
  }
}
</style>
