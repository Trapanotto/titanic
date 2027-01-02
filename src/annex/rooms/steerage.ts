/** Third-class cabins on G deck forward: six open rooms of different kinds around a short corridor. */
import type { Builder, Proto } from '../../core/kit.ts'
import { Faces } from '../../world/bridgeKit.ts'
import { contact, finish, mul } from '../../world/furniture.ts'
import '../mats.ts'
import * as P from '../props.ts'
import { exit, shell, station } from '../room.ts'
import { lifebelts, partition, pegs, plate, radiator, record } from './berths.ts'

const PI = Math.PI, HP = PI / 2
/** Half length, half width, height, half width of the corridor, partitions between the cabins. */
const X = 5.7, Z = 4.3, H = 2.5, C = 0.78, WX = [-5.7, -1.9, 1.9, 5.7]
const k4 = (b: Builder, a: number, c: number, d: number, e: number) => [a, c, d, e][b.q.tier]
const SEA = { day: 0xcfe4f4, dusk: 0xf0a878, night: 0x0b1526 }
let faces: Faces, sea = SEA.dusk

/** Iron berths one above the other along a side wall of the cabin. Cabin frame: x across, z = 0 at the corridor, d = depth. */
type Put = (wall: 'l' | 'r' | 'b', t: number, fn: () => void) => void
function basin(b: Builder, mirror = true) {
  const n = k4(b, 9, 14, 22, 30)
  P.washstand(b, 0xb08458, mirror)
  // Bowl turned upwards, soap, water bottle, towel
  b.use('gloss', 0xf6f6f0).at(0, 0.832, 0.24, () => b.lathe([[0.195, 0], [0.192, 0.026], [0.178, 0.026], [0.155, 0.01], [0.09, 0.003], [0.001, 0.002]], n, 1, 0.86)); b.use('matte', 0x1d1f1c).disc(0, 0.8352, 0.24, 0.014, 8)
  b.use('matte', 0xe6d8a8).box(-0.29, -0.23, 0.83, 0.852, 0.3, 0.345, { skip: 'y', cut: 1 })
  b.use('furn/oak', 0xb08458).box(-0.26, 0.26, 0.985, 1.0, 0, 0.11, { skip: 'z', cut: 1 }); b.use('glass', 0xffffff); for (const x of [-0.17, 0.17]) b.at(x, 1.0, 0.055, () => b.lathe([[0.028, 0], [0.033, 0.085]], n >> 1))
  b.use('brass').rod([0.34, 0.74, 0.08], [0.34, 0.74, 0.4], 0.008, 5); b.use('hall/linen', 0xf0eee6).box(0.335, 0.35, 0.34, 0.75, 0.1, 0.38, { cut: 1 }); b.tint(0x9c3a34).box(0.334, 0.351, 0.4, 0.42, 0.099, 0.381, { cut: 1 })
}
/** Bundle tied up in a shawl. */
function bundle(b: Builder, x: number, y: number, z: number, hue: number, s = 1) {
  const n = k4(b, 7, 10, 16, 22)
  b.at(x, y, z, () => { b.use('bridge/cloth', hue).lathe([[0.001, 0], [0.16, 0.005], [0.23, 0.09], [0.21, 0.2], [0.1, 0.28], [0.03, 0.31], [0.001, 0.31]], n, 1, 0.8); for (const a of [0.4, 2, 3.6, 5.1]) b.tube([[0, 0.3, 0], [Math.cos(a) * 0.07, 0.36, Math.sin(a) * 0.07], [Math.cos(a) * 0.12, 0.33, Math.sin(a) * 0.12]], t => 0.022 * (1 - t * 0.7), 5) }, hue, 0, 0, s)
}
/** Wicker hamper or wooden box with rope. */
function hamper(b: Builder, x: number, y: number, z: number, yaw: number, w = 0.7, h = 0.4) {
  const t = b.q.tier
  b.at(x, y, z, () => {
    b.use('matte', 0xa98250).box(-w / 2, w / 2, 0, h, -0.24, 0.24, { skip: 'y', cut: 1 })
    if (t) for (let i = 0; i < 7; i++) b.tint(i % 2 ? 0xc29a62 : 0x8c6a3e).box(-w / 2 - 0.006, w / 2 + 0.006, (i * h) / 7 + 0.006, ((i + 1) * h) / 7 - 0.006, -0.246, 0.246, { skip: 'yY', cut: 1 })
    b.use('matte', 0xcbb27c).box(-w / 2 - 0.012, w / 2 + 0.012, h - 0.05, h + 0.015, -0.252, 0.252, { skip: 'y', cut: 1 }); for (const q of [-0.22, 0.22]) b.tint(0x5a4228).box(q - 0.018, q + 0.018, 0, h + 0.022, -0.258, 0.258, { skip: 'y', cut: 1 })
    b.solid(-w / 2, w / 2, 0, h, -0.25, 0.25); if (y < 0.01) contact(b, 0, 0, w / 2 + 0.06, 0.31)
  }, yaw)
  return h + 0.022
}
const suitcase = (b: Builder, x: number, y: number, z: number, yaw: number, hue: number, lying = true) => b.at(x, y, z, () => { const [h, d] = lying ? [0.17, 0.4] : [0.4, 0.17]; b.use('dining/leather', hue).box(-0.3, 0.3, 0, h, -d / 2, d / 2, { cut: 1 }); b.tint(mul(hue, 0.65)); for (const q of [-0.18, 0.18]) b.box(q - 0.02, q + 0.02, 0, h + 0.006, -d / 2 - 0.006, d / 2 + 0.006, { skip: 'y', cut: 1 }); b.use('brass'); for (const s of [-1, 1]) b.box(s * 0.18 - 0.015, s * 0.18 + 0.015, lying ? 0.07 : h - 0.06, lying ? 0.11 : h - 0.02, d / 2 + 0.005, d / 2 + 0.014, { skip: 'z', cut: 1 }); b.solid(-0.3, 0.3, 0, h, -d / 2, d / 2) }, yaw)

