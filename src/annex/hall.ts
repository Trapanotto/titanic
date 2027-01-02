/**
 * The passages of one deck from end to end, with every door of the directory. A cabin is fitted out while
 * its door swings open and cleared again behind the player.
 */
import * as T from 'three'
import { Builder, type Lamp, type Spot } from '../core/kit.ts'
import type { Box, Floor, Wall } from '../core/physics.ts'
import type { Annex, Ctx } from '../core/world.ts'
import { decks, levels } from '../data/catalog.ts'
import { code, halfLength, hallTitle, layouts, nameOf, type Room } from '../data/manifest.ts'
import { aft as suiteAft, fore as suiteFore, onHall, turnAft, turnFore } from '../data/parlours.ts'
import type { PersonOpts } from '../world/people.ts'
import { travel } from '../play/travel.ts'
import { HEAD } from './mats.ts'
import { interior, suite } from './interior.ts'

const PI = Math.PI, HP = PI / 2
/** Ship-side faces of the two passages and the stair trunks. */
const IN = 4.8, OUT = 7.2, TRUNKS = [-53, 30], RUN = 2.44, WELL = 2.62
const DOOR_W = 0.94, DOOR_H = 2.06
const stairSide = (upper: number) => (upper % 2 ? -1 : 1)
interface Look { wall: string; tint: number; ceil: number; floor: string; ftint: number; sound: string; door: string; dtint: number; lamp: number }
const LOOK: Look[] = [
  { wall: 'hall/first', tint: 0xffffff, ceil: 0xffffff, floor: 'hall/lino', ftint: 0xffffff, sound: 'wood', door: 'furn/oak', dtint: 0x9a6a4c, lamp: 0xffd49a },
  { wall: 'hall/first', tint: 0xffffff, ceil: 0xffffff, floor: 'hall/carpet', ftint: 0xffffff, sound: 'carpet', door: 'furn/oak', dtint: 0x8a563c, lamp: 0xffd49a },
  { wall: 'hall/first', tint: 0xffffff, ceil: 0xffffff, floor: 'hall/carpet', ftint: 0xcfe0ff, sound: 'carpet', door: 'furn/oak', dtint: 0x8a563c, lamp: 0xffd49a },
  { wall: 'hall/first', tint: 0xfff6ea, ceil: 0xffffff, floor: 'hall/carpet', ftint: 0xffffff, sound: 'carpet', door: 'furn/oak', dtint: 0x8a563c, lamp: 0xffd49a },
  { wall: 'hall/second', tint: 0xffffff, ceil: 0xffffff, floor: 'hall/carpet', ftint: 0xc8d8c0, sound: 'carpet', door: 'furn/oak', dtint: 0xb08860, lamp: 0xffd49a },
  { wall: 'hall/third', tint: 0xffffff, ceil: 0xf2eee2, floor: 'hall/boards', ftint: 0xe8d8c0, sound: 'wood', door: 'paint', dtint: 0xd9d2c0, lamp: 0xffcf90 },
  { wall: 'hall/third', tint: 0xfdf6ea, ceil: 0xf2eee2, floor: 'hall/lino', ftint: 0xffffff, sound: 'wood', door: 'paint', dtint: 0xd9d2c0, lamp: 0xffcf90 },
  { wall: 'hall/third', tint: 0xe6ecec, ceil: 0xe6e6da, floor: 'hall/boards', ftint: 0xd0c0a8, sound: 'wood', door: 'paint', dtint: 0xc8c6b8, lamp: 0xffcf90 },
  { wall: 'hall/steel', tint: 0xffffff, ceil: 0xc8c6ba, floor: 'hall/plate', ftint: 0xffffff, sound: 'iron', door: 'hall/steel', dtint: 0xc0c4c0, lamp: 0xffc07a },
  { wall: 'hall/steel', tint: 0xe2dccc, ceil: 0xb0aca0, floor: 'hall/plate', ftint: 0xe0d8c8, sound: 'iron', door: 'hall/steel', dtint: 0xb0b4b0, lamp: 0xffb060 },
]
/** Where this door of the directory leads; empty for an ordinary room. */
const gate = (c: Room) => c.kind === 'gate' && c.target !== 'cabin' ? c.target : ''

interface Door { room: Room; hide: (on: boolean) => void; leaf: T.Group | null; angle: number; want: number; wall: Wall; group: T.Group | null; held: (Box | Wall | Floor)[]; lamps: Lamp[]; spots: string[]; interacts: unknown[]; x: number; z: number; dir: number }

