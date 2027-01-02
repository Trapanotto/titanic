/** Crew quarters on E deck forward: seamen to port, trimmers of two watches and the wash place. */
import type { Builder, Proto } from '../../core/kit.ts'
import { Faces } from '../../world/bridgeKit.ts'
import { contact, finish, hash, mul } from '../../world/furniture.ts'
import '../mats.ts'
import * as P from '../props.ts'
import { exit, shell, station } from '../room.ts'

const PI = Math.PI, HP = PI / 2
const X = 9.6, Z = 8.2, H = 2.56, C = 0.8
const k4 = (b: Builder, a: number, c: number, d: number, e: number) => [a, c, d, e][b.q.tier]
let faces: Faces

export interface Door { at: number; /** Side to which the leaf swings, along the normal: -1, 1, 0 = no leaf. */ leaf?: number; w?: number }
/** Partition of painted boards along x or z with doorways, collision, frames and open leaves. */
export function partition(b: Builder, axis: 'x' | 'z', at: number, a: number, c: number, doors: Door[] = [], h = H, mat = 'hall/third', tint = 0xffffff) {
  const t = 0.035, put = (p: number, q: number, y0: number, y1: number) => { if (q - p > 0.01) { b.use(mat, tint); if (axis === 'x') b.box(p, q, y0, y1, at - t, at + t, { skip: 'yY' }); else b.box(at - t, at + t, y0, y1, p, q, { skip: 'yY' }) } }
  const stop = (p: number, q: number) => { if (q - p > 0.01) axis === 'x' ? b.solid(p, q, 0, h, at - t, at + t) : b.solid(at - t, at + t, 0, h, p, q) }
  const bar = (p: number, q: number, y0: number, y1: number, d: number) => { if (axis === 'x') b.box(p, q, y0, y1, at - d, at + d, { skip: 'y', cut: 1 }); else b.box(at - d, at + d, y0, y1, p, q, { skip: 'y', cut: 1 }) }
  let p = a
  for (const d of [...doors].sort((m, n) => m.at - n.at)) {
    const w = (d.w ?? 0.9) / 2, l = d.at - w, r = d.at + w
    // Boards end inside the frame, so that the faces of the jamb stay free
    put(p, l - 0.025, 0, h); stop(p, l); put(l - 0.025, r + 0.025, 2.07, h); p = r + 0.025
    b.use('furn/oak', 0x9a7450); bar(l - 0.05, l, 0, 2.05, 0.06); bar(r, r + 0.05, 0, 2.05, 0.06); bar(l - 0.05, r + 0.05, 2.03, 2.11, 0.06)
    b.use('brass'); bar(l, r, 0, 0.012, 0.05)
    if (!d.leaf) continue
    const s = d.leaf, leaf = () => {
      b.use('furn/oak', 0xb48c64).box(0, 2 * w - 0.02, 0.02, 2.02, -0.018, 0.018, { cut: 0.9, turn: true })
      if (b.q.tier) for (const q of [-1, 1]) for (const [y0, y1] of [[0.16, 0.84], [0.98, 1.88]]) b.tint(0xc49c72).box(0.1, 2 * w - 0.12, y0, y1, q > 0 ? 0.018 : -0.03, q > 0 ? 0.03 : -0.018, { skip: q > 0 ? 'z' : 'Z', cut: 1, turn: true })
      b.use('brass'); for (const q of [-1, 1]) b.ball(2 * w - 0.08, 1.0, q * 0.06, 0.026, k4(b, 5, 6, 8, 12))
    }
    // Hinged at the lower edge of the opening and laid well open.
    if (axis === 'x') { b.at(l, 0, at + s * 0.06, leaf, -s * 1.5); b.solid(l - 0.03, l + 0.03 + 0.07, 0, 2, Math.min(at, at + s * 2 * w), Math.max(at, at + s * 2 * w)) }
    else { b.at(at + s * 0.06, 0, l, leaf, s > 0 ? -0.07 : PI + 0.07); b.solid(Math.min(at, at + s * 2 * w), Math.max(at, at + s * 2 * w), 0, 2, l - 0.03, l + 0.1) }
  }
  put(p, c, 0, h); stop(p, c)
}
/** Record a piece that registers collision, without leaving it at the origin. */
export function record(b: Builder, fn: () => void): Proto { let p!: Proto; b.physics.drop(b.physics.capture(() => { p = b.proto(fn) })); return p }
/** Clothes on a row of hooks; back at z = 0. */
export function pegs(b: Builder, w: number, seed: number, hues = [0x2b3038, 0x4a3c2e, 0xb89a3c, 0x3c4a44, 0x5a5650]) {
  const n = Math.round(w / 0.27), k = k4(b, 5, 7, 10, 14)
  b.use('furn/oak', 0x9a7450).box(-w / 2, w / 2, 1.66, 1.75, 0, 0.022, { skip: 'z', cut: 1 })
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n, s = seed + i * 3.1
    b.use('brass').rod([x, 1.7, 0.02], [x, 1.72, 0.09], 0.007, 4)
    if (hash(s) < 0.28) continue
    const l = 0.62 + 0.4 * hash(s + 1), r = 0.105 + 0.03 * hash(s + 2), ph = hash(s + 3) * 6
    b.use('bridge/cloth', mul(hues[Math.floor(hash(s + 4) * hues.length)], 1.1))
    const row = (y: number, q: number, f: number) => Array.from({ length: k + 1 }, (_, j) => { const a = ((j % k) / k) * 2 * PI, e = q * (1 + f * Math.sin(a * 4 + ph)); return [x + Math.cos(a) * e, y, 0.085 + Math.sin(a) * e * 0.55] as const })
    b.sheet([row(1.7 - l, r * 1.1, 0.16), row(1.7 - l * 0.5, r, 0.12), row(1.6, r * 0.95, 0.06), row(1.69, r * 0.35, 0), row(1.715, 0.01, 0)], true)
    if (hash(s + 6) > 0.6) { b.use('matte', 0x22262c).ball(x, 1.77, 0.09, 0.09, k, 0.45) }
  }
}
export function lifebelts(b: Builder, l: number) {
  const n = Math.round(l / 0.34); b.use('furn/oak', 0x9a7450).box(-l / 2, l / 2, 1.98, 2.0, 0, 0.3, { skip: 'z', cut: 1 })
  for (let i = 0; i < n; i++) { const x = -l / 2 + ((i + 0.5) * l) / n; b.use('hall/linen', 0xece6d6); for (let j = 0; j < 2; j++) b.box(x - 0.14, x + 0.14, 2.0 + j * 0.1, 2.09 + j * 0.1, 0.03, 0.28, { skip: 'yz', cut: 1 }); if (b.q.tier) b.tint(0xb9b2a0).box(x - 0.01, x + 0.01, 2.0, 2.2, 0.03, 0.283, { skip: 'yz', cut: 1 }) }
}
/** Mess table with benches, mugs and a game of cards. */
function mess(b: Builder, l: number, seed: number) {
  P.table(b, l, 0.72, { top: 0xd2ae82 }); for (const s of [-1, 1]) b.at(0, 0, s * 0.6, () => P.bench(b, l - 0.1, 0xb58d63))
  const n = k4(b, 6, 10, 14, 20), mug = b.proto(() => { b.use('gloss', 0xe8ecee).lathe([[0.001, 0.004], [0.04, 0], [0.042, 0.085], [0.037, 0.085], [0.035, 0.02], [0.001, 0.02]], n); b.use('gloss', 0x2c4a78).lathe([[0.0425, 0.08], [0.0425, 0.088], [0.036, 0.088]], n) })
  for (let i = 0; i < 6; i++) b.stamp(mug, (hash(seed + i) - 0.5) * (l - 0.3), 0.75, (i % 2 ? 0.2 : -0.2) + (hash(seed + i * 3) - 0.5) * 0.1, i)
  for (let i = 0; i < 9; i++) b.at((hash(seed + i * 7) - 0.5) * 0.7, 0.7505 + i * 0.0006, (hash(seed + i * 11) - 0.5) * 0.28, () => { b.use('matte', i % 3 ? 0xf4f0e4 : 0x9c3428).box(-0.03, 0.03, 0, 0.0008, -0.044, 0.044, { skip: 'y', cut: 1 }) }, hash(seed + i) * 6)
  // Enamelled teapot
  b.at(l * 0.36, 0.75, 0, () => {
    b.use('gloss', 0x3c5c86).lathe([[0.001, 0.004], [0.075, 0], [0.1, 0.05], [0.098, 0.1], [0.065, 0.15], [0.06, 0.155], [0.045, 0.172], [0.012, 0.18], [0.016, 0.196], [0.001, 0.204]], n)
    b.tube([[0.085, 0.05, 0], [0.13, 0.08, 0], [0.155, 0.14, 0]], t => 0.02 - 0.01 * t, k4(b, 4, 5, 7, 9)).tube([[-0.085, 0.13, 0], [-0.14, 0.13, 0], [-0.145, 0.07, 0], [-0.095, 0.045, 0]], 0.008, k4(b, 3, 4, 6, 8))
  }, hash(seed) * 6)
}
/** Steam radiator under the scuttle. */
export function radiator(b: Builder, n = 7) {
  b.use('paint', 0xcfcab8); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.075; b.box(x - 0.026, x + 0.026, 0.1, 0.72, 0.05, 0.2, { skip: 'y', cut: 1 }) }
  b.use('brass').rod([-n * 0.04 - 0.08, 0.16, 0.12], [n * 0.04, 0.16, 0.12], 0.018, 6); b.solid(-n * 0.04, n * 0.04, 0, 0.75, 0, 0.22)
}
const SEA = { day: 0xcfe4f4, dusk: 0xf0a878, night: 0x0b1526 }

