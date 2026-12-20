<script setup>
import { computed } from 'vue'
import { MessageCircle, Gift, Heart, Sparkles, X, Coins, Smile, Check } from 'lucide-vue-next'
import { lookImage } from './lookImages.js'

const { game } = defineProps({ game: Object })
const chat = computed(() => game.ui.visitorChat)
const gifts = computed(() => (chat.value ? game.visitorGiftOptions(chat.value.id) : []))

function toggleGifts() {
  if (!chat.value) return
  chat.value.showGifts = !chat.value.showGifts
  game.sound()
}

function sendGift(name) {
  if (!chat.value) return
  game.giveGiftToVisitor(name, chat.value.id)
}
</script>

<template>
  <Transition name="vchat-pop">
    <section
      v-if="chat && !game.ui.panel && !game.ui.party && !game.ui.camera"
      class="vchat cream"
      role="dialog"
      :aria-label="'与' + chat.name + '对话'"
    >
      <header class="vchat-head">
        <div class="vchat-id">
          <img class="vchat-avatar" :src="lookImage('hair-' + chat.look.hair)" alt="" />
          <div class="vchat-name">
            <div class="vchat-title-row">
              <b>{{ chat.name }}</b>
              <small>{{ chat.title }}</small>
              <span class="vchat-hearts" :title="'好感度 ' + chat.hearts + '/5'">
                <Heart
                  v-for="i in 5"
                  :key="i"
                  :class="{ on: i <= chat.hearts }"
                  :fill="i <= chat.hearts ? 'currentColor' : 'none'"
                />
              </span>
            </div>
            <div class="vchat-mood-row">
              <span class="mood-pill" :data-tone="chat.moodInfo.tone">
                <Smile />{{ chat.moodInfo.label }} {{ chat.mood }}
              </span>
              <span class="mood-bar" aria-hidden="true">
                <i :style="{ width: chat.mood + '%' }" :data-tone="chat.moodInfo.tone"></i>
                <em :style="{ left: chat.moodGiftTarget + '%' }" title="好心情回礼线"></em>
              </span>
              <span v-if="chat.giftedToday" class="gift-state done"><Check />今日已赠回礼</span>
              <span v-else class="gift-state hint">
                <Sparkles />心情 ≥ {{ chat.moodGiftTarget }} 会送你礼物
              </span>
            </div>
          </div>
        </div>
        <button class="round vchat-close" aria-label="结束对话" title="再见 (Esc)" @click="game.closeVisitorChat()">
          <X />
        </button>
      </header>

      <div class="vchat-body">
        <p class="vchat-line">{{ chat.line }}</p>
        <div v-if="chat.tipAwarded || chat.receivedGift || chat.givenReaction" class="vchat-badges">
          <span v-if="chat.tipAwarded" class="vbadge coin"><Coins />打招呼小费 +{{ chat.tipAwarded }} 柚币</span>
          <span v-if="chat.givenReaction" class="vbadge given" :class="{ liked: chat.givenReaction.liked }">
            <Heart fill="currentColor" />送出 {{ chat.givenReaction.item
            }}{{ chat.givenReaction.liked ? ' · 最喜欢！' : '' }}
          </span>
          <span v-if="chat.receivedGift" class="vbadge gift">
            <Gift />收到礼物：{{ chat.receivedGift.name }} ×{{ chat.receivedGift.n }}
          </span>
        </div>
      </div>

      <div v-if="chat.showGifts" class="vchat-gifts">
        <div class="vchat-gifts-head">
          <span>挑选背包里的物品送给{{ chat.name }}（偏好：{{ chat.giftHint }}）</span>
        </div>
        <div v-if="gifts.length" class="vchat-gift-grid">
          <button
            v-for="item in gifts"
            :key="item.name"
            class="vchat-gift-item"
            :class="{ liked: item.liked }"
            @click="sendGift(item.name)"
          >
            <span class="gift-label">{{ item.name }}</span>
            <small>×{{ item.count }}</small>
            <i v-if="item.liked" class="like-dot" title="访客特别喜欢">★</i>
          </button>
        </div>
        <p v-else class="vchat-empty">背包暂时空空的，去摇摇果树、摘朵花、钓条鱼或做份茶点再来送礼吧～</p>
      </div>

      <footer class="vchat-actions">
        <button class="pill primary" @click="game.chatWithVisitor(chat.id)">
          <MessageCircle />聊一聊
        </button>
        <button class="pill gift-btn" :class="{ on: chat.showGifts }" @click="toggleGifts">
          <Gift />{{ chat.showGifts ? '收起背包' : '送礼物' }}
        </button>
        <button class="pill" @click="game.closeVisitorChat()">再见</button>
      </footer>
    </section>
  </Transition>
