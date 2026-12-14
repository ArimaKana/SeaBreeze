import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { connectToy, watchLandscape, packSave, unpackSave, DEFAULT_NAME, effectiveLook } from '../src/game/toy.js'
import { freshWorld, SAVE } from '../src/game/world.js'
import { defaultLook } from '../src/game/look.js'
import { outfits } from '../src/game/outfits.js'

function local(initial) {
  let value = initial
  return {
    getItem: () => value,
    setItem: (_, text) => {
      value = text
    },
  }
}
const cloud = (overrides) => ({
  isSupport: async () => true,
  getCloudStorage: async () => ({}),
  setCloudStorage: async () => {},
  ...overrides,
})

test('Toy requests immersive landscape once per portrait transition and stops on unmount', async () => {
  const modes = []
  let notify,
    unsubscribed = false
  const sdk = {
    isSupport: async () => true,
    onContainerChange(listener) {
      notify = listener
      return () => {
        unsubscribed = true
      }
    },
    getContainerState: async () => ({ deviceType: 'phone', orientation: 'portrait' }),
    setContainerMode: async (mode) => modes.push(mode),
  }
  const stop = watchLandscape(sdk, new EventTarget(), new EventTarget())
  await setImmediate()
  assert.deepEqual(modes, [{ orientation: 'landscape', immersive: true }])
  notify({ orientation: 'portrait', changedFields: ['safeArea'] })
  notify({ orientation: 'landscape' })
  assert.equal(modes.length, 1)
  notify({ deviceType: 'tablet', viewport: { width: 768, height: 1024 } })
  assert.equal(modes.length, 2)
  stop()
  assert.ok(unsubscribed)
  notify({ orientation: 'landscape' })
  notify({ orientation: 'portrait' })
  assert.equal(modes.length, 2)
})

test('a Toy landscape notification supersedes a delayed portrait read', async () => {
  const pending = Promise.withResolvers()
  let notify,
    requests = 0
  const sdk = {
    isSupport: async () => true,
    onContainerChange(listener) {
      notify = listener
    },
    getContainerState: () => pending.promise,
    setContainerMode: () => requests++,
  }
  const stop = watchLandscape(sdk, new EventTarget(), new EventTarget())
  await setImmediate()
  notify({ orientation: 'landscape' })
  pending.resolve({ orientation: 'portrait' })
  await setImmediate()
  assert.equal(requests, 0)
  stop()
})

test('viewport fallback respects Toy support, page visibility and failed mode requests', async () => {
  const portrait = Object.assign(new EventTarget(), { matches: true })
  const page = new EventTarget()
  let attempts = 0
  const sdk = {
    isSupport: async (id) => id !== 'setContainerMode',
    getContainerState: async () => {
      throw new Error('unavailable')
    },
    setContainerMode: async () => {
      attempts++
      throw new Error('denied')
    },
  }
  const unsupported = watchLandscape(sdk, portrait, page)
  await setImmediate()
  assert.equal(attempts, 0)
  unsupported()
  sdk.isSupport = async () => true
  portrait.matches = false
  const stop = watchLandscape(sdk, portrait, page)
  await setImmediate()
  assert.equal(attempts, 0)
  page.hidden = true
  portrait.matches = true
  portrait.dispatchEvent(new Event('change'))
  await setImmediate()
  assert.equal(attempts, 0)
  page.hidden = false
  page.dispatchEvent(new Event('visibilitychange'))
  await setImmediate()
  assert.equal(attempts, 1)
  stop()
})

