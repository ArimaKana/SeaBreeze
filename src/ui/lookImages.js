// Thumbnails live under src/assets so Vite emits each one with a content hash in its
// filename. Changed images then get a fresh URL on publish while unchanged ones keep
// their cached URL. Keyed by filename without the .webp suffix.
const files = import.meta.glob('../assets/look/*.webp', { eager: true, query: '?url', import: 'default' })

export function lookImage(name) {
  return files['../assets/look/' + name + '.webp'] || ''
}
