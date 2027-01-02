/** Forecastle, well decks and poop with their working gear. */
import type { Builder } from '../core/kit.ts'
import { DECK, sheer } from '../core/plan.ts'
import type { Gear } from './deckgear.ts'
import { AFT, FC, POOP, WELL, deckEdge, hull, type Section } from './deckhull.ts'
import { brass, C, both, deckGrid, mix, rail, shade, smooth, span, stationsBow, wallZ } from './deckkit.ts'
import { LADDER, stairs } from './deckhouse.ts'

export const FCY = (x: number) => DECK.b + sheer(x)
/** Stairs from the well up to the forecastle. */
export const STEP = { x0: 80.2, z0: 7.4, z1: 8.7 } as const

/** Cargo hatch with tarpaulin, battens and wedges. */
function hatch(b: Builder, x0: number, x1: number, half: number, y: number) {
  b.use('deck/plate', 0xa9a49a).box(x0, x1, y, y + 0.75, -half, half, { skip: 'yY' })
  b.use('deck/canvas', 0x8d8a70)
  const n = b.seg(6, 3), rows = Array.from({ length: n + 1 }, (_, j) => span(x0 - 0.06, x1 + 0.06, 0.9).map((x, i) => {
    const q = (j / n) * 2 - 1
    return [x, y + 0.79 + 0.1 * (1 - q * q) + 0.02 * Math.sin(i * 2.1 + j), q * (half + 0.06)] as const
  }))
  b.sheet(rows, true).box(x0 - 0.06, x1 + 0.06, y + 0.45, y + 0.8, -half - 0.06, half + 0.06, { skip: 'yY', cut: 2 })
  b.use('deck/wood', C.teak).box(x0 - 0.1, x1 + 0.1, y + 0.5, y + 0.58, -half - 0.1, half + 0.1, { skip: 'yY', cut: 3 })
  if (b.q.tier) { b.use('paint', 0x454545); for (let x = x0 + 0.5; x < x1; x += 1.4) for (const s of [1, -1]) b.box(x - 0.05, x + 0.05, y + 0.38, y + 0.66, s * (half + 0.1) - 0.05, s * (half + 0.1) + 0.05, { cut: 9 }) }
}
/** Stud-link chain along points, or a plain dark tube on weak devices. */
function chain(b: Builder, a: readonly [number, number, number], c: readonly [number, number, number]) {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), yaw = -Math.atan2(c[2] - a[2], c[0] - a[0])
  b.use('paint', 0x3a3936)
  if (b.q.tier < 1) { b.tube([a, c], 0.085, 4); return }
  const n = Math.round(l / 0.27), link = b.proto(() => { b.use('paint', 0x3a3936).tube([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const t = (i / 8) * 6.2832; return [Math.cos(t) * 0.2, 0, Math.sin(t) * 0.105] as const }), 0.042, b.q.tier > 1 ? 5 : 3, true) })
  for (let i = 0; i <= n; i++) { const f = i / n; b.stamp(link, mix(a[0], c[0], f), mix(a[1], c[1], f) + 0.07, mix(a[2], c[2], f), yaw, 1, i & 1 ? 1.15 : -0.35) }
}
/** Points along the deck edge, `inset` inboard, from xa to xb on side s. */
export const edge = (xa: number, xb: number, s: number, inset = 0.12) => stationsBow(xa, xb).map(x => [x, s * Math.max(0, deckEdge(x) - inset)] as [number, number])

const lampPost = (b: Builder, x: number, y: number, z: number, g: Gear) => {
  b.use('paint', C.white).rod([x, y, z], [x, y + 2.5, z], 0.045, 6)
  b.at(x, y + 2.6, z, () => b.stamp(g.ceil, 0, 0, 0))
  b.lamp(x, y + 2.4, z, 1.7, 0xffbe74, 11)
}

