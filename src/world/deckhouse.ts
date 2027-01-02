/** Superstructure: B and A deck sides, promenade, boat deck planking and its houses. */
import type { Builder } from '../core/kit.ts'
import { BOAT, DECK, PROM, ROOM, sheer } from '../core/plan.ts'
import type { Gear } from './deckgear.ts'
import { BOATS } from './deckgear.ts'
import type { Section } from './deckhull.ts'
import { AFT, WELL } from './deckhull.ts'
import { brass, C, LIT, archProto, both, clamp, deckGrid, lit, mix, pane, rail, rand, shade, smooth, span, wallX, wallZ, windowProto, type Win } from './deckkit.ts'

const BD = DECK.boat, AD = DECK.a, SIDE = 14.1
type Gap = readonly [number, number, number]
/** Doorway from the stairs to the decks (x range) and to the wireless cabin. */
export const DOOR = [40.2, 41.8] as const, RADIO = [45.2, 46.4] as const
/** Outside stairs from the A deck promenade down to the forward well: z range. */
export const LADDER = { z0: 11.3, z1: 12.7, x1: 77.8 } as const
/** Glazed screen of the promenade reaches from here to the front. */
export const SCREEN = 19

export interface House { x0: number; x1: number; half: number; h: number; tint?: number; kind: 'cabin' | 'gym' | 'low' | 'plain' }
export const HOUSES: readonly House[] = [
  { x0: 43.2, x1: 60.3, half: 7.35, h: 2.85, kind: 'cabin' },
  { x0: 29.8, x1: 43.2, half: 7.35, h: 3.25, kind: 'cabin' },
  { x0: 21.4, x1: 29.8, half: 7.35, h: 2.95, kind: 'gym' },
  { x0: 3.4, x1: 21.4, half: 9.35, h: 1.72, kind: 'low' },
  { x0: -5.6, x1: 3.4, half: 5, h: 2.6, kind: 'plain' },
  { x0: -17, x1: -9.5, half: 3.4, h: 1.25, kind: 'low' },
  { x0: -30, x1: -21.2, half: 5, h: 2.6, kind: 'plain' },
  { x0: -46, x1: -33.5, half: 6.4, h: 1.5, kind: 'low' },
  { x0: -62, x1: -50.5, half: 5.4, h: 2.7, kind: 'cabin' },
]
const houseAt = (x: number) => HOUSES.find(h => x > h.x0 && x < h.x1)

export interface Wins { cabin: Win; arch: Win; low: Win; b: Win; a: Win; port: Win }
export const windows = (b: Builder): Wins => ({
  cabin: windowProto(b, 0.78, 0.98, 'deck/wood', C.teak, 1, 2), arch: archProto(b, 1.15, 1.75, 'deck/wood', C.teak),
  low: windowProto(b, 1.25, 0.62, 'deck/wood', C.teak, 3, 1), b: windowProto(b, 0.56, 1.12, 'paint', C.white, 1, 1),
  a: windowProto(b, 1.3, 1.45, 'deck/wood', C.teak, 2, 1), port: windowProto(b, 0.5, 0.5, 'paint', C.white, 1, 1),
})

