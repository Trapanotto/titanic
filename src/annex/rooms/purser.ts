/** Enquiry office and purser's bureau on C deck, forward entrance of the first class. */
import type { Builder } from '../../core/kit.ts'
import { arch, bergere, contact, hash, mould, mul, palm, panel, rect, tableLamp } from '../../world/furniture.ts'
import { exit, station, type Plan } from '../room.ts'
import * as P from '../props.ts'
import { by, clock, door, fitting, HP, line, MAHOGANY, notice, OAK, on, Papers, PI, plate, RAIL, base, settle, SKIRT, WALNUT, wainscot } from '../salon.ts'

const X = 3.81, Z = 3.2, H = 2.74, size: Plan['size'] = [-X, X, H, -Z, Z]
/** Counter: middle in x, ends in z; partition between bureau and sorting room. */
const CX = -0.3, CZ0 = -Z, CZ1 = 1.67, PZ = 1.06, W = 0xf6efdf
const BAYS = 4, BW = (CZ1 - CZ0) / BAYS
const bay = (i: number) => CZ0 + (i + 0.5) * BW

/** Oak counter with brass grille, seen from the public side; frame: +z towards the public, x along. */
function counter(b: Builder) {
  const t = b.q.tier, L = CZ1 - CZ0, h = 1.06
  b.use('furn/oak', OAK).box(-L / 2, L / 2, 0, h, -0.33, 0.33, { skip: 'yY', turn: true })
  for (const s of [1, -1]) b.at(0, 0, 0, () => b.at(0, 0, 0.33, () => {
    b.use('furn/oak')
    for (let i = 0; i < BAYS; i++) { const u = (i - 1.5) * BW; panel(b, u - BW / 2 + 0.09, u + BW / 2 - 0.09, 0.24, 0.9, OAK, 0.06, 0.024); if (t > 1) panel(b, u - BW / 2 + 0.2, u + BW / 2 - 0.2, 0.35, 0.79, mul(OAK, 0.9), 0.03, 0.012) }
    line(b, -L / 2, L / 2, 0, SKIRT, WALNUT); line(b, -L / 2, L / 2, 0.97, RAIL, OAK)
  }), s > 0 ? 0 : PI)
  b.use('furn/oak', WALNUT).box(-L / 2, L / 2 + 0.02, h, h + 0.045, -0.41, 0.41)
  b.use('furn/marble').box(-L / 2, L / 2, h + 0.045, h + 0.06, -0.37, 0.37, { skip: 'y' })
  // Posts, transom and fanlights up to the ceiling.
  const y0 = h + 0.06, y1 = 2.06
  b.use('furn/oak', WALNUT)
  for (let i = 0; i <= BAYS; i++) { const u = -L / 2 + i * BW; b.box(u - 0.055, u + 0.055, y0, H, -0.07, 0.07, { skip: 'yY', turn: true }); if (t) for (const s of [1, -1]) b.box(u - 0.03, u + 0.03, y0 + 0.1, y1 - 0.06, s > 0 ? 0.07 : -0.085, s > 0 ? 0.085 : -0.07, { skip: s > 0 ? 'z' : 'Z', cut: 1 }) }
  b.box(-L / 2, L / 2, y1, y1 + 0.1, -0.09, 0.09); b.box(-L / 2, L / 2, H - 0.12, H, -0.1, 0.1, { skip: 'Y' })
  const grille = b.proto(() => {
    const w = BW - 0.11, n = by(b, 8, 12, 14, 16), o = 0.2, sp = y0 + 0.3, r = 0.2, seg = by(b, 3, 4, 5, 7)
    b.use('brass', 0xffe0a0)
    for (let i = 0; i <= n; i++) { const u = -w / 2 + (i * w) / n, low = Math.abs(u) < o ? sp + Math.sqrt(Math.max(0, 1 - (u / o) ** 2)) * r : y0; b.rod([u, low, 0], [u, y1, 0], 0.0062, seg) }
    mould(b, arch(o * 2 + 0.03, y0, sp, r + 0.015, by(b, 6, 10, 14, 20)), [[0, -0.014, 0.8], [-0.012, 0.014, 1.1], [0.012, 0.014, 1.1], [0.012, -0.014, 0.8]])
    for (const y of [y0 + 0.02, y0 + 0.62, y1 - 0.05]) { if (y < y0 + 0.5) { b.box(-w / 2, -o, y - 0.012, y + 0.012, -0.012, 0.012, { cut: 2 }); b.box(o, w / 2, y - 0.012, y + 0.012, -0.012, 0.012, { cut: 2 }) } else b.box(-w / 2, w / 2, y - 0.012, y + 0.012, -0.012, 0.012, { cut: 2 }) }
    if (t) for (let i = 0; i < n; i++) { const u = -w / 2 + ((i + 0.5) * w) / n, y = y0 + 0.77; b.tube(Array.from({ length: 8 }, (_, k) => [u + Math.cos(k * 0.785) * w / n * 0.44, y + Math.sin(k * 0.785) * 0.075, 0] as const), 0.004, 3, true) }
    if (t > 1) for (let i = 0; i <= n; i++) b.ball(-w / 2 + (i * w) / n, y0 + 0.62, 0, 0.013, 6)
    // Fanlight of leaded amber glass.
    b.use('salon/pane', 0xffd9a0).face([-w / 2, y1 + 0.1, 0.002], [w, 0, 0], [0, H - 0.22 - y1, 0], 3); b.face([w / 2, y1 + 0.1, -0.002], [-w, 0, 0], [0, H - 0.22 - y1, 0], 3)
  })
  for (let i = 0; i < BAYS; i++) b.stamp(grille, (i - 1.5) * BW, 0, 0)
  // Things on the counter: bell, ink, forms, tickets.
  const y = h + 0.061
  b.use('matte', 0xf2e8ce); for (let i = 0; i < 5; i++) b.at(-1.9 + i * 0.95 + 0.25 * hash(i), y + 0.002, 0.24, () => b.box(-0.09, 0.09, 0, 0.012 * (1 + (i % 3)), -0.065, 0.065, { skip: 'y', cut: 2 }), (hash(i + 3) - 0.5) * 0.6)
  const k = by(b, 6, 10, 16, 22)
  b.use('gloss', 0x1a2030).at(-0.95, y, 0.2, () => b.lathe([[0.05, 0], [0.05, 0.02], [0.03, 0.05], [0.018, 0.055], [0.001, 0.05]], k))
  b.use('furn/gilt').at(1.5, y, 0.24, () => b.lathe([[0.055, 0], [0.055, 0.015], [0.05, 0.03], [0.03, 0.055], [0.008, 0.065], [0.008, 0.08], [0.001, 0.083]], k))
}
/** Upright safe of the White Star Line; back at z = 0. */
function safe(b: Builder, w: number, h: number) {
  const k = by(b, 8, 14, 20, 28), G = 0x31473a
  b.use('paint', G).box(-w / 2, w / 2, 0.1, h, 0, 0.62, { skip: 'z' }); b.tint(mul(G, 0.5)).box(-w / 2 + 0.03, w / 2 - 0.03, 0, 0.1, 0.02, 0.58, { skip: 'zyY' })
  b.at(0, 0, 0.62, () => {
    b.use('paint'); panel(b, -w / 2 + 0.05, w / 2 - 0.05, 0.16, h - 0.06, mul(G, 1.25), 0.05, 0.025); panel(b, -w / 2 + 0.14, w / 2 - 0.14, 0.27, h - 0.17, mul(G, 1.1), 0.02, 0.01)
    b.use('furn/gilt'); mould(b, rect(-w / 2 + 0.11, w / 2 - 0.11, 0.23, h - 0.13), [[0, 0.002, 0.9], [0.008, 0.003, 1]], 0xffffff)
    b.at(0.06, h * 0.55, 0, () => { b.use('brass').at(0, 0, 0, () => b.lathe([[0.075, 0], [0.07, 0.02], [0.03, 0.03], [0.02, 0.07], [0.001, 0.072]], k), 0, HP); for (let i = 0; i < 3; i++) b.at(0, 0, 0.06, () => b.rod([-0.13, 0, 0], [0.13, 0, 0], 0.011, 5), 0, 0, (i * PI) / 3) })
    b.use('brass').at(-0.2, h * 0.55, 0, () => b.lathe([[0.045, 0], [0.04, 0.018], [0.02, 0.03], [0.001, 0.031]], k), 0, HP)
    for (const y of [0.35, h - 0.3]) b.box(-w / 2 - 0.012, -w / 2 + 0.03, y - 0.09, y + 0.09, -0.02, 0.03, { cut: 2 })
  })
  b.solid(-w / 2, w / 2, 0, h, 0, 0.66); contact(b, 0, 0.3, w / 2 + 0.07, 0.4, 0.95)
}
/** Pigeon holes full of letters over drawers; back at z = 0. */
function pigeon(b: Builder, w: number) {
  const t = b.q.tier, c = Math.round(w / 0.21), rows = 7, y0 = 0.92, y1 = 2.24, s = (y1 - y0) / rows, p = w / c
  b.use('furn/oak', WALNUT).box(-w / 2, w / 2, 0.04, 0.86, 0, 0.42, { skip: 'yz', turn: true }); b.box(-w / 2 - 0.02, w / 2 + 0.02, 0.86, 0.9, 0, 0.47, { skip: 'z' })
  b.tint(mul(WALNUT, 0.55)).face([-w / 2, y0, 0.02], [w, 0, 0], [0, y1 - y0, 0]); b.use('furn/oak', OAK)
  for (let j = 0; j <= rows; j++) b.box(-w / 2, w / 2, y0 + j * s - 0.007, y0 + j * s + 0.007, 0.02, 0.3, { skip: 'z', cut: 1 })
  for (let i = 0; i <= c; i++) { const u = -w / 2 + i * p; b.box(u - (i % c ? 0.006 : 0.025), u + (i % c ? 0.006 : 0.025), y0, y1, 0.02, 0.3, { skip: 'zyY', cut: 2 }) }
  b.tint(WALNUT).box(-w / 2 - 0.05, w / 2 + 0.05, y1, y1 + 0.06, 0, 0.35, { skip: 'z' })
  for (let j = 0; j < rows; j++) for (let i = 0; i < c; i++) {
    const q = hash(i * 7 + j * 13), u = -w / 2 + (i + 0.5) * p, y = y0 + j * s + 0.007; if (q < 0.15) continue
    b.use('matte', [0xf0e4c6, 0xe4d2a8, 0xd9dcd4, 0xf6efdc][(i + j * 3) % 4])
    b.box(u - p * 0.38, u + p * 0.34, y, y + 0.02 + q * 0.09, 0.05, 0.25, { skip: 'yz', cut: 2 })
    if (t && q > 0.5) b.at(u, y + 0.03 + q * 0.09, 0.16, () => b.box(-p * 0.36, p * 0.36, 0, 0.006, -0.09, 0.1, { skip: 'z', cut: 2 }), (q - 0.7) * 0.9)
    if (t > 1) { b.use('furn/gilt').face([u - 0.035, y0 + (j + 1) * s - 0.032, 0.301], [0.07, 0, 0], [0, 0.02, 0], 2) }
  }
  b.at(0, 0, 0.42, () => { const n = Math.round(w / 0.5); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const u = -w / 2 + ((i + 0.5) * w) / n; b.use('furn/oak'); panel(b, u - w / n / 2 + 0.02, u + w / n / 2 - 0.02, 0.1 + j * 0.25, 0.32 + j * 0.25, WALNUT, 0.02, 0.014); b.use('brass').ball(u, 0.21 + j * 0.25, 0.02, 0.016, by(b, 4, 6, 8, 10)) } })
  b.solid(-w / 2, w / 2, 0, 2.2, 0, 0.47); contact(b, 0, 0.22, w / 2 + 0.05, 0.3, 0.9)
}
function desk(b: Builder) {
  b.use('furn/oak', MAHOGANY)
  for (const s of [-1, 1]) { b.box(s * 0.62 - 0.24, s * 0.62 + 0.24, 0.05, 0.74, -0.36, 0.36, { skip: 'yY', turn: true }); for (const f of [1, -1]) b.at(0, 0, 0, () => b.at(s * f * 0.62, 0, 0.36, () => { for (let j = 0; j < 3; j++) { b.use('furn/oak'); panel(b, -0.2, 0.2, 0.1 + j * 0.21, 0.28 + j * 0.21, MAHOGANY, 0.022, 0.014); b.use('brass').box(-0.05, 0.05, 0.18 + j * 0.21, 0.2 + j * 0.21, 0, 0.022, { cut: 2 }) } }), f > 0 ? 0 : PI); b.use('furn/oak', MAHOGANY) }
  b.box(-0.9, 0.9, 0.74, 0.79, -0.42, 0.42); b.use('dining/leather', 0x24503c).box(-0.78, 0.78, 0.79, 0.793, -0.33, 0.33, { skip: 'y' })
  // Ledger, forms, ink, lamp, cash box.
  b.use('dining/leather', 0x6a2420).box(-0.3, 0.3, 0.793, 0.81, -0.12, 0.26, { skip: 'y', cut: 2 }); b.use('matte', 0xf4ead2); for (const s of [-1, 1]) b.at(s * 0.145, 0.835, 0.07, () => b.box(-0.135, 0.135, -0.022, 0, -0.175, 0.175, { cut: 2 }), 0, 0, -s * 0.09)
  b.tint(0x8a8070); if (b.q.tier) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.at(s * 0.145, 0.8365, 0.07, () => b.face([-0.11, 0, -0.13 + i * 0.033], [0.2 - 0.05 * hash(i), 0, 0], [0, 0, -0.005], 2), 0, 0, -s * 0.09)
  b.use('gloss', 0x151a24).at(0.42, 0.793, -0.16, () => b.lathe([[0.045, 0], [0.045, 0.03], [0.02, 0.05], [0.001, 0.045]], by(b, 6, 9, 14, 18)))
  b.use('iron', 0x7c8a80).box(0.45, 0.72, 0.793, 0.9, 0, 0.22, { skip: 'y', cut: 2 }); b.use('brass').ball(0.585, 0.91, 0.11, 0.018, 7)
  b.at(-0.6, 0, -0.12, () => tableLamp(b, 0.793, 0x9fc890, 1.05)); b.lamp(-0.55, 1.2, 0.05, 0.75, 0xffd69a, 2.8)
  b.solid(-0.9, 0.9, 0, 0.8, -0.42, 0.42); contact(b, 0, 0, 0.95, 0.5, 0.9)
}
let sent = -1