export function foreEnd(b: Builder, g: Gear) {
  const t = b.q.tier
  // Well deck.
  const wx = span(71, FC, b.cutDefault)
  deckGrid(b, wx, () => [-13.95, -13, -10, -7, -3.5, 0, 3.5, 7, 10, 13, 13.95], () => WELL, (x, z) => 0.26 * smooth(72.4, 71, x) + 0.26 * smooth(82.8, 84, x) + 0.2 * smooth(13, 13.95, Math.abs(z)))
  hatch(b, 73.6, 79, 3.4, WELL)
  both(b, () => {
    b.use('deck/plate', 0xe8e3d6)
    // Inside of the bulwark with stays and teak rail.
    const xs = span(71, FC, 0.9)
    b.sheet([xs.map(x => [x, WELL, 13.96] as const), xs.map(x => [x, topAt(x), 13.96] as const)], true)
    b.use('deck/wood', C.teak)
    for (let i = 0; i < xs.length - 1; i++) b.face([xs[i], topAt(xs[i]) + 0.03, 14.16], [xs[i + 1] - xs[i], topAt(xs[i + 1]) - topAt(xs[i]), 0], [0, 0, -0.26], 9)
    b.use('paint', C.white)
    for (let x = 72.6; x < 83; x += 1.7) b.at(x, WELL, 13.96, () => b.prism([[-0.55, 0], [0, 0], [0, 1]], 0.03), -Math.PI / 2)
    stairs(b, FC, FCY(FC), STEP.x0, WELL, STEP.z0, STEP.z1)
    b.stamp(g.crane, 81.6, WELL, 4.6, Math.PI * 0.94)
    b.stamp(g.winch, 80.7, WELL, 1.6, 0, 0.9)
    b.stamp(g.bollard, 75.5, WELL, 13.2)
    b.stamp(g.mush, 72.2, WELL, 6.6); b.stamp(g.mush, 72.2, WELL, 9.6)
  })
  // Break of the forecastle.
  b.use('deck/plate', C.white); wallZ(b, FC, -14, 14, WELL, FCY(FC) - 0.08, -1, C.white)
  b.use('deck/plate', 0xe4dfd2).box(FC - 0.1, FC + 0.05, FCY(FC) - 0.16, FCY(FC) + 0.03, -14, 14, { skip: 'X' })
  for (const z of [-11.5, -5.2, 5.2, 11.5]) { b.stamp(Math.abs(z) > 9 ? g.doorDark : g.door, FC, WELL + 0.02, z, -Math.PI / 2); b.doors.push(b.here(FC, WELL, z)) }
  for (const z of [-3, 3]) { b.stamp(g.wall, FC, WELL + 2, z, -Math.PI / 2); b.lamp(FC - 0.5, WELL + 2, z, 1.3, 0xffbe74, 10) }

  // Forecastle deck.
  const xs = stationsBow(FC, 132.9, t ? 1.6 : 3)
  deckGrid(b, xs, x => [-1, -0.94, -0.7, -0.45, -0.22, 0, 0.22, 0.45, 0.7, 0.94, 1].map(f => f * (hull(x, DECK.b) - 0.03)), FCY, (x, z) => 0.2 * smooth(1.2, 0.1, deckEdge(x) - Math.abs(z)))
  both(b, side => {
    b.use('paint', 0xa8a499)
    const e = xs.map(x => [x, FCY(x) + 0.09, hull(x, DECK.b)] as const)
    b.sheet([e.map(p => [p[0], p[1] - 0.09, Math.max(0.01, p[2] - 0.2)] as const), e.map(p => [p[0], p[1], Math.max(0.02, p[2] - 0.18)] as const), e.map(p => [p[0], p[1], p[2] + 0.03] as const)], true)
    rail(b, [...edge(FC, 131.8, 1), [132.5, 0.5], [132.7, 0]], FCY)
    // Chain from hawse pipe over the cable holder down to the locker.
    const h: [number, number, number] = [122.4, FCY(122.4), 2.35]
    b.use('paint', 0x434240).at(...h, () => b.lathe([[0.62, 0], [0.58, 0.16], [0.4, 0.2], [0.3, 0.02]], b.seg(16, 8), 1.4, 1)); b.use('paint', 0x060606).disc(h[0], h[1] + 0.06, h[2], 0.34, 10, true, 1.4, 1)
    chain(b, [h[0], h[1] + 0.12, h[2]], [114.7, FCY(114.7) + 0.45, 1.9]); chain(b, [113.4, FCY(113.4) + 0.5, 1.9], [110.6, FCY(110.6) + 0.05, 1.9])
    b.at(114, FCY(114), 1.9, () => { b.use('paint', 0x4c4b49).lathe([[0.95, 0], [0.95, 0.12], [0.62, 0.2], [0.52, 0.42], [0.62, 0.6], [0.7, 0.66], [0.7, 0.74], [0.3, 0.86], [0.001, 0.9]], b.seg(20, 10)) })
    b.use('paint', 0x373635).block(118.8, FCY(118.8), 2.1, 0.7, 0.34, 0.7, { cut: 9 })
    b.use('deck/plate', 0x8b8880).box(109.8, 111.2, FCY(110), FCY(110) + 0.4, 1.4, 2.4, { cut: 9 })
    b.stamp(g.capstan, 117.6, FCY(117.6), 5); b.stamp(g.capstan, 109.4, FCY(109.4), 6.6)
    b.stamp(g.bollard, 124.6, FCY(124.6), 3.7, 0.52, 0.85); b.stamp(g.bollard, 113, FCY(113), 8.6, 0.3); b.stamp(g.bollard, 96, FCY(96), 12.2, 0.06)
    // Breakwater, swept aft; open at the sides for passage.
    b.use('deck/plate', C.white)
    const A: [number, number] = [106.8, 0], E: [number, number] = [102.6, 9.4], y = FCY(104) - 0.05
    b.face([A[0] + 0.05, y, A[1]], [E[0] - A[0], 0, E[1]], [0, 1.15, 0], 1.6); b.face([E[0] - 0.05, y, E[1]], [A[0] - E[0], 0, -E[1]], [0, 1.15, 0], 1.6)
    b.use('deck/wood', C.teak); b.face([A[0] + 0.14, y + 1.17, 0], [E[0] - A[0], 0, E[1]], [-0.26, 0, 0], 9)
    b.use('paint', C.white); for (let k = 1; k < 6; k++) b.at(mix(A[0], E[0], k / 6) - 0.05, y, mix(0, 9.4, k / 6), () => b.prism([[-0.7, 0], [0, 0], [0, 1.05]], 0.04))
    b.stamp(g.winch, 92.6, FCY(92.6), 2.6); b.stamp(g.winch, 89.2, FCY(89.2), 3.4, Math.PI)
    b.stamp(g.cowl, 101.4, FCY(101.4), 4.6, 0, 1.15); b.stamp(g.cowl, 87.6, FCY(87.6), 6.2, side > 0 ? 0.3 : -0.3, 1.25); b.stamp(g.mush, 107.8, FCY(107.8), 3.4); b.stamp(g.mush, 99.6, FCY(99.6), 7.6)
    b.stamp(g.raft, 91, FCY(91), 9.4, 0.4)
    if (t) {
      b.use('deck/canvas', C.rope)
      for (const [x, z] of [[120.2, 4.4], [111.4, 6.9], [98, 10.4]]) b.at(x, FCY(x), z, () => { const m = b.seg(16, 9); for (let k = 0; k < 4; k++) b.tube(Array.from({ length: m }, (_, i) => { const a = (i / m) * 6.2832; return [Math.cos(a) * 0.42, 0.045 + k * 0.08, Math.sin(a) * 0.42] as const }), 0.05, 5, true) })
    }
    lampPost(b, 112, FCY(112), 9, g)
    lampPost(b, 100.6, FCY(100.6), 9.8, g)
    lampPost(b, 85.2, FCY(85.2), 10.6, g)
  })
  hatch(b, 94.6, 99.6, 2.3, FCY(97))
  rail(b, [[FC + 0.08, -13.6], [FC + 0.08, -STEP.z1 - 0.05]], FCY(FC)); rail(b, [[FC + 0.08, -STEP.z0 + 0.05], [FC + 0.08, STEP.z0 - 0.05]], FCY(FC)); rail(b, [[FC + 0.08, STEP.z1 + 0.05], [FC + 0.08, 13.6]], FCY(FC))
  // Anchor crane on the stem and jackstaff.
  b.stamp(g.crane, 125.6, FCY(125.6), 0, 0, 0.72)
  b.use('deck/wire', C.white).rod([133.3, FCY(133), 0], [133.8, FCY(133) + 5.4, 0], 0.04, 6); b.use('paint', C.white).ball(133.8, FCY(133) + 5.45, 0, 0.08, 6)
  b.use('deck/wood', C.teak).block(103.2, FCY(103), 0, 1.7, 0.06, 1.7, { cut: 9 }); b.use('paint', C.white).block(103.2, FCY(103) - 0.2, 0, 1.6, 1.0, 1.6, { cut: 9 }); b.use('deck/wood', C.teak).block(103.2, FCY(103) + 0.8, 0, 1.75, 0.07, 1.75, { cut: 9 })
  // The bell on its bracket abaft the breakwater.
  brass(b).at(104.9, FCY(104.9) + 1.35, 0, () => b.lathe([[0.24, -0.38], [0.17, -0.26], [0.14, -0.06], [0.02, 0]], b.seg(14, 8)))
  b.use('paint', C.white).tube([[104.9, FCY(104.9), -0.34], [104.9, FCY(104.9) + 1.42, -0.34], [104.9, FCY(104.9) + 1.42, 0.34], [104.9, FCY(104.9), 0.34]], 0.035, 5)
}
/** Bulwark height above the forward well. */
const topAt = (x: number) => {
  const hi = DECK.b + sheer(x), lo = WELL + 1.12 + sheer(x)
  return mix(lo, hi, Math.max(smooth(72.5, 71, x), smooth(FC - 2.2, FC, x)))
}

