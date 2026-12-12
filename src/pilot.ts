import { outdoor, place } from './catalog.ts'
import { beam } from './hull.ts'
import { hallDeck, nearestGate, hallId, nameOf, roomByKey, type Room } from './manifest.ts'
import type { Walker } from './passages.ts'
import { half } from './craft.ts'

export function exposed(id: string, p: Walker) {
  if (!outdoor.has(id) || id === 'orbit') return false
  const { x, z } = p
  if (id === 'fore' || id === 'stern') return Math.abs(z) > beam(x) - 1.8 || x > 128 || x < -129
  if (id === 'promenade' && x > 13) return false
  return Math.abs(z) > 12.08
}
export function entrance(id: string, x: number) {
  const boat = id === 'boat'
  const left = x < -18 ? (boat ? -72 : -77.9) : boat ? -18 : -17.9
  const door = left + 1.1 + Math.round((x - left - 1.1) / 2.2) * 2.2
  return Math.abs(door % 13) < 1.25 && Math.abs(door - x) < 1.16 ? door : undefined
}
export type Action = { kind: string; label: string; target?: string; near?: boolean; seat?: Walker }
export function approach(
  id: string,
  p: Walker,
  current: Room | undefined,
  front: Room | undefined,
  off: Set<string>,
  gate: string,
): Action | undefined {
  const { x, z, yaw } = p
  const forward = Math.cos(yaw)
  const d = hallDeck(id)
  if (current)
    return { kind: 'light', label: 'Deckenlicht ' + (off.has(current.key) ? 'einschalten' : 'ausschalten') }
  if (d >= 0) {
    if (front) {
      const near = Math.abs(x - front.x) < 0.717 && Math.abs(z - front.z) < 0.715
      return {
        kind: front.target ? 'through' : 'enter',
        label: nameOf(front) + ' betreten',
        target: front.key,
        near,
      }
    }
    return
  }
  function corridor(near: boolean) {
    return { kind: 'passage', label: 'Zum Gang', target: hallId(place(id).deck), near }
  }
  if (id === 'boat' || id === 'promenade') {
    const wall = id === 'boat' ? 7 : 9.175
    const door = entrance(id, x)
    if (door !== undefined && Math.abs(z) < wall + 2.95 && forward * Math.sign(z) > 0.43)
      return corridor(Math.abs(x - door) < 0.642 && Math.abs(z) < wall + 0.782)
  } else if (id === 'fore' || id === 'stern') {
    const dist = id === 'fore' ? x - 96 : -102 - x
    if (dist < 2.6 && (id === 'fore' ? 1 : -1) * Math.sin(yaw) > 0.38) return corridor(dist < 0.49)
  } else if (id !== 'orbit') {
    const dist = place(id).length / 2 - z
    if (id === 'stairs' && Math.abs(x) > 2.6 && z > -0.52 && z < 1.4 && forward < -0.3)
      return { kind: 'upper', label: 'Zum Bootsdeck', near: z > 0.86 }
    if (dist < 2.04 && Math.abs(x) < 1.45 && forward < -0.36) {
      const link = corridor(dist < 0.811 && Math.abs(x) < 0.86)
      const c = roomByKey.get(gate)
      if (c?.target === id) link.target = hallId(c.deck)
      return link
    }
  }
  if (exposed(id, p)) return { kind: 'jump', label: 'Über Bord springen' }
  if (id === 'bridge' && Math.hypot(x, z) < 2.36) return { kind: 'helm', label: 'Steuerrad drehen' }
  if (id === 'bridge' && Math.abs(x) > 1.41 && Math.abs(x) < 4.93)
    return { kind: 'bell', label: 'Telegrafenglocke läuten' }
  if (id === 'wireless' && z < 1.62) return { kind: 'morse', label: 'Telegramm morsen' }
  if (id === 'pool' && Math.abs(x) < 3.22 && Math.abs(z) < 5.98)
    return { kind: 'pool', label: 'Ins Becken steigen' }
}
export function landing(id: string, p: Walker, from: string, gate?: Room) {
  const d = hallDeck(id)
  if (d >= 0) {
    const c = gate?.target === from && gate.deck === d ? gate : nearestGate(d, from, p.x, Math.sign(p.z))
    if (c) return { x: c.x, z: c.side * 6, yaw: c.dir === 1 ? 0 : Math.PI, pitch: 0 }
  }
  if ((id === 'boat' || id === 'promenade') && gate) {
    const wall = id === 'boat' ? 8.13 : 10.56
    for (let i = 0; i < 90; i++) {
      const x = gate.x + Math.ceil(i / 2) * 0.33 * (i % 2 ? 1 : -1)
      const door = entrance(id, x)
      if (door !== undefined && door < 65 && door > -71)
        return { x: door, z: wall * gate.side, yaw: gate.side > 0 ? Math.PI : 0, pitch: 0 }
    }
  }
  if (id === 'fore') return { x: 97.1, z: 0, yaw: -half, pitch: 0.06 }
  if (id === 'stern') return { x: -103.2, z: 0, yaw: half, pitch: 0.06 }
}