export function hall(d: number): Annex {
  const look = LOOK[d], end = halfLength[d], y0 = levels[d], cells = layouts[d]
  const doors = new Map<string, Door>()

  /** Straight piece of wall on the line z, its face towards -dir, with openings. */
  const line = (b: Builder, z: number, dir: number, x0: number, x1: number, door?: number) => {
    if (x1 - x0 < 0.01) return
    const put = (a: number, c: number, lo = 0, hi = HEAD) => {
      if (c - a < 0.005) return
      if (dir < 0) b.face([a, lo, z], [c - a, 0, 0], [0, hi - lo, 0], 1.3, false, a, lo)
      else b.face([c, lo, z], [a - c, 0, 0], [0, hi - lo, 0], 1.3, false, -c, lo)
    }
    b.use(look.wall, look.tint)
    if (door === undefined) { put(x0, x1); b.wall(x0, z, x1, z, 0, HEAD); return }
    const l = door - DOOR_W / 2, r = door + DOOR_W / 2
    put(x0, l); put(r, x1); put(l, r, DOOR_H)
    b.wall(x0, z, l, z, 0, HEAD); b.wall(r, z, x1, z, 0, HEAD)
    // Casing.
    b.use(look.door, look.dtint)
    const f = -dir * 0.022
    for (const x of [l, r]) b.box(x - 0.05, x + 0.05, 0, DOOR_H + 0.05, Math.min(z + f, z), Math.max(z + f, z), { skip: dir > 0 ? 'Zy' : 'zy', cut: 1.2 })
    b.box(l - 0.05, r + 0.05, DOOR_H - 0.01, DOOR_H + 0.09, Math.min(z + f * 1.4, z), Math.max(z + f * 1.4, z), { skip: dir > 0 ? 'Z' : 'z', cut: 2 })
  }
  /** Leaf with its hinge at the origin, reaching along +x; face towards -z. */
  const leaf = (b: Builder, both = false) => {
    const w = DOOR_W - 0.02, h = DOOR_H - 0.02, t = b.q.tier
    b.use(look.door, look.dtint).box(0.01, w, 0.01, h, 0.0, 0.045, { skip: both ? 'y' : 'Zy', cut: 1.1, turn: true })
    if (t) for (const [a, c] of [[0.2, 0.92], [1.06, 1.86]]) for (const s of both ? [0, 1] : [0]) b.at(0, 0, s ? 0.045 : 0, () => {
      b.tint(mul(look.dtint, 0.82)).box(0.13, w - 0.12, a, c, s ? 0 : -0.012, s ? 0.012 : 0, { skip: s ? 'z' : 'Z', cut: 2 })
      b.tint(look.dtint)
    })
    b.use('brass').ball(w - 0.07, 1.0, -0.05, 0.03, t ? 8 : 5); if (both) b.ball(w - 0.07, 1.0, 0.095, 0.03, t ? 8 : 5)
  }

  function* build(b: Builder, ctx: Ctx): Generator<void> {
    doors.clear()
    b.chunk = 22
    const t = b.q.tier
    const bend = d === 2
    /** Floor areas as x0, x1, |z0|, |z1|. */
    const areas: [number, number, number, number][] = bend
      ? [[-end, turnAft, IN, OUT], [turnAft, suiteAft, 1.52, OUT], [suiteAft, suiteFore, 1.52, 3.86], [suiteFore, turnFore, 1.52, OUT], [turnFore, end, IN, OUT]]
      : [[-end, end, IN, OUT]]
    // ---- floors and ceilings
    const plane = (x0: number, x1: number, z0: number, z1: number, lid = true) => {
      b.use(look.floor, look.ftint).face([x0, 0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], 1.3, false, x0, -z1)
      if (lid) b.use('hall/ceiling', look.ceil).face([x0, HEAD, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], 1.6, false, x0, z0)
      b.floor(x0, x1, z0, z1, 0, 0, 'x', look.sound)
    }
    for (const s of [1, -1]) for (const [x0, x1, z0, z1] of areas) for (let x = x0; x < x1 - 0.01; x += 22) plane(x, Math.min(x1, x + 22), s > 0 ? z0 : -z1, s > 0 ? z1 : -z0)
    yield
    // ---- lamps
    const globes = b.proto(() => {
      b.use('brass').lathe([[0.085, 0], [0.09, -0.02], [0.05, -0.04]].reverse() as [number, number][], t ? 12 : 6)
      b.use('lamp', d >= 8 ? 0xffc890 : 0xffe6c0).ball(0, -0.09, 0, 0.075, t ? 10 : 6)
    })
    const lamp = (x: number, z: number, k = 1.15, r = 5.6) => { b.stamp(globes, x, HEAD, z); b.lamp(x, HEAD - 0.16, z, k, look.lamp, r) }
    const step = d >= 8 ? 6.4 : d >= 5 ? 4.8 : 4
    for (const s of [1, -1]) for (const [x0, x1, z0, z1] of areas) {
      const n = Math.max(1, Math.round((x1 - x0) / step))
      for (let i = 0; i < n; i++) lamp(x0 + ((i + 0.5) * (x1 - x0)) / n, (s * (z0 + z1)) / 2)
    }
    // ---- landings with flights and lifts
    for (const m of TRUNKS) {
      if (m < -end) continue
      const x0 = m - 5, x1 = m + 5, up = d > 0 ? stairSide(d - 1) : 0, down = d < 9 ? stairSide(d) : 0
      plane(x0, m - RUN, -IN, IN); plane(m + RUN, x1, -IN, IN); plane(m - RUN, m + RUN, WELL, IN); plane(m - RUN, m + RUN, -IN, -WELL)
      for (const z of [-3.7, 3.7]) { lamp(m - 3.6, z, 1.3, 6); lamp(m + 3.6, z, 1.3, 6) }
      b.use(look.wall, look.tint)
      b.wall(x0, -IN, x0, IN, 0, HEAD); b.wall(x1, -IN, x1, IN, 0, HEAD)
      b.face([x0, 0, IN], [0, 0, -2 * IN], [0, HEAD, 0], 1.3); b.face([x1, 0, -IN], [0, 0, 2 * IN], [0, HEAD, 0], 1.3)
      const H = d < 9 ? levels[d] - levels[d + 1] : 0, U = d > 0 ? levels[d - 1] - levels[d] : 0
      const flight = (side: number, h: number, lo: number) => {
        const n = Math.ceil(h / 0.172), dx = (2 * RUN) / n, z0 = side > 0 ? 0.05 : -WELL + 0.04, z1 = side > 0 ? WELL - 0.04 : -0.05
        for (let i = 0; i < n; i++) {
          const x = m - RUN + i * dx, y = lo + ((i + 1) * h) / n
          b.use(look.floor, look.ftint).box(x, x + dx + 0.03, y - 0.03, y, z0, z1, { skip: 'yX', cut: 1.3 })
          b.use(d >= 8 ? 'iron' : 'furn/oak', 0xa87850).box(x + 0.03, x + 0.04, y - h / n, y - 0.03, z0, z1, { skip: 'yYXzZ', cut: 1.3 })
          if (t > 1) b.use('brass').box(x - 0.006, x + 0.02, y - 0.012, y + 0.004, z0, z1, { skip: 'yXzZ', cut: 3 })
        }
        b.floor(m - RUN, m + RUN, side > 0 ? 0 : -WELL, side > 0 ? WELL : 0, lo, lo + h, 'x', look.sound)
        // Well walls and handrails.
        const a = lo, c = lo + h + HEAD + 0.02
        b.use(look.wall, mul(look.tint, 0.96))
        const zo = side * WELL
        if (side > 0) b.face([m + RUN, a, zo], [-2 * RUN, 0, 0], [0, c - a, 0], 1.3, false, 0, a); else b.face([m - RUN, a, zo], [2 * RUN, 0, 0], [0, c - a, 0], 1.3, false, 0, a)
        if (side > 0) b.face([m - RUN, a, 0.03], [2 * RUN, 0, 0], [0, c - a, 0], 1.3, false, 0, a); else b.face([m + RUN, a, -0.03], [-2 * RUN, 0, 0], [0, c - a, 0], 1.3, false, 0, a)
        b.use('furn/oak', 0x8a5638)
        for (const z of [side * 0.12, zo - side * 0.1]) b.tube([[m - RUN, lo + 0.95, z], [m + RUN, lo + h + 0.95, z]], 0.032, t ? 7 : 4)
        b.wall(m - RUN, zo, m + RUN, zo, lo, c); b.wall(m - RUN, side * 0.03, m + RUN, side * 0.03, lo, c)
        b.lamp(m, lo + h / 2 + 2.1, side * 1.3, 1.2, look.lamp, 6)
      }
      if (up) {
        flight(up, U, 0)
        // A glimpse of the landing above, until that deck takes over.
        const z0 = up > 0 ? 0 : -WELL, xe = m + RUN + 2.4
        b.use(look.floor, look.ftint).face([m + RUN, U, z0 + WELL], [2.4, 0, 0], [0, 0, -WELL], 1.3)
        b.use(look.wall, look.tint).face([xe, U, z0], [0, 0, WELL], [0, HEAD, 0], 1.3)
        b.face([m + RUN, U, z0], [2.4, 0, 0], [0, HEAD, 0], 1.3); b.face([xe, U, z0 + WELL], [-2.4, 0, 0], [0, HEAD, 0], 1.3)
        b.use('hall/ceiling').face([m - RUN, U + HEAD, z0], [2 * RUN + 2.4, 0, 0], [0, 0, WELL], 1.3)
        b.lamp(m + RUN + 1.2, U + 2, z0 + WELL / 2, 0.9, look.lamp, 4)
        // Closed towards the passage above the flight, and its far end.
        b.use(look.wall, look.tint)
        b.face([m + RUN, 0, up > 0 ? 0 : -WELL], [0, 0, WELL], [0, HEAD, 0], 1.3); b.wall(m + RUN, 0, m + RUN, up * WELL, 0, HEAD)
      }
      if (down) { b.use('hall/ceiling').face([m - RUN, HEAD, down > 0 ? 0 : -WELL], [2 * RUN, 0, 0], [0, 0, WELL], 1.3); flight(down, H, -H); b.wall(m - RUN, 0, m - RUN, down * WELL, -0.4, HEAD); b.use(look.wall, look.tint).face([m - RUN, -H, down > 0 ? WELL : 0], [0, 0, -WELL], [0, H + HEAD, 0], 1.3); b.face([m - RUN, 0, down > 0 ? 0 : -WELL], [0, 0, WELL], [0, HEAD, 0], 1.3) }
      // Ends of the wells that no flight opens: seen from the floor before (+x) and behind (-x).
      const shut = (side: number, x: number, dir: number) => { const a = side > 0 ? 0 : -WELL; b.use(look.wall, look.tint); if (dir > 0) b.face([x, 0, a + WELL], [0, 0, -WELL], [0, HEAD, 0], 1.3); else b.face([x, 0, a], [0, 0, WELL], [0, HEAD, 0], 1.3); b.wall(x, a, x, a + WELL, 0, HEAD) }
      shut(up || -down, m + RUN, 1)
      if (!up) shut(-down, m - RUN, -1)
      if (!down) { shut(-up, m + RUN, 1); shut(-up, m - RUN, -1) }
      // Outside of the two wells towards the side floors.
      b.use(look.wall, look.tint)
      b.face([m - RUN, 0, WELL], [2 * RUN, 0, 0], [0, HEAD, 0], 1.3); b.face([m + RUN, 0, -WELL], [-2 * RUN, 0, 0], [0, HEAD, 0], 1.3)
      b.wall(m - RUN, WELL, m + RUN, WELL, 0, HEAD); b.wall(m - RUN, -WELL, m + RUN, -WELL, 0, HEAD)
      // Lifts: three forward in the first class, one aft.
      const first = m > 0
      if (d <= (first ? 5 : 6)) for (const z of first ? [-1.7, 0, 1.7] : [0]) {
        const x = x0
        b.use('furn/oak', 0x8a5638).box(x, x + 0.06, 0, 2.3, z - 0.72, z + 0.72, { skip: 'xy', cut: 1.2 })
        b.use('iron', 0x554a3a).box(x + 0.06, x + 0.075, 0.05, 2.15, z - 0.6, z + 0.6, { skip: 'xy', cut: 2 })
        b.use('brass')
        for (let i = -5; i <= 5; i++) b.box(x + 0.08, x + 0.095, 0.05, 2.15, z + i * 0.115 - 0.008, z + i * 0.115 + 0.008, { skip: 'xyY', cut: 3 })
        for (const y of [0.05, 0.75, 1.45, 2.12]) b.box(x + 0.075, x + 0.1, y, y + 0.03, z - 0.6, z + 0.6, { skip: 'x', cut: 3 })
        b.interact({ id: 'lift', x: x + 0.3, y: 1.1, z, r: 1.7, label: 'Aufzug', on: () => void lift(ctx, d, first) })
      }
      b.spots['landing' + (first ? '' : '2')] = { x: m + 3.6, y: y0, z: 3.7, yaw: HP }
      yield
    }
    // ---- walls with doors
    const names: { c: Room; x: number; z: number; dir: number }[] = []
    const runs = new Map<string, [number, number][]>()
    const plates = b.proto(() => { b.use('brass').box(-0.15, 0.15, -0.05, 0.05, -0.02, 0, { skip: 'Z', cut: 1 }) })
    let count = 0
    for (const c of cells) {
      if (!onHall(c)) continue
      // Ways to the open deck end at their door in the passage wall.
      const z = Math.abs(c.z) > 10 ? c.side * OUT : c.z, x0 = c.x - c.w / 2, x1 = c.x + c.w / 2, key = z.toFixed(2) + '|' + c.dir
      if (!runs.has(key)) runs.set(key, [])
      runs.get(key)!.push([x0, x1])
      if (!c.kind || c.kind === 'casing') { line(b, z, c.dir, x0, x1); continue }
      line(b, z, c.dir, x0, x1, c.x)
      // Hinge on the forward side, seen from inside the passage.
      const hx = c.x + c.dir * (DOOR_W / 2), ry = c.dir > 0 ? PI : 0
      const hide = b.loose(() => {
        b.at(hx, 0, z + c.dir * 0.03, () => b.at(0, 0, 0, () => leaf(b), 0, 0, 0, [1, 1, -1]), ry)
        // A dark recess stands for the room until the door opens; it goes with the closed leaf.
        b.use('matte', 0x0a0908)
        if (c.dir < 0) b.face([c.x - DOOR_W / 2, 0, z - 0.2], [DOOR_W, 0, 0], [0, DOOR_H, 0], 3); else b.face([c.x + DOOR_W / 2, 0, z + 0.2], [-DOOR_W, 0, 0], [0, DOOR_H, 0], 3)
      })
      const wall = b.wall(c.x - DOOR_W / 2, z, c.x + DOOR_W / 2, z, 0, HEAD)
      b.stamp(plates, c.x, 2.24, z, c.dir > 0 ? 0 : PI)
      names.push({ c, x: c.x, z, dir: c.dir })
      const door: Door = { room: c, hide, leaf: null, angle: 0, want: 0, wall, group: null, held: [], lamps: [], spots: [], interacts: [], x: c.x, z, dir: c.dir }
      doors.set(c.key, door)
      const to = gate(c)
      b.interact({
        id: c.key, x: c.x, y: 1.05, z, r: 1.75, label: () => to ? c.title : (door.want ? 'Tür schließen' : nameOf(c)),
        on: () => to ? void through(ctx, c) : void toggle(ctx, b, door),
      })
      b.spot(c.key, c.x - c.dir * 0.02, 0, z - c.dir * 1.15, c.dir * HP)
      if (++count % 24 === 0) yield
    }
    // Whatever no cell covers is closed; the landings stay open.
    const cover = (z: number, dir: number, want: [number, number][]) => {
      const have = [...(runs.get((z).toFixed(2) + '|' + dir) ?? [])].sort((a, c) => a[0] - c[0])
      for (const [a, c] of want) { let x = a; for (const [l, r] of have) { if (r <= a || l >= c) continue; if (l > x + 0.02) line(b, z, dir, x, l); x = Math.max(x, r) } if (c > x + 0.02) line(b, z, dir, x, c) }
    }
    for (const s of [1, -1]) {
      cover(s * OUT, s, bend ? [[-end, turnAft], [turnFore, end]] : [[-end, end]])
      const inner: [number, number][] = [[-end, TRUNKS[0] - 5], [TRUNKS[0] + 5, bend ? turnAft : TRUNKS[1] - 5], [TRUNKS[1] + 5, end]]
      cover(s * IN, -s, inner)
      if (bend) {
        cover(s * 3.86, s, [[suiteAft, suiteFore]]); cover(s * 1.52, -s, [[turnAft, turnFore]])
        if (!cells.some(c => c.area === 'boarding' && c.side === s)) line(b, s * OUT, s, suiteFore, turnFore)
        line(b, s * OUT, s, turnAft, suiteAft)
        const cross = (x: number, face: number, a: number, c: number) => {
          b.use(look.wall, look.tint)
          const lo = Math.min(s * a, s * c), hi = Math.max(s * a, s * c)
          if (face > 0) b.face([x, 0, hi], [0, 0, lo - hi], [0, HEAD, 0], 1.3); else b.face([x, 0, lo], [0, 0, hi - lo], [0, HEAD, 0], 1.3)
          b.wall(x, s * a, x, s * c, 0, HEAD)
        }
        cross(turnAft, 1, 1.52, IN); cross(suiteAft, -1, 3.86, OUT); cross(suiteFore, 1, 3.86, OUT); cross(turnFore, -1, 1.52, IN)
      }
      for (const e of [1, -1]) {
        b.use(look.wall, look.tint)
        if (e > 0) b.face([end, 0, s > 0 ? IN : -OUT], [0, 0, OUT - IN], [0, HEAD, 0], 1.3); else b.face([-end, 0, s > 0 ? OUT : -IN], [0, 0, IN - OUT], [0, HEAD, 0], 1.3)
        b.wall(e * end, s * IN, e * end, s * OUT, 0, HEAD)
      }
    }
    signs(b, names, t)
    if (d >= 5) yield* pipes(b, d, end)
    b.spot('hall' + d, 36.4, 0, 6, PI)
    yield
  }

  // ---- doors ------------------------------------------------------------------
  function toggle(ctx: Ctx, b: Builder, door: Door) {
    if (door.want) { door.want = 0; ctx.sound.play('door', { x: door.x, y: y0 + 1, z: door.z, volume: 0.5 }); return }
    ctx.sound.play('door', { x: door.x, y: y0 + 1, z: door.z, volume: 0.5 })
    door.want = 1; door.wall.off = true
    if (door.leaf) return
    door.hide(false)
    const host = ctx.world.zones.get('hall' + d)!.group
    // The moving leaf keeps the light of its place.
    const k = new Builder('hall' + d, ctx.q, ctx.mats, ctx.physics, false)
    k.lamps = b.lamps.filter(l => Math.hypot(l.x - door.x, l.z - door.z) < 7)
    const g = k.part('leaf', door.x + door.dir * (DOOR_W / 2), y0, door.z, () => k.at(0, 0, 0, () => leaf(k, true), 0, 0, 0, [1, 1, -1]), door.dir > 0 ? PI : 0)
    for (const _ of k.flush(host)) void _
    door.leaf = g
    furnish(ctx, b, door)
  }
  function furnish(ctx: Ctx, b: Builder, door: Door) {
    const c = door.room, id = c.area && c.area !== 'boarding' ? `suite${d}${c.side}` : c.key
    // A suite is one interior with several doors.
    const same = [...doors.values()].find(o => o.group?.name === id)
    if (same) { door.group = same.group; return }
    const host = ctx.world.zones.get('hall' + d)!.group, k = new Builder('hall' + d, ctx.q, ctx.mats, ctx.physics, false, [0, y0, 0]), g = new T.Group()
    g.name = id
    door.held = ctx.physics.capture(() => { if (id !== c.key) suite(k, c, ctx); else k.at(c.x, 0, door.z, () => interior(k, c, ctx), c.dir > 0 ? 0 : PI) })
    for (const _ of k.flush(g)) void _
    host.add(g); g.updateMatrixWorld(true)
    door.group = g; door.lamps = k.lamps; door.interacts = k.interacts
    b.lamps.push(...k.lamps); b.interacts.push(...k.interacts)
  }
  const inside = (o: Door, p: { x: number; z: number }) => {
    if (o.room.area && o.room.area !== 'boarding') return p.x > 7.6 && p.x < 23.2 && p.z * o.room.side > Math.abs(o.z) - 0.3
    return Math.abs(p.x - o.x) < o.room.w / 2 && (p.z - o.z) * o.dir > -0.35 && (p.z - o.z) * o.dir < 8
  }
  function clear(ctx: Ctx, b: Builder, o: Door) {
    if (o.leaf) { o.leaf.removeFromParent(); o.leaf.traverse(m => (m as T.Mesh).geometry?.dispose()); o.leaf = null }
    o.hide(true); o.wall.off = false
    const shared = [...doors.values()].some(x => x !== o && x.leaf && x.group === o.group)
    if (o.group && shared) { const heir = [...doors.values()].find(x => x !== o && x.leaf && x.group === o.group)!; if (o.held.length) { heir.held = o.held; heir.lamps = o.lamps; heir.interacts = o.interacts } } else if (o.group) {
      o.group.removeFromParent(); o.group.traverse(m => { const k = m as T.Mesh; k.geometry?.dispose(); if (k.userData.own) { const q = k.material as T.MeshBasicMaterial; q.map?.dispose(); q.dispose() } })
      ctx.physics.drop(o.held)
      b.lamps = b.lamps.filter(l => !o.lamps.includes(l)); b.interacts = b.interacts.filter(i => !o.interacts.includes(i))
    }
    o.group = null; o.held = []; o.lamps = []; o.interacts = []
  }
  function through(ctx: Ctx, c: Room) {
    ctx.sound.play('door', { x: c.x, y: y0 + 1, z: c.z, volume: 0.5 })
    // The open decks are entered where one left the passage.
    if (c.target === 'boat' || c.target === 'promenade') {
      const y = c.target === 'boat' ? 18.4 : 15.2, z = c.side * (c.target === 'boat' ? 9.6 : 11.6)
      const x = [c.x, c.x + 2, c.x - 2, c.x + 5, c.x - 5].find(x => { const g = ctx.world.base!.ground(x, z, y + 0.3); return g && Math.abs(g.y - y) < 0.6 }) ?? null
      return travel(ctx, c.target, undefined, x === null ? undefined : { x, y, z, yaw: c.side * HP })
    }
    // Two stations have a second door on another deck.
    return travel(ctx, c.target === 'squash' && c.deck === 6 ? 'squash/Galerie' : c.target === 'mail' && c.deck === 8 ? 'mail/Postsäcke auf Orlop' : c.target)
  }

  function update(dt: number, ctx: Ctx, b: Builder) {
    const p = ctx.player.pos
    for (const o of doors.values()) {
      if (!o.leaf) continue
      const far = Math.hypot(p.x - o.x, p.z - o.z), within = inside(o, p)
      if (o.want && far > 4.5 && !within) o.want = 0
      if (o.angle !== o.want) o.angle = o.want > o.angle ? Math.min(1, o.angle + dt * 2.6) : Math.max(0, o.angle - dt * 2.6)
      const e = o.angle * o.angle * (3 - 2 * o.angle)
      o.leaf.rotation.y = (o.dir > 0 ? PI : 0) + e * 1.62 * 1
      if (o.group) for (const g of o.group.children) { const a = g.userData.goal; if (a !== undefined && g.rotation.x !== a) g.rotation.x += Math.sign(a - g.rotation.x) * Math.min(Math.abs(a - g.rotation.x), dt * 1.9) }
      if (!o.want && o.angle < 0.3) o.wall.off = false
      if (!o.want && o.angle === 0 && !within) clear(ctx, b, o)
    }
    // Half way on a flight the next deck takes over, at the same place in the ship.
    for (const m of TRUNKS) {
      if (Math.abs(p.x - m) > 9 || Math.abs(p.z) > IN + 1) continue
      const h = p.y - y0, on = Math.abs(p.x - m) < RUN && Math.abs(p.z) < WELL
      if (!on) { const n = d < 9 && Math.sign(p.z || 1) === stairSide(d) ? d + 1 : d - 1; if (n >= 0 && n <= 9) prepare(ctx, n); continue }
      if (h < -1.45 && d < 9) void climb(ctx, d + 1); else if (h > 1.45 && d > 0) void climb(ctx, d - 1)
    }
  }
  const people: PersonOpts[] = []
  const K: PersonOpts['kind'][] = d <= 3 ? ['steward', 'gentleman', 'lady', 'gentleman', 'lady', 'steward', 'girl', 'gentleman'] : d === 4 ? ['steward', 'lady', 'gentleman', 'steward', 'lady', 'gentleman'] : d <= 7 ? ['sailor', 'steward', 'gentleman', 'lady', 'stoker', 'girl', 'sailor', 'gentleman'] : ['stoker', 'sailor', 'stoker', 'stoker']
  K.forEach((kind, i) => {
    const s = i % 2 ? -1 : 1, x = ((i * 47 + d * 13) % (end * 1.5)) - end * 0.75, z = s * (i % 3 ? 6.55 : 5.45)
    if (d === 2 && x > -25 && x < 48) return
    people.push({ kind, x, y: 0, z, path: [[x + 22 > end ? end - 2 : x + 22, z], [Math.max(-end + 2, x), z]], speed: kind === 'steward' || kind === 'stoker' ? 1.35 : 0.95, seed: 60 + i * 7 + d })
  })
  return { id: 'hall' + d, label: d === 5 ? 'Scotland Road' : hallTitle(d) + ' · ' + decks[d], origin: [0, y0, 0], bounds: [[-end, end, y0 - 3, y0 + 3, -12, 12]], margin: 0, enclosed: true, outdoors: false, mood: d >= 8 ? 'work' : 'hall', people, build, update, leave(ctx, b) { for (const o of doors.values()) if (o.leaf) clear(ctx, b, o) } }
}