/** B deck side, promenade shell and front. */
export function sides(b: Builder, s: Section, w: Wins, g: Gear) {
  const t = b.q.tier, x0 = Math.max(s[1], AFT), x1 = Math.min(s[2], BOAT.x1)
  if (s[0] === 'bow') return front(b, w, g)
  both(b, side => {
    const sd = side > 0 ? 0 : 400
    b.use('deck/plate', C.white)
    // B deck.
    const top = Math.max(x0, PROM.x0)
    wallX(b, x0, x1, DECK.b, AD - 0.12, SIDE, C.white, [], 0.95, 0.9)
    for (let i = Math.ceil(x0 / 1.5); i * 1.5 < x1; i++) {
      const x = i * 1.5 + (i % 2 ? -0.32 : 0.32)
      if (x < x0 + 0.5 || x > x1 - 0.5 || (i % 9 === 4 && x < 30)) continue
      b.stamp(w.b[lit(i + sd)], x, DECK.b + 0.95, SIDE)
    }
    // Deck edge mouldings.
    b.use('deck/plate', 0xe4dfd2).box(top, x1, AD - 0.16, AD + 0.06, SIDE - 0.05, SIDE + 0.07, { skip: 'z' })
    const c0 = Math.max(x0, BOAT.x0)
    if (c0 < x1) b.box(c0, x1, BD - 0.32, BD + 0.03, SIDE - 0.05, SIDE + 0.07, { skip: 'z' })
    if (top >= x1) return

    // Promenade: bulwark with teak rail, pillars, glazed screen forward.
    const B = AD + 1.12
    b.use('deck/plate', C.white)
    wallX(b, top, x1, AD, B, SIDE, C.white, [], 0.9, 1)
    b.sky(0.4); b.at(0, 0, SIDE - 0.12, () => wallX(b, -x1, -top, AD, B, 0, 0xe8e3d6, [], 0.62, 0.95), Math.PI); b.sky(1)
    b.use('deck/wood', C.teak).box(top, x1, B, B + 0.06, SIDE - 0.2, SIDE + 0.06, { cut: 2.6 })
    const scr = Math.max(top, SCREEN)
    b.use('paint', C.white)
    for (let x = Math.ceil(top / 3.2) * 3.2; x < x1 - 0.2; x += 3.2) {
      if (x > SCREEN - 1 || x < BOAT.x0 + 0.1) continue
      if (t) b.cyl(x, B + 0.06, SIDE - 0.07, 0.075, 0.075, BD - 0.32 - B - 0.06, b.seg(10, 6), false)
      else b.box(x - 0.06, x + 0.06, B, BD - 0.32, SIDE - 0.13, SIDE - 0.01, { skip: 'yY', cut: 9 })
      if (t > 1) { b.box(x - 0.45, x + 0.45, BD - 0.46, BD - 0.32, SIDE - 0.1, SIDE - 0.04, { cut: 9 }); b.box(x - 0.2, x + 0.2, BD - 0.6, BD - 0.46, SIDE - 0.1, SIDE - 0.04, { cut: 9 }) }
    }
    if (scr < x1) {
      const y0 = B + 0.06, y1 = BD - 0.82, n = Math.round((x1 - scr) / 1.18), p = (x1 - scr) / n, o = { cut: 2.6 }
      b.use('deck/plate', C.white).box(scr, x1, y1, BD - 0.32, SIDE - 0.09, SIDE - 0.01, { ...o, skip: 'Y' })
      for (let i = 0; i <= n; i++) b.box(scr + i * p - 0.11, scr + i * p + 0.11, y0, y1, SIDE - 0.09, SIDE - 0.01, { skip: 'yY', cut: 2.6 })
      b.use('deck/wood', C.teak)
      for (let i = 0; i < n; i++) {
        const a = scr + i * p + 0.11, c = scr + (i + 1) * p - 0.11
        if (t) b.box(a, c, y1 - 0.06, y1, SIDE - 0.08, SIDE - 0.02, { cut: 9, skip: 'YxX' }).box(a, a + 0.05, y0, y1, SIDE - 0.08, SIDE - 0.02, { cut: 9, skip: 'yYx', turn: true }).box(c - 0.05, c, y0, y1, SIDE - 0.08, SIDE - 0.02, { cut: 9, skip: 'yYX', turn: true })
        b.box(a, c, y0 + 0.68, y0 + 0.73, SIDE - 0.075, SIDE - 0.025, { cut: 9, skip: 'xX' })
        if (t) { b.use('glass').face([a, y0, SIDE - 0.05], [c - a, 0, 0], [0, y1 - y0, 0], 9); b.use('deck/wood', C.teak) }
      }
    } else if (scr === x1) { /* open part */ }
    if (x0 < SCREEN && x1 > SCREEN) { b.use('deck/plate', C.white).box(SCREEN - 0.12, SCREEN, AD, BD - 0.32, SIDE - 0.12, SIDE, { cut: 2 }) }

    // House side of the promenade.
    const gaps: Gap[] = x1 > DOOR[1] && x0 < DOOR[0] ? [[DOOR[0], DOOR[1], AD + 2.2]] : []
    const h0 = Math.max(top, -78), h1 = Math.min(x1, 66)
    b.use('deck/plate', C.white)
    for (const [p, q, v] of [[h0, Math.min(h1, BOAT.x0), 0.8], [Math.max(h0, BOAT.x0), h1, 0.28]]) if (q > p) { b.sky(v); wallX(b, p, q, AD, BD - 0.32, 9.4, C.white, gaps, 0.55, 0.62) }
    b.use('deck/wood', C.dark)
    for (const [a, c] of gaps.length ? [[h0, DOOR[0] - 0.1], [DOOR[1] + 0.1, h1]] : [[h0, h1]]) b.box(a, c, AD, AD + 0.14, 9.4, 9.46, { skip: 'zy' })
    for (let x = Math.ceil((h0 + 1.2) / 2.7) * 2.7; x < h1 - 1; x += 2.7) {
      const k = Math.round(x / 2.7)
      if (Math.abs(x - 41) < 2.2) continue
      const inLounge = x > ROOM.lounge[0] && x < ROOM.lounge[1]
      if (k % 7 === 3 && !inLounge) { b.stamp(k % 2 ? g.door : g.doorDark, x, AD, 9.4); b.doors.push(b.here(x, AD, 9.4)) }
      else if (inLounge || k % 5 === 0) b.stamp(w.arch[lit(k + 40 + sd) & 1], x, AD + 0.62, 9.4)
      else b.stamp(w.a[lit(k + 60 + sd)], x, AD + 0.78, 9.4)
    }
    // Ceiling with beams, pipes and lights; the after end lies open.
    const e = Math.max(top, BOAT.x0)
    b.use('deck/plate', 0xe9e4d8).sky(0.2)
    if (e < x1) b.face([e, BD - 0.32, 9.4], [x1 - e, 0, 0], [0, 0, SIDE - 0.05 - 9.4], b.cutDefault * 1.1)
    b.use('paint', 0xded8ca)
    for (let x = Math.ceil(e / (t ? 1.6 : 3.2)) * (t ? 1.6 : 3.2); x < x1 - 0.1; x += t ? 1.6 : 3.2) b.box(x - 0.045, x + 0.045, BD - 0.5, BD - 0.32, 9.4, SIDE - 0.09, { skip: 'YzZ', cut: 1.6 })
    if (t) { b.use('paint', 0xd4cdbd); for (const z of [9.62, 9.78]) for (const [a, c] of [[e, x1]]) b.tube(span(a, c, 3).map(x => [x, BD - 0.56, z] as const), 0.035, 5) }
    for (let x = Math.ceil((e + 1) / 8) * 8 + 0.8; x < x1 - 1; x += 8) { b.stamp(g.ceil, x, BD - 0.33, 11.6); b.lamp(x, BD - 0.62, 11.6, 0.95, 0xffc27a, 6.5) }
    // Deck chairs along the house, a few in use.
    for (let x = Math.ceil((h0 + 2) / 1.15) * 1.15; x < h1 - 2; x += 1.15) {
      const k = Math.round(x / 1.15)
      if (Math.abs(x - 41) < 2.6 || rand(k + sd) < 0.42 || (k + 60) % 9 > 5) continue
      if (!t && k % 2) continue
      b.solid(x - 0.3, x + 0.3, AD, AD + 0.8, 9.7, 11.2)
      b.stamp(g.chair, x, AD, 10.3, (rand(k) - 0.5) * 0.16)
    }
    b.sky(1)
    // Lobby between the promenade and the staircase.
    if (gaps.length) {
      b.sky(0.08).use('deck/plate', C.cream)
      wallZ(b, DOOR[0], 7.2, 9.4, AD, AD + 2.45, 1, C.cream); wallZ(b, DOOR[1], 7.2, 9.4, AD, AD + 2.45, -1, C.cream)
      b.use('paint', 0xf0eadb).face([DOOR[0], AD + 2.45, 7.2], [1.6, 0, 0], [0, 0, 2.2], 0.8)
      b.use('deck/wood', C.dark).face([DOOR[0], AD + 0.004, 9.42], [1.6, 0, 0], [0, 0, -2.24], 0.8)
      b.use('deck/wood', C.teak)
      for (const x of [DOOR[0] - 0.13, DOOR[1]]) b.box(x, x + 0.13, AD, AD + 2.33, 9.36, 9.5, { cut: 2, turn: true })
      b.box(DOOR[0] - 0.13, DOOR[1] + 0.13, AD + 2.2, AD + 2.36, 9.36, 9.52)
      b.stamp(g.ceil, 41, AD + 2.45, 8.3); b.lamp(41, AD + 2.2, 8.3, 0.5, 0xffc27a, 5)
      b.sky(1)
    }
  })

  // Promenade floor, continuous to the after end where it lies open.
  const px0 = Math.max(x0, PROM.x0)
  if (px0 < x1) both(b, () => {
    const cuts = [px0, x1, -78, -66, 66].filter(x => x >= px0 && x <= x1).sort((a, c) => a - c)
    for (let i = 0; i < cuts.length - 1; i++) {
      const [a, c] = [cuts[i], cuts[i + 1]]
      if (c - a < 0.1) continue
      const open = c <= -66, inner = a >= 66 || c <= -78 ? 0 : 9.4
      b.sky(open ? 1 : 0.42)
      deckGrid(b, span(a, c, b.cutDefault), () => inner ? [inner, inner + 0.25, 10.4, 11.6, 12.8, 13.7, SIDE - 0.1] : [0, 2.4, 4.8, 7.2, 9.4, 11.6, SIDE - 0.1], () => AD, (_, z) => open ? 0 : 0.34 * smooth(10.6, 9.4, z) + 0.12 * smooth(13.4, 13.95, z))
      b.sky(1)
    }
  })
  if (s[0] === 'fore') promFront(b, w, g)
  if (s[0] === 'stern') {
    // Open after ends of A and B deck.
    b.use('deck/plate', C.white)
    wallZ(b, PROM.x0, -SIDE, SIDE, DECK.b, AD, -1, C.white)
    for (let i = -5; i <= 5; i++) b.stamp(i % 3 ? w.a[lit(i + 77)] : g.door, PROM.x0, DECK.b + (i % 3 ? 0.8 : 0.05), i * 2.3, -Math.PI / 2)
    wallZ(b, -78, -9.4, 9.4, AD, BD - 0.32, -1, C.white)
    for (const z of [-7, -4.6, 4.6, 7]) b.stamp(w.a[lit(z + 3)], -78, AD + 0.8, z, -Math.PI / 2)
    for (const z of [-2, 2]) { b.stamp(g.door, -78, AD, z, -Math.PI / 2); b.doors.push(b.here(-78, AD, z)) }
    b.use('deck/plate', 0xe4dfd2).box(BOAT.x0 - 0.05, BOAT.x0 + 0.05, BD - 0.32, BD + 0.03, -SIDE, SIDE, { skip: 'X' })
    b.use('deck/canvas', 0xb9b3a4).face([-78, BD - 0.3, 9.4], [12, 0, 0], [0, 0, -18.8])
    rail(b, [[PROM.x0 + 0.15, -13.9], [PROM.x0 + 0.15, 13.9]], AD, { cap: true })
    deckGrid(b, span(AFT, PROM.x0, b.cutDefault), () => [-14, -9, -4.5, 0, 4.5, 9, 14], () => DECK.b + 0.02)
    b.use('deck/plate', C.white); wallZ(b, AFT, -SIDE, SIDE, WELL, DECK.b, -1, C.white)
    for (const z of [-8, -3, 3, 8]) { b.stamp(g.door, AFT, WELL + 0.12, z, -Math.PI / 2); b.doors.push(b.here(AFT, WELL, z)) }
    rail(b, [[AFT + 0.15, -13.9], [AFT + 0.15, 13.9]], DECK.b + 0.02)
  }
}