export function aftEnd(b: Builder, g: Gear) {
  const t = b.q.tier
  deckGrid(b, span(POOP, AFT, b.cutDefault), () => [-13.8, -9, -4.5, 0, 4.5, 9, 13.8], () => WELL)
  hatch(b, -92, -88.6, 2.6, WELL); hatch(b, -98.4, -94.2, 2.6, WELL)
  b.use('deck/plate', C.white); wallZ(b, POOP, -13.8, 13.8, WELL, FCY(POOP), 1, C.white)
  for (const z of [-9, -4, 4, 9]) { b.stamp(g.door, POOP, WELL + 0.02, z, Math.PI / 2); b.doors.push(b.here(POOP, WELL, z)) }
  const end = -134.7, xs = span(POOP, -128, t ? 1.8 : 3.4)
  for (let i = 1, n = t ? 9 : 5; i <= n; i++) xs.push(-128 + (end + 128) * (1 - (1 - i / n) ** 2))
  xs.reverse()
  deckGrid(b, xs, x => [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map(f => f * (hull(x, DECK.b) - 0.03)), FCY)
  const E = (s: number) => [...xs].reverse().map(x => [x, s * Math.max(0, deckEdge(x) - 0.1)] as [number, number])
  both(b, () => {
    b.use('deck/plate', 0xe8e3d6); const wx = span(POOP, AFT, 1)
    b.sheet([wx.map(x => [x, WELL, 13.86] as const), wx.map(x => [x, topAft(x), 13.86] as const)], true)
    b.use('paint', 0xa8a499)
    const e = xs.map(x => [x, FCY(x) + 0.08, hull(x, DECK.b)] as const)
    b.sheet([e.map(p => [p[0], p[1] - 0.08, Math.max(0, p[2] - 0.2)] as const), e.map(p => [p[0], p[1], Math.max(0, p[2] - 0.18)] as const), e.map(p => [p[0], p[1], p[2] + 0.03] as const)], true)
    rail(b, E(1), FCY, { cap: true })
    b.stamp(g.crane, -90.4, WELL, 6.5, Math.PI * 0.5); b.stamp(g.crane, -103, FCY(-103), 5.6, 0.2); b.stamp(g.winch, -93.2, WELL, 5, Math.PI / 2)
    b.stamp(g.capstan, -127, FCY(-127), 4.4); b.stamp(g.capstan, -114, FCY(-114), 6.6); b.stamp(g.bollard, -120, FCY(-120), 9, 0.2); b.stamp(g.bollard, -130.6, FCY(-130.6), 4.6, 0.9)
    b.stamp(g.cowl, -106.4, FCY(-106.4), 3, Math.PI, 1.1); b.stamp(g.mush, -111, FCY(-111), 3)
    for (const x of [-108.5, -111.5, -116.6]) b.stamp(g.bench, x, FCY(x), 8.4, Math.PI)
    lampPost(b, -105, FCY(-105), 9.6, g); lampPost(b, -124.6, FCY(-124.6), 7, g)
    // Docking bridge spanning the poop.
    for (const z of [3.2, 7.4, 11.2]) for (const x of [-122.9, -121.1]) b.use('paint', C.white).rod([x, FCY(x), z > 10 ? 8.6 : z], [x, FCY(x) + 2.7, z], 0.06, 6)
    b.stamp(g.wall, -120.86, FCY(-122) + 2.3, 2, Math.PI / 2)
  })
  const y = FCY(-122) + 2.7
  b.use('deck/wood', 0xc39a68).box(-123.1, -120.9, y, y + 0.08, -11.8, 11.8, { turn: true }); b.use('paint', C.white).box(-123.15, -120.85, y - 0.14, y, -11.85, 11.85, {})
  rail(b, [[-123, -11.7], [-123, 11.7], [-121, 11.7], [-121, -11.7], [-123, -11.7]], y + 0.08, { bars: 3 })
  brass(b).at(-121.6, y + 0.08, 1.2, () => b.lathe([[0.17, 0], [0.09, 0.1], [0.07, 0.95], [0.17, 1.0], [0.2, 1.15], [0.17, 1.3], [0.01, 1.32]], b.seg(12, 7)))
  b.use('deck/wood', C.teak).at(-122.2, y + 1.1, 0, () => { const p = Array.from({ length: 16 }, (_, i) => [0, Math.cos(i * 0.3927) * 0.5, Math.sin(i * 0.3927) * 0.5] as const); b.tube(p, 0.035, 5, true); for (let i = 0; i < 4; i++) b.rod([0, Math.cos(i * 0.785) * 0.62, Math.sin(i * 0.785) * 0.62], [0, -Math.cos(i * 0.785) * 0.62, -Math.sin(i * 0.785) * 0.62], 0.02, 4) })
  b.use('paint', C.white).block(-122.2, y, 0, 0.3, 1.1, 0.3, { cut: 9 })
  // Ensign staff with the blue ensign.
  const fx = -133.6, fy = FCY(fx)
  b.use('paint', C.white).rod([fx, fy, 0], [fx - 1.6, fy + 8, 0], 0.06, 6); b.ball(fx - 1.6, fy + 8.05, 0, 0.12, 6)
  const cloth = (u0: number, u1: number, v0: number, v1: number, off: number) => [v0, (v0 + v1) / 2, v1].map(v => span(u0, u1, 0.5).map(u => [fx - 0.75 - v * 0.2 - u * 0.97, fy + 4.2 + v - u * 0.16, 0.24 * Math.sin(u * 2 + v * 0.5) * Math.min(1, u) + off] as const))
  for (const f of [false, true]) {
    const o = f ? -0.012 : 0.012
    b.use('deck/canvas', 0x1d2d5c).sheet(cloth(0, 4.4, 0, 2.6, 0), !f)
    b.use('deck/canvas', 0xf0ece0).sheet(cloth(0, 2.2, 1.7, 2.1, o), !f).sheet(cloth(0.9, 1.3, 1.3, 2.6, o), !f)
    b.use('deck/canvas', 0xb5202a).sheet(cloth(0, 2.2, 1.8, 2, o * 2), !f).sheet(cloth(1, 1.2, 1.3, 2.6, o * 2), !f)
  }
}
const topAft = (x: number) => { const hi = DECK.b + sheer(x), lo = WELL + 1.12 + sheer(x); return mix(lo, hi, Math.max(smooth(AFT - 1.5, AFT, x), smooth(POOP + 2.2, POOP, x))) }
export type { Section }
export { LADDER, shade }
