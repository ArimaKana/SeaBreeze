<script setup>
import { computed, ref } from 'vue'
import {
  Flame,
  ChefHat,
  RotateCcw,
  Plus,
  Check,
  Construction,
  BookOpen,
  Sparkles,
  Soup,
  X,
} from 'lucide-vue-next'
import { DISH_LIST, DISHES, findDish, isCookIngredient, cookable } from '../game/cooking.js'
import { isFish } from '../game/catalog.js'
const { game } = defineProps({ game: Object })
const { s, ui } = game
const report = ref('')
const station = computed(() => {
  void ui.revision
  return game.cookStation()
})
const pot = computed(() => ui.cookPot)
const ingredients = computed(() => {
  void ui.revision
  return Object.entries(s.bag)
    .filter(([name, n]) => n > 0 && isCookIngredient(name))
    .map(([name, count]) => ({
      name,
      count,
      used: pot.value.filter((n) => n === name).length,
      fish: isFish(name),
    }))
    .sort(
      (a, b) =>
        b.used - a.used || Number(a.fish) - Number(b.fish) || a.name.localeCompare(b.name, 'zh-CN'),
    )
})
const predicted = computed(() => {
  const id = findDish(pot.value)
  return id ? DISHES[id] : null
})
const madeIds = computed(() => {
  void ui.revision
  return s.journal.cooking?.made || []
})
const made = (id) => madeIds.value.includes(id)
const madeCount = computed(() => DISH_LIST.filter((dish) => made(dish.id)).length)
const canMake = (id) => cookable(s.bag, id)
const costText = (dish) => {
  const list = Object.entries(dish.cost || {}).map(([name, n]) => name + '×' + n)
  if (dish.anyFish) list.push('任意鱼×' + dish.anyFish)
  return list.join(' + ')
}
function add(name) {
  report.value = ''
  game.cookAdd(name)
}
function remove(i) {
  report.value = ''
  game.cookRemove(i)
}
function clearPot() {
  report.value = ''
  game.cookClear()
}
function fill(id) {
  report.value = ''
  if (!game.cookFill(id)) report.value = '背包里的食材还不够，先去收些果蔬或钓鱼吧'
}
function cook() {
  report.value = ''
  const res = game.cookDish()
  if (res.ok) report.value = '做好了 ' + res.name + ' ×1，已经放进背包'
  else if (res.reason === 'missing') report.value = '背包里的食材不够了'
  else if (res.reason === 'recipe') report.value = '这些食材还配不成菜谱里的菜品'
  else if (res.reason === 'empty') report.value = '先往锅里放些食材吧'
}
</script>
<template>
  <div class="cook" v-if="station">
    <div class="halves">
      <section class="pot-side" aria-label="锅里">
        <h3>锅里 <small>{{ pot.length }} / 6</small></h3>
        <div v-if="pot.length" class="pot-grid">
          <button v-for="(name, i) in pot" :key="i" class="chip" :title="'拿出 ' + name" @click="remove(i)">
            <span>{{ name }}</span><X />
          </button>
        </div>
        <p v-else class="hollow">从右边选食材放进锅里，组合出菜谱里的菜品</p>
        <div class="pot-foot">
          <span class="guess" :class="{ ready: predicted }">
            <template v-if="predicted"><Soup />可以做成 <b>{{ predicted.name }}</b></template>
            <template v-else-if="pot.length"><Sparkles />这些食材还配不成菜品</template>
            <template v-else><Sparkles />最多放 6 份食材</template>
          </span>
          <div class="pot-acts">
            <button class="pill" :disabled="!pot.length" @click="clearPot"><RotateCcw />清空</button>
            <button class="pill primary" :disabled="!predicted" @click="cook"><Flame />开始烹饪</button>
          </div>
        </div>
      </section>
      <section aria-label="背包食材">
        <h3>背包食材 <small>{{ ingredients.length }} 种</small></h3>
        <div v-if="ingredients.length" class="rows">
          <div v-for="it in ingredients" :key="it.name" class="row">
            <span>
              <b>{{ it.name }}</b>
              <small>× {{ it.count }}<template v-if="it.used"> · 锅里 {{ it.used }}</template></small>
            </span>
            <button class="pill" :disabled="it.used >= it.count || pot.length >= 6" @click="add(it.name)">
              <Plus />放入
            </button>
          </div>
        </div>
        <p v-else class="hollow">背包里还没有可烹饪的食材，去菜园收些果蔬或钓鱼吧</p>
      </section>
    </div>
    <section class="recipes" aria-label="菜谱">
      <h3>
        菜谱
        <small>已做过 {{ madeCount }} / {{ DISH_LIST.length }} 道</small>
      </h3>
      <div class="recipe-grid">
        <article v-for="dish in DISH_LIST" :key="dish.id" class="recipe" :class="{ ready: canMake(dish.id) }">
          <div class="recipe-head">
            <b>{{ dish.name }}</b>
            <small v-if="made(dish.id)"><Check />已做过</small>
          </div>
          <p class="cost">{{ costText(dish) }}</p>
          <p class="note">{{ dish.note }} · 售价 {{ dish.price }} 柚币</p>
          <button class="pill" :disabled="!canMake(dish.id)" @click="fill(dish.id)"><ChefHat />配好食材</button>
        </article>
      </div>
    </section>
    <p v-if="report" class="report">{{ report }}</p>
  </div>
  <div class="cook empty" v-else>
    <div class="empty-card">
      <span class="empty-icon"><Flame /></span>
      <h3>先摆一个灶台吧</h3>
      <p>
        当前区域还没有灶台。在「建造 → 家具 → 餐厨」摆一个灶台，靠近后按 E，或点右上角「烹饪」就能开始做菜。
      </p>
      <div class="empty-acts">
        <button class="pill primary" @click="game.buildCook()"><Construction />去摆放灶台</button>
        <button class="pill" @click="game.openJournal('出货')"><BookOpen />查看背包和菜谱</button>
      </div>
      <small>摆好灶台后，点右上角「烹饪」或按 K 就能直接回来。</small>
    </div>
  </div>
