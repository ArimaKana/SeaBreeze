<script setup>
import { computed } from 'vue'
import { Users, Sparkles, MapPin, FerrisWheel, Check, Coins, Gift, Heart, Smile, Wind } from 'lucide-vue-next'
import { facilities } from '../game/catalog.js'
import { lookImage } from './lookImages.js'
import { VISITOR_TIP, VISITOR_MOOD_GIFT } from '../game/visitors.js'

const { game } = defineProps({ game: Object })

const summary = computed(() => game.visitorSummary())
const totalFacilities = Object.keys(facilities).length
const unlockedFacilities = computed(() => Object.keys(game.journal.unlockedFacilities()).length)
const pct = computed(() =>
  summary.value.maxVisitors ? Math.min(100, Math.round((summary.value.count / summary.value.maxVisitors) * 100)) : 0,
)
function formatWait(seconds) {
  const s = Math.max(1, Math.ceil(seconds || 0))
  const m = Math.floor(s / 60)
  const r = s % 60
  if (m > 0 && r > 0) return `${m} 分 ${r} 秒`
  if (m > 0) return `${m} 分钟`
  return `${r} 秒`
}
</script>

<template>
  <div class="visitors-panel">
    <div class="visitor-hero">
      <div class="hero-top">
        <div class="hero-badge"><Sparkles /></div>
        <div class="hero-main">
          <div class="hero-title">
            <h3>{{ summary.tier }}</h3>
            <span class="hero-count" :class="{ quiet: summary.phase === 'quiet' && summary.targetCount > 0 }">
              {{
                summary.phase === 'quiet' && summary.targetCount > 0
                  ? `独处时光 · 0 / ${summary.maxVisitors}`
                  : `${summary.count} / ${summary.maxVisitors} 位访客`
              }}
            </span>
          </div>
          <div class="hero-bar" role="progressbar" :aria-valuenow="summary.count" :aria-valuemax="summary.maxVisitors">
            <i :style="{ width: pct + '%' }"></i>
          </div>
        </div>
      </div>
      <div class="hero-stats">
        <div>
          <small>游乐设施</small>
          <b>{{ summary.facilityCount }} 座 · {{ summary.uniqueFacilities }} 种</b>
        </div>
        <div>
          <small>历史最高</small>
          <b>{{ summary.peak }} 位</b>
        </div>
        <div>
          <small>已结识访客</small>
          <b>{{ summary.totalMet }} / {{ summary.rosterCount }} 位</b>
        </div>
      </div>
    </div>

    <p class="visitor-tip">
      <template v-if="summary.phase === 'quiet' && summary.targetCount > 0">
        客人们刚心满意足地回城啦，现在是属于你的海风独处时光～ 约 {{ formatWait(summary.quietLeft) }} 后会有新一批访客陆续从街口来玩，也可以趁现在安心种菜、钓鱼或布置小岛！
      </template>
      <template v-else-if="summary.count >= summary.maxVisitors">
        海岛人气爆棚！当前已有 {{ summary.maxVisitors }} 位访客同游满员，大家玩上一阵后会陆续道别回城，留给你惬意的海风独处时光～
      </template>
      <template v-else-if="summary.pending > 0">
        当前设施已吸引 {{ summary.targetCount }} 位访客的目光，还有 {{ summary.pending }} 位访客正陆续从街口赶来游玩（同时最多 {{ summary.maxVisitors }} 位在岛）！
      </template>
      <template v-else-if="summary.leavingCount > 0 && summary.count > 0">
        已有 {{ summary.leavingCount }} 位访客玩得尽兴正道别回城，其余朋友稍后也会陆续离开，随后进入安静的海风独处时光～
      </template>
      <template v-else-if="summary.leavingCount > 0">
        这一批访客都已玩得心满意足，正沿着海风街口慢慢回城，马上就能享受安静的海风独处时光啦～
      </template>
      <template v-else>
        访客们会分批来岛游玩一阵再道别回城，中间留给你安静的独处时光；每日首次招呼得 +{{ VISITOR_TIP }} 柚币，访客心情 ≥ {{ VISITOR_MOOD_GIFT }} 时还会主动送你礼物，也能直接邀请他们参加茶话会！
      </template>
    </p>

    <div v-if="summary.list.length" class="visitor-list">
      <div v-for="v in summary.list" :key="v.id" class="visitor-card" :class="{ playing: v.playing, happy: v.giftReady }">
        <img class="visitor-avatar" :src="lookImage('hair-' + v.look.hair)" alt="" />
        <div class="visitor-meta">
          <div class="visitor-name">
            <b>{{ v.name }}</b>
            <small>{{ v.title }}</small>
            <span v-if="v.hearts > 0" class="visitor-hearts" :title="'好感度 ' + v.hearts + '/5'">
              <Heart v-for="i in v.hearts" :key="i" fill="currentColor" />
            </span>
          </div>
          <div class="visitor-tags">
            <span class="visitor-status" :class="{ playing: v.playing }">{{ v.status }}</span>
            <span class="mood-tag" :data-tone="v.moodInfo.tone"><Smile />{{ v.moodInfo.label }} {{ v.mood }}</span>
            <span v-if="v.giftReady" class="greet-tag gift"><Gift />有礼物相送</span>
            <span v-else-if="v.giftedToday" class="greet-tag done"><Gift />今日已回礼</span>
            <span v-if="v.greeted" class="greet-tag done"><Check />已招呼</span>
            <span v-else class="greet-tag reward"><Coins />+{{ VISITOR_TIP }} 币</span>
          </div>
        </div>
        <button class="pill visit-btn" @click="game.visitVisitor(v.id)"><MapPin />去看看</button>
      </div>
    </div>

    <div v-else-if="summary.phase === 'quiet' && summary.targetCount > 0" class="visitor-empty quiet">
      <Wind />
      <h3>海风独处时光</h3>
      <p>
        上一批访客已经心满意足地回城啦，享受一会儿安静的小岛吧～ 约 {{ formatWait(summary.quietLeft) }}
        后会有新朋友陆续再来游玩。
      </p>
    </div>

    <div v-else-if="summary.leavingCount > 0" class="visitor-empty quiet">
      <Wind />
      <h3>客人们正挥手道别</h3>
      <p>这批访客已经玩得尽兴，正沿着海风街口慢慢回城，稍后就会进入安静的独处时光～</p>
    </div>

    <div v-else-if="summary.pending > 0" class="visitor-empty">
      <Users />
      <h3>新一批访客正在赶来</h3>
      <p>远处的街口已经热闹起来，很快就会有新朋友穿过海风街口来岛上游玩啦！</p>
    </div>

    <div v-else class="visitor-empty">
      <Users />
      <h3>海风街口还很安静</h3>
      <p>去「小岛手账 → 手作」解锁旋转木马、摩天轮或秋千并摆到室外，小城里的访客就会陆续来岛上游玩啦！</p>
    </div>

    <div v-if="unlockedFacilities > 0 && unlockedFacilities < totalFacilities" class="visitor-actions">
      <button class="pill primary" @click="game.buildFacilities()">
        <FerrisWheel />摆放游乐设施 ({{ unlockedFacilities }})
      </button>
      <button class="pill" @click="game.openJournal('手作', '设施')">
        <Sparkles />去手作解锁更多
      </button>
    </div>
    <button v-else class="pill primary wide" @click="game.buildFacilities()">
      <FerrisWheel />{{ unlockedFacilities ? '建造更多游乐设施' : '前往手作解锁游乐设施' }}
    </button>
  </div>
