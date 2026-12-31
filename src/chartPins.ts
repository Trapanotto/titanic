import { decks, places } from './catalog.ts'
import { hallDeck, hallId, hallTitle, boilerRooms, roomByKey, type Room } from './manifest.ts'
import { localRoom } from './roomPlan.ts'
import { tierLabel } from './landings.ts'
import { markHere, type Mark } from './navigator.ts'
import { tourStops } from './tourStops.ts'

export type Sheet = { compartment?: Room; id: string; tier: number; deck: number; title: string }
function sheets() {
  const options: Sheet[] = []
  const add = (id: string, tier: number, deck: number, name: string, compartment?: Room) =>
    options.push({ id, tier, deck, compartment, title: decks[deck] + ' · ' + name })
  for (let deck = 0; deck < decks.length; deck++) {
    add(hallId(deck), 0, deck, hallTitle(deck) + ' und Räume')
    if (deck <= 6) {
      add('stairs', deck - 1, deck, 'Freitreppe')
      if (deck >= 1 && deck <= 5) add('stairs', deck + 10, deck, 'Zwischenabsatz')
    }
    for (const { id, title } of places.filter(
      (p) => p.deck === deck && !['stairs', 'suite', 'road'].includes(p.id),
    )) {
      for (const compartment of id === 'boilers' ? boilerRooms : [undefined]) {
        const roomName = compartment?.title ?? title
        add(id, 0, deck, roomName, compartment)
        if (id === 'fore') add(id, 1, deck, 'Ausguck im Fockmast')
        if (id === 'engine' || id === 'boilers')
          for (const s of [-1, 1])
            for (let i = 1; i <= (id === 'engine' ? 4 : 2); i++)
              add(
                id,
                s * i,
                deck,
                roomName + ' · Steg ' + i + ' ' + (s < 0 ? 'links' : 'rechts'),
                compartment,
              )
      }
    }
  }
  return options
}
export const charts = sheets()

export function namePoint(sheet: Sheet, m: Mark) {
  const { id, tier } = sheet
  m.precise = true
  const named = tourStops
    .filter(
      (q) =>
        q.id === id &&
        (!sheet.compartment || sheet.compartment === q.goal) &&
        !sheet.tier &&
        Math.hypot(q.x - m.x, q.z - m.z) < (id === 'pool' ? 0.46 : 1.21),
    )
    .sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]
  if (named) m.label = named.name
  if (id === 'stairs') m.label = 'Freitreppe · ' + tierLabel(tier)
  if (tier && id !== 'stairs') m.label = sheet.title
}

// Never persist a Room object or display text supplied by local storage.
// Resolve the deck, cabin and title again without building any 3D rooms.
export function pinData({ id, tier, goal, room, x, z, precise, label }: Mark) {
  return { id, tier, key: goal.key, room, x, z, precise, label }
}
export function restorePins(raw: unknown): Mark[] {
  if (!Array.isArray(raw)) return []
  const pins: Mark[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const { id, tier, key, room, x, z, precise, label } = entry
    if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 150 || Math.abs(z) > 150) continue
    const sheet = charts.find(
      (q) => q.id === id && q.tier === tier && (!q.compartment || q.compartment.key === key),
    )
    if (!sheet) continue
    const deck = hallDeck(id)
    const current = deck < 0 ? undefined : localRoom(deck, { x, z, yaw: 0, pitch: 0 }, roomByKey.get(room))
    if (room !== current?.key) continue
    const mark = markHere(id, { x, z }, current, tier, sheet.compartment)
    if (!mark || mark.goal.key !== key) continue
    if (precise === true) namePoint(sheet, mark)
    if (mark.label === label) pins.push(mark)
  }
  return pins
}
