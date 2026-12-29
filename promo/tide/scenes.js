// A separate saved island for each take. Only the in-memory storage is touched.
import { freshWorld, put, paint, extend, setSpace } from '../../src/game/world.js'
import { createGame } from '../../src/game/play.js'
import { defaultLook } from '../../src/game/look.js'
import { outfits } from '../../src/game/outfits.js'
import { fps } from './cut.js'

const p = (x, z) => ({ x, z })
const eye = (x, z, y, span, pitch, yaw) => ({ x, z, y, span, pitch, yaw })
const smooth = x => x * x * (3 - 2 * x)
function check(ok, what) {
  if (!ok) throw Error(what)
}
function clear(a, from, to, front, back, floor = 'grass') {
  for (let x = from; x <= to; x++) for (let z = front; z <= back; z++) {
    delete a.items[x + ',' + z]
    if (floor) paint(a, x, z, floor)
    a.heights[z * a.w + x] = 0
  }
}
function set(s) {
  const game = createGame(s, { setItem() {} })
  game.appearance = () => s.look
  game.animals.length = 0
  game.insects.length = 0
  return game
}
function run(game, camera, hour = 10, action = () => {}, speed = 1) {
  const light = () => Object.assign(game.ui, { hour, weather: 'sunny', season: '春' })
  light()
  return {
    game,
    frame(i, frames) {
      const u = Math.max(0, i) / (frames - 1)
      action(i, u)
      game.tick(speed / fps, performance.now())
      light()
      return camera(u, smooth(u), i)
    },
  }
}
function ornaments(a, rows) {
  for (const [id, x, z, r] of rows) put(a, id, x, z, r)
}
function tram(s, name) {
  const { island: a } = s
  const bay = ['coast', 'window', 'sunset'].includes(name)
  const z = bay ? 47 : 25
  if (bay) {
    clear(a, 2, 39, 31, 49, null)
    for (let x = 7; x <= 34; x++) {
      paint(a, x, 47, 'grass')
      if (x % 3 === 1) put(a, 'fence', x, 45)
      if (x % 2 === 0) put(a, x % 4 ? 'hydrangea' : 'tulip', x, 45)
      if (x % 3 === 0) put(a, x % 2 ? 'sunflower' : 'poppy', x, 46)
    }
  } else {
    clear(a, 10, 39, 25, 28)
    delete a.items['17,24']
    for (let x = 27; x <= 29; x++) for (let v = 25; v <= 28; v++) paint(a, x, v, 'water')
    for (let x = 27; x <= 29; x++) put(a, 'bridge', x, z, 1)
    for (const x of [13, 16, 18, 21, 23, 25, 30, 31, 33, 35]) {
      put(a, x % 2 ? 'poppy' : 'daisy', x, 26)
      put(a, x % 2 ? 'sunflower' : 'tulip', x, 27)
    }
    ornaments(a, [['peach', 14, 23], ['apple', 32, 23], ['peach', 35, 23]])
  }
  const first = bay ? 8 : 17
  const last = bay ? 32 : 37
  for (let x = first; x <= last; x++) {
    if (a.items[x + ',' + z]?.id === 'bridge') a.items[x + ',' + z].tram = true
    else put(a, x === first || x === last ? 'tramStop' : 'tramTrack', x, z)
  }
  s.player = { x: first, z: z + 1, angle: Math.PI }
  const game = set(s)
  game.action(p(first, z))
  const act = game.ui.activity
  check(act?.kind === 'tram' && !act.waiting, 'Missing tram passenger')
  const start = { coast: 3.4, window: 6.4, depart: 2.05, bridge: 5.45, sunset: 4.5 }[name]
  for (let n = 0; n < Math.round(start * fps); n++) game.tick(1 / fps, performance.now())
  return run(game, (u, e) => {
    const c = act.car
    if (name === 'coast') return eye(c.x + 1.7 - u, z + 1.4, 0.55, 6.45 - 2 * u, 23 - 9 * u, 130 + 24 * u)
    if (name === 'window') return eye(c.x, z, 1.12, 2.95 - 0.3 * u, 17 + 5 * u, 157 + 30 * u)
    if (name === 'depart') return eye(c.x + 0.65 - e * 0.52, z, 1.1, 4.16 - 0.98 * e, 13 + 7 * u, -16 + 47 * u)
    if (name === 'bridge') return eye(c.x + 0.5 - u, z, 0.7, 4.6 + 1.45 * e, 29 + 12 * u, 45 - 46 * u)
    return eye(c.x, z + 1.15, 0.94, 3.9 + 3.6 * e, 13 + 5 * u, 143 + 24 * u)
  }, name === 'sunset' ? 17.85 : 10)
}
function title(s, name) {
  const a = s.island
  clear(a, 18, 24, 24, 28)
  ornaments(a, [['tulip', 23, 24], ['daisy', 22, 24], ['sunflower', 24, 25], ['hydrangea', 20, 25],
    ['poppy', 19, 24], ['daisy', 18, 25], ['bush', 23, 26], ['peach', 16, 23]])
  s.player = { x: 21.4, z: 25, angle: -0.15 }
  const game = createGame(s, { setItem() {} })
  game.appearance = () => s.look
  const deer = game.animals.find(o => o.kind === 'deer')
  game.animals.splice(0, game.animals.length, deer)
  Object.assign(deer, { x: 22.47, z: 25.05, goal: null, wait: 12, angle: -0.55 })
  if (name === 'deer') {
    s.player.angle = 1.15
    deer.angle = -1.25
    return run(game, (u, e) => eye(22.05, 25.12, 1, 2.74 - 0.31 * e, 9 + 4 * u, 23 - 22 * u), 10,
      i => { if (i === 25) game.action({ kind: 'animal', animal: deer }) })
  }
  game.ui.wave = true
  return run(game, (u, e) => eye(20.38 + 0.15 * u, 25, 0.97, 3.32 - 0.3 * e, 10, -16 + 14 * u))
}
function connect(s) {
  const a = s.island
  clear(a, 12, 28, 24, 31)
  ornaments(a, [['peach', 19, 26], ['bench', 20, 26], ['tulip', 22, 26], ['bush', 18, 26],
    ['hydrangea', 18, 25], ['sunflower', 22, 25], ['apple', 14, 24], ['orange', 25, 24]])
  s.player = { x: 16, z: 25, angle: 1.3 }
  const g = set(s)
  g.build()
  g.tab('电车')
  g.ui.linking = true
  return run(g, (u, e) => eye(20, 26.25, 0.4, 7.9 - 0.85 * e, 54 - 10 * u, -9 + 17 * u), 10, i => {
    if (i === 8) g.click(p(15, 26))
    if (i >= 23 && i < 55) g.ui.target = p(25, 26)
    if (i === 55) {
      g.click(p(25, 26))
      check(g.trams.nodes.size >= 13, 'Auto-link missed the park')
      g.tab('电车')
      g.ui.pick = 'tramStop'
    }
    if (i === 66 || i === 79) check(g.buildAt(p(i === 66 ? 15 : 25, 26)), 'No station')
    if (i === 86) g.ui.target = null
  })
}
export function scene(name) {
  const s = { ...freshWorld(), sound: false, look: { ...defaultLook(), ...outfits.coast, mouth: 'open', extra: 'sakuraPin' } }
  if (['coast', 'window', 'depart', 'bridge', 'sunset'].includes(name)) return tram(s, name)
  if (name === 'title' || name === 'deer') return title(s, name)
  if (name === 'connect') return connect(s)
  if (['clear', 'plan', 'grade', 'climb', 'roll', 'loop'].includes(name)) return park(s, name)
  return cottage(s, name)
}

