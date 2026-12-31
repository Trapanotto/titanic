import { levels, place } from './catalog.ts'
import { layouts, deckPortal, hallId, passageEnd, type Room } from './manifest.ts'
import { fittings } from './lodging.ts'

export type Bay = {
  deck: number
  side: number
  x: number
  y: number
  z: number
  id: string
  room?: Room
  curtained: boolean
  // Centre and outward normal of the corresponding opening in room coordinates.
  inside: { x: number; y: number; z: number; yaw: number }
}
export const deckExits = layouts.slice(0, 2).map((deck) => deck.filter(deckPortal))
export function exitStations(deck: number, side?: number) {
  return deckExits[deck].filter((c) => !side || c.side === side).map((c) => c.x)
}
function plan(deck: number, side: number) {
  const list: Bay[] = []
  const doors = exitStations(deck, side)
  function put(
    x: number,
    id: string,
    u: number,
    v: number,
    yaw: number,
    height = 1.63,
    curtains = false,
    room?: Room,
  ) {
    if (doors.some((a) => Math.abs(a - x) < 1.42) || list.some((b) => Math.abs(b.x - x) < 1.36)) return
    list.push({
      deck,
      side,
      x,
      y: levels[deck] + 1.63,
      z: side * (deck ? 9.175 : 7),
      id,
      room,
      curtained: curtains,
      inside: { x: u, y: height, z: v, yaw },
    })
  }
  for (const c of layouts[deck]) {
    if (!c.kind || c.target || c.side !== side || c.dir !== side || c.area || fittings(c).skylight) continue
    const curtains = ['class1', 'suite', 'officers', 'engineers', 'mess', 'office'].includes(c.kind)
    put(c.x, c.key, 0, -4.264, Math.PI, 1.63, curtains, c)
  }
  const half = Math.PI / 2
  if (!deck) {
    if (side > 0) {
      const p = place('gym')
      for (let j = 0; j < 8; j++) {
        const z = ((j - 3.5) * p.length) / 8
        put(23 + z, 'gym', -p.width / 2 + 0.249, z, -half)
      }
    }
    for (const u of [-3.6, -1.66, 1.66, 3.6]) put(32.26 + u, 'stairs', side * 5.816, -u, half * side, 4.93)
  } else {
    for (const u of [-7.63, -4.4, -2.32, 2.32, 4.4, 7.63]) {
      put(3.36 + u, 'lounge', side * 8.16, -u, half * side)
    }
    if (side < 0) {
      for (const u of [-1.76, 0, 1.76]) {
        put(20.48 + u, 'writing', -2.26 + u, -5.24, Math.PI, 1.67, true)
      }
      for (const u of [2.4, 4.13]) put(21.57 + u, 'writing', u, -4.81, Math.PI, 1.67, true)
    }
    for (const u of [-6.04, -4.17, 4.17, 6.04]) put(-37 + u, 'smoking', side * 9.19, -u, half * side)
    for (const u of [-3.25, -0.82, 0.82, 3.25]) put(-65.1 + u, 'veranda', side * 9.34, -u, half * side)
  }
  for (const c of layouts[deck]) {
    if (c.kind || c.dir !== side || c.side !== side) continue
    if (deck === 0 && ((c.x > 14 && side === 1 && c.x < 30) || c.x > 57)) continue
    if (deck === 1 && ((c.x > -46 && c.x < 14) || (side === -1 && c.x > 14))) continue
    if (list.some((b) => Math.abs(b.x - c.x) < 2.25)) continue
    put(c.x, hallId(deck), c.x, side * (passageEnd - 0.199), side === 1 ? 0 : Math.PI, levels[deck] + 1.63)
  }
  return list.sort((a, b) => a.x - b.x)
}
export const deckBays = [0, 1].flatMap((deck) => [-1, 1].flatMap((side) => plan(deck, side)))

// The opening of a door on deck stands this far before the deckhouse wall. The
// closed leaf that is seen from afar fits in between.
export const deckDoorDepth = 0.17

// Coordinates on the bulkhead. The yaw points into the ship. Both the
// modeled threshold and route planner refer to this inventory.
export type DeckDoor = { x: number; z: number; yaw: number; gateKey?: string }
function thresholdList(id: 'boat' | 'promenade') {
  const width = id === 'boat' ? 7 : 9.175
  return deckExits[id === 'boat' ? 0 : 1].map(({ x, side, key }) => ({
    x,
    z: side * width,
    yaw: side > 0 ? 0 : Math.PI,
    gateKey: key,
  }))
}
const exits: Record<string, DeckDoor[]> = {
  fore: [{ x: 96, z: 0, yaw: Math.PI / 2 }],
  stern: [{ x: -102, z: 0, yaw: -Math.PI / 2 }],
  boat: thresholdList('boat'),
  promenade: thresholdList('promenade'),
}
export function deckDoors(id: string): DeckDoor[] {
  return exits[id] ?? []
}