/** Forward end of the A deck promenade, joining both sides. */
function promFront(b: Builder, w: Wins, g: Gear) {
  const x1 = BOAT.x1
  b.use('deck/plate', C.white).sky(0.3)
  wallZ(b, 66, -9.4, 9.4, AD, BD - 0.32, 1, C.white)
  for (const z of [-7.6, -5.2, -2.8, 2.8, 5.2, 7.6]) b.stamp(w.a[lit(z + 21)], 66, AD + 0.78, z, Math.PI / 2)
  b.stamp(g.door, 66, AD, 0, Math.PI / 2)
  b.use('deck/plate', 0xe9e4d8).sky(0.2).face([66, BD - 0.32, -9.4], [x1 - 66, 0, 0], [0, 0, 18.8], b.cutDefault)
  b.use('paint', 0xded8ca)
  for (let z = -8; z <= 8; z += 1.6) b.box(66, x1, BD - 0.5, BD - 0.32, z - 0.045, z + 0.045, { skip: 'YxX', cut: 1.6 })
  for (const z of [-6, 0, 6]) { b.stamp(g.ceil, 68.5, BD - 0.33, z); b.lamp(68.5, BD - 0.62, z, 0.9, 0xffc27a, 7) }
  b.sky(1)
}

/** Front of the superstructure towards the forward well deck. */
function front(b: Builder, w: Wins, g: Gear) {
  const x = BOAT.x1, t = b.q.tier
  b.use('deck/plate', C.white)
  wallZ(b, x, -SIDE, SIDE, WELL - 0.1, AD - 0.1, 1, C.white)
  b.use('deck/plate', 0xe4dfd2).box(x - 0.05, x + 0.1, AD - 0.16, AD + 0.04, -SIDE, SIDE, { skip: 'x' }).box(x - 0.05, x + 0.1, BD - 0.32, BD + 0.03, -SIDE, SIDE, { skip: 'x' }).box(x, x + 0.07, DECK.b - 0.12, DECK.b + 0.02, -SIDE, SIDE, { skip: 'x' })
  for (let i = -6; i <= 6; i++) {
    b.stamp(w.a[lit(i + 11)], x, DECK.b + 0.8, i * 2.1, Math.PI / 2)
    if (Math.abs(i) !== 2 && Math.abs(i) !== 5) b.stamp(w.port[lit(i + 31)], x, WELL + 1.1, i * 2.1, Math.PI / 2)
  }
  for (const z of [-4.2, 4.2]) { b.stamp(g.door, x, WELL + 0.02, z, Math.PI / 2); b.doors.push(b.here(x, WELL, z)); b.stamp(g.wall, x, WELL + 2.0, z + 1.15, Math.PI / 2); b.lamp(x + 0.5, WELL + 2, z + 1.15, 1.1, 0xffbe74, 9) }
  // A deck screen with openings to the outside stairs.
  const B = AD + 1.12, y0 = B + 0.06, y1 = BD - 0.82
  for (const [z0, z1] of [[-SIDE, -LADDER.z1], [-LADDER.z0, LADDER.z0], [LADDER.z1, SIDE]] as const) {
    b.use('deck/plate', C.white); wallZ(b, x, z0, z1, AD, B, 1, C.white)
    b.sky(0.4); wallZ(b, x - 0.12, z0, z1, AD, B, -1, 0xe8e3d6); b.sky(1)
    b.use('deck/wood', C.teak).box(x - 0.2, x + 0.06, B, B + 0.06, z0, z1, { cut: 2.6, turn: true })
    const n = Math.max(1, Math.round((z1 - z0) / 1.25)), p = (z1 - z0) / n
    for (let i = 0; i <= n; i++) { b.use('deck/plate', C.white).box(x - 0.09, x - 0.01, y0, y1, z0 + i * p - 0.1, z0 + i * p + 0.1, { skip: 'yY', cut: 2.6 }) }
    b.use('deck/wood', C.teak)
    for (let i = 0; i < n; i++) {
      const a = z0 + i * p + 0.1, c = z0 + (i + 1) * p - 0.1
      b.box(x - 0.075, x - 0.025, y0 + 0.68, y0 + 0.73, a, c, { cut: 9, skip: 'zZ' })
      if (t) { b.use('glass').face([x - 0.05, y0, c], [0, 0, a - c], [0, y1 - y0, 0], 9); b.use('deck/wood', C.teak) }
    }
  }
  b.use('deck/plate', C.white).box(x - 0.09, x - 0.01, y1, BD - 0.32, -SIDE, SIDE, { cut: 2.6, skip: 'Y' })
  // Outside stairs.
  both(b, () => stairs(b, x, AD, LADDER.x1, WELL + 0.02, LADDER.z0, LADDER.z1))
}
/** Steel stair along x with wooden treads, stringers and handrails. */
export function stairs(b: Builder, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number) {
  const n = Math.round(Math.abs(y1 - y0) / 0.2), dx = (x1 - x0) / n, dy = (y1 - y0) / n, t = b.q.tier
  for (let i = 0; i < n; i++) {
    const a = x0 + dx * i, y = Math.max(y0 + dy * i, y0 + dy * (i + 1))
    b.use('deck/wood', 0xb58452).box(Math.min(a, a + dx) - 0.03, Math.max(a, a + dx) + 0.03, y - 0.045, y, z0, z1, { cut: 1.4, turn: true, skip: 'zZ' })
    if (t) brass(b, 0xb89858).box(dx > 0 ? a + dx : a - 0.0, (dx > 0 ? a + dx : a) + 0.035, y - 0.03, y + 0.004, z0 + 0.05, z1 - 0.05, { cut: 9, skip: 'yzZ' })
  }
  for (const z of [z0 - 0.05, z1]) b.use('paint', C.white).at(0, 0, 0, () => {
    const d = 0.16, k: [number, number][] = [[x0, y0 - 0.3], [x1, y1 - 0.02], [x1, y1 + d], [x0, y0 + d]]
    b.prism(x1 > x0 ? k : [...k].reverse(), 0.05, z)
    const m = 5
    for (let i = 0; i <= m; i++) { const x = mix(x0, x1, i / m), y = mix(y0, y1, i / m); b.rod([x, y, z + 0.025], [x, y + 1.02, z + 0.025], 0.02, t ? 6 : 3) }
    b.rod([x0, y0 + 0.55, z + 0.025], [x1, y1 + 0.55, z + 0.025], 0.014, t ? 5 : 3)
    brass(b, 0xd0a868).rod([x0, y0 + 1.02, z + 0.025], [x1, y1 + 1.02, z + 0.025], 0.026, t ? 7 : 3)
    b.use('paint', C.white)
  })
}

