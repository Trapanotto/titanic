import { hallDeck, roomByKey } from './manifest.ts'
import { places } from './catalog.ts'
import type { Mark } from './navigator.ts'
import { crossWell, deckOnStairs } from './landings.ts'
import type { Floor, Seat } from './walk.ts'

export { storagePrefix, readLocal, saveLocal, preferences } from './userSettings.ts'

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
