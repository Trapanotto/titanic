import { thirdDeckAt, thirdDoor, mailDeckAt, mailDoor } from './mealDoors.ts'
import { chamber } from './stokeholds.ts'
import { aExits, openings, insideDoor, facesOpening } from './aDoors.ts'
import { squashEntrance, squashExitZ } from './courtPlan.ts'
import type { Ladder } from './walk.ts'
import { connection, passagePoint, gangway, stairOpening } from './saloonDoors.ts'
import { deckOnStairs, isFlight } from './landings.ts'
import { outdoor, place, decks } from './catalog.ts'
import { beam } from './beam.ts'
import { deckDoors, type DeckDoor } from './deckBays.ts'
import { hallDeck, nearestGate, hallId, nameOf, roomByKey, type Room } from './manifest.ts'
import type { Walker } from './passages.ts'
import { navigationDoor, navigationRoom, wheelPort, wheelStarboard } from './wheelhousePlan.ts'

export function exposed(id: string, p: Walker) {
  if (!outdoor.has(id) || id === 'orbit') return false
  const { x, z } = p
  if (id === 'fore' || id === 'stern') return Math.abs(z) > beam(x) - 1.8 || x > 128 || x < -129
  if (id === 'promenade' && x > 13) return false
  return Math.abs(z) > 12.08
}
// A side exit belongs to one gate even if a neighbouring cabin is closer.
export function outsideDoor(id: string, gate: Room) {
  const doors = deckDoors(id)
  return doors.find((d) => d.gateKey === gate.key || (!d.gateKey && gate.target === id))
}
export function threshold(door: DeckDoor, distance: number) {
  return { x: door.x + Math.sin(door.yaw) * distance, z: door.z + Math.cos(door.yaw) * distance }
}
export type Action = {
  ladder?: Ladder
  kind: string
  label: string
  target?: string
  near?: boolean
  furnaceOpen?: boolean
  seat?: Walker
}
export function approach(
  id: string,
  p: Walker,
  current: Room | undefined,
  front: Room | undefined,
  off: Set<string>,
  gate: string,
  tier = 0,
): Action | undefined {
  const { x, z, yaw } = p
  const forward = Math.cos(yaw)
  const d = hallDeck(id)
  if (current === navigationRoom) {
    const facing = facesOpening(p, navigationDoor, 0.73)
    if (facing) return { kind: 'passage', target: 'bridge', label: 'Ruderhaus betreten', ...facing }
  }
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
  if (outdoor.has(id)) {
    for (const door of deckDoors(id)) {
      const f = Math.sin(door.yaw),
        g = Math.cos(door.yaw)
      const depth = (x - door.x) * f + (z - door.z) * g
      const lateral = (x - door.x) * g - (z - door.z) * f
      if (depth > 0 && depth < 2.86 && Math.abs(lateral) < 1.14 && Math.cos(yaw - door.yaw) > 0.43)
        return corridor(Math.abs(lateral) < 0.66 && depth < 0.82)
    }
  } else if (id !== 'orbit') {
    if (id === 'mail') {
      const deck = mailDeckAt(p),
        link = facesOpening(p, mailDoor(deck), 0.719)
      if (link)
        return {
          kind: 'passage',
          label: deck === 8 ? 'Zum Orlopdeck' : 'Zum G-Deck',
          target: hallId(deck),
          ...link,
        }
      return
    }
    if (id === 'third') {
      const deck = thirdDeckAt(p)
      const link = facesOpening(p, thirdDoor(deck), 0.719)
      if (link)
        return {
          kind: 'passage',
          label: deck === 5 ? 'Zur Scotland Road' : 'Zum F-Deck',
          target: hallId(deck),
          ...link,
        }
      return
    }
    if (id === 'squash') {
      const deck = x > 0 ? 6 : 7
      const side = Math.abs(x - squashEntrance(deck).x)
      const dist = squashExitZ - z
      if (side < 1.028 && dist < 1.82 && forward < -0.46)
        return {
          kind: 'passage',
          target: hallId(deck),
          label: deck === 6 ? 'Zum F-Deck' : 'Zum G-Deck',
          near: dist < 0.817 && side < 0.62,
        }
      return
    }
    const open = openings[id]
    if (open) {
      const link = facesOpening(p, open, open.span - 0.13)
      if (link)
        return { kind: 'passage', label: place(open.next).title + ' betreten', target: open.next, ...link }
      for (const door of aExits(id)) {
        const gang = facesOpening(p, door, 0.671)
        if (gang) return corridor(gang.near)
      }
    }
    const dist = (id === 'boilers' ? chamber(roomByKey.get(gate)).hall : place(id).length / 2) - z
    if (id === 'bridge') {
      const port = x < 0
      const facing = facesOpening(p, port ? wheelPort : wheelStarboard, 0.73)
      if (facing) return { ...corridor(facing.near), label: port ? 'Zum Gang' : 'Navigationszimmer betreten' }
      return
    }
    if (id === 'stairs' && isFlight(tier)) return
    if (['stairs', 'reception', 'dining', 'bath', 'pool'].includes(id)) {
      for (const target of ['reception', 'dining', 'stairs', 'pool', 'bath']) {
        const door = connection(id, target, tier)
        if (!door) continue
        const depth = place(id).length / 2 - door.sign * z
        const offset = Math.abs((door.sign === 1 ? x : Math.abs(x)) - door.x)
        const openHall = door.x === 0 && door.sign === 1
        if (depth < 2.28 && offset < (openHall ? stairOpening - 0.19 : 1.21) && forward * door.sign < -0.38)
          return {
            kind: 'passage',
            label: place(target).title + ' betreten',
            target,
            near: depth < 0.82 && offset < (openHall ? stairOpening - 0.24 : 0.93),
          }
      }
      const hallOffset = Math.abs(x - (tier === 3 ? gangway : 0))
      if (id === 'stairs' && dist < 2.04 && hallOffset < 1.25 && forward < -0.36) {
        const level = deckOnStairs(tier)
        return {
          kind: 'passage',
          target: hallId(level),
          label: 'Zum Gang · ' + decks[level],
          near: dist < 0.81 && hallOffset < 0.86,
        }
      }
    }
    if (id === 'stairs') return
    const offset =
      id === 'dining'
        ? Math.abs(Math.abs(x) - 3.78)
        : id === 'reception'
          ? Math.abs(x - gangway)
          : Math.abs(x)
    if (!open && dist < 2.04 && offset < 1.45 && forward < -0.36) {
      const link = corridor(dist < 0.811 && offset < 0.86)
      const c = roomByKey.get(gate)
      if (c?.target === id) link.target = hallId(c.deck)
      return link
    }
  }
  if (exposed(id, p)) return { kind: 'jump', label: 'Über Bord springen' }
  if (id === 'bridge' && Math.hypot(x, z) < 1.42) return { kind: 'helm', label: 'Steuerrad drehen' }
  if (id === 'bridge' && Math.abs(x) > 1.41 && Math.abs(x) < 4.93)
    return { kind: 'bell', label: 'Telegrafenglocke läuten' }
  if (id === 'purser' && Math.hypot(x + 1.07, z - 0.66) < 1.15)
    return { kind: 'dispatch', label: 'Rohrpost absenden' }
  if (id === 'wireless' && Math.abs(x) < 1.1 && z < 0.76) return { kind: 'morse', label: 'Telegramm morsen' }
  if (id === 'pool' && Math.abs(x) < 3.22 && Math.abs(z) < 5.98) {
    const dx = x - Math.max(-1.95, Math.min(1.95, x))
    const dz = z - Math.max(-4.38, Math.min(4.38, z))
    if (dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0.34 * Math.hypot(dx, dz))
      return { kind: 'pool', label: 'Ins Becken steigen' }
  }
}
export function landing(id: string, p: Walker, from: string, gate?: Room) {
  const d = hallDeck(id)
  if (d >= 0) {
    const c =
      !outdoor.has(from) && gate?.target === from && gate.deck === d
        ? gate
        : nearestGate(d, from, p.x, Math.sign(p.z))
    if (c) return { x: c.x, z: c.side * 6, yaw: c.dir === 1 ? 0 : Math.PI, pitch: 0 }
  }
  if (openings[id]) {
    const exit = openings[id].next === from ? openings[id] : aExits(id).at(-1)!
    return { ...insideDoor(exit, 1.122), yaw: exit.yaw + Math.PI, pitch: -0.07 }
  }
  if (hallDeck(from) === 4 && (id === 'stairs' || id === 'reception'))
    return { x: gangway, z: place(id).length / 2 - (id === 'stairs' ? 0.89 : 1.155), yaw: 0, pitch: -0.09 }
  const point = passagePoint(
    id,
    from,
    1.12,
    id === 'stairs' ? (from === 'pool' || from === 'bath' ? 5 : 3) : 0,
    p.x > 0 ? -1 : 1,
  )
  if (point) return point
  if (id === 'mail') {
    const frame = mailDoor(gate?.deck ?? 7)
    return { ...insideDoor(frame, 0.668), yaw: Math.PI + frame.yaw, pitch: -0.151 }
  }
  if (id === 'third') {
    const frame = thirdDoor(gate?.deck ?? 6)
    return { ...insideDoor(frame, 0.668), yaw: Math.PI + frame.yaw, pitch: -0.151 }
  }
  if (id === 'squash') return squashEntrance(gate?.deck ?? 7)
  if (outdoor.has(id) && gate) {
    const door = outsideDoor(id, gate)
    if (door) return { ...threshold(door, 1.187), yaw: door.yaw + Math.PI, pitch: -0.035 }
  }
}
