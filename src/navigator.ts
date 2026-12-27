import { deckDoorDepth } from './gateLeaf.ts'
import { thirdDeckAt, thirdDoor, mailDeckAt, mailDoor } from './mealDoors.ts'
import { chamber, nextBulkhead } from './stokeholds.ts'
import { deckOnStairs, tierLabel, stepTargets } from './landings.ts'
import { aExits, openings, insideDoor, doorOffset } from './aDoors.ts'
import { adjoining, passagePoint, gangX } from './saloonDoors.ts'
import { squashEntrance, squashExitZ } from './racquets.ts'
import { hallDeck, trunks, layouts, nearestGate, nameOf, type Room } from './manifest.ts'
import { suiteView } from './parlours.ts'
import { threshold } from './pilot.ts'
import { deckDoors } from './hull.ts'
import { decks, place, outdoor } from './catalog.ts'
import type { Floor } from './walk.ts'
import { navigationRoom, wheelPort, wheelStarboard } from './wheelhousePlan.ts'

export type Position = { x: number; z: number }
type Stop = Position & { align?: number; through?: boolean; extend?: Position; label: string }
export type Instruction = { toward: Position; distance: number; label: string }
// Cache a distance field for just the current leg. Furniture is installed
// on approach, so changes to the floor invalidate the field automatically.
const lookAhead = 68
class Field {
  private path = new Int32Array(lookAhead + 1)
  width: number
  rows: number
  origin: Position
  distance: Int32Array
  blocks: number
  exits: Stop[]
  spacing: number
  narrow?: Floor
  constructor(f: Floor, exits: Stop[], physicalDeck: boolean, tight = false) {
    // Keep a comfortable distance from furniture. Where that would exclude a
    // walkable passage, allow a second pass near the actual collision radius.
    const spacing = (this.spacing = tight ? 0.06 : 0.14)
    const clearance = tight ? 0.25 : 0.351
    if (tight) this.narrow = f
    const [left, right, bot, top] = f.region
    this.origin = { x: left + clearance, z: bot + clearance }
    const width = (this.width = Math.floor((right - left - 2 * clearance) / spacing) + 1)
    const rows = (this.rows = Math.floor((top - bot - 2 * clearance) / spacing) + 1)
    const dist = (this.distance = new Int32Array(width * rows))
    dist.fill(-1)
    this.blocks = f.blocks.length
    this.exits = exits
    for (const [l, r, a, b] of f.blocks) {
      const u = Math.max(0, Math.ceil((l - left - 2 * clearance) / spacing))
      const v = Math.min(width - 1, Math.floor((r - left) / spacing))
      if (u > v) continue
      for (
        let j = Math.max(0, Math.ceil((a - bot - 2 * clearance) / spacing));
        j <= Math.min(rows - 1, Math.floor((b - bot) / spacing));
        j++
      ) {
        dist.fill(-2, j * width + u, j * width + v + 1)
      }
    }
    const queue = new Int32Array(width * rows)
    let end = 0
    for (const exit of exits) {
      const cell = this.nearest(exit, -1)
      if (cell >= 0 && dist[cell] < 0) {
        dist[cell] = 0
        queue[end++] = cell
      }
    }
    const offsets = [1, -1, width, -width]
    for (let i = 0; i < end; i++) {
      const at = queue[i],
        col = at % width
      for (const delta of offsets) {
        const next = at + delta
        if (dist[next] !== -1 || (col === 0 && delta === -1) || (col === width - 1 && delta === 1)) continue
        if (!physicalDeck) {
          const a = this.point(at),
            b = this.point(next)
          if (Math.abs(f.height(a.x, a.z) - f.height(b.x, b.z)) > 0.22) continue
        }
        dist[next] = dist[at] + 1
        queue[end++] = next
      }
    }
  }
  point(i: number) {
    const spacing = this.spacing
    return {
      x: this.origin.x + (i % this.width) * spacing,
      z: this.origin.z + Math.floor(i / this.width) * spacing,
    }
  }
  nearest(p: Position, minimum = 0) {
    const spacing = this.spacing
    const u = Math.round((p.x - this.origin.x) / spacing)
    const v = Math.round((p.z - this.origin.z) / spacing)
    let best = Infinity,
      chosen = -1
    for (let x = u - 3; x <= u + 3; x++)
      for (let z = v - 3; z <= v + 3; z++) {
        const i = z * this.width + x
        if (x < 0 || x >= this.width || z < 0 || z >= this.rows || this.distance[i] < minimum) continue
        const d = (this.origin.x + x * spacing - p.x) ** 2 + (this.origin.z + z * spacing - p.z) ** 2
        if (d < best) {
          chosen = i
          best = d
        }
      }
    return chosen
  }
  visible(from: Position, to: Position) {
    const spacing = this.spacing
    const dx = to.x - from.x,
      dz = to.z - from.z
    const steps = Math.ceil(Math.hypot(dx, dz) / (0.47 * spacing))
    if (steps === 0) return true
    let started = false
    for (let i = 0; i <= steps; i++) {
      if (this.narrow && !this.narrow.clear(from.x + (dx * i) / steps, from.z + (dz * i) / steps))
        return false
      const x = Math.round((from.x - this.origin.x + (dx * i) / steps) / spacing)
      const z = Math.round((from.z - this.origin.z + (dz * i) / steps) / spacing)
      if (this.distance[z * this.width + x] < 0) {
        if (started || i > 3) return false
      } else started = true
    }
    return true
  }
  next(p: Position): Instruction | undefined {
    let cell = this.nearest(p)
    if (cell < 0) return
    const width = this.width,
      dist = this.distance
    // The distance field already contains the full length. Only trace the
    // visible prefix unless the endpoint decides between several doors.
    const steps = dist[cell]
    const horizon = Math.min(steps, lookAhead)
    const trace = this.exits.length === 1 ? horizon : steps
    const path = this.path
    for (let i = 1; i <= trace; i++) {
      const next = steps - i
      // Preserve the tie-break order at junctions. Never wrap between rows.
      if (dist[cell + width] === next) cell += width
      else if (dist[cell - width] === next) cell -= width
      else if (cell % width > 0 && dist[cell - 1] === next) cell--
      else if (cell % width < width - 1 && dist[cell + 1] === next) cell++
      else return
      if (i <= horizon) path[i] = cell
    }
    let exit = this.exits[0]
    if (this.exits.length > 1) {
      const end = this.point(cell)
      exit = this.exits.reduce((best, v) => (length(end, best) < length(end, v) ? best : v))
    }
    let toward: Position = exit
    for (let i = horizon; i >= 1; i--) {
      toward = this.point(path[i])
      if (this.visible(p, toward)) break
    }
    // Keep pointing through the threshold after passing the approach
    // point, including when walking backwards or resuming inside a doorway.
    if (exit.extend && exit.through) {
      const dx = exit.extend.x - exit.x,
        dz = exit.extend.z - exit.z
      const t = Math.max(0, Math.min(1, ((p.x - exit.x) * dx + (p.z - exit.z) * dz) / (dx * dx + dz * dz)))
      if (Math.hypot(p.x - exit.x - t * dx, p.z - exit.z - t * dz) < (exit.align ?? 0.45))
        toward = exit.extend
      else if (exit.align && length(p, exit) < 0.49) toward = exit
    } else if (length(p, exit) < 0.45) toward = exit.extend ?? exit
    return {
      toward,
      label: exit.label,
      distance: Math.max(length(p, exit), steps * this.spacing),
    }
  }
}
const length = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.z - b.z)
function exits(id: string, deck: number, p: Position, room: Room, compartment?: Room): Stop[] {
  if (deck < 0) {
    const label = 'Zum Gang'
    if (id === 'bridge') {
      const starboard = room === navigationRoom || (room.deck === 0 && room.title === 'Kapitänskajüte')
      const frame = starboard ? wheelStarboard : wheelPort
      return [
        {
          ...insideDoor(frame, 0.617),
          extend: insideDoor(frame, -0.45),
          label: starboard ? 'Zum Navigationszimmer' : label,
          through: true,
        },
      ]
    }
    if (outdoor.has(id)) {
      return deckDoors(id).map((door) => ({
        ...threshold(door, deckApproach),
        label,
        through: true,
        align: 0.24,
        extend: threshold(door, -0.52),
      }))
    }
    if (id === 'mail') {
      if (room.target === 'mail')
        return [{ x: 0, z: room.deck === 8 ? -5.34 : -0.762, label: 'Zur Posttreppe' }]
      const dest = room.deck >= 8 ? 8 : 7,
        door = mailDoor(dest)
      return [
        {
          ...insideDoor(door, 0.545),
          label: dest === 8 ? 'Zum Orlopdeck' : 'Zum G-Deck',
          extend: insideDoor(door, -0.447),
          through: true,
        },
      ]
    }
    if (id === 'third') {
      if (room.target === 'third') return [{ x: 0, z: room.deck === 5 ? -6.37 : -0.962, label: 'Zur Treppe' }]
      const dest = room.deck <= 5 ? 5 : 6
      const door = thirdDoor(dest)
      return [
        {
          ...insideDoor(door, 0.545),
          label: dest === 5 ? 'Zur Scotland Road' : 'Zum F-Deck',
          extend: insideDoor(door, -0.447),
          through: true,
        },
      ]
    }
    if (id === 'squash') {
      const dest = room.deck < 7 ? 6 : 7
      const x = squashEntrance(dest).x
      return [{ x, z: squashExitZ - 0.66, label: 'Zum ' + decks[dest], extend: { x, z: squashExitZ + 0.4 } }]
    }
    if (openings[id])
      return aExits(id).map((q) => ({
        ...insideDoor(q, 0.644),
        label,
        extend: insideDoor(q, -0.5),
        through: true,
      }))
    const z = (id === 'boilers' ? chamber(compartment).hall : place(id).length / 2) - 0.648
    return gangX(id, room.deck).map((x) => ({ x, z, label, extend: { x, z: z + 1 } }))
  }
  if ((deck === 7 || deck === 8) && room.target === 'mail' && room.deck !== deck)
    room = layouts[deck].find((c) => c.target === 'mail')!
  if (deck === 5 && room.target === 'third' && room.deck === 6)
    room = layouts[5].find((c) => c.target === 'third')!
  if (deck !== room.deck) {
    const step = Math.sign(room.deck - deck)
    const upper = Math.min(deck, deck + step)
    const z = upper % 2 ? -1.31 : 1.31
    const label = (step > 0 ? 'Hinab zum ' : 'Hinauf zum ') + decks[deck + step]
    const score = (x: number) => Math.abs(p.x - x) + Math.abs(x - room.x)
    const mid = trunks.reduce((a, b) => (score(a) <= score(b) ? a : b))
    return [{ x: mid + step * 0.199, z, label, extend: { x: mid - step * 1.12, z } }]
  }
  if (room.area) return [{ ...suiteView(room), label: 'Zum Ziel' }]
  return [
    {
      x: room.x,
      z: room.z + room.dir * (room.target ? -0.523 : 0.674),
      label: 'Zur Tür',
      extend: { x: room.x, z: room.z + room.dir * 0.882 },
    },
  ]
}