/** Boat deck planking around the houses. */
export function boatDeck(b: Builder, s: Section) {
  const x0 = Math.max(s[1], BOAT.x0), x1 = Math.min(s[2], BOAT.x1)
  if (x1 <= x0) return
  const cuts = [...new Set([x0, x1, 60.3, 66.6, ...HOUSES.flatMap(h => [h.x0, h.x1])])].filter(x => x >= x0 && x <= x1).sort((a, c) => a - c)
  // Contact shade below the boats and along the walls.
  const tone = (half: number) => (x: number, z: number) => {
    let v = half ? 0.3 * smooth(half + 0.7, half, Math.abs(z)) : 0
    for (const o of BOATS) if (!o.cutter && o.side * z > 0 && Math.abs(x - o.x) < 5) v = Math.max(v, 0.3 * smooth(4.9, 3.6, Math.abs(x - o.x)) * smooth(1.7, 0.7, Math.abs(z - o.z)))
    return v
  }
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], c = cuts[i + 1], m = (a + c) / 2, half = m > 60.3 && m < 66.6 ? 6.1 : (houseAt(m)?.half ?? 0), xs = span(a, c, b.cutDefault), E = SIDE - 0.1
    if (c - a < 0.05) continue
    both(b, () => {
      const fine = b.q.tier > 1
      const zs = half > 9 ? [half, half + 0.3, 10.4, 11.4, 12.4, 13.4, E] : half ? [half, half + 0.3, half + 0.8, ...span(half + 1.7, 10.6, fine ? 1 : 1.5), 11.2, 12.2, 13.2, E] : [0, 2, 4, 6, 8, 9.5, 10.6, 11.2, 12.2, 13.2, E]
      deckGrid(b, xs, () => zs, () => BD, tone(half))
    })
  }
  // Waterway at the deck edge.
  both(b, () => { b.use('paint', 0x9b978c).box(x0, x1, BD, BD + 0.07, SIDE - 0.12, SIDE + 0.05, { skip: 'y', cut: 2.6 }) })
  if (b.q.tier) both(b, () => { b.use('deck/wood', C.dark); for (const h of HOUSES) { const a = Math.max(h.x0, x0), c = Math.min(h.x1, x1); if (c > a) for (const [p, q] of split(a, c, h.half > 7 && h.half < 8 ? [[...DOOR], [...RADIO]] : [])) b.box(p, q, BD, BD + 0.13, h.half, h.half + 0.045, { skip: 'zy' }) } })
}
const split = (a: number, c: number, gaps: number[][]) => {
  const o: [number, number][] = []
  let x = a
  for (const g of gaps.sort((p, q) => p[0] - q[0])) if (g[0] > a && g[1] < c) { o.push([x, g[0] - 0.12]); x = g[1] + 0.12 }
  o.push([x, c])
  return o
}

