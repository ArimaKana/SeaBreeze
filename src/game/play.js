import { islandTime, islandHour, formatHour, formatDate } from './clock.js'
import { weatherAt, forecast as weatherForecastList } from './weather.js'
import {
  createCameraState,
  setCameraLensState,
  applyCameraPreset,
  orbitCameraState,
  zoomCameraState,
  panCameraState,
  computePhotoCameraPose,
  loadAlbum,
} from './camera.js'
import { landTools, initRelief, elevation, levelAt, canStep, brushLevel, reliefEdits, brushBounds } from './landform.js'
import { markRaw, reactive } from 'vue'
import { createJournal, catchFish, housingCosts, rollSize, price, recyclable, FRIEND } from './journal.js'
import { COMPOST, BIN_SIZE, isCrop, sprout, water, feed, regrow, yieldOf, binCount } from './farm.js'
import { spawnInsects, stepInsects, spawnAnimals, stepAnimals, nearestAnimal } from './wildlife.js'
import {
  MAX_VISITORS,
  VISITOR_TIP,
  VISITOR_MOOD_GIFT,
  VISITOR_ROSTER,
  VISITOR_SPEED,
  VISITOR_INTERACT_EXTEND,
  FACILITY_GRACE_SECONDS,
  islandAttraction,
  createVisitorCycle,
  visitorCycleStatus,
  extendVisitorStay,
  sendVisitorHome,
  syncVisitors,
  stepVisitors,
  dismountVisitor,
  nearestOpenTile,
  evictVisitorsForPlayer,
  nearestVisitor,
  nearbyVisitors,
  visitorStatusText,
  visitorGreeting,
  moodTier,
  isVisitorHappy,
  adjustVisitorMood,
  isFavoriteGift,
  pickVisitorGift,
  visitorDialogue,
  releaseSelfieVisitors,
  celebrateSelfieSnap,
} from './visitors.js'
import {
  TEAS,
  TREATS,
  RECIPES,
  chatsOf,
  guestInviteError,
  isVisitorInvitable,
  isTeaTable,
  isStove,
  findSeats,
  comfort,
  startHeat,
  canStartParty,
  createParty,
  stepParty,
  serveWish,
  settleParty,
  raiseCups,
  recipeName,
  TOPICS,
  CHEER_HEAT,
} from './tea.js'
import {
  tools,
  plants,
  walls,
  floors,
  garden,
  oriental,
  tramParts,
  isTrack,
  isCoaster,
  facilities,
  houseStyles,
  furniture,
  furnitureSubs,
  gardenSubs,
  themes,
  rooms,
  spaces,
  housePlan,
  names,
  fruit,
  handmade,
  displays,
  showcase,
  accepts,
  isDisplay,
  isFacility,
  animalKinds,
  isFish,
  isPlant,
  isTree,
  key,
  cell,
  round,
  dist,
  center,
  inside,
  clamp,
  tiles,
} from './catalog.js'
import {
  SAVE,
  areaOf,
  areaKey,
  onStair,
  stairAscent,
  stairLanding,
  stairPose,
  stairProblem,
  walkable,
  goNear,
  goNearItem,
  nearestSpace,
  ground,
  paint,
  itemAt,
  itemDistance,
  atHome,
  entry,
  put,
  extend,
  setSpace as applySpace,
  mature,
  canBuild,
  isSea,
} from './world.js'
import { isLandBeyondBuild, airWallHit, EDGE_MIN, EDGE_MAX } from './town.js'
import { DISHES, surfaceSpec, isDishSurfaceId, isDishName, isCookIngredient, cookable } from './cooking.js'
import { arrive, platformClear, platformSides, stepTram, tramNetwork } from './tram.js'
import { coasterBuilder } from './coasterBuilder.js'
import { wallPath } from './walls.js'
import { unread, markRead } from './news.js'
import {
  RIDE_META,
  SEAT_SPECS,
  FIRE_ITEMS,
  PROP_INTERACTIONS,
  TV_CHANNELS,
  MELODIES,
  SCROLL_POEMS,
  GLOBE_PLACES,
  GUMBALL_FLAVORS,
  SANDBOX_STAGES,
  isFloorMat,
  isLightItem,
  isFireItem,
  isCookStation,
  isRideFacility,
  isClickInteractive,
  isLightOn,
  isToggleOn,
  interactionLabel,
  activityActionLabel,
  isBoostableActivity,
  localToWorld,
  pickSeatIndex,
  stepActivityPhase,
  activityPose,
  transitionConfig,
  transitionPose,
} from './interactions.js'

const choose = (list) => list[Math.floor(Math.random() * list.length)]
const isBin = (o) => o?.id === 'recycler'
const isLegacyFeature = (o) =>
  o?.id === 'closet' || isBin(o) || !!handmade[o?.id] || isDisplay(o) || isTeaTable(o?.id) || isStove(o?.id)
const canUseFurniture = (o) => isLegacyFeature(o) || isClickInteractive(o)
const namesFor = (obj) => names[obj.id] || obj.id
const FULL = 45000
const GREET = 20000
let audio
export function chime(n = 0) {
  try {
    audio ||= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    const t = audio.currentTime
    for (let i = 0; i <= (n === 2 ? 2 : 0); i++) {
      const o = audio.createOscillator(),
        g = audio.createGain(),
        at = t + i * 0.086
      o.type = 'sine'
      o.frequency.value = [552, 392, 587, 185][n] * [1, 1.25, 1.5][i]
      o.frequency.exponentialRampToValueAtTime(o.frequency.value * (n === 3 ? 0.8 : 1.16), at + 0.086)
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(0.084, at + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.163)
      o.connect(g)
      g.connect(audio.destination)
      o.start(at)
      o.stop(at + 0.17)
    }
  } catch {
    /* Audio is optional on embedded browsers. */
  }
}
export function shutter() {
  try {
    audio ||= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    const t = audio.currentTime
    // Crisp two-stage mechanical camera shutter click.
    for (const [offset, freq, gain] of [
      [0, 1450, 0.08],
      [0.055, 920, 0.06],
    ]) {
      const o = audio.createOscillator(),
        g = audio.createGain()
      o.type = 'triangle'
      o.frequency.setValueAtTime(freq, t + offset)
      o.frequency.exponentialRampToValueAtTime(freq * 0.25, t + offset + 0.04)
      g.gain.setValueAtTime(0.0001, t + offset)
      g.gain.exponentialRampToValueAtTime(gain, t + offset + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.048)
      o.connect(g)
      g.connect(audio.destination)
      o.start(t + offset)
      o.stop(t + offset + 0.055)
    }
  } catch {
    /* Audio is optional on embedded browsers. */
  }
}
const MUSIC_SONG = [523, 659, 784, 659, 587, 698, 880, 784, 659, 587, 523, 784]
let tuneStop = null
export function melody(notes, beat = 0.2) {
  try {
    audio ||= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    tuneStop?.()
    const t = audio.currentTime + 0.02
    const nodes = []
    notes.forEach((freq, i) => {
      const o = audio.createOscillator(),
        g = audio.createGain(),
        at = t + i * beat
      o.type = 'triangle'
      o.frequency.value = freq
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(0.075, at + 0.018)
      g.gain.exponentialRampToValueAtTime(0.0001, at + beat * 1.6)
      o.connect(g)
      g.connect(audio.destination)
      o.start(at)
      o.stop(at + beat * 1.8)
      nodes.push(o)
    })
    const stop = () => {
      for (const n of nodes) {
        try {
          n.stop()
        } catch {
          /* already stopped */
        }
      }
    }
    tuneStop = stop
    setTimeout(() => {
      if (tuneStop === stop) tuneStop = null
    }, notes.length * beat * 1000 + 500)
  } catch {
    /* Audio is optional on embedded browsers. */
  }
}

function heapPush(heap, item) {
  heap.push(item)
  let i = heap.length - 1
  while (i > 0) {
    const parent = (i - 1) >> 1
    const other = heap[parent]
    if (other.f < item.f || (other.f === item.f && other.order <= item.order)) break
    heap[i] = other
    i = parent
  }
  heap[i] = item
}
function heapPop(heap) {
  const top = heap[0],
    last = heap.pop()
  if (heap.length) {
    let i = 0
    while (true) {
      let child = i * 2 + 1
      if (child >= heap.length) break
      if (child + 1 < heap.length) {
        const a = heap[child],
          b = heap[child + 1]
        if (b.f < a.f || (b.f === a.f && b.order < a.order)) child++
      }
      const next = heap[child]
      if (last.f < next.f || (last.f === next.f && last.order <= next.order)) break
      heap[i] = next
      i = child
    }
    heap[i] = last
  }
  return top
}