/** Open a numbered door for somebody who came by the directory. */
export function openRoom(ctx: Ctx, key: string) {
  const b = ctx.world.annex && ctx.world.zones.get(ctx.world.annex.id)
  b?.builder.interacts.find(i => i.id === key)?.on()
}

// ---- stairs and lifts ------------------------------------------------------------
import { annex } from './index.ts'
let soon = ''
async function prepare(ctx: Ctx, n: number) {
  const id = 'hall' + n
  if (soon === id || ctx.world.zones.get(id)?.ready) return
  soon = id
  await ctx.world.open(await annex(id), ctx)
  soon = ''
}
let climbing = false
async function climb(ctx: Ctx, n: number) {
  if (climbing) return
  climbing = true
  try {
    const id = 'hall' + n, a = await annex(id), ready = ctx.world.zones.get(id)?.ready
    if (!ready) { ctx.player.freeze(true); await ctx.ui.fade(true, 0.2); await ctx.world.open(a, ctx) }
    const { people } = await import('../play/travel.ts')
    ctx.world.switch(a, ctx); people(ctx, a)
    const g = ctx.physics.ground(ctx.player.pos.x, ctx.player.pos.z, ctx.player.pos.y + 0.4)
    if (g) ctx.player.pos.y = g.y
    ctx.world.cull(ctx.player.pos, ctx)
    ctx.ui.place(decks[n])
    if (!ready) { await ctx.ui.fade(false, 0.3); ctx.player.freeze(false) }
  } finally { climbing = false }
}
export async function lift(ctx: Ctx, from: number, first = true) {
  const stops = (first ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]).filter(n => n !== from)
  ctx.player.freeze(true)
  const i = await ctx.ui.choose('Aufzug', stops.map(n => decks[n]))
  ctx.player.freeze(false)
  if (i < 0) return
  ctx.sound.play('bell', { volume: 0.2 })
  const n = stops[i], x = first ? 26.6 : -56.6, z = 3.7
  await travel(ctx, 'hall' + n, undefined, { x, y: levels[n], z, yaw: 0 })
  ctx.player.lock()
}

