/** Plain furniture and working gear of cabins, messes, stores and engine spaces. Origin on the floor; the back of a piece stands at z = 0 and it reaches along +z unless noted. */
import type { Builder } from '../core/kit.ts'
import { contact, hash, mul, sideChair } from '../world/furniture.ts'

const OAK = 0xb48a68, WHITE = 0xe9e4d6
const n = (b: Builder, a: number, c: number, d: number, e: number) => [a, c, d, e][b.q.tier]
export const IRONBED = 0xd9d6cc
/** Mattress, pillow and blanket of length l along x, width w along z. */
export function bedding(b: Builder, l: number, w: number, y: number, blanket: number, head = -1) {
  b.use('hall/linen', 0xf0ece0).box(-l / 2, l / 2, y, y + 0.13, 0.03, w - 0.03, { skip: 'y', cut: 0.9 })
  b.tint(blanket).box(head < 0 ? -l / 2 + 0.55 : -l / 2 - 0.005, head < 0 ? l / 2 + 0.005 : l / 2 - 0.55, y + 0.02, y + 0.15, 0.015, w - 0.005, { skip: 'y', cut: 0.9 })
  b.tint(0xf7f3ea).box(head < 0 ? -l / 2 + 0.5 : l / 2 - 0.72, head < 0 ? -l / 2 + 0.72 : l / 2 - 0.5, y + 0.14, y + 0.156, 0.01, w, { skip: 'y', cut: 0.9 })
  b.at(head * (l / 2 - 0.25), y + 0.19, w / 2, () => b.ball(0, 0, 0, 1, n(b, 6, 10, 14, 18)), 0, 0, 0, [0.2, 0.07, w * 0.38])
}
/** Berths one above the other along x. */
export function bunks(b: Builder, l = 1.95, tiers = 2, o: { wood?: number; iron?: boolean; blanket?: number; curtain?: number } = {}) {
  const w = 0.78, wood = o.wood ?? OAK
  for (let i = 0; i < tiers; i++) {
    const y = 0.34 + i * 0.96
    if (o.iron) { b.use('paint', IRONBED); for (const z of [0.03, w]) b.rod([-l / 2, y, z], [l / 2, y, z], 0.018, n(b, 3, 5, 6, 8)) }
    else { b.use('furn/oak', wood).box(-l / 2, l / 2, y - 0.14, y + 0.17, w, w + 0.03, { cut: 1 }); b.box(-l / 2, l / 2, y - 0.03, y, 0, w, { skip: 'zZ', cut: 1.2 }) }
    bedding(b, l, w, y, o.blanket ?? 0x8c2f2c)
  }
  const top = 0.34 + (tiers - 1) * 0.96 + 0.42
  for (const x of [-l / 2, l / 2]) {
    if (o.iron) { b.use('paint', IRONBED); for (const z of [0.03, w]) b.rod([x, 0, z], [x, top, z], 0.02, n(b, 3, 5, 6, 8)); for (let i = 0; i < tiers; i++) b.rod([x, 0.72 + i * 0.96, 0.03], [x, 0.72 + i * 0.96, w], 0.014, 4) }
    else b.use('furn/oak', wood).box(x - 0.02, x + 0.02, 0, top, 0, w + 0.03, { cut: 1 })
  }
  if (tiers > 1) { b.use(o.iron ? 'paint' : 'furn/oak', o.iron ? IRONBED : wood); for (const x of [l / 2 - 0.46, l / 2 - 0.14]) b.rod([x, 0, w + 0.14], [x, 1.45, w + 0.05], 0.014, 4); for (let i = 1; i < 5; i++) b.rod([l / 2 - 0.46, i * 0.28, w + 0.125 - i * 0.015], [l / 2 - 0.14, i * 0.28, w + 0.125 - i * 0.015], 0.012, 4) }
  if (o.curtain !== undefined) for (let i = 0; i < tiers; i++) drape(b, -l / 2 + 0.05, -l / 2 + 0.42, 0.52 + i * 0.96, 1.22 + i * 0.96, w + 0.05, o.curtain)
  b.solid(-l / 2, l / 2, 0, 1.9, 0, w + 0.04)
  contact(b, 0, w / 2, l / 2 + 0.1, w / 2 + 0.16, 0.9)
}
/** Brass or wooden bedstead, head at -x. */
export function bedstead(b: Builder, w = 1.05, brass = true, blanket = 0x9c7a8a) {
  const l = 2
  b.use(brass ? 'brass' : 'furn/oak', brass ? 0xffffff : OAK)
  for (const [x, h] of [[-l / 2, 1.25], [l / 2, 0.86]]) {
    if (!brass) { b.box(x - 0.03, x + 0.03, 0.1, h, 0, w, { cut: 1 }); continue }
    for (const z of [0.03, w - 0.03]) { b.rod([x, 0, z], [x, h, z], 0.022, n(b, 4, 6, 8, 10)); b.ball(x, h + 0.02, z, 0.036, n(b, 5, 8, 10, 12)) }
    for (const y of [0.42, h - 0.08]) b.rod([x, y, 0.03], [x, y, w - 0.03], 0.014, n(b, 3, 5, 6, 8))
    if (b.q.tier) for (let i = 1; i < 6; i++) b.rod([x, 0.42, (w * i) / 6], [x, h - 0.08, (w * i) / 6], 0.008, 4)
  }
  b.use(brass ? 'brass' : 'furn/oak', brass ? 0xffffff : OAK).box(-l / 2, l / 2, 0.3, 0.38, 0, w, { skip: 'y', cut: 1 })
  bedding(b, l - 0.06, w, 0.38, blanket); b.solid(-l / 2, l / 2, 0, 1, 0, w); contact(b, 0, w / 2, l / 2 + 0.1, w / 2 + 0.12, 0.9)
}
/** An upper berth that folds down from the wall above a bed. */
export function foldaway(b: Builder, ctx: { sound: { play(c: 'door', o?: { volume?: number }): void } }, blanket: number, name = 'upper') {
  const y = 1.42, l = 1.9, w = 0.72
  b.use('furn/oak', OAK).box(-l / 2 - 0.04, l / 2 + 0.04, y - 0.06, y - 0.02, 0, 0.24, { skip: 'z', cut: 1 })
  for (const x of [-l / 2 - 0.02, l / 2 + 0.02]) b.box(x - 0.02, x + 0.02, y - 0.02, y + w + 0.03, 0, 0.24, { skip: 'z', cut: 1 })
  const g = b.hinge(name, 0, y, 0.22, () => {
    b.use('furn/oak', OAK).box(-l / 2, l / 2, -0.03, 0, 0, w, { cut: 0.6 })
    b.tint(mul(OAK, 0.8)).box(-l / 2 + 0.12, l / 2 - 0.12, -0.038, -0.03, 0.1, w - 0.1, { skip: 'Y', cut: 1 })
    b.use('brass').box(-0.08, 0.08, -0.055, -0.03, w - 0.09, w - 0.06, { cut: 1 })
    bedding(b, l - 0.08, w, 0, blanket)
  })
  g.rotation.x = -Math.PI / 2; g.userData.goal = g.rotation.x
  const at = g.position, down = () => g.userData.goal === 0
  const i = b.interact({ id: 'bed', x: 0, y: 0, z: 0, r: 1.5, label: () => down() ? 'Oberbett hochklappen' : 'Oberbett herunterklappen', on: () => { g.userData.goal = down() ? -Math.PI / 2 : 0; ctx.sound.play('door', { volume: 0.35 }) } })
  i.x = at.x + Math.sin(g.rotation.y) * 0.5; i.y = at.y - 0.1; i.z = at.z + Math.cos(g.rotation.y) * 0.5
}
/** Hanging curtain between x0 and x1 at depth z. */
export function drape(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number, tint: number, dir = 1) {
  const k = n(b, 5, 9, 15, 23), folds = Math.max(2, Math.round((x1 - x0) / 0.11)), row = (y: number, a: number) => Array.from({ length: k }, (_, i) => { const u = i / (k - 1); return [x0 + u * (x1 - x0), y, z + Math.sin(u * folds * Math.PI * 2) * a] as const })
  b.use('furn/damask', tint).sheet([row(y0, 0.028), row((y0 + y1) / 2, 0.022), row(y1, 0.012)], dir < 0)
  b.sheet([row(y0, 0.028), row(y1, 0.012)], dir > 0)
}
/** Folding washstand of polished mahogany with basin, taps and glass. */
export function washstand(b: Builder, tint = OAK, mirror = true) {
  b.use('furn/oak', tint).box(-0.3, 0.3, 0.05, 0.8, 0, 0.42, { skip: 'yz', cut: 1 })
  if (b.q.tier) { b.tint(mul(tint, 0.8)); b.box(-0.24, -0.02, 0.14, 0.68, 0.42, 0.432, { skip: 'z', cut: 2 }); b.box(0.02, 0.24, 0.14, 0.68, 0.42, 0.432, { skip: 'z', cut: 2 }) }
  b.use('furn/marble').box(-0.32, 0.32, 0.8, 0.83, 0, 0.45, { cut: 1 })
  b.use('gloss', 0xf4f4ee).at(0, 0.832, 0.22, () => b.lathe([[0.001, 0.004], [0.1, 0.006], [0.16, 0.014], [0.18, 0.02], [0.185, 0.0]], n(b, 8, 14, 20, 28), 1, 0.85))
  b.use('brass'); for (const x of [-0.1, 0.1]) b.tube([[x, 0.83, 0.06], [x, 0.93, 0.06], [x, 0.93, 0.13]], 0.011, n(b, 3, 5, 6, 8))
  if (mirror) { b.use('furn/oak', tint).box(-0.25, 0.25, 1.12, 1.78, 0, 0.03, { skip: 'z', cut: 2 }); b.use('hall/mirror').face([-0.2, 1.17, 0.032], [0.4, 0, 0], [0, 0.56, 0], 3) }
  b.solid(-0.3, 0.3, 0, 0.85, 0, 0.44); contact(b, 0, 0.22, 0.34, 0.27, 0.8)
}
export function wardrobe(b: Builder, w = 0.9, h = 2, tint = OAK) {
  b.use('furn/oak', tint).box(-w / 2, w / 2, 0.06, h, 0, 0.5, { skip: 'yz', cut: 0.9, turn: true }); b.box(-w / 2 - 0.03, w / 2 + 0.03, h, h + 0.07, 0, 0.54, { skip: 'z', cut: 1 })
  if (b.q.tier) { b.tint(mul(tint, 0.82)); for (const s of [-1, 1]) for (const [a, c] of [[0.18, 0.78], [0.88, h - 0.12]]) b.box(s > 0 ? 0.03 : -w / 2 + 0.06, s > 0 ? w / 2 - 0.06 : -0.03, a, c, 0.5, 0.514, { skip: 'z', cut: 2, turn: true }) }
  b.use('brass'); for (const s of [-1, 1]) b.ball(s * 0.03, 1, 0.53, 0.016, 6)
  b.solid(-w / 2, w / 2, 0, h, 0, 0.5); contact(b, 0, 0.25, w / 2 + 0.06, 0.32, 0.9)
}
export function sofa(b: Builder, l = 1.7, fabric = 0x7c3438) {
  b.use('furn/oak', OAK).box(-l / 2, l / 2, 0.08, 0.3, 0.02, 0.62, { skip: 'y', cut: 1 })
  b.use('furn/damask', fabric).box(-l / 2 + 0.03, l / 2 - 0.03, 0.3, 0.45, 0.04, 0.66, { skip: 'y', cut: 0.7 })
  b.at(0, 0.44, 0.06, () => b.box(-l / 2 + 0.03, l / 2 - 0.03, 0, 0.5, 0, 0.13, { skip: 'yz', cut: 0.7 }), 0, -0.14)
  for (const s of [-1, 1]) b.at(s * (l / 2 - 0.02), 0.56, 0.04, () => b.cyl(0, 0, 0, 0.075, 0.075, 0.6, n(b, 6, 9, 12, 16)), 0, Math.PI / 2)
  b.solid(-l / 2, l / 2, 0, 0.8, 0, 0.66); contact(b, 0, 0.34, l / 2 + 0.08, 0.42, 0.9)
}
/** Table in the middle of the room, centred on the origin. */
export function table(b: Builder, w: number, d: number, o: { top?: number; mat?: string; cloth?: boolean; h?: number } = {}) {
  const h = o.h ?? 0.75
  b.use(o.cloth ? 'hall/linen' : o.mat ?? 'furn/oak', o.top ?? OAK).box(-w / 2, w / 2, h - 0.035, h, -d / 2, d / 2, { cut: 0.9 })
  if (o.cloth) b.box(-w / 2, w / 2, h - 0.25, h - 0.03, -d / 2, d / 2, { skip: 'yY', cut: 0.9 })
  b.use(o.mat ?? 'furn/oak', o.cloth ? OAK : o.top ?? OAK)
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) for (const z of [-d / 2 + 0.08, d / 2 - 0.08]) b.box(x - 0.03, x + 0.03, 0, h - 0.03, z - 0.03, z + 0.03, { skip: 'yY', cut: 2 })
  b.solid(-w / 2, w / 2, 0, h, -d / 2, d / 2); contact(b, 0, 0, w / 2 + 0.1, d / 2 + 0.1, 0.8)
}
/** Long plain bench along x. */
export function bench(b: Builder, l: number, tint = 0xb58d63) { b.use('furn/oak', tint).box(-l / 2, l / 2, 0.42, 0.46, -0.14, 0.14, { cut: 1 }); for (const x of [-l / 2 + 0.15, l / 2 - 0.15]) b.box(x - 0.025, x + 0.025, 0, 0.42, -0.12, 0.12, { skip: 'yY', cut: 2 }); b.solid(-l / 2, l / 2, 0, 0.45, -0.14, 0.14); contact(b, 0, 0, l / 2, 0.2, 0.7) }
export const chair = (b: Builder, x: number, z: number, yaw: number, fabric = 0x6f2f30) => b.at(x, 0, z, () => { sideChair(b, fabric); b.solid(-0.22, 0.22, 0, 0.9, -0.22, 0.22) }, yaw)
/** Counter or cupboard along the wall with doors below. */
export function counter(b: Builder, l: number, o: { d?: number; h?: number; body?: number; top?: string; ttint?: number } = {}) {
  const d = o.d ?? 0.6, h = o.h ?? 0.9, body = o.body ?? WHITE
  b.use('paint', body).box(-l / 2, l / 2, 0.06, h - 0.04, 0, d, { skip: 'yYz', cut: 0.9 })
  b.use(o.top ?? 'furn/oak', o.ttint ?? 0xd8b48a).box(-l / 2 - 0.01, l / 2 + 0.01, h - 0.04, h, 0, d + 0.03, { skip: 'z', cut: 0.9 })
  if (b.q.tier) { const k = Math.max(1, Math.round(l / 0.55)); for (let i = 0; i < k; i++) { const x = -l / 2 + ((i + 0.5) * l) / k; b.use('paint', mul(body, 0.9)).box(x - l / k / 2 + 0.035, x + l / k / 2 - 0.035, 0.14, h - 0.12, d, d + 0.014, { skip: 'z', cut: 2 }); b.use('brass').ball(x + l / k / 2 - 0.08, h - 0.3, d + 0.03, 0.014, 5) } }
  b.solid(-l / 2, l / 2, 0, h, 0, d); contact(b, 0, d / 2, l / 2 + 0.06, d / 2 + 0.1, 0.85)
}
/** Open shelves along the wall, filled by `fill(x, y, width, index)`. */
export function shelves(b: Builder, l: number, o: { h?: number; d?: number; rows?: number; tint?: number; fill?: (x: number, y: number, w: number, i: number) => void } = {}) {
  const h = o.h ?? 2, d = o.d ?? 0.42, rows = o.rows ?? 5, k = Math.max(1, Math.round(l / 0.9))
  b.use('furn/oak', o.tint ?? 0xc79f74)
  for (let j = 0; j < rows; j++) { const y = 0.12 + (j * (h - 0.16)) / (rows - 1); b.box(-l / 2, l / 2, y, y + 0.025, 0, d, { skip: 'z', cut: 1 }) }
  for (let i = 0; i <= k; i++) { const x = -l / 2 + (i * l) / k; b.box(x - 0.015, x + 0.015, 0, h, 0, d, { skip: 'yz', cut: 1.2 }) }
  let c = 0
  if (o.fill) for (let j = 0; j < rows - 1; j++) for (let i = 0; i < k; i++) o.fill(-l / 2 + ((i + 0.5) * l) / k, 0.145 + (j * (h - 0.16)) / (rows - 1), l / k - 0.05, c++)
  b.solid(-l / 2, l / 2, 0, h, 0, d); contact(b, 0, d / 2, l / 2 + 0.05, d / 2 + 0.1, 0.9)
}
export const FILL = {
  linen: (b: Builder) => (x: number, y: number, w: number, i: number) => { const m = Math.max(1, Math.floor(w / 0.36)); for (let j = 0; j < m; j++) { const h = 0.1 + 0.18 * hash(i * 3 + j), X = x - w / 2 + ((j + 0.5) * w) / m; b.use('hall/linen', mul(i % 5 === 3 ? 0xb9c4cf : 0xf2eee4, 0.9 + 0.1 * hash(i + j))).box(X - 0.15, X + 0.15, y, y + h, 0.05, 0.37, { skip: 'yz', cut: 1 }); if (b.q.tier) { b.tint(0xcfc8b8); for (let q = 0.05; q < h; q += 0.05) b.box(X - 0.151, X + 0.151, y + q, y + q + 0.006, 0.05, 0.373, { skip: 'yYz', cut: 2 }) } } },
  crock: (b: Builder) => (x: number, y: number, w: number, i: number) => { const m = Math.max(1, Math.floor(w / 0.24)), s = n(b, 6, 9, 12, 16); for (let j = 0; j < m; j++) { const X = x - w / 2 + ((j + 0.5) * w) / m, q = hash(i * 7 + j); b.use('gloss', i % 3 === 1 ? 0xdfe6ee : 0xf6f3ea); if (q > 0.45) b.at(X, y, 0.22, () => b.lathe([[0.05, 0], [0.1, 0.01], [0.105, 0.06 + q * 0.1], [0.09, 0.062 + q * 0.1], [0.001, 0.05 + q * 0.1]], s)); else b.at(X, y, 0.22, () => b.lathe([[0.035, 0], [0.055, 0.04], [0.05, 0.1], [0.03, 0.14], [0.034, 0.17], [0.001, 0.17]], s)) } },
  bottles: (b: Builder, tint = 0x2c4a2e) => (x: number, y: number, w: number, i: number) => { const m = Math.max(1, Math.floor(w / 0.1)), s = n(b, 4, 6, 8, 10); b.use('gloss'); for (let r = 0; r < (b.q.tier > 1 ? 2 : 1); r++) for (let j = 0; j < m; j++) { if (hash(i * 11 + j + r * 50) < 0.12) continue; b.tint(mul(tint, 0.8 + 0.5 * hash(i + j))).at(x - w / 2 + ((j + 0.5) * w) / m, y, 0.3 - r * 0.13, () => b.lathe([[0.036, 0], [0.038, 0.16], [0.014, 0.23], [0.014, 0.3], [0.001, 0.3]], s)) } },
  tins: (b: Builder) => (x: number, y: number, w: number, i: number) => { const m = Math.max(1, Math.floor(w / 0.17)), P = [0xa33a2c, 0x2d5b7a, 0xb88a32, 0x46663f, 0xd6cdb4]; for (let j = 0; j < m; j++) { const X = x - w / 2 + ((j + 0.5) * w) / m, c = P[(i + j * 2) % 5], h = 0.12 + 0.1 * hash(i); b.use('paint', c); if (i % 2) b.cyl(X, y, 0.2, 0.065, 0.065, h, n(b, 6, 9, 12, 16)); else b.box(X - 0.07, X + 0.07, y, y + h, 0.1, 0.34, { skip: 'yz', cut: 1 }) } },
  books: (b: Builder) => (x: number, y: number, w: number, i: number) => { b.use('matte'); const P = [0x5a2420, 0x27402f, 0x20314e, 0x6e5228, 0x3a2a22, 0x7c6a4a]; let X = x - w / 2, j = 0; while (X < x + w / 2 - 0.05) { const t = 0.025 + 0.03 * hash(i * 13 + j), h = 0.2 + 0.09 * hash(i * 5 + j * 3); if (hash(i + j * 7) > 0.06) b.tint(P[Math.floor(hash(i * 3 + j) * 6)]).box(X, X + t, y, y + h, 0.1, 0.3, { skip: 'yz' + (b.q.tier ? '' : 'xX'), cut: 1 }); X += t + 0.003; j++ } },
  mixed: (b: Builder) => (x: number, y: number, w: number, i: number) => { b.use('furn/oak', [0xb98f60, 0x8f6a45, 0xa87c50][i % 3]).box(x - w * 0.42, x + w * 0.3, y, y + 0.18 + 0.12 * hash(i), 0.05, 0.36, { skip: 'yz', cut: 1 }) },
}
export function crate(b: Builder, x: number, y: number, z: number, s = 0.6, seed = 1) {
  const w = s * (0.9 + 0.3 * hash(seed)), h = s * (0.75 + 0.25 * hash(seed + 3)), d = s * 0.85
  b.at(x, y, z, () => {
    b.use('furn/oak', mul(0xcaa577, 0.8 + 0.3 * hash(seed + 9))).box(-w / 2, w / 2, 0, h, -d / 2, d / 2, { skip: 'y', cut: 1 })
    if (b.q.tier) { b.tint(0xa9835a); for (const k of [-w / 2 + 0.04, w / 2 - 0.04]) for (const q of [-1, 1]) b.box(k - 0.04, k + 0.04, 0, h, q > 0 ? d / 2 : -d / 2 - 0.015, q > 0 ? d / 2 + 0.015 : -d / 2, { skip: 'yY', cut: 2 }); for (const k of [0.04, h - 0.04]) b.box(-w / 2, w / 2, k - 0.035, k + 0.035, d / 2, d / 2 + 0.016, { skip: 'z', cut: 2 }) }
    b.solid(-w / 2, w / 2, 0, h, -d / 2, d / 2); if (y < 0.01) contact(b, 0, 0, w / 2 + 0.07, d / 2 + 0.07, 0.9)
  })
  return h
}
export function trunk(b: Builder, x: number, y: number, z: number, seed = 1, yaw = 0) {
  const w = 0.85 + 0.2 * hash(seed), c = [0x5e3b24, 0x2e3a33, 0x6d5130, 0x3a2d28][Math.floor(hash(seed + 2) * 4)], h = 0.48
  b.at(x, y, z, () => {
    b.use('dining/leather', c).box(-w / 2, w / 2, 0, h, -0.27, 0.27, { skip: 'y', cut: 1 })
    b.use('furn/oak', 0xc39a68); for (const k of [-0.5, -0.17, 0.17, 0.5]) { b.box(k * w - 0.02, k * w + 0.02, 0, h + 0.012, -0.282, 0.282, { skip: 'y', cut: 2 }) }
    b.use('brass'); for (const k of [-1, 1]) b.box(k * w * 0.33 - 0.03, k * w * 0.33 + 0.03, h - 0.14, h - 0.04, 0.27, 0.295, { skip: 'z', cut: 2 })
    b.solid(-w / 2, w / 2, 0, h, -0.28, 0.28); if (y < 0.01) contact(b, 0, 0, w / 2 + 0.06, 0.34, 0.9)
  }, yaw)
  return h + 0.01
}
export function sack(b: Builder, x: number, y: number, z: number, seed = 1, tint = 0xb9a078, s = 1) {
  const k = n(b, 6, 9, 13, 18)
  b.use('matte', mul(tint, 0.85 + 0.25 * hash(seed))).at(x, y, z, () => b.lathe([[0.2, 0], [0.27, 0.1], [0.28, 0.32], [0.22, 0.52], [0.06, 0.62], [0.075, 0.68], [0.1, 0.74], [0.001, 0.72]], k, 1, 0.8), hash(seed) * 6, (hash(seed + 1) - 0.5) * 0.25, (hash(seed + 4) - 0.5) * 0.25, s)
}
export function barrel(b: Builder, x: number, y: number, z: number, s = 1, lying = false) {
  const k = n(b, 7, 11, 16, 22)
  b.at(x, lying ? y + 0.29 * s : y, z, () => b.at(0, 0, lying ? -0.42 : 0, () => {
    b.use('furn/oak', 0xa67c50).lathe([[0.001, 0.03], [0.23, 0.03], [0.24, 0], [0.285, 0.2], [0.3, 0.42], [0.285, 0.64], [0.24, 0.84], [0.23, 0.81], [0.001, 0.81]], k)
    b.use('iron', 0x8a8a88); for (const [r, h] of [[0.262, 0.1], [0.296, 0.28], [0.296, 0.53], [0.262, 0.72]]) b.lathe([[r + 0.004, h], [r + 0.008, h + 0.045]], k)
  }, 0, lying ? Math.PI / 2 : 0), 0, 0, 0, s)
  if (!lying) b.solid(x - 0.28 * s, x + 0.28 * s, y, y + 0.8 * s, z - 0.28 * s, z + 0.28 * s)
  if (y < 0.01) contact(b, x, z, 0.36 * s, 0.4 * s, 0.9)
}
/** Heap of coal against the wall. */
export function coal(b: Builder, w: number, d: number, h: number, seed = 1) {
  const u = n(b, 8, 12, 18, 26), v = n(b, 6, 9, 13, 18)
  b.use('boiler/coal').sheet(Array.from({ length: v }, (_, j) => Array.from({ length: u }, (_, i) => { const X = i / (u - 1), Z = j / (v - 1), k = Math.sin(X * Math.PI) ** 0.5; return [(X - 0.5) * w, Math.max(-0.02, h * (1 - Z) * (0.55 + 0.45 * k) * (0.8 + 0.4 * hash(i * 7 + j * 13 + seed))), Z * d] as const })), true)
  b.solid(-w / 2, w / 2, 0, h, 0, d * 0.6)
}
export function bath(b: Builder) {
  b.use('gloss', 0xf3f2ea)
  const k = n(b, 12, 18, 26, 36), e = (sx: number, sz: number, y: number) => Array.from({ length: k + 1 }, (_, i) => { const a = (i / k) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3); return [c * q * sx, y, 0.4 + s * q * sz] as const })
  b.sheet([e(0.68, 0.24, 0.1), e(0.8, 0.34, 0.4), e(0.84, 0.38, 0.58), e(0.8, 0.345, 0.6), e(0.76, 0.3, 0.42), e(0.6, 0.2, 0.2), e(0.01, 0.01, 0.19)], true)
  b.use('brass'); for (const z of [0.3, 0.5]) b.tube([[0.95, 0.3, z], [0.95, 0.78, z], [0.82, 0.78, z]], 0.016, n(b, 4, 5, 6, 8))
  for (const x of [-0.55, 0.55]) for (const z of [0.16, 0.62]) b.ball(x, 0.06, z, 0.05, 6)
  b.solid(-0.85, 0.85, 0, 0.6, 0, 0.8); contact(b, 0, 0.4, 0.9, 0.5, 0.9)
}
export function closet(b: Builder) {
  const k = n(b, 8, 12, 16, 22)
  b.use('gloss', 0xf3f2ea).at(0, 0, 0.38, () => b.lathe([[0.13, 0], [0.11, 0.08], [0.1, 0.18], [0.18, 0.36], [0.2, 0.4], [0.17, 0.4], [0.1, 0.24], [0.001, 0.2]], k, 0.9, 1.15))
  b.use('furn/oak', OAK).at(0, 0.41, 0.38, () => b.lathe([[0.15, 0.02], [0.2, 0.02], [0.21, 0], [0.14, 0]].reverse() as [number, number][], k, 0.9, 1.15))
  b.box(-0.24, 0.24, 1.7, 2, 0.02, 0.22, { skip: 'z', cut: 1 }); b.use('brass').rod([0, 1.7, 0.1], [0, 0.45, 0.1], 0.018, 5); b.rod([0.18, 1.72, 0.14], [0.18, 1.2, 0.14], 0.004, 3)
  b.solid(-0.22, 0.22, 0, 0.5, 0, 0.66); contact(b, 0, 0.36, 0.26, 0.34, 0.8)
}
/** Cooking range with pots. */
export function range(b: Builder, l = 1.8) {
  b.use('iron').box(-l / 2, l / 2, 0.08, 0.86, 0, 0.75, { skip: 'yz', cut: 0.9 }); b.use('steel', 0x8a8c8e).box(-l / 2 - 0.02, l / 2 + 0.02, 0.86, 0.9, 0, 0.78, { cut: 1 })
  const k = Math.max(1, Math.round(l / 0.6)), s = n(b, 7, 11, 16, 22)
  for (let i = 0; i < k; i++) { const x = -l / 2 + ((i + 0.5) * l) / k; b.use('iron', 0xb0b0b0).box(x - 0.23, x + 0.23, 0.2, 0.68, 0.75, 0.775, { skip: 'z', cut: 2 }); b.use('steel').rod([x - 0.16, 0.6, 0.81], [x + 0.16, 0.6, 0.81], 0.011, 5); if (i % 3 !== 2) b.use('brass', 0xf0b898).at(x, 0.9, 0.36, () => b.lathe([[0.15, 0], [0.16, 0.02], [0.16, 0.2], [0.15, 0.2], [0.14, 0.02], [0.001, 0.02]], s)) }
  b.use('brass').rod([-l / 2, 0.98, 0.82], [l / 2, 0.98, 0.82], 0.016, 6)
  b.solid(-l / 2, l / 2, 0, 0.95, 0, 0.8); contact(b, 0, 0.4, l / 2 + 0.06, 0.46, 0.9)
}
/** Pump, dynamo or winch: a casing on a bed plate with wheel and pipes. Centred on the origin. */
export function machine(b: Builder, seed = 1, s = 1) {
  const k = n(b, 9, 14, 20, 28), kind = Math.floor(hash(seed) * 3), G = [0x4c5f55, 0x5b6068, 0x6b5a46][kind]
  b.at(0, 0, 0, () => {
    b.use('iron').box(-0.75, 0.75, 0, 0.12, -0.42, 0.42, { skip: 'y', cut: 1 })
    b.use('paint', G)
    if (kind === 0) { b.at(-0.55, 0.52, 0, () => b.cyl(0, 0, 0, 0.36, 0.36, 0.7, k), 0, 0, -Math.PI / 2); b.use('brass').at(0.16, 0.52, 0, () => b.cyl(0, 0, 0, 0.16, 0.16, 0.2, k), 0, 0, -Math.PI / 2) }
    else if (kind === 1) { for (const x of [-0.4, 0.1]) { b.use('paint', G).cyl(x, 0.12, 0, 0.2, 0.2, 0.75, k); b.use('steel').cyl(x, 0.87, 0, 0.05, 0.05, 0.3, 8); b.use('paint', G).cyl(x, 1.17, 0, 0.17, 0.17, 0.35, k) } }
    else { b.box(-0.5, 0.2, 0.12, 0.72, -0.3, 0.3, { skip: 'y', cut: 1 }); b.use('steel').at(-0.15, 0.72, -0.34, () => b.cyl(0, 0, 0, 0.18, 0.18, 0.68, k), 0, Math.PI / 2) }
    b.use('iron', 0xa0a0a0).at(0.5, 0.56, -0.05, () => { b.lathe([[0.36, -0.04], [0.42, -0.04], [0.42, 0.04], [0.36, 0.04], [0.36, -0.04]], k); for (let i = 0; i < 3; i++) b.at(0, 0, 0, () => b.rod([-0.37, 0, 0], [0.37, 0, 0], 0.025, 5), (i * Math.PI) / 3) }, 0, Math.PI / 2)
    b.use('brass', 0xeab898).tube([[-0.3, 0.9, -0.2], [-0.3, 1.9, -0.2], [-0.3, 2.3, -0.3]], 0.045, n(b, 5, 7, 9, 12)); b.solid(-0.75, 0.85, 0, 1.4, -0.42, 0.42); contact(b, 0, 0, 0.9, 0.52, 0.95)
  }, 0, 0, 0, s)
}
/** Round ship's window in the wall plane, seen along -z from the room (place at the wall, facing the room). */
export function porthole(b: Builder, y: number, day: number, r = 0.2) {
  const k = n(b, 10, 16, 24, 32)
  b.at(0, y, 0, () => {
    b.use('lit', day).disc(0, 0.004, 0, r, k)
    b.use('brass').lathe([[r + 0.05, 0], [r + 0.035, 0.04], [r - 0.005, 0.035], [r - 0.012, 0.004]], k)
    if (b.q.tier) for (const a of [0.6, 2.6, 4.4]) b.ball(Math.cos(a) * (r + 0.04), 0.045, Math.sin(a) * (r + 0.04), 0.02, 6)
  }, 0, Math.PI / 2)
}
/** Small ceiling lamp of cabins; adds its light. */
export function bulb(b: Builder, x: number, y: number, z: number, k = 1.5, color = 0xffd6a0, r = 6) {
  const s = n(b, 6, 9, 12, 16)
  b.use('brass').at(x, y, z, () => b.lathe([[0.03, -0.05], [0.09, -0.02], [0.08, 0]], s)); b.use('lamp', 0xffe6c0).ball(x, y - 0.1, z, 0.065, s); b.lamp(x, y - 0.2, z, k, color, r)
}
