<script setup>
import { ref, computed } from 'vue'
import { Download, Trash2, ChevronLeft, ChevronRight, Camera } from 'lucide-vue-next'
import { loadAlbum, deletePhotoFromAlbum } from '../game/camera.js'

const { game } = defineProps({ game: Object })
const photos = ref(loadAlbum())
const activeIndex = ref(-1)

const current = computed(() => (activeIndex.value >= 0 ? photos.value[activeIndex.value] : null))

function refresh() {
  photos.value = loadAlbum()
  game.ui.albumCount = photos.value.length
}

function download(photo) {
  if (!photo?.dataUrl) return
  const a = document.createElement('a')
  const ext = photo.dataUrl.startsWith('data:image/webp') ? 'webp' : 'jpg'
  a.href = photo.dataUrl
  a.download = `海风茶话会-${photo.date}-${(photo.time || '').replace(':', '')}.${ext}`
  document.body.append(a)
  a.click()
  a.remove()
  game.sound(2)
}

function remove(photo) {
  photos.value = deletePhotoFromAlbum(photo.id)
  game.ui.albumCount = photos.value.length
  if (activeIndex.value >= photos.value.length) activeIndex.value = photos.value.length - 1
  game.sound(1)
}

function startCamera() {
  game.panel()
  game.openCamera()
}

refresh()
</script>

<template>
  <div class="album">
    <div v-if="!photos.length" class="empty album-empty">
      <Camera class="empty-cam" />
      <h3>相册还是空的</h3>
      <p>打开相机拍下小岛的四季风景、天气与穿搭吧</p>
      <button class="pill primary" @click="startCamera"><Camera />打开相机拍照</button>
    </div>

    <div v-else-if="current" class="lightbox">
      <div class="lightbox-stage">
        <button
          class="round nav-arrow"
          :disabled="activeIndex <= 0"
          aria-label="上一张"
          @click="activeIndex--"
        >
          <ChevronLeft />
        </button>
        <img :src="current.dataUrl" :alt="current.date + ' ' + current.weather" />
        <button
          class="round nav-arrow"
          :disabled="activeIndex >= photos.length - 1"
          aria-label="下一张"
          @click="activeIndex++"
        >
          <ChevronRight />
        </button>
      </div>
      <div class="lightbox-bar">
        <span>{{ current.date }} {{ current.time }} · {{ current.weather }} ({{ activeIndex + 1 }}/{{ photos.length }})</span>
        <div class="line">
          <button class="pill" @click="activeIndex = -1">返回列表</button>
          <button class="pill primary" @click="download(current)"><Download />下载保存</button>
          <button class="pill danger" @click="remove(current)"><Trash2 />删除</button>
        </div>
      </div>
    </div>

    <template v-else>
      <p class="explain">已保存 {{ photos.length }} / 12 张照片 · 点击照片查看大图或下载</p>
      <div class="album-grid">
        <div v-for="(p, i) in photos" :key="p.id" class="album-item">
          <button class="album-thumb" @click="activeIndex = i">
            <img :src="p.dataUrl" :alt="p.date + ' ' + p.weather" />
            <span>{{ p.date }} · {{ p.weather }}</span>
          </button>
          <div class="album-tools">
            <button aria-label="下载照片" title="下载" @click="download(p)"><Download /></button>
            <button aria-label="删除照片" title="删除" class="del" @click="remove(p)"><Trash2 /></button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.album {
  display: flex;
  flex-direction: column;
  gap: 0.7em;
}
.album-empty {
  padding: 1.6em 0.6em;
}
.empty-cam {
  width: 3.4em;
  height: 3.4em;
  color: #5bb59b;
  stroke-width: 1.9;
}
.album-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.72em;
}
.album-item {
  position: relative;
  border-radius: 1.1em;
  background: #f5edd7;
  padding: 0.36em;
  box-shadow: 0 0.16em 0 #e0cfa8;
}
.album-thumb {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.34em;
  text-align: left;
}
.album-thumb img {
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  border-radius: 0.75em;
  background: #dceef0;
}
.album-thumb span {
  font-size: 0.78em;
  color: #7c593b;
  padding: 0 0.25em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.album-tools {
  position: absolute;
  top: 0.62em;
  right: 0.62em;
  display: flex;
  gap: 0.28em;
}
.album-tools button {
  width: 1.9em;
  height: 1.9em;
  border-radius: 50%;
  background: #fffbece8;
  color: #6b4c30;
  display: grid;
  place-items: center;
  box-shadow: 0 0.12em 0.3em #33251533;
}
.album-tools button.del {
  color: #c14a3c;
}
.album-tools svg {
  width: 1em;
  height: 1em;
  stroke-width: 2.4;
}
.lightbox {
  display: flex;
  flex-direction: column;
  gap: 0.8em;
}
.lightbox-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6em;
}
.lightbox-stage img {
  max-width: calc(100% - 6.4em);
  max-height: 54vh;
  border-radius: 1em;
  box-shadow: 0 0.4em 1.4em #33261a33;
}
.nav-arrow {
  flex: none;
}
.lightbox-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6em;
  flex-wrap: wrap;
  font-size: 0.9em;
  color: #7b593c;
}
.pill.danger {
  color: #b94435;
}
@media (max-width: 640px) {
  .album-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