function cabin(b: Builder, i: number, side: number, x0: number, x1: number, unit: Proto[], name: string) {
  const w = x1 - x0 - 0.07, d = Z - C - 0.035, t = b.q.tier
  b.at((x0 + x1) / 2, 0, side * (C + 0.035), () => {
    const put: Put = (k, q, fn) => { if (k === 'l') b.at(-w / 2, 0, q, fn, HP); else if (k === 'r') b.at(w / 2, 0, q, fn, -HP); else b.at(q, 0, d - 0.01, fn, PI) }
    const bunk = (k: 'l' | 'r' | 'b', q: number, seed = 0) => put(k, q, () => { b.stamp(unit[(i + seed) % unit.length], 0, 0, 0); b.solid(-0.98, 0.98, 0, 1.9, 0, 0.82) })
    const light = (k = 1.25) => P.bulb(b, 0, H - 0.1, 1.55, k, 0xffdaa8, 5.5)
    const scuttle = (q = 0, y = 1.68) => put('b', q, () => P.porthole(b, y, sea, 0.17))
    light(); radiatorAt(b, put, w)
    if (name === 'vier') {
      bunk('l', d - 1.04); bunk('r', d - 1.04, 1); put('b', 0, () => basin(b)); put('l', 0.72, () => pegs(b, 0.8, 21)); put('r', 0.72, () => pegs(b, 0.8, 25, [0x6a4a52, 0x4a3c2e, 0x8a7a64, 0x2b3038]))
      P.trunk(b, w / 2 - 0.34, 0, 0.72, 4, HP); suitcase(b, -w / 2 + 0.32, 0, 0.72, HP, 0x6e4a2c)
    } else if (name === 'wasch') {
      bunk('l', d - 1.04, 2); put('b', 0.42, () => basin(b)); scuttle(-0.52, 1.72)
      put('r', d - 1.25, () => { P.bench(b, 1.5); lifebelts(b, 1.6) }); put('r', 0.75, () => pegs(b, 0.8, 33)); put('r', d - 1.25, () => pegs(b, 1.5, 36, [0x6a4a52, 0x8a7a64, 0x3c4a44]))
      b.at(w / 2 - 0.16, 0.46, d - 1.5, () => { b.use('matte', 0x2a1c16).box(-0.08, 0.08, 0, 0.035, -0.11, 0.11, { cut: 1 }) }, 0.3); bundle(b, w / 2 - 0.2, 0.46, d - 0.8, 0x8c5a4a, 0.75)
      b.use('gloss', 0xf2f0e8).at(0.86, 0, d - 0.3, () => b.lathe([[0.001, 0.004], [0.1, 0], [0.13, 0.2], [0.14, 0.21], [0.12, 0.2], [0.09, 0.02], [0.001, 0.02]], k4(b, 8, 12, 18, 24)))
    } else if (name === 'sechs') {
      bunk('l', d - 1.04); bunk('r', d - 1.04, 1); bunk('b', 0, 2); put('r', 0.66, () => basin(b)); put('l', 0.72, () => pegs(b, 0.8, 41))
      P.trunk(b, 0, 0, d - 1.12, 7); b.use('matte', 0xe9e2cc).at(0.1, 0.49, d - 1.12, () => b.box(-0.15, 0.15, 0, 0.004, -0.1, 0.1, { skip: 'y', cut: 1 }), 0.3)
    } else if (name === 'truhen') {
      bunk('l', d - 1.04, 3)
      const a = P.trunk(b, 0.72, 0, d - 0.34, 11), c = P.trunk(b, 0.7, a, d - 0.36, 3, 0.05); suitcase(b, 0.68, a + c, d - 0.34, 0.1, 0x7c4a2c)
      const h = hamper(b, w / 2 - 0.3, 0, d - 1.15, HP); bundle(b, w / 2 - 0.32, h, d - 1.2, 0x5a6a80); P.trunk(b, w / 2 - 0.32, 0, d - 2.1, 15, HP); suitcase(b, w / 2 - 0.3, 0.49, d - 2.1, HP + 0.1, 0x4c5a48); hamper(b, 0.2, 0, d - 1.05, 0.3, 0.56, 0.34)
      suitcase(b, -0.28, 0, d - 0.2, 0.06, 0x8a6238, false); bundle(b, 0.15, 0.362, d - 1.05, 0xa8824a, 0.7); put('r', 0.62, () => pegs(b, 0.6, 51)); put('l', 0.66, () => basin(b))
    } else if (name === 'bug') {
      // Under the flare of the bow: frames and sloping plates
      const lean = 0.42
      b.use('hall/steel', 0xf2eee0).face([w / 2, 0, d - lean], [-w, 0, 0], [0, H, lean], 1); b.use('paint', 0xe4dfd0); for (const x of [-1.56, -0.78 - 0.02, 0.8, 1.56]) b.at(x, 0, d - lean, () => b.box(-0.035, 0.035, 0, Math.hypot(H, lean), -0.11, 0.01, { skip: 'yYZ', cut: 1.2 }), 0, Math.atan2(lean, H))
      b.at(0.02, 1.72, d - lean + 0.29 - 0.012, () => b.at(0, 0, 0, () => P.porthole(b, 0, sea, 0.17), 0, -Math.atan2(lean, H)), PI)
      bunk('l', 1.3 + 0.55, 1); bunk('r', 1.3 + 0.55, 2); b.at(0, 0, d - lean - 0.02, () => basin(b, false), PI); P.trunk(b, -w / 2 + 0.33, 0, 0.42, 19, HP); put('r', 0.45, () => pegs(b, 0.6, 61))
    } else {
      bunk('l', d - 1.04, 1); bunk('r', d - 1.04, 3); put('b', 0, () => basin(b)); P.chair(b, -w / 2 + 0.55, 0.7, 0.3, 0x5c4a3a); put('r', 0.72, () => pegs(b, 0.8, 71, [0x8c5a5a, 0x6a6a84, 0xa08a6a])); hamper(b, w / 2 - 0.3, 0, 0.72, HP)
      // A doll left on the lower berth
      if (t) b.at(-w / 2 + 0.6, 0.52, d - 1.2, () => { b.use('bridge/cloth', 0xb04848).lathe([[0.001, 0], [0.07, 0], [0.03, 0.12], [0.001, 0.13]], 10); b.use('matte', 0xe8c0a0).ball(0, 0.155, 0, 0.033, 10); b.use('matte', 0x5a3820).ball(-0.008, 0.166, 0, 0.034, 10) }, 0.4, 0, HP - 0.3)
    }
  }, side > 0 ? 0 : PI)
}
const radiatorAt = (b: Builder, _put: Put, w: number) => { b.use('paint', 0xe6e1d2).rod([-w / 2, H - 0.22, 0.12], [w / 2, H - 0.22, 0.12], 0.022, k4(b, 3, 5, 7, 9)) }