/** Sleeping room between x0 and x1; `side` -1 port, 1 starboard. Bunks stand back to back from both partitions. */
function dormitory(b: Builder, x0: number, x1: number, side: number, unit: Proto[], seed: number, left = true, right = true) {
  const t = b.q.tier, m = (x0 + x1) / 2
  const place = (x: number, z: number, ry: number, i: number) => { b.stamp(unit[Math.floor(hash(seed + i * 5) * unit.length)], x, 0, side * z, ry); const a = side > 0 ? ry : ry, q = a ? -0.8 : 0.8, z0 = side * z; b.solid(x - 0.98, x + 0.98, 0, 1.9, Math.min(z0, z0 + q), Math.max(z0, z0 + q)) }
  const rows = [[2.72, true, true], [5.38, true, true], [Z - 0.03, true, false]] as const
  let i = 0
  for (const [on, x] of [[left, x0 + 1.06], [right, x1 - 1.06]] as const) if (on) for (const [z, inner, outer] of rows) {
    // ry = 0 opens towards +z
    if (inner) place(x, z, side > 0 ? PI : 0, i++)
    if (outer) place(x, z + 0.02, side > 0 ? 0 : PI, i++)
    // Chests at the foot
    const fx = x < m ? x + 1.28 : x - 1.28
    if (inner && (t || i % 2)) P.trunk(b, fx, 0, side * (z - 0.42), seed + i, HP)
    if (outer && t && i % 4 === 0) P.trunk(b, fx, 0, side * (z + 0.44), seed + i + 30, HP)
  }
  for (const z of [2.9, 5.7]) b.at(m, 0, side * z, () => mess(b, 1.75, seed + z), HP)
  // Ship's side: scuttles, radiator, oilskins
  for (const [x, on] of [[m, true]] as const) if (on) b.at(x, 0, side * (Z - 0.01), () => { radiator(b); P.porthole(b, 1.62, sea) }, side > 0 ? PI : 0)
  for (const x of [x0 + 0.02, x1 - 0.02]) b.at(x, 0, side * 1.5, () => { pegs(b, 0.95, seed + x) }, x < m ? HP : -HP)
  for (const z of [2.3, 5.4]) P.bulb(b, m, H - 0.12, side * z, 1.35, 0xffd6a2, 6)
  b.lamp(m, 1.5, side * 7.2, 0.5, 0xffd6a2, 3.5)
}
let sea = SEA.dusk
/** Zinc troughs with taps, looking glasses, duckboards, showers of a plain kind. */
function wash(b: Builder, x0: number, x1: number) {
  const t = b.q.tier, n = k4(b, 7, 12, 18, 26), m = (x0 + x1) / 2
  // Tiled lining
  b.use('hall/tile'); b.face([x0 + 0.045, 0, Z], [0, 0, C - Z], [0, H, 0]); b.face([x1 - 0.01, 0, C], [0, 0, Z - C], [0, H, 0]); b.face([x1, 0, Z - 0.01], [x0 - x1, 0, 0], [0, H, 0])
  b.use('hall/lino', 0xcfd8dc).face([x0, 0.004, Z], [x1 - x0, 0, 0], [0, 0, C - Z])
  const trough = (l: number) => {
    const k = Math.round(l / 0.66)
    b.use('paint', 0xa9afae).box(-l / 2, l / 2, 0.8, 0.86, 0, 0.56, { skip: 'z', cut: 0.8 }); b.use('paint', 0x8d9493).box(-l / 2, l / 2, 0.66, 0.8, 0.5, 0.54, { skip: 'zY', cut: 1 }); b.use('paint', 0xe6e2d4); for (let i = 0; i <= k; i++) { const x = -l / 2 + 0.05 + (i * (l - 0.1)) / k; b.box(x - 0.02, x + 0.02, 0, 0.8, 0.44, 0.48, { skip: 'yY', cut: 1 }) }
    b.use('brass').rod([-l / 2, 1.14, 0.05], [l / 2, 1.14, 0.05], 0.018, k4(b, 4, 5, 7, 9))
    for (let i = 0; i < k; i++) {
      const x = -l / 2 + ((i + 0.5) * l) / k
      b.use('gloss', 0xf4f4ee).at(x, 0.862, 0.3, () => b.lathe([[0.215, 0], [0.212, 0.03], [0.198, 0.03], [0.175, 0.012], [0.11, 0.004], [0.001, 0.003]], n)); b.use('matte', 0x23241f).disc(x, 0.8665, 0.3, 0.016, 8)
      b.use('brass'); for (const s of [-0.09, 0.09]) b.tube([[x + s, 1.14, 0.05], [x + s, 1.14, 0.13], [x + s, 1.06, 0.16]], 0.011, k4(b, 3, 5, 6, 8)).rod([x + s - 0.025, 1.17, 0.07], [x + s + 0.025, 1.17, 0.07], 0.006, 4)
      b.use('furn/oak', 0xa07850).box(x - 0.18, x + 0.18, 1.34, 1.8, 0, 0.025, { skip: 'z', cut: 1 }); b.use('hall/mirror').face([x - 0.15, 1.37, 0.031], [0.3, 0, 0], [0, 0.4, 0], 2)
      if (t) { b.use('matte', [0xe6d8a0, 0xc8b070][i % 2]).box(x + 0.22, x + 0.29, 0.86, 0.885, 0.36, 0.41, { skip: 'y', cut: 1 }); b.use('hall/linen', [0xf2efe6, 0xdfe6ea][i % 2]).box(x + 0.24, x + 0.42, 0.42, 0.82, 0.54, 0.556, { skip: 'z', cut: 1 }) }
    }
    b.solid(-l / 2, l / 2, 0, 1, 0, 0.56); contact(b, 0, 0.28, l / 2, 0.36)
  }
  b.at(x1 - 0.02, 0, 4.6, () => trough(5.3), -HP); b.at(m, 0, Z - 0.02, () => trough(2.6), PI)
  // Duckboards, tubs and buckets
  const duck = (cx: number, cz: number, w: number, d: number) => { b.use('furn/oak', 0x8c6c4c); const k = t ? 0.1 : 0.3; for (let x = -w / 2; x <= w / 2; x += k) b.box(cx + x - 0.03, cx + x + 0.03, 0.03, 0.05, cz - d / 2, cz + d / 2, { skip: 'y', cut: 1 }); for (const q of [-0.4, 0, 0.4]) b.box(cx - w / 2, cx + w / 2, 0.005, 0.03, cz + q * d - 0.03, cz + q * d + 0.03, { skip: 'yY', cut: 1 }) }
  duck(x1 - 0.95, 4.6, 0.6, 4.6)
  for (const [x, z] of [[x0 + 0.55, 6.9], [x0 + 0.55, 7.6]]) b.at(x, 0, z, () => { b.use('steel', 0xa8a8a2).lathe([[0.001, 0.01], [0.24, 0.01], [0.3, 0.3], [0.315, 0.31], [0.29, 0.3], [0.235, 0.04], [0.001, 0.04]], n + 4); b.solid(-0.28, 0.28, 0, 0.3, -0.28, 0.28); contact(b, 0, 0, 0.3, 0.3) })
  for (let i = 0; i < 3; i++) b.at(x0 + 0.3, 0, 1.3 + i * 0.36, () => { b.use('paint', 0xa83a2c).lathe([[0.1, 0], [0.135, 0.26], [0.13, 0.26], [0.095, 0.02], [0.001, 0.02]], n); b.use('iron', 0xffffff).tube([[-0.13, 0.25, 0], [-0.08, 0.38, 0], [0.08, 0.38, 0], [0.13, 0.25, 0]], 0.005, 4) })
  // Latrines behind half doors
  for (let i = 0; i < 3; i++) {
    const z = 3.1 + i * 1.02
    b.use('furn/oak', 0xa6825e).box(x0 + 0.06, x0 + 1.3, 0.15, 1.95, z - 0.02, z + 0.02, { cut: 1, turn: true }); if (i === 2) b.box(x0 + 0.06, x0 + 1.3, 0.15, 1.95, z + 1.0, z + 1.04, { cut: 1, turn: true })
    b.box(x0 + 1.28, x0 + 1.31, 0.3, 1.85, z + 0.06, z + 0.96, { cut: 1, turn: true }); b.use('brass').ball(x0 + 1.35, 1.1, z + 0.85, 0.022, 6)
  }
  b.solid(x0, x0 + 1.33, 0, 2, 3.08, 6.18)
  b.at(x0 + 1.9, 0, 7.2, () => P.bench(b, 1.0), HP)
  b.at(x0 + 0.05, 0, 2.55, () => pegs(b, 0.8, 7, [0xf0ece0, 0xe2e6e8, 0xd8ccb0]), HP)
  for (const z of [2.3, 5.6]) P.bulb(b, m, H - 0.12, z, 1.5, 0xffe2b8, 6)
}
export const plate = (text: string) => (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = '#f0ead8'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#1e2a26'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.font = `700 ${h * 0.46}px Georgia,serif`; g.fillText(text, w / 2, h * 0.54, w * 0.9) }

/** Rooms: port seamen in one long room with an open stanchion line, trimmers, wash place. */
const S0 = -2.2, S1 = 3.7, W0 = 4.7
export default station('berths', {
  size: [-X, X, H, -Z, Z], mood: 'work',
  people: [
    { kind: 'sailor', x: 1.55, y: 0, z: -2.5, yaw: PI, pose: 'sit', seed: 91 },
    { kind: 'sailor', x: 1.35, y: 0, z: 3.0, yaw: PI, pose: 'sit', seed: 93 },
    { kind: 'sailor', x: 5.2, y: 0, z: -1.5, yaw: 2.4, pose: 'stand', seed: 95 },
    { kind: 'sailor', x: 6.9, y: 0, z: 6.3, yaw: HP, pose: 'stand', seed: 97 },
    { kind: 'steward', x: 4, y: 0, z: 0.35, yaw: 0, pose: 'walk', path: [[8, 0.35], [-6.5, 0.35]], seed: 99, speed: 0.9 },
  ],
  *build(b, ctx) {
    sea = SEA[ctx.sky.time]
    const cell = (i: number, text: string): [number, number, number, number, ReturnType<typeof plate>] => [(i % 3) * 341, Math.floor(i / 3) * 84, 338, 80, plate(text)]
    faces = new Faces(b, 256, { sea: cell(0, 'SEAMEN 24'), one: cell(1, 'TRIMMERS  1st WATCH'), two: cell(2, 'TRIMMERS  2nd WATCH'), three: cell(3, 'TRIMMERS  3rd WATCH'), wash: cell(4, 'WASH PLACE'), exit: cell(5, 'E DECK') })
    shell(b, [-X, X, H, -Z, Z], { wall: 'hall/third', floor: 'hall/boards', ftint: 0xe0cfb4 })
    b.use('paint', 0xdcd7c8); for (let x = -X + 0.55; x < X; x += 1.1) b.box(x - 0.05, x + 0.05, H - 0.12, H, -Z, Z, { skip: 'YzZ', cut: 1.3 })
    const mid = 5.9
    partition(b, 'x', -C, -X, X, [{ at: -6, leaf: -1 }, { at: 0.75, leaf: -1 }, { at: mid, leaf: -1 }])
    partition(b, 'x', C, -X, X, [{ at: 0.75, leaf: 1 }, { at: 7.2, leaf: 1 }])
    partition(b, 'z', S0, -Z, -C); partition(b, 'z', W0, C, Z); partition(b, 'z', -3.2, C, Z)
    for (const z of [-3.0, -4.6, -6.2, -7.7]) { b.use('paint', 0xe8e4d6).cyl(S1, 0, z, 0.06, 0.06, H - 0.12, k4(b, 7, 10, 14, 20), false); b.solid(S1 - 0.06, S1 + 0.06, 0, H, z - 0.06, z + 0.06) }
    yield
    // Closed door of the third watch
    b.at(-6, 0, C - 0.036, () => { b.use('furn/oak', 0x9a7450).box(-0.52, 0.52, 0, 2.1, 0, 0.03, { skip: 'zy', cut: 1 }); b.tint(0xb48c64).box(-0.45, 0.45, 0.02, 2.03, 0.03, 0.045, { skip: 'z', cut: 0.9, turn: true }); b.use('brass').ball(0.37, 1, 0.08, 0.026, 8) }, PI)
    for (const [n, x, s] of [['two', -6, -1], ['sea', 0.75, -1], ['sea', mid, -1], ['three', -6, 1], ['one', 0.75, 1], ['wash', 7.2, 1]] as const) faces.put(n, x, 2.27, s * (C - 0.045), 0.72, 0.17, [0.6, 0, 0.04], s > 0 ? PI : 0)
    const unit = [0x37506b, 0x8c8a80, 0x5c6456, 0x7a3a34].map(blanket => record(b, () => P.bunks(b, 1.95, 2, { iron: true, blanket })))
    dormitory(b, S0, S1, -1, unit, 11, true, false); yield
    dormitory(b, S1, X, -1, unit, 12, false, true); yield
    dormitory(b, -X, S0, -1, unit, 13); yield
    dormitory(b, -3.2, W0, 1, unit, 14); yield
    wash(b, W0, X)
    for (const [x, s] of [[-3.9, -1], [3.4, -1], [-1.9, 1], [3.1, 1]] as const) b.at(x, 0, s * (C + 0.045), () => { lifebelts(b, 2.0) }, s > 0 ? 0 : PI)
    // Alleyway: lamps, steam pipe, fire bucket, entrance
    for (const x of [-7, -2.4, 2.4, 7]) P.bulb(b, x, H - 0.12, 0, 1.15, 0xffd6a2, 5)
    for (const [y, r, c] of [[2.36, 0.045, 0xe6e0d0], [2.26, 0.025, 0xb05a44]] as const) b.use('paint', c).rod([-X, y, C - 0.1], [X, y, C - 0.1], r, k4(b, 4, 6, 8, 12))
    b.at(-X, 0, 0, () => { b.use('furn/oak', 0x9a7450).box(-0.54, 0.54, 0, 2.14, 0, 0.05, { skip: 'zy', cut: 1 }); b.tint(0xb48c64).box(-0.45, 0.45, 0.02, 2.05, 0.05, 0.065, { skip: 'z', cut: 0.9, turn: true }); b.use('brass').ball(0.37, 1, 0.1, 0.03, 8) }, HP); faces.put('exit', -X + 0.03, 2.3, 0, 0.6, 0.14, [0.6, 0, 0.04], HP)
    b.at(X, 0, 0, () => { pegs(b, 1.1, 5); P.trunk(b, 0, 0, 0.32, 8) }, -HP)
    yield* finish(b, (x, y, z, _nx, ny, _nz, o) => {
      x -= b.origin[0]; y -= b.origin[1]; z -= b.origin[2]
      const e = Math.min(X - Math.abs(x), Z - Math.abs(z), Math.abs(Math.abs(z) - C))
      o.ao = (0.7 + 0.3 * Math.min(1, Math.max(0, e) / 0.6)) * (ny < 0.5 && y < 0.5 ? 0.66 + 0.68 * Math.max(0, y) : 1) * (ny < -0.5 && y < 2 ? 0.6 : 1); o.sky = 0
    })
    const m = faces.mesh('berths:faces'); m.userData.own = true; b.part('faces', 0, 0, 0, () => {}).add(m)
    exit(b, ctx, 'berths', -X + 0.1, 0)
    b.spot('berths', -8.7, 0, 0, 0, -0.04)
    b.spot('berths/Matrosen · achtere Kojen', 2.6, 0, -1.55, PI + 0.72, -0.16); b.spot('berths/Matrosen · vordere Kojen', 5.0, 0, -1.9, -0.8, -0.16)
    b.spot('berths/Waschraum der Matrosen', 7.2, 0, 1.75, 0.95, -0.14)
    b.spot('berths/Kohlenzieher · erste Wache', 1.8, 0, 1.45, PI - 0.8, -0.16); b.spot('berths/Kohlenzieher · zweite Wache', -5.0, 0, -1.45, PI + 0.8, -0.16)
  },
  update(_dt, ctx) { faces.update(ctx) },
})
