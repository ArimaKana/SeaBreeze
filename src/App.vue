<script setup>
import { computed, ref, inject, onBeforeUnmount, watch } from 'vue'
import { version } from '../package.json'
import Creator from './ui/Creator.vue'
import Play from './ui/Play.vue'
import Title from './ui/Title.vue'
import { loadWorld } from './game/world.js'
import { createGame } from './game/play.js'
import { effectiveLook } from './game/toy.js'
import { defaultLook, groups } from './game/look.js'
const toy = inject('toy')
const backdoor = import.meta.env.DEV ? inject('backdoor', null) : null
const world = loadWorld(toy.storage)
delete world.name
const game = createGame(world, toy.storage)
game.appearance = () => effectiveLook(world.look, toy.user.following)
// The start page stays up until the wardrobe or the island behind it can be seen.
const leaving = ref(false),
  started = ref(false),
  arrived = ref(false)
const editing = computed(() => ['creator', 'wardrobe'].includes(game.ui.panel))
let pendingUnlockToast = false
let onHashChange = null
if (import.meta.env.DEV && backdoor) {
  if (world.backdoorUnlocked) toy.unlock?.()
  const applyBackdoorUnlock = (live = false) => {
    toy.unlock?.()
    const res = backdoor.unlockAllContent(world)
    game.ui.hasLoft = !!world.loft
    game.ui.pos = { x: Math.round(world.player.x), z: Math.round(world.player.z) }
    if (res?.expanded) game.ui.tick++
    game.ui.avatarRevision++
    game.change(true)
    game.save(true)
    if (live && started.value && !editing.value && arrived.value) {
      game.sound(2)
      game.note('已解锁全部内容', 3.6)
    } else {
      pendingUnlockToast = true
    }
  }
  if (backdoor.hasUnlockBackdoor()) applyBackdoorUnlock(false)
  onHashChange = () => {
    if (backdoor.hasUnlockBackdoor()) applyBackdoorUnlock(true)
  }
  window.addEventListener('hashchange', onHashChange)
}
function refresh() {
  if (!document.hidden) void toy.refresh()
}
document.addEventListener('visibilitychange', refresh)
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', refresh)
  if (import.meta.env.DEV && onHashChange) window.removeEventListener('hashchange', onHashChange)
  toy.stopLandscape()
})
watch(
  () => toy.user.following,
  () => {
    game.ui.avatarRevision++
  },
)
if (!world.look) game.ui.panel = 'creator'
function start() {
  if (leaving.value) return
  leaving.value = true
  game.sound(2)
  // Building a scene holds the main thread, so let the pressed button paint first.
  requestAnimationFrame(() => requestAnimationFrame(() => (started.value = true)))
}
function onPlayReady() {
  arrived.value = true
  if (import.meta.env.DEV && pendingUnlockToast) {
    pendingUnlockToast = false
    game.note('已解锁全部内容', 3.6)
  }
}
function confirm(v) {
  const next = effectiveLook(v.look, toy.user.following)
  if (!toy.user.following && world.look) {
    for (const { id, color } of groups) {
      next[id] = world.look[id] ?? next[id]
      next[color] = world.look[color] ?? next[color]
    }
  }
  world.look = next
  if (Array.isArray(v.savedOutfits)) world.savedOutfits = v.savedOutfits
  game.panel()
  game.change(false)
  game.save(true)
  game.sound(2)
}
const error = ref('')
function fail(err) {
  console.error(err)
  error.value = err.message
}
</script>
<template>
  <template v-if="started">
    <Creator
      v-if="editing"
      :initial="world.look"
      :wardrobe="game.ui.panel === 'wardrobe'"
      :season="game.ui.season"
      :saved-outfits="world.savedOutfits || []"
      @ready="arrived = true"
      @fail="fail"
      @save="confirm"
      @cancel="game.panel()"
      @sound="game.sound()"
    />
    <Play v-else :game="game" @ready="onPlayReady" @edit="game.panel('creator')" @fail="fail" />
  </template>
  <Transition name="title">
    <Title
      v-if="!arrived"
      :world="world"
      :look="game.appearance() || defaultLook()"
      :busy="leaving"
      @start="start"
      @fail="fail"
    />
  </Transition>
  <div v-if="error" class="fatal">场景未能启动，请检查 WebGL 支持<br />{{ error }}</div>
  <div id="rotate"><img src="/isle.svg" alt="" /><b>请横屏游玩</b><span>旋转设备，一起上岛吧</span></div>
  <small class="game-version">{{ version }}</small>
</template>
