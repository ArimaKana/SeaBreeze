<script setup>
import { computed } from 'vue'
import {
  Coffee,
  Cookie,
  MessageCircle,
  Heart,
  Flame,
  Star,
  Sparkles,
  Coins,
  X,
  Music,
  Check,
  Gift,
} from 'lucide-vue-next'
import { TEAS, TREATS, RECIPES, FAVORITES } from '../game/tea.js'
import { stickers } from './stickers.js'
const { game } = defineProps({ game: Object })
const { ui } = game
const p = computed(() => ui.party)
const result = computed(() => (p.value?.phase === 'result' ? p.value.result : null))
const hosting = computed(() => !!p.value && p.value.phase !== 'result')
const marks = computed(() => ui.partyMarks || [])
const pickGuest = computed(() => (ui.partyPick ? p.value?.guests.find((g) => g.id === ui.partyPick) : null))
const wishIcon = { tea: Coffee, treat: Cookie, chat: MessageCircle }
const dones = computed(() => p.value?.guests.filter((g) => g.done).length || 0)
const phaseText = computed(() => {
  if (!p.value) return ''
  if (p.value.phase === 'gather') return '客人们正循着茶香赶来…'
  if (p.value.phase === 'ending') return '大家都心满意足啦！'
  return '点点客人，回应心愿'
})
const favTea = (id) => TEAS[FAVORITES[id]?.tea]?.name || ''
const favTreat = (id) => TREATS[FAVORITES[id]?.treat]?.name || ''
const kindLabel = (id) => (TEAS[id] ? '茶' : '点心')
function bubble(m) {
  return m.done || m.wish
}
function pick(id) {
  game.serveParty(ui.partyPick, 'treat', id)
}
</script>
<template>
  <div class="party-hud" v-if="p">
    <template v-if="hosting">
      <div class="top">
        <div class="bar cream">
          <b class="title"><Coffee />海风茶话会</b>
          <span class="phase">{{ phaseText }}</span>
          <span class="meta heat"><Flame />{{ p.heat }}</span>
          <span class="meta" v-if="p.phase !== 'gather'"><Heart />{{ dones }}/{{ p.guests.length }}</span>
          <button class="pill end" @click="game.endParty()"><X />散会</button>
        </div>
      </div>
      <div class="marks">
        <button
          v-for="m in marks"
          :key="m.id"
          class="mark"
          v-show="bubble(m)"
          :class="{ done: m.done, pick: ui.partyPick === m.id }"
          :style="{ left: m.left + '%', top: m.top + '%' }"
          :aria-label="m.done ? '已经尽兴' : '回应心愿'"
          @click.stop="game.tapGuest(m.id)"
        >
          <span class="bubble">
            <Heart v-if="m.done" class="full" />
            <component :is="wishIcon[m.wish]" v-else-if="m.wish" />
            <i v-if="!m.done" class="timer"><em :style="{ width: Math.max(0, Math.min(1, m.frac)) * 100 + '%' }"></em></i>
          </span>
        </button>
      </div>
      <div class="pick-bar cream" v-if="pickGuest">
        <b><Cookie />{{ pickGuest.name }}想尝尝点心</b>
        <div class="pick-list">
          <button v-for="id in p.treats" :key="id" class="pill" @click="pick(id)">
            {{ TREATS[id]?.name }}
          </button>
        </div>
        <button class="round" aria-label="取消" @click="ui.partyPick = null"><X /></button>
      </div>
    </template>
    <div class="shade result" v-if="result">
      <section class="window w-result" role="dialog" aria-label="茶会结算">
        <header>
          <h2><Sparkles />茶会结束啦</h2>
          <button aria-label="关闭" class="round" @click="game.closePartyResult()"><X /></button>
        </header>
        <div class="content">
          <div class="tier">
            <div class="stars" :aria-label="result.tier + ' 星茶会'">
              <Star v-for="n in 3" :key="n" :class="{ on: n <= result.tier }" />
            </div>
            <h3>{{ result.tierName }}</h3>
            <p>热度 {{ result.heat }} · 舒适度 {{ result.comfort }}</p>
          </div>
          <div class="guests">
            <figure v-for="g in result.guests" :key="g.id">
              <span class="face">
                <svg viewBox="0 0 80 60" role="img" :aria-label="g.name">
                  <g v-html="stickers[g.name]"></g>
                </svg>
              </span>
              <figcaption>
                <b>{{ g.name }}</b>
                <span class="hearts" :aria-label="g.mood + ' 颗尽兴心'">
                  <Heart v-for="n in 3" :key="n" :class="{ on: n <= g.mood }" />
                </span>
                <small v-if="g.favored.tea || g.favored.treat">
                  <span v-if="g.favored.tea">爱喝 {{ favTea(g.id) }}</span>
                  <span v-if="g.favored.treat">爱吃 {{ favTreat(g.id) }}</span>
                </small>
                <small v-else-if="g.mood >= 3">尽兴回礼</small>
              </figcaption>
            </figure>
          </div>
          <div class="gains" v-if="result.newTastes.length || result.hearts.length || result.newLearned.length || result.gifts.length">
            <p v-for="t in result.newTastes" :key="'t' + t.animal + t.kind" class="gain taste">
              <Sparkles />发现 {{ t.name }} 的新口味：{{ t.kind === 'tea' ? '爱喝' : '爱吃' }} {{ t.recipeName }}
            </p>
            <p v-for="h in result.hearts" :key="'h' + h.id" class="gain heart">
              <Heart />{{ h.name }} 好感 +{{ h.gain
              }}<template v-if="h.became">，成为朋友啦！送你 {{ h.gift }}</template>
            </p>
            <p v-for="r in result.newLearned" :key="'r' + r" class="gain recipe">
              <Star />学会新配方：{{ RECIPES[r]?.name }}（{{ kindLabel(r) }}）
            </p>
            <p v-for="g in result.gifts" :key="'g' + g.name" class="gain gift">
              <Gift />{{ g.name }} 回礼 ×{{ g.n }}
            </p>
          </div>
          <div class="coins">
            <b><Coins />柚币 +{{ result.coins }}</b>
            <span>
              <Check />记忆卡已收进手账 · {{ result.memory.season }}季 {{ result.memory.day }} 日
            </span>
          </div>
        </div>
        <button class="pill primary wide close" @click="game.closePartyResult()">
          收下回忆 <Music />
        </button>
      </section>
    </div>
  </div>
