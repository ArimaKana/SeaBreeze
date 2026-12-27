import { defineConfig, normalizePath } from 'vite'
import vue from '@vitejs/plugin-vue'
import { engineFiles, engineSource } from './scripts/galacean.js'

const alias = engineFiles()
const chunks = new Map(Object.entries(alias).map(([name, file]) => [
  normalizePath(file), name === '@galacean/engine-math' ? 'math' : 'engine',
]))
console.log('[Galacean]', engineSource)

export default defineConfig({
  base: './',
  plugins: [vue()],
  resolve: { alias },
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1550,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (chunks.has(id)) return chunks.get(id)
          if (id.includes('/@galacean/engine-math/')) return 'math'
          if (id.includes('/@galacean/')) return 'engine'
        },
      },
    },
  },
})
