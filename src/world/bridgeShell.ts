/** Outside of wheelhouse and open bridge: white walls, roof, front bulwark with windows, wing cabs. */
import type { Builder } from '../core/kit.ts'
import { DECK } from '../core/plan.ts'
import { PI, dim, panels } from './bridgeKit.ts'

export const Y = DECK.boat
export const FRONT = 70.5
const WHITE = 0xf4f1e8, TEAK = 0xe2b98a
/** Openings of the walls: [from, to, kind]. Along z for the front wall, along x for the sides. */
export type Span = readonly [number, number, 'wall' | 'win' | 'door']
export const FRONT_SPANS: Span[] = [
  [-6, -4.7, 'win'], [-4.7, -3.5, 'win'], [-3.5, -2.3, 'win'], [-2.2, -1, 'door'], [-0.9, 0.9, 'win'], [1, 2.2, 'door'], [2.3, 3.5, 'win'], [3.5, 4.7, 'win'], [4.7, 6, 'win'],
]
export const SIDE_SPANS: Span[] = [[60.5, 61, 'wall'], [61, 62.3, 'win'], [62.6, 63.8, 'door'], [64.1, 65.3, 'win'], [65.3, 66.5, 'win']]
/** Head of the front windows; a little higher than the wheelhouse ones. */
const VIEW = 2.36
export const SILL = 0.98, HEAD = 2.18, TOP = 2.9