</template>
<style scoped>
.party-hud {
  position: absolute;
  inset: 0;
  z-index: 8;
  pointer-events: none;
}
.top {
  position: absolute;
  top: var(--base);
  left: 50%;
  transform: translateX(-50%);
  max-width: 94vw;
}
.bar {
  display: flex;
  align-items: center;
  gap: 0.65em;
  padding: 0.45em 0.55em 0.45em 1em;
  border-radius: 3em;
  pointer-events: auto;
  white-space: nowrap;
  font-size: 0.98em;
}
.bar .title {
  display: flex;
  align-items: center;
  gap: 0.3em;
  color: #2f7f60;
}
.bar svg {
  width: 1.15em;
  height: 1.15em;
}
.bar .phase {
  color: #936b49;
  font-weight: 700;
  font-size: 0.88em;
}
.bar .meta {
  display: flex;
  align-items: center;
  gap: 0.22em;
  border-radius: 1.5em;
  padding: 0.22em 0.7em;
  background: #f6efd9;
  color: #7d5526;
  font-weight: 800;
  font-size: 0.88em;
}
.bar .meta.heat {
  background: #ffe8cf;
  color: #c9612a;
}
.bar .end {
  display: flex;
  align-items: center;
  gap: 0.2em;
  padding: 0.42em 0.85em;
  font-size: 0.86em;
  background: #f7edd6;
}
.marks {
  position: absolute;
  inset: 0;
}
.mark {
  position: absolute;
  transform: translate(-50%, -100%);
  pointer-events: auto;
  background: none;
  padding: 0;
  animation: bob 1.5s ease-in-out infinite;
}
.bubble {
  position: relative;
  display: grid;
  place-items: center;
  min-width: 2.5em;
  padding: 0.35em 0.45em 0.5em;
  border-radius: 1.2em 1.2em 1.2em 0.35em;
  background: #fffbea;
  border: 0.16em solid #fffdf5;
  box-shadow:
    0 0.2em 0 #e6d4a8,
    0 0.35em 0.8em #405f3055;
  color: #6b4d35;
  transform-origin: 20% 100%;
}
.bubble svg {
  width: 1.35em;
  height: 1.35em;
}
.bubble svg.full {
  color: #f0685a;
  fill: #f0685a;
}
.mark.pick .bubble {
  background: #fff0c6;
  border-color: #ffcf6c;
  box-shadow:
    0 0 0 0.18em #ffb347,
    0 0.2em 0 #e6b25a;
}
.mark.done {
  animation: none;
  opacity: 0.92;
}
.timer {
  position: absolute;
  left: 0.42em;
  right: 0.42em;
  bottom: 0.22em;
  height: 0.22em;
  border-radius: 1em;
  background: #eee3c8;
  overflow: hidden;
}
.timer em {
  display: block;
  height: 100%;
  background: #66c4a3;
}
.pick-bar {
  position: absolute;
  bottom: var(--base);
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 0.7em;
  padding: 0.5em 0.6em 0.5em 1em;
  border-radius: 2.4em;
  pointer-events: auto;
  max-width: 94vw;
}
.pick-bar > b {
  display: flex;
  align-items: center;
  gap: 0.3em;
  color: #a25a2c;
  white-space: nowrap;
  font-size: 0.92em;
}
.pick-bar b svg {
  width: 1.15em;
  height: 1.15em;
}
.pick-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35em;
}
.pick-list .pill {
  padding: 0.45em 0.8em;
  font-size: 0.86em;
}
.pick-bar .round {
  width: 1.9em;
  height: 1.9em;
  box-shadow: 0 0.12em 0 #e4d1a8;
  background: #f6ebce;
  flex: none;
}
.pick-bar .round svg {
  width: 1.05em;
  height: 1.05em;
}
.shade.result {
  pointer-events: auto;
}
.w-result {
  width: min(36em, 94vw);
}
.w-result .content {
  font-size: 0.96em;
}
.tier {
  text-align: center;
  padding: 0.2em 0 0.8em;
}
.stars {
  display: flex;
  justify-content: center;
  gap: 0.35em;
}
.stars svg {
  width: 2.1em;
  height: 2.1em;
  color: #e9dcc0;
  fill: #e9dcc0;
}
.stars svg.on {
  color: #ffb83e;
  fill: #ffcf5c;
}
.tier h3 {
  margin: 0.3em 0 0.1em;
  font-size: 1.35em;
  color: #a25a2c;
}
.tier p {
  margin: 0;
  font-size: 0.86em;
  color: #936b49;
}
.guests {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.45em;
}
.guests figure {
  display: flex;
  align-items: center;
  gap: 0.5em;
  margin: 0;
  padding: 0.45em 0.7em;
  border-radius: 1.1em;
  background: #fff9e9;
  box-shadow: inset 0 0 0 2px #f0e3c2;
}
.guests .face {
  width: 4.3em;
  flex: none;
}
.guests .face svg {
  width: 100%;
  overflow: visible;
}
.guests figcaption {
  display: grid;
  gap: 0.1em;
}
.guests b {
  font-size: 0.92em;
}
.guests .hearts {
  display: flex;
  gap: 0.1em;
}
.guests .hearts svg {
  width: 0.9em;
  height: 0.9em;
  color: #e6d7b3;
}
.guests .hearts svg.on {
  color: #f0685a;
  fill: #f0685a;
}
.guests small {
  display: flex;
  flex-wrap: wrap;
  gap: 0.1em 0.35em;
  font-size: 0.72em;
  font-weight: 700;
  color: #2f7f60;
}
.gains {
  display: grid;
  gap: 0.32em;
  margin-top: 0.75em;
}
.gain {
  display: flex;
  align-items: center;
  gap: 0.4em;
  margin: 0;
  padding: 0.42em 0.75em;
  border-radius: 0.9em;
  font-size: 0.84em;
  font-weight: 700;
  background: #f6efd9;
  color: #7d5526;
}
.gain svg {
  width: 1.1em;
  height: 1.1em;
  flex: none;
}
.gain.taste {
  background: #f9ecd2;
  color: #a25a2c;
}
.gain.heart {
  background: #ffe4e1;
  color: #c24c55;
}
.gain.recipe {
  background: #e6f3de;
  color: #2f7f60;
}
.gain.gift {
  background: #fff2c9;
  color: #93622c;
}
.coins {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3em 0.9em;
  margin-top: 0.75em;
  padding: 0.6em 0.85em;
  border-radius: 1.1em;
  background: #fff5dc;
  font-size: 0.85em;
}
.coins b {
  display: flex;
  align-items: center;
  gap: 0.3em;
  color: #c47a1d;
  font-size: 1.08em;
}
.coins svg {
  width: 1.1em;
  height: 1.1em;
}
.coins span {
  display: flex;
  align-items: center;
  gap: 0.25em;
  font-weight: 600;
  color: #936b49;
}
.close {
  margin-top: 0.9em;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.35em;
}
.close svg {
  width: 1.15em;
  height: 1.15em;
}
@keyframes bob {
  50% {
    transform: translate(-50%, -112%);
  }
}
@media (pointer: coarse), (max-width: 850px) {
  .bar {
    font-size: 0.9em;
    gap: 0.45em;
  }
  .bar .phase {
    display: none;
  }
  .pick-bar {
    bottom: 17vh;
  }
}
@media (max-width: 720px) {
  .guests {
    grid-template-columns: 1fr;
  }
}
@media (prefers-reduced-motion: reduce) {
  .mark {
    animation: none;
  }
}
</style>
