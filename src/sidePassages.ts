import { aisleWall, passageEnd, layouts, deckPortal, hallId, type Room } from './manifest.ts'
import { panels } from './ceilings.ts'
import { deckBays } from './deckBays.ts'
import { brass, cream, light, sides, type Craft } from './craft.ts'
import type { Floor } from './walk.ts'

// The passage, cabins and deck each have their own local coordinates.
// Continue the actual passage floor as far as the *outer* wall of the cabins.
// Neighbouring windows share a landing without partitions between them.
const windows = new Set(
  deckBays.filter((b) => b.id === hallId(b.deck)).map((b) => [b.deck, b.side, b.x].join('/')),
)
const runs = new Map<Room, { left: boolean; right: boolean; end: number }>()
const reveals = new Map<string, [number, number]>()
for (const deck of layouts.slice(0, 2)) {
  for (const side of sides) {
    const row = deck.filter((c) => c.side === side && c.dir === side).sort((a, b) => a.x - b.x)
    const extended = row.map((c) => deckPortal(c) || windows.has([c.deck, side, c.x].join('/')))
    row.forEach((c, i) => {
      if (!extended[i]) return
      let a = i,
        b = i
      while (extended[a - 1]) a--
      while (extended[b + 1]) b++
      reveals.set([c.deck, side, c.x].join('/'), [row[a].x - row[a].w / 2, row[b].x + row[b].w / 2])
      runs.set(c, {
        left: !extended[i - 1],
        right: !extended[i + 1],
        end: deckPortal(c) ? Math.abs(c.z) : passageEnd,
      })
    })
  }
}

// A line of sight to any part of the sash must first cross the open end
// of its side passage. Neighbouring bays can share an undivided landing.
export function visibleSash(
  bay: { deck: number; side: number; x: number; room?: Room },
  eye: { x: number; z: number },
  paneZ: number,
) {
  const { deck, side, x, room } = bay
  const walls = room ? [x - 0.576, x + 0.576] : reveals.get([deck, side, x].join('/'))
  if (!walls) return true
  const eyeZ = eye.z * side
  if (eyeZ > aisleWall && room) return Math.abs(eye.x - x) < room.w / 2 + 0.1
  const t = Math.max(0, (aisleWall - eyeZ) / (side * paneZ - eyeZ))
  const mid = eye.x + (x - eye.x) * t
  return mid + 0.54 * t >= walls[0] - 0.06 && mid - 0.54 * t <= walls[1] + 0.06
}

export function sideFloor(c: Room, floor: Floor) {
  const run = runs.get(c)
  if (!run) return false
  const { x, w, side } = c
  const length = run.end - aisleWall
  floor.add(x, side * run.end, w, 0.128)
  for (const s of sides) {
    if (s < 0 ? run.left : run.right)
      floor.add(x + s * (w / 2 - 0.038), side * (aisleWall + length / 2), 0.09, length)
    else if (deckPortal(c)) floor.add(x + s * (w / 2 - 0.038), side * (passageEnd + 0.126), 0.09, 0.26)
  }
  return true
}

export function sidePassage(c: Room, k: Craft) {
  const run = runs.get(c)
  if (!run) return c.z
  const { x, w, side } = c
  const length = run.end - aisleWall
  const z = side * (aisleWall + length / 2)
  k.box('11/2/3', x, -0.057, z, w, 0.12, length)
  k.box(panels(w, length, 1.5), x, 2.603, z, w, 0.116, length)
  k.box('20', x, 2.444, side * (aisleWall + 0.075), w, 0.192, 0.15)
  k.box(brass, x, 0.006, side * (aisleWall + 0.034), w, 0.012, 0.068)
  k.tube(brass, x, 2.473, z, 0.149, 0.158)
  k.ball(light, x, 2.352, z, 0.152, 0.124, 0.152)
  for (const s of sides) {
    const edge = x + (s * w) / 2
    if (!(s < 0 ? run.left : run.right)) {
      if (deckPortal(c)) k.box('20', edge - s * 0.039, 1.279, side * (passageEnd + 0.109), 0.078, 2.56, 0.276)
      continue
    }
    k.box('3/3/1', edge - s * 0.039, 1.277, z, 0.078, 2.554, length)
    for (const h of [0.088, 0.805, 2.405]) {
      k.box('20', edge - s * 0.094, h, z, 0.063, h === 0.805 ? 0.065 : 0.159, length)
    }
    k.box(brass, edge - s * 0.128, 0.854, z, 0.019, 0.014, length - 0.09)
    for (let i = 0; i < 4; i++) {
      const u = side * (aisleWall + 0.059 + ((length - 0.118) * i) / 3)
      k.box(cream, edge - s * 0.092, 1.286, u, 0.074, 2.52, 0.093)
      k.box(brass, edge - s * 0.136, 1.632, u, 0.016, 1.302, 0.012)
      k.rod(brass, [edge - s * 0.097, 0.82, u], [edge - s * 0.172, 0.88, u], 0.016)
    }
    k.rod('20', [edge - s * 0.172, 0.88, z - length / 2], [edge - s * 0.172, 0.88, z + length / 2], 0.034)
  }
  return side * run.end
}