export function createGame(s, storage) {
  initRelief(s)
  if (!Number.isFinite(s.dayStart)) s.dayStart = Date.now()
  if (!Number.isFinite(s.fastForward)) s.fastForward = 0
  delete s.weather
  const initWeather = weatherAt(s)
  const ui = reactive({
    shapeRevision: 1,
    brush: 1,
    air: null,
    airWall: null,
    landing: 0,
    revision: 1,
    avatarRevision: 0,
    journalTab: '目标',
    bookTab: '淡水鱼',
    craftTab: '全部',
    boost: 0,
    bait: 0,
    nectar: 0,
    groundRevision: 1,
    mapRevision: 1,
    panel: '',
    tool: 'hand',
    toast: '',
    action: '互动',
    moving: false,
    velocity: 0,
    crossing: null,
    swing: 0,
    fishing: null,
    seed: '',
    mode: 'walk',
    tab: '地面',
    sub: '客厅',
    theme: themes[0].name,
    pick: 'grass',
    rot: 0,
    target: null,
    range: false,
    plantFrom: null,
    plantTo: null,
    plantCount: null,
    linking: false,
    trackFrom: null,
    coaster: null,
    pan: { x: s.player.x, z: s.player.z },
    undo: 0,
    ...islandTime(s),
    weather: initWeather.id,
    weatherName: initWeather.name,
    weatherTip: initWeather.tip,
    lifted: null,
    inside: s.inside,
    upstairs: !!s.upstairs,
    hasLoft: !!s.loft,
    sound: s.sound,
    zoom: s.zoom,
    chase: !!s.chase,
    camYaw: s.player.angle || 0,
    camPitch: 0,
    camera: null,
    viewportAspect: 16 / 9,
    selfieFriends: [],
    shutterTick: 0,
    albumCount: loadAlbum().length,
    tick: 0,
    pos: cell(s.player),
    shake: null,
    impact: null,
    activity: null,
    transition: null,
    go: null,
    flash: '',
    display: null,
    bin: null,
    cookPot: [],
    surface: null,
    heart: null,
    gentle: false,
    partyTab: '茶席',
    partyRef: null,
    partyGuests: [],
    party: null,
    partyPick: null,
    partyPour: null,
    partyPops: [],
    partyMarks: [],
    visitorCount: 0,
    visitorTarget: 0,
    visitorMax: MAX_VISITORS,
    visitorTier: '静谧海湾',
    visitorPhase: 'idle',
    visitorQuietLeft: 0,
    facilityCount: 0,
    uniqueFacilities: 0,
    visitorRevision: 1,
    visitorChat: null,
    visitorTags: [],
  })
  const journal = createJournal(s, () => {
    save(true)
    sound(2)
  })
  function openJournal(tab = '目标', craftTab) {
    ui.journalTab = tab
    if (craftTab) ui.craftTab = craftTab
    else if (tab === '手作') ui.craftTab = '全部'
    panel('journal')
  }
  function freeHousing() {
    s.journal.free = !s.journal.free
    save(true)
    sound()
  }
  const keys = new Set(),
    stick = { x: 0, z: 0 },
    history = [],
    rides = new Map()
  let buildStart = null
  let trams = tramNetwork(s.island)
  let tramsBeforeBuild = null
  // Rebuild the extra station tiles from the tracks and free land on each
  // edit. A platform never changes rail connectivity or the saved items.
  const platforms = new Map()
  function platformFor(stop, mask, moving = null) {
    const a = s.island
    for (const side of platformSides(mask)) {
      const x = stop.x + side.x, z = stop.z + side.z
      if (!inside(a, x, z) || levelAt(a, x, z) !== levelAt(a, stop.x, stop.z)) continue
      if (ground(a, x, z) === 'water' || atHome(s, x, z) || dist(entry(s), { x, z }) === 0 || itemAt(a, x, z)) continue
      const other = platforms.get(key(x, z))
      if (other && (!moving || other.x !== moving.x || other.z !== moving.z)) continue
      if (platformClear(trams.nodes, stop, side)) return side
      side.narrow = true
      if (platformClear(trams.nodes, stop, side)) return side
    }
    return null
  }
  function updatePlatforms() {
    platforms.clear()
    if (!trams.stops) return
    for (const node of trams.nodes.values()) {
      if (!node.stop) continue
      const side = platformFor(node, node.mask)
      node.platform = side
      if (side) platforms.set(key(node.x + side.x, node.z + side.z), node)
    }
  }
  updatePlatforms()
  let pianoIdx = 0,
    bookIdx = 0,
    globeIdx = 0,
    gumballIdx = 0
  const insects = spawnInsects(s),
    animals = spawnAnimals(s),
    visitors = []
  const visitorCycle = createVisitorCycle()
  const facilityGrace = new Map()
  const rideBoardedAt = new Map()
  let knownFacilityKeys = new Set(
    Object.entries(s.island?.items || {})
      .filter(([, o]) => o && isFacility(o))
      .map(([k]) => k),
  )
  let visitorsBeforeBuild = 0
  let visitorTargetBeforeBuild = 0
  let facilitiesBeforeBuild = new Set()
  let route = [],
    arrival = null,
    visit = null,
    focusVisitor = null,
    walking = false,
    dirty = false,
    elapsed = 0,
    saveTime = 0,
    wait = 0,
    toastUntil = 0,
    lastGrowth = 0,
    lastHint = 0,
    stroke = false,
    strokeLevel = null,
    stairPush = 0,
    stairRest = 1,
    stairArmed = true,
    stairTold = false,
    stairAt = -Infinity,
    actHeld = false,
    sown = false,
    tending = '',
    run = null,
    eraseDone = new Set(),
    tuneTimer = 0,
    lastTune = 0,
    lastPlantSound = 0,
    lastSowSound = 0,
    airWallPush = 0,
    lastAirWallNote = -Infinity
  const sound = (n = 0) => {
    if (s.sound) chime(n)
  }
  function note(text, seconds = 2.45) {
    ui.toast = text
    toastUntil = performance.now() + seconds * 1000
  }
  const coaster = coasterBuilder(s, ui, { note, sound, snapshot, change })
  let coasterCount = 0
  function save(force = false) {
    if (!dirty && !force) return
    try {
      const destination = storage || window.localStorage
      const player = ui.air
        ? { ...s.player, ...ui.air.safe }
        : ui.activity
          ? { ...s.player, ...ui.activity.exit }
          : s.player
      destination.setItem(SAVE, JSON.stringify({ ...s, player }))
      dirty = false
    } catch {
      note('浏览器无法保存，请检查本地存储空间')
    }
  }
  function stampNewFacilityGrace(baselineKeys = knownFacilityKeys) {
    const currentKeys = new Set()
    for (const [k, o] of Object.entries(s.island?.items || {})) {
      if (!o || !isFacility(o)) continue
      currentKeys.add(k)
      if (!baselineKeys.has(k)) {
        facilityGrace.set(k, elapsed + FACILITY_GRACE_SECONDS)
        rideBoardedAt.delete(k)
      }
    }
    for (const k of facilityGrace.keys()) {
      if (!currentKeys.has(k)) facilityGrace.delete(k)
    }
    for (const k of rideBoardedAt.keys()) {
      if (!currentKeys.has(k)) rideBoardedAt.delete(k)
    }
    knownFacilityKeys = currentKeys
  }
  function syncVisitorUiState() {
    const live = visitors.filter((v) => v.state !== 'leaving').length
    const status = visitorCycleStatus(visitors, s, visitorCycle)
    ui.visitorCount = live
    ui.visitorPhase = status.phase
    ui.visitorQuietLeft = status.quietLeft
    return { live, status }
  }
  function refreshVisitors(initial = false, announce = false, { wake = false } = {}) {
    const res = syncVisitors(visitors, s, { initial, gradual: !initial, cycle: visitorCycle, wake })
    const { live } = syncVisitorUiState()
    ui.visitorTarget = res.attraction.targetCount
    ui.visitorTier = res.attraction.tier
    ui.facilityCount = res.attraction.facilityCount
    ui.uniqueFacilities = res.attraction.uniqueFacilities
    ui.visitorRevision++
    journal.noteVisitorPeak(live)
    if (announce && res.added.length) {
      const namesList =
        res.added
          .slice(0, 3)
          .map((v) => '「' + v.name + '」')
          .join('') + (res.added.length > 3 ? `等 ${res.added.length} 位访客` : '')
      note(`${namesList}慕名来到海风游乐场游玩啦！当前访客 ${live} 位`, 3.4)
      sound(2)
    }
    return res
  }
  refreshVisitors(true, false)
  function change(floor = true) {
    dirty = true
    if (!s.inside) updatePlatforms()
    ui.revision++
    if (floor) {
      ui.groundRevision++
      ui.mapRevision++
      if (!s.inside && ui.mode !== 'build') journal.replenish()
    }
    if (!s.inside) {
      if (ui.mode === 'build') {
        const attr = islandAttraction(s)
        ui.visitorTarget = attr.targetCount
        ui.visitorTier = attr.tier
        ui.facilityCount = attr.facilityCount
        ui.uniqueFacilities = attr.uniqueFacilities
      } else {
        stampNewFacilityGrace()
        refreshVisitors(false, false)
      }
    }
  }
  function clearRoute() {
    route = []
    arrival = null
    visit = null
    focusVisitor = null
    ui.go = null
    ui.gentle = false
  }
  function finishJump() {
    if (!ui.air) return
    if (!walkable(s, round(s.player.x), round(s.player.z))) Object.assign(s.player, ui.air.safe)
    ui.pos = cell(s.player)
    ui.air = null
    ui.landing = 1
    dirty = true
  }
  function movementInput() {
    const dx =
      Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft')) +
      stick.x
    const dz =
      Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')) + stick.z
    return { dx, dz }
  }
  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  // The chase camera owns its heading: dragging only turns the view, and the
  // character moves relative to what the player is looking at.
  function resetCamera() {
    ui.camYaw = s.player.angle || 0
    ui.camPitch = 0
  }
  // The camera looks along (sin yaw, cos yaw), so its screen right is
  // (-cos yaw, sin yaw) in world space.
  function chaseMove(dx, dz) {
    const yaw = ui.camYaw || 0,
      c = Math.cos(yaw),
      sin = Math.sin(yaw)
    return { x: -dx * c - dz * sin, z: dx * sin - dz * c }
  }
  function look(dx, dy) {
    if (!ui.chase || s.inside || ui.mode !== 'walk' || ui.crossing || ui.panel) return false
    ui.camYaw = wrapAngle((ui.camYaw || 0) - dx * 0.0055)
    ui.camPitch = clamp((ui.camPitch || 0) + dy * 0.0032, -0.16, 0.34)
    return true
  }
  function jump() {
    if (ui.party?.phase === 'result' || ui.mode !== 'walk' || ui.air || ui.panel || ui.crossing || ui.fishing) return false
    if (ui.activity) {
      leaveActivity()
      return true
    }
    clearRoute()
    ui.swing = 0
    ui.shake = null
    const { x, z } = s.player
    const a = areaOf(s),
      y = elevation(a, x, z)
    let { dx, dz } = movementInput()
    if (ui.chase && !s.inside) {
      const move = chaseMove(dx, dz)
      dx = move.x
      dz = move.z
    }
    const len = Math.max(1, Math.hypot(dx, dz))
    const step = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.75 : 5.35
    // Commit to the take-off direction. Only give extra clearance for an
    // obstacle actually in the first step, never for a standing hop.
    const cx = round(x + dx / len),
      cz = round(z + dz / len)
    const rise = levelAt(a, cx, cz) - levelAt(a, x, z)
    const hurdle = ['fence', 'rails', 'stonewall', 'hedge', 'stump'].includes(itemAt(a, cx, cz)?.id)
    const climb = rise === 2 && walkable(s, cx, cz)
    const height = climb ? 1.375 : hurdle ? 1.04 : rise === 1 ? 0.77 : 0.625
    const duration = climb ? 0.47 : hurdle ? 0.46 : 0.4
    ui.air = {
      y,
      speed: (4 * height) / duration,
      gravity: (8 * height) / (duration * duration),
      vx: (dx * step) / len,
      vz: (dz * step) / len,
      safe: { x, z },
      age: 0,
    }
    ui.landing = 0
    sound()
    return true
  }
  function resetMove() {
    finishJump()
    ui.landing = 0
    keys.clear()
    actHeld = false
    stick.x = stick.z = 0
    ui.moving = false
    ui.velocity = 0
    ui.impact = null
    clearRoute()
  }
  function toggleView() {
    if (ui.crossing || ui.party || ui.camera) return false
    if (ui.mode === 'build') {
      note('建造时请使用俯瞰视角')
      return false
    }
    if (s.inside) {
      note('出门后可以使用追尾视角')
      return false
    }
    ui.chase = !ui.chase
    s.chase = ui.chase
    if (ui.chase) resetCamera()
    ui.tick++
    save(true)
    sound()
    const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
    note(
      ui.chase
        ? touch
          ? '追尾视角 · 摇杆移动 · 拖动屏幕转视角'
          : '追尾视角 · WASD 移动 · 拖动鼠标转视角'
        : '已切换回俯瞰视角',
    )
    return true
  }
  let selfieSig = ''
  function syncSelfieFriends() {
    const next =
      ui.camera?.lens === 'front' && !s.inside
        ? visitors
            .filter((v) => v.state === 'photo')
            .map((v) => ({ id: v.id, name: v.name, ready: !!v.photoReady }))
        : []
    const sig = next.map((x) => `${x.id}:${x.ready ? 1 : 0}`).join(',')
    if (sig !== selfieSig) {
      selfieSig = sig
      ui.selfieFriends = next
    }
  }
  function currentSelfieContext() {
    if (!ui.camera || ui.camera.lens !== 'front' || s.inside || ui.mode !== 'walk' || ui.party || ui.crossing) {
      return null
    }
    const actObj = ui.activity ? activityItem() : null
    const actPose = actObj ? activityPose(ui.activity, actObj) : null
    const groundY = elevation(s.island, s.player.x, s.player.z)
    const actLift = actPose && actObj ? Math.max(0, elevation(s.island, actObj.x, actObj.z) + actPose.y - groundY) : 0
    const surfaceY = (x, z) => elevation(s.island, x, z)
    const pose = computePhotoCameraPose(
      ui.camera,
      { x: s.player.x, z: s.player.z, groundY, actLift },
      { inside: false, surfaceY, aspect: ui.viewportAspect || 16 / 9 },
    )
    return { pose }
  }
  function openCamera(lens = 'rear') {
    if (ui.crossing || ui.party || ui.mode !== 'walk') {
      if (ui.party) note('茶话会结束后再慢慢拍照吧')
      return false
    }
    ui.visitorChat = null
    panel()
    ui.seed = ''
    ui.fishing = null
    const yaw = lens === 'rear' && ui.chase && !s.inside ? ui.camYaw : undefined
    ui.camera = createCameraState(s.player, s.inside, { lens, yaw })
    syncSelfieFriends()
    sound(1)
    return true
  }
  function closeCamera() {
    if (!ui.camera) return false
    ui.camera = null
    releaseSelfieVisitors(visitors)
    syncSelfieFriends()
    keys.clear()
    if (ui.chase) resetCamera()
    ui.tick++
    sound()
    return true
  }
  function setCameraLens(lens) {
    if (!ui.camera || !setCameraLensState(ui.camera, lens, s.inside)) return false
    if (lens === 'front' && !ui.activity) s.player.angle = ui.camera.yaw
    if (lens !== 'front') releaseSelfieVisitors(visitors)
    syncSelfieFriends()
    sound(1)
    note(lens === 'front' ? '已切换为前置自拍 · 镜头里的访客会凑过来合影' : '已切换为后置镜头')
    return true
  }
  function toggleCameraLens() {
    if (!ui.camera) return false
    return setCameraLens(ui.camera.lens === 'rear' ? 'front' : 'rear')
  }
  function onPhotoCaptured() {
    if (ui.camera?.lens === 'front' && !s.inside) {
      const companions = celebrateSelfieSnap(visitors)
      syncSelfieFriends()
      return companions
    }
    return []
  }
  function orbitCamera(dx, dy) {
    if (!ui.camera) return false
    orbitCameraState(ui.camera, dx, dy, s.inside)
    return true
  }
  function zoomCamera(delta) {
    if (!ui.camera) return false
    zoomCameraState(ui.camera, delta, s.inside)
    return true
  }
  function panCamera(dx, dz, dy = 0) {
    if (!ui.camera) return false
    panCameraState(ui.camera, dx, dz, dy)
    return true
  }
  function setCameraPreset(id) {
    if (!ui.camera || !applyCameraPreset(ui.camera, id, s.inside)) return false
    sound()
    return true
  }
  function resetCameraShot() {
    if (!ui.camera) return false
    const fresh = createCameraState(s.player, s.inside, { lens: ui.camera.lens })
    Object.assign(ui.camera, {
      yaw: fresh.yaw,
      pitch: fresh.pitch,
      distance: fresh.distance,
      fov: fresh.fov,
      height: fresh.height,
      offsetX: 0,
      offsetZ: 0,
      preset: fresh.preset,
    })
    sound()
    return true
  }
  function shutterSound() {
    if (s.sound) shutter()
  }
  function wearOutfit(outfit) {
    if (!outfit || !s.look) return false
    Object.assign(s.look, outfit)
    ui.avatarRevision++
    dirty = true
    save(true)
    sound(1)
    return true
  }
  function panel(name = '') {
    if (name && ui.crossing) return
    if (name && ui.party) return
    if (name && ui.visitorChat) ui.visitorChat = null
    if (name && ui.fishing) ui.fishing = null
    if (name && ui.camera && name !== 'album' && name !== 'weather') {
      ui.camera = null
      releaseSelfieVisitors(visitors)
      syncSelfieFriends()
    }
    if (name && ui.activity && name !== 'album' && name !== 'weather') leaveActivity(true, null, true)
    resetMove()
    ui.panel = name
    ui.toast = ''
    if (name) sound()
  }
  // The announcement opens by itself once per entry. It is noted in the save
  // the moment it shows, so it follows the account and never comes back.
  function announce(version) {
    if (ui.panel || ui.party || ui.mode !== 'walk' || !unread(s, version)) return false
    markRead(s, version)
    resetMove()
    ui.panel = 'news'
    save(true)
    return true
  }
  function tool(id) {
    if (ui.party || ui.mode === 'build' || ui.panel || ui.crossing) return
    if (ui.activity) leaveActivity(true, null, false)
    ui.seed = ''
    ui.fishing = null
    tending = ''
    clearRoute()
    if (ui.tool !== id) {
      ui.swing = 0
      ui.impact = null
    }
    ui.tool = id
    sound()
    const t = tools.find((t) => t.id === id)
    note(t.name + ' · ' + t.tip, 2)
  }
  function seed(id) {
    if (ui.party) return
    if (ui.activity) leaveActivity(true, null, false)
    panel()
    ui.tool = 'hand'
    ui.seed = id
    sown = false
    sound()
    note('选择脚边的泥土或黑土种下' + plants[id])
  }
  // Every seedling, whether from the bag or the build tray, starts here.
  function plantSeedling(id, x, z, rot = 0) {
    const a = areaOf(s)
    return put(a, id, x, z, rot, sprout(id, ground(a, x, z), ui.season))
  }
  // Holding the action key sows the cell ahead as the player walks, so a row
  // takes one gesture instead of one press per sprout. Seedlings can be walked
  // through, so the player keeps moving while the row fills in front.
  function sow() {
    const a = areaOf(s),
      p = s.player,
      f = front(ui.moving ? s.player.angle : aimYaw())
    if (Math.abs(levelAt(a, f.x, f.z) - levelAt(a, p.x, p.z)) > 1 || canBuild(s, ui.seed, f.x, f.z)) return false
    plantSeedling(ui.seed, f.x, f.z)
    impact('shovel', f)
    journal.record('plant')
    ui.swing = 1
    if (performance.now() - lastSowSound > 90) {
      lastSowSound = performance.now()
      sound(1)
    }
    change()
    return true
  }
  const ripe = (o) => isCrop(o) && !o.ready
  // Pick one ripe crop. Those that bear again stay in the ground.
  function harvest(o) {
    const a = areaOf(s),
      name = namesFor(o),
      n = yieldOf(o)
    const learned = journal.harvested(o.id)
    reward(name, n)
    const again = regrow(o, ground(a, o.x, o.z), ui.season)
    if (learned.length) note(name + '  +' + n + ' · 学会了' + learned.map(recipeName).join('、') + '！', 3.6)
    else if (again) note(name + '  +' + n + '，过一会儿还会再结果')
    if (!again) delete a.items[key(o.x, o.z)]
    change()
  }
  function pour(o) {
    if (!water(o)) return false
    mature(s)
    change(false)
    return true
  }
  // The same gesture as sowing: after picking or watering one crop, keep the
  // action key down and walk along the row to do the rest.
  function tend() {
    const a = areaOf(s),
      p = s.player,
      spots = [front(ui.moving ? s.player.angle : aimYaw()), cell(p)]
    for (const { x, z } of spots) {
      const o = itemAt(a, x, z)
      if (!isCrop(o) || Math.abs(levelAt(a, x, z) - levelAt(a, p.x, p.z)) > 1) continue
      if (tending === 'pick' ? o.ready : !o.ready || o.wet) continue
      if (tending === 'pick') harvest(o)
      else if (!pour(o)) continue
      else if (performance.now() - lastSowSound > 90) {
        lastSowSound = performance.now()
        sound(1)
      }
      impact(tending === 'pick' ? 'shovel' : 'can', o)
      ui.swing = 1
      return true
    }
    return false
  }
  function reward(name, n = 1, perfect = false) {
    s.bag[name] = (s.bag[name] || 0) + n
    const find = journal.discover(name, perfect)
    note(find || name + '  +' + n, find ? 3.1 : 2.45)
    dirty = true
    sound(2)
    ui.flash = name
    setTimeout(() => {
      if (ui.flash === name) ui.flash = ''
    }, 1050)
  }
  function turnTo(p) {
    if (dist(s.player, p) > 0.01) s.player.angle = Math.atan2(p.x - s.player.x, p.z - s.player.z)
  }
  function teleport(p) {
    const t = nearestSpace(s, p)
    if (!t) return
    resetMove()
    ui.transition = null
    ui.visitorChat = null
    Object.assign(s.player, t, { angle: 0 })
    resetCamera()
    ui.pan = { ...t }
    ui.pos = { ...t }
    ui.fishing = null
    dirty = true
    ui.tick++
  }
  function changeFloor() {
    if (ui.party) return false
    if (ui.activity) leaveActivity(true, null, true)
    panel()
    ui.upstairs = s.upstairs = !s.upstairs
    ui.swing = 0
    teleport(stairLanding(s))
    const step = stairAscent(stairPose(areaOf(s)))
    s.player.angle = Math.atan2(-step.x, -step.z)
    change()
    hint()
    note(s.upstairs ? '来到二楼 · 可以单独装修' : '回到一楼')
    sound(2)
    save(true)
    stairAt = performance.now()
    return true
  }
  // A second switch right after the first is a double tap, not a decision.
  // Walking has its own hold and release rule in the tick instead.
  function stairs() {
    if (ui.party || !s.inside || !s.loft || ui.mode === 'build' || ui.crossing) return false
    if (performance.now() - stairAt < 600) return false
    return changeFloor()
  }
  function door() {
    if (ui.party) return false
    if (ui.activity) leaveActivity(true, null, true)
    panel()
    ui.upstairs = s.upstairs = false
    s.inside = !s.inside
    ui.inside = s.inside
    ui.seed = ''
    ui.tool = 'hand'
    ui.fishing = null
    teleport(entry(s))
    if (s.inside) s.player.angle = Math.PI
    change()
    note(s.inside ? '欢迎回家 · 选择装修布置房间' : '回到户外')
    sound(2)
    save()
  }
  function crossDoor() {
    if (ui.party || ui.crossing || ui.mode === 'build') return
    if (ui.activity) leaveActivity(true, null, true)
    panel()
    ui.seed = ''
    ui.tool = 'hand'
    ui.fishing = null
    ui.swing = 0
    const p = s.player
    p.angle = s.inside ? 0 : Math.PI
    ui.crossing = { elapsed: 0, start: { x: p.x, z: p.z }, switched: false }
    sound(1)
  }
  function travel(p) {
    if (ui.party) return false
    if (ui.activity) leaveActivity(true, null, true)
    panel()
    if (ui.mode === 'build') {
      ui.pan = { ...p }
      ui.target = cell(p)
      return
    }
    if (s.inside) {
      ui.upstairs = s.upstairs = false
      s.inside = ui.inside = false
      change()
    }
    teleport(p)
    sound(1)
    save()
  }
  function setStyle(id) {
    if (!Object.hasOwn(houseStyles, id) || s.house.style === id) return
    s.house.style = id
    change(false)
    save(true)
    sound()
    note('已换上' + houseStyles[id] + '外观')
  }
  function expand() {
    const cost = housingCosts[s.house.level]
    if (!cost || (!s.journal.free && !journal.spend(cost))) return false
    if (extend(s)) {
      ui.hasLoft = !!s.loft
      ui.pos = cell(s.player)
      ui.tick++
      history.length = 0
      ui.undo = 0
      change()
      save()
      sound(2)
      note('扩建完成 · ' + rooms[s.house.level].name)
      return true
    }
  }
  function setSpace(id) {
    if (ui.mode === 'build' || ui.party || ui.activity || ui.crossing) return false
    if (!spaces.some((t) => t.id === id) || !applySpace(s, id)) return false
    ui.target = null
    if (s.inside) teleport(s.player)
    ui.pos = cell(s.player)
    ui.tick++
    history.length = 0
    ui.undo = 0
    change()
    save(true)
    sound(2)
    const plan = housePlan(s.house.level, s.house.space)
    const label = spaces.find((t) => t.id === s.house.space).name
    note(
      `套内面积已切换为${label} · ${plan.w} × ${plan.h} 格` +
        (plan.loft ? ` · 二楼 ${plan.loft.w} × ${plan.loft.h} 格` : ''),
    )
    return true
  }
  // In chase view tools aim along the camera, so the player can look at a
  // target and act without walking sideways to change their facing first.
  function aimYaw() {
    return ui.chase && !s.inside && ui.mode === 'walk' ? ui.camYaw || 0 : s.player.angle
  }
  function front(angle = s.player.angle) {
    const { x, z } = s.player
    return cell({ x: x + Math.sin(angle) * 0.94, z: z + Math.cos(angle) * 0.94 })
  }
  function netTarget(p) {
    if (s.inside) return null
    const reach = ui.nectar > 0 ? 1.25 : 1
    return insects
      .filter(
        (i) =>
          i.until <= Date.now() &&
          !i.asleep &&
          ahead(i) &&
          dist(i, s.player) < 2.41 * reach &&
          dist(i, p) < 1.46 * reach,
      )
      .sort((a, b) => dist(a, p) - dist(b, p))[0]
  }
  function stopTune() {
    if (tuneTimer) {
      clearTimeout(tuneTimer)
      tuneTimer = 0
    }
    tuneStop?.()
    tuneStop = null
  }
  function playTune(notes, beat = 0.2) {
    stopTune()
    if (!s.sound) return
    melody(notes, beat)
    tuneTimer = setTimeout(() => {
      tuneTimer = 0
    }, notes.length * beat * 1000 + 100)
  }
  function playSong() {
    if (tuneTimer) {
      clearTimeout(tuneTimer)
      tuneTimer = 0
      tuneStop?.()
      tuneStop = null
      return false
    }
    melody(MUSIC_SONG, 0.2)
    tuneTimer = setTimeout(() => {
      tuneTimer = 0
    }, MUSIC_SONG.length * 200 + 100)
    return true
  }
  const rideKey = (area, o) => area + ':' + o.x + ',' + o.z
  function activityItem() {
    const act = ui.activity
    if (!act) return null
    const o = s[act.area]?.items?.[key(act.x, act.z)]
    return o && o.id === act.id ? o : null
  }
  function advanceActivity(o, dt) {
    const act = ui.activity
    stepActivityPhase(act, dt)
    if (act.kind === 'coaster') {
      const pos = cell(act.car)
      if (pos.x !== ui.pos.x || pos.z !== ui.pos.z) ui.pos = pos
    } else rides.set(rideKey(act.area, o), act.phase)
    const pose = activityPose(act, o)
    if (pose) Object.assign(s.player, { x: pose.x, z: pose.z, angle: pose.angle })
    return pose
  }
  // Stay beside the sign until the car arrives. Skipping advances this one
  // line to the stop, with the same boarding animation and departure time.
  function syncPassenger(skip = false) {
    const act = ui.activity
    const stop = trams.byStop.get(key(act.x, act.z))
    if (!stop) return leaveActivity(true, null, true)
    const { line, index } = stop
    const car = line.car
    if (act.waiting) {
      if (skip) arrive(line, index)
      if (car.at !== index) return
      car.time = Math.min(car.time, -1.4)
      act.waiting = false
      act.age = 0
      act.car = car
      sound(2)
      hint()
    }
    if (act.at === -1 && car.at >= 0) sound(1)
    act.at = car.at
    act.next = car.next
    // Save and dismount beside the moving car, never back at the origin.
    // On a narrow bridge the current rail itself is always safe to stand on.
    const c = cell(car)
    if (act.tile === key(c.x, c.z)) return
    act.tile = key(c.x, c.z)
    ui.pos = c
    const dx = Math.abs(Math.cos(car.angle)) > 0.7 ? 1 : 0
    const dz = 1 - dx
    const sides = [{ x: c.x + dx, z: c.z + dz }, { x: c.x - dx, z: c.z - dz }]
    const exits = sides.filter(({ x, z }) =>
      !isTrack(s.island.items[key(x, z)]) && walkable(s, x, z) &&
      levelAt(s.island, x, z) === levelAt(s.island, c.x, c.z),
    )
    // Leave the corner with the post free if the platform is the only exit.
    act.exit = exits.find(({ x, z }) => !platforms.has(key(x, z))) || exits[0] || c
    const side = platforms.get(key(act.exit.x, act.exit.z))?.platform
    if (side) {
      act.exit.x -= 0.16 * (side.x || -1)
      act.exit.z -= 0.16 * (side.z || -1)
    }
    dirty = true
  }
  function enterActivity(o) {
    const course = o.id === 'coasterStation' && coaster.routes.get(o.station)
    if (o.id === 'coasterStation' && !course) {
      note('轨道未闭环，无法乘坐')
      return false
    }
    const stop = o.id === 'tramStop' && trams.byStop.get(key(o.x, o.z))
    if (o.id === 'tramStop' && !stop) {
      note('这座车站还没通车，去「建造 → 电车」用同层轨道连通两站吧')
      return false
    }
    const area = areaKey(s)
    const a = areaOf(s)
    const cur = cell(s.player)
    const exit = walkable(s, cur.x, cur.z)
      ? { x: s.player.x, z: s.player.z }
      : nearestSpace(s, center(o)) || { x: s.player.x, z: s.player.z }
    // Capture live visual position if interrupting an in-flight dismount/walk transition.
    const toY = elevation(a, s.player.x, s.player.z)
    const liveTr = ui.transition ? transitionPose(ui.transition, { x: s.player.x, y: toY, z: s.player.z, angle: s.player.angle }) : null
    const objGround = elevation(a, o.x, o.z)
    const fromX = liveTr ? liveTr.x : s.player.x
    const fromZ = liveTr ? liveTr.z : s.player.z
    const fromY = (liveTr ? liveTr.y : toY) - objGround
    const fromAngle = liveTr ? liveTr.angle : s.player.angle
    const startPhase = o.id === 'trampoline' ? 0 : rides.get(rideKey(area, o)) || 0
    const seatIndex = pickSeatIndex(o, s.player, startPhase)
    if (area === 'island') evictVisitorsForPlayer(visitors, s, o, seatIndex)
    clearRoute()
    ui.transition = null
    ui.fishing = null
    ui.swing = 0
    ui.air = null
    const kind = course ? 'coaster' : stop ? 'tram' : RIDE_META[o.id]?.kind || SEAT_SPECS[o.id]?.kind || 'sit'
    const cfg = transitionConfig(o.id)
    ui.activity = {
      kind,
      ...(course && { course: markRaw(course), car: course.points[0], speed: 0, laps: 0, dwell: 0.45 }),
      ...(stop && { waiting: true, line: stop.line.number, loop: stop.line.loop, station: stop.index }),
      area,
      x: o.x,
      z: o.z,
      id: o.id,
      rot: o.rot || 0,
      seatIndex,
      age: 0,
      phase: course ? 0 : startPhase,
      boost: 0,
      exit,
      mountDuration: cfg.mountDuration,
      mount: {
        fromX,
        fromY,
        fromZ,
        fromAngle,
        elapsed: 0,
        duration: cfg.mountDuration,
        arc: cfg.mountArc,
      },
    }
    if (stop) {
      ui.toast = ''
      syncPassenger()
      hint()
      return true
    }
    const pose = activityPose(ui.activity, o)
    if (pose) Object.assign(s.player, { x: pose.x, z: pose.z, angle: pose.angle })
    if (o.id === 'carousel') playTune(MELODIES.carousel, 0.19)
    else if (o.id === 'teacupRide') playTune(MELODIES.teacup, 0.16)
    else sound(1)
    if (course) ui.toast = ''
    else note(RIDE_META[o.id]?.note || SEAT_SPECS[o.id]?.note || '坐下来歇了会儿', 3)
    dirty = true
    hint()
    return true
  }
  function leaveActivity(silent = false, customExit = null, immediate = false) {
    const act = ui.activity
    if (!act) return false
    const actObj = activityItem()
    const a = areaOf(s)
    // Return to the station before playing the short dismount, even when
    // interrupted high above the ground on the far side of the circuit.
    if (act.kind === 'coaster') {
      act.car = act.course.points[0]
      ui.tick++
    }
    const curPose = actObj ? activityPose(act, actObj) : null
    const fromElev = actObj && curPose ? elevation(a, actObj.x, actObj.z) + curPose.y : elevation(a, s.player.x, s.player.z)
    ui.activity = null
    if (act.id === 'carousel' || act.id === 'teacupRide') stopTune()
    const dest =
      customExit && walkable(s, round(customExit.x), round(customExit.z))
        ? customExit
        : walkable(s, round(act.exit.x), round(act.exit.z))
          ? act.exit
          : nearestSpace(s, center({ id: act.id, x: act.x, z: act.z, rot: act.rot })) || act.exit
    s.player.x = dest.x
    s.player.z = dest.z
    if (!immediate && curPose) {
      const cfg = transitionConfig(act.id)
      const moved = Math.hypot(dest.x - curPose.x, dest.z - curPose.z)
      const exitAngle = moved > 0.08 ? Math.atan2(dest.x - curPose.x, dest.z - curPose.z) : curPose.angle
      s.player.angle = exitAngle
      const isSlideLanding = act.id === 'slide' && curPose.done
      ui.transition = {
        kind: 'dismount',
        tramLine: act.line,
        rideCenter: isFacility(actObj) ? center(actObj) : null,
        pose: curPose.pose || 'sit',
        fromX: curPose.x,
        fromY: fromElev,
        fromZ: curPose.z,
        fromAngle: curPose.angle,
        fromPitch: curPose.pitch || 0,
        fromRoll: curPose.roll || 0,
        fromSwingTheta: curPose.swingTheta || 0,
        fromAirFrac: curPose.airFrac ?? 0.5,
        fromPoseBlend: curPose.poseBlend ?? 1,
        fromRideBlend: curPose.rideBlend,
        fromCamLift: curPose.camLift || 0,
        toX: dest.x,
        toZ: dest.z,
        toAngle: exitAngle,
        arc: isSlideLanding ? 0.05 : cfg.dismountArc,
        elapsed: 0,
        duration: isSlideLanding ? 0.18 : cfg.dismountDuration,
      }
    } else if (immediate) {
      ui.transition = null
    }
    ui.pos = cell(s.player)
    ui.moving = false
    ui.velocity = 0
    dirty = true
    if (!silent) {
      if (SEAT_SPECS[act.id]?.exitNote) {
        note(SEAT_SPECS[act.id].exitNote)
        sound(1)
      } else sound()
    }
    hint()
    return true
  }
  function boostActivity() {
    const act = ui.activity
    if (!act) return false
    if (act.kind === 'slide') return false
    if (!isBoostableActivity(act)) return leaveActivity()
    act.boost = 1
    if (act.id === 'carousel') playTune(MELODIES.carnival, 0.12)
    else sound(2)
    note(RIDE_META[act.id]?.boostNote || '轻轻摇晃起来～')
    return true
  }
  function ahead(p, angle = aimYaw()) {
    const { x, z } = s.player
    return (p.x - x) * Math.sin(angle) + (p.z - z) * Math.cos(angle) >= -0.02
  }
  const animalPoint = (a) => ({ kind: 'animal', animal: a, x: a.x, z: a.z })
  const visitorPoint = (v) => ({ kind: 'visitor', visitor: v, x: v.x, z: v.z })
  // The food in the bag this animal would eat right now, cheapest first.
  function foodFor(a) {
    if (!a || Date.now() - a.fed < FULL) return ''
    const kind = animalKinds[a.kind]
    const have = kind.food.filter((name) => s.bag[name] > 0)
    if (kind.fish) for (const name of Object.keys(s.bag)) if (isFish(name)) have.push(name)
    return have.sort((x, y) => price(x) - price(y))[0] || ''
  }
  function handShell(x, z) {
    if (s.inside || ui.tool !== 'hand' || ui.seed || ground(s.island, x, z) !== 'sand') return
    return journal.shellAt(x, z)
  }
  function target() {
    const a = areaOf(s),
      player = s.player,
      angle = aimYaw(),
      f = front(angle),
      t = ui.tool
    if (s.inside && s.loft && dist(player, stairLanding(s)) < 1.55) return { kind: 'stairs', ...stairLanding(s) }
    if (t === 'hand' && !ui.seed && !s.inside && focusVisitor && Date.now() < focusVisitor.until) {
      const fv = visitors.find((v) => v.id === focusVisitor.id && v.state !== 'leaving')
      if (fv && dist(fv, player) <= 3.0) return visitorPoint(fv)
      focusVisitor = null
    }
    if (!s.upstairs && dist(player, entry(s)) < ((t === 'hand' && !ui.seed) || s.inside ? 1.61 : 0.68))
      return { kind: 'door', ...entry(s) }
    // Only an animal or visitor right underfoot comes before plants and furniture;
    // one nearby is used when nothing else is in reach so it never blocks work.
    const near = t === 'hand' && !ui.seed && !s.inside ? nearestAnimal(animals, player, 1.9) : null
    const nearV = t === 'hand' && !ui.seed && !s.inside ? nearestVisitor(visitors, player, 2.0) : null
    if (near && nearV && dist(nearV, player) < 0.9 && dist(nearV, player) < dist(near, player))
      return visitorPoint(nearV)
    if (near && dist(near, player) < 0.9) return animalPoint(near)
    if (nearV && dist(nearV, player) < 0.9) return visitorPoint(nearV)
    if (t === 'net') return netTarget(f) || f
    if (s.inside && t !== 'hand') return f
    let best = null,
      score = Infinity
    const c = cell(player)
    for (let x = c.x - 2; x <= c.x + 2; x++)
      for (let z = c.z - 2; z <= c.z + 2; z++) {
        const p = { x, z },
          o = itemAt(a, x, z),
          d = dist(player, p)
        if (d > (t === 'rod' ? 2.41 : 1.91) || Math.abs(levelAt(a, x, z) - levelAt(a, player.x, player.z)) > 1)
          continue
        const treasure = t === 'shovel' && !s.inside && journal.spotAt(x, z)
        if ((ui.seed || t !== 'hand') && !ahead(p, angle)) continue
        const feature = t === 'hand' && (canUseFurniture(o) || (!o && handShell(x, z)))
        if (s.inside && !feature) continue
        const ok = ui.seed
          ? (!o || o.id === 'hole') && d > 0.52 && canBuild(s, ui.seed, x, z) === ''
          : t === 'rod'
            ? ground(a, x, z) === 'water' && o?.id !== 'bridge'
            : t === 'hammer'
              ? o?.id === 'rocks'
              : t === 'axe'
                ? isTree(o)
                : t === 'can'
                  ? o?.ready
                  : t === 'shovel'
                    ? treasure || (x === f.x && z === f.z) || o?.id === 'stump' || o?.id === 'hole'
                    : feature || isPlant(o) || o?.id === 'mushroom' || o?.id === 'mailbox' || o?.id === 'sign'
        // Ripe crops come before growing ones, dry beds before wet ones.
        const eager = treasure ? 3 : t === 'hand' && ripe(o) ? 0.8 : t === 'can' && o?.wet ? -1.2 : 0
        const rank = d + 0.49 * dist(f, p) - eager
        if (ok && rank < score) {
          best = p
          score = rank
        }
      }
    if (best && nearV && ahead(nearV, angle)) {
      const vRank = dist(player, nearV) + 0.49 * dist(f, nearV) - 0.18
      if (vRank < score) return visitorPoint(nearV)
    }
    if (!best && t === 'hand' && !ui.seed) {
      const under = itemAt(a, c.x, c.z)
      if (isFloorMat(under?.id)) return c
    }
    if (!best) {
      if (near && nearV) return dist(nearV, player) < dist(near, player) ? visitorPoint(nearV) : animalPoint(near)
      if (nearV) return visitorPoint(nearV)
      if (near) return animalPoint(near)
    }
    return best || f
  }
  function toolArea() {
    const t = ui.tool
    if (
      s.inside ||
      ui.panel ||
      ui.camera ||
      ui.mode !== 'walk' ||
      ui.air ||
      ui.activity ||
      ui.crossing ||
      ui.fishing ||
      (t === 'hand' && !ui.seed)
    )
      return null
    const p = target()
    if (p.kind) return null
    const a = s.island,
      { x, z } = cell(p),
      o = itemAt(a, x, z),
      soil = ground(a, x, z)
    if (!inside(a, x, z) && t !== 'rod') return null
    const reachable =
      Math.abs(levelAt(a, x, z) - levelAt(a, s.player.x, s.player.z)) <= 1 && dist(s.player, p) <= 2.6
    const valid = ui.seed
      ? !canBuild(s, ui.seed, x, z)
      : t === 'net'
        ? insects.includes(p)
        : t === 'rod'
          ? soil === 'water' && o?.id !== 'bridge'
          : t === 'axe'
            ? isTree(o) && !o.ready
            : t === 'hammer'
              ? o?.id === 'rocks' && !o.refill
              : t === 'can'
                ? !!o?.ready
                : !!journal.spotAt(x, z) ||
                  isPlant(o) ||
                  o?.id === 'hole' ||
                  o?.id === 'stump' ||
                  (!o &&
                    ['dirt', 'soil'].includes(soil) &&
                    !atHome(s, x, z) &&
                    dist(entry(s), p) >= 0.5)
    return {
      x: p.x,
      z: p.z,
      valid: reachable && !!valid,
      round: t === 'net' || t === 'rod',
      sea: isSea(a, x, z),
    }
  }
  function hint() {
    if (ui.visitorChat) {
      ui.action = '对话'
      return
    }
    if (ui.activity) {
      ui.action = activityActionLabel(ui.activity)
      return
    }
    let label = '互动'
    const t = ui.tool,
      p = target(),
      o = itemAt(areaOf(s), round(p.x), round(p.z))
    if (ui.seed) label = '种植'
    else if (ui.fishing) label = ui.fishing.bite ? '收竿!' : '等待'
    else if (p.kind === 'stairs') label = s.upstairs ? '下楼' : '上楼'
    else if (p.kind === 'door') label = s.inside ? '出门' : '进屋'
    else if (p.kind === 'animal') label = foodFor(p.animal) ? '喂食' : '抚摸'
    else if (p.kind === 'visitor') {
      const dk = ui.season + '-' + ui.day
      const v = p.visitor
      if (!journal.visitorGreetedToday(v.id, dk)) label = '打招呼'
      else if (isVisitorHappy(v) && !journal.visitorGiftedToday(v.id, dk)) label = '收礼物'
      else label = '对话'
    }
    else if (t === 'hand') {
      if (handShell(p.x, p.z)) label = '捡贝壳'
      else if (handmade[o?.id])
        label = {
          mill: '转动',
          juice: '汽水',
          tank: '观察',
          lighthouse: '地图',
          bubble: '吹泡泡',
          bait: '撒饵',
          nectar: '引蝶',
          fountain: '浇水',
          gacha: '扭蛋',
          chime: '摇铃',
          music: '播放',
          lantern: '开关',
        }[o.id]
      else if (isTeaTable(o?.id)) label = '茶话会'
      else if (isStove(o?.id)) label = '煮茶'
      else if (isDisplay(o)) label = '陈列'
      else if (isBin(o)) label = '回收'
      else if (o?.id === 'closet') label = '换装'
      else if (isTree(o) && !o.ready) label = '摇树'
      else if (o?.ready) label = canFeed(o) ? '施肥' : '查看'
      else if (ripe(o)) label = '收获'
      else if (isPlant(o) || o?.id === 'mushroom') label = '采摘'
      else if (o?.id === 'mailbox') label = '信箱'
      else if (o?.id === 'sign') label = '地图'
      else {
        const custom = interactionLabel(o, ui.hour, s.inside)
        if (custom) label = custom
      }
    } else if (t === 'shovel' && !s.inside && journal.spotAt(p.x, p.z)) label = '寻宝'
    else label = { rod: '抛竿', net: '挥网', axe: '砍树', hammer: '敲击', shovel: '挖掘', can: '浇水' }[t]
    if (s.inside && !s.upstairs && dist(s.player, entry(s)) < 1.61) label = '出门'
    ui.action = label
  }
  function impact(kind, p) {
    ui.impact = { kind, x: p.x, z: p.z }
  }
  // Petting always works. A hungry animal with its food in the bag eats first.
  function greet(a) {
    if (!a || dist(a, s.player) > 2.6) {
      note('再靠近一点吧')
      return
    }
    turnTo(a)
    ui.swing = 1
    wait = 0.41
    sound(1)
    const kind = animalKinds[a.kind]
    const food = foodFor(a)
    const now = Date.now()
    const fresh = now - a.greeted > GREET
    a.greeted = now
    a.joy = 1.2
    let hearts = s.journal.friends[a.id] || 0
    let became = false
    if (food) {
      journal.remove(food, 1)
      a.fed = now
    }
    if (fresh) ({ hearts, became } = journal.befriend(a.id, food ? 2 : 1))
    if (!kind.shy || hearts >= FRIEND) a.follow = Math.max(a.follow, kind.friend)
    journal.record('pet')
    ui.heart = { x: a.x, z: a.z, kind: a.kind, at: now }
    dirty = true
    if (became) {
      s.bag[kind.gift] = (s.bag[kind.gift] || 0) + 1
      note(a.name + '和你成为朋友了，送给你' + kind.gift + '！', 3.4)
      sound(2)
    } else if (food) note(a.name + '吃了' + food + '，开心极了')
    else if (fresh) note('摸了摸' + a.name + '，它蹭了蹭你')
    else note(a.name + '已经很高兴了')
  }
  function placedIslandIds() {
    return new Set(Object.values(s.island?.items || {}).map((o) => o?.id))
  }
  function tryVisitorReturnGift(v, dayKey, excludeName = '') {
    if (!isVisitorHappy(v) || journal.visitorGiftedToday(v.id, dayKey)) return null
    const picked = pickVisitorGift(v, Math.random, excludeName)
    const res = journal.receiveVisitorGift(v.id, dayKey, picked)
    if (!res.ok) return null
    v.cheer = 2.6
    v.joy = 2.6
    ui.flash = `${res.gift.name} ×${res.gift.n}`
    return res.gift
  }
  function buildVisitorChat(v, opts = {}) {
    const dayKey = ui.season + '-' + ui.day
    const aff = journal.visitorAffinity(v.id)
    const mood = Math.round(v.mood ?? 60)
    const giftedToday = journal.visitorGiftedToday(v.id, dayKey)
    return {
      id: v.id,
      name: v.name,
      title: v.title,
      look: v.look,
      status: visitorStatusText(v),
      mood,
      moodInfo: moodTier(mood),
      moodGiftTarget: VISITOR_MOOD_GIFT,
      affinity: aff.points,
      hearts: aff.hearts,
      giftHint: v.giftHint,
      greeted: journal.visitorGreetedToday(v.id, dayKey),
      giftedToday,
      giftReady: mood >= VISITOR_MOOD_GIFT && !giftedToday,
      givenToday: journal.visitorGivenToday(v.id, dayKey),
      line: opts.line || '',
      tipAwarded: opts.tipAwarded || 0,
      receivedGift: opts.receivedGift || null,
      givenReaction: opts.givenReaction || null,
      showGifts: !!opts.showGifts,
    }
  }
  function greetVisitor(v) {
    if (!v || dist(v, s.player) > 3.1) {
      note('再靠近一点和访客打招呼吧')
      return
    }
    turnTo(v)
    ui.swing = 1
    wait = 0.41
    const now = Date.now()
    v.joy = 2.0
    v.wave = 2.4
    extendVisitorStay(v, VISITOR_INTERACT_EXTEND)
    if (!v.activity && v.state !== 'leaving') {
      v.state = 'greet'
      v.timer = 3.2
      v.route = []
    }
    const dayKey = ui.season + '-' + ui.day
    const { firstToday } = journal.greetVisitor(v.id, dayKey, VISITOR_TIP)
    adjustVisitorMood(v, firstToday ? 12 : 5)
    const receivedGift = tryVisitorReturnGift(v, dayKey)
    const attr = islandAttraction(s)
    const line = visitorDialogue(v, {
      attraction: attr,
      placedIds: placedIslandIds(),
      season: ui.season,
      weatherName: ui.weatherName,
      topic: 'greet',
      returnGift: receivedGift,
    })
    ui.visitorChat = buildVisitorChat(v, {
      line,
      tipAwarded: firstToday ? VISITOR_TIP : 0,
      receivedGift,
      showGifts: false,
    })
    ui.heart = { x: v.x, z: v.z, lift: v.activity ? 0.95 : 0.48, at: now }
    ui.visitorRevision++
    dirty = true
    if (firstToday && !receivedGift) {
      ui.flash = `+${VISITOR_TIP} 柚币`
      sound(2)
    } else if (receivedGift) {
      sound(2)
    } else sound(1)
    const suffixes = []
    if (firstToday) suffixes.push(`收到纪念小费 +${VISITOR_TIP} 柚币`)
    if (receivedGift) suffixes.push(`收到好心情礼物 ${receivedGift.name} ×${receivedGift.n}`)
    note(
      suffixes.length ? `${v.name}：「${line}」（${suffixes.join(' · ')}）` : `${v.name}：「${line}」`,
      3.6,
    )
    hint()
  }
  function chatWithVisitor(id = ui.visitorChat?.id) {
    const v = visitors.find((x) => x.id === id && x.state !== 'leaving')
    if (!v) {
      ui.visitorChat = null
      return { ok: false }
    }
    if (dist(v, s.player) > 3.6) {
      ui.visitorChat = null
      note('离访客太远了，走近一点再聊吧')
      return { ok: false }
    }
    turnTo(v)
    ui.swing = 1
    wait = 0.32
    const now = Date.now()
    v.joy = 2.0
    v.wave = 2.2
    extendVisitorStay(v, VISITOR_INTERACT_EXTEND)
    if (!v.activity) {
      v.state = 'greet'
      v.timer = 3.2
      v.route = []
    }
    adjustVisitorMood(v, 8)
    const dayKey = ui.season + '-' + ui.day
    const receivedGift = tryVisitorReturnGift(v, dayKey)
    const line = visitorDialogue(v, {
      attraction: islandAttraction(s),
      placedIds: placedIslandIds(),
      season: ui.season,
      weatherName: ui.weatherName,
      topic: 'chat',
      returnGift: receivedGift,
    })
    ui.visitorChat = buildVisitorChat(v, {
      line,
      receivedGift,
      showGifts: false,
    })
    ui.heart = { x: v.x, z: v.z, lift: v.activity ? 0.95 : 0.48, at: now }
    ui.visitorRevision++
    dirty = true
    sound(receivedGift ? 2 : 1)
    if (receivedGift) {
      note(`${v.name}心情超好，送给你 ${receivedGift.name} ×${receivedGift.n}！`, 3.4)
    } else {
      note(`${v.name}：「${line}」`, 3.2)
    }
    hint()
    return { ok: true, line, mood: v.mood, receivedGift }
  }
  function visitorGiftOptions(id = ui.visitorChat?.id) {
    void ui.visitorRevision
    const v = visitors.find((x) => x.id === id)
    return Object.entries(s.bag)
      .filter(([, count]) => count > 0)
      .map(([name, count]) => ({
        name,
        count,
        liked: isFavoriteGift(v, name),
      }))
      .sort((a, b) => Number(b.liked) - Number(a.liked) || b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'))
  }
  function giveGiftToVisitor(itemName, id = ui.visitorChat?.id) {
    const v = visitors.find((x) => x.id === id && x.state !== 'leaving')
    if (!v || !itemName || !(s.bag[itemName] > 0)) return { ok: false }
    if (dist(v, s.player) > 3.6) {
      ui.visitorChat = null
      note('离访客太远了，走近一点再送礼吧')
      return { ok: false }
    }
    turnTo(v)
    ui.swing = 1
    wait = 0.36
    const dayKey = ui.season + '-' + ui.day
    const liked = isFavoriteGift(v, itemName)
    const res = journal.giveVisitorGift(v.id, dayKey, itemName, liked)
    if (!res.ok) return { ok: false }
    adjustVisitorMood(v, liked ? 32 : 18)
    v.joy = 2.6
    v.cheer = liked ? 2.8 : 2.0
    extendVisitorStay(v, VISITOR_INTERACT_EXTEND)
    if (!v.activity) {
      v.state = 'greet'
      v.timer = 3.5
      v.route = []
    }
    const receivedGift = tryVisitorReturnGift(v, dayKey, itemName)
    const line = visitorDialogue(v, {
      attraction: islandAttraction(s),
      placedIds: placedIslandIds(),
      season: ui.season,
      weatherName: ui.weatherName,
      topic: 'receiveGift',
      giftGiven: itemName,
      giftLiked: liked,
      returnGift: receivedGift,
    })
    ui.visitorChat = buildVisitorChat(v, {
      line,
      receivedGift,
      givenReaction: { item: itemName, liked },
      showGifts: false,
    })
    ui.heart = { x: v.x, z: v.z, lift: v.activity ? 0.95 : 0.56, at: Date.now() }
    ui.visitorRevision++
    dirty = true
    sound(2)
    note(
      receivedGift
        ? `送给${v.name}「${itemName}」${liked ? '（超喜欢！）' : ''} · 回赠了 ${receivedGift.name} ×${receivedGift.n}！`
        : `送给${v.name}「${itemName}」${liked ? '，对方开心极了！' : '，对方很开心！'}`,
      3.5,
    )
    hint()
    return {
      ok: true,
      liked,
      mood: v.mood,
      affinity: res.affinity,
      hearts: res.hearts,
      receivedGift,
    }
  }
  function closeVisitorChat() {
    if (!ui.visitorChat) return false
    const v = visitors.find((x) => x.id === ui.visitorChat.id)
    if (v && v.state === 'greet') v.timer = Math.min(v.timer, 0.5)
    ui.visitorChat = null
    hint()
    sound()
    return true
  }
  function visitorSummary() {
    void ui.visitorRevision
    const dayKey = ui.season + '-' + ui.day
    const attr = islandAttraction(s)
    const cycleStatus = visitorCycleStatus(visitors, s, visitorCycle)
    const list = visitors
      .filter((v) => v.state !== 'leaving')
      .map((v) => {
        const mood = Math.round(v.mood ?? 60)
        const giftedToday = journal.visitorGiftedToday(v.id, dayKey)
        const aff = journal.visitorAffinity(v.id)
        return {
          id: v.id,
          name: v.name,
          title: v.title,
          look: v.look,
          status: visitorStatusText(v),
          greeted: journal.visitorGreetedToday(v.id, dayKey),
          mood,
          moodInfo: moodTier(mood),
          affinity: aff.points,
          hearts: aff.hearts,
          giftedToday,
          giftReady: mood >= VISITOR_MOOD_GIFT && !giftedToday,
          givenToday: journal.visitorGivenToday(v.id, dayKey),
          giftHint: v.giftHint,
          playing: v.state === 'play',
          x: v.x,
          z: v.z,
        }
      })
    return {
      ...attr,
      ...cycleStatus,
      count: list.length,
      peak: s.journal.visitors?.peak || list.length,
      totalMet: s.journal.visitors?.met?.length || 0,
      giftsReceived: s.journal.visitors?.giftsReceived || 0,
      giftsGiven: s.journal.visitors?.giftsGiven || 0,
      list,
    }
  }
  function visitVisitor(id) {
    const v = visitors.find((x) => x.id === id && x.state !== 'leaving')
    if (!v || ui.party) return false
    if (ui.activity) leaveActivity(true, null, true)
    panel()
    if (s.inside) {
      ui.upstairs = s.upstairs = false
      s.inside = ui.inside = false
      change()
    }
    const statusBefore = visitorStatusText(v)
    const spot = nearestSpace(s, cell(v))
    if (spot) {
      teleport(spot)
      turnTo(v)
    }
    if (!v.activity) {
      v.state = 'greet'
      v.timer = 3.5
      v.wave = 2.2
      v.route = []
    }
    extendVisitorStay(v, VISITOR_INTERACT_EXTEND)
    focusVisitor = { id: v.id, until: Date.now() + 5000 }
    hint()
    sound(1)
    note(`来到了${v.name}身边 · ${statusBefore}`)
    return true
  }
  function buildFacilities() {
    if (ui.party || ui.crossing) return false
    if (!Object.keys(journal.unlockedFacilities()).length) {
      openJournal('手作', '设施')
      return true
    }
    const switched = s.inside
    if (s.inside) {
      if (ui.mode === 'build') finish()
      ui.upstairs = s.upstairs = false
      s.inside = ui.inside = false
      change()
    }
    if (ui.mode !== 'build' || switched) build()
    else panel()
    tab('游乐园')
    return true
  }
  function placeCraft(id) {
    if (ui.party || ui.crossing) return false
    if (!s.journal.known.includes(id)) return false
    if (facilities[id]) {
      const switched = s.inside
      if (s.inside) {
        if (ui.mode === 'build') finish()
        ui.upstairs = s.upstairs = false
        s.inside = ui.inside = false
        change()
      }
      if (ui.mode !== 'build' || switched) build()
      else panel()
      tab('游乐园')
      ui.pick = id
      return true
    }
    if (handmade[id]) {
      if (ui.mode !== 'build') build()
      else panel()
      if (s.inside) tab('家具', '客厅')
      else tab('庭院', gardenSubs[0])
      ui.pick = id
      return true
    }
    return false
  }
  const canFeed = (o) => isCrop(o) && !!o.ready && !o.fed && s.bag[COMPOST] > 0
  function openBin(o) {
    ui.bin = { area: areaKey(s), x: o.x, z: o.z }
    panel('bin')
  }
  function binItem() {
    const ref = ui.bin
    const o = ref && s[ref.area]?.items[key(ref.x, ref.z)]
    return isBin(o) ? o : null
  }
  // Move as many as fit; returns how many went in.
  function binPut(name, n = 1) {
    const o = binItem()
    if (!o || !recyclable(name)) return 0
    const count = Math.min(Math.floor(n), s.bag[name] || 0, BIN_SIZE - binCount(o.bin))
    if (!(count > 0)) return 0
    journal.remove(name, count)
    o.bin ||= {}
    o.bin[name] = (o.bin[name] || 0) + count
    change(false)
    save(true)
    sound(1)
    return count
  }
  function binTake(name, n = 1) {
    const o = binItem()
    const count = Math.min(Math.floor(n), o?.bin?.[name] || 0)
    if (!(count > 0)) return 0
    o.bin[name] -= count
    if (!o.bin[name]) delete o.bin[name]
    if (!Object.keys(o.bin).length) delete o.bin
    s.bag[name] = (s.bag[name] || 0) + count
    change(false)
    save(true)
    sound(1)
    return count
  }
  function recycle() {
    const o = binItem()
    if (!o?.bin) return null
    const bin = o.bin
    delete o.bin
    const deal = journal.recycle(bin)
    change(false)
    return deal
  }
  // Cooking takes place at the nearest stove in the current area. The panel can
  // still open without one so it can point the player at building a stove.
  function cookStation(area = areaOf(s)) {
    let best = null,
      near = Infinity
    for (const o of Object.values(area?.items || {})) {
      if (!isCookStation(o?.id)) continue
      const c = center(o)
      const d = Math.hypot(c.x - s.player.x, c.z - s.player.z)
      if (d < near) {
        near = d
        best = o
      }
    }
    return best
  }
  function openCook(o) {
    if (ui.crossing) return false
    if (o && !isCookStation(o.id)) return false
    panel('cook')
    return true
  }
  function cookAdd(name) {
    if (!cookStation() || !isCookIngredient(name)) return false
    const used = ui.cookPot.filter((n) => n === name).length
    if (used >= (s.bag[name] || 0) || ui.cookPot.length >= 6) return false
    ui.cookPot.push(name)
    sound()
    return true
  }
  function cookRemove(i) {
    if (!Number.isInteger(i) || i < 0 || i >= ui.cookPot.length) return false
    ui.cookPot.splice(i, 1)
    sound(1)
    return true
  }
  function cookClear() {
    if (!ui.cookPot.length) return false
    ui.cookPot.splice(0)
    sound(1)
    return true
  }
  function cookFill(id) {
    const dish = DISHES[id]
    if (!dish || !cookStation() || !cookable(s.bag, id)) return false
    const pot = []
    for (const [name, n] of Object.entries(dish.cost || {})) for (let i = 0; i < n; i++) pot.push(name)
    if (dish.anyFish) {
      let left = dish.anyFish
      const fish = Object.entries(s.bag)
        .filter(([name, n]) => n > 0 && isFish(name))
        .sort((a, b) => price(a[0]) - price(b[0]))
      for (const [name, n] of fish) {
        const take = Math.min(left, n)
        for (let i = 0; i < take; i++) pot.push(name)
        left -= take
        if (!left) break
      }
    }
    ui.cookPot.splice(0, ui.cookPot.length, ...pot)
    sound()
    return true
  }
  function cookDish() {
    if (!cookStation()) {
      note('先摆一个灶台，再开始烹饪吧')
      return { ok: false, reason: 'station' }
    }
    if (!ui.cookPot.length) {
      note('先往锅里放些食材吧')
      return { ok: false, reason: 'empty' }
    }
    const res = journal.cook([...ui.cookPot])
    if (res.ok) {
      ui.cookPot.splice(0)
      note('做好了 ' + res.name + ' ×1')
      sound(2)
    } else if (res.reason === 'recipe') note('这些食材还配不成菜谱里的菜品')
    else if (res.reason === 'missing') note('背包里的食材不够了')
    hint()
    return res
  }
  function openSurface(o) {
    if (!o || !isDishSurfaceId(o.id)) return false
    ui.surface = { area: areaKey(s), x: o.x, z: o.z }
    panel('surface')
    return true
  }
  function surfaceItem() {
    const ref = ui.surface
    const o = ref && s[ref.area]?.items[key(ref.x, ref.z)]
    return isDishSurfaceId(o?.id) ? o : null
  }
  function surfacePut(name) {
    const o = surfaceItem()
    const spec = surfaceSpec(o?.id)
    if (!o || !spec || !isDishName(name) || !(s.bag[name] > 0) || (o.dishes || []).length >= spec.slots.length)
      return false
    journal.remove(name, 1)
    ;(o.dishes ||= []).push(name)
    change(false)
    save(true)
    sound(2)
    return true
  }
  function surfaceTake(i) {
    const o = surfaceItem()
    const name = o?.dishes?.[i]
    if (!name) return false
    o.dishes.splice(i, 1)
    if (!o.dishes.length) delete o.dishes
    s.bag[name] = (s.bag[name] || 0) + 1
    change(false)
    save(true)
    sound(1)
    return true
  }
  function openDisplay(o) {
    ui.display = { area: areaKey(s), x: o.x, z: o.z }
    panel('display')
  }
  function displayItem() {
    const ref = ui.display
    const o = ref && s[ref.area]?.items[key(ref.x, ref.z)]
    return isDisplay(o) ? o : null
  }
  function displayAdd(name) {
    const o = displayItem()
    if (!o || !(s.bag[name] > 0) || !accepts(o.id, name) || (o.show || []).length >= showcase[o.id].size) return false
    journal.remove(name, 1)
    ;(o.show ||= []).push({ name, size: rollSize(name) })
    change(false)
    save(true)
    sound(2)
    return true
  }
  function displayTake(i) {
    const entry = displayItem()?.show?.[i]
    if (!entry) return false
    displayItem().show.splice(i, 1)
    s.bag[entry.name] = (s.bag[entry.name] || 0) + 1
    change(false)
    save(true)
    sound(1)
    return true
  }
  function useInteractive(o) {
    const a = areaOf(s)
    const id = o.id
    const c = center(o)
    if (isCookStation(id)) return openCook(o)
    if (isRideFacility(id) || SEAT_SPECS[id]) return enterActivity(o)
    if (isLightItem(id)) {
      o.lamp = !isLightOn(o, islandHour(s), s.inside)
      dirty = true
      ui.shake = { x: o.x, z: o.z }
      note(namesFor(o) + (o.lamp ? '亮起来了' : '关上了'))
      ui.swing = 1
      wait = 0.34
      sound(1)
      hint()
      return true
    }
    if (isFireItem(id)) {
      o.on = !isToggleOn(o)
      dirty = true
      ui.shake = { x: o.x, z: o.z }
      note(o.on ? FIRE_ITEMS[id].onNote : FIRE_ITEMS[id].offNote)
      ui.swing = 1
      wait = 0.34
      sound(1)
      hint()
      return true
    }
    const prop = PROP_INTERACTIONS[id]
    if (!prop) return false
    if (prop.kind === 'wardrobe') {
      panel('wardrobe')
      return true
    }
    if (prop.kind === 'map') {
      panel('map')
      return true
    }
    if (prop.kind === 'bag') {
      panel('bag')
      return true
    }
    if (prop.kind === 'sandbox') {
      o.stage = ((o.stage || 0) + 1) % SANDBOX_STAGES.length
      change(false)
      impact('shovel', c)
      ui.shake = { x: o.x, z: o.z }
      note(SANDBOX_STAGES[o.stage])
      ui.swing = 1
      wait = 0.36
      sound(2)
      return true
    }
    if (prop.kind === 'balloonCart') {
      o.launchAt = Date.now()
      ui.shake = { x: o.x, z: o.z }
      ui.heart = { x: c.x, z: c.z, lift: 0.95, at: Date.now() }
      playTune(MELODIES.carnival, 0.13)
      note('五彩气球迎着海风飞上天啦！')
      ui.swing = 1
      wait = 0.36
      return true
    }
    if (prop.kind === 'well') {
      let watered = 0
      for (const crop of Object.values(a.items)) {
        if (!isPlant(crop) || !crop.ready) continue
        if (Math.hypot(crop.x - o.x, crop.z - o.z) > 3.5) continue
        if (water(crop)) watered++
      }
      if (watered) {
        mature(s)
        change(false)
      }
      impact('rod', c)
      ui.shake = { x: o.x, z: o.z }
      note(watered ? `打起一桶清甜井水，滋润了附近 ${watered} 株作物` : '摇起一桶冰凉清甜的井水，精神焕发！')
      ui.swing = 1
      wait = 0.36
      sound(1)
      return true
    }
    if (prop.kind === 'moonGate') {
      const yaw = ((o.rot || 0) * Math.PI) / 2
      const relZ = (s.player.x - c.x) * Math.sin(yaw) + (s.player.z - c.z) * Math.cos(yaw)
      const side = relZ >= 0 ? -1.15 : 1.15
      const across = localToWorld(o, 0, side)
      const dest = cell(across)
      if (walkable(s, dest.x, dest.z) && Math.abs(levelAt(a, dest.x, dest.z) - levelAt(a, o.x, o.z)) <= 1) {
        const fromX = s.player.x
        const fromZ = s.player.z
        const fromY = elevation(a, fromX, fromZ)
        const fromAngle = s.player.angle
        const passAngle = Math.atan2(dest.x - c.x, dest.z - c.z)
        s.player.x = dest.x
        s.player.z = dest.z
        s.player.angle = passAngle
        ui.transition = {
          kind: 'walk',
          fromX,
          fromY,
          fromZ,
          fromAngle,
          toX: dest.x,
          toZ: dest.z,
          toAngle: passAngle,
          speed: 3.6,
          elapsed: 0,
          duration: 0.46,
        }
        ui.pos = dest
        dirty = true
        note('穿过月洞门，步入画中景')
        sound(2)
      } else {
        ui.shake = { x: o.x, z: o.z }
        note('月洞门框住了一幅清雅的园林画卷')
        sound(1)
      }
      wait = 0.34
      return true
    }
    if (prop.kind === 'tv') {
      o.channel = ((o.channel || 0) + 1) % TV_CHANNELS.length
      dirty = true
      ui.shake = { x: o.x, z: o.z }
      note(TV_CHANNELS[o.channel].note)
      ui.swing = 1
      wait = 0.34
      sound(1)
      hint()
      return true
    }
    if (prop.kind === 'radio') {
      o.on = !o.on
      dirty = true
      ui.shake = { x: o.x, z: o.z }
      if (o.on) playTune(MELODIES.radio, 0.2)
      else stopTune()
      note(o.on ? '收音机响起了轻快的海岛电台旋律' : '关上了收音机')
      ui.swing = 1
      wait = 0.34
      hint()
      return true
    }
    if (prop.kind === 'gramophone') {
      o.on = !o.on
      dirty = true
      ui.shake = { x: o.x, z: o.z }
      if (o.on) playTune(MELODIES.gramophone, 0.24)
      else stopTune()
      note(o.on ? '黑胶唱片缓缓转动，流淌出温暖的老旋律' : '抬起唱针，留声机停了下来')
      ui.swing = 1
      wait = 0.34
      hint()
      return true
    }
    if (prop.kind === 'piano') {
      const tunes = [MELODIES.piano1, MELODIES.piano2, MELODIES.piano3]
      playTune(tunes[pianoIdx++ % tunes.length], 0.17)
      ui.shake = { x: o.x, z: o.z }
      ui.heart = { x: c.x, z: c.z, lift: 0.72, at: Date.now() }
      note('指尖滑过白漆琴键，奏出一段海风圆舞曲')
      ui.swing = 1
      wait = 0.36
      return true
    }
    if (prop.kind === 'birdcage') {
      playTune(MELODIES.bird, 0.11)
      ui.shake = { x: o.x, z: o.z }
      ui.heart = { x: c.x, z: c.z, lift: 0.85, at: Date.now() }
      note('笼里的小蓝鸟扑棱翅膀，清脆地唱起歌来！')
      ui.swing = 1
      wait = 0.36
      return true
    }
    if (prop.kind === 'clock') {
      playTune(MELODIES.clock, 0.18)
      ui.shake = { x: o.x, z: o.z }
      note(`${prop.prefix} · 现在是 ${formatDate(ui)} ${formatHour(ui.hour)}`, 3)
      ui.swing = 1
      wait = 0.36
      return true
    }
    if (prop.kind === 'spyglass') {
      const next = weatherForecast(Date.now())[1]
      ui.shake = { x: o.x, z: o.z }
      note(
        next
          ? `透过铜望远镜远眺：当前${ui.weatherName}，${next.slot}预计${next.name}`
          : `透过铜望远镜远眺：海天一色，当前${ui.weatherName}`,
        3.2,
      )
      ui.swing = 1
      wait = 0.36
      sound(1)
      return true
    }
    if (prop.kind === 'scroll') {
      ui.shake = { x: o.x, z: o.z }
      note(SCROLL_POEMS[ui.season] || SCROLL_POEMS.春, 3.2)
      ui.swing = 1
      wait = 0.36
      sound(1)
      return true
    }
    if (prop.kind === 'starChart') {
      ui.shake = { x: o.x, z: o.z }
      note(`观星图显示：${formatDate(ui)} ${formatHour(ui.hour)} · 天气${ui.weatherName}`, 3)
      ui.swing = 1
      wait = 0.36
      sound(1)
      return true
    }
    if (prop.kind === 'orrery') {
      ui.shake = { x: o.x, z: o.z }
      playTune([587, 740, 880, 1175], 0.14)
      note('轻轻拨动星象仪，黄铜行星沿着轨道缓缓运转')
      ui.swing = 1
      wait = 0.36
      return true
    }
    if (prop.kind === 'rocket') {
      o.launchAt = Date.now()
      ui.shake = { x: o.x, z: o.z }
      playTune([392, 494, 587, 784, 1047], 0.11)
      note('3、2、1——点火！火箭模型喷出星星火花！')
      ui.swing = 1
      wait = 0.36
      return true
    }
    if (prop.kind === 'globe') {
      ui.shake = { x: o.x, z: o.z }
      note(GLOBE_PLACES[globeIdx++ % GLOBE_PLACES.length], 3)
      ui.swing = 1
      wait = 0.36
      sound(1)
      return true
    }
    if (prop.kind === 'gumball') {
      ui.shake = { x: o.x, z: o.z }
      note('咔嗒！糖果机滚出一颗' + GUMBALL_FLAVORS[gumballIdx++ % GUMBALL_FLAVORS.length] + '糖果！')
      ui.swing = 1
      wait = 0.36
      sound(2)
      return true
    }
    if (prop.kind === 'toggle') {
      o.on = !isToggleOn(o)
      dirty = true
      ui.shake = { x: o.x, z: o.z }
      note(o.on ? prop.onNote : prop.offNote)
      ui.swing = 1
      wait = 0.36
      sound(1)
      hint()
      return true
    }
    if (prop.kind === 'splash' || prop.kind === 'mist') {
      if (!s.inside) impact('can', c)
      ui.shake = { x: o.x, z: o.z }
      note(prop.note)
      ui.swing = 1
      wait = 0.36
      sound(1)
      return true
    }
    if (prop.kind === 'hug' || prop.kind === 'taste') {
      ui.shake = { x: o.x, z: o.z }
      ui.heart = { x: c.x, z: c.z, lift: 0.65, at: Date.now() }
      note(prop.note)
      ui.swing = 1
      wait = 0.36
      sound(2)
      return true
    }
    if (prop.kind === 'squeak') {
      ui.shake = { x: o.x, z: o.z }
      playTune([880, 1175], 0.08)
      note(prop.note)
      ui.swing = 1
      wait = 0.34
      return true
    }
    if (prop.kind === 'read') {
      ui.shake = { x: o.x, z: o.z }
      note(prop.notes[bookIdx++ % prop.notes.length], 3.2)
      ui.swing = 1
      wait = 0.36
      sound(1)
      return true
    }
    ui.shake = { x: o.x, z: o.z }
    note(prop.note)
    ui.swing = 1
    wait = 0.36
    sound(1)
    return true
  }
  function action(point) {
    if (ui.panel || ui.mode === 'build' || wait > 0 || ui.crossing || ui.air) return
    if (ui.visitorChat && !point) {
      const chatV = visitors.find((x) => x.id === ui.visitorChat.id && x.state !== 'leaving')
      if (chatV && dist(chatV, s.player) <= 3.4) {
        chatWithVisitor(chatV.id)
        return
      }
      ui.visitorChat = null
    }
    if (ui.activity && !point) {
      if (ui.activity.waiting) syncPassenger(true)
      else if (isBoostableActivity(ui.activity)) boostActivity()
      else leaveActivity()
      return
    }
    if (ui.party) {
      if (ui.party.phase === 'result') return
      if (point?.kind === 'animal' && point.animal) return tapGuest(point.animal.id)
      if (point?.kind === 'visitor' && point.visitor) return tapGuest(point.visitor.id)
      return partyAction()
    }
    if (ui.fishing) {
      const hook = ui.fishing
      ui.fishing = null
      ui.swing = 1
      wait = 0.3
      const delay = performance.now() - hook.biteAt
      if (hook.bite && delay <= 3000) {
        const { name, perfect } = catchFish(hook.sea, delay, Math.random, ui.bait > 0 || ui.weather === 'rain')
        impact('rod', hook)
        reward(name, 1, perfect)
      } else note('鱼儿还没咬钩，等浮标下沉再收竿')
      return
    }
    const p = point || target()
    clearRoute()
    if (p.kind === 'animal') return greet(p.animal)
    if (p.kind === 'visitor') return greetVisitor(p.visitor)
    const a = areaOf(s),
      { x, z } = cell(p),
      o = itemAt(a, x, z),
      t = ui.tool,
      soil = ground(a, x, z)
    if (p.kind === 'stairs' && dist(s.player, p) < 1.6) return stairs()
    if (
      !s.upstairs &&
      (p.kind === 'door' || (s.inside && !canUseFurniture(o) && !isFloorMat(o?.id))) &&
      dist(s.player, entry(s)) <= 1.61
    ) {
      crossDoor()
      return
    }
    const nearItem = o && itemDistance(s.player, o) <= 2.6
    if (
      (canUseFurniture(o) || isFloorMat(o?.id)) &&
      t === 'hand' &&
      !ui.seed &&
      (nearItem || dist(p, s.player) <= 2.6)
    ) {
      turnTo(center(o))
      if (o.id === 'tramStop' || o.id === 'coasterStation') return enterActivity(o)
      if (isTeaTable(o.id) || isStove(o.id)) return openParty(o)
      if (o.id === 'closet') return panel('wardrobe')
      if (isCookStation(o.id)) return openCook(o)
      if (isDishSurfaceId(o.id)) return openSurface(o)
      if (isDisplay(o)) return openDisplay(o)
      if (isBin(o)) return openBin(o)
      if (!handmade[o.id]) {
        if (useInteractive(o)) return
      }
      if (o.id === 'tank') openJournal('图鉴')
      if (o.id === 'lighthouse') panel('map')
      if (o.id === 'juice') {
        ui.boost = 45
        note('鲜榨橘子汽水 · 45 秒轻快奔跑')
      }
      if (o.id === 'mill') {
        ui.shake = { x: o.x, z: o.z }
        note('风车转起来啦！')
      }
      if (o.id === 'bubble') {
        ui.shake = { x: o.x, z: o.z }
        note('泡泡机吹出一串泡泡')
      }
      if (o.id === 'bait') {
        ui.bait = 60
        ui.shake = { x: o.x, z: o.z }
        note('撒下一把鱼饵 · 60 秒鱼群聚集')
      }
      if (o.id === 'nectar') {
        ui.nectar = 60
        ui.shake = { x: o.x, z: o.z }
        note('花香飘起来了 · 60 秒挥网更顺手')
      }
      if (o.id === 'chime') {
        ui.shake = { x: o.x, z: o.z }
        note('风铃叮叮当当响起来')
      }
      if (o.id === 'music') {
        ui.shake = { x: o.x, z: o.z }
        note(playSong() ? '音乐盒响起一段小曲' : '音乐盒停下来了')
      }
      if (o.id === 'gacha') {
        ui.shake = { x: o.x, z: o.z }
        const gift = journal.gacha()
        note(gift ? `扭蛋机掉出了 ${gift.name} × ${gift.n}` : '今天已经扭过了，明天再来吧')
      }
      if (o.id === 'lantern') {
        const hour = islandHour(s)
        const lit = o.lamp ?? (hour < 5.5 || hour >= 18.5)
        o.lamp = !lit
        dirty = true
        ui.shake = { x: o.x, z: o.z }
        note(o.lamp ? '暖灯亮起来了' : '暖灯关上了')
      }
      if (o.id === 'fountain') {
        let watered = 0
        for (const crop of Object.values(a.items)) {
          if (!isPlant(crop) || !crop.ready) continue
          if (Math.hypot(crop.x - o.x, crop.z - o.z) > 6.5) continue
          if (water(crop)) watered++
        }
        if (watered) {
          mature(s)
          change(false)
        }
        ui.shake = { x: o.x, z: o.z }
        note(watered ? `喷泉浇灌了附近 ${watered} 株作物` : '附近没有需要浇水的作物')
      }
      ui.swing = 1
      wait = 0.36
      sound(1)
      return
    }
    if (s.inside) {
      note('按装修按钮布置房间，走到门垫可以出门')
      return
    }
    turnTo(p)
    if (dist(p, s.player) > 2.6 || Math.abs(levelAt(a, p.x, p.z) - levelAt(a, s.player.x, s.player.z)) > 1) {
      note('再靠近一点吧')
      return
    }
    ui.swing = 1
    wait = 0.41
    sound(1)
    const shell = handShell(x, z)
    if (shell) {
      shell.picked = true
      journal.replenish(shell)
      ui.mapRevision++
      impact('shell', shell)
      reward('珍珠')
      note('捡起贝壳，找到一颗珍珠！')
    } else if (ui.seed) {
      const problem = canBuild(s, ui.seed, x, z)
      if (problem) {
        note(problem)
        return
      }
      plantSeedling(ui.seed, x, z)
      impact('shovel', p)
      journal.record('plant')
      // The seedling stays in hand so a bed can be planted without reopening
      // the bag; another tool, another seedling or Esc puts it away.
      if (!sown) note('种好了！可以继续种，按住能边走边种')
      sown = true
      change()
    } else if (t === 'rod') {
      if (soil !== 'water' || o?.id === 'bridge') {
        note('去河边、池塘或海边抛竿吧')
        return
      }
      impact(t, p)
      ui.fishing = {
        x,
        z,
        bite: false,
        biteAt: performance.now() + 1800 + Math.random() * 2150,
        sea: isSea(a, x, z),
      }
      note('等浮标下沉，看到提示再收竿')
    } else if (t === 'net') {
      const insect = point ? netTarget(p) : insects.includes(p) ? p : null
      if (insect) {
        impact(t, insect)
        insect.until = Date.now() + 24000
        reward(insect.name)
      } else note('没扑到，靠近昆虫再试试')
    } else if (t === 'shovel') {
      const treasure = journal.spotAt(x, z)
      if (!atHome(s, x, z)) impact(t, p)
      if (treasure) {
        treasure.dug = true
        journal.replenish(treasure)
        journal.record('dig')
        reward(treasure.prize)
        note('挖到了' + treasure.prize + '！去手账看看吧')
        ui.mapRevision++
      } else if (o?.id === 'hole') {
        delete a.items[key(x, z)]
        note('填平了土坑')
        change()
      } else if (isPlant(o) || o?.id === 'stump') {
        delete a.items[key(x, z)]
        reward(o.id === 'stump' ? '木材' : namesFor(o) + '幼苗')
        change()
      } else if (
        o ||
        !['dirt', 'soil'].includes(soil) ||
        atHome(s, x, z) ||
        dist(entry(s), p) < 0.5
      )
        note('在泥土或黑土的空地上挖一个坑吧')
      else {
        put(a, 'hole', x, z)
        note('挖好了，从背包选一株幼苗吧')
        change()
      }
    } else if (t === 'can') {
      if (o?.ready) {
        if (!pour(o)) {
          note('泥土还湿着，等它再长高一点')
          return
        }
        if (isCrop(o)) tending = 'water'
        impact(t, p)
        note(o.ready ? '喝饱水啦，还需 ' + Math.ceil((o.ready - Date.now()) / 1000) + ' 秒' : '长大啦！')
      } else note(isPlant(o) ? '已经长大啦' : '给刚种下的幼苗浇水吧')
    } else if (t === 'hammer') {
      if (o?.id !== 'rocks') {
        note('找一块岩石敲一敲')
        return
      }
      if (o.refill) {
        note('矿物正在恢复，稍后再来')
        return
      }
      impact(t, p)
      ui.shake = { x, z }
      journal.record('ore')
      o.hits = (o.hits || 0) + 1
      reward(choose(['石材', '铁矿石', '黏土', '石材']))
      if (o.hits >= 4) o.refill = Date.now() + 45000
      change(false)
    } else if (t === 'hand' && canFeed(o)) {
      journal.remove(COMPOST, 1)
      feed(o)
      mature(s)
      impact('shovel', p)
      note('施了一份堆肥，' + namesFor(o) + '会多结一份')
      change(false)
    } else if (o?.ready)
      note(namesFor(o) + '还需 ' + Math.max(1, Math.ceil((o.ready - Date.now()) / 1000)) + ' 秒长大')
    else if (t === 'axe') {
      if (!isTree(o)) {
        note('靠近一棵树再挥斧')
        return
      }
      impact(t, p)
      ui.shake = { x, z }
      o.cuts = (o.cuts || 0) + 1
      journal.record('wood', o.cuts >= 3 ? 3 : 1)
      if (o.cuts >= 3) {
        put(a, 'stump', x, z)
        reward('木材', 3)
        change()
      } else {
        reward('木材')
        note('木材 +1 · 砍树 ' + o.cuts + '/3')
      }
    } else if (isTree(o)) {
      impact(t, p)
      ui.shake = { x, z }
      if (o.refill) {
        note('等一会儿，树上会有新收获')
        return
      }
      if (fruit[o.id]) journal.record('fruit')
      reward(fruit[o.id] || '松果', fruit[o.id] ? 3 : 1)
      o.refill = Date.now() + 45000
      change(false)
    } else if (ripe(o)) {
      tending = 'pick'
      impact('shovel', p)
      harvest(o)
    } else if (isPlant(o) || o?.id === 'mushroom') {
      reward(namesFor(o))
      delete a.items[key(x, z)]
      change()
    } else if (o?.id === 'sign') panel('map')
    else if (o?.id === 'mailbox') openJournal()
    else note('靠近植物采摘，或从背包选择幼苗')
  }
  // Walk up to an animal. With empty hands the player tiptoes, so shy
  // animals stay put, and greets this one on arrival, not whichever is closest.
  const BESIDE = 1.42
  function approach(animal) {
    const interact = ui.tool === 'hand' && !ui.seed
    const at = cell(animal)
    const path = goNear(s, at, interact ? BESIDE : walkable(s, at.x, at.z) ? 0 : 1)
    if (!path) {
      note('这里暂时走不过去')
      return
    }
    clearRoute()
    route = path
    ui.go = route.length ? at : null
    if (!interact) return
    ui.gentle = true
    visit = { animal, at }
    meet()
  }
  function approachVisitor(v) {
    if (!v || v.state === 'leaving') return
    const interact = ui.tool === 'hand' && !ui.seed
    const actObj = v.activity ? s.island.items[key(v.activity.x, v.activity.z)] : null
    const at = cell(v)
    const path = actObj
      ? goNearItem(s, actObj, BESIDE)
      : goNear(s, at, interact ? BESIDE : walkable(s, at.x, at.z) ? 0 : 1)
    if (!path) {
      note('这里暂时走不过去')
      return
    }
    clearRoute()
    route = path
    ui.go = route.length ? at : null
    if (!interact) return
    visit = { visitor: v, at }
    meet()
  }
  // Animals and visitors stroll on while the player is on the way. Greet the one being
  // visited as soon as it is in reach, and turn after it when it has left the
  // place the route leads to.
  function meet() {
    const actor = visit.animal || visit.visitor,
      isVis = !!visit.visitor,
      a = areaOf(s),
      p = s.player,
      gap = dist(actor, p)
    const level = Math.abs(levelAt(a, actor.x, actor.z) - levelAt(a, p.x, p.z)) <= 1
    if (level && gap <= (route.length ? (isVis ? 1.8 : BESIDE) : 2.8)) {
      // The hand may still be busy with the last greeting.
      if (!wait) action(isVis ? { kind: 'visitor', visitor: actor } : { kind: 'animal', animal: actor })
      return
    }
    const at = cell(actor)
    if (route.length && (dist(route.at(-1), at) <= BESIDE || dist(visit.at, at) < 0.1)) return
    visit.at = at
    const actObj = isVis && actor.activity ? s.island.items[key(actor.activity.x, actor.activity.z)] : null
    const path = actObj ? goNearItem(s, actObj, BESIDE) : goNear(s, at, BESIDE)
    if (path?.length) {
      route = path
      ui.go = at
    } else if (!route.length) {
      clearRoute()
      note('这里暂时走不过去')
    }
  }
  function click(p, kind) {
    if (ui.panel || ui.crossing || ui.air) return
    if (!kind && !s.inside && !ui.party && ui.mode === 'walk' && ui.tool === 'hand' && !ui.seed)
      p = platformTarget(p)
    if (ui.party) {
      if (ui.party.phase === 'result') return
      if (kind === 'animal' || kind === 'visitor' || ui.partyPour) return tapGuest(p.id)
      if (kind === 'bug' || kind === 'door' || kind === 'stairs') return
      const path = goNear(s, cell(p), walkable(s, round(p.x), round(p.z)) ? 0 : 1)
      if (path) {
        clearRoute()
        route = path
        ui.go = cell(p)
        if (!route.length) ui.go = null
      }
      return
    }
    if (ui.fishing) {
      action()
      return
    }
    if (ui.mode === 'build') {
      if (ui.tab === '植物' && ui.range) rangeTap(p)
      else if (ui.tab === '电车' && ui.pick === 'tramTrack' && ui.linking) {
        ui.target = cell(p)
        if (!ui.trackFrom) {
          const msg = trackPlan(p, p).error
          if (msg) return note(msg)
          ui.trackFrom = cell(p)
          sound()
        } else if (layTrack(ui.trackFrom, cell(p))) ui.trackFrom = null
      } else buildAt(p)
      return
    }
    if (ui.activity) {
      const cur = activityItem()
      const hit = kind ? null : itemAt(areaOf(s), round(p.x), round(p.z))
      if (hit && cur && hit === cur) {
        action()
        return
      }
      leaveActivity(true)
    }
    if (ui.visitorChat && !(kind === 'visitor' && p?.id === ui.visitorChat.id)) ui.visitorChat = null
    if (kind === 'animal') return approach(p)
    if (kind === 'visitor') return approachVisitor(p)
    const a = areaOf(s)
    // Land beyond the buildable town boundary is separated by an invisible wall.
    if (!s.inside && isLandBeyondBuild(a, p.x, p.z) && !(ui.tool === 'rod' && ground(a, p.x, p.z) === 'water')) {
      const side = p.z < 0 ? 'north' : p.x < 0 ? 'west' : 'east'
      ui.airWall = {
        side,
        x: side === 'west' ? EDGE_MIN : side === 'east' ? EDGE_MAX : clamp(p.x, 0, a.w - 1),
        z: side === 'north' ? EDGE_MIN : clamp(p.z, 0, a.h - 1),
        nx: side === 'west' ? 1 : side === 'east' ? -1 : 0,
        nz: side === 'north' ? 1 : 0,
        power: 0.9,
      }
      note('超出可建范围，前方街区暂不可访问', 2.4)
      sound(3)
      return
    }
    if (kind === 'stairs' || onStair(s, p.x, p.z, true)) {
      p = { ...stairLanding(s), kind: 'stairs' }
      kind = 'stairs'
    } else if (kind === 'door' || atHome(s, p.x, p.z) || dist(entry(s), p) < 0.1) {
      p = { ...entry(s), kind: 'door' }
      kind = 'door'
    }
    const o = itemAt(a, p.x, p.z),
      id = ui.tool
    let interact =
      kind === 'door' ||
      kind === 'stairs' ||
      kind === 'bug' ||
      (id === 'hand' && canUseFurniture(o)) ||
      handShell(p.x, p.z) ||
      (!s.inside && id === 'shovel' && journal.spotAt(p.x, p.z)) ||
      ui.seed ||
      (!s.inside &&
        ((id === 'rod' && ground(a, p.x, p.z) === 'water' && !o) ||
          (id === 'shovel' && dist(p, s.player) < 2.43) ||
          (o && (isPlant(o) || ['rocks', 'stump', 'mushroom', 'hole', 'sign', 'mailbox'].includes(o.id)))))
    const reachDist = o && interact && kind !== 'door' && kind !== 'stairs' ? itemDistance(s.player, o) : dist(s.player, p)
    if (
      interact &&
      Math.abs(levelAt(a, p.x, p.z) - levelAt(a, s.player.x, s.player.z)) <= 1 &&
      reachDist < (kind === 'door' || kind === 'stairs' ? 0.72 : 2.21)
    ) {
      action(p)
      return
    }
    const path =
      o && interact && kind !== 'door' && kind !== 'stairs' && kind !== 'bug'
        ? goNearItem(s, o, 1.42)
        : goNear(
            s,
            cell(p),
            kind === 'door' || kind === 'stairs' ? 0 : interact ? 1.42 : walkable(s, p.x, p.z) ? 0 : 1,
          )
    if (!path) {
      note('这里暂时走不过去')
      return
    }
    clearRoute()
    route = path
    if (interact) arrival = () => action(p)
    ui.go = cell(p)
    if (!route.length) {
      ui.go = null
      arrival?.()
      arrival = null
    }
  }

  // ── Tea party ─────────────────────────────────────────────────────
  function partyTable() {
    const ref = ui.partyRef
    const o = ref && s[ref.area]?.items?.[key(ref.x, ref.z)]
    return isTeaTable(o?.id) ? o : null
  }
  function partySetup() {
    const table = partyTable()
    if (!table) return null
    const c = comfort(s, table)
    return {
      table,
      seats: findSeats(s, table),
      comfort: c,
      tea: table.tea || '',
      treats: [...(table.treats || [])],
      season: ui.season,
      hour: ui.hour,
      heat: startHeat(c.total, table.tea, ui.hour, ui.season),
      error: canStartParty(s, table, ui.partyGuests, { visitors }),
    }
  }
  function partyVisitors() {
    void ui.visitorRevision
    const activeIds = new Set(visitors.filter((v) => v.state !== 'leaving').map((v) => v.id))
    const met = s.journal.visitors?.met || []
    return VISITOR_ROSTER.map((p) => {
      const aff = journal.visitorAffinity(p.id)
      const onIsland = activeIds.has(p.id)
      const known = met.includes(p.id)
      const invitable = isVisitorInvitable(s, p.id, visitors)
      return {
        id: p.id,
        name: p.name,
        title: p.title,
        look: p.look,
        hearts: aff.hearts,
        affinity: aff.points,
        onIsland,
        met: known,
        invitable,
      }
    }).sort((a, b) => Number(b.onIsland) - Number(a.onIsland) || Number(b.invitable) - Number(a.invitable))
  }
  // The tea entry opens the nearest tea table in the current area, so it works
  // without hunting for the table in the scene first.
  function nearestTeaTable(area = areaOf(s)) {
    let best = null,
      near = Infinity
    for (const o of Object.values(area?.items || {})) {
      if (!isTeaTable(o.id)) continue
      const c = center(o)
      const d = Math.hypot(c.x - s.player.x, c.z - s.player.z)
      if (d < near) {
        near = d
        best = o
      }
    }
    return best
  }
  function openTea() {
    if (ui.party || ui.crossing) return false
    const table = nearestTeaTable()
    ui.partyRef = table ? { area: areaKey(s), x: table.x, z: table.z } : null
    ui.partyGuests = []
    ui.partyTab = '茶席'
    panel('party')
    return true
  }
  function buildTea(pick = 'teaTable') {
    if (ui.party || ui.crossing) return false
    build()
    theme('听雨茶寮')
    tab('家具')
    if (choices()[pick]) ui.pick = pick
    return true
  }
  function buildCook(pick = 'oven') {
    if (ui.crossing) return false
    build()
    tab('家具', '餐厨')
    if (choices()[pick]) ui.pick = pick
    return true
  }
  function openParty(o) {
    if (!o || ui.party) return false
    const table = isTeaTable(o.id) ? o : nearestTeaTable()
    ui.partyRef = table ? { area: areaKey(s), x: table.x, z: table.z } : null
    ui.partyGuests = []
    ui.partyTab = isStove(o.id) ? '煮茶' : '茶席'
    panel('party')
    return true
  }
  function brew(id) {
    if (ui.party) return false
    const recipe = RECIPES[id]
    if (!recipe || !journal.brew(id, ui.season)) return false
    note((TEAS[id] ? '煮好了 ' : '做好了 ') + recipe.name + ' ×1')
    return true
  }
  function saveTable() {
    change(false)
    save(true)
  }
  function placeTea(id) {
    const table = partyTable()
    const recipe = TEAS[id]
    if (!table || !recipe || ui.party || !(s.bag[recipe.name] > 0)) return false
    journal.remove(recipe.name, 1)
    if (table.tea && TEAS[table.tea]) s.bag[TEAS[table.tea].name] = (s.bag[TEAS[table.tea].name] || 0) + 1
    table.tea = id
    saveTable()
    sound(2)
    return true
  }
  function takeTea() {
    const table = partyTable()
    if (!table || !table.tea || ui.party) return false
    const recipe = TEAS[table.tea]
    if (recipe) s.bag[recipe.name] = (s.bag[recipe.name] || 0) + 1
    delete table.tea
    saveTable()
    sound(1)
    return true
  }
  function placeTreat(id) {
    const table = partyTable()
    const recipe = TREATS[id]
    if (!table || !recipe || ui.party || !(s.bag[recipe.name] > 0)) return false
    const list = (table.treats ||= [])
    if (list.length >= 3 || list.includes(id)) return false
    journal.remove(recipe.name, 1)
    list.push(id)
    saveTable()
    sound(2)
    return true
  }
  function takeTreat(i) {
    const table = partyTable()
    if (!table || ui.party) return false
    const list = table.treats || []
    const id = list[i]
    if (!id) return false
    list.splice(i, 1)
    if (!list.length) delete table.treats
    const recipe = TREATS[id]
    if (recipe) s.bag[recipe.name] = (s.bag[recipe.name] || 0) + 1
    saveTable()
    sound(1)
    return true
  }
  function toggleGuest(id) {
    if (ui.party) return false
    const err = guestInviteError(s, id, visitors)
    if (err) {
      note(err)
      return false
    }
    const at = ui.partyGuests.indexOf(id)
    if (at >= 0) ui.partyGuests.splice(at, 1)
    else if (ui.partyGuests.length >= 4) {
      note('最多邀请 4 位朋友')
      return false
    } else ui.partyGuests.push(id)
    sound()
    return true
  }
  function partyGuestActor(g) {
    if (!g) return null
    if (g.type === 'visitor') return visitors.find((x) => x.id === g.id) || g.actor || null
    return animals.find((x) => x.id === g.id) || null
  }
  function guestWalkSpeed(g, actor) {
    if (g.type === 'visitor') return VISITOR_SPEED * 1.35
    return (animalKinds[actor?.kind]?.speed || 2) * 1.8
  }
  // Guests close enough to stroll over walk to their seat during the gather
  // moment. Anyone farther away follows the scent of tea and settles in
  // without a long cross-island trek.
  const WALK_BUDGET = 2800
  function routeTime(g, actor, route) {
    let len = 0,
      x = actor.x,
      z = actor.z
    for (const wp of route) {
      len += Math.hypot(wp.x - x, wp.z - z)
      x = wp.x
      z = wp.z
    }
    return (len / Math.max(0.1, guestWalkSpeed(g, actor))) * 1000
  }
  // Grid route for a guest to reach the cells beside a seat. Returns null
  // when the seat is not reachable on foot, so the guest can pop in instead.
  function seatRoute(from, seat, maxLen = 16) {
    const a = areaOf(s)
    const start = cell(from)
    const goal = (x, z) => walkable(s, x, z) && Math.max(Math.abs(x - seat.x), Math.abs(z - seat.z)) <= 1
    if (goal(start.x, start.z)) return []
    if (!inside(a, start.x, start.z)) return null
    const seen = new Set([key(start.x, start.z)])
    const queue = [{ x: start.x, z: start.z, prev: null, steps: 0 }]
    for (let n = 0; n < queue.length; n++) {
      const cur = queue[n]
      if (cur.steps >= maxLen) continue
      for (const [dx, dz] of [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        const x = cur.x + dx,
          z = cur.z + dz,
          k = key(x, z)
        if (seen.has(k) || !inside(a, x, z) || !walkable(s, x, z) || !canStep(a, cur, x, z)) continue
        if (dx && dz && (!walkable(s, x, cur.z) || !walkable(s, cur.x, z))) continue
        seen.add(k)
        const node = { x, z, prev: cur, steps: cur.steps + 1 }
        if (goal(x, z)) {
          const path = []
          for (let t = node; t.prev; t = t.prev) path.push({ x: t.x, z: t.z })
          return path.reverse()
        }
        queue.push(node)
      }
    }
    return null
  }
  function arriveGuest(g, actor) {
    g.arrived = true
    g.route = null
    if (!actor) return
    actor.x = g.seat.x
    actor.z = g.seat.z
    actor.angle = g.angle
    actor.moving = false
    actor.seated = true
    if (g.type === 'visitor') {
      actor.speed = 0
      actor.route = []
      actor.targetItem = null
      actor.activity = null
      actor.transition = null
      actor.state = 'party'
      actor.joy = 1.2
      actor.wave = 1.4
    } else {
      actor.goal = null
      actor.run = 0
      actor.follow = 0
      actor.joy = 0.7
    }
  }
  // Starting from across the island brings the host to the table, so every
  // guest is in view. A host who is already there stays put.
  function joinTable(party, table) {
    const c = center(table),
      a = areaOf(s)
    if (Math.hypot(c.x - s.player.x, c.z - s.player.z) <= 3.2) return
    const taken = new Set(party.guests.map((g) => key(round(g.seat.x), round(g.seat.z))))
    let best = null,
      near = Infinity
    for (let z = round(c.z) - 3; z <= round(c.z) + 3; z++)
      for (let x = round(c.x) - 3; x <= round(c.x) + 3; x++) {
        // Standing right in front of a guest would hide them from the camera.
        const hides = party.guests.some((g) => Math.abs(g.seat.x - x) < 0.8 && g.seat.z < z)
        const d = Math.hypot(x - c.x, z - c.z - 1.6) + (hides ? 4 : 0)
        if (d >= near || !inside(a, x, z) || taken.has(key(x, z)) || !walkable(s, x, z)) continue
        if (levelAt(a, x, z) !== levelAt(a, table.x, table.z)) continue
        near = d
        best = { x, z }
      }
    if (!best) return
    teleport(best)
    s.player.angle = Math.atan2(c.x - best.x, c.z - best.z)
    resetCamera()
  }
  function startParty() {
    if (ui.party) return false
    if (ui.activity) leaveActivity(true, null, true)
    const table = partyTable()
    const guestIds = [...ui.partyGuests]
    const err = canStartParty(s, table, guestIds, { visitors })
    if (err) {
      note(err)
      sound(3)
      return false
    }
    const now = performance.now()
    const party = createParty(s, table, guestIds, { now, hour: ui.hour, season: ui.season })
    joinTable(party, table)
    const invitedIds = new Set(party.guests.map((g) => g.id))
    const seatKeys = new Set()
    if (!s.inside) {
      for (const g of party.guests) {
        const seatObj = itemAt(s.island, g.seat.x, g.seat.z)
        if (seatObj) seatKeys.add(key(seatObj.x, seatObj.z))
      }
      for (const v of visitors) {
        if (invitedIds.has(v.id)) continue
        if (v.activity && seatKeys.has(key(v.activity.x, v.activity.z))) {
          dismountVisitor(v, s, true)
        }
      }
    }
    party.seatKeys = seatKeys
    let byScent = false
    party.guests.forEach((g, i) => {
      if (g.type === 'visitor') {
        const v = visitors.find((x) => x.id === g.id)
        if (v) {
          if (v.activity) dismountVisitor(v, s, true)
          g.wasLeaving = v.state === 'leaving'
          g.returnPos = { x: v.x, z: v.z, angle: v.angle }
          v.route = []
          v.targetItem = null
          v.moving = false
          v.speed = 0
          v.transition = null
          v.state = 'party'
          v.seated = false
          if (!s.inside) {
            const route = seatRoute({ x: v.x, z: v.z }, g.seat)
            if (route && route.length && routeTime(g, v, route) <= WALK_BUDGET) {
              g.route = route
              g.routeIndex = 0
            } else if (route && !route.length) g.arriveAt = now
            else {
              g.scent = true
              byScent = true
              g.arriveAt = now + 350 + i * 220
            }
          }
        } else {
          // Previously met visitor invited from town: arrives by tea scent.
          g.actor = {
            id: g.id,
            name: g.name,
            title: g.title,
            look: { ...g.look },
            x: g.seat.x,
            z: g.seat.z,
            angle: g.angle,
            state: 'party',
            seated: false,
            moving: false,
            speed: 0,
            joy: 0,
            wave: 0,
            cheer: 0,
          }
          g.scent = true
          byScent = true
          g.arriveAt = now + 350 + i * 220
        }
        if (!g.route && !g.arrived && !g.arriveAt) g.arriveAt = now + 350 + i * 220
        return
      }
      const a = animals.find((x) => x.id === g.id)
      if (!a) {
        g.arrived = true
        return
      }
      a.follow = 0
      a.goal = null
      a.moving = false
      a.run = 0
      if (!s.inside) {
        const route = seatRoute({ x: a.x, z: a.z }, g.seat)
        if (route && route.length && routeTime(g, a, route) <= WALK_BUDGET) {
          g.route = route
          g.routeIndex = 0
        } else if (route && !route.length) g.arriveAt = now
        else {
          // Too far to walk over during the gather moment: the guest follows
          // the tea's scent straight to the table instead.
          g.scent = true
          byScent = true
          g.arriveAt = now + 350 + i * 220
        }
      }
      if (!g.route && !g.arrived && !g.arriveAt) g.arriveAt = now + 350 + i * 220
    })
    ui.party = party
    ui.partyPick = null
    ui.partyPour = null
    ui.partyPops = []
    ui.partyMarks = []
    ui.partyGuests = []
    if (party.guests.some((g) => g.type === 'visitor')) ui.visitorRevision++
    panel()
    note(byScent ? '茶话会开始啦，远处的朋友循着茶香入座啦' : '茶话会开始啦，点点客人回应心愿吧', 3)
    sound(2)
    return true
  }
  function partyTick(now, dt) {
    const p = ui.party
    if (!p) return
    const ids = new Set(p.guests.map((g) => g.id))
    // Nobody steps the guests, nor anyone while the bill is shown, but their
    // delight still passes.
    for (const a of animals) if (ids.has(a.id) || p.phase === 'result') a.joy = Math.max(0, a.joy - dt)
    for (const g of p.guests) {
      if (g.type !== 'visitor') continue
      const v = partyGuestActor(g)
      if (!v) continue
      v.joy = Math.max(0, (v.joy || 0) - dt)
      v.wave = Math.max(0, (v.wave || 0) - dt)
      v.cheer = Math.max(0, (v.cheer || 0) - dt)
    }
    if (p.phase === 'result') return
    stepAnimals(
      animals.filter((a) => !ids.has(a.id)),
      dt,
      s,
      s.player,
      ui.velocity > 3.4,
    )
    const removed = stepVisitors(visitors, s, dt, {
      player: s.player,
      playerActivity: null,
      chattingId: null,
      rides,
      elapsed,
      holdStay: true,
      blockedItems: p.area === 'island' ? p.seatKeys : null,
    })
    if (removed) {
      syncVisitorUiState()
      ui.visitorRevision++
    }
    if (p.phase === 'gather') {
      let all = true
      for (const g of p.guests) {
        const actor = partyGuestActor(g)
        if (!g.arrived && g.route && g.routeIndex < g.route.length && actor) {
          const walkSpeed = guestWalkSpeed(g, actor)
          let step = walkSpeed * dt
          while (step > 0 && g.routeIndex < g.route.length) {
            const wp = g.route[g.routeIndex]
            const dx = wp.x - actor.x,
              dz = wp.z - actor.z,
              len = Math.hypot(dx, dz)
            if (len <= step) {
              actor.x = wp.x
              actor.z = wp.z
              g.routeIndex++
              step -= len
              actor.moving = true
              if (g.type === 'visitor') actor.speed = walkSpeed
              else actor.run = 1
            } else {
              actor.x += (dx / Math.max(len, 1e-4)) * step
              actor.z += (dz / Math.max(len, 1e-4)) * step
              actor.angle = Math.atan2(dx, dz)
              actor.moving = true
              if (g.type === 'visitor') actor.speed = walkSpeed
              else actor.run = 1
              step = 0
            }
          }
          if (g.routeIndex >= g.route.length) {
            g.route = null
            g.arriveAt = now
          }
        }
        if (!g.arrived && g.arriveAt && now >= g.arriveAt) arriveGuest(g, actor)
        if (!g.arrived) all = false
      }
      if (all || now >= p.gatherUntil) {
        for (const g of p.guests) if (!g.arrived) arriveGuest(g, partyGuestActor(g))
        p.phase = 'hosting'
        p.hostingAt = now
        p.guests.forEach((g, i) => {
          g.nextWishAt = Math.max(g.nextWishAt, now + 800 + i * 360)
        })
        if (p.music && s.sound) {
          melody(MUSIC_SONG, 0.2)
          lastTune = now
        }
        note('大家入座啦，点点客人回应心愿吧', 3)
        sound(1)
      }
      return
    }
    const events = stepParty(p, now)
    if (ui.partyPops.length) ui.partyPops = ui.partyPops.filter((x) => now - x.at < 1500)
    const cup = ui.partyPour
    if (cup && now - cup.at > cup.ms * 1.1) stopPour(now)
    if (ui.partyPick && !p.guests.find((g) => g.id === ui.partyPick)?.wish) ui.partyPick = null
    for (const ev of events) {
      if (ev.type === 'cheer') {
        note('大家都端起了杯子，一起举杯吧！', 3)
        sound(2)
      } else if (ev.type === 'ending') {
        note('大家都心满意足啦！', 2.4)
        sound(2)
      } else if (ev.type === 'finish') {
        finishParty()
        return
      }
    }
    if (p.music && p.phase === 'hosting' && s.sound && now - lastTune > 2500) {
      melody(MUSIC_SONG, 0.2)
      lastTune = now
    }
  }
  function tapGuest(id) {
    const p = ui.party
    if (!p || p.phase !== 'hosting') return false
    // With the pot tilted, any tap means stop.
    if (ui.partyPour) return stopPour()
    const g = p.guests.find((x) => x.id === id)
    if (!g) return false
    if (g.done) {
      note(g.name + '已经心满意足啦')
      return false
    }
    if (!g.wish) {
      note(g.name + '正陶醉在茶香里…')
      return false
    }
    if (g.wish === 'tea') return startPour(g)
    ui.partyPick = ui.partyPick === id ? null : id
    sound()
    return true
  }
  // Tea is poured by hand: the first tap tilts the pot, the second stops it.
  function startPour(g) {
    const now = performance.now()
    ui.partyPick = null
    ui.partyPour = { id: g.id, at: now, ms: 1500 + Math.random() * 800 }
    g.wishUntil = Math.max(g.wishUntil, now + 3500)
    sound(1)
    return true
  }
  function stopPour(now = performance.now()) {
    const cup = ui.partyPour
    if (!cup) return false
    ui.partyPour = null
    return serveParty(cup.id, 'tea', Math.min(1, (now - cup.at) / cup.ms))
  }
  // The options on offer for the open wish, in the order the HUD shows them.
  function partyOptions() {
    const g = ui.party?.guests.find((x) => x.id === ui.partyPick)
    return g?.wish === 'treat' ? ui.party.treats : g?.wish === 'chat' ? Object.keys(TOPICS) : []
  }
  function partyChoose(choice) {
    const g = ui.party?.guests.find((x) => x.id === ui.partyPick)
    return !!g && partyOptions().includes(choice) && serveParty(g.id, g.wish, choice)
  }
  function cheer() {
    const p = ui.party
    if (!raiseCups(p, performance.now())) return false
    for (const g of p.guests) {
      const actor = partyGuestActor(g)
      if (actor) {
        actor.joy = g.type === 'visitor' ? 1.8 : 1.2
        if (g.type === 'visitor') actor.cheer = 2.0
      }
      pop(g.id, '干杯！', 'cheer')
    }
    note('干杯！茶会热度 +' + CHEER_HEAT, 2.6)
    sound(2)
    return true
  }
  function pop(guest, text, kind = '') {
    ui.partyPops.push({ key: guest + performance.now(), guest, text, kind, at: performance.now() })
  }
  function serveParty(id, kind, choice) {
    const p = ui.party
    if (!p) return false
    const res = serveWish(p, id, kind, choice, performance.now())
    if (!res.ok) {
      if (res.reason) note(res.reason)
      return false
    }
    const g = p.guests.find((x) => x.id === id)
    if (res.slip) sound(3)
    else if (res.fav || res.skill || res.done) sound(2)
    else sound(1)
    pop(id, '+' + res.gain + (res.combo > 1 ? ' 默契 ×' + res.combo : ''), res.slip ? 'slip' : res.skill || res.fav ? 'great' : '')
    ui.heart = {
      x: g.seat.x,
      z: g.seat.z,
      kind: g.type === 'visitor' ? '' : g.kind,
      seated: g.type !== 'visitor',
      lift: (g.lift || 0) + (g.type === 'visitor' ? 0.5 : 0),
      at: Date.now(),
    }
    const actor = partyGuestActor(g)
    if (actor && !res.slip) {
      actor.joy = g.type === 'visitor' ? 1.4 : 0.9
      if (g.type === 'visitor') {
        if (res.fav || res.skill || res.done) actor.cheer = 1.6
        else actor.wave = 1.4
      }
    }
    let line
    if (res.fav) {
      const name = res.kind === 'tea' ? TEAS[res.recipe]?.name : TREATS[res.recipe]?.name
      line = '哇，是' + name + '！' + g.name + '最喜欢这个啦！'
    } else if (res.slip) {
      line = res.kind === 'tea' ? '哎呀，茶倒太满，洒出来了…' : g.name + '吃着' + TREATS[res.recipe]?.name + '，好像想的是另一款'
    } else if (res.skill && res.kind === 'tea') line = '七分满，刚刚好！' + g.name + '捧着杯子笑了'
    else if (res.skill && res.kind === 'treat') line = '猜中啦！' + g.name + '想吃的就是' + TREATS[res.recipe]?.name
    else if (res.skill) line = g.name + '最爱聊' + TOPICS[choice] + '，说个不停'
    else if (res.kind === 'chat') {
      line = choose(chatsOf(g))
    } else if (res.kind === 'tea') {
      line = g.name + '喝了一口茶，露出满足的表情'
    } else {
      line = g.name + '开心地吃起了' + (TREATS[res.recipe]?.name || '点心')
    }
    if (res.done) line += ' · ' + g.name + '心满意足啦'
    note(line, 2.6)
    ui.partyPick = null
    return true
  }
  function partyAction() {
    const p = ui.party
    if (!p || p.phase !== 'hosting') return false
    if (ui.partyPour) return stopPour()
    if (p.cheer && !p.cheer.done && performance.now() <= p.cheer.until) return cheer()
    const guests = p.guests.filter((g) => !g.done && g.wish)
    if (!guests.length) {
      note('客人们正享受着茶香…')
      return false
    }
    const pick = guests.sort(
      (a, b) =>
        Math.hypot(a.seat.x - s.player.x, a.seat.z - s.player.z) -
        Math.hypot(b.seat.x - s.player.x, b.seat.z - s.player.z),
    )[0]
    return tapGuest(pick.id)
  }
  function finishParty() {
    const p = ui.party
    if (!p || p.phase === 'result') return false
    const summary = settleParty(p)
    summary.season = ui.season
    summary.day = ui.day
    const table = s[p.area]?.items?.[key(p.x, p.z)]
    if (table && isTeaTable(table.id)) {
      delete table.tea
      delete table.treats
    }
    let hadVisitor = false
    let syncNeeded = false
    for (const g of p.guests) {
      if (g.type === 'visitor') {
        hadVisitor = true
        const v = visitors.find((x) => x.id === g.id)
        if (v) {
          v.seated = false
          v.moving = false
          v.speed = 0
          v.route = []
          v.targetItem = null
          v.activity = null
          v.transition = null
          v.state = 'idle'
          v.timer = 1.2
          v.joy = 2.0
          v.cheer = 1.8
          adjustVisitorMood(v, g.mood >= 3 ? 25 : g.mood >= 2 ? 15 : 8)
          if (p.area === 'island') {
            const spot = nearestOpenTile(s, g.seat, 4) || g.returnPos
            if (spot) {
              v.x = spot.x
              v.z = spot.z
            }
          } else if (g.returnPos) {
            v.x = g.returnPos.x
            v.z = g.returnPos.z
            v.angle = g.returnPos.angle ?? v.angle
          }
          if (g.wasLeaving) {
            sendVisitorHome(v, s, v.leaveReason || 'done', visitors, s.player)
            syncNeeded = true
          } else {
            extendVisitorStay(v, VISITOR_INTERACT_EXTEND)
          }
        } else if (g.actor) {
          g.actor.seated = false
          g.actor.joy = 0.9
        }
        continue
      }
      const a = animals.find((x) => x.id === g.id)
      if (!a) continue
      a.seated = false
      a.goal = null
      a.moving = false
      a.run = 0
      a.follow = 0
      a.joy = 0.9
      if (a.home) {
        a.x = a.home.x
        a.z = a.home.z
      }
    }
    tuneStop?.()
    tuneStop = null
    tuneTimer = 0
    const outcome = journal.finishTea(summary)
    if (hadVisitor) ui.visitorRevision++
    if (syncNeeded) refreshVisitors(false, false)
    p.phase = 'result'
    p.result = { ...summary, ...outcome }
    ui.partyPick = null
    ui.partyPour = null
    ui.partyPops = []
    save(true)
    return true
  }
  function endParty() {
    const p = ui.party
    if (!p || p.phase === 'result') return false
    return finishParty()
  }
  function closePartyResult() {
    const p = ui.party
    if (!p || p.phase !== 'result') return false
    ui.party = null
    ui.partyMarks = []
    ui.partyPick = null
    sound()
    return true
  }
  function categories() {
    return s.inside
      ? ['家具', '地面', '墙体', '移动', '拆除']
      : ['地面', '家具', '地形', '植物', '庭院', '游乐园', '过山车', '电车', '墙体', '移动', '拆除']
  }
  function choices() {
    if (ui.tab === '电车' && !s.inside) return tramParts
    if (ui.tab === '地形') return landTools
    if (ui.tab === '家具') {
      const theme = themes.find((t) => t.name === ui.theme)
      if (theme?.items) return theme.items
      if (ui.sub === '陈列') return displays
      return ui.sub === '客厅' ? { ...journal.unlocked(), ...furniture[ui.sub] } : furniture[ui.sub] || {}
    }
    if (ui.tab === '庭院') return ui.sub === '园林' ? oriental : { ...journal.unlocked(), ...garden }
    if (ui.tab === '地面')
      return Object.fromEntries(
        Object.entries(floors)
          .filter(([k]) => !(s.inside && k === 'water'))
          .map(([k, v]) => [k, v[0]]),
      )
    return (
      {
        植物: plants,
        墙体: walls,
        游乐园: journal.unlockedFacilities(),
      }[ui.tab] || {}
    )
  }
  function clearRange() {
    ui.linking = false
    ui.trackFrom = null
    ui.range = false
    ui.plantFrom = ui.plantTo = null
    ui.plantCount = null
  }
  function tab(name, sub) {
    if (ui.coaster && name !== '过山车') return note('请先铺设过山车或放弃草稿')
    ui.lifted = null
    eraseDone.clear()
    clearRange()
    ui.tab = name
    ui.rot = 0
    const subs = name === '家具' ? furnitureSubs : name === '庭院' ? gardenSubs : null
    // A room always belongs to the original set, so picking one leaves any theme.
    if (sub) {
      ui.sub = sub
      ui.theme = themes[0].name
    } else if (subs && !subs.includes(ui.sub)) ui.sub = subs[0]
    ui.pick = Object.keys(choices())[0] || (name === '拆除' ? 'erase' : '')
    ui.target = null
    sound()
  }
  function theme(name) {
    if (ui.theme === name) return
    ui.theme = name
    ui.lifted = null
    clearRange()
    ui.rot = 0
    ui.pick = Object.keys(choices())[0] || ''
    ui.target = null
    sound()
  }
  function furnish() {
    if (ui.party || ui.crossing) return
    build()
    tab('家具', '客厅')
  }
  function build(move = false) {
    if (ui.party || ui.crossing) return
    if (ui.activity) leaveActivity(true, null, true)
    panel()
    clearRange()
    ui.mode = 'build'
    ui.camera = null
    ui.tool = 'hand'
    ui.seed = ''
    visitorsBeforeBuild = ui.visitorCount
    visitorTargetBeforeBuild = ui.visitorTarget
    facilitiesBeforeBuild = new Set(
      Object.entries(s.island?.items || {})
        .filter(([, o]) => o && isFacility(o))
        .map(([k]) => k),
    )
    tramsBeforeBuild = trams
    coasterCount = coaster.routes.size
    ui.visitorTags = []
    buildStart = JSON.stringify([areaKey(s), areaOf(s), s.house])
    history.length = 0
    ui.undo = 0
    const area = areaOf(s)
    ui.pan = s.inside ? { x: (area.w - 1) / 2, z: (area.h - 1) / 2 } : cell(s.player)
    if (move) {
      ui.tab = '选址'
      ui.pick = 'house'
      ui.rot = 0
      ui.target = null
      ui.pan = { x: s.house.x, z: s.house.z }
    } else tab(s.inside ? '家具' : '地面')
  }
  function finish(ride = false) {
    const start = ride && ui.coaster?.path[0]
    if (ui.coaster && !coaster.commit()) return
    resetMove()
    eraseDone.clear()
    clearRange()
    panel()
    ui.mode = 'walk'
    if (ui.chase) resetCamera()
    ui.lifted = null
    history.length = 0
    ui.undo = 0
    ui.target = null
    ui.toast = ''
    buildStart = null
    if (!s.inside) {
      journal.replenish()
      stampNewFacilityGrace(facilitiesBeforeBuild)
      const addedFacility = [...knownFacilityKeys].some((k) => !facilitiesBeforeBuild.has(k))
      const res = refreshVisitors(false, false, { wake: addedFacility })
      const gained = ui.visitorCount - visitorsBeforeBuild
      const targetGained = ui.visitorTarget - visitorTargetBeforeBuild
      if (coaster.routes.size > coasterCount) {
        note('过山车建好啦！空手点车站的小车，或靠近按 E 乘坐', 3.4)
      } else if (res.pending > 0 && (targetGained > 0 || addedFacility)) {
        note(`新设施建好啦！预计将陆续吸引 ${res.pending} 位访客前来游玩`, 3.4)
      } else if (gained > 0) {
        note(`新设施吸引了 ${gained} 位新访客正赶来游玩！当前访客 ${ui.visitorCount} 位`, 3.4)
      } else if (tramsBeforeBuild && trams.lines.length > tramsBeforeBuild.lines.length) {
        note('有轨电车通车啦！空手点站牌或停靠的电车就能乘车', 3.4)
      }
    }
    tramsBeforeBuild = null
    if (start) {
      const station = itemAt(s.island, start.x, start.z)
      const landing = [{ x: 0, z: 1 }, { x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: -1 }]
        .map(({ x, z }) => ({ x: start.x + x, z: start.z + z }))
        .find(({ x, z }) => walkable(s, x, z) && !itemAt(s.island, x, z) &&
          levelAt(s.island, x, z) === levelAt(s.island, start.x, start.z))
      teleport(landing || coaster.routes.get(station.station).sections[1])
      enterActivity(station)
    }
    save(true)
    sound(2)
  }
  function cancelBuild() {
    if (ui.mode !== 'build') return false
    coaster.discard()
    if (buildStart) {
      const [areaName, area, house] = JSON.parse(buildStart)
      s[areaName] = area
      s.house = house
      trams = tramsBeforeBuild
      coaster.refresh()
      tramsBeforeBuild = null
      ui.shapeRevision++
    }
    buildStart = null
    resetMove()
    eraseDone.clear()
    clearRange()
    panel()
    ui.mode = 'walk'
    if (ui.chase) resetCamera()
    ui.lifted = null
    history.length = 0
    ui.undo = 0
    ui.target = null
    ui.toast = ''
    change()
    save(true)
    sound(1)
    note('已取消本次建造')
    return true
  }
  function snapshot() {
    if (stroke) return
    if (history.length >= 35) history.shift()
    history.push(JSON.stringify([areaKey(s), areaOf(s), s.house]))
    ui.undo = history.length
  }
  function undo() {
    if (ui.coaster) return coaster.undo()
    if (ui.trackFrom) {
      ui.trackFrom = null
      return
    }
    if (ui.lifted) {
      tab('移动')
      return
    }
    if (ui.plantFrom) {
      range(false, '已取消范围种植')
      return
    }
    if (!history.length) return
    eraseDone.clear()
    const [areaName, area, house] = JSON.parse(history.pop())
    s[areaName] = area
    s.house = house
    if (!s.inside) {
      trams = tramNetwork(area)
      coaster.refresh()
    }
    ui.shapeRevision++
    ui.undo = history.length
    change()
    sound(1)
    ui.toast = ''
  }
  function reliefPlan(p) {
    const goal = stroke && strokeLevel !== null ? strokeLevel : brushLevel(s.island, p, ui.pick)
    const ids = reliefEdits(s, p, ui.brush, goal, ui.pick)
    return { goal, ids }
  }
  function platformTarget(p) {
    const stop = platforms.get(key(p.x, p.z))
    return stop ? cell(stop) : p
  }
  function buildTarget(p) {
    return !s.inside && ui.tab === '移动' && !ui.lifted ? platformTarget(p) : p
  }
  // Demolition uses the same square brush as terrain. Protected objects are
  // skipped even when the brush also covers removable cells, and cells touched
  // earlier in the same stroke are ignored so one drag cannot erase the rail
  // left by a stop or paint the water revealed under a removed bridge.
  function demolishPlan(p) {
    if (!stroke) eraseDone.clear()
    const a = areaOf(s)
    const { x1, x2, z1, z2 } = brushBounds(a, p, ui.brush)
    const plain = s.inside ? 'oak' : 'grass'
    const items = new Map(),
      grounds = new Map()
    let reason = '',
      water = false
    for (let z = z1; z <= z2; z++)
      for (let x = x1; x <= x2; x++) {
        if (onStair(s, x, z, true) || eraseDone.has(key(x, z))) continue
        const at = s.inside ? { x, z } : platformTarget({ x, z })
        const { x: tx, z: tz } = at
        if (eraseDone.has(key(tx, tz))) continue
        if (atHome(s, tx, tz)) {
          reason ||= '在房屋菜单中为小屋选址'
          continue
        }
        const o = itemAt(a, tx, tz)
        if (o) {
          if (isCoaster(o) && !items.has(key(o.x, o.z))) {
            for (const part of coaster.routes.get(o.station)?.sections || [o])
              items.set(key(part.x, part.z), a.items[key(part.x, part.z)])
            continue
          }
          const blocked =
            o.id === 'bridge' && !o.tram && dist(s.player, at) < 0.72
              ? '先从桥上走开吧'
              : o.show?.length
                ? '先把里面的鱼虫取出来吧'
                : binCount(o.bin)
                  ? '先把回收箱里的东西取出来吧'
                  : o.tea || o.treats?.length
                    ? '先把桌上的茶点取下来吧'
                    : o.dishes?.length
                      ? '先把摆好的菜品收起来吧'
                      : ''
          if (blocked) {
            reason ||= blocked
            continue
          }
          items.set(key(o.x, o.z), o)
          continue
        }
        const soil = ground(a, tx, tz)
        if (soil === plain) continue
        grounds.set(key(tx, tz), { x: tx, z: tz })
        if (soil === 'water') water = true
      }
    return { items: [...items.values()], grounds: [...grounds.values()], reason, water }
  }
  function demolishAt(p) {
    const a = areaOf(s),
      plan = demolishPlan(p)
    if (!plan.items.length && !plan.grounds.length) return false
    snapshot()
    let rails = false
    for (const o of plan.items) {
      const cells = tiles(o)
      if (isTrack(o)) rails = true
      if (o.id === 'tramStop') put(a, 'tramTrack', o.x, o.z)
      else if (o.id === 'bridge' && o.tram) delete o.tram
      else delete a.items[key(o.x, o.z)]
      for (const [x, z] of cells) eraseDone.add(key(x, z))
    }
    const plain = s.inside ? 'oak' : 'grass'
    for (const c of plan.grounds) paint(a, c.x, c.z, plain)
    if (plan.water) ui.shapeRevision++
    if (rails) trams = tramNetwork(a)
    if (plan.items.some(isCoaster)) coaster.refresh()
    sound(0)
    change()
    ui.toast = ''
    return true
  }
  function problem(p) {
    p = buildTarget(p)
    const { x, z } = p,
      a = areaOf(s),
      id = ui.pick,
      o = itemAt(a, x, z)
    if (!inside(a, x, z)) return '超出可建范围了'
    if (ui.tab === '移动' && ui.lifted?.id === 'stairs') return stairProblem(s, { x, z, rot: ui.rot })
    if (ui.tab === '移动' && !ui.lifted && onStair(s, x, z, true)) return ''
    if (onStair(s, x, z, true)) return '请保留楼梯和落脚处'
    if (ui.tab === '过山车') return coaster.plan(p).error || ''
    if (ui.tab === '地形') {
      const { goal, ids } = reliefPlan(p)
      if (ids.length) return ''
      if (isTrack(o) || isCoaster(o)) return '请先拆除轨道再调整高度'
      if (atHome(s, x, z) || dist(entry(s), p) < 0.1) return '房子和门前台阶需要平地'
      if (goal < 0 && (x === 0 || z === 0 || x === a.w - 1 || z === a.h - 1)) return '最外圈不能低于海面'
      if (levelAt(a, x, z) === goal) return ui.pick === 'flatten' ? '这里已经是平地' : '已达高度限制'
      return '请移动跨格物件或用更大的笔刷'
    }
    if (ui.tab === '移动' && !ui.lifted) {
      if (atHome(s, x, z)) return '在房屋菜单中为小屋选址'
      if (!o || o.id === 'hole') return '点击要移动的物件'
      if (isCoaster(o)) return '到「过山车」点选整条线路再调整吧'
      if (o.id === 'bridge' && o.tram) return '拆掉桥上的轨道后才能移动栈桥'
      if (o.id === 'bridge' && dist(s.player, p) < 0.72) return '先从桥上走开吧'
      return ''
    }
    if (ui.tab === '拆除') {
      const plan = demolishPlan(p)
      return plan.items.length || plan.grounds.length ? '' : plan.reason
    }
    if (ui.tab === '地面') {
      if (id === 'water' && (o || atHome(s, x, z) || dist(s.player, p) < 0.72 || dist(entry(s), p) < 0.6))
        return '水面需要空地'
      if (o?.id === 'bridge' && id !== 'water') return '请先拆除栈桥'
      return ''
    }
    if (ui.tab === '游乐园' && !id) return '先去「小岛手账 → 手作」解锁游乐设施吧'
    if (!ui.lifted && !['拆除', '移动', '地面', '地形'].includes(ui.tab) && !id) return '没有可摆放的物件'
    if ((handmade[id] || facilities[id]) && !ui.lifted && !s.journal.known.includes(id))
      return '请先在「小岛手账 → 手作」解锁后再摆放'
    return canBuild(s, id, x, z, ui.rot, ui.lifted)
  }
  function buildAt(p) {
    if (ui.tab === '过山车') return coaster.tap(cell(p), stroke)
    p = buildTarget(p)
    const a = areaOf(s),
      { x, z } = p,
      id = ui.pick,
      o = itemAt(a, x, z)
    ui.target = cell(p)
    if ((handmade[id] || facilities[id]) && !ui.lifted && !s.journal.known.includes(id)) return false
    const msg = problem(p)
    if (msg) {
      note(msg)
      sound(3)
      return false
    }
    if (ui.tab === '移动' && !ui.lifted) {
      if (onStair(s, x, z, true)) {
        const pose = { ...stairPose(a) }
        ui.lifted = { id: 'stairs', ...pose }
        ui.pick = 'stairs'
        ui.rot = pose.rot
        ui.target = { x: pose.x, z: pose.z }
        sound()
        ui.toast = ''
        return true
      }
      ui.lifted = o
      ui.pick = o.id
      ui.rot = o.rot || 0
      sound()
      ui.toast = ''
      return true
    }
    if (ui.tab === '地面' && ground(a, x, z) === id) return false
    if (ui.tab === '拆除') return demolishAt(p)
    snapshot()
    if (ui.tab === '地面' && (id === 'water' || ground(a, x, z) === 'water')) ui.shapeRevision++
    if (ui.tab === '地形') {
      const { goal, ids } = reliefPlan(p)
      for (const id of ids) a.heights[id] = goal
      strokeLevel = goal
      ui.shapeRevision++
      change()
      ui.toast = ''
      sound(1)
      return true
    }
    const railEdit = tramParts[id]
    if (id === 'tramTrack' && o?.id === 'bridge') {
      if (ui.lifted) {
        delete a.items[key(ui.lifted.x, ui.lifted.z)]
        tab('移动')
      }
      o.tram = true
    } else if (ui.lifted?.id === 'stairs') {
      a.stairs = { x, z, rot: ui.rot }
      tab('移动')
    } else if (ui.lifted) {
      const item = ui.lifted
      if (item.id === 'tramStop') put(a, 'tramTrack', item.x, item.z)
      else delete a.items[key(item.x, item.z)]
      put(a, id, x, z, ui.rot, { ...item, x, z, rot: ui.rot })
      tab('移动')
    } else if (ui.tab === '地面') paint(a, x, z, id)
    else if (id === 'house') {
      s.house.x = x
      s.house.z = z
      change()
      finish()
      note('新家选址完成，地图可快速回家')
      return true
    } else if (isCrop({ id })) plantSeedling(id, x, z, ui.rot)
    else put(a, id, x, z, ui.rot)
    if (railEdit) trams = tramNetwork(a)
    sound(0)
    change()
    ui.toast = ''
    return true
  }
  function fallbackTrackCells(from, to) {
    const a = s.island,
      cells = [from]
    let x = from.x,
      z = from.z
    const sx = Math.sign(to.x - x),
      sz = Math.sign(to.z - z)
    while (x !== to.x) {
      x += sx
      if (inside(a, x, z)) cells.push({ x, z })
    }
    while (z !== to.z) {
      z += sz
      if (inside(a, x, z)) cells.push({ x, z })
    }
    return cells
  }
  // Two-tap linking picks a shortest same-height route with as few bends as
  // possible. Existing rails may only be joined at the two chosen endpoints,
  // each new tile keeps the line a single chain (no branches or self-touching
  // ladders), and a failed plan returns the attempted cells so the preview
  // can turn red.
  function linkTrackPlan(from, to) {
    const a = s.island
    const fail = (cells = fallbackTrackCells(from, to)) => ({ cells, error: '当前终点无法连线' })
    const level = levelAt(a, from.x, from.z)
    const at = (x, z) => a.items[key(x, z)]
    const isExisting = (x, z) => isTrack(at(x, z))
    const startExisting = isExisting(from.x, from.z)
    const endExisting = isExisting(to.x, to.z)
    const base = { ...s, island: { ...a, items: { ...a.items } } }
    const dirs = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]
    const neighbors = (x, z) => dirs.map(([dx, dz]) => [x + dx, z + dz])
    const adjacentEnd = (x, z) => endExisting && Math.abs(x - to.x) + Math.abs(z - to.z) === 1
    if (!startExisting) {
      if (canBuild(base, 'tramTrack', from.x, from.z)) return fail()
      for (const [nx, nz] of neighbors(from.x, from.z))
        if (isExisting(nx, nz) && (nx !== to.x || nz !== to.z)) return fail()
    }
    const start = {
      x: from.x,
      z: from.z,
      dir: -1,
      g: 0,
      f: Math.abs(to.x - from.x) + Math.abs(to.z - from.z),
      order: 0,
      parent: null,
    }
    const heap = [start]
    const best = new Map([[`${from.x},${from.z},-1`, 0]])
    let seq = 0
    while (heap.length) {
      const node = heapPop(heap)
      if (best.get(`${node.x},${node.z},${node.dir}`) < node.g) continue
      if (node.x === to.x && node.z === to.z) {
        const path = []
        for (let n = node; n; n = n.parent) path.push({ x: n.x, z: n.z })
        path.reverse()
        const preview = { ...s, island: { ...a, items: { ...a.items } } }
        const edits = []
        for (const p of path) {
          if (levelAt(a, p.x, p.z) !== level) return fail(path)
          const k = key(p.x, p.z),
            o = preview.island.items[k]
          if (isTrack(o)) continue
          if (canBuild(preview, 'tramTrack', p.x, p.z)) return fail(path)
          if (o?.id === 'bridge') preview.island.items[k] = { ...o, tram: true }
          else put(preview.island, 'tramTrack', p.x, p.z)
          edits.push(preview.island.items[k])
        }
        return { cells: path, edits }
      }
      const pathSet = new Set()
      for (let n = node; n; n = n.parent) pathSet.add(key(n.x, n.z))
      // A new tile next to the existing destination rail must finish the link
      // there; continuing would branch out of that rail.
      const forcedEnd = !isExisting(node.x, node.z) && adjacentEnd(node.x, node.z)
      for (let dir = 0; dir < 4; dir++) {
        const [dx, dz] = dirs[dir],
          nx = node.x + dx,
          nz = node.z + dz
        if (forcedEnd && (nx !== to.x || nz !== to.z)) continue
        if (!inside(a, nx, nz) || levelAt(a, nx, nz) !== level) continue
        const nk = key(nx, nz)
        if (pathSet.has(nk)) continue
        const existing = isExisting(nx, nz)
        let touchesOther = false
        for (const [mx, mz] of neighbors(nx, nz)) {
          if (!pathSet.has(key(mx, mz)) || (mx === node.x && mz === node.z)) continue
          touchesOther = true
          break
        }
        if (touchesOther) continue
        if (existing) {
          if (nx !== to.x || nz !== to.z) continue
        } else {
          if (canBuild(base, 'tramTrack', nx, nz)) continue
          let blocked = false
          for (const [mx, mz] of neighbors(nx, nz)) {
            if (!isExisting(mx, mz)) continue
            const isStart = mx === from.x && mz === from.z
            const isEnd = mx === to.x && mz === to.z
            if (isStart) {
              if (!(startExisting && node.x === from.x && node.z === from.z)) blocked = true
            } else if (isEnd) {
              if (!endExisting) blocked = true
            } else blocked = true
            if (blocked) break
          }
          if (blocked) continue
        }
        const g = node.g + 1 + (node.dir !== -1 && node.dir !== dir ? 0.55 : 0)
        const state = `${nx},${nz},${dir}`
        const seen = best.get(state)
        if (seen !== undefined && seen <= g) continue
        best.set(state, g)
        heapPush(heap, {
          x: nx,
          z: nz,
          dir,
          g,
          f: g + Math.abs(to.x - nx) + Math.abs(to.z - nz),
          order: ++seq,
          parent: node,
        })
      }
    }
    return fail()
  }
  // Plan against a scratch item layer so a bad span never builds half a line.
  // Drag and two-tap builds both preserve existing stops and bridge decks.
  function trackPlan(from, to) {
    const a = s.island
    from = cell(from)
    to = cell(to)
    const linking = ui.linking && (from.x !== to.x || from.z !== to.z)
    if (!inside(a, from.x, from.z) || !inside(a, to.x, to.z))
      return { cells: [], error: linking ? '当前终点无法连线' : '超出可建范围了' }
    if (linking) return linkTrackPlan(from, to)
    const cells = [from, ...wallPath(from, to)]
    const preview = { ...s, island: { ...a, items: { ...a.items } } }
    const edits = []
    for (const p of cells) {
      if (levelAt(a, p.x, p.z) !== levelAt(a, from.x, from.z)) return { cells, error: '轨道需要同一高度，请先整平' }
      const k = key(p.x, p.z), o = a.items[k]
      if (isTrack(o)) continue
      const error = canBuild(preview, 'tramTrack', p.x, p.z)
      if (error) return { cells, error }
      if (o?.id === 'bridge') preview.island.items[k] = { ...o, tram: true }
      else put(preview.island, 'tramTrack', p.x, p.z)
      edits.push(preview.island.items[k])
    }
    return { cells, edits }
  }
  function layTrack(from, to, dragging = false) {
    if (s.inside || ui.mode !== 'build' || ui.tab !== '电车' || ui.pick !== 'tramTrack') return false
    const { edits, error } = trackPlan(from, to)
    if (error) {
      note(error)
      return false
    }
    ui.toast = ''
    if (edits.length) {
      snapshot()
      for (const o of edits) s.island.items[key(o.x, o.z)] = o
      trams = tramNetwork(s.island)
      change()
      if (!stroke) sound(0)
      if (dragging) stroke = true
    }
    return true
  }
  // Crops have to be grown; trees and flowers are scenery and arrive in bloom.
  function plantPicked({ x, z }) {
    if (isCrop({ id: ui.pick })) plantSeedling(ui.pick, x, z, ui.rot)
    else put(areaOf(s), ui.pick, x, z, ui.rot)
  }
  // Batch planting on the plant page. A brush stroke plants every free cell it
  // crosses and quietly passes over the rest, so one stroke is one undo step.
  function plantAt(p) {
    if (ui.tab !== '植物' || ui.range) return false
    run ||= { planted: 0, skipped: 0 }
    if (problem(p)) {
      run.skipped++
      return false
    }
    snapshot()
    plantPicked(p)
    run.planted++
    if (performance.now() - lastPlantSound > 90) {
      lastPlantSound = performance.now()
      sound(0)
    }
    change()
    return true
  }
  // Range mode marks a rectangle between two taps and plants nothing until a
  // third tap on the same cell confirms, so the preview can be adjusted freely.
  function plantPlan(from, to) {
    const cells = []
    let planted = 0,
      skipped = 0
    for (let z = Math.min(from.z, to.z); z <= Math.max(from.z, to.z); z++)
      for (let x = Math.min(from.x, to.x); x <= Math.max(from.x, to.x); x++) {
        const ok = !problem({ x, z })
        cells.push({ x, z, ok })
        if (ok) planted++
        else skipped++
      }
    return { cells, planted, skipped }
  }
  function range(on, text = '') {
    clearRange()
    ui.range = !!on
    sound()
    if (text) note(text)
  }
  function plantRange() {
    const plan = plantPlan(ui.plantFrom, ui.plantTo)
    if (plan.planted) {
      snapshot()
      for (const c of plan.cells) if (c.ok) plantPicked(c)
      change()
    }
    range(false, plan.planted ? '种下 ' + plan.planted + ' 株' + (plan.skipped ? '，跳过 ' + plan.skipped + ' 格' : '') : '这一片没有能种的位置')
    return plan.planted
  }
  function rangeTap(p) {
    const c = cell(p),
      from = ui.plantFrom
    ui.target = c
    if (from && c.x === from.x && c.z === from.z) return range(false, '已取消范围种植')
    if (!from) ui.plantFrom = c
    else if (!ui.plantTo || c.x !== ui.plantTo.x || c.z !== ui.plantTo.z) ui.plantTo = c
    else return plantRange()
    // The tray shows the next step and the counts, so no toast is needed here.
    const plan = plantPlan(ui.plantFrom, ui.plantTo || ui.plantFrom)
    ui.plantCount = { planted: plan.planted, skipped: plan.skipped }
  }
  function zoom(delta) {
    ui.zoom = s.zoom = clamp(s.zoom + delta, 0.7, 1.55)
    dirty = true
  }
  function pan(x, z) {
    const a = areaOf(s)
    ui.pan.x = clamp(ui.pan.x + x, 0, a.w - 1)
    ui.pan.z = clamp(ui.pan.z + z, 0, a.h - 1)
  }
  function rainWater(now = Date.now()) {
    if (ui.weather !== 'rain') return 0
    let watered = 0
    for (const o of Object.values(s.island.items)) {
      if (isPlant(o) && o.ready && !o.wet && water(o, now)) watered++
    }
    if (watered) {
      mature(s, now)
      change(false)
    }
    return watered
  }
  function syncWeather(now = Date.now(), announceRain = false) {
    const prev = ui.weather
    const w = weatherAt(s, now)
    ui.weather = w.id
    ui.weatherName = w.name
    ui.weatherTip = w.tip
    if (w.id === 'rain') {
      const watered = rainWater(now)
      if (announceRain && prev !== 'rain' && !s.inside && !ui.panel && !ui.party)
        note(watered ? `下起小雨啦，自动浇灌了 ${watered} 株作物` : '海岛下起小雨啦，户外作物会自动浇水', 3)
    }
    return w
  }
  function weatherForecast(now = Date.now()) {
    return weatherForecastList(s, now)
  }
  function updateClock(now = Date.now()) {
    const time = islandTime(s, now)
    if (ui.season !== time.season) change()
    Object.assign(ui, time)
    syncWeather(now, true)
  }
  function advanceTime() {
    s.fastForward += 3
    updateClock()
    sound(1)
    note('岛上时间快进了 3 小时 · ' + ui.weatherName)
    save(true)
  }
  function tick(dt, now) {
    // Resolve brief contacts on narrow fences even at low frame rates.
    if (ui.air && dt > 0.021) {
      const count = Math.ceil(dt / 0.02)
      for (let i = 0; i < count; i++) tick(dt / count, now)
      return
    }
    if (now > toastUntil) ui.toast = ''
    if (ui.panel) return
    elapsed += dt
    if (ui.mode !== 'build' && !s.inside) {
      for (const line of trams.lines) stepTram(line, dt)
      if (ui.activity?.kind === 'tram') syncPassenger()
    }
    if (ui.transition) {
      ui.transition.elapsed += dt
      if (ui.transition.elapsed >= ui.transition.duration) ui.transition = null
    }
    ui.boost = Math.max(0, ui.boost - dt)
    ui.bait = Math.max(0, ui.bait - dt)
    ui.nectar = Math.max(0, ui.nectar - dt)
    wait = Math.max(0, wait - dt)
    const swingDuration = ui.tool === 'hand' ? 0.45 : ui.tool === 'can' ? 0.76 : 0.54
    ui.swing = Math.max(0, ui.swing - dt / swingDuration)
    if (!ui.swing) ui.shake = null
    if (now - lastGrowth > 1000) {
      lastGrowth = now
      updateClock()
      if (journal.renew()) {
        ui.mapRevision++
        dirty = true
      }
      if (mature(s)) change(false)
    }
    if (now - saveTime > 2300) {
      saveTime = now
      save()
    }
    stepInsects(insects, elapsed, ui.hour, s)
    // Animals live on the island whether or not the player is indoors. A
    // running player scares the shy ones; tiptoeing up to them does not.
    // Invited guests are seated by the tea party while it is running.
    if (ui.party) partyTick(now, dt)
    else {
      stepAnimals(animals, dt, s, s.player, ui.velocity > 3.4)
      if (ui.mode !== 'build') {
        const arrived = []
        const departed = []
        const prevPhase = visitorCycle.phase
        const prevQuietSec = ui.visitorQuietLeft
        let enteredQuiet = false
        const removed = stepVisitors(visitors, s, dt, {
          player: s.player,
          playerActivity: ui.activity,
          chattingId: ui.visitorChat?.id || null,
          selfie: currentSelfieContext(),
          rides,
          elapsed,
          arrival: visitorCycle,
          arrived,
          departed,
          onQuietStart: () => {
            enteredQuiet = true
          },
          facilityGrace,
          rideBoardedAt,
        })
        syncSelfieFriends()
        const phaseChanged = visitorCycle.phase !== prevPhase
        const nextQuietSec = visitorCycle.phase === 'quiet' ? Math.max(0, Math.ceil(visitorCycle.quietLeft || 0)) : 0
        const quietTicked = visitorCycle.phase === 'quiet' && nextQuietSec !== prevQuietSec
        if (removed || arrived.length || departed.length || phaseChanged || enteredQuiet) {
          if (ui.visitorChat && !visitors.some((v) => v.id === ui.visitorChat.id && v.state !== 'leaving')) {
            ui.visitorChat = null
          }
          const { live } = syncVisitorUiState()
          ui.visitorRevision++
          const canToast = !s.inside && !ui.panel && !ui.party && !ui.camera && !ui.visitorChat && !ui.toast
          if (arrived.length) {
            journal.noteVisitorPeak(live)
            if (canToast) {
              note(`「${arrived[0].name}」穿过街口来到小岛游玩啦！（当前 ${live} 位访客）`, 2.8)
            }
          } else if (enteredQuiet) {
            if (canToast) {
              note('客人们都心满意足地回城啦，享受一会儿海风独处时光吧～', 3.0)
            }
          } else if (departed.length && canToast) {
            note(
              live > 0
                ? `「${departed[0].name}」玩得很开心，挥手道别准备回城啦（当前 ${live} 位访客）`
                : `「${departed[0].name}」玩得很开心，正准备回城，小岛很快就要安静下来啦～`,
              2.8,
            )
          }
        } else if (quietTicked) {
          ui.visitorQuietLeft = nextQuietSec
          if (ui.panel === 'visitors') ui.visitorRevision++
        }
      }
    }
    if (ui.fishing) {
      if (now > ui.fishing.biteAt + 3000) {
        ui.fishing = null
        note('鱼跑了，再来一次吧')
      } else if (!ui.fishing.bite && now > ui.fishing.biteAt) {
        ui.fishing.bite = true
        sound(2)
        note('咬钩了！快收竿', 3)
      }
    }
    const p = s.player
    const crossing = ui.crossing
    if (crossing) {
      crossing.elapsed += dt
      if (!crossing.switched) {
        const dest = entry(s),
          start = crossing.start
        const t = Math.min(1, crossing.elapsed / 0.39)
        p.x = start.x + (dest.x - start.x) * t
        p.z = start.z + (dest.z - start.z) * t
        ui.moving = true
        ui.velocity = 1.86
        if (crossing.elapsed >= 0.39) {
          crossing.switched = true
          door()
          p.angle = s.inside ? Math.PI : 0
          hint()
        }
      }
      if (crossing.elapsed >= 0.68) {
        resetMove()
        ui.crossing = null
      }
      return
    }
    let { dx, dz } = movementInput()
    const input = Math.hypot(dx, dz)
    if (ui.mode === 'build') {
      if (input > 0.06) pan(dx * dt * 8, dz * dt * 8)
      return
    }
    if (ui.camera) {
      const dy = Number(keys.has('KeyQ')) - Number(keys.has('KeyE'))
      if (input > 0.06 || dy) panCamera(dx * dt * 1.4, dz * dt * 1.4, dy * dt * 1.2)
      if (ui.activity) {
        const actObj = activityItem()
        if (actObj) {
          if (advanceActivity(actObj, dt)?.done) {
            const land = localToWorld(actObj, 0, 1.35)
            leaveActivity(true, cell(land), false)
          }
        } else leaveActivity(true, null, true)
      }
      ui.moving = false
      ui.velocity = 0
      return
    }
    if (ui.activity) {
      const actObj = activityItem()
      if (!actObj) {
        leaveActivity(true, null, true)
      } else if (input > 0.12 && ui.activity.age > 0.18) {
        leaveActivity()
      } else {
        if (advanceActivity(actObj, dt)?.done) {
          const land = localToWorld(actObj, 0, 1.35)
          ui.heart = { x: land.x, z: land.z, lift: 0.75, at: Date.now() }
          sound(2)
          leaveActivity(true, cell(land), false)
          return
        }
        ui.moving = false
        ui.velocity = 0
        if (now - lastHint > 95) {
          hint()
          lastHint = now
        }
        return
      }
    }
    const chase = ui.chase && !s.inside
    const manual = input > 0.06
    if (manual) {
      clearRoute()
      if (ui.visitorChat) ui.visitorChat = null
    }
    else if (visit && !ui.air) meet()
    if (route.length) {
      if (!walkable(s, route[0].x, route[0].z)) {
        const replacement = goNear(s, route.at(-1))
        if (!replacement?.length) clearRoute()
        else route = replacement
      }
      if (route.length) {
        dx = route[0].x - p.x
        dz = route[0].z - p.z
      }
    }
    const area = areaOf(s)
    const air = ui.air
    ui.landing = Math.max(0, ui.landing - 6 * dt)
    if (air) {
      air.age += dt
      air.y += air.speed * dt - (air.gravity * dt * dt) / 2
      air.speed -= air.gravity * dt
      dx = air.vx
      dz = air.vz
    }
    // Chase view uses camera-relative movement: WASD and the stick pick a
    // direction on screen, and the character turns to face where it walks.
    if (chase && manual && !air) {
      const move = chaseMove(dx, dz)
      dx = move.x
      dz = move.z
    }
    const slow = ui.gentle || keys.has('ShiftLeft') || keys.has('ShiftRight')
    let step = dt * (slow ? 2.75 : ui.boost > 0 ? 7 : 5.6)
    const len = Math.hypot(dx, dz)
    const prevX = p.x,
      prevZ = p.z
    if (len > 0.06) {
      if (ui.fishing) ui.fishing = null
      if (route.length) step = Math.min(step, len)
      else if (air) step = dt * len
      else step *= Math.min(1, len)
      p.angle = Math.atan2(dx, dz)
      const x = p.x + (dx * step) / len,
        z = p.z + (dz * step) / len
      const pass = (x, z) => {
        const cx = round(x),
          cz = round(z)
        if (!inside(area, cx, cz)) return false
        const floor = elevation(area, cx, cz)
        if (!walkable(s, cx, cz)) {
          if (!air || s.inside || atHome(s, cx, cz)) return false
          const item = itemAt(area, cx, cz)
          if (ground(area, cx, cz) === 'water') return air.y > floor + 0.05
          return ['fence', 'rails', 'stonewall', 'hedge', 'stump'].includes(item?.id) && air.y > floor + 0.77
        }
        if (air) return air.y + 0.025 >= floor
        return canStep(area, p, cx, cz)
      }
      if (route.length && pass(x, z)) {
        p.x = x
        p.z = z
      } else {
        if (pass(x + Math.sign(dx) * 0.139, p.z)) p.x = x
        if (pass(p.x, z + Math.sign(dz) * 0.139)) p.z = z
      }
      if (!s.inside) {
        p.x = clamp(p.x, -0.36, area.w - 0.64)
        p.z = clamp(p.z, -0.36, area.h - 0.64)
      }
      dirty = true
      const gate = entry(s)
      const toward = s.inside ? 1 : -1
      if (
        !air &&
        !s.upstairs &&
        input > 0.06 &&
        dz * toward > Math.abs(dx) * 0.65 &&
        Math.abs(p.x - gate.x) < 0.51 &&
        (p.z - gate.z) * toward >= (s.inside ? 0.065 : -0.26) &&
        Math.abs(p.z - gate.z) < 0.51
      ) {
        crossDoor()
        return
      }
    }
    if (!s.inside) {
      const hit = (manual || air) && len > 0.06 ? airWallHit(area, p.x, p.z, dx, dz) : null
      if (hit) {
        const power = Math.min(1, (ui.airWall?.side === hit.side ? ui.airWall.power : 0.25) + dt * 5.5)
        ui.airWall = { ...hit, power }
        if (manual && !air) {
          airWallPush += dt
          if (airWallPush >= 0.22 && now - lastAirWallNote > 4500) {
            lastAirWallNote = now
            note('已到达可建范围边界，前方街区暂不可访问', 2.4)
          }
        }
      } else {
        airWallPush = 0
        if (ui.airWall) {
          const next = ui.airWall.power - dt * 3.2
          ui.airWall = next > 0.015 ? { ...ui.airWall, power: next } : null
        }
      }
    } else if (ui.airWall) {
      airWallPush = 0
      ui.airWall = null
    }
    // Climbing takes a sustained push into the steps, never a sideways pass.
    // A tap, or a stick still held from the last climb, would otherwise bounce
    // between floors.
    let onSteps = false,
      climbX = 0,
      climbZ = -1
    if (s.inside && s.loft) {
      const ascent = stairAscent(stairPose(area)),
        landing = stairLanding(s)
      onSteps =
        onStair(s, round(p.x), round(p.z), true) &&
        (p.x - landing.x) * ascent.x + (p.z - landing.z) * ascent.z > 0.18
      climbX = ascent.x
      climbZ = ascent.z
    }
    if (input <= 0.06) stairRest += dt
    else stairRest = 0
    if (stairRest >= 0.2) stairArmed = true
    if (!onSteps) stairTold = false
    if (
      onSteps &&
      !air &&
      input > 0.06 &&
      dx * climbX + dz * climbZ > Math.abs(dx * climbZ - dz * climbX) &&
      stairArmed
    )
      stairPush += dt
    else {
      if (stairPush && onSteps && !air && !stairTold) {
        stairTold = true
        note('朝楼梯按住方向走，就能' + (s.upstairs ? '下楼' : '上楼'))
      }
      stairPush = 0
    }
    if (stairPush >= 0.3) {
      stairPush = 0
      stairRest = 0
      stairArmed = false
      changeFloor()
      return
    }
    // The press itself plants one; holding on sows the next cell ahead as the
    // player walks, so a row never waits for the swing of the previous sprout.
    const held = keys.has('KeyE') || actHeld
    if (!held) tending = ''
    if (held && !s.inside && !air) {
      if (ui.seed) sow()
      else if (tending) tend()
    }
    if (air) {
      const walk = walkable(s, round(p.x), round(p.z))
      if (walk) air.safe = { x: p.x, z: p.z }
      const floor = elevation(area, p.x, p.z)
      if (air.speed < 0 && air.y <= floor + (walk ? 1e-6 : 0.05)) {
        finishJump()
        sound(1)
      }
    }
    ui.velocity = Math.hypot(p.x - prevX, p.z - prevZ) / Math.max(dt, 0.001)
    ui.moving = ui.velocity > 0.02
    if (route.length && dist(p, route[0]) < 0.048) {
      Object.assign(p, route.shift())
      if (!route.length) {
        ui.go = null
        const fn = arrival
        arrival = null
        fn?.()
        if (visit) meet()
      }
    }
    if (ui.pos.x !== round(p.x) || ui.pos.z !== round(p.z)) ui.pos = cell(p)
    if (now - lastHint > 95) {
      hint()
      lastHint = now
    }
    if (walking && !ui.moving) save()
    walking = ui.moving
  }
  function keydown(e) {
    if (
      e.target?.matches('input,textarea,select') ||
      e.altKey ||
      e.metaKey ||
      window.matchMedia(
        '(orientation:portrait) and (pointer:coarse), (orientation:portrait) and (max-width:760px)',
      ).matches
    )
      return
    const k = e.code
    if (['Space', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(k)) e.preventDefault()
    if (ui.crossing || e.repeat) return
    if (k === 'Escape') {
      if (ui.party) {
        if (ui.party.phase === 'result') closePartyResult()
        else endParty()
        return
      }
      if (ui.panel) panel()
      else if (ui.visitorChat) closeVisitorChat()
      else if (ui.camera) closeCamera()
      else if (ui.activity) leaveActivity()
      else if (ui.lifted) tab('移动')
      else if (ui.mode === 'build') finish()
      else if (ui.seed || ui.fishing) tool('hand')
      else panel('settings')
      return
    }
    if (ui.panel) return
    keys.add(k)
    if (ui.camera) {
      if (k === 'KeyP') closeCamera()
      else if (k === 'Space' || k === 'Enter' || k === 'NumpadEnter') ui.shutterTick++
      else if (k === 'KeyF') toggleCameraLens()
      else if (k === 'KeyG') ui.camera.grid = !ui.camera.grid
      else if (k === 'KeyH') ui.camera.hideUi = !ui.camera.hideUi
      else if (k === 'KeyR') resetCameraShot()
      return
    }
    if (ui.party) {
      if (ui.party.phase === 'result') return
      if (k === 'Space') jump()
      else if (k === 'KeyE') partyAction()
      else if (/^Digit[1-4]$/.test(k)) partyChoose(partyOptions()[Number(k.slice(-1)) - 1])
      return
    }
    if (ui.mode === 'build') {
      if (k === 'KeyB') finish()
      if (k === 'KeyR' && !tramParts[ui.pick] && ui.tab !== '过山车') ui.rot = (ui.rot + 1) % 4
      if (k === 'KeyZ') undo()
      if (k === 'KeyM' && !s.inside) panel('map')
      return
    }
    if (/^Digit[1-7]$/.test(k)) tool(tools[Number(k.slice(-1)) - 1].id)
    else if (k === 'Space') jump()
    else if (k === 'KeyE') action()
    else if (k === 'KeyB') build()
    else if (k === 'KeyM') panel('map')
    else if (k === 'KeyJ') openJournal()
    else if (k === 'KeyI') panel('bag')
    else if (k === 'KeyC' && !e.ctrlKey) panel('wardrobe')
    else if (k === 'KeyF' && !e.ctrlKey) furnish()
    else if (k === 'KeyH') panel('home')
    else if (k === 'KeyT') openTea()
    else if (k === 'KeyK') openCook()
    else if (k === 'KeyV') toggleView()
    else if (k === 'KeyP') openCamera()
  }
  return {
    s,
    ui,
    keys,
    stick,
    insects,
    animals,
    visitors,
    visitorCycle,
    journal,
    rides,
    get trams() { return trams },
    coaster,
    platforms,
    platformFor,
    buildTarget,
    attraction: () => islandAttraction(s),
    visitorSummary,
    nearbyVisitors: (range) => nearbyVisitors(visitors, s.player, range),
    visitVisitor,
    greetVisitor,
    chatWithVisitor,
    giveGiftToVisitor,
    visitorGiftOptions,
    closeVisitorChat,
    buildFacilities,
    activityItem,
    leaveActivity,
    boostActivity,
    displayItem,
    displayAdd,
    displayTake,
    binItem,
    binPut,
    binTake,
    recycle,
    cookStation,
    openCook,
    cookAdd,
    cookRemove,
    cookClear,
    cookFill,
    cookDish,
    openSurface,
    surfaceItem,
    surfacePut,
    surfaceTake,
    buildCook,
    openJournal,
    placeCraft,
    freeHousing,
    partyTable,
    partySetup,
    partyVisitors,
    openTea,
    buildTea,
    openParty,
    brew,
    placeTea,
    takeTea,
    placeTreat,
    takeTreat,
    toggleGuest,
    startParty,
    tapGuest,
    stopPour,
    partyOptions,
    partyChoose,
    cheer,
    serveParty,
    endParty,
    closePartyResult,
    save,
    change,
    resetMove,
    panel,
    announce,
    tool,
    seed,
    action,
    toolArea,
    jump,
    click,
    expand,
    setSpace,
    setStyle,
    travel,
    crossDoor,
    stairs,
    furnish,
    door,
    tab,
    theme,
    build,
    finish,
    cancelBuild,
    categories,
    choices,
    undo,
    problem,
    buildAt,
    trackPlan,
    layTrack,
    plantAt,
    plantPlan,
    range,
    hold(value) {
      actHeld = !!value
    },
    zoom,
    pan,
    toggleView,
    look,
    openCamera,
    closeCamera,
    setCameraLens,
    toggleCameraLens,
    onPhotoCaptured,
    orbitCamera,
    zoomCamera,
    panCamera,
    setCameraPreset,
    resetCameraShot,
    shutterSound,
    wearOutfit,
    tick,
    advanceTime,
    weatherForecast,
    rainWater,
    keydown,
    note,
    sound,
    stroke(value) {
      if (!value) {
        strokeLevel = null
        eraseDone.clear()
        if (run) {
          if (run.planted && run.skipped) note('种下 ' + run.planted + ' 株，跳过 ' + run.skipped + ' 格')
          else if (!run.planted) note('这一笔没有能种的位置')
          run = null
        }
      }
      stroke = value
    },
  }
}