</template>

<style scoped>
.vchat {
  position: absolute;
  left: 50%;
  bottom: var(--base);
  transform: translateX(-50%);
  width: min(33em, calc(100vw - 2 * var(--pad) - 10em));
  max-width: calc(100vw - 1.6em);
  z-index: 16;
  border-radius: 1.6em;
  padding: 0.85em 1.05em 0.88em;
  display: flex;
  flex-direction: column;
  gap: 0.62em;
  background: linear-gradient(180deg, #fffdf4, #fff6df);
}
.vchat-pop-enter-active,
.vchat-pop-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.22s ease;
}
.vchat-pop-enter-from,
.vchat-pop-leave-to {
  opacity: 0;
  transform: translate(-50%, 0.7em) scale(0.97);
}
.vchat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.65em;
}
.vchat-id {
  display: flex;
  align-items: center;
  gap: 0.68em;
  min-width: 0;
  flex: 1;
}
.vchat-avatar {
  width: 3em;
  height: 3em;
  border-radius: 50%;
  background: #f5e8c8;
  border: 0.14em solid #fff;
  box-shadow: 0 0.12em 0 #d9c598;
  object-fit: cover;
  flex-shrink: 0;
}
.vchat-name {
  display: flex;
  flex-direction: column;
  gap: 0.26em;
  min-width: 0;
  flex: 1;
}
.vchat-title-row {
  display: flex;
  align-items: center;
  gap: 0.45em;
  flex-wrap: wrap;
}
.vchat-title-row b {
  font-size: 1.06em;
  color: #5b3f28;
}
.vchat-title-row small {
  font-size: 0.8em;
  color: #937354;
  background: #f4e8ca;
  padding: 0.1em 0.5em;
  border-radius: 0.9em;
}
.vchat-hearts {
  display: inline-flex;
  align-items: center;
  gap: 0.12em;
  color: #e2c8a2;
  margin-left: 0.15em;
}
.vchat-hearts svg {
  width: 0.95em;
  height: 0.95em;
  stroke-width: 2.3;
}
.vchat-hearts svg.on {
  color: #f26882;
}
.vchat-mood-row {
  display: flex;
  align-items: center;
  gap: 0.42em;
  flex-wrap: wrap;
}
.mood-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.22em;
  font-size: 0.78em;
  font-weight: 900;
  padding: 0.14em 0.55em;
  border-radius: 0.9em;
  background: #efe3c4;
  color: #6f5238;
}
.mood-pill svg {
  width: 1em;
  height: 1em;
  stroke-width: 2.4;
}
.mood-pill[data-tone='bliss'],
.mood-pill[data-tone='happy'] {
  background: #d5f5e6;
  color: #1d755e;
}
.mood-pill[data-tone='warm'] {
  background: #ffefc4;
  color: #945d17;
}
.mood-bar {
  position: relative;
  width: 5.5em;
  height: 0.52em;
  border-radius: 1em;
  background: #ece0c2;
  overflow: visible;
  flex-shrink: 0;
}
.mood-bar i {
  display: block;
  height: 100%;
  border-radius: 1em;
  background: linear-gradient(90deg, #f7b854, #46c3a1);
  transition: width 0.3s ease;
}
.mood-bar i[data-tone='bliss'],
.mood-bar i[data-tone='happy'] {
  background: linear-gradient(90deg, #43c2a0, #f57a93);
}
.mood-bar em {
  position: absolute;
  top: -0.14em;
  bottom: -0.14em;
  width: 0.14em;
  border-radius: 0.1em;
  background: #f0893e;
}
.gift-state {
  display: inline-flex;
  align-items: center;
  gap: 0.2em;
  font-size: 0.74em;
  font-weight: 800;
  color: #8f6b49;
}
.gift-state svg {
  width: 0.95em;
  height: 0.95em;
  stroke-width: 2.4;
}
.gift-state.done {
  color: #2f7b58;
}
.vchat-close {
  width: 2.2em;
  height: 2.2em;
  flex-shrink: 0;
}
.vchat-close svg {
  width: 1.15em;
  height: 1.15em;
}
.vchat-body {
  background: #fffdf8;
  border: 0.11em solid #f0e3c5;
  border-radius: 1.1em;
  padding: 0.65em 0.85em;
  display: flex;
  flex-direction: column;
  gap: 0.45em;
}
.vchat-line {
  margin: 0;
  font-size: 0.96em;
  line-height: 1.55;
  color: #5b3e28;
  font-weight: 800;
}
.vchat-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4em;
}
.vbadge {
  display: inline-flex;
  align-items: center;
  gap: 0.26em;
  font-size: 0.78em;
  font-weight: 900;
  padding: 0.2em 0.62em;
  border-radius: 1em;
}
.vbadge svg {
  width: 1em;
  height: 1em;
  stroke-width: 2.4;
}
.vbadge.coin {
  background: #ffefc2;
  color: #965c12;
}
.vbadge.given {
  background: #ffe7ec;
  color: #b5425c;
}
.vbadge.given.liked {
  background: #ffd4df;
  color: #b0284c;
}
.vbadge.gift {
  background: #d7f5e8;
  color: #17725a;
}
.vchat-gifts {
  background: #faf1da;
  border-radius: 1.05em;
  padding: 0.56em 0.72em;
  display: flex;
  flex-direction: column;
  gap: 0.44em;
}
.vchat-gifts-head {
  font-size: 0.78em;
  color: #846444;
  font-weight: 800;
}
.vchat-gift-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.36em;
  max-height: 7.4em;
  overflow-y: auto;
  padding-right: 0.2em;
  scrollbar-width: thin;
  scrollbar-color: #dec99a transparent;
}
.vchat-gift-item {
  display: inline-flex;
  align-items: center;
  gap: 0.28em;
  padding: 0.34em 0.68em;
  border-radius: 1.1em;
  background: #fffdf6;
  border: 0.11em solid #e8d8b2;
  box-shadow: 0 0.12em 0 #dfd0a8;
  font-size: 0.82em;
  color: #61432b;
}
.vchat-gift-item.liked {
  background: #fff6df;
  border-color: #f4b65c;
}
.vchat-gift-item small {
  font-size: 0.88em;
  color: #937253;
}
.like-dot {
  font-style: normal;
  color: #ec8b24;
  font-size: 0.9em;
}
.vchat-empty {
  margin: 0;
  font-size: 0.82em;
  color: #8c6d4e;
}
.vchat-actions {
  display: flex;
  align-items: center;
  gap: 0.5em;
  flex-wrap: wrap;
}
.vchat-actions .pill {
  font-size: 0.88em;
  padding: 0.44em 0.95em;
}
.vchat-actions .gift-btn {
  background: #ffe8b8;
  color: #8c4d14;
  box-shadow: 0 0.16em 0 #dfb873;
}
.vchat-actions .gift-btn.on {
  background: #ffcf75;
}
@media (max-width: 900px) {
  .vchat {
    width: min(32em, calc(100vw - 1.6em));
    padding: 0.72em 0.85em;
  }
}
</style>
