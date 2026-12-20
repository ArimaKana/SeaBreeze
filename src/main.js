import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

import { startToy } from './game/toy.js'

async function boot() {
  const backdoor = import.meta.env.DEV ? await import('./game/backdoor.js') : null
  const toy = await startToy(backdoor ? { unlocked: backdoor.hasUnlockBackdoor() } : undefined)
  const app = createApp(App).provide('toy', toy)
  if (import.meta.env.DEV && backdoor) app.provide('backdoor', backdoor)
  app.mount('#app')
}

void boot()
