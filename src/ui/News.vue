<script setup>
import { Check } from 'lucide-vue-next'
import { NEWS } from '../game/news.js'
import { lookImage } from './lookImages.js'
import { stickers } from './stickers.js'
const { game } = defineProps({ game: Object })
const count = Math.max(1, NEWS.findIndex((n) => n.version === NEWS[0].since) + 1)
const current = NEWS.slice(0, count)
const older = NEWS.slice(count)
</script>
<template>
  <div class="news">
    <div class="scroll">
      <section v-for="n in current" :key="n.version">
        <h3><b>{{ n.version }}</b>{{ n.title }}<time>{{ n.date }}</time></h3>
        <ul>
          <li v-for="item in n.items" :key="item.title">
            <svg v-if="stickers[item.art]" viewBox="0 0 80 60" aria-hidden="true" v-html="stickers[item.art]"></svg>
            <img v-else :src="lookImage('object-' + item.art)" alt="" />
            <div>
              <h4>{{ item.title }}</h4>
              <p>{{ item.text }}</p>
            </div>
          </li>
        </ul>
      </section>
      <details v-for="n in older" :key="n.version">
        <summary>{{ n.version }} · {{ n.title }}</summary>
        <p v-for="item in n.items" :key="item.title"><b>{{ item.title }}</b>：{{ item.text }}</p>
      </details>
    </div>
    <button class="pill primary wide" @click="game.panel()"><Check />知道了，去岛上看看</button>
  </div>
</template>
<style scoped>
.news,
.news .scroll {
  flex: 1;
  min-height: 0;
}
.news {
  display: flex;
  flex-direction: column;
}
.news .scroll {
  overflow: auto;
  touch-action: pan-y;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #edd7a7 transparent;
}
.news section + section {
  margin-top: 1.25em;
}
.news h3 {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.3em 0.6em;
  margin: 0 0 0.8em;
  font-size: 1.12em;
  color: #6b4428;
}
.news h3 b {
  padding: 0.15em 0.7em;
  border-radius: 1em;
  background: #ffd98a;
  color: #8a4a12;
  font-size: 0.86em;
}
.news time {
  margin-left: auto;
  color: #927250;
  font-size: 0.76em;
  font-weight: 600;
}
.news ul {
  display: grid;
  gap: 0.55em;
  margin: 0;
  padding: 0;
  list-style: none;
}
.news li {
  display: flex;
  align-items: center;
  gap: 0.9em;
  padding: 0.55em 1em 0.55em 0.6em;
  border-radius: 1.2em;
  background: #fff6df;
}
.news li img,
.news li svg {
  flex: none;
  width: 4.9em;
  height: 4.3em;
  object-fit: contain;
}
.news h4 {
  margin: 0 0 0.2em;
  color: #24785c;
  font-size: 1em;
}
.news p {
  margin: 0;
  color: #6b4d35;
  font-size: 0.88em;
  line-height: 1.6;
}
.news details {
  margin-top: 0.7em;
  color: #755331;
}
.news summary {
  cursor: pointer;
}
.news .wide {
  flex: none;
  margin-top: 0.9em;
}
</style>
