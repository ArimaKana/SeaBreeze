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
  ClipboardList,
  Hand,
} from 'lucide-vue-next'
import { TEAS, TREATS, RECIPES, favoriteOf, favoriteTopicOf, guestProfile, TOPICS, POUR, tierHeat } from '../game/tea.js'
import { stickers } from './stickers.js'
import { lookImage } from './lookImages.js'
const { game } = defineProps({ game: Object })
const { ui } = game
const p = computed(() => ui.party)
const result = computed(() => (p.value?.phase === 'result' ? p.value.result : null))
const hosting = computed(() => !!p.value && p.value.phase !== 'result')
const marks = computed(() => ui.partyMarks || [])
const tastes = (id) => game.s.journal.tea.tastes?.[id] || {}
const pickGuest = computed(() => (ui.partyPick ? p.value?.guests.find((g) => g.id === ui.partyPick) : null))
const wishIcon = { tea: Coffee, treat: Cookie, chat: MessageCircle }
const dones = computed(() => p.value?.guests.filter((g) => g.done).length || 0)
const phaseText = computed(() => {
  if (!p.value) return ''
  if (p.value.phase === 'gather') return '客人们正循着茶香赶来…'
  if (p.value.phase === 'ending') return '大家都心满意足啦！'
  return '点点客人，回应心愿'
})
const favTea = (id) => TEAS[favoriteOf(id)?.tea]?.name || ''
const favTreat = (id) => TREATS[favoriteOf(id)?.treat]?.name || ''
const visitorAvatar = (id) => {
  const p = guestProfile(id)
  return p?.look?.hair ? lookImage('hair-' + p.look.hair) : ''
}
const kindLabel = (id) => (TEAS[id] ? '茶' : '点心')
// What the guest in front of you seems to want, in the words of the recipe notes.
const ask = computed(() => {
  const g = pickGuest.value
  if (!g) return ''
  if (g.wish === 'chat') return g.name + '想聊聊天，聊什么好呢？'
  const note = TREATS[g.want]?.note
  return note ? g.name + '想吃「' + note + '」的点心' : g.name + '想尝尝点心'
})
const options = computed(() =>
  (pickGuest.value ? game.partyOptions() : []).map((id) => {
    const g = pickGuest.value,
      chat = g.wish === 'chat'
    const loved = chat
      ? tastes(g.id).topic && favoriteTopicOf(g) === id
      : tastes(g.id).treat && favoriteOf(g.id)?.treat === id
    return { id, loved, label: chat ? TOPICS[id] : TREATS[id]?.name }
  }),
)
const pourGuest = computed(() => (ui.partyPour ? p.value?.guests.find((g) => g.id === ui.partyPour.id) : null))
const toasting = computed(() => p.value?.phase === 'hosting' && p.value.cheer && !p.value.cheer.done && ui.partyMarks && performance.now() <= p.value.cheer.until)
// The heat bar fills up to the third star.
const goals = computed(() => tierHeat(p.value?.guests.length || 2))
const heatWidth = computed(() => Math.min(100, (p.value.heat / goals.value[3]) * 100) + '%')
const popAt = (id) => marks.value.find((m) => m.id === id) || { left: 50, top: 50 }
const digit = !window.matchMedia?.('(pointer: coarse)').matches
function bubble(m) {
  return m.done || m.wish
}
</script>
<template>
  <div class="party-hud" v-if="p">
    <template v-if="hosting">
      <div class="top">
        <div class="bar cream">
          <b class="title"><Coffee />海风茶话会</b>
          <span class="phase">{{ phaseText }}</span>
          <span class="meta heat" :aria-label="'热度 ' + p.heat"
            ><Flame />{{ p.heat
            }}<i class="gauge"
              ><em :style="{ width: heatWidth }"></em
              ><Star
                v-for="n in [2, 3]"
                :key="n"
                :class="{ on: p.heat >= goals[n] }"
                :style="{ left: (goals[n] / goals[3]) * 100 + '%' }" /></i
          ></span>
          <span class="meta combo" v-if="p.combo > 1" :key="p.combo"><Sparkles />默契 ×{{ p.combo }}</span>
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
      <div class="pops" aria-hidden="true">
        <b
          v-for="x in ui.partyPops"
          :key="x.key"
          :class="x.kind"
          :style="{ left: popAt(x.guest).left + '%', top: popAt(x.guest).top + '%' }"
          >{{ x.text }}</b
        >
      </div>
      <button v-if="toasting" class="toasting" @click="game.cheer()"><Sparkles />一起举杯！</button>
      <div class="pick-bar pour cream" v-if="pourGuest" @pointerdown.stop="game.stopPour()">
        <b><Coffee />给{{ pourGuest.name }}倒茶，七分满最好</b>
        <div class="cup" role="img" aria-label="茶杯里的茶正在上涨">
          <i class="zone" :style="{ left: POUR.from * 100 + '%', width: (POUR.to - POUR.from) * 100 + '%' }"></i>
          <em :key="ui.partyPour.at" :style="{ animationDuration: ui.partyPour.ms + 'ms' }"></em>
        </div>
        <button class="pill primary stop" @click="(e) => !e.detail && game.stopPour()">
          <Hand />停<kbd v-if="digit">E</kbd>
        </button>
      </div>
      <div class="pick-bar cream" v-else-if="pickGuest">
        <b><component :is="wishIcon[pickGuest.wish]" />{{ ask }}</b>
        <div class="pick-list">
          <button v-for="(o, i) in options" :key="o.id" class="pill" :class="{ loved: o.loved }" @click="game.partyChoose(o.id)">
            <kbd v-if="digit">{{ i + 1 }}</kbd><Heart v-if="o.loved" />{{ o.label }}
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
            <ul class="feats">
              <li>最高默契 ×{{ result.stats.combo }}</li>
              <li>七分满 {{ result.stats.pour }} 杯</li>
              <li>猜中点心 {{ result.stats.guess }} 次</li>
              <li>聊得投机 {{ result.stats.topic }} 次</li>
            </ul>
            <p v-if="result.tier < 3" class="next">热度再高 {{ goals[result.tier + 1] - result.heat }} 就能多一颗星</p>
          </div>
          <div class="guests">
            <figure v-for="g in result.guests" :key="g.id">
              <span class="face" :class="{ visitor: g.type === 'visitor' }">
                <img v-if="g.type === 'visitor'" class="visitor-avatar" :src="visitorAvatar(g.id)" :alt="g.name" />
                <svg v-else viewBox="0 0 80 60" role="img" :aria-label="g.name">
                  <g v-html="stickers[g.name]"></g>
                </svg>
              </span>
              <figcaption>
                <b>{{ g.name }}<em v-if="g.title" class="role">{{ g.title }}</em></b>
                <span class="hearts" :aria-label="g.mood + ' 颗尽兴心'">
                  <Heart v-for="n in 3" :key="n" :class="{ on: n <= g.mood }" />
                </span>
                <small v-if="g.favored.tea || g.favored.treat || g.favored.topic">
                  <span v-if="g.favored.tea">爱喝 {{ favTea(g.id) }}</span>
                  <span v-if="g.favored.treat">爱吃 {{ favTreat(g.id) }}</span>
                  <span v-if="g.favored.topic">爱聊 {{ TOPICS[favoriteTopicOf(g)] }}</span>
                </small>
                <small v-else-if="g.mood >= 3">尽兴回礼</small>
              </figcaption>
            </figure>
          </div>
          <div class="gains" v-if="result.orders.length || result.newTastes.length || result.hearts.length || result.newLearned.length || result.gifts.length">
            <p v-for="o in result.orders" :key="'o' + o.id" class="gain order">
              <ClipboardList />完成今日茶单：{{ o.text }}，柚币 +{{ o.coins }}
            </p>
            <p v-for="t in result.newTastes" :key="'t' + t.animal + t.kind" class="gain taste">
              <Sparkles />发现 {{ t.name }} 的新口味：{{ { tea: '爱喝', treat: '爱吃', topic: '爱聊' }[t.kind] }} {{ t.recipeName }}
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
.bar .heat .gauge {
  position: relative;
  width: 6.2em;
  height: 0.5em;
  margin: 0 0.5em 0 0.35em;
  border-radius: 1em;
  background: #f6cfa8;
}
.bar .gauge em {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: #f58a4b;
  transition: width 0.35s ease-out;
}
.bar .gauge svg {
  position: absolute;
  top: 50%;
  width: 1.3em;
  height: 1.3em;
  transform: translate(-50%, -50%);
  color: #d99b62;
  fill: #fff1dc;
}
.bar .gauge svg.on {
  color: #e9962a;
  fill: #ffd25e;
}
.bar .meta.combo {
  background: #d8f1d5;
  color: #24785c;
  animation: pop-in 0.22s ease-out;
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
.pick-list .loved {
  color: #c24c55;
  background: #ffe4e1;
}
.pick-list .pill,
.pour .stop {
  display: flex;
  align-items: center;
  gap: 0.35em;
}
.pick-list .pill svg,
.pour .stop svg {
  width: 1.05em;
  height: 1.05em;
}
.pick-list kbd,
.pour kbd {
  background: #fffdf5;
}
.pops b {
  position: absolute;
  transform: translate(-50%, -100%);
  padding: 0.2em 0.65em;
  border-radius: 1em;
  background: #fffbeaeb;
  color: #8a6136;
  font-size: 0.92em;
  white-space: nowrap;
  animation: rise 1.4s ease-out both;
}
.pops b.great,
.pops b.cheer {
  background: #ffdf7c;
  color: #8a4a12;
}
.pops b.slip {
  background: #e9e1cd;
  color: #7c6a4a;
}
@keyframes rise {
  0% {
    opacity: 0;
    transform: translate(-50%, -60%) scale(0.7);
  }
  18% {
    opacity: 1;
    transform: translate(-50%, -150%) scale(1.08);
  }
  75% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -260%);
  }
}
.toasting {
  position: absolute;
  bottom: 30%;
  left: 50%;
  display: flex;
  align-items: center;
  gap: 0.45em;
  padding: 0.7em 1.5em;
  border: 0.18em solid #fff6d8;
  border-radius: 3em;
  background: #f9903f;
  color: #fffbea;
  font-size: 1.2em;
  pointer-events: auto;
  translate: -50% 0;
  box-shadow: 0 0.24em 0 #cf6c22;
  animation: pulse 0.5s ease infinite alternate;
}
.toasting svg {
  width: 1.2em;
  height: 1.2em;
}
.pour .cup {
  position: relative;
  width: 13em;
  height: 1.5em;
  overflow: hidden;
  border-radius: 0.5em 0.5em 0.9em 0.9em;
  background: #f3e7cb;
  box-shadow: inset 0 0 0 0.14em #e3cfa3;
}
.pour .zone {
  position: absolute;
  inset: 0 auto;
  background: #8ed3a5;
  box-shadow:
    -0.12em 0 0 #3f9b73,
    0.12em 0 0 #3f9b73;
}
.pour .cup em {
  position: absolute;
  inset: 0.2em auto 0.2em 0;
  width: 100%;
  border-radius: 0 0.3em 0.3em 0;
  background: #c9772ce0;
  transform-origin: left;
  animation: fill linear both;
}
@keyframes fill {
  from {
    transform: scaleX(0);
  }
}
.pour .stop {
  padding: 0.5em 1.1em;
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
.feats {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.35em;
  margin: 0.55em 0 0;
  padding: 0;
  list-style: none;
}
.feats li {
  padding: 0.25em 0.8em;
  border-radius: 1em;
  background: #f6efd9;
  color: #7d5526;
  font-size: 0.82em;
  font-weight: 700;
}
.tier .next {
  margin-top: 0.5em;
  color: #c9612a;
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
  display: grid;
  place-items: center;
}
.guests .face svg {
  width: 100%;
  overflow: visible;
}
.guests .visitor-avatar {
  width: 3.1em;
  height: 3.1em;
  border-radius: 50%;
  background: #f5ebd1;
  border: 0.12em solid #fff;
  box-shadow: 0 0.1em 0 #d8c69b;
  object-fit: cover;
}
.guests figcaption {
  display: grid;
  gap: 0.1em;
}
.guests b {
  display: flex;
  align-items: baseline;
  gap: 0.3em;
  font-size: 0.92em;
}
.guests .role {
  font-style: normal;
  font-size: 0.78em;
  font-weight: 700;
  color: #937455;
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
.gain.order {
  background: #dff0f4;
  color: #2c6f86;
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
  .bar .heat .gauge {
    width: 4.4em;
  }
  .pick-list .pill {
    padding: 0.65em 0.95em;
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
