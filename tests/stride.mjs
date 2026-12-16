import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { outfits } from '../src/game/outfits.js'

// Renders the player's stride (tests/stride.js) to .checks/stride-*.png and
// prints how far a planted foot slides at each speed (0 = none).
// Usage: node tests/stride.mjs [side|front|back|quarter|high] [--speeds=1,2.75,5.6,7]
//   [--tool=net] [--set=orchard] [--hair=ponytail] [--extra=hat]
// --wardrobe runs through the outfits, hairstyles and tools at one speed instead.
const server = await createServer({ server: { host: '127.0.0.1', port: 5189 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('console', (m) => m.type() === 'error' && !/websocket/i.test(m.text()) && console.log(m.text().slice(0, 500)))
  page.on('pageerror', (e) => console.log(e.stack))
  await page.goto(server.resolvedUrls.local[0])
  await mkdir('.checks', { recursive: true })
  const given = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')))
  const { tool = 'hand', speeds = '1,1.86,2.75,5.6,7', name = '', set, ...rest } = given
  const look = { ...outfits[set], ...rest }
  const paces = speeds.split(',').map(Number)
  const rows =
    !('wardrobe' in given)
      ? paces.map((v) => ({ v, look, tool }))
      : [
          ['orchard', 'ponytail', 'hat', 'hand'],
          ['berry', 'twintails', 'none', 'net'],
          ['tide', 'bob', 'cap', 'rod'],
          ['forest', 'ponytail', 'none', 'axe'],
          ['peach', 'long', 'bow', 'can'],
          ['cherry', 'twintails', 'hat', 'shovel'],
          ['nocturne', 'bun', 'none', 'hammer'],
          ['cafe', 'breeze', 'cap', 'hand'],
        ].map(([set, hair, extra, tool]) => ({ v: given.speeds ? paces[0] : 5.6, look: { ...outfits[set], hair, extra }, tool }))
  const views = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  for (const view of views.length ? views : ['side', 'front', 'quarter']) {
    const { report, picture } = await page.evaluate(
      async (options) => (await import('/tests/stride.js')).render(options),
      { view, rows },
    )
    if (view === (views[0] || 'side')) console.table(report)
    const file = '.checks/stride-' + (name && name + '-') + view + (!('wardrobe' in given) ? '' : '-wardrobe') + '.png'
    await writeFile(file, Buffer.from(picture, 'base64'))
    console.log('Wrote', file)
  }
} finally {
  await browser.close()
  await server.close()
}