/** Lamps of the open bridge. */
export function shellLamps(b: Builder) {
  for (const s of [-1, 1]) {
    b.lamp(68.6, Y + 2.62, s * 3.9, 0.28, 0xffc088, 5)
    b.lamp(70.0, Y + 2.1, s * 13.3, 0.2, 0xffb866, 2.4)
  }
}
/** White outer skin of one wall in local XY facing -z (outside), thickness t behind z = 0. */
function skin(b: Builder, spans: readonly Span[], o: number, t: number) {
  const put = (a: number, c: number, y0: number, y1: number, trim = 0) => b.use('bridge/board', trim ? dim(WHITE, 1.05) : WHITE).box(a, c, y0, y1, -t - trim, -t + 0.05, { skip: 'Z', cut: 1.4 })
  let last = spans[0][0]
  for (const [a, c, kind] of spans) {
    if (a > last) put(last - o, a - o, 0, TOP)
    if (kind === 'door') put(a - o, c - o, 2.2, TOP)
    else if (kind === 'wall') put(a - o, c - o, 0, TOP)
    else { put(a - o, c - o, 0, SILL); put(a - o, c - o, HEAD, TOP); put(a - o, a - o + 0.06, SILL, HEAD); put(c - o - 0.06, c - o, SILL, HEAD) }
    if (kind === 'win') b.use('bridge/teak', TEAK).box(a - o, c - o, SILL - 0.05, SILL + 0.01, -t - 0.05, -t + 0.03, { turn: true })
    last = c
  }
  // Plinth between the doors
  let from = spans[0][0]
  for (const [a, c, kind] of [...spans, [last, last, 'door'] as Span]) if (kind === 'door') { if (a - from > 0.01) b.use('paint', dim(WHITE, 0.92)).box(from - o, a - o, 0, 0.16, -t - 0.025, -t, { skip: 'Zy' }); from = c }
}
export function buildShell(b: Builder) {
  const seg = b.seg(16, 8)
  // --- wheelhouse walls and roof
  b.sky(0.9)
  b.at(66.5, Y, 0, () => skin(b, FRONT_SPANS.map(s => [Math.max(-5.99, s[0]), Math.min(5.99, s[1]), s[2]] as Span), 0, 0), -PI / 2)
  b.sky(1)
  b.at(0, Y, 6, () => skin(b, SIDE_SPANS.map(([a, c, k]) => [-c, -a, k] as Span).reverse(), 0, 0), PI)
  b.at(0, Y, -6, () => skin(b, SIDE_SPANS, 0, 0))
  // Margin planks close the joint to the deck planking and serve as door sills
  b.use('bridge/teak', TEAK)
  for (const s of [-1, 1]) b.box(60.3, 66.75, Y - 0.06, Y + 0.018, s > 0 ? 5.9 : -6.28, s > 0 ? 6.28 : -5.9, { skip: 'y', turn: true })
  b.box(66.25, 66.75, Y - 0.06, Y + 0.018, -5.9, 5.9, { skip: 'y' })
  // Corner posts hide the joints of the skins; the plinth reaches below the planking
  b.use('paint', WHITE)
  for (const s of [-1, 1]) b.box(66.42, 66.53, Y - 0.05, Y + TOP, s > 0 ? 5.92 : -6.03, s > 0 ? 6.03 : -5.92, { skip: 'yY' })
  const roof = (x0: number, x1: number, z: number, skip: string) => {
    b.use('matte', 0xb9b3a4).face([x0, Y + 3.1, z], [x1 - x0, 0, 0], [0, 0, -2 * z], 1.6)
    b.use('paint', WHITE).box(x0, x1, Y + TOP, Y + 3.1, -z, z, { skip: 'Y' + skip, cut: 1.6 })
    b.use('bridge/teak', TEAK).box(x0 - 0.02, x1 + 0.03, Y + 3.08, Y + 3.13, z - 0.02, z + 0.04, { turn: true }).box(x0 - 0.02, x1 + 0.03, Y + 3.08, Y + 3.13, -z - 0.04, -z + 0.02, { turn: true })
  }
  roof(60.35, 66.3, 6.3, 'yX'); roof(66.3, 71, 7.2, 'y')
  b.use('bridge/teak', TEAK).box(70.98, 71.04, Y + 3.08, Y + 3.13, -7.2, 7.2)
  b.use('paint', WHITE).box(60.35, 66.3, Y + TOP, Y + 2.92, 6, 6.3, { skip: 'YzZ' }).box(60.35, 66.3, Y + TOP, Y + 2.92, -6.3, -6, { skip: 'YzZ' })
  // Rail and ventilators on the roof.
  b.use('paint', 0xe9e6dc)
  for (const s of [-1, 1]) {
    for (let x = 60.7; x <= 70.8; x += 1.68) b.rod([x, Y + 3.1, s * (x > 66.3 ? 7 : 6.1)], [x, Y + 3.95, s * (x > 66.3 ? 7 : 6.1)], 0.018, 5)
    for (const y of [3.5, 3.93]) b.tube([[60.7, Y + y, s * 6.1], [65.74, Y + y, s * 6.1], [67.42, Y + y, s * 7], [70.8, Y + y, s * 7]], 0.016, 5)
    b.at(63.2, Y + 3.1, s * 3.4, () => {
      b.lathe([[0.2, 0], [0.17, 0.06], [0.16, 0.7]], seg)
      b.tube([[0, 0.66, 0], [0, 0.9, 0], [0.1, 1.08, 0], [0.32, 1.14, 0]], t => 0.16 + 0.13 * t * t, seg)
    })
  }
  for (const y of [3.5, 3.93]) b.rod([70.8, Y + y, -7], [70.8, Y + y, 7], 0.016)
  for (let z = -5.6; z <= 5.7; z += 1.4) b.rod([70.8, Y + 3.1, z], [70.8, Y + 3.95, z], 0.018)

  // --- roofed part: ceiling with beams
  b.sky(1)
  b.use('bridge/board', 0xf4f1ea).face([66.5, Y + TOP - 0.01, -7.2], [4.5, 0, 0], [0, 0, 14.4], 0.8, true)
  b.sky(0.6).use('paint', 0xf2efe8)
  for (let z = -6; z <= 6.1; z += 1.5) b.box(66.5, 70.5, Y + TOP - 0.13, Y + TOP, z - 0.05, z + 0.05, { skip: 'YxX', cut: 1 })
  b.box(68.5, 68.62, Y + TOP - 0.17, Y + TOP, -7.1, 7.1, { skip: 'Yz', cut: 1 })
  b.sky(0.7)
  for (const s of [-1, 1]) {
    b.use('brass').at(68.6, Y + TOP - 0.18, s * 3.9, () => b.lathe([[0.085, -0.07], [0.09, -0.02], [0.05, 0]], seg))
    b.use('lamp', 0xb0885c).ball(68.6, Y + TOP - 0.25, s * 3.9, 0.06, 8)
  }
  // --- front bulwark: panels below, nine windows, board above
  const X = FRONT
  b.sky(0.95)
  b.at(X - 0.06, Y, -7, () => panels(b, 14, SILL, 18, 1, 'bridge/board', WHITE, { stile: 0.07 }), -PI / 2)
  b.sky(1).use('bridge/board', WHITE).face([X + 0.06, Y, 7], [0, 0, -14], [0, SILL, 0], 1.6)
  b.sky(1).use('bridge/board', WHITE).box(X - 0.06, X + 0.06, Y + VIEW, Y + TOP, -7, 7, { skip: 'Y', cut: 1 })
  for (let i = 0; i <= 9; i++) {
    const z = -6.75 + i * 1.5
    b.use('paint', WHITE).box(X - 0.07, X + 0.07, Y + SILL, Y + VIEW, z - 0.055, z + 0.055, { skip: 'yY', cut: 0.7 })
    if (i < 9) {
      b.use('bridge/teak', TEAK)
      const a = z + 0.055, c = z + 1.445
      b.box(X - 0.03, X + 0.03, Y + SILL, Y + VIEW, a, a + 0.035, { skip: 'yYz' }).box(X - 0.03, X + 0.03, Y + SILL, Y + VIEW, c - 0.035, c, { skip: 'yYZ' })
      b.box(X - 0.03, X + 0.03, Y + VIEW - 0.045, Y + VIEW, a, c, { skip: 'zZY', turn: true })
      // Lowered sash: only its top rail shows, the view stays open.
      b.box(X - 0.02, X + 0.02, Y + SILL, Y + SILL + 0.07, a, c, { skip: 'zZy', turn: true })
    }
  }
  b.use('bridge/teak', TEAK).box(X - 0.15, X + 0.11, Y + SILL - 0.045, Y + SILL, -7, 7, { turn: true, cut: 1 })
  b.use('paint', WHITE)
  for (const s of [-1, 1]) {
    b.box(X - 0.09, X + 0.09, Y, Y + TOP, s * 7 - 0.09, s * 7 + 0.09, { skip: 'yY' })
    b.at(66.9, Y, s * 7, () => { b.lathe([[0.1, 0], [0.055, 0.08], [0.05, TOP - 0.1], [0.09, TOP]], seg) })
  }
  b.wall(X - 0.06, -14, X - 0.06, 14, Y, Y + TOP)
  // --- open wings: solid bulwark with teak rail
  for (const s of [-1, 1]) {
    const z0 = Math.min(s * 7.09, s * 12.6), z1 = Math.max(s * 7.09, s * 12.6)
    b.sky(0.9).use('bridge/board', WHITE).face([X + 0.05, Y, z1], [0, 0, z0 - z1], [0, 1.2, 0], 1.6)
    b.at(X - 0.05, Y, z0, () => panels(b, z1 - z0, 1.2, 6, 1, 'bridge/board', WHITE, { stile: 0.07 }), -PI / 2)
    b.sky(1).use('bridge/teak', TEAK).box(X - 0.12, X + 0.12, Y + 1.2, Y + 1.26, z0, z1, { turn: true })
    // Outer side of the wing, from the deck rail to the cab.
    b.at(s > 0 ? 69 : 66, Y, s * 14, () => { panels(b, 3, 1.2, 3, 1, 'bridge/board', WHITE, { stile: 0.07 }); b.use('bridge/board', WHITE).face([3, 0, -0.08], [-3, 0, 0], [0, 1.2, 0]) }, s > 0 ? PI : 0)
    b.use('bridge/teak', TEAK).box(66, 69, Y + 1.2, Y + 1.26, s * 14.04 - 0.1, s * 14.04 + 0.1)
    b.solid(66, 69, Y, Y + 1.26, Math.min(s * 13.95, s * 14.2), Math.max(s * 13.95, s * 14.2))
    cab(b, s, seg)
    pelorus(b, s, seg)
  }
}
/** Wing cab: shelter with windows ahead, abeam and aft, sidelight outside, Morse lamp on top. */
function cab(b: Builder, s: number, seg: number) {
  const x0 = 69, x1 = FRONT + 0.1, za = s * 12.6, zb = s * 14.1, H = 2.36
  const post = (x: number, z: number) => b.box(x - 0.05, x + 0.05, Y, Y + H, z - 0.05, z + 0.05, { skip: 'yY' })
  b.sky(0.75).use('paint', WHITE)
  for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [za + s * 0.05, zb - s * 0.05]) post(x, z)
  const wall = (x: number, z: number, w: number, ry: number) => b.at(x, Y, z, () => {
    // Local frame: inside faces +z.
    panels(b, w, 1.02, 2, 1, 'bridge/board', WHITE, { stile: 0.06, depth: 0.018 })
    b.use('bridge/board', WHITE).sky(1).face([w, 0, -0.07], [-w, 0, 0], [0, 1.02, 0]); b.box(0, w, 2.02, H, -0.07, 0.02, { skip: 'yY' })
    b.use('bridge/teak', TEAK).box(-0.02, w + 0.02, 1.0, 1.05, -0.12, 0.07, { turn: true })
    b.use('paint', WHITE).box(w / 2 - 0.03, w / 2 + 0.03, 1.05, 2.02, -0.06, 0.0, { skip: 'yY' })
    b.sky(0.75)
  }, ry)
  wall(x1 - 0.03, s > 0 ? za : zb, 1.5, -PI / 2)
  if (s > 0) { wall(x1, zb - 0.02, x1 - x0, PI); wall(x0 + 0.03, zb, 0.42, PI / 2) } else { wall(x0, zb + 0.02, x1 - x0, 0); wall(x0 + 0.03, zb + 0.42, 0.42, PI / 2) }
  b.sky(1).use('paint', WHITE).box(x0 - 0.1, x1 + 0.12, Y + H, Y + H + 0.08, Math.min(za, zb) - 0.1, Math.max(za, zb) + 0.1)
  b.use('matte', 0xb9b3a4).box(x0 - 0.04, x1 + 0.06, Y + H + 0.08, Y + H + 0.1, Math.min(za, zb) - 0.04, Math.max(za, zb) + 0.04, { skip: 'y' })
  b.solid(x0, x1, Y, Y + H, Math.min(zb, zb + s * 0.2) - 0.06, Math.max(zb, zb + s * 0.2) + 0.06)
  b.sky(0.4).use('brass').at(70, Y + H - 0.1, s * 13.35, () => b.lathe([[0.06, 0], [0.07, 0.05], [0.03, 0.1]], seg))
  b.use('lamp', 0x9a7040).ball(70, Y + H - 0.12, s * 13.35, 0.045, 8)
  // Signalling lamp with shutter on the roof.
  b.sky(1).use('paint', 0x3a3d3f).at(69.9, Y + H + 0.1, s * 13.35, () => {
    b.lathe([[0.12, 0], [0.05, 0.05], [0.04, 0.3]], seg)
    b.tube([[-0.02, 0.32, -0.19], [0, 0.5, -0.2]], 0.018).tube([[-0.02, 0.32, 0.19], [0, 0.5, 0.2]], 0.018).rod([-0.02, 0.32, -0.19], [-0.02, 0.32, 0.19], 0.018)
    b.at(-0.18, 0.5, 0, () => { b.lathe([[0.001, 0], [0.1, 0.02], [0.17, 0.1], [0.17, 0.34], [0.185, 0.35], [0.185, 0.38]], seg); b.use('steel', 0xdfe6ea).disc(0, 0.33, 0, 0.17, seg) }, 0, 0, -PI / 2)
  })
  // Sidelight in its screen: red to port, green to starboard.
  b.use('paint', s < 0 ? 0x7c1a14 : 0x14552f).box(x0 + 0.2, x1 - 0.1, Y + 1.35, Y + 1.75, zb + (s > 0 ? 0 : -0.05), zb + (s > 0 ? 0.05 : 0))
  b.use('lamp', s < 0 ? 0xff1c0c : 0x18ff70).ball(x0 + 0.75, Y + 1.53, zb + s * 0.1, 0.07, 8, 1.3)
}
/** Azimuth stand on the wing. */
function pelorus(b: Builder, s: number, seg: number) {
  b.sky(1).at(69.4, Y, s * 10, () => {
    b.use('bridge/teak', TEAK).lathe([[0.2, 0], [0.2, 0.06], [0.13, 0.12], [0.1, 0.9], [0.15, 0.96]], seg)
    b.use('brass').lathe([[0.15, 0.96], [0.17, 1.0], [0.17, 1.05], [0.15, 1.06], [0.001, 1.06]], seg)
    b.rod([0, 1.06, 0], [0, 1.16, 0], 0.012).box(-0.14, 0.14, 1.14, 1.16, -0.012, 0.012).box(0.12, 0.14, 1.14, 1.27, -0.02, 0.02).box(-0.14, -0.125, 1.14, 1.25, -0.02, 0.02)
  })
  b.solid(69.22, 69.58, Y, Y + 1.1, s * 10 - 0.18, s * 10 + 0.18)
}
