import { decks } from './catalog.ts'
import { code, nameOf, rooms, type Room } from './manifest.ts'
import { tourStops, type TourStop } from './tourStops.ts'

export type Destination = { goal: Room; point?: TourStop; name: string }

const collator = new Intl.Collator('de', { numeric: true })
export const compareRooms = (a: Room, b: Room) => collator.compare(nameOf(a), nameOf(b))

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize('NFC')
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}
const compact = (s: string) => s.replace(/[\s·.-]/g, '')

function entry(destination: Destination) {
  const { goal, point, name } = destination
  const title = compact(fold(point ? name : goal.title))
  const context = compact(fold((point ? goal.title : '') + decks[goal.deck]))
  return {
    destination,
    title,
    text: compact(fold(name)) + context,
    reverse: point ? compact(fold(goal.title)) + title : '',
    cabin: !point && goal.number ? code(goal).toLowerCase() : '',
    priority: point ? 3 : !goal.target ? 4 : /ersten Klasse/.test(goal.title) ? 1 : 2,
  }
}

function buildIndex() {
  return [
    ...rooms
      .slice()
      .sort(compareRooms)
      .map((goal) => entry({ goal, name: nameOf(goal) })),
    ...tourStops.map((point) => entry({ goal: point.goal, point, name: point.name })),
  ]
}

let index: ReturnType<typeof buildIndex> | undefined

// Keep the display order within each group without sorting on each keystroke.
export function searchDirectory(input: string) {
  const words = fold(input).split(/\s+/).map(compact).filter(Boolean)
  const q = words.join('')
  if (!q) return undefined
  const cabin = q.replace(/^kabine/, '').replace(/^([a-g])(\d)$/, '$10$2')
  const cabinQuery = /^(kabine)?[a-g]\d+$/.test(q)
  const groups: Destination[][] = Array.from({ length: 7 }, () => [])
  for (const item of (index ??= buildIndex())) {
    const { destination, title, text, reverse, priority } = item
    if (item.cabin && item.cabin === cabin) {
      groups[0].push(destination)
    } else if (
      text.includes(q) ||
      reverse.includes(q) ||
      (!cabinQuery && words.length > 1 && words.every((w) => text.includes(w)))
    ) {
      const starts =
        title.startsWith(q) ||
        (!cabinQuery && words.length > 1 && words.some((w) => w.length > 2 && title.startsWith(w)))
      groups[starts ? priority : destination.point ? 6 : 5].push(destination)
    }
  }
  return groups.flat()
}

// Only look up trusted catalogue entries. A room key alone can point to a
// different cabin after the layout changes.
export function destinationId({ goal, point, name }: Destination) {
  return (point ? 'point/' : 'room/') + goal.key + '/' + name
}

let byId: Map<string, Destination> | undefined
export function restorePlan(raw: unknown): Destination[] {
  if (!Array.isArray(raw) || !raw.length) return []
  byId ??= new Map(
    (index ??= buildIndex()).map(({ destination }) => [destinationId(destination), destination]),
  )
  const result = []
  for (const key of raw) {
    const stop = byId.get(key)
    if (!stop) return []
    result.push(stop)
  }
  return result
}