// Where on deck the way to a door begins, measured from the deckhouse wall.
const deckApproach = 1.92

export type Mark = {
  precise?: boolean
  tier: number
  id: string
  x: number
  z: number
  goal: Room
  room?: string
  label: string
}
export function markHere(
  id: string,
  p: Position,
  current?: Room,
  tier = 0,
  compartment?: Room,
): Mark | undefined {
  const d = hallDeck(id)
  if (id === 'film' || id === 'orbit' || !id) return
  const deck =
    id === 'mail'
      ? mailDeckAt(p)
      : id === 'third'
        ? thirdDeckAt(p)
        : id === 'stairs'
          ? deckOnStairs(tier)
          : id === 'squash' && p.z > 4.57 && p.x > 0
            ? 6
            : place(id).deck
  const goal =
    d >= 0
      ? (current ?? layouts[d].find((c) => !!c.kind))
      : (compartment ?? nearestGate(deck, id, p.x, Math.sign(p.z)))
  if (!goal) return
  const label = current
    ? nameOf(current)
    : d >= 0
      ? decks[d] + ' · Gang'
      : id === 'squash' && deck === 6
        ? 'Squashgalerie'
        : (compartment?.title ?? place(id).title)
  return {
    id,
    x: p.x,
    z: p.z,
    goal,
    room: current?.key,
    tier,
    label:
      id === 'stairs'
        ? label + ' · ' + tierLabel(tier)
        : id === 'fore' && tier
          ? 'Ausguck'
          : tier
            ? label + ' · Steg ' + Math.abs(tier)
            : label,
  }
}
export class Navigator {
  mark?: Mark
  goal: Room
  private field?: Field
  private floor?: Floor
  private last?: Position
  private guide?: Instruction
  constructor(goal: Room, mark?: Mark) {
    this.goal = goal
    this.mark = mark
  }
  reached(id: string, current: Room | undefined, p: Position, level: number | Floor = 0, compartment?: Room) {
    const tier = typeof level === 'number' ? level : level.tier
    if (compartment && compartment.key !== this.goal.key) return false
    if (this.mark)
      return (
        this.mark.tier === tier &&
        this.mark.id === id &&
        this.mark.room === current?.key &&
        length(p, this.mark) < (this.mark.precise ? 0.27 : 0.46)
      )
    if (this.goal.target === 'stairs' && id === 'stairs') return this.goal.deck === tier + 1 && p.z > 1.63
    // A staircase changes the displayed deck halfway up. Keep guiding
    // until the visitor has actually stepped onto the destination level.
    if (this.goal.target === id && typeof level !== 'number') {
      const door =
        id === 'mail'
          ? mailDoor(this.goal.deck)
          : id === 'third'
            ? thirdDoor(this.goal.deck)
            : id === 'squash'
              ? squashEntrance(this.goal.deck)
              : undefined
      if (door) return Math.abs(level.height(p.x, p.z) - level.height(door.x, door.z)) < 0.001
    }
    if (this.goal.target === 'mail' && id === 'mail') return this.goal.deck === mailDeckAt(p)
    if (this.goal.target === 'third' && id === 'third') return this.goal.deck === thirdDeckAt(p)
    if (this.goal.target === 'squash' && id === 'squash')
      return this.goal.deck === (p.z > 4.57 && p.x > 0 ? 6 : 7)
    return this.goal.key === current?.key || this.goal.target === id
  }
  next(id: string, f: Floor, p: Position, compartment?: Room) {
    if (this.floor !== f || !this.field || this.field.blocks !== f.blocks.length) {
      const d = hallDeck(id)
      const local =
        this.mark?.id === id && (!compartment || compartment.key === this.goal.key) ? this.mark : undefined
      const tier = local?.tier ?? 0
      const rung = f.ladders.find((l) => l.destination.tier === f.tier + Math.sign(tier - f.tier))
      const wanted = this.mark?.id === 'stairs' ? this.mark.tier : Math.min(6, this.goal.deck) - 1
      const goalId = this.mark?.id ?? this.goal.target
      const opening = openings[id]?.next === goalId ? openings[id] : undefined
      const adjacent = adjoining(id, goalId, f.tier)
      const bulkhead = nextBulkhead(f, this.goal)
      const stops = bulkhead
        ? [bulkhead]
        : opening
          ? [
              {
                ...insideDoor(opening, 0.697),
                label: 'Zum Durchgang',
                through: true,
                extend: insideDoor(opening, -0.54),
              },
            ]
          : id === 'stairs' && wanted !== f.tier
            ? stepTargets(f.tier, wanted)
            : id === 'stairs' && !this.mark && this.goal.target === 'stairs'
              ? [{ ...f.spawn, label: 'Zum Absatz' }]
              : adjacent
                ? (id === 'stairs' || adjacent === 'stairs' ? [1] : [-1, 1]).map((side) => ({
                    ...passagePoint(id, adjacent, 0.69, f.tier, side)!,
                    through: true,
                    extend: passagePoint(id, adjacent, -0.5, f.tier, side)!,
                    label: adjacent === this.goal.target ? 'Zum Eingang' : place(adjacent).title,
                  }))
                : rung && tier !== f.tier
                  ? [
                      {
                        x: rung.x,
                        z: rung.z,
                        extend: { x: rung.x - 0.827 * rung.side, z: rung.z },
                        label:
                          Math.abs(rung.destination.tier) > Math.abs(f.tier)
                            ? 'Leiter hinauf'
                            : 'Leiter hinab',
                      },
                    ]
                  : local
                    ? [
                        {
                          x: local.x,
                          z: local.z,
                          label: local.precise ? 'Zum Ziel' : 'Zur Markierung',
                        },
                      ]
                    : exits(id, d, p, this.goal, compartment)
      // The two flights are equidistant at the boat landing door. Commit
      // to the unobstructed side before turning. Recalculating the choice
      // on the centreline can send a visitor back across the moving leaf.
      const enteringLanding =
        id === 'stairs' &&
        f.tier === -1 &&
        wanted !== -1 &&
        Math.abs(p.x) < 0.7 &&
        p.z > 5 &&
        stops.length === 2
      this.field = new Field(f, enteringLanding ? stops.filter((e) => e.x < 0) : stops, d >= 0)
      this.floor = f
      this.last = undefined
    }
    // The recessed public doors lie beyond the normal collision margin.
    // The distance field deliberately stops there. Continue to the correct
    // side of the door until a full-width part of the floor is available.
    const door = f.threshold
    if (door) {
      const { depth, side } = doorOffset(door, p)
      // The deck door swings into the room. Finish clearing the open leaf
      // before turning towards the descending flight or along the promenade.
      const outward = this.field.exits.find(
        (e) =>
          e.extend &&
          length(e, door) < (outdoor.has(id) ? deckApproach - deckDoorDepth + 0.1 : 0.77) &&
          doorOffset(door, e.extend).depth < 0 &&
          Math.abs(doorOffset(door, e.extend).side) < 0.1,
      )
      if (!outward && outdoor.has(id) && depth >= 0 && depth < 1.448 && Math.abs(side) < 0.37) {
        const clear = insideDoor(door, 1.48)
        if (f.clear(clear.x, clear.z) && !this.field.exits.some((e) => length(e, p) < 0.52)) {
          this.last = undefined
          return {
            toward: clear,
            label: 'Durch die Tür',
            distance: length(p, clear) + (this.field.next(clear)?.distance ?? 0),
          }
        }
      }
      if (depth < 0.419 && Math.abs(side) < 0.302) {
        const toward = insideDoor(door, outward ? -0.321 : 0.608)
        const next = this.field.next(insideDoor(door, 0.525))
        this.last = undefined
        return {
          toward,
          label: outward?.label ?? next?.label ?? 'Zum Ziel',
          distance: (next?.distance ?? 0) + length(p, toward),
        }
      }
    }
    if (!this.last || length(p, this.last) > 0.076 || (this.guide && length(p, this.guide.toward) < 0.09)) {
      this.guide = this.field.next(p)
      if (!this.guide && !this.field.narrow) {
        this.field = new Field(f, this.field.exits, hallDeck(id) >= 0, true)
        this.guide = this.field.next(p)
      }
      this.last = { x: p.x, z: p.z }
    }
    return this.guide
  }
}
