import { markRaw } from 'vue'
import { cell, inside, isCoaster, key } from './catalog.js'
import { levelAt } from './landform.js'
import { canBuild, put } from './world.js'
import { wallPath } from './walls.js'
import { adjustLift, coasterCourse, coasterHills, coasterNetwork, DRIVES, loopProblem, setStunt } from './coaster.js'

// Pending strokes and profile edits live outside the world and its autosave.
// A whole loop is one ordinary build transaction, including a replacement.
export function coasterBuilder(s, ui, { note, sound, snapshot, change }) {
  let routes = coasterNetwork(s.island)
  const history = []
  const active = () => !s.inside && ui.mode === 'build' && ui.tab === '过山车'
  function refresh() {
    routes = coasterNetwork(s.island)
  }
  function discard() {
    ui.coaster = null
    history.length = 0
    ui.target = null
    ui.toast = ''
  }
  function show(path, selected = -1, editing = '', openLength = path.length) {
    ui.coaster = {
      path: markRaw(path), selected, editing, openLength,
      course: selected < 0 ? null : markRaw(coasterCourse(path)),
    }
    ui.toast = ''
  }
  function remember() {
    const d = ui.coaster
    if (history.length >= 64) history.shift()
    history.push(d && { path: d.path, selected: d.selected, editing: d.editing, openLength: d.openLength })
  }
  function undo() {
    const old = history.pop()
    if (old) show(old.path, old.selected, old.editing, old.openLength)
    else discard()
    sound(1)
  }
  function reject(error) {
    note(error)
    sound(3)
    return false
  }
  function problem(p, station, editing) {
    const a = s.island
    const o = a.items[key(p.x, p.z)]
    if (station && levelAt(a, p.x, p.z) !== levelAt(a, station.x, station.z)) return '请先整平地面，闭环后再调轨道高度'
    const own = editing && isCoaster(o) && o.station === editing
    return canBuild(s, station ? 'coasterTrack' : 'coasterStation', p.x, p.z, 0, own ? o : null)
  }
  function plan(to) {
    const d = ui.coaster, path = d?.path || []
    const cells = []
    if (!active() || !Number.isInteger(to?.x) || !Number.isInteger(to?.z) || !inside(s.island, to.x, to.z))
      return { cells, error: '超出可建范围了' }
    const o = s.island.items[key(to.x, to.z)]
    if (d?.course) {
      const index = path.findIndex((p) => p.x === to.x && p.z === to.z)
      return { cells, index, error: index < 0 ? '点轨道选择要调整的分段' : '' }
    }
    if (!d && isCoaster(o) && routes.has(o.station)) return { cells, edit: o }
    const start = path[0]
    const close = start && start.x === to.x && start.z === to.z
    const seen = new Set(path.map((p) => key(p.x, p.z)))
    for (const p of start ? wallPath(path.at(-1), to) : [to]) {
      if (close && p.x === start.x && p.z === start.z) break
      cells.push({ ...cell(p), lift: 0, drive: 'normal' })
      if (seen.has(key(p.x, p.z))) return { cells, error: '不能重复经过同一格，请绕开已画的路线' }
      const error = problem(p, start, d?.editing)
      if (error) return { cells, error }
    }
    return { cells, close, error: close ? loopProblem([...path, ...cells]) : '' }
  }
  function tap(to, stroke = false) {
    const { error, cells, close, edit, index } = plan(to)
    if (error) return reject(error)
    const d = ui.coaster
    if (edit) {
      const path = routes.get(edit.station).sections.map(({ x, z, lift, drive, stunt }) => ({ x, z, lift, drive, stunt }))
      show(path, edit.index, edit.station)
    } else if (d?.course) {
      select(index)
    } else {
      if (!close && !cells.length) return false
      if (!stroke || close) remember()
      const path = [...(d?.path || []), ...cells]
      if (close) {
        const hills = coasterHills(path)
        const peak = hills.findIndex((p, i) => p.lift && p.lift >= hills[i + 1].lift)
        show(hills, peak, d.editing, d.path.length)
      } else show(path, -1, d?.editing)
    }
    if (!stroke || close) sound(close ? 2 : 0)
    return true
  }
  function close() {
    return !!ui.coaster && !ui.coaster.course && tap(ui.coaster.path[0])
  }
  function redraw() {
    const d = ui.coaster
    if (!d?.course) return
    remember()
    // Keep the start and hand-drawn part. An existing ride remains in the
    // world until its replacement is complete, even during a redraw.
    const count = d.editing ? 1 : d.openLength
    show(d.path.slice(0, count).map((p) => ({ ...cell(p), lift: 0, drive: 'normal' })), -1, d.editing)
  }
  function select(index) {
    const d = ui.coaster
    if (d?.course && Number.isInteger(index)) {
      d.selected = ((index % d.path.length) + d.path.length) % d.path.length
      ui.toast = ''
    }
  }
  function adjust(delta, drive) {
    const d = ui.coaster
    if (!active() || !d?.course || !d.selected) return false
    const { path, selected, editing, openLength } = d
    let next
    if (delta === 1 || delta === -1) {
      next = adjustLift(path, selected, delta)
      if (!next) return reject('已达高度限制，车站附近需要留出坡道')
    } else if (Object.hasOwn(DRIVES, drive) && drive !== path[selected].drive) {
      next = path.map((p, i) => i === selected ? { ...p, drive } : p)
    } else return false
    remember()
    show(next, selected, editing, openLength)
    sound()
    return true
  }
  function stunt(kind) {
    const d = ui.coaster
    if (!active() || !d?.course || !d.selected) return false
    const { error, path, selected } = setStunt(d.path, d.selected, kind)
    if (error) return reject(error)
    remember()
    show(path, selected, d.editing, d.openLength)
    sound(2)
    return true
  }
  function commit() {
    if (!active() || !ui.coaster?.course) return reject('路线还没闭环，点起点连回车站吧')
    const { path, editing } = ui.coaster
    const error = loopProblem(path)
    if (error) return reject(error)
    for (const [i, p] of path.entries()) {
      const why = problem(p, i ? path[0] : null, editing)
      if (why) return reject(why)
    }
    snapshot()
    const a = s.island, station = key(path[0].x, path[0].z)
    if (editing) for (const p of routes.get(editing).sections) delete a.items[key(p.x, p.z)]
    for (const [index, { x, z, lift, drive, stunt }] of path.entries())
      put(a, index ? 'coasterTrack' : 'coasterStation', x, z, 0, { station, index, lift, drive, ...(stunt && { stunt }) })
    refresh()
    discard()
    change()
    sound(2)
    note('过山车已闭环 · 完成建造后，空手点车站乘坐')
    return true
  }
  return { get routes() { return routes }, refresh, discard, undo, plan, tap, close, redraw, select, adjust, stunt, commit }
}
