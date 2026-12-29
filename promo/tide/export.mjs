// Review all the type at 1080p with "proof" before encoding the whole cut.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { cut, duration, fps } from './cut.js'

const work = '.checks/tide'
const output = 'promo/tide/SeaBreeze-0.5.2.mp4'
const proof = process.argv[2] === 'proof'
const mix = [
  '[0:a]volume=4dB,adelay=6000:all=1[score]',
  '[1:a]highpass=f=65,volume=18dB,asplit=2[sea1][sea2]',
  '[sea1]afade=in:d=0.25,afade=out:st=4.7:d=3.7[shore]',
  '[sea2]volume=-4dB,afade=in:d=3.4,afade=out:st=9:d=2.5,adelay=52500:all=1[tide]',
  '[2:a]highpass=f=70,volume=19dB,alimiter=limit=0.47:level=false:latency=1,asplit=2[car1][car2]',
  '[car1]afade=out:st=5.4:d=2.1[approach]',
  '[car2]volume=-7dB,afade=out:st=6:d=1.8,adelay=14200:all=1[bridge]',
  '[3:a]volume=9dB,alimiter=limit=0.29:level=false:latency=1,afade=out:st=9:d=1.8,adelay=27400:all=1[ride]',
  '[score][shore][tide][approach][bridge][ride]amix=inputs=6:normalize=0:duration=longest,' +
    'alimiter=limit=0.82:level=false:latency=1,apad,atrim=duration=' + duration,
].join(';')
await mkdir(work + '/type', { recursive: true })
execFileSync('ffmpeg', ['-v', 'error', '-y', ...['theme', 'sea', 'tram', 'ride'].flatMap(name =>
  ['-i', 'promo/tide/sound/' + name + '.flac']), '-filter_complex', mix, '-c:a', 'pcm_s24le', work + '/master.wav'])

const server = await createServer({ server: { host: '127.0.0.1', hmr: false }, logLevel: 'error' })
let browser, encoder
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--force-color-profile=srgb'] })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
  await page.route('**/__post', r => r.fulfill({ contentType: 'text/html',
    body: '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><link rel="icon" href="data:,"><canvas width="1920" height="1080"></canvas></html>' }))
  await page.goto(server.resolvedUrls.local[0] + '__post')
  const title = await readFile('src/ui/Title.vue', 'utf8')
  await page.evaluate(async glass => {
    const { compositor } = await import('/promo/tide/graphics.js')
    const canvas = document.querySelector('canvas')
    const paint = await compositor(canvas, glass)
    window.draw = async ([take, frame]) => {
      await paint(take, frame)
      return canvas.toDataURL('image/jpeg', 0.989).split(',')[1]
    }
  }, title.match(/<svg width="0"[\s\S]*?<\/svg>/)[0])
  if (!proof) {
    encoder = spawn('ffmpeg', [
      '-v', 'error', '-y', '-f', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0', '-i', work + '/master.wav',
      '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-color_primaries', 'bt709', '-colorspace', 'bt709', '-color_trc', 'bt709',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-maxrate', '8M', '-bufsize', '16M',
      '-c:a', 'aac', '-b:a', '224k', '-ar', '48000', '-movflags', '+faststart',
      '-metadata', 'title=海风小镇 0.5.2 ｜ 坐完过山车，回家开饭！', work + '/film.mp4',
    ], { stdio: ['pipe', 'inherit', 'inherit'] })
  }
  for (const [index, { name, frames }] of cut.entries()) {
    console.log(name)
    for (let i = 0; i < frames; i++) {
      if (proof && i !== Math.round(frames * 0.62)) continue
      const data = await page.evaluate(coords => window.draw(coords), [index, i])
      const bytes = Buffer.from(data, 'base64')
      if (proof) await writeFile(work + '/type/' + String(index).padStart(2, '0') + '-' + name + '.jpg', bytes)
      else if (!encoder.stdin.write(bytes)) await once(encoder.stdin, 'drain')
    }
  }
  if (encoder) {
    encoder.stdin.end()
    const [code] = await once(encoder, 'close')
    if (code !== 0) throw Error('Encoding failed')
    await rename(work + '/film.mp4', output)
  }
} finally {
  if (encoder && encoder.exitCode === null) encoder.kill()
  await browser?.close()
  await server.close()
}