const corners = [p(15, 27), p(15, 34), p(26, 34), p(26, 27)]
function shapeRide(g, i) {
  const b = g.coaster
  if (i === 0) {
    b.select(7)
    check(b.adjust(1), 'Grade')
  }
  if (i === 14) {
    b.select(8)
    check(b.adjust(0, 'boost'), 'Motor')
  }
  if (i === 24) {
    b.select(34)
    check(b.adjust(0, 'brake'), 'Brake')
  }
  if (i === 38) {
    b.select(13)
    check(b.stunt('left'), 'Roll')
  }
  if (i === 57) {
    b.select(30)
    check(b.stunt('loop'), 'Loop')
  }
}
function park(s, name) {
  const a = s.island
  s.player = { x: 14, z: 27, angle: 1.4 }
  clear(a, 9, 31, 24, 40)
  ornaments(a, [
    ['ferrisWheel', 9, 24], ['carousel', 28, 25], ['peach', 14, 24], ['peach', 27, 24],
    ['apple', 11, 31], ['peach', 12, 34], ['orange', 29, 30], ['apple', 30, 33], ['peach', 29, 35],
    ['daisy', 16, 30], ['bush', 17, 30], ['tulip', 17, 31], ['daisy', 23, 30], ['poppy', 24, 31],
    ['hydrangea', 24, 30], ['bush', 23, 31], ['sunflower', 18, 30], ['bench', 20, 30],
  ])
  for (let x = 12; x <= 28; x++) {
    if (x !== 20 && x !== 21) put(a, x % 3 === 0 ? 'tulip' : 'fence', x, 25)
    put(a, ['tulip', 'daisy', 'poppy', 'sunflower'][x % 4], x, 36)
  }
  const g = set(s)
  g.build()
  if (name === 'clear') {
    for (let x = 15; x <= 26; x++) for (let z = 27; z <= 31; z++) {
      put(a, ['daisy', 'tulip', 'hydrangea', 'bush', 'poppy'][(x + 3 * z) % 5], x, z)
    }
    g.tab('拆除')
    g.ui.brush = 5
    return run(g, (u, e) => eye(20.5, 29.5, 0.4, 9.4 - 0.4 * e, 55, -7 + u * 10), 12, i => {
      if (i <= 7) g.ui.target = p(17, 29)
      if (i >= 8 && i < 40 && (i - 8) % 4 === 0) {
        check(g.buildAt(p(17 + (i - 8) / 4, 29)), 'Erase')
        g.stroke(true)
      }
      if (i === 42) {
        g.stroke(false)
        g.ui.target = null
      }
      if (i === 55) g.undo()
    })
  }
  g.tab('过山车')
  if (name === 'plan') {
    return run(g, (u, e) => eye(20.5, 30.7, 0.15, 10.3 + e, 67 - 17 * e, -6 + 11 * u), 12, i => {
      if (i >= 0 && i < 60) {
        const next = Math.floor(i / 15)
        if (i % 15 === 0) check(g.buildAt(corners[next]), 'Draw path')
        else g.ui.target = corners[(next + 1) % 4]
      }
      if (i === 60) check(g.coaster.close(), 'Close')
    })
  }
  for (const pt of corners) check(g.buildAt(pt), 'Park layout')
  check(g.coaster.close(), 'Closed circuit')
  if (name === 'grade') {
    return run(g, (u, e) => eye(20.5, 30.5, 2.2, 11.1 - 1.35 * e, 36 - 14 * u, 10 - 20 * u), 12,
      i => shapeRide(g, i))
  }
  for (let i = 0; i <= 57; i++) shapeRide(g, i)
  g.finish(true)
  const ride = g.ui.activity
  check(ride?.kind === 'coaster', 'No rider')
  const [lead, speed] = { climb: [3.8, 1.05], roll: [6.83, 0.66], loop: [11.25, 0.97] }[name]
  for (let n = 0; n < Math.round(lead * fps); n++) g.tick(1 / fps, performance.now())
  g.ui.wave = true
  return run(g, (u, e) => {
    const c = ride.car
    if (name === 'climb') return eye(c.x, c.z, c.y + 0.9, 3.08 - 0.32 * e, 15 + 6 * u, 32 - u * 21)
    if (name === 'roll') return eye(c.x, c.z, 2.22 + 0.4 * Math.cos(c.roll), 3.92, 15 - 10 * u, 18 - u * 27)
    return eye(21, 27, 2.88, 7.3 - u, 12 - 9 * u, -22 + 38 * u)
  }, 13, undefined, speed)
}

