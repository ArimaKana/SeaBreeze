<script setup>
import { computed, ref } from 'vue'
import { Armchair, Undo2, Plus, Flame, Sparkles } from 'lucide-vue-next'
import { names } from '../game/catalog.js'
import { surfaceSpec, isDishName } from '../game/cooking.js'
const { game } = defineProps({ game: Object })
const { s, ui } = game
const report = ref('')
const surface = computed(() => {
  void ui.revision
  return game.surfaceItem()
})
const spec = computed(() => surfaceSpec(surface.value?.id))
const placed = computed(() => {
  void ui.revision
  return [...(surface.value?.dishes || [])]
})
const full = computed(() => !!spec.value && placed.value.length >= spec.value.slots.length)
const bagDishes = computed(() => {
  void ui.revision
  return Object.entries(s.bag)
    .filter(([name, n]) => n > 0 && isDishName(name))
    .sort(([a], [b]) => a.localeCompare(b, 'zh-CN'))
})
function put(name) {
  report.value = ''
  if (!game.surfacePut(name)) report.value = '已经摆满了，先取回一道吧'
}
function take(i) {
  report.value = ''
  game.surfaceTake(i)
}
</script>
<template>
  <div class="surface" v-if="surface">
    <p class="head">
      <Armchair /><span>{{ names[surface.id] }}上已经摆了 {{ placed.length }} / {{ spec.slots.length }} 道菜品</span>
    </p>
    <section aria-label="已经摆好的菜品">
      <h3>已摆放 <small>{{ placed.length }} / {{ spec.slots.length }}</small></h3>
      <div v-if="placed.length" class="rows">
        <div v-for="(name, i) in placed" :key="i" class="row">
          <span><b>{{ name }}</b></span>
          <button class="pill" :aria-label="'取回' + name" @click="take(i)"><Undo2 />取回</button>
        </div>
      </div>
      <p v-else class="hollow">还没有摆上菜品，从下面挑一道摆出来装饰吧</p>
    </section>
    <section aria-label="背包里的菜品">
      <h3>背包菜品 <small>{{ bagDishes.length }} 种</small></h3>
      <div v-if="bagDishes.length" class="rows">
        <div v-for="[name, n] in bagDishes" :key="name" class="row">
          <span><b>{{ name }}</b><small>× {{ n }}</small></span>
          <button class="pill" :disabled="full" :aria-label="'摆放' + name" @click="put(name)"><Plus />摆放</button>
        </div>
      </div>
      <p v-else class="hollow">背包里还没有做好的菜品，去灶台烹饪几道再来摆盘吧</p>
    </section>
    <p class="tip">
      <Sparkles />
      <span>按 K 或靠近灶台按 E 就能烹饪。菜品可以摆在这里装饰，也能出货换柚币或送给访客。</span>
    </p>
    <p v-if="report" class="report"><Flame />{{ report }}</p>
  </div>
  <div class="surface empty" v-else>
    <div class="empty-card">
      <span class="empty-icon"><Armchair /></span>
      <h3>这里已经没有可以摆设的家具了</h3>
      <p>回到场景里重新点击餐桌、茶几或架子，就能继续摆盘。</p>
    </div>
  </div>
</template>
<style scoped>
.surface {
  display: flex;
  flex-direction: column;
  gap: 0.75em;
  flex: 1;
  min-height: 0;
}
.surface svg {
  width: 1.15em;
  height: 1.15em;
  flex: none;
}
.head {
  display: flex;
  align-items: center;
  gap: 0.5em;
  margin: 0;
  padding: 0.65em 1em;
  border-radius: 1em;
  background: #fff0c4;
  color: #8a5a24;
  font-size: 0.9em;
  font-weight: 700;
}
section {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 0.7em 0.75em;
  border-radius: 1.25em;
  background: #f6efd9;
}
section:first-of-type {
  flex: 1;
  background: #e3f2dc;
}
section:nth-of-type(2) {
  flex: 1;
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
  padding: 0.45em 0.5em 0.45em 0.85em;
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
  padding: 0.42em 0.78em;
  font-size: 0.85em;
}
.hollow {
  margin: auto;
  padding: 1em 0.7em;
  text-align: center;
  font-size: 0.9em;
  font-weight: 600;
  color: #7c6a4a;
}
.tip {
  display: flex;
  align-items: flex-start;
  gap: 0.45em;
  margin: 0;
  padding: 0.65em 0.95em;
  border-radius: 1em;
  background: #f9edcf;
  color: #936b49;
  font-size: 0.85em;
  font-weight: 600;
  line-height: 1.5;
}
.tip svg {
  margin-top: 0.15em;
}
.report {
  display: flex;
  align-items: center;
  gap: 0.4em;
  margin: 0;
  padding: 0.55em 0.9em;
  border-radius: 1em;
  background: #ffe3cf;
  color: #a15230;
  font-size: 0.86em;
  font-weight: 700;
}
.surface.empty {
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
</style>