test('chunked Toy save respects byte limits and rejects truncated or corrupted parts', async () => {
  const raw = JSON.stringify({ ...freshWorld(), look: defaultLook(), bag: { 小麦: 18 } })
  const data = await packSave(raw)
  assert(Object.keys(data).length <= 128)
  assert(Object.values(data).every((x) => Buffer.byteLength(x) <= 1024))
  assert.equal(await unpackSave(data), raw)
  assert.equal(await unpackSave({}), null)
  await assert.rejects(unpackSave({ ...data, [SAVE + '-0']: 'xxxxx' }))
  delete data[SAVE + '-0']
  await assert.rejects(unpackSave(data))
  delete data[SAVE]
  await assert.rejects(unpackSave(data))
})
test('SDK missing, incomplete capabilities or failed read only write locally', async () => {
  let writes = 0
  const remote = (overrides) =>
    cloud({
      setCloudStorage: async () => {
        writes++
      },
      ...overrides,
    })
  for (const sdk of [
    null,
    remote({ isSupport: async (id) => id !== 'setCloudStorage' }),
    remote({
      getCloudStorage: async () => {
        throw new Error()
      },
    }),
    remote({ getCloudStorage: async () => ({ [SAVE]: 'invalid' }) }),
  ]) {
    const fallback = local('existing')
    const toy = await connectToy(sdk, fallback)
    assert.equal(toy.user.cloud, false)
    assert.equal(toy.storage.getItem(SAVE), 'existing')
    toy.storage.setItem(SAVE, 'local')
    assert.equal(fallback.getItem(), 'local')
    assert.equal(toy.user.following, false)
    assert.equal(toy.user.name, DEFAULT_NAME)
  }
  assert.equal(writes, 0)
})
test('cloud wins over local and overlapping saves are serialized with the latest snapshot last', async () => {
  const initial = freshWorld()
  const snapshot = (n) => JSON.stringify({ ...initial, fastForward: n })
  const old = await packSave(snapshot(0))
  const fallback = local('unrelated')
  const calls = []
  let release, started, finished
  const start = new Promise((resolve) => {
    started = resolve
  })
  const wait = new Promise((resolve) => {
    release = resolve
  })
  const done = new Promise((resolve) => {
    finished = resolve
  })
  const sdk = cloud({
    getCloudStorage: async () => old,
    setCloudStorage: async (data) => {
      calls.push(data)
      if (calls.length === 1) {
        started()
        await wait
      } else finished()
    },
  })
  const toy = await connectToy(sdk, fallback)
  assert.equal(toy.storage.getItem(SAVE), snapshot(0))
  toy.storage.setItem(SAVE, snapshot(3))
  await start
  toy.storage.setItem(SAVE, snapshot(6))
  toy.storage.setItem(SAVE, snapshot(9))
  assert.equal(calls.length, 1)
  release()
  await done
  await setImmediate()
  assert.equal(toy.user.status, '已同步至云端')
  assert.equal(await unpackSave(calls[1]), snapshot(9))
  assert.equal(fallback.getItem(), 'unrelated')
})
test('refresh retries availability and distinguishes missing access from a confirmed non-follower', async () => {
  let supported = false
  const sdk = {
    isSupport: async () => supported,
    getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: false } }),
  }
  const toy = await connectToy(sdk, local())
  assert.equal(await toy.refresh(), false)
  assert.match(toy.user.feedback, /当前环境无法检查/)
  supported = true
  assert.equal(await toy.refresh(), false)
  assert.match(toy.user.feedback, /还未关注/)
  sdk.getAuthorRelation = async () => ({ status: 'unauthorized' })
  assert.equal(await toy.refresh(), false)
  assert.match(toy.user.feedback, /请先登录/)
  sdk.getAuthorRelation = async () => {
    throw new Error('network')
  }
  assert.equal(await toy.refresh(), false)
  assert.match(toy.user.feedback, /稍后重试/)
  sdk.getAuthorRelation = async () => ({ status: 'ok', data: { isFollowing: true } })
  assert.equal(await toy.refresh(), true)
  assert.equal(toy.user.checking, false)
})

test('denied profile and lost follow status use defaults while preserving the wardrobe and saved face', async () => {
  let following = true
  const sdk = cloud({
    getAuthorRelation: async () => ({ status: 'ok', data: { isFollowing: following } }),
    getUserProfile: async () => {
      throw new Error('user_denied')
    },
  })
  const toy = await connectToy(sdk, local())
  await toy.nickname()
  assert.equal(toy.user.name, DEFAULT_NAME)
  assert(toy.user.following)
  const look = { ...defaultLook(), ...outfits.coast, hair: 'curly', eyes: 'cat', skin: '#df9e72', extra: 'hat' }
  assert.equal(effectiveLook(look, true), look)
  following = false
  await toy.refresh()
  assert(!toy.user.following)
  assert.deepEqual(effectiveLook(look, false), { ...defaultLook(), ...outfits.coast, extra: 'hat' })
  assert.equal(look.hair, 'curly')
  sdk.getUserProfile = async () => ({ nickname: '小岛来客' })
  await toy.nickname()
  assert.equal(toy.user.name, '小岛来客')
})