export default station('purser', {
  size, mood: 'salon',
  people: [
    { kind: 'steward', x: 0.42, y: 0, z: bay(1) + 0.1, yaw: PI, pose: 'stand', seed: 311 },
    { kind: 'gentleman', x: -1.15, y: 0, z: bay(3) + 0.15, yaw: 0, pose: 'stand', seed: 312, dress: 'day' },
    { kind: 'lady', x: -2.55, y: 0, z: 1.55, yaw: 1.2, pose: 'stand', seed: 313, dress: 'day' },
    { kind: 'officer', x: 3.15, y: 0, z: -2.5, yaw: PI, pose: 'stand', seed: 315 },
  ],
  *build(b, ctx) {
    sent = -1
    const t = b.q.tier, px = new Papers(b, 4, 4), cream = { mat: 'salon/white', tint: W, lowMat: 'furn/oak', low: OAK, field: 0xfffaf0 }
    b.cutDefault = by(b, 1.7, 1.1, 0.75, 0.55)
    base(b, size, 'hall/carpet', 0xffffff, 'carpet')
    b.use('hall/lino', 0xe6dccb).face([CX + 0.3, 0.003, Z], [X - CX - 0.3, 0, 0], [0, 0, -2 * Z])
    // ---- walls: panelled white and oak in public, all oak behind the counter ----
    on(b, size, 'x', 0, () => { wainscot(b, -Z, Z, H, { ...cream, pitch: 1, gaps: [[-0.72, 0.72, 0, 2.14]] }); door(b, 1.44, 2.14, { glass: 0xffdca8 }) })
    const oak = { mat: 'furn/oak', tint: 0xcdb89e, low: OAK, pitch: 0.95 }
    for (const k of ['z', 'Z'] as const) on(b, size, k, 0, () => { const f = k === 'z' ? 1 : -1, c = f * CX; for (const [a, e, o] of [[-X, c, f > 0 ? cream : oak], [c, X, f > 0 ? oak : cream]] as const) wainscot(b, a, e, H, o) })
    on(b, size, 'X', 0, () => wainscot(b, -Z, Z, H, oak))
    yield
    // Partition with an open passage between bureau and sorting room.
    for (const [a, e] of [[CX + 0.07, 1.25], [2.35, X]]) { for (const s of [1, -1]) b.at((a + e) / 2, 0, PZ + s * 0.05, () => wainscot(b, -(e - a) / 2, (e - a) / 2, H, oak), s > 0 ? 0 : PI); b.wall(a, PZ, e, PZ, 0, H); b.solid(a, e, 0, H, PZ - 0.05, PZ + 0.05) }
    b.use('furn/oak', WALNUT); for (const u of [1.25, 2.35]) b.box(u - 0.05, u + 0.05, 0, 2.16, PZ - 0.1, PZ + 0.1, { skip: 'yY', turn: true }); b.box(1.2, 2.4, 2.1, 2.2, PZ - 0.1, PZ + 0.1); b.box(1.25, 2.35, 2.2, H, PZ - 0.05, PZ + 0.05, { skip: 'yYxX' })
    // ---- counter ----
    b.at(CX, 0, (CZ0 + CZ1) / 2, () => counter(b), -HP); b.solid(CX - 0.4, CX + 0.4, 0, H, CZ0, CZ1); contact(b, CX, (CZ0 + CZ1) / 2, 0.45, (CZ1 - CZ0) / 2, 0.9)
    // Staff door beside it.
    b.at(CX, 0, (CZ1 + Z) / 2, () => { const w = Z - CZ1; for (const s of [1, -1]) b.at(0, 0, 0, () => b.at(0, 0, 0.04, () => { b.use('furn/oak', OAK).face([-w / 2, 2.1, 0], [w, 0, 0], [0, H - 2.1, 0]); b.face([-w / 2, 0, 0], [w / 2 - 0.46, 0, 0], [0, 2.1, 0]); b.face([0.46, 0, 0], [w / 2 - 0.46, 0, 0], [0, 2.1, 0]); door(b, 0.92, 2.08, { wood: WALNUT, glass: s > 0 ? 0xffdca8 : 0xe8c890 }) }), s > 0 ? 0 : PI) }, -HP); b.wall(CX, CZ1, CX, Z, 0, H)
    yield
    // ---- pneumatic tube ----
    const tz = -1.07, y0 = 1.12
    b.at(CX + 0.02, 0, tz, () => {
      const k = by(b, 7, 11, 16, 24)
      b.use('furn/oak', WALNUT).box(-0.16, 0.18, y0, y0 + 0.05, -0.2, 0.2, { skip: 'y', cut: 1 })
      for (const s of [-1, 1]) {
        b.use('brass', 0xffdf9c).at(-0.15, 0, s * 0.1, () => {
          b.lathe([[0.062, y0 + 0.05], [0.066, y0 + 0.07], [0.05, y0 + 0.09], [0.05, y0 + 0.16]], k)
          b.tube([[0, y0 + 0.44, 0], [0, 2.5, 0], [0.03, 2.58, 0], [0.12, 2.62, 0], [4, 2.62, 0]], 0.046, by(b, 5, 8, 12, 16))
          for (const y of [y0 + 0.46, 1.95, 2.42]) b.at(0, y, 0, () => b.lathe([[0.05, 0], [0.058, 0.005], [0.058, 0.03], [0.05, 0.035]], k))
        })
        b.use('glass', 0xe8f4f4).at(-0.15, 0, s * 0.1, () => b.lathe([[0.046, y0 + 0.16], [0.046, y0 + 0.44]], k))
      }
      b.use('furn/gilt').at(-0.19, y0 + 0.62, 0, () => b.box(-0.01, 0.01, -0.07, 0.07, -0.14, 0.14, { cut: 2 }))
    })
    const carrier = () => { const k = by(b, 6, 9, 12, 16); b.use('dining/leather', 0x5a2c1c).cyl(0, 0, 0, 0.034, 0.034, 0.16, k); b.use('brass'); for (const y of [0, 0.145]) b.cyl(0, y, 0, 0.038, 0.038, 0.02, k) }
    b.part('carrier', CX - 0.13, y0 + 0.17, tz + 0.1, carrier)
    b.at(CX - 0.1, 0, tz, () => px.put(0, y0 + 0.62, 0.124, 0.26, 0.13, plate('MARCONI', '#7c2018')), -HP)
    b.interact({ id: 'tube', x: CX - 0.4, y: 1.2, z: tz, r: 1.7, label: 'Telegramm per Rohrpost aufgeben', on: () => { if (sent >= 0) return; sent = 0; ctx.sound.play('valve', { x: b.origin[0] + CX, y: b.origin[1] + 1.4, z: tz, volume: 0.8 }); void ctx.ui.say('', 'Die Kapsel ist unterwegs zum Funkraum auf dem Bootsdeck. Dort geht das Telegramm in den Äther.') } })
    b.interact({ id: 'bell', x: CX - 0.25, y: 1.1, z: (CZ0 + CZ1) / 2 + 1.5, r: 1.4, label: 'Tischglocke läuten', on: () => ctx.sound.play('chime', { x: b.origin[0] + CX, y: b.origin[1] + 1.2, z: 0.7, volume: 0.6 }) })
    // ---- signs ----
    b.at(CX - 0.1, 0, 0, () => { px.put(bay(2), 2.11, 0.002, 1, 0.13, plate('ENQUIRY OFFICE')); px.put(bay(0), 2.11, 0.002, 0.72, 0.11, plate('TELEGRAMS')); px.put(bay(3), 2.11, 0.002, 0.72, 0.11, plate('TICKETS')); px.put((CZ1 + Z) / 2, 2.28, 0.04, 0.7, 0.13, plate('PRIVATE')) }, -HP)
    b.at(1.8, 2.15, PZ + 0.101, () => px.put(0, 0, 0.002, 0.7, 0.09, plate("PURSER'S OFFICE", '#3a2414')))
    yield
    // ---- public side ----
    on(b, size, 'Z', -2.2, () => {
      b.use('furn/oak', WALNUT).box(-0.85, 0.85, 1.02, 2.14, 0, 0.05, { skip: 'z' }); b.use('matte', 0x29503a).face([-0.78, 1.09, 0.052], [1.56, 0, 0], [0, 0.98, 0])
      b.at(0, 0, 0.05, () => { b.use('furn/oak'); mould(b, rect(-0.85, 0.85, 1.02, 2.14), [[0, 0, 0.8], [0.01, 0.03, 1.1], [0.06, 0.02, 0.9], [0.07, 0, 0.6]], WALNUT) })
      px.put(-0.49, 1.56, 0.06, 0.44, 0.6, notice([[30, 'R.M.S. TITANIC', '#8b2a1d'], [20, '-'], [26, 'TURKISH AND'], [26, 'SWIMMING BATHS'], [-24, 'Tickets at this office'], [20, '-'], [-22, 'Turkish Bath  4/-'], [-22, 'Swimming Bath  1/-']]))
      px.put(0, 1.56, 0.06, 0.44, 0.6, notice([[34, 'DECK CHAIRS', '#1d3a5a'], [20, '-'], [-26, 'may be hired for'], [-26, 'the voyage at'], [-26, 'four shillings each'], [20, '-'], [22, 'APPLY TO THE PURSER']], '#dfe3d4'))
      px.put(0.49, 1.56, 0.06, 0.44, 0.6, notice([[36, 'MARCONIGRAMS', '#8b2a1d'], [20, '-'], [-25, 'Telegrams are accepted'], [-25, 'for all ships and'], [-25, 'stations in range.'], [20, '-'], [-24, 'Ten words 12/6'], [-24, 'each word after 9d.']], '#efe0b4'))
      b.at(0, 2.02, 0.06, () => px.put(0, 0, 0, 0.9, 0.11, plate('WHITE STAR LINE', '#8b1d18')))
    })
    b.at(-2.2, 0, 2.72, () => { bergere(b, 1.5, 0x7c3438, 0xffffff, false); b.solid(-0.36, 0.36, 0, 0.9, -0.8, 0.8) }, HP); b.solid(-3, -1.4, 0, 0.9, 2.35, Z)
    on(b, size, 'z', -2.25, () => {
      b.at(0, 0, 0.36, () => P.table(b, 1.4, 0.62, { top: MAHOGANY })); b.use('dining/leather', 0x2a5440).box(-0.58, 0.58, 0.75, 0.753, 0.12, 0.6, { skip: 'y' })
      b.at(-0.5, 0, 0.3, () => tableLamp(b, 0.753, 0xffc890, 0.95)); b.lamp(-0.45, 1.15, 0.5, 0.7, 0xffc080, 2.8)
      b.use('matte', 0xf4ead0); for (let i = 0; i < 4; i++) b.at(-0.05 + i * 0.15, 0.756 + i * 0.002, 0.36, () => b.face([-0.08, 0, 0.11], [0.16, 0, 0], [0, 0, -0.22], 2), (hash(i) - 0.5) * 0.9)
      // Map of the crossing above.
      b.use('furn/oak', WALNUT).box(-0.68, 0.68, 1.22, 2.1, 0, 0.03, { skip: 'z' })
      px.put(0, 1.66, 0.034, 1.26, 0.78, (a, w, h) => {
        a.fillStyle = '#a9bcb6'; a.fillRect(0, 0, w, h); a.strokeStyle = '#8aa09a'; a.lineWidth = 0.7; for (let i = 1; i < 9; i++) { a.beginPath(); a.moveTo(i * 45, 0); a.lineTo(i * 45, h); a.moveTo(0, i * 30); a.lineTo(w, i * 30); a.stroke() }
        a.fillStyle = '#cdb47c'; for (const l of [[0, 0, 120, 0, 150, 40, 96, 84, 122, 100, 70, 142, 30, 190, 0, 210], [300, 40, 322, 30, 340, 62, 322, 82, 306, 72], [400, 20, 352, 34, 366, 96, 332, 120, 352, 158, 320, 166, 326, 248, 400, 248]]) { a.beginPath(); for (let i = 0; i < l.length; i += 2) a.lineTo(l[i], l[i + 1]); a.fill() }
        a.strokeStyle = '#8b2a1d'; a.lineWidth = 2.5; a.beginPath(); a.moveTo(312, 82); a.quadraticCurveTo(200, 92, 148, 150); a.lineTo(58, 152); a.stroke(); a.fillStyle = '#3a2c20'; a.font = 'bold 15px Georgia'; a.fillText('NORTH ATLANTIC', 222, 200); a.font = 'italic 12px Georgia'; a.fillText('New York', 84, 168); a.fillText('Queenstown', 290, 60)
      })
    })
    b.at(-2.25, 0, -Z + 0.95, () => { bergere(b, 0.5, 0x2f5a4a, 0xffffff, false); b.solid(-0.3, 0.3, 0, 0.9, -0.3, 0.3) }, HP)
    b.at(-3.35, 0, -Z + 0.45, () => palm(b, 1.25, 4)); b.solid(-3.6, -3.1, 0, 1.2, -Z, -Z + 0.7)
    b.at(-3.35, 0, Z - 0.45, () => palm(b, 1.2, 7)); b.solid(-3.6, -3.1, 0, 1.2, Z - 0.7, Z)
    yield
    // ---- bureau ----
    b.at(2.55, 0, -1.3, () => desk(b), -HP); b.solid(2.1, 3, 0, 0.8, -2.25, -0.4)
    b.at(3.3, 0, -1.3, () => { bergere(b, 0.5, 0x5a2c24, 0xffffff, false); b.solid(-0.3, 0.3, 0, 0.9, -0.3, 0.3) }, PI)
    on(b, size, 'z', 1.05, () => safe(b, 0.95, 1.62)); on(b, size, 'z', 2.1, () => safe(b, 0.72, 1.15))
        on(b, size, 'X', -0.1, () => clock(b, 0, 2.02, 0.15, WALNUT), 0.02)
    // Keys of the cabins beside the counter.
    b.at(0.6, 0, PZ - 0.055, () => {
      b.use('furn/oak', WALNUT).box(-0.5, 0.5, 1.12, 2.1, 0, 0.025, { skip: 'z' }); b.use('matte', 0x294837).face([-0.46, 1.16, 0.027], [0.92, 0, 0], [0, 0.9, 0])
      b.use('brass'); for (let j = 0; j < 5; j++) for (let i = 0; i < by(b, 6, 9, 11, 11); i++) { const u = -0.41 + (i * 0.82) / (by(b, 6, 9, 11, 11) - 1), y = 1.3 + j * 0.17; if (hash(i * 5 + j * 11) > 0.85) continue; b.rod([u, y, 0.027], [u, y, 0.055], 0.004, 3); b.box(u - 0.006, u + 0.006, y - 0.075, y, 0.04, 0.046, { cut: 2 }); b.box(u - 0.016, u + 0.016, y - 0.02, y + 0.01, 0.04, 0.046, { cut: 2 }) }
    }, PI)
    // ---- sorting room ----
    on(b, size, 'X', (PZ + Z) / 2 + 0.02, () => pigeon(b, Z - PZ - 0.25))
    on(b, size, 'Z', 1.7, () => P.shelves(b, 1.7, { h: 2.1, d: 0.3, tint: OAK, rows: 6, fill: P.FILL.books(b) }))
    b.at(0.52, 0, 2.5, () => { P.sack(b, 0, 0, 0, 3, 0xc4b48e, 0.9); P.sack(b, 0.05, 0, 0.42, 5, 0xbfa984, 0.85) }); b.solid(0.25, 0.85, 0, 0.7, 2.2, Z)
    yield
    // ---- ceiling ----
    b.use('salon/white', W)
    for (const u of [-2.2, 2.05]) b.box(u - 0.08, u + 0.08, H - 0.1, H, -Z, Z, { skip: 'Y' })
    for (const [x, z, k] of [[-3, 0, 1], [-1.3, -1.7, 1.05], [-1.3, 1.5, 1.05], [1.1, -1, 1.25], [3, -1.1, 0.9], [1.2, 2.15, 0.95], [2.9, 2.1, 0.8]]) fitting(b, x, H, z, 0.14, k, 0xffe2c4, 5.5)
    if (t > 1) for (const z of [-2.9, 2.9]) b.lamp(-3.4, 1.4, z, 0.25, 0xffd0a0, 2)
    px.done()
    exit(b, ctx, 'purser', -X, 0)
    b.spot('purser', -3.15, 0, 0.25, 0, -0.04)
    b.spot('purser/Auskunftsschalter', -2.0, 0, bay(1.5), 0, -0.05)
    b.spot('purser/Rohrpost', -1.6, 0, tz + 0.15, -0.1, -0.02)
    b.spot('purser/Brieffächer', 1.75, 0, 2.12, 0, -0.1)
    b.spot('purser/Zahlmeisterbüro', 1.8, 0, 1.75, -HP, -0.1)
    b.spot('purser/Schreibtisch des Zahlmeisters', 1.15, 0, -1.25, 0, -0.24)
    yield* settle(b, size)
  },
  update(dt, _ctx, b) {
    if (sent < 0) return
    sent += dt
    const c = b.parts.carrier; if (!c) return
    const y = sent < 1.1 ? sent * sent * 1.25 : 9
    c.visible = y < 1.2 || sent > 7
    c.position.y = b.origin[1] + 1.29 + (sent > 7 ? Math.max(0, 8 - sent) * 0.27 : y)
    if (sent > 8) { sent = -1; c.position.y = b.origin[1] + 1.29 }
  },
})
