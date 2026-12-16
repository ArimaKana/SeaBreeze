import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createGame } from '../src/game/play.js'
import { freshWorld, loadWorld } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'
import { NEWS, unread } from '../src/game/news.js'
import { stickers } from '../src/ui/stickers.js'

const read = (name) => JSON.parse(readFileSync(new URL('../' + name, import.meta.url), 'utf8'))
const { version } = NEWS[0]
function account() {
  let saved
  const storage = { setItem: (_, text) => (saved = text), getItem: () => saved }
  const start = () => {
    const s = loadWorld(storage)
    s.sound = false
    return createGame(s, storage)
  }
  storage.setItem('', JSON.stringify({ ...freshWorld(), look: defaultLook() }))
  return { start }
}

test('the latest announcement is no newer than the game, with a picture for every item', () => {
  const game = read('package.json').version
  assert.equal(read('package-lock.json').version, game)
  // A small release may leave the announcement as it was.
  assert(version.localeCompare(game, 'en', { numeric: true }) <= 0)
  assert.equal(new Set(NEWS.map((n) => n.version)).size, NEWS.length)
  for (const { items } of NEWS)
    for (const { art, title, text } of items) {
      assert(title && text)
      const image = new URL(`../src/assets/look/object-${art}.webp`, import.meta.url)
      assert(stickers[art] || existsSync(image), art)
    }
})

test('the announcement opens once per account and version', () => {
  const a = account()
  let g = a.start()
  assert(g.announce(version))
  assert.equal(g.ui.panel, 'news')
  assert(!g.announce(version))
  // Leaving without closing the window still counts as seen.
  g = a.start()
  assert(!g.announce(version))
  assert.equal(g.ui.panel, '')
  // Another account has not seen it yet.
  assert(account().start().announce(version))
})

test('a new version announces itself once more, even after going back to an older one', () => {
  NEWS.unshift({ version: '9.9.9', title: '测试', date: '', items: [] })
  try {
    const a = account()
    assert(a.start().announce(version))
    assert(a.start().announce('9.9.9'))
    assert(!a.start().announce(version))
    assert(!a.start().announce('9.9.9'))
  } finally {
    NEWS.shift()
  }
  assert(!unread({}, '0.0.1'), 'a version without notes stays quiet')
  assert(unread({ newsSeen: 'broken' }, version))
})

test('the announcement waits for other windows and can be read again', () => {
  const g = account().start()
  g.panel('settings')
  assert(!g.announce(version))
  assert.equal(g.ui.panel, 'settings')
  g.panel()
  assert(g.announce(version))
  g.panel()
  g.panel('news')
  assert.equal(g.ui.panel, 'news')
})