/** Deckhouses of a section with their roofs. */
export function houses(b: Builder, s: Section, w: Wins, g: Gear) {
  const t = b.q.tier
  HOUSES.forEach((h, n) => {
    if (h.x0 < s[1] - 0.01 || h.x1 > s[2] + 0.01) return
    const { x0, x1, half, h: H } = h, y1 = BD + H, L = x1 - x0
    both(b, side => {
      const gaps: Gap[] = []
      if (x0 < DOOR[0] && x1 > DOOR[1]) gaps.push([DOOR[0], DOOR[1], BD + 2.2])
      if (side < 0 && x0 < RADIO[0] && x1 > RADIO[1]) gaps.push([RADIO[0], RADIO[1], BD + 2.2])
      b.use('deck/plate', C.white); wallX(b, x0, x1, BD, y1, half, C.white, gaps)
      for (const q of gaps) entrance(b, q, half, g, q[1] - q[0] > 1.4)
      const free = (x: number, r: number) => !gaps.some(q => x + r > q[0] - 0.75 && x - r < q[1] + 0.75)
      // Openings along the wall by type of house.
      const step = h.kind === 'cabin' ? 1.72 : h.kind === 'gym' ? 1.95 : h.kind === 'low' ? 2.25 : 2.4, m = Math.floor((L - 0.7) / step), o = (L - (m - 1) * step) / 2
      for (let i = 0; i < m; i++) {
        const x = x0 + o + i * step, k = i + n * 20 + (side > 0 ? 0 : 200)
        if (!free(x, 0.5)) continue
        if (h.kind === 'gym') b.stamp(w.arch[k % 2], x, BD + 0.68, half)
        else if (h.kind === 'low') b.stamp(w.low[lit(k)], x, BD + H * 0.42, half)
        else if ((h.kind === 'cabin' && i % 5 === 2) || (h.kind === 'plain' && i % 2 === 0)) { b.stamp(k % 3 ? g.door : g.doorDark, x, BD + 0.02, half); b.doors.push(b.here(x, BD, half)) }
        else b.stamp(w.cabin[lit(k)], x, BD + 0.98, half)
      }
      // Pilasters, handrail and lights.
      b.use('paint', 0xe6e1d4)
      if (t) for (let i = 0; i <= m; i++) { const x = clamp(x0 + o + (i - 0.5) * step, x0 + 0.06, x1 - 0.06); if (free(x, 0.05)) b.box(x - 0.045, x + 0.045, BD + 0.13, y1 - 0.12, half, half + 0.03, { skip: 'zyY', cut: 2.6 }) }
      b.box(x0, x1, y1 - 0.14, y1 - 0.02, half, half + 0.1, { skip: 'z', cut: 2.6 })
      if (H > 2 && t) { b.use('paint', 0xcfc8b8); for (const [p, q] of split(x0, x1, half > 7 && half < 8 ? [[...DOOR], [...RADIO]] : [])) b.tube(span(p + 0.1, q - 0.1, 2.4).map(x => [x, y1 - 0.26, half + 0.04] as const), 0.022, 4) }
      if (H > 2) for (let x = x0 + (gaps.length ? 2.1 : L / 2 - Math.floor(L / 14) * 3.6); x < x1 - 1; x += 7.2) {
        if (!free(x + step / 2, 1.5)) continue
        b.stamp(g.wall, x + step / 2, BD + 2.18, half + 0.02); b.lamp(x + step / 2, BD + 2.1, half + 0.6, 0.85, 0xffbe74, 7.5)
      }
    })
    for (const d of [1, -1] as const) {
      const x = d > 0 ? x1 : x0, nb = HOUSES.find(o => o !== h && Math.abs((d > 0 ? o.x0 : o.x1) - x) < 0.1)
      // Hidden where a neighbour is at least as large.
      if (nb && nb.half >= half && nb.h >= H) continue
      b.use('deck/plate', C.white); wallZ(b, x, -half, half, BD, y1, d, C.white)
      if (nb || (d > 0 && x > 60)) continue
      const m = Math.floor((2 * half - 1) / 2.1)
      for (let i = 0; i < m; i++) { const z = (i - (m - 1) / 2) * 2.1; b.stamp(h.kind === 'low' ? w.low[lit(i + n)] : i === m >> 1 ? g.door : w.cabin[lit(i + n * 3)], x, BD + (h.kind === 'low' ? H * 0.42 : i === m >> 1 ? 0.02 : 0.98), z, d * Math.PI / 2) }
      b.stamp(g.wall, x, BD + Math.min(2.25, H - 0.25), 1.05, d * Math.PI / 2); b.lamp(x + d * 0.55, BD + Math.min(2.2, H - 0.25), 1.05, 1.0, 0xffbe74, 8)
    }
    // Roof: canvas laid in white lead, thin overhanging edge.
    b.use('deck/canvas', 0xcfc9ba)
    const u = 0.12
    b.face([x0 - u, y1 + 0.06, half + u], [L + 2 * u, 0, 0], [0, 0, -2 * half - 2 * u], b.cutDefault * 1.3)
    // The staircase looks up through this roof into its glass dome.
    b.use('paint', C.white).box(x0 - u, x1 + u, y1 - 0.02, y1 + 0.06, -half - u, half + u, { skip: x0 < 35 && x1 > 35 ? 'yY' : 'Y', cut: 2.6 })
  })
}
/** Teak doorway with leaves folded back against the wall. */
function entrance(b: Builder, q: Gap, z: number, g: Gear, main: boolean) {
  const [a, c, top] = q, t = b.q.tier, o = { cut: 1.2 }
  b.use('deck/wood', C.dark)
  b.box(a - 0.14, a, BD, top + 0.14, z - 0.16, z + 0.1, { ...o, turn: true }).box(c, c + 0.14, BD, top + 0.14, z - 0.16, z + 0.1, { ...o, turn: true }).box(a, c, top, top + 0.14, z - 0.16, z + 0.1, o)
  if (main) b.box(a - 0.4, c + 0.4, top + 0.14, top + 0.24, z, z + 0.42, o)
  brass(b, 0x9a8460).box(a, c, BD, BD + 0.012, z - 0.2, z + 0.06, { cut: 9, skip: 'y' })
  for (const s of [-1, 1]) {
    const x = s < 0 ? a - 0.55 : c + 0.55, h = 0.38
    b.use('deck/wood', C.teak).box(x - h, x + h, BD + 0.03, top - 0.02, z + 0.02, z + 0.07, { ...o, turn: true })
    b.use('deck/pane', LIT[1]); pane(b, x - h + 0.09, x + h - 0.09, BD + 1.05, BD + 2, z + 0.075)
    if (t) { b.use('deck/wood', C.dark).box(x - h + 0.09, x + h - 0.09, BD + 0.2, BD + 0.92, z + 0.07, z + 0.085, { ...o, skip: 'z' }); brass(b).box(x - s * (h - 0.05) - 0.02, x - s * (h - 0.05) + 0.02, BD + 0.7, BD + 1.5, z + 0.08, z + 0.13, { cut: 9 }) }
  }
  if (main) for (const x of [a - 0.6, c + 0.6]) { b.stamp(g.wall, x, top + 0.42, z + 0.02); b.lamp(x, top + 0.3, z + 0.6, 0.55, 0xffbe74, 7.5) }
  else { b.stamp(g.wall, c + 0.3, top + 0.4, z + 0.02); b.lamp(c + 0.3, top + 0.35, z + 0.55, 0.6, 0xffbe74, 7) }
}

