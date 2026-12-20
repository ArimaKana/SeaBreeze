import { reactive } from 'vue'
import { SAVE, parseWorld } from './world.js'
import { defaultLook } from './look.js'
import { wearGroups } from './outfits.js'
import { hasUnlockBackdoor } from './backdoor.js'

const sdkUrl = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js'
export const DEFAULT_NAME = '小柚'
const limit = 1024

async function timed(read, ms = 4500) {
  let timer
  try {
    return await Promise.race([
      read(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('SDK timeout')), ms)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}
async function loadSDK(inApp) {
  if (window.toy) return window.toy
  if (!inApp && window === window.parent && !/(^|\.)bilibili\.com$/i.test(location.hostname)) return null
  const script = document.createElement('script')
  script.src = sdkUrl
  try {
    await timed(
      () =>
        new Promise((resolve, reject) => {
          script.onload = resolve
          script.onerror = reject
          document.head.append(script)
        }),
    )
    return window.toy
  } catch {
    script.remove()
    return null
  }
}
async function supports(sdk, ability) {
  if (typeof sdk?.[ability] !== 'function' || typeof sdk.isSupport !== 'function') return false
  try {
    return (await timed(() => sdk.isSupport(ability))) === true
  } catch {
    return false
  }
}

export function watchLandscape(sdk, portrait, page) {
  let stopped = false,
    requested = false,
    canRead = false,
    revision = 0,
    unsubscribe

  function isPortrait(state) {
    const { orientation, viewport } = state ?? {}
    if (orientation === 'portrait' || orientation === 'landscape') return orientation === 'portrait'
    if (viewport?.width > 0 && viewport.height > 0) return viewport.height > viewport.width
    return portrait.matches
  }
  function update(state) {
    if (stopped || page.hidden) return
    if (state?.deviceType === 'desktop' || !isPortrait(state)) {
      requested = false
      return
    }
    if (requested) return
    requested = true
    // Phones require immersion. Only a real viewport change dismisses the rotation hint.
    void timed(() => sdk.setContainerMode({ orientation: 'landscape', immersive: true })).catch(() => {})
  }
  async function check() {
    const current = ++revision
    if (page.hidden) return
    const state = canRead ? await timed(() => sdk.getContainerState()).catch(() => null) : null
    if (current === revision) update(state)
  }
  async function start() {
    const [set, read, listen] = await Promise.all(
      ['setContainerMode', 'getContainerState', 'onContainerChange'].map((id) => supports(sdk, id)),
    )
    if (!set || stopped) return
    canRead = read
    if (listen) {
      try {
        unsubscribe = sdk.onContainerChange((state) => {
          revision++ // An older getContainerState response must not override this notification.
          update(state)
        })
      } catch {
        // Older clients may only support reading the current state.
      }
    }
    portrait.addEventListener('change', check)
    page.addEventListener('visibilitychange', check)
    if (!revision) void check()
  }
  void start()
  return () => {
    stopped = true
    portrait.removeEventListener('change', check)
    page.removeEventListener('visibilitychange', check)
    unsubscribe?.()
  }
}

function checksum(str) {
  let sum = 2166136261
  for (let i = 0; i < str.length; i++) sum = Math.imul(sum ^ str.charCodeAt(i), 16777619)
  return (sum >>> 0).toString(16)
}
async function transform(bytes, stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())
}
export async function packSave(raw) {
  const gzip = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'
  let data = new TextEncoder().encode(raw)
  if (gzip) data = await transform(data, new CompressionStream('gzip'))
  let binary = ''
  for (let offset = 0; offset < data.length; offset += 8192)
    binary += String.fromCharCode(...data.subarray(offset, offset + 8192))
  const encoded = btoa(binary)
  const parts = Math.ceil(encoded.length / limit)
  if (parts > 127) throw new RangeError('cloud capacity')
  const items = { [SAVE]: JSON.stringify({ parts, gzip, hash: checksum(encoded) }) }
  for (let i = 0; i < parts; i++) items[SAVE + '-' + i] = encoded.slice(i * limit, (i + 1) * limit)
  return items
}
export async function unpackSave(items) {
  if (!items || typeof items !== 'object' || Array.isArray(items)) throw new Error('bad cloud response')
  if (!Object.hasOwn(items, SAVE)) {
    if (Object.keys(items).some((k) => k.startsWith(SAVE + '-'))) throw new Error('missing header')
    return null
  }
  const { parts, gzip, hash } = JSON.parse(items[SAVE])
  if (!Number.isInteger(parts) || parts < 1 || parts > 127) throw new Error('bad parts')
  let encoded = ''
  for (let i = 0; i < parts; i++) {
    const chunk = items[SAVE + '-' + i]
    if (typeof chunk !== 'string' || chunk.length > limit) throw new Error('missing part')
    encoded += chunk
  }
  if (hash !== checksum(encoded)) throw new Error('damaged save')
  let bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
  if (gzip) bytes = await transform(bytes, new DecompressionStream('gzip'))
  const raw = new TextDecoder().decode(bytes)
  parseWorld(raw)
  return raw
}

// One in-flight request. Coalesce autosaves while a prior snapshot is being
// compressed or uploaded. Never replace an unreadable remote with a new game.
export async function connectToy(sdk, local, author = '', options = {}) {
  let forcedUnlock = !!options.unlocked
  const [read, write, profile, relation] = await Promise.all(
    ['getCloudStorage', 'setCloudStorage', 'getUserProfile', 'getAuthorRelation'].map((id) => supports(sdk, id)),
  )
  const user = reactive({
    name: DEFAULT_NAME,
    following: forcedUnlock,
    profile,
    relation,
    checking: false,
    feedback: forcedUnlock ? '已解锁捏脸' : '',
    cloud: false,
    // Set while the account's own save cannot be read.
    detached: false,
    status: '本机存档',
    canVisit: /^\d{1,20}$/.test(author) && typeof sdk?.navigate === 'function',
  })
  function unlock() {
    forcedUnlock = true
    user.following = true
    user.feedback = '已解锁捏脸'
  }
  async function refresh() {
    if (forcedUnlock) {
      user.following = true
      user.feedback = '已解锁捏脸'
      return true
    }
    if (user.checking) return user.following
    user.checking = true
    try {
      if (!user.relation) user.relation = await supports(sdk, 'getAuthorRelation')
      if (!user.relation) {
        user.feedback = '当前环境无法检查关注状态，请在 B 站作品页打开游戏。'
        return false
      }
      const r = await timed(() => sdk.getAuthorRelation())
      user.following = r?.status === 'ok' && r.data?.isFollowing === true
      if (user.following) user.feedback = '已解锁捏脸'
      else if (r?.status === 'unauthorized') user.feedback = '请先登录 B 站，再刷新状态。'
      else if (r?.status === 'ok' && r.data?.isFollowing === false)
        user.feedback = '还未关注 UP 主，关注后再刷新状态吧。'
      else user.feedback = '暂时无法获取关注状态，请稍后重试。'
    } catch {
      user.following = false
      user.feedback = '暂时无法获取关注状态，请稍后重试。'
    } finally {
      user.checking = false
    }
    return user.following
  }
  async function nickname() {
    if (!profile) return
    try {
      const info = await sdk.getUserProfile()
      user.name = (typeof info?.nickname === 'string' && info.nickname.trim()) || DEFAULT_NAME
    } catch {
      user.name = DEFAULT_NAME
    }
  }
  async function visit() {
    if (!user.canVisit) return
    try {
      await sdk.navigate({ type: 'space', id: author })
    } catch {
      user.feedback = '请在作品页点击 UP 主头像前往主页'
    }
  }
  const access = !forcedUnlock && relation && refresh()
  let raw = null
  if (read && write) {
    try {
      raw = await unpackSave(await timed(() => sdk.getCloudStorage()))
      user.cloud = true
      user.status = '云存档'
    } catch {
      user.detached = true
      user.status = '云端读取失败 · 暂用本机，云端未改动'
    }
  }
  await access
  let pending = raw,
    saved = raw,
    busy = false,
    retries = 0,
    timer
  async function flush() {
    if (busy || timer || pending === saved) return
    busy = true
    const current = pending
    user.status = '云端同步中…'
    try {
      const items = await packSave(current)
      await sdk.setCloudStorage(items)
      saved = current
      user.status = '已同步至云端'
      retries = 0
    } catch (error) {
      user.status = error instanceof RangeError ? '超出云存档容量' : '云同步失败 · 请重试'
      if (!(error instanceof RangeError) && retries < 3) {
        timer = setTimeout(
          () => {
            timer = null
            void flush()
          },
          2000 * 2 ** retries++,
        )
      }
      return
    } finally {
      busy = false
    }
    if (pending !== saved) void flush()
  }
  const storage = {
    getItem: (key) => (user.cloud ? raw : local.getItem(key)),
    setItem(key, value) {
      if (!user.cloud) {
        try {
          local.setItem(key, value)
        } catch (error) {
          user.status = '本机存档失败'
          throw error
        }
        return
      }
      raw = pending = value
      void flush()
    },
  }
  return { user, storage, refresh, nickname, visit, unlock }
}
export async function startToy() {
  const inApp = /BiliApp/i.test(navigator.userAgent) || !!window.__TOY_META__
  const sdk = await loadSDK(inApp)
  const stopLandscape = watchLandscape(sdk, window.matchMedia('(orientation: portrait)'), document)
  const local = {
    getItem: (k) => window.localStorage.getItem(k),
    setItem: (k, v) => window.localStorage.setItem(k, v),
  }
  const toy = await connectToy(sdk, local, String(window.__TOY_META__?.author_mid ?? ''), {
    unlocked: hasUnlockBackdoor(),
  })
  void toy.nickname()
  return { ...toy, stopLandscape, inToy: inApp || !!sdk }
}
export function effectiveLook(look, unlocked) {
  if (!look || unlocked) return look
  const allowed = defaultLook()
  for (const { id, color } of wearGroups.slice(1)) {
    if (look[id]) allowed[id] = look[id]
    if (color && look[color]) allowed[color] = look[color]
  }
  return allowed
}