// ---- lettering -------------------------------------------------------------------
const mul = (hex: number, f: number) => { const k = (s: number) => Math.min(255, Math.round(((hex >> s) & 255) * f)); return (k(16) << 16) | (k(8) << 8) | k(0) }
/** All name plates of a deck share one picture and one mesh. */
function signs(b: Builder, list: { c: Room; x: number; z: number; dir: number }[], tier: number) {
  const cols = 8, W = tier ? 2048 : 1024, cw = W / cols, ch = cw / 4, rows = Math.ceil(list.length / cols), cv = document.createElement('canvas')
  cv.width = W; cv.height = Math.max(4, Math.ceil(rows * ch))
  const a = cv.getContext('2d')!
  a.textAlign = 'center'; a.textBaseline = 'middle'
  const pos: number[] = [], uv: number[] = [], ix: number[] = []
  list.forEach(({ c, x, z, dir }, i) => {
    const u = (i % cols) * cw, v = Math.floor(i / cols) * ch
    a.fillStyle = '#1c1612'; a.fillRect(u, v, cw, ch); a.strokeStyle = '#a98548'; a.lineWidth = cw / 90; a.strokeRect(u + 3, v + 3, cw - 6, ch - 6)
    a.fillStyle = '#d8bd80'
    a.font = `600 ${ch * (c.number ? 0.68 : 0.46)}px Georgia,serif`; a.fillText(c.number ? code(c) : c.title, u + cw / 2, v + ch * 0.54, cw * 0.92)
    const w = c.number ? 0.15 : 0.24, h = c.number ? 0.05 : 0.06, zz = z - dir * 0.032, u0 = c.number ? 0.2 : 0, j = pos.length / 3
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x - s * dir * w, b.origin[1] + 2.24 + t * h, zz); uv.push((u + cw * (s < 0 ? u0 : 1 - u0)) / W, 1 - (v + ch * (t < 0 ? 1 : 0)) / cv.height) }
    ix.push(j, j + 1, j + 2, j, j + 2, j + 3)
  })
  const g = new T.BufferGeometry(), map = new T.CanvasTexture(cv)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = b.q.aniso
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ map, color: 0xb8b8b8 })), host = b.part('signs', -b.origin[0], -b.origin[1], -b.origin[2], () => {})
  m.userData.own = true; host.add(m)
}
/** Pipes and cable trays under the ceilings of the working decks. */
function* pipes(b: Builder, d: number, end: number) {
  const t = b.q.tier, n = d >= 8 ? 3 : 2
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const z = s * (4.98 + i * 0.16), r = 0.05 + 0.02 * ((i + d) % 2)
    b.use(i === 1 ? 'brass' : 'paint', i === 1 ? 0xeab898 : i ? 0xb9b09a : 0xd8d2c2)
    for (let x = -end; x < end; x += 22) {
      const a = Math.max(x, -end), c = Math.min(end, x + 22)
      if (TRUNKS.some(m => a < m + 5 && c > m - 5)) { for (const m of TRUNKS) if (a < m + 5 && c > m - 5) { if (m - 5 > a) b.rod([a, HEAD - 0.1, z], [m - 5, HEAD - 0.1, z], r, t ? 7 : 4); if (m + 5 < c) b.rod([m + 5, HEAD - 0.1, z], [c, HEAD - 0.1, z], r, t ? 7 : 4) } } else b.rod([a, HEAD - 0.1, z], [c, HEAD - 0.1, z], r, t ? 7 : 4)
    }
    yield
  }
}
export type { Spot }