/**
 * Plain shell of wheelhouse, open bridge and wing cabs. Stands in for the detailed module
 * while that is not built or not drawn (first picture, menu, cinematic).
 */
export function bridgeShell(b: Builder, w: Wins) {
  const H = 2.95, X = 70.6, o = { skip: 'y', cut: 2.6 }
  deckGrid(b, [60.3, 63.4, 66.6], () => [-6.1, -2, 2, 6.1], () => BD)
  b.use('deck/plate', C.white)
  wallZ(b, 66.5, -6, 6, BD, BD + H, 1, C.white); both(b, () => wallX(b, 60.3, 66.5, BD, BD + H, 6, C.white))
  for (let i = -3; i <= 3; i++) b.stamp(w.cabin[i & 1], 66.5, BD + 1.1, i * 1.6, Math.PI / 2)
  for (const x of [61.8, 65]) both(b, () => b.stamp(w.cabin[0], x, BD + 1.1, 6))
  b.use('deck/canvas', 0xcfc9ba).face([60.2, BD + H + 0.08, 7.6], [X + 0.3 - 60.2, 0, 0], [0, 0, -15.2])
  b.use('deck/plate', C.white).box(60.2, X + 0.3, BD + H - 0.1, BD + H + 0.08, -7.6, 7.6, { skip: 'Y', cut: 2.6 })
  b.box(X - 0.1, X, BD, BD + 1.25, -14, 14, o).box(X - 0.1, X, BD + 2.35, BD + H, -7.6, 7.6, o)
  for (let i = -6; i <= 6; i++) b.box(X - 0.1, X, BD + 1.25, BD + 2.35, i * 1.24 - 0.08, i * 1.24 + 0.08, { skip: 'yY', cut: 9 })
  b.use('deck/wood', C.teak).box(X - 0.16, X + 0.05, BD + 1.25, BD + 1.31, -14, 14, { cut: 2.6 })
  both(b, () => {
    b.use('deck/plate', C.white).box(67.6, 70, BD, BD + 1.2, 12.4, 14.2, o); b.box(67.5, 70.1, BD + 2.35, BD + 2.6, 12.3, 14.3, { cut: 9 })
    for (const x of [67.7, 69.9]) for (const z of [12.5, 14.1]) b.box(x - 0.08, x + 0.08, BD + 1.2, BD + 2.35, z - 0.08, z + 0.08, { skip: 'yY', cut: 9 })
  })
}