</template>
<style scoped>
.cook {
  display: flex;
  flex-direction: column;
  gap: 0.75em;
  flex: 1 0 auto;
  min-height: 0;
}
.cook svg {
  width: 1.15em;
  height: 1.15em;
  flex: none;
}
.halves {
  display: grid;
  grid-template-columns: 1fr 1.08fr;
  gap: 0.75em;
  min-height: 0;
}
section {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 0.75em 0.8em;
  border-radius: 1.25em;
  background: #f6efd9;
}
.pot-side {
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
.pot-grid {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 0.4em;
  min-height: 4.2em;
  padding: 0.6em;
  border-radius: 1em;
  background: #fffbec;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.25em;
  height: 2.1em;
  border-radius: 2em;
  padding: 0.1em 0.6em 0.1em 0.75em;
  background: #ffe8b8;
  color: #7d5526;
  font-size: 0.86em;
  font-weight: 800;
  white-space: nowrap;
}
.chip svg {
  width: 0.95em;
  height: 0.95em;
  opacity: 0.65;
}
.rows {
  display: grid;
  align-content: start;
  gap: 0.4em;
  max-height: 11em;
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
.row span {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.4em;
}
.row .pill {
  display: inline-flex;
  align-items: center;
  gap: 0.25em;
  padding: 0.42em 0.75em;
  font-size: 0.85em;
}
.hollow {
  margin: auto;
  padding: 0.85em 0.6em;
  text-align: center;
  font-size: 0.9em;
  font-weight: 600;
  color: #7c6a4a;
}
.pot-foot {
  display: grid;
  gap: 0.65em;
  margin-top: auto;
  padding-top: 0.65em;
}
.guess {
  display: flex;
  align-items: center;
  gap: 0.35em;
  font-size: 0.86em;
  font-weight: 700;
  color: #8a6a45;
}
.guess.ready {
  color: #2f7f60;
}
.guess b {
  color: #24785c;
}
.pot-acts {
  display: flex;
  justify-content: flex-end;
  gap: 0.5em;
}
.pot-acts .pill {
  display: inline-flex;
  align-items: center;
  gap: 0.3em;
  padding: 0.52em 0.95em;
  font-size: 0.86em;
}
.recipes {
  padding-bottom: 0.85em;
}
.recipe-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5em;
}
.recipe {
  display: grid;
  gap: 0.22em;
  padding: 0.6em 0.68em;
  border-radius: 1em;
  background: #fffbec;
  box-shadow: inset 0 0 0 2px #f1e6c8;
}
.recipe.ready {
  box-shadow: inset 0 0 0 2px #8fd3b4;
}
.recipe-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.3em;
}
.recipe-head b {
  font-size: 0.92em;
  color: #5d4426;
}
.recipe-head small {
  display: inline-flex;
  align-items: center;
  gap: 0.16em;
  font-size: 0.72em;
  font-weight: 700;
  color: #2f8e6f;
  white-space: nowrap;
}
.recipe-head small svg {
  width: 0.95em;
  height: 0.95em;
}
.recipe .cost {
  margin: 0;
  font-size: 0.78em;
  font-weight: 700;
  color: #8a5a24;
}
.recipe .note {
  margin: 0;
  font-size: 0.72em;
  color: #9b7f5b;
}
.recipe .pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.25em;
  margin-top: 0.3em;
  padding: 0.38em 0.6em;
  font-size: 0.76em;
}
.recipe .pill svg {
  width: 1.05em;
  height: 1.05em;
}
.report {
  margin: 0;
  padding: 0.55em 0.9em;
  border-radius: 1em;
  background: #e1f3dc;
  color: #2f7f60;
  font-size: 0.86em;
  font-weight: 700;
}
.cook.empty {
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
@media (max-width: 720px) {
  .recipe-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
