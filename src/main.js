import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

import { startToy } from './game/toy.js'
startToy().then((toy) => createApp(App).provide('toy', toy).mount('#app'))