</template>

<style scoped>
.visitors-panel {
  display: flex;
  flex-direction: column;
  gap: 0.9em;
}
.visitor-hero {
  display: flex;
  flex-direction: column;
  gap: 0.78em;
  padding: 0.92em 1.08em;
  border-radius: 1.3em;
  background: linear-gradient(135deg, #fff5d9, #e8f8f2);
  border: 0.14em solid #fffdf5;
  box-shadow: inset 0 -0.14em 0 #e2d4ae;
}
.hero-top {
  display: flex;
  align-items: center;
  gap: 0.85em;
}
.hero-badge {
  width: 3em;
  height: 3em;
  border-radius: 50%;
  background: #fffdf6;
  color: #ee7556;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  box-shadow: 0 0.14em 0 #e0cfa8;
}
.hero-badge svg {
  width: 1.55em;
  height: 1.55em;
  stroke-width: 2.3;
}
.hero-main {
  flex: 1;
  min-width: 0;
}
.hero-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5em;
  margin-bottom: 0.42em;
}
.hero-title h3 {
  font-size: 1.12em;
  color: #5b3f28;
}
.hero-count {
  font-size: 0.88em;
  font-weight: 900;
  color: #247864;
  background: #d3f3e6;
  padding: 0.2em 0.65em;
  border-radius: 1.2em;
  white-space: nowrap;
}
.hero-count.quiet {
  color: #366a88;
  background: #dceff8;
}
.hero-bar {
  height: 0.68em;
  border-radius: 1em;
  background: #efe3c4;
  overflow: hidden;
  box-shadow: inset 0 0.08em 0.16em #7a5c3222;
}
.hero-bar i {
  display: block;
  height: 100%;
  border-radius: 1em;
  background: linear-gradient(90deg, #43c2a0, #ffb94e);
  transition: width 0.35s ease;
}
.hero-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5em;
}
.hero-stats > div {
  background: #fffdf7cc;
  border-radius: 0.9em;
  padding: 0.44em 0.6em;
  display: flex;
  flex-direction: column;
  gap: 0.14em;
}
.hero-stats small {
  font-size: 0.78em;
  color: #8f6f52;
  font-weight: 700;
}
.hero-stats b {
  font-size: 0.94em;
  color: #5d4129;
  white-space: nowrap;
}
.visitor-tip {
  font-size: 0.88em;
  line-height: 1.55;
  color: #7d5d40;
  font-weight: 700;
  background: #fbf4df;
  padding: 0.58em 0.86em;
  border-radius: 0.95em;
}
.visitor-list {
  display: flex;
  flex-direction: column;
  gap: 0.54em;
  max-height: min(20.5em, 38vh);
  overflow-y: auto;
  padding-right: 0.25em;
  scrollbar-width: thin;
  scrollbar-color: #e2cfa4 transparent;
}
.visitor-card {
  display: flex;
  align-items: center;
  gap: 0.72em;
  padding: 0.56em 0.72em;
  border-radius: 1.1em;
  background: #fffdf6;
  border: 0.12em solid #efe3c6;
  box-shadow: 0 0.14em 0 #e6d7b4;
}
.visitor-card.playing {
  background: #f4fcf8;
  border-color: #bfe8d8;
}
.visitor-card.happy {
  border-color: #f4c675;
  box-shadow: 0 0.14em 0 #e6cb8e;
}
.visitor-hearts {
  display: inline-flex;
  align-items: center;
  gap: 0.08em;
  color: #f06580;
}
.visitor-hearts svg {
  width: 0.85em;
  height: 0.85em;
}
.mood-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.2em;
  font-size: 0.76em;
  font-weight: 800;
  padding: 0.14em 0.5em;
  border-radius: 0.9em;
  background: #f1e6c9;
  color: #775a3e;
}
.mood-tag svg {
  width: 0.95em;
  height: 0.95em;
  stroke-width: 2.4;
}
.mood-tag[data-tone='bliss'],
.mood-tag[data-tone='happy'] {
  background: #d7f5e8;
  color: #1c745d;
}
.mood-tag[data-tone='warm'] {
  background: #fff0c6;
  color: #915b16;
}
.greet-tag.gift {
  color: #a83c58;
  background: #ffe0e9;
}
.visitor-avatar {
  width: 3em;
  height: 3em;
  border-radius: 50%;
  background: #f5ebd1;
  object-fit: cover;
  flex-shrink: 0;
  border: 0.12em solid #fff;
  box-shadow: 0 0.1em 0 #d8c69b;
}
.visitor-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.28em;
}
.visitor-name {
  display: flex;
  align-items: baseline;
  gap: 0.45em;
}
.visitor-name b {
  font-size: 1em;
  color: #5a3f28;
}
.visitor-name small {
  font-size: 0.8em;
  color: #937455;
  font-weight: 700;
}
.visitor-tags {
  display: flex;
  align-items: center;
  gap: 0.36em;
  flex-wrap: wrap;
}
.visitor-status {
  font-size: 0.8em;
  font-weight: 800;
  color: #795c41;
  background: #f4ebd2;
  padding: 0.16em 0.55em;
  border-radius: 0.9em;
}
.visitor-status.playing {
  color: #1f7a64;
  background: #d3f4e6;
}
.greet-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.2em;
  font-size: 0.76em;
  font-weight: 800;
  padding: 0.14em 0.5em;
  border-radius: 0.9em;
}
.greet-tag svg {
  width: 1em;
  height: 1em;
  stroke-width: 2.5;
}
.greet-tag.done {
  color: #367b56;
  background: #ddf2dd;
}
.greet-tag.reward {
  color: #9b6016;
  background: #ffedc2;
}
.visit-btn {
  padding: 0.46em 0.82em;
  font-size: 0.88em;
  flex-shrink: 0;
}
.visitor-empty {
  text-align: center;
  padding: 1.5em 1em;
  color: #8a6c4e;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.45em;
}
.visitor-empty svg {
  width: 2.4em;
  height: 2.4em;
  color: #c8b288;
}
.visitor-empty.quiet svg {
  color: #63b5cc;
}
.visitor-empty h3 {
  font-size: 1.04em;
  color: #664a30;
}
.visitor-empty p {
  font-size: 0.88em;
  max-width: 24em;
  line-height: 1.55;
}
.visitor-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.55em;
}
@media (max-width: 600px) {
  .hero-stats {
    grid-template-columns: 1fr 1fr;
  }
  .hero-stats > div:first-child {
    grid-column: span 2;
  }
}
</style>