/** Glass dome over the grand staircase, seen from the deck and from the air. */
export function dome(b: Builder, x: number, y: number, rx: number, rz: number, h: number) {
  const sg = b.seg(28, 14), n = b.seg(8, 4), p: [number, number][] = []
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([Math.max(0.12, Math.cos(a)), 0.55 + Math.sin(a) * h]) }
  b.at(x, y, 0, () => {
    b.use('paint', C.white).lathe([[1.08, 0], [1.08, 0.42], [1.13, 0.46], [1.13, 0.55], [1, 0.57]], sg, rx, rz)
    b.use('deck/pane', 0xe0b878).lathe(p, sg, rx, rz)
    b.use('paint', C.white)
    const ribs = b.q.tier ? 20 : 12
    for (let k = 0; k < ribs; k++) { const a = (k / ribs) * Math.PI * 2; b.tube(p.map(q => [Math.cos(a) * q[0] * rx, q[1] + 0.02, Math.sin(a) * q[0] * rz] as const), 0.035, b.q.tier ? 4 : 3) }
    for (const f of [0.35, 0.68]) { const q = p[Math.round(f * n)]; b.tube(Array.from({ length: sg + 1 }, (_, i) => { const a = (i / sg) * Math.PI * 2; return [Math.cos(a) * q[0] * rx, q[1] + 0.02, Math.sin(a) * q[0] * rz] as const }), 0.03, 4) }
    b.lathe([[0.5, 0.5 + h], [0.5, 0.62 + h], [0.12, 0.8 + h], [0.02, 1.15 + h]], 10)
  })
}
export { shade, sheer }
