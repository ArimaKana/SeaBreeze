import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

// Renders the stride sheets in tests/fauna.js to .checks/fauna-*.png, plus a
// turnaround of every animal standing still (fauna-turn) and everything each
// kind does while it stands about or is happy (fauna-acts).
// Usage: node tests/fauna.mjs [kind|all] [quarter|side|front|high] [walk,acts,…]
// Pass a kind (rabbit, bird, cat, dog, redpanda, deer, sheep, alpaca, peacock,
// squirrel) to zoom in on one of them.
const server = await createServer({ server: { host: '127.0.0.1', port: 5188 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('console', (m) => console.log(m.text().slice(0, 500)))
  page.on('pageerror', (e) => console.log(e.stack))
  await page.goto(server.resolvedUrls.local[0])
  await mkdir('.checks', { recursive: true })
  const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2] : null
  const view = process.argv[3] || 'quarter'
  for (const mode of process.argv[4]?.split(',') || ['idle', 'stroll', 'walk', 'run', 'turn', 'acts']) {
    const data = await page.evaluate(
      async ([mode, only, view]) => (await import('/tests/fauna.js')).render({ mode, only, view, cell: only ? 220 : 150 }),
      [mode, only, view],
    )
    const file = '.checks/fauna-' + mode + (only ? '-' + only : '') + (view === 'quarter' ? '' : '-' + view) + '.png'
    await writeFile(file, Buffer.from(data, 'base64'))
    console.log('Wrote', file)
  }
} finally {
  await browser.close()
  await server.close()
}
