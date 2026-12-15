import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
const server = await createServer({ server: { host: '127.0.0.1', port: 5187 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('console', (m) => console.log(m.text().slice(0, 500)))
  page.on('pageerror', (e) => console.log(e.stack))
  await page.goto(server.resolvedUrls.local[0])
  const data = await page.evaluate(
    async (selection) => (await import('/tests/portraits.js')).render(selection),
    process.argv[2],
  )
  await mkdir('./src/assets/look', { recursive: true })
  for (const [name, content] of Object.entries(data))
    await writeFile('./src/assets/look/' + name + '.webp', Buffer.from(content, 'base64'))
  console.log('Rendered', Object.keys(data).length, 'styles')
} finally {
  await browser.close()
  await server.close()
}
