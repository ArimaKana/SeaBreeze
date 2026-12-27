import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { build, normalizePath, preview } from 'vite'
import { engineFiles, engineSource } from '../scripts/galacean.js'

const local = process.argv[2] || engineSource
assert.notEqual(local, 'npm', '请指定本地引擎目录，例如 npm run bench:engine -- D:/workspace/galacean/engine')
const baseline = process.argv[3] || 'npm'
const reference = baseline === 'npm' ? 'npm' : 'before'
const modules = engineFiles(local)
const original = engineFiles(baseline)
for (const name of Object.keys(modules)) assert.notEqual(modules[name], original[name], '两套引擎引用了同一文件 ' + name)
const rounds = 8, frames = 1200
const variants = { [reference]: baseline, local }
const builds = {}, runs = []
await mkdir('.checks', { recursive: true })

async function bundle(label, source) {
  process.env.GALACEAN_ENGINE = source
  const outDir = '.checks/bench-' + label
  const { output } = await build({
    logLevel: 'error',
    build: { outDir, rollupOptions: { input: ['index.html', 'tests/engine-scene.js'] } },
  })
  const chunks = output.filter((f) => f.type === 'chunk')
  const ids = chunks.flatMap((f) => Object.keys(f.modules))
  // Both sources can claim the same version. Verify the actual Rollup inputs.
  for (const [name, file] of Object.entries(modules)) {
    const npm = normalizePath(resolve('node_modules', name, 'dist/module.js'))
    assert.equal(ids.includes(npm), label === 'npm', name + ' npm')
    if (original[name]) assert.equal(ids.includes(normalizePath(original[name])), label === reference, name + ' before')
    assert.equal(ids.includes(normalizePath(file)), label === 'local', name + ' local')
  }
  const sizes = {}
  for (const name of ['engine', 'math']) {
    const { code } = chunks.find((chunk) => chunk.name === name)
    sizes[name] = { bytes: Buffer.byteLength(code), gzip: gzipSync(code).length }
  }
  const entry = chunks.find((f) => f.isEntry && f.name === 'engine-scene').fileName
  console.log(label, sizes)
  return { entry, outDir, sizes }
}

const mean = (values) => values.reduce((sum, n) => sum + n, 0) / values.length
function median(values) {
  const sorted = values.slice().sort((a, b) => a - b)
  const i = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2
}
function metrics({ intervals, submit }) {
  const sorted = intervals.slice().sort((a, b) => a - b)
  return {
    fps: 1000 / mean(intervals),
    frameMs: mean(intervals),
    p95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1],
    submitMs: mean(submit),
  }
}

for (const [label, source] of Object.entries(variants)) builds[label] = await bundle(label, source)
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--disable-frame-rate-limit', '--disable-gpu-vsync', '--enable-unsafe-swiftshader'],
})
try {
  for (let round = 1; round <= rounds; round++) {
    // Reverse order every pair to spread out cache and thermal effects.
    for (const label of round % 2 ? [reference, 'local'] : ['local', reference]) {
      const { outDir, entry } = builds[label]
      const server = await preview({ configFile: false, build: { outDir }, preview: { host: '127.0.0.1', port: 5199 } })
      const page = await browser.newPage({
        viewport: { width: 800, height: 360 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3,
      })
      try {
        await page.route('**/bench', (route) => route.fulfill({
          contentType: 'text/html',
          headers: { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' },
          body: `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><script type="module" src="/${entry}"></script>`,
        }))
        await page.goto(server.resolvedUrls.local[0] + 'bench')
        const result = await page.evaluate((n) => window.runBench(n), frames)
        assert.deepEqual(result.resolution, [1400, 630])
        if (runs.length) assert.equal(result.gpu, runs[0].gpu)
        else console.log(browser.version(), result.gpu, result.resolution)
        runs.push({ round, label, ...result })
        console.log(round, label, ...Object.values(result.scenes).map((s) => metrics(s).fps.toFixed(1) + ' FPS'))
      } finally {
        await page.close()
        await server.close()
      }
    }
  }
  const summary = {}
  for (const scene of Object.keys(runs[0].scenes)) {
    const results = runs.map((run) => ({ label: run.label, ...metrics(run.scenes[scene]) }))
    for (const key of ['fps', 'frameMs', 'p95Ms', 'submitMs']) {
      const value = (label) => median(results.filter((r) => r.label === label).map((r) => r[key]))
      const base = value(reference), local = value('local')
      summary[scene + ' ' + key] = { [reference]: base, local, percent: (local / base - 1) * 100 }
    }
  }
  console.table(summary)
  const report = { chrome: browser.version(), baseline, local, rounds, frames, builds, summary, runs }
  const path = reference === 'npm' ? '.checks/engine-bench.json' : '.checks/engine-bench-local.json'
  await writeFile(path, JSON.stringify(report))
} finally {
  await browser.close()
}
