import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './',
  plugins: [vue()],
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1550,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/@galacean/engine-math/')) return 'math'
          if (id.includes('/@galacean/')) return 'engine'
        },
      },
    },
  },
})
