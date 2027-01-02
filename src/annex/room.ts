/** Helpers for the stations in rooms/: placing, shell, doors back to the passage. */
import type { Builder } from '../core/kit.ts'
import type { Annex, Ctx } from '../core/world.ts'
import { levels, place } from '../data/catalog.ts'
import { layouts, type Room } from '../data/manifest.ts'
import { travel } from '../play/travel.ts'
import type { PersonOpts } from '../world/people.ts'

/** Door of a station in the passages; `deck` chooses between several. */
export const gateOf = (id: string, deck = place(id).deck): Room | undefined => layouts[deck].find(c => c.target === id) ?? layouts.flat().find(c => c.target === id)

export interface Plan {
  /** Inner size: x0, x1 (towards the bow), height, z0, z1 (to starboard). y = 0 is the floor. */
  size: [number, number, number, number, number]
  mood?: 'hall' | 'salon' | 'work' | 'water' | 'engine' | 'veranda'
  /** Windows that really show sea and sky (glass in front of nothing). */
  view?: boolean
  people?: PersonOpts[]
  /** Centre of the room in the ship; default: beside its door in the passage. */
  x?: number; z?: number
  build(b: Builder, ctx: Ctx): Generator<void>
  update?: Annex['update']; enter?: Annex['enter']; leave?: Annex['leave']
}
export function station(id: string, p: Plan): Annex {
  const s = place(id), g = gateOf(id), [x0, x1, h, z0, z1] = p.size, o: [number, number, number] = [p.x ?? g?.x ?? 0, levels[s.deck], p.z ?? 0]
  return {
    id, label: s.title, origin: o, margin: 0, enclosed: !p.view, outdoors: false, mood: p.mood ?? 'hall', people: p.people,
    bounds: [[x0 + o[0], x1 + o[0], o[1] - 0.5, o[1] + h, z0 + o[2], z1 + o[2]]],
    *build(b, ctx) { yield* p.build(b, ctx) }, update: p.update, enter: p.enter, leave: p.leave,
  }
}
/** Interaction at a door that leads back to the passage. Position and heading of the door in room coordinates. */
export function exit(b: Builder, ctx: Ctx, id: string, x: number, z: number, deck = place(id).deck, y = 1.1, label?: string) {
  const g = gateOf(id, deck)
  b.interact({ id: 'exit' + deck, x, y, z, r: 1.9, label: label ?? 'Zum Gang', on: () => { ctx.sound.play('door', { volume: 0.5 }); void travel(ctx, g ? 'room/' + g.key : 'hall' + deck, undefined, g && { ...back(g) }) } })
}
const back = (g: Room) => { const z = Math.abs(g.z) > 10 ? g.side * 7.2 : g.z; return { x: g.x, y: levels[g.deck], z: z - g.dir * 1.2, yaw: -g.dir * Math.PI / 2 } }

export interface Shell {
  wall: string; tint?: number; floor: string; ftint?: number; ceil?: string; ctint?: number; sound?: string
  /** Openings in a wall: [wall, from, to, bottom, top]; wall 'x' | 'X' | 'z' | 'Z' (lower case = negative side), from/to along the wall in room coordinates. */
  holes?: ['x' | 'X' | 'z' | 'Z', number, number, number, number][]
}
/** Box of a room with inward faces, floor, ceiling, collision and openings. Walls keep their collision behind openings unless the hole reaches the floor. */
export function shell(b: Builder, size: Plan['size'], s: Shell) {
  const [x0, x1, h, z0, z1] = size, holes = s.holes ?? []
  b.use(s.floor, s.ftint ?? 0xffffff).face([x0, 0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1]); b.floor(x0, x1, z0, z1, 0, 0, 'x', s.sound ?? 'wood')
  b.use(s.ceil ?? 'hall/ceiling', s.ctint ?? 0xffffff).face([x0, h, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0])
  const side = (k: 'x' | 'X' | 'z' | 'Z') => {
    const along = k === 'z' || k === 'Z', a0 = along ? x0 : z0, a1 = along ? x1 : z1, at = k === 'x' ? x0 : k === 'X' ? x1 : k === 'z' ? z0 : z1
    const H = holes.filter(o => o[0] === k).sort((a, c) => a[1] - c[1])
    const put = (a: number, c: number, lo: number, hi: number) => {
      if (c - a < 0.005 || hi - lo < 0.005) return
      b.use(s.wall, s.tint ?? 0xffffff)
      if (k === 'z') b.face([a, lo, at], [c - a, 0, 0], [0, hi - lo, 0], undefined, false, a, lo)
      else if (k === 'Z') b.face([c, lo, at], [a - c, 0, 0], [0, hi - lo, 0], undefined, false, -c, lo)
      else if (k === 'x') b.face([at, lo, c], [0, 0, a - c], [0, hi - lo, 0], undefined, false, -c, lo)
      else b.face([at, lo, a], [0, 0, c - a], [0, hi - lo, 0], undefined, false, a, lo)
    }
    const block = (a: number, c: number) => { if (c - a > 0.005) along ? b.wall(a, at, c, at, 0, h) : b.wall(at, a, at, c, 0, h) }
    let a = a0
    for (const [, f, t, lo, hi] of H) { put(a, f, 0, h); put(f, t, 0, lo); put(f, t, hi, h); if (lo <= 0.05) block(a, f); else block(a, t); a = t }
    put(a, a1, 0, h); block(a, a1)
  }
  for (const k of ['x', 'X', 'z', 'Z'] as const) side(k)
}