function cottage(s, name) {
  if (name === 'home') {
    const a = s.island
    clear(a, 18, 22, 24, 30)
    for (let z = 24; z <= 30; z++) {
      paint(a, 20, z, 'dirt')
      put(a, z % 2 ? 'daisy' : 'sunflower', 18, z)
      put(a, z % 2 ? 'poppy' : 'tulip', 22, z)
    }
    s.player = { x: 20, z: 29, angle: Math.PI }
    const g = set(s)
    return run(g, (u, e) => eye(20, 26.2 - e * 4.15, 1.35, 7.7 - 3.2 * e, 16 + 7 * u, 19 - 23 * u), 16.8,
      () => { g.stick.z = s.player.z > 23.08 ? -1 : 0 }, 0.49)
  }
  if (name === 'rooms') {
    extend(s)
    extend(s)
    ornaments(s.room, [
      ['plantstand', 0, 0], ['closet', 1, 0], ['oven', 11, 0], ['sink', 12, 0], ['pot', 13, 0],
      ['seat', 1, 2], ['lampstand', 0, 3], ['bear', 1, 4], ['clock', 1, 5],
      ['carpet', 3, 6], ['pot', 2, 7], ['shelf', 11, 5], ['sofa', 10, 7], ['lowtable', 10, 8],
      ['lampstand', 12, 7], ['seat', 8, 7], ['pot', 13, 5], ['gramophone', 11, 2], ['plantstand', 13, 3],
      ['desk', 0, 7], ['stool', 1, 8], ['basket', 4, 8], ['pot', 5, 8],
    ])
    setSpace(s, 'small')
    s.inside = true
    s.player = { x: 4, z: 4, angle: 0 }
    const g = set(s)
    g.ui.wave = true
    return run(g, (u, e) => eye((s.room.w - 1) / 2 - 2.4, (s.room.h - 1) / 2, 0.64, 11.2 + 1.44 * e, 49, -6 + 10 * u), 16,
      i => {
        if (i === 32 || i === 66) {
          check(g.setSpace(i === 32 ? 'medium' : 'large'), 'Room size')
          s.player.x = Math.floor(s.room.w / 2)
        }
      })
  }
  if (name === 'stairs') {
    while (extend(s)) {}
    setSpace(s, 'small')
    s.inside = s.upstairs = true
    s.player = { x: 4, z: 5, angle: -1.2 }
    ornaments(s.loft, [['plantstand', 0, 4], ['shelf', 1, 2], ['pot', 0, 7], ['stool', 5, 3], ['basket', 5, 6],
      ['sofa', 6, 3, 1], ['bed', 0, 0], ['lampstand', 3, 2], ['lowtable', 7, 6], ['bear', 6, 6], ['pot', 4, 1]])
    const g = set(s)
    g.build()
    g.tab('移动')
    return run(g, (u, e) => eye(2.5, 5.38 - 1.8 * e, 0.48, 5.7 - 0.52 * e, 38, -12 + 25 * u), 16,
      i => {
        if (i === 13) check(g.buildAt(p(1, 5)), 'Lift stairs')
        if (i === 21) g.ui.target = p(1, 4)
        if (i === 29) g.ui.target = p(1, 3)
        if (i === 37) g.ui.rot = 1
        if (i === 49) {
          check(g.buildAt(p(1, 3)), 'Rotate stairs')
          g.finish()
        }
      })
  }
  s.inside = true
  put(s.room, 'oven', 5, 0)
  s.bag = { 番茄: 2, 海鲈鱼: 2, 草莓: 4, 苹果: 1, 蜜桃: 1, 蓝莓: 1, 柑橘: 2, 小麦: 1 }
  s.player = { x: 5.42, z: 1.08, angle: 0 }
  if (name === 'cook') {
    delete s.room.items['4,0']
    s.player = { x: 4.04, z: 0.15, angle: 1.56 }
    const g = set(s)
    g.openCook(g.cookStation())
    return run(g, (u, e) => eye(4.6 + 0.18 * e, 0.46, 1, 3.23 - 0.62 * u, 34 - u * 14, 16 + u * 20), 17,
      i => {
        if (i === 12 || i === 29 || i === 51) check(g.cookAdd(i === 51 ? '海鲈鱼' : '番茄'), 'Ingredient')
        if (i === 84) check(g.cookDish().name === '番茄鱼汤', 'Soup')
      })
  }
  const g = set(s)
  const dish = id => {
    check(g.cookFill(id), id)
    const result = g.cookDish()
    check(result.ok && g.surfacePut(result.name), id + ' not served')
  }
  g.openSurface(s.room.items['5,2'])
  dish('tomatoFishSoup')
  if (name === 'soup') return run(g, (u, e) => eye(4.99, 2.04, 0.94, 0.91 - 0.17 * e, 36 + u * 10, -19 + u * 29), 17)
  if (name !== 'table') throw Error('Unknown take ' + name)
  return run(g, (u, e) => eye(5.5, 2 - e * 0.32, 1 + 0.04 * u, 2.68 + 0.33 * e, 37 - u * 10, 20 - u * 33), 17,
    i => {
      if (i === 6) dish('panFriedFish')
      if (i === 23) dish('strawberryJam')
      if (i === 40) dish('fruitSalad')
      if (i === 47) {
        g.panel()
        g.ui.cheer = true
      }
    })
}
