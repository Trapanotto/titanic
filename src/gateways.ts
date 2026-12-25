import { thirdDeckAt, thirdDoor, mailDeckAt, mailDoor } from './mealDoors.ts'
import { chamber } from './stokeholds.ts'
import { outsideDoor } from './pilot.ts'
import { place, outdoor } from './catalog.ts'
import { layouts, hallDeck, hallId, type Room } from './manifest.ts'
import { gangX } from './saloonDoors.ts'
import { aExits, doorOffset, insideDoor, type Frame } from './aDoors.ts'
import { isFlight, deckOnStairs } from './landings.ts'
import { squashEntrance, squashExitZ } from './racquets.ts'
import { deckDoorDepth, gateStyle } from './gateLeaf.ts'
import { navigationDoor, wheelGate, wheelPort, wheelStarboard } from './wheelhousePlan.ts'
import type { Walker } from './passages.ts'
import type { Floor } from './walk.ts'

export type Gateway = { gate: Room; to: string; here: Frame; there: Frame; fromHall: boolean }
export const linkedGate = (c: Room) => c.kind === 'gate' && !!c.target
export function gateFrames(gate: Room) {
  const id = gate.target
  const hall = { x: gate.x, z: gate.z - gate.dir * 0.245, yaw: gate.dir > 0 ? Math.PI : 0 }
  let rooms: Frame[]
  const a = aExits(id)
  if (id === 'bridge') rooms = [wheelPort]
  else if (outdoor.has(id)) {
    const door = outsideDoor(id, gate)!
    rooms = [{ ...door, ...insideDoor(door, deckDoorDepth) }]
  } else if (a.length) rooms = a.map((q) => ({ ...q, ...insideDoor(q, 0.188) }))
  else if (id === 'mail') rooms = [mailDoor(gate.deck)]
  else if (id === 'third') rooms = [thirdDoor(gate.deck)]
  else if (id === 'boilers') rooms = [{ x: 0, z: chamber(gate).hall - 0.35, yaw: Math.PI }]
  else if (id === 'squash') rooms = [{ x: squashEntrance(gate.deck).x, z: squashExitZ - 0.33, yaw: Math.PI }]
  else {
    const trim =
      id === 'engine'
        ? 0.68
        : id === 'stairs' || id === 'pool' || id === 'bath' || id === 'reception' || id === 'dining'
          ? 0.427
          : 0.376
    rooms = gangX(id, gate.deck).map((x) => ({ x, z: place(id).length / 2 - trim, yaw: Math.PI }))
  }
  return { hall, rooms }
}
const gates = layouts.map((deck) => deck.filter(linkedGate).map((gate) => ({ gate, ...gateFrames(gate) })))
export function nearGate(
  id: string,
  f: Floor,
  p: Walker,
  lastGate?: Room,
  previousSide?: Frame,
  sight = false,
) {
  const hall = hallDeck(id)
  if ((f.tier && !f.well) || isFlight(f.tier) || id === 'orbit') return
  const d =
    hall >= 0
      ? hall
      : id === 'mail'
        ? mailDeckAt(p)
        : id === 'third'
          ? thirdDeckAt(p)
          : id === 'stairs'
            ? deckOnStairs(f.tier)
            : id === 'squash' && p.x > 0
              ? 6
              : place(id).deck
  let selected: Gateway | undefined,
    score = Infinity
  if (id === 'bridge')
    consider({ gate: wheelGate, to: hallId(0), here: wheelStarboard, there: navigationDoor, fromHall: false })
  if (hall === 0 && p.z > 7.25)
    consider({ gate: wheelGate, to: 'bridge', here: navigationDoor, there: wheelStarboard, fromHall: true })
  for (const { gate, hall: front, rooms } of gates[d] ?? []) {
    if (hall >= 0) {
      const preferred =
        lastGate === gate && previousSide && rooms.includes(previousSide) ? previousSide : rooms.at(-1)!
      consider({ gate, to: gate.target, here: front, there: preferred, fromHall: true })
    } else if (gate.target === id) {
      if (!outdoor.has(id) && lastGate?.target === id && lastGate.deck === d && gate !== lastGate) continue
      for (const here of rooms) consider({ gate, to: hallId(d), here, there: front, fromHall: false })
    }
  }
  function consider(link: Gateway) {
    const { depth, side } = doorOffset(link.here, p)
    if (depth < -0.225) return
    const glazed = sight && gateStyle(link.gate) !== 'salon'
    if (depth > 2.94 || Math.abs(side) > 1.45) {
      // The deep brass sleeve masks the pane at grazing angles. Extending
      // sight must never change which door the player can walk through.
      if (!glazed || depth > 10 || Math.abs(side) > Math.min(7, 0.6 + depth * 2.8)) return
    }
    if (
      glazed &&
      depth > 1.5 &&
      (p.x - link.here.x) * Math.sin(p.yaw) + (p.z - link.here.z) * Math.cos(p.yaw) < -0.55
    )
      return
    const cost =
      Math.hypot(depth, side * 1.45) + (depth > 0.661 ? 0.43 * (1 - Math.cos(p.yaw - link.here.yaw)) : 0)
    if (cost < score) {
      score = cost
      selected = link
    }
  }
  return selected
}
