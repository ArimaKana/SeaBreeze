<script setup>
import { computed } from 'vue'
import { Sun, Cloud, CloudRain, CloudSnow, Wind, Sparkles } from 'lucide-vue-next'
import { SEASON_WEATHERS, weatherLabel } from '../game/weather.js'

const { game } = defineProps({ game: Object })
const { ui } = game

const icons = {
  sunny: Sun,
  cloudy: Cloud,
  breeze: Wind,
  rain: CloudRain,
  snow: CloudSnow,
}

const upcoming = computed(() => {
  void ui.hour
  void ui.day
  void ui.season
  return game.weatherForecast()
})

const seasonalPool = computed(() =>
  (SEASON_WEATHERS[ui.season] || SEASON_WEATHERS.春).map((id) => ({
    id,
    name: weatherLabel(id, ui.season),
    icon: icons[id] || Sun,
  })),
)
</script>

<template>
  <div class="weather-panel">
    <div class="weather-now" :data-weather="ui.weather">
      <div class="weather-glyph">
        <component :is="icons[ui.weather] || Sun" />
      </div>
      <div class="weather-info">
        <div class="weather-title">
          <h3>{{ ui.weatherName }}</h3>
          <span class="weather-mode"><Sparkles />自动变换</span>
        </div>
        <p>{{ ui.weatherTip }}</p>
      </div>
    </div>

    <div class="weather-section">
      <h4>{{ ui.season }}季自然天气</h4>
      <div class="season-pool">
        <span
          v-for="item in seasonalPool"
          :key="item.id"
          class="season-pill"
          :class="{ current: ui.weather === item.id }"
          :data-weather="item.id"
        >
          <component :is="item.icon" />{{ item.name }}
        </span>
      </div>
      <p class="weather-note">
        岛上天气随季节与时段自动变换（每 6 小时更新一次），不可手动切换；飘雪仅在冬季出现，春夏秋不会下雪。
      </p>
    </div>

    <div class="weather-section">
      <h4>接下来的自然天气预报</h4>
      <div class="forecast-row">
        <div v-for="(slot, idx) in upcoming" :key="idx" class="forecast-card" :data-weather="slot.id">
          <small>{{ slot.season }}{{ slot.day }}日 · {{ slot.slot }}</small>
          <component :is="icons[slot.id] || Sun" />
          <b>{{ slot.name }}</b>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.weather-panel {
  display: flex;
  flex-direction: column;
  gap: 1.05em;
}
.weather-now {
  display: flex;
  align-items: center;
  gap: 1em;
  padding: 0.95em 1.15em;
  border-radius: 1.35em;
  background: linear-gradient(135deg, #fff6d9, #eef9f1);
  border: 0.14em solid #fffdf5;
  box-shadow: inset 0 -0.14em 0 #e6d6b0;
}
.weather-now[data-weather='rain'] {
  background: linear-gradient(135deg, #dfeef8, #e6f3f6);
}
.weather-now[data-weather='snow'] {
  background: linear-gradient(135deg, #e8f3ff, #f6fbff);
}
.weather-now[data-weather='cloudy'] {
  background: linear-gradient(135deg, #eef2f5, #f8f5ea);
}
.weather-now[data-weather='breeze'] {
  background: linear-gradient(135deg, #ffeef4, #fff6df);
}
.weather-glyph {
  width: 3.4em;
  height: 3.4em;
  border-radius: 50%;
  background: #fffdf6;
  display: grid;
  place-items: center;
  flex: none;
  color: #e69d2c;
  box-shadow: 0 0.16em 0 #e1d0a8;
}
.weather-now[data-weather='rain'] .weather-glyph {
  color: #4686b8;
}
.weather-now[data-weather='snow'] .weather-glyph {
  color: #5594d4;
}
.weather-now[data-weather='cloudy'] .weather-glyph {
  color: #6b889c;
}
.weather-now[data-weather='breeze'] .weather-glyph {
  color: #db6b8a;
}
.weather-glyph svg {
  width: 1.9em;
  height: 1.9em;
  stroke-width: 2.3;
}
.weather-info {
  flex: 1;
  min-width: 0;
}
.weather-title {
  display: flex;
  align-items: center;
  gap: 0.55em;
  margin-bottom: 0.25em;
}
.weather-title h3 {
  margin: 0;
  font-size: 1.24em;
  color: #63442a;
}
.weather-mode {
  display: inline-flex;
  align-items: center;
  gap: 0.28em;
  font-size: 0.78em;
  padding: 0.16em 0.62em;
  border-radius: 1em;
  background: #fff9e5;
  color: #2c8a6e;
  box-shadow: inset 0 0 0 1px #cfe8dc;
}
.weather-mode svg {
  width: 0.95em;
  height: 0.95em;
}
.weather-info p {
  margin: 0;
  font-size: 0.9em;
  font-weight: 600;
  color: #7d5b3e;
}
.weather-section h4 {
  margin: 0 0 0.55em;
  font-size: 0.96em;
  color: #2f8f74;
}
.season-pool {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45em;
  margin-bottom: 0.55em;
}
.season-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.34em;
  padding: 0.38em 0.78em;
  border-radius: 1.1em;
  background: #f6edd8;
  color: #765334;
  font-size: 0.88em;
  font-weight: 700;
}
.season-pill svg {
  width: 1.12em;
  height: 1.12em;
  stroke-width: 2.3;
  color: #e49c2b;
}
.season-pill[data-weather='rain'] svg {
  color: #4686b8;
}
.season-pill[data-weather='snow'] svg {
  color: #5594d4;
}
.season-pill[data-weather='cloudy'] svg {
  color: #6b889c;
}
.season-pill[data-weather='breeze'] svg {
  color: #db6b8a;
}
.season-pill.current {
  background: #dbf3cf;
  color: #216f58;
  box-shadow: inset 0 0 0 0.14em #3bb18e;
}
.weather-note {
  margin: 0;
  font-size: 0.84em;
  line-height: 1.5;
  color: #8c6a4a;
  font-weight: 600;
}
.forecast-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.5em;
}
.forecast-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35em;
  padding: 0.68em 0.35em;
  border-radius: 1.1em;
  background: #f7efe0;
  color: #6d4d32;
}
.forecast-card small {
  font-size: 0.74em;
  color: #967252;
  white-space: nowrap;
}
.forecast-card svg {
  width: 1.55em;
  height: 1.55em;
  color: #e49c2b;
  stroke-width: 2.3;
}
.forecast-card[data-weather='rain'] svg {
  color: #4686b8;
}
.forecast-card[data-weather='snow'] svg {
  color: #5594d4;
}
.forecast-card[data-weather='cloudy'] svg {
  color: #6b889c;
}
.forecast-card[data-weather='breeze'] svg {
  color: #db6b8a;
}
.forecast-card b {
  font-size: 0.92em;
}
</style>
