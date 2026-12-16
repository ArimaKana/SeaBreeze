<script setup>
import { computed, ref } from 'vue'
import { Coins, Leaf, Recycle, Sparkles, ArrowDownToLine, Undo2 } from 'lucide-vue-next'
import { recyclable } from '../game/journal.js'
import { BIN_SIZE, COMPOST, isProduce } from '../game/farm.js'
const { game } = defineProps({ game: Object })
const { s, journal } = game
const { ui } = game
const report = ref('')
const inside = computed(() => {
  void ui.revision
  return Object.entries(game.binItem()?.bin || {})
})
const deal = computed(() => journal.quote(Object.fromEntries(inside.value)))
const room = computed(() => BIN_SIZE - deal.value.count)
const wanted = computed(() => journal.wanted())
// Produce first, then whatever is worth the most.
const bag = computed(() =>
  Object.entries(s.bag)
    .filter(([name, n]) => n > 0 && recyclable(name))
    .sort(
      ([a], [b]) => Number(isProduce(b)) - Number(isProduce(a)) || journal.binValue(b) - journal.binValue(a),
    ),
)
const produce = computed(() => bag.value.filter(([name]) => isProduce(name)))
function put(name, n) {
  report.value = ''
  game.binPut(name, n)
}
function putProduce() {
  report.value = ''
  for (const [name, n] of produce.value) game.binPut(name, n)
}
function run() {
  const done = game.recycle()
  if (!done) return
  report.value =
    '回收了 ' +
    done.count +
    ' 件，得到 ' +
    done.coins +
    ' 柚币' +
    (done.compost ? '和 ' + done.compost + ' 份' + COMPOST : '')
}
</script>
<template>
  <div class="bin">
    <p class="want">
      <Sparkles /><span>今天急需<b>{{ wanted }}</b>，回收价翻倍；其他农产加价两成。每 4 件花果还能沤出 1 份堆肥。</span>
    </p>
    <div class="halves">
      <section aria-label="回收箱里">
        <h3>回收箱<small>{{ deal.count }} / {{ BIN_SIZE }}</small></h3>
        <div v-if="inside.length" class="rows">
          <div v-for="[name, n] in inside" :key="name" class="row in">
            <span><b>{{ name }}</b><small>× {{ n }}</small></span>
            <em><Coins />{{ journal.binValue(name) * n }}</em>
            <button class="pill" :aria-label="'取回' + name" @click="game.binTake(name, n)"><Undo2 />取回</button>
          </div>
        </div>
        <p v-else class="hollow">{{ report || '把背包里的东西放进来，再点「开始回收」' }}</p>
      </section>
      <section aria-label="背包里">
        <h3>
          背包<button v-if="produce.length" class="pill all" :disabled="!room" @click="putProduce">
            <ArrowDownToLine />放入全部农产
          </button>
        </h3>
        <div v-if="bag.length" class="rows">
          <div v-for="[name, n] in bag" :key="name" class="row" :class="{ hot: name === wanted }">
            <span><b>{{ name }}</b><small>× {{ n }}</small></span>
            <em><Coins />{{ journal.binValue(name) }}</em>
            <button v-if="n > 1" class="pill" :disabled="!room" :aria-label="'放入 1 份' + name" @click="put(name, 1)">
              放 1
            </button>
            <button class="pill" :disabled="!room" :aria-label="'放入全部' + name" @click="put(name, n)">
              {{ n > 1 ? '全放' : '放入' }}
            </button>
          </div>
        </div>
        <p v-else class="hollow">背包里没有能回收的东西，去菜园里收一茬吧</p>
      </section>
    </div>
    <div class="deal">
      <b><Coins />{{ deal.coins }} 柚币</b>
      <b class="leaf"><Leaf />{{ COMPOST }} × {{ deal.compost }}</b>
      <button class="pill primary" :disabled="!deal.count" @click="run"><Recycle />开始回收</button>
    </div>
  </div>
</template>
<style scoped>
.bin {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
  gap: 0.75em;
}
.bin svg {
  width: 1.15em;
  height: 1.15em;
  flex: none;
}
.want {
  display: flex;
  align-items: center;
  gap: 0.55em;
  margin: 0;
  padding: 0.65em 1em;
  border-radius: 1em;
  background: #fff0c4;
  color: #8a5a24;
  font-size: 0.88em;
  font-weight: 600;
}
.want b {
  margin: 0 0.2em;
  color: #c9612a;
}
.halves {
  display: grid;
  grid-template-columns: 1fr 1.18fr;
  gap: 0.75em;
  flex: 1;
  min-height: 0;
}
section {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 0.7em 0.75em;
  border-radius: 1.25em;
  background: #f6efd9;
}
section:first-child {
  background: #e3f2dc;
}
h3 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5em;
  min-height: 2.1em;
  margin: 0 0.25em 0.45em;
  font-size: 1em;
}
h3 small,
.row small {
  font-size: 0.85em;
  font-weight: 700;
  color: #936b49;
}
.rows {
  display: grid;
  align-content: start;
  gap: 0.4em;
  overflow-y: auto;
  touch-action: pan-y;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #d9cba4 transparent;
  padding: 0 0.15em 0.3em 0;
}
.row {
  display: flex;
  align-items: center;
  gap: 0.4em;
  padding: 0.38em 0.45em 0.38em 0.8em;
  border-radius: 1em;
  background: #fffbec;
}
.row.hot {
  box-shadow: inset 0 0 0 0.15em #ffc24d;
}
.row span {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.4em;
}
.row em {
  display: flex;
  align-items: center;
  gap: 0.22em;
  font-style: normal;
  font-size: 0.88em;
  color: #b0741f;
  font-variant-numeric: tabular-nums;
}
.row .pill,
h3 .all {
  gap: 0.25em;
  padding: 0.42em 0.75em;
  font-size: 0.85em;
}
.window .row .pill {
  display: flex;
  align-items: center;
}
h3 .all {
  display: flex;
  align-items: center;
  background: #fffbec;
}
.hollow {
  margin: auto;
  padding: 1em;
  text-align: center;
  font-size: 0.9em;
  font-weight: 600;
  color: #7c6a4a;
}
.deal {
  display: flex;
  align-items: center;
  gap: 1.2em;
}
.deal b {
  display: flex;
  align-items: center;
  gap: 0.35em;
  color: #b0741f;
  font-variant-numeric: tabular-nums;
}
.deal b.leaf {
  color: #2f7f60;
}
.deal .primary {
  display: flex;
  align-items: center;
  gap: 0.4em;
  margin-left: auto;
  padding-inline: 1.6em;
}
</style>
