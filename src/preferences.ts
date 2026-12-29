import { hallDeck, roomByKey } from './manifest.ts'
import { places } from './catalog.ts'
import type { Mark } from './navigator.ts'
import { crossWell, deckOnStairs } from './landings.ts'
import type { Floor, Seat } from './walk.ts'

export const storagePrefix = 'titanic.1912.'
export function readLocal(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(storagePrefix + key) ?? 'null')
  } catch {
    return null
  }
}
export function saveLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(storagePrefix + key, JSON.stringify(value))
  } catch {
    // Private browsing and blocked storage must not interrupt a walk.
  }
}
const limits = {
  haze: [0, 2],
  exposure: [-1.5, 1.5],
  sensitivity: [0.3, 2],
  lens: [0, 1],
  movement: [0, 1],
  sharpness: [0, 1],
  vignette: [0, 1],
  motionBlur: [0, 1],
  ambience: [0, 1],
  effects: [0, 1],
  textSize: [0.8, 1.6],
  readingTime: [0.8, 2],
} as const
export function preferences(raw: unknown, reducedMotion: boolean, phone = false, modest = false) {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const result = {
    // Phones start with the light picture. The settings offer the full one.
    high: !phone,
    adaptive: true,
    // 1 Mittel, 2 Hoch, 3 Ultra. Niedrig is `high: false`.
    tier: 2,
    // Pictures per second at most, 0 for as many as the screen shows.
    rate: modest ? 30 : phone ? 60 : 0,
    // Doors open with R, or by themselves for whoever finds that easier.
    selfOpening: false,
    night: false,
    // Sunset, with the lamps already lit: only together with night.
    evening: false,
    haze: 0,
    sensitivity: 1,
    exposure: 0,
    lens: 1,
    movement: reducedMotion ? 0 : 1,
    sharpness: 0.64,
    shafts: true,
    vignette: 0.26,
    motionBlur: reducedMotion ? 0 : 0.4,
    ambience: 1,
    effects: 1,
    textSize: 1,
    readingTime: 1,
    sound: true,
  }
  for (const key of ['high', 'adaptive', 'selfOpening', 'night', 'evening', 'shafts', 'sound'] as const) {
    if (typeof value[key] === 'boolean') result[key] = value[key]
  }
  for (const key of Object.keys(limits) as (keyof typeof limits)[]) {
    const n = value[key]
    const [min, max] = limits[key]
    if (
      typeof n === 'number' &&
      Number.isFinite(n) &&
      n >= min &&
      n <= max &&
      (key !== 'haze' || Number.isInteger(n))
    )
      result[key] = n
  }
  if ([1, 2, 3].includes(value.tier as number)) result.tier = value.tier as number
  if ([0, 30, 60].includes(value.rate as number)) result.rate = value.rate as number
  if (result.adaptive) result.tier = 2
  result.evening &&= result.night
  return result
}

export type SavedView = Seat & {
  id: string
  key: string
  tier: number
  label: string
}
export function checkpoint(mark: Mark, p: Seat): SavedView {
  return {
    id: mark.id,
    key: mark.goal.key,
    tier: mark.tier,
    label: mark.label,
    x: p.x,
    z: p.z,
    yaw: p.yaw,
    pitch: p.pitch,
  }
}
export function savedView(raw: unknown): SavedView | undefined {
  if (!raw || typeof raw !== 'object') return
  const { id, key, label, x, z, yaw, pitch, tier } = raw as SavedView
  const goal = roomByKey.get(key)
  if (!goal || typeof id !== 'string' || typeof label !== 'string' || label.length > 120) return
  if (hallDeck(id) !== goal.deck && !(goal.target === id && places.some((p) => p.id === id))) return
  if (
    ![x, z, yaw, pitch, tier].every(Number.isFinite) ||
    Math.abs(x) > 150 ||
    Math.abs(z) > 150 ||
    Math.abs(pitch) > 1.4 ||
    !Number.isInteger(tier)
  )
    return
  return { id, key, label, x, z, yaw, pitch, tier }
}

// A checkpoint belongs to the re-created room, never to an old Floor object.
// Half landings share the entrance of their lower deck, while walkways may
// be several ladders away from the tank top and have cycles back to it.
export function resumeFloor(entry: Floor, p: Pick<SavedView, 'tier' | 'x' | 'z'>) {
  if (entry.well) {
    if (deckOnStairs(p.tier) !== deckOnStairs(entry.tier)) return
    const floor = entry.well.get(p.tier)
    if (floor?.clear(p.x, p.z) && crossWell(floor, p) === floor) return floor
    return
  }
  if (entry.tier === p.tier) return entry.clear(p.x, p.z) ? entry : undefined
  const reachable = new Set([entry])
  for (const floor of reachable) {
    for (const { destination } of floor.ladders) {
      if (destination.tier === p.tier && destination.clear(p.x, p.z)) return destination
      reachable.add(destination)
    }
  }
}