const NAMES = [[-1, 0, 'vier'], [-1, 1, 'wasch'], [-1, 2, 'bug'], [1, 0, 'truhen'], [1, 1, 'sechs'], [1, 2, 'familie']] as const
/** Doorway of each cabin along the corridor. */
const DOOR = [-3.8, 0, 3.8]
export default station('steerage', {
  size: [-X, X, H, -Z, Z], mood: 'hall',
  people: [
    { kind: 'lady', x: 3.5, y: 0, z: 3.0, yaw: -2.2, pose: 'stand', seed: 101, dress: 'day' },
    { kind: 'girl', x: 4.05, y: 0, z: 2.9, yaw: -2.0, pose: 'stand', seed: 103, dress: 'day' },
    { kind: 'gentleman', x: -4.35, y: 0, z: 2.0, yaw: -1.0, pose: 'stand', seed: 107, dress: 'day' },
    { kind: 'steward', x: 4.7, y: 0, z: 0.3, yaw: PI, pose: 'stand', seed: 109 },
  ],
  *build(b, ctx) {
    sea = SEA[ctx.sky.time]
    const cell = (i: number, text: string): [number, number, number, number, ReturnType<typeof plate>] => [(i % 4) * 256, Math.floor(i / 4) * 90, 250, 84, plate(text)]
    faces = new Faces(b, 512, {
      n0: cell(0, 'No. 1'), n1: cell(1, 'No. 3'), n2: cell(2, 'No. 5'), n3: cell(3, 'No. 2'), n4: cell(4, 'No. 4'), n5: cell(5, 'No. 6'), g: cell(6, 'G DECK'),
      notice: [0, 190, 230, 320, (g, w, h) => { g.fillStyle = '#f1e8d0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2c1c'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#1e1810'; g.font = `700 ${w * 0.085}px Georgia,serif`; g.fillText('WHITE STAR LINE', w / 2, h * 0.12); g.font = `700 ${w * 0.07}px Georgia,serif`; g.fillText('THIRD CLASS', w / 2, h * 0.21); g.font = `${w * 0.06}px Georgia,serif`; ['Breakfast', 'Dinner', 'Tea', 'Supper', '', 'Meals are served in the', 'Dining Saloon on F Deck.', '', 'Smoking is not allowed', 'in the cabins.'].forEach((s, i) => g.fillText(s, w / 2, h * (0.31 + i * 0.06))) }],
    })
    shell(b, [-X, X, H, -Z, Z], { wall: 'hall/third', floor: 'hall/boards', ftint: 0xe6d6bc })
    b.use('paint', 0xe2ddd0); for (let x = -X + 0.5; x < X; x += 1.07) b.box(x - 0.045, x + 0.045, H - 0.1, H, -Z, Z, { skip: 'YzZ', cut: 1.3 })
    for (const s of [-1, 1]) { partition(b, 'x', s * C, -X, X, DOOR.map(at => ({ at, leaf: s, w: 0.84 })), H); for (const x of [WX[1], WX[2]]) partition(b, 'z', x, s > 0 ? C : -Z, s > 0 ? Z : -C, [], H) }
    yield
    const unit = [0x7c302c, 0x37506b, 0x6a6250, 0x70382e].map(blanket => record(b, () => P.bunks(b, 1.95, 2, { iron: true, blanket })))
    for (const [s, i, n] of NAMES) { cabin(b, i + (s > 0 ? 3 : 0), s, WX[i], WX[i + 1], unit, n); yield }
    NAMES.forEach(([s, i], k) => faces.put('n' + k, DOOR[i], 2.24, s * (C - 0.045), 0.34, 0.11, [0.6, 0, 0.04], s > 0 ? PI : 0))
    // Corridor: lamps, pipes, notice, entrance aft, bulkhead forward
    for (const x of [-3.2, 1.9]) P.bulb(b, x + 0.6, H - 0.1, 0, 1.15, 0xffdaa8, 5)
    for (const [y, r, c] of [[2.38, 0.035, 0xe6e0d0], [2.3, 0.02, 0xb05a44]] as const) b.use('paint', c).rod([-X, y, -C + 0.09], [X, y, -C + 0.09], r, k4(b, 4, 6, 8, 12))
    b.at(-X, 0, 0, () => { b.use('furn/oak', 0x9a7450).box(-0.54, 0.54, 0, 2.14, 0, 0.05, { skip: 'zy', cut: 1 }); b.tint(0xb48c64).box(-0.45, 0.45, 0.02, 2.05, 0.05, 0.065, { skip: 'z', cut: 0.9, turn: true }); b.use('brass').ball(0.37, 1, 0.1, 0.03, 8) }, HP); faces.put('g', -X + 0.03, 2.28, 0, 0.5, 0.15, [0.6, 0, 0.04], HP)
    b.at(X - 0.01, 0, 0, () => { radiator(b, 8); b.use('furn/oak', 0x9a7450).box(-0.24, 0.24, 1.2, 1.84, 0, 0.02, { skip: 'z', cut: 1 }) }, -HP); faces.put('notice', X - 0.034, 1.52, 0, 0.42, 0.58, [0.6, 0, 0.04], -HP)
    yield* finish(b, (x, y, z, _nx, ny, _nz, o) => {
      x -= b.origin[0]; y -= b.origin[1]; z -= b.origin[2]
      const a = Math.abs(z), e = Math.min(X - Math.abs(x), Z - a, Math.abs(a - C), a > C ? Math.abs(Math.abs(x) - WX[2]) : 9)
      o.ao = (0.72 + 0.28 * Math.min(1, Math.max(0, e) / 0.5)) * (ny < 0.5 && y < 0.5 ? 0.66 + 0.68 * Math.max(0, y) : 1) * (ny < -0.5 && y < 2 ? 0.6 : 1); o.sky = 0
    })
    const m = faces.mesh('steerage:faces'); m.userData.own = true; b.part('faces', 0, 0, 0, () => {}).add(m)
    exit(b, ctx, 'steerage', -X + 0.1, 0)
    b.spot('steerage', -4.95, 0, 0, 0, -0.04)
    b.spot('steerage/Vierbettkabine', -3.7, 0, -1.35, -HP - 0.12, -0.16); b.spot('steerage/Waschtisch im Vorschiff', 0.0, 0, -2.35, -HP - 0.35, -0.2)
    b.spot('steerage/Sechsbettkabine', 0.05, 0, 1.3, HP, -0.16); b.spot('steerage/Reisetruhen', -3.7, 0, 1.5, HP - 0.38, -0.26); b.spot('steerage/Kojen am Vorschiff', 3.85, 0, -1.3, -HP + 0.1, -0.14)
  },
  update(_dt, ctx) { faces.update(ctx) },
})
