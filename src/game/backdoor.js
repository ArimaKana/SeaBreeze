import { animalRoster, craftables, fauna, fruit, plants, species, trees } from './catalog.js'
import { COMPOST, CROP_IDS } from './farm.js'
import { BEST, recipes } from './journal.js'
import { INITIAL_LEARNED, RECIPES, RECIPE_IDS } from './tea.js'
import { VISITOR_MAX_AFFINITY, VISITOR_ROSTER } from './visitors.js'
import { extend } from './world.js'

export const CHEAT_QUERY = 'cheat=1'
export const BACKDOOR_COINS = 99999
export const BACKDOOR_MATERIAL_STOCK = 99
export const BACKDOOR_SPECIMEN_STOCK = 10
export const BACKDOOR_TEA_STOCK = 10

const BACKDOOR_MATERIALS = [
  '木材',
  '石材',
  '铁矿石',
  '黏土',
  '松果',
  '星砂',
  '琥珀',
  '珍珠',
  '蘑菇',
  COMPOST,
]

export function hasUnlockBackdoor(locationLike = typeof globalThis !== 'undefined' ? globalThis.location : null) {
  if (!locationLike) return false
  let search = '',
    hash = ''
  if (typeof locationLike === 'string') {
    try {
      const url = new URL(locationLike, 'https://seabreeze.local/')
      search = url.search
      hash = url.hash
    } catch {
      return false
    }
  } else {
    search = String(locationLike.search || '')
    hash = String(locationLike.hash || '')
  }
  if (new URLSearchParams(search).get('cheat') === '1') return true
  const hashParams = hash.replace(/^#\/?\??/, '')
  return !!hashParams && new URLSearchParams(hashParams).get('cheat') === '1'
}

function addUnique(list, id) {
  if (!list.includes(id)) list.push(id)
}

function ensureStock(bag, name, qty) {
  const prev = Number(bag[name]) || 0
  if (prev < qty) bag[name] = qty
}

/**
 * Unlocks every gated or progressive feature on the given world state in place
 * while preserving existing island builds, room items, look, outfits, memories
 * and any higher resource counts or personal records.
 */
export function unlockAllContent(s) {
  if (!s || typeof s !== 'object') return false

  s.backdoorUnlocked = true
  s.bag ||= {}

  // Max out house size and unlock the independent 2nd-floor loft cleanly.
  let expanded = false
  while (extend(s)) expanded = true

  if (!s.journal || typeof s.journal !== 'object') {
    s.journal = { coins: 0, book: {}, known: [], total: {}, claimed: [], free: false, friends: {} }
  }
  const j = s.journal
  j.free = true
  j.coins = Math.max(Number(j.coins) || 0, BACKDOOR_COINS)
  j.book ||= {}
  if (!Array.isArray(j.known)) j.known = []
  j.friends ||= {}
  if (!j.farm || typeof j.farm !== 'object') j.farm = {}
  if (!j.visitors || typeof j.visitors !== 'object')
    j.visitors = { met: [], greetedDay: '', greetedToday: [], total: 0, peak: 0 }
  if (!Array.isArray(j.visitors.met)) j.visitors.met = []
  j.tea ||= {}
  const t = j.tea
  if (!Number.isFinite(t.parties)) t.parties = 0
  if (!Array.isArray(t.learned)) t.learned = [...INITIAL_LEARNED]
  if (!Array.isArray(t.made)) t.made = []
  if (!t.tastes || typeof t.tastes !== 'object') t.tastes = {}
  if (!Array.isArray(t.memories)) t.memories = []
  if (!t.heartDay || typeof t.heartDay !== 'object') t.heartDay = {}

  // Unlock all 22 craft recipes (12 handmade crafts + 10 outdoor playground facilities).
  for (const id of Object.keys(recipes)) {
    if (craftables[id]) addUnique(j.known, id)
  }

  // Unlock all 29 fish, butterfly and insect codex entries.
  for (const name of species) {
    const typical = fauna[name]?.size || 10
    const entry = j.book[name]
    if (!entry) {
      j.book[name] = { count: 1, best: typical }
    } else {
      entry.count = Math.max(1, Number(entry.count) || 0)
      entry.best = Math.max(typical, Number(entry.best) || 0)
    }
  }

  // Max out friendship (5 hearts / 知己) and reveal every taste & topic for all 15 animals.
  for (const animal of animalRoster) {
    j.friends[animal.id] = Math.max(Number(j.friends[animal.id]) || 0, BEST)
    t.tastes[animal.id] = { ...(t.tastes[animal.id] || {}), tea: true, treat: true, topic: true }
  }

  // Mark every crop harvested so farm milestones and crop recipe rules are complete.
  for (const cropId of CROP_IDS) {
    j.farm[cropId] = Math.max(Number(j.farm[cropId]) || 0, 1)
  }

  // Unlock all 22 tea & treat recipes (including all 4 seasonal teas) and mark as made.
  for (const id of RECIPE_IDS) {
    addUnique(t.learned, id)
    addUnique(t.made, id)
  }

  // Mark every seaside town visitor as met, max affinity and reveal tea tastes.
  if (!j.visitors.affinity || typeof j.visitors.affinity !== 'object') j.visitors.affinity = {}
  for (const visitor of VISITOR_ROSTER) {
    addUnique(j.visitors.met, visitor.id)
    j.visitors.affinity[visitor.id] = Math.max(Number(j.visitors.affinity[visitor.id]) || 0, VISITOR_MAX_AFFINITY)
    t.tastes[visitor.id] = { ...(t.tastes[visitor.id] || {}), tea: true, treat: true, topic: true }
  }

  // Stock materials, fruits, flowers, crops, fish/insects and brewed teas/treats.
  for (const name of BACKDOOR_MATERIALS) ensureStock(s.bag, name, BACKDOOR_MATERIAL_STOCK)
  for (const name of Object.values(fruit)) ensureStock(s.bag, name, BACKDOOR_MATERIAL_STOCK)
  for (const [id, name] of Object.entries(plants)) {
    if (trees.includes(id) || id === 'bush') continue
    ensureStock(s.bag, name, BACKDOOR_MATERIAL_STOCK)
  }
  for (const name of species) ensureStock(s.bag, name, BACKDOOR_SPECIMEN_STOCK)
  for (const id of RECIPE_IDS) ensureStock(s.bag, RECIPES[id].name, BACKDOOR_TEA_STOCK)

  return { expanded }
}
