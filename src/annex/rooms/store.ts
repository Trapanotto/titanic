/** Provision store on the orlop deck: six bays along a gangway, from fruit to mineral water. */
import { material, type Builder, type Proto } from '../../core/kit.ts'
import { Faces } from '../../world/bridgeKit.ts'
import { contact, finish, hash, mul } from '../../world/furniture.ts'
import '../mats.ts'
import * as P from '../props.ts'
import { exit, shell, station } from '../room.ts'

const PI = Math.PI, HP = PI / 2
material('store/rind', { meters: 0.5, bump: 0.6, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float n=fbm(p*5.,vec2(5.)), g=fbm(p*50.,vec2(50.)), w=abs(sin((p.x+p.y)*25.1327))*abs(sin((p.x-p.y)*25.1327));
  c=vec3(.80,.72,.56)*(.72+.4*n)*(.88+.2*g); c*=1.-.1*smoothstep(.3,.0,w); h=.002*g+.0015*w; r=.55+.25*n; m=0.; }` })
material('store/churn', { color: 0xb9bdbd, rough: 0.36, metal: 0.55 })

/** Room and the front edge of the bays. Three bays each side; partitions between. */
const X = 7.3, Z = 4.875, H = 2.56, F = 1.85, PX = [-7.3, -2.45, 2.4, 7.3]
let faces: Faces
const k4 = (b: Builder, a: number, c: number, d: number, e: number) => [a, c, d, e][b.q.tier]

/** Open crate with slatted sides; `fill` gets the inner half sizes and the height of the goods. */
function box(b: Builder, w: number, h: number, d: number, seed = 1) {
  const t = b.q.tier, T = mul(0xd0a878, 0.82 + 0.3 * hash(seed))
  b.use('furn/oak', mul(T, 0.5)).box(-w / 2 + 0.012, w / 2 - 0.012, 0, 0.02, -d / 2 + 0.012, d / 2 - 0.012, { skip: 'y', cut: 1 })
  const n = k4(b, 1, 2, 3, 3), s = h / n
  for (let i = 0; i < n; i++) { const a = i * s + 0.004, c = (i + 1) * s - (t ? 0.016 : 0); b.tint(mul(T, 0.9 + 0.16 * hash(seed + i))).box(-w / 2, w / 2, a, c, d / 2 - 0.014, d / 2, { cut: 1, skip: 'yxX' }).box(-w / 2, w / 2, a, c, -d / 2, -d / 2 + 0.014, { cut: 1, skip: 'yxX' }).box(-w / 2, -w / 2 + 0.014, a, c, -d / 2, d / 2, { cut: 1, skip: 'yzZ' }).box(w / 2 - 0.014, w / 2, a, c, -d / 2, d / 2, { cut: 1, skip: 'yzZ' }) }
  if (t > 1) for (const x of [-1, 1]) for (const z of [-1, 1]) b.tint(mul(T, 0.8)).box(x * (w / 2 - 0.02) - 0.02, x * (w / 2 - 0.02) + 0.02, 0, h, z * d / 2 - 0.012, z * d / 2 + 0.012, { skip: 'yY', cut: 1 })
}
type Kind = 'apple' | 'orange' | 'lemon' | 'pear' | 'potato' | 'onion' | 'cabbage' | 'turnip' | 'tomato'
const HUES: Record<Kind, number[]> = { apple: [0xb83a28, 0xc85a2e, 0x9cae42, 0xa82c24], orange: [0xe08a24, 0xe89a30], lemon: [0xe8cf48, 0xdcc03c], pear: [0xa8aa4a, 0xbba650], potato: [0x9c7c54, 0xa88a60], onion: [0xb8783c, 0xc48c50], cabbage: [0x6e9450, 0x86a860], turnip: [0xe6dccc, 0xc8a0b4], tomato: [0xa83424, 0xb8482a] }
/** Loose fruit in rows, each layer shifted. */
function heap(b: Builder, kind: Kind, w: number, d: number, y: number, seed: number, r: number) {
  // Fewer and larger pieces on small devices
  if (r < 0.08) r *= k4(b, 1.65, 1.5, 1, 1)
  const n = k4(b, 5, 6, 6, 10), dome = k4(b, 2, 2, 2, 4), nx = Math.max(1, Math.floor(w / (2 * r))), nz = Math.max(1, Math.floor(d / (2 * r))), sy = kind === 'pear' ? 1.25 : kind === 'lemon' || kind === 'potato' ? 0.8 : kind === 'onion' ? 0.85 : 0.94
  b.use('matte', mul(HUES[kind][0], 0.35)).face([-w / 2, y - r * 0.3, d / 2], [w, 0, 0], [0, 0, -d], 1)
  b.use(kind === 'potato' || kind === 'onion' || kind === 'cabbage' ? 'matte' : 'dining/leather')
  const one = (i: number, x: number, yy: number, z: number) => { const s = seed + i * 7.3; b.tint(mul(HUES[kind][Math.floor(hash(s) * HUES[kind].length)], 0.85 + 0.3 * hash(s + 2))); b.at(x + (hash(s + 1) - 0.5) * r * 0.25, yy + (hash(s + 3) - 0.5) * r * 0.3, z + (hash(s + 4) - 0.5) * r * 0.25, () => { const q = r * (0.94 + 0.14 * hash(s + 5)); b.lathe(Array.from({ length: dome + 1 }, (_, j) => { const a = -0.25 + (j / dome) * (HP + 0.25); return [Math.max(1e-4, Math.cos(a) * q), Math.sin(a) * q * sy] as const }), n, kind === 'potato' || kind === 'lemon' ? 1.25 : 1) }, hash(s) * 6, 0.3 * hash(s + 7), 0.2) }
  let c = 0
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) one(c++, (i + 0.5 - nx / 2) * 2 * r, y, (j + 0.5 - nz / 2) * 2 * r)
  if (b.q.tier > 1) for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) if (hash(seed + i * 5 + j) > 0.3) one(c++, (i + 1 - nx / 2) * 2 * r, y + r * 1.3, (j + 1 - nz / 2) * 2 * r)
}
const crateOf = (b: Builder, kind: Kind, r: number, seed: number, w = 0.62, h = 0.3, d = 0.44) => b.proto(() => { box(b, w, h, d, seed); heap(b, kind, w - 0.04, d - 0.04, h - r * (r > 0.08 ? 0.25 : 0.75), seed, r) })
/** Sloping display racks for two rows of crates against a wall: front row low, back row high. */
function tiers(b: Builder, l: number, goods: Proto[], seed: number) {
  const n = Math.floor(l / 0.7)
  b.use('furn/oak', 0xa8835a)
  for (const [y, z0, z1] of [[0.3, 0.84, 1.3], [0.76, 0.43, 0.89], [1.22, 0.02, 0.48]]) {
    b.at(0, y, z0, () => { b.use('furn/oak', 0xb08a60).box(-l / 2, l / 2, -0.03, 0, 0, z1 - z0, { skip: 'zxX', cut: 1 }) }, 0, 0.3)
    for (let i = 0; i < n; i++) b.stamp(goods[Math.floor(hash(seed + i * 3 + y * 11) * goods.length * 0.99)], -l / 2 + ((i + 0.5) * l) / n, y - 0.065, (z0 + z1) / 2 - 0.01, 0, 1, 0.3)
  }
  for (let i = 0; i <= 3; i++) { const x = -l / 2 + (i * l) / 3; b.use('furn/oak', 0x8f6c48).box(x - 0.03, x + 0.03, 0, 1.2, 0.02, 0.1, { skip: 'yz', cut: 1 }).box(x - 0.03, x + 0.03, 0, 0.6, 0.55, 0.62, { skip: 'yY', cut: 1 }).box(x - 0.03, x + 0.03, 0, 0.15, 1.16, 1.24, { skip: 'yY', cut: 1 }) }
  b.solid(-l / 2, l / 2, 0, 1.7, 0, 1.28); contact(b, 0, 0.62, l / 2 + 0.05, 0.75)
}
function wheel(b: Builder, r: number, h: number, tint: number, cut = false) {
  const n = k4(b, 8, 12, 20, 32), a0 = cut ? 0.5 : 0, arc = cut ? 2 * PI - 0.9 : 2 * PI, e = Math.min(0.02, h * 0.2)
  b.use('store/rind', tint).lathe(b.q.tier ? [[0.001, 0], [r - e, 0], [r, e], [r, h - e], [r - e, h], [0.001, h]] : [[r, 0], [r, h], [0.001, h]], n, 1, 1, arc, a0)
  if (cut) { b.use('matte', 0xf0d890); for (const [a, s] of [[a0, 1], [a0 + arc, -1]]) { const c = Math.cos(a) * r, q = Math.sin(a) * r; if (s > 0) b.face([0, 0, 0], [c, 0, q], [0, h, 0], 1); else b.face([c, 0, q], [-c, 0, -q], [0, h, 0], 1) } }
}
function churn(b: Builder) {
  const n = k4(b, 8, 12, 18, 28)
  b.use('store/churn').lathe(!b.q.tier ? [[0.17, 0], [0.17, 0.46], [0.1, 0.6], [0.125, 0.71], [0.118, 0.735], [0.001, 0.77]] : [[0.001, 0.01], [0.165, 0.01], [0.17, 0], [0.175, 0.03], [0.17, 0.05], [0.17, 0.46], [0.15, 0.53], [0.1, 0.6], [0.098, 0.66], [0.125, 0.7], [0.125, 0.715], [0.118, 0.715], [0.118, 0.735], [0.05, 0.75], [0.03, 0.76], [0.03, 0.78], [0.001, 0.785]], n)
  if (b.q.tier) b.lathe([[0.172, 0.43], [0.177, 0.44], [0.172, 0.45]], n); b.use('brass').box(-0.05, 0.05, 0.28, 0.34, 0.17, 0.178, { skip: 'z', cut: 1 })
  b.use('store/churn'); for (const s of [-1, 1]) b.tube([[s * 0.145, 0.54, 0], [s * 0.2, 0.56, 0], [s * 0.19, 0.64, 0], [s * 0.1, 0.645, 0]], 0.009, k4(b, 3, 4, 6, 7))
}
/** Bottle lying or standing; foil and label. */
function bottle(b: Builder, glass: number, foil: number, wine: boolean) {
  const n = k4(b, 4, 6, 9, 12)
  b.use('gloss', glass).lathe(wine ? [[0.001, 0.008], [0.034, 0], [0.037, 0.01], [0.037, 0.18], [0.03, 0.205], [0.014, 0.23], [0.0135, 0.25]] : [[0.001, 0.004], [0.03, 0], [0.033, 0.01], [0.033, 0.12], [0.026, 0.155], [0.013, 0.19], [0.013, 0.215]], n)
  b.use('paint', foil).lathe(wine ? [[0.0145, 0.245], [0.0155, 0.3], [0.001, 0.302]] : [[0.016, 0.21], [0.016, 0.228], [0.001, 0.23]], n)
  if (b.q.tier) b.use('matte', wine ? 0xefe4c8 : 0xf6f2e6).lathe([[wine ? 0.0378 : 0.0338, 0.05], [wine ? 0.0378 : 0.0338, wine ? 0.13 : 0.1]], n)
}
/** Bin rack for wine: bottles lie with their necks to the front. */
function wine(b: Builder, l: number) {
  const t = b.q.tier, cells = Math.round(l / 0.62), w = l / cells, d = 0.36, kinds = [[0x24381f, 0x8c2420], [0x1c2c18, 0xc49a3c], [0x4a5a26, 0xe8e0c8], [0x2a1a14, 0x5a1a1a]].map(([g, f]) => b.proto(() => b.at(0, 0, 0, () => { const n = k4(b, 4, 5, 6, 11); b.use('gloss', g).lathe([[0.037, 0.13], [0.037, 0.18], [0.014, 0.23]], n); b.use('paint', f).lathe([[0.015, 0.225], [0.0155, 0.3], [0.001, 0.302]], n) }, 0, HP)))
  b.use('furn/oak', 0x9c7650)
  for (let j = 0; j <= 3; j++) b.box(-l / 2, l / 2, 0.1 + j * 0.62, 0.13 + j * 0.62, 0, d, { skip: 'z', cut: 1 })
  for (let i = 0; i <= cells; i++) { const x = -l / 2 + i * w; b.box(x - 0.016, x + 0.016, 0, 1.99, 0, d, { skip: 'yz', cut: 1.2 }) }
  b.use('matte', 0x241812).face([-l / 2, 0.1, 0.01], [l, 0, 0], [0, 1.88, 0], 1)
  for (let j = 0; j < 3; j++) for (let i = 0; i < cells; i++) {
    const x0 = -l / 2 + (i + 0.5) * w, y0 = 0.13 + j * 0.62, hw = w / 2 - 0.02, hh = 0.29
    b.use('furn/oak', 0xb08a60); for (const s of [-1, 1]) b.at(x0, y0 + hh, 0, () => b.box(-Math.hypot(hw, hh), Math.hypot(hw, hh), -0.008, 0.008, 0.02, d, { skip: 'zxX', cut: 1 }), 0, 0, s * Math.atan2(hh, hw))
    // Four triangular bins
    const p = kinds[Math.floor(hash(i * 5 + j * 3) * 4)], r = 0.041, put = (x: number, y: number) => { if (hash(x * 91 + y * 57 + i) > k4(b, 0.45, 0.5, 0.08, 0.08)) b.stamp(p, x0 + x, y0 + y, 0.035 + 0.02 * hash(x * 33 + y), 0) }
    const rows = t ? 3 : 1
    for (let q = 0; q < rows; q++) { const m = (t ? 5 : 3) - q * 2; for (let e = 0; e < m; e++) put((e - (m - 1) / 2) * 2 * r, r + q * r * 1.75) ; for (let e = 0; e < Math.max(1, m - 2); e++) put((e - (Math.max(1, m - 2) - 1) / 2) * 2 * r, hh + 0.07 + (2 - q) * r * 0 + q * r * 1.8 + (q ? 0.0 : 0.0)) }
    for (const s of [-1, 1]) { put(s * (hw - r), hh); put(s * (hw - r), hh + 0.085); put(s * (hw - r), hh - 0.085); if (t) { put(s * (hw - r * 3), hh + 0.02) } }
  }
  b.solid(-l / 2, l / 2, 0, 2, 0, d); contact(b, 0, d / 2, l / 2 + 0.05, d / 2 + 0.12)
}
function bays(b: Builder) {
  // --- Partitions: posts with boards below and battens above, sign over each bay
  const names = [['obst', 'milch', 'wein'], ['gemuese', 'kaese', 'wasser']]
  for (const s of [-1, 1]) {
    for (let i = 1; i < 3; i++) {
      const x = PX[i], z0 = s * F, z1 = s * Z, a = Math.min(z0, z1), c = Math.max(z0, z1)
      b.use('furn/oak', 0xa8835a).box(x - 0.05, x + 0.05, 0, H, z0 - 0.05, z0 + 0.05, { skip: 'yY', cut: 1 }); b.use('paint', 0xe2dcc8).box(x - 0.02, x + 0.02, 0, 1.1, a, c, { skip: 'yzZ', cut: 1 }); b.use('furn/oak', 0xa8835a).box(x - 0.035, x + 0.035, 1.1, 1.16, a, c, { skip: 'zZ', cut: 1 })
      for (let z = a + 0.12; z < c; z += b.q.tier ? 0.15 : 0.45) b.box(x - 0.012, x + 0.012, 1.16, H, z - 0.03, z + 0.03, { skip: 'yY', cut: 1.4 })
      b.solid(x - 0.05, x + 0.05, 0, H, a, c)
    }
    for (let i = 0; i < 3; i++) {
      const x0 = PX[2 - i], x1 = PX[3 - i], m = (x0 + x1) / 2
      b.use('furn/oak', 0xa8835a).box(x0, x1, H - 0.34, H - 0.1, s * F - 0.03, s * F + 0.03, { skip: 'xX', cut: 1 })
      faces.put(names[s < 0 ? 0 : 1][i], m, H - 0.22, s * (F - 0.034), 1.5, 0.19, [0.62, 0, 0.04], s > 0 ? PI : 0)
    }
  }
}
/** A bay in its own frame: back wall at z = 0, opening at z = 3. */
function goods(b: Builder, which: string, l: number) {
  const t = b.q.tier
  if (which === 'obst') {
    tiers(b, l - 0.3, [crateOf(b, 'apple', 0.042, 3), crateOf(b, 'orange', 0.045, 5), crateOf(b, 'lemon', 0.036, 7), crateOf(b, 'pear', 0.04, 9)], 4)
    // Grapes in cork, barrels of apples
    P.barrel(b, -l / 2 + 0.55, 0, 1.95, 0.9); P.barrel(b, l / 2 - 0.6, 0, 1.95, 0.9)
    for (const x of [-l / 2 + 0.55, l / 2 - 0.6]) b.at(x, 0.72, 1.95, () => heap(b, x < 0 ? 'apple' : 'orange', 0.36, 0.36, 0.0, 30 + x, 0.045))
  } else if (which === 'gemuese') {
    tiers(b, l - 0.3, [crateOf(b, 'cabbage', 0.092, 13, 0.62, 0.22), crateOf(b, 'potato', 0.042, 15), crateOf(b, 'onion', 0.04, 19), crateOf(b, 'turnip', 0.055, 17), crateOf(b, 'cabbage', 0.092, 14, 0.62, 0.22), crateOf(b, 'tomato', 0.038, 16), crateOf(b, 'potato', 0.045, 18)], 21)
    for (const [x, z, q] of [[-1.9, 1.8, 1], [-1.45, 1.95, 2], [1.6, 1.85, 3], [2.0, 2.05, 4]]) { P.sack(b, x, 0, z, q, 0xb9a078, 1); contact(b, x, z, 0.3, 0.27); b.solid(x - 0.24, x + 0.24, 0, 0.7, z - 0.22, z + 0.22) }
    // Strings of onions from the battens
    const str = b.proto(() => { const n = k4(b, 4, 6, 8, 10); b.use('matte', 0xa8824c).rod([0, 0, 0], [0, -0.75, 0], 0.01, 4); for (let i = 0; i < (t ? 15 : 7); i++) { const a = i * 2.4, k = t ? 1 : 2; b.tint([0xb8783c, 0xc48c50, 0xa4683a][i % 3]).ball(Math.cos(a) * 0.042, -0.14 - i * 0.042 * k, Math.sin(a) * 0.042, 0.036, n, 0.9) } })
    for (let i = 0; i < 5; i++) b.stamp(str, -1.6 + i * 0.8, H - 0.02, 0.62 + 0.1 * (i % 2), i)
    b.use('steel', 0xa8a49a).rod([-l / 2, H - 0.06, 0.66], [l / 2, H - 0.06, 0.66], 0.014, 5)
  } else if (which === 'milch') {
    const c = b.proto(() => churn(b))
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) b.stamp(c, -l / 2 + 0.36 + i * 0.42, 0.1, 0.34 + j * 0.44, hash(i * 3 + j) * 6)
    b.use('furn/oak', 0x9c7850).box(-l / 2 + 0.1, 0.36, 0.02, 0.1, 0.06, 1.05, { skip: 'y', cut: 0.9 }); b.solid(-l / 2, 0.36, 0, 0.9, 0, 1.05); contact(b, -l / 4 - 0.1, 0.55, l / 4 + 0.2, 0.62)
    for (const [x, z] of [[0.05, 1.5], [-0.42, 1.62]]) { b.stamp(c, x, 0, z, x * 9); contact(b, x, z, 0.24, 0.24); b.solid(x - 0.17, x + 0.17, 0, 0.75, z - 0.17, z + 0.17) }
    // Butter: kegs and boxes on shelves with a marble slab
    b.at(l / 2 - 1.05, 0, 0, () => P.shelves(b, 1.9, { h: 2, d: 0.5, rows: 4, fill: (x, y, w, i) => {
      if (i < 2) { for (const q of [-0.24, 0.2]) b.at(x + q, y, 0.27, () => { const n = k4(b, 7, 11, 16, 22); b.use('furn/oak', 0xd2b084).lathe([[0.001, 0.02], [0.15, 0], [0.18, 0.3], [0.165, 0.3], [0.16, 0.27]], n); b.use('store/rind', 0xfff0b0).lathe([[0.165, 0.26], [0.1, 0.3], [0.001, 0.31]], n); b.use('iron', 0xffffff); for (const [r, h] of [[0.158, 0.05], [0.174, 0.22]]) b.lathe([[r, h], [r + 0.006, h + 0.025]], n) }); return }
      const m = i % 2 ? 4 : 3; for (let e = 0; e < m; e++) for (let q = 0; q < 2 + (i + e) % 2; q++) { b.use('matte', [0xf4ecd2, 0xe9dcb4][(e + q) % 2]).box(x - w / 2 + (e + 0.08) * (w / m), x - w / 2 + (e + 0.92) * (w / m), y + q * 0.095, y + q * 0.095 + 0.088, 0.1, 0.42, { skip: 'yz', cut: 1 }); if (t) b.tint(0x3c6a8a).box(x - w / 2 + (e + 0.08) * (w / m), x - w / 2 + (e + 0.92) * (w / m), y + q * 0.095 + 0.03, y + q * 0.095 + 0.05, 0.42, 0.4215, { skip: 'yYzxX', cut: 1 }) }
    } }))
    for (let i = 0; i < 2; i++) P.crate(b, l / 2 - 0.5 - i * 0.75, 0, 1.55 + 0.1 * i, 0.55, 31 + i)
  } else if (which === 'kaese') {
    const W = [[0.24, 0.11, 0xe8b850], [0.19, 0.15, 0xc88a3c], [0.27, 0.09, 0xf0dca8], [0.12, 0.22, 0xd8c294]] as const
    const ps = W.map(([r, h, c]) => b.proto(() => wheel(b, r, h, c)))
    for (const [x, w] of [[-l / 4 - 0.02, l / 2 - 0.12], [l / 4 + 0.02, l / 2 - 0.12]]) b.at(x, 0, 0, () => P.shelves(b, w, { h: 2.15, d: 0.58, rows: 5, tint: 0xb08c62, fill: (X, y, q, i) => {
      const k = Math.floor(hash(i * 3.7 + x) * 4), [r, h] = W[k], m = r < 0.15 ? 3 : r > 0.22 ? 1.5 : 2, s = Math.min(1, (q / 2 - 0.02) / r)
      for (let e = 0; e < Math.floor(m); e++) for (let v = 0; v < (hash(i + e) > 0.35 && h < 0.17 ? 2 : 1); v++) b.stamp(ps[k], X + (e - (Math.floor(m) - 1) / 2) * (q / m), y + v * h, 0.3, hash(i + e + v) * 6, Math.min(s, 1))
      if (r > 0.22) b.stamp(ps[3], X + q / 2 - 0.1, y, 0.16, 0, 0.8)
    } }))
    // Table with cut wheels, wire and knife; Dutch balls
    b.at(-0.3, 0, 1.75, () => {
      P.table(b, 1.7, 0.72, { top: 0xd8b888, h: 0.82 })
      b.use('furn/marble').box(-0.72, 0.28, 0.82, 0.845, -0.3, 0.3, { skip: 'y', cut: 1 }); b.at(-0.38, 0.845, -0.02, () => wheel(b, 0.25, 0.12, 0xe8b850, true), -0.9); b.at(0.05, 0.845, 0.12, () => wheel(b, 0.15, 0.09, 0xf0dca8, true), -1.4)
      const n = k4(b, 8, 12, 16, 22); b.use('gloss'); for (const [x, y, z] of [[0.46, 0.91, -0.14], [0.63, 0.91, -0.1], [0.53, 0.91, 0.04], [0.54, 1.03, -0.07], [0.7, 0.91, 0.06]]) b.tint(0xb02c20).ball(x, y, z, 0.083, n, 0.9)
      b.use('steel').box(0.0, 0.24, 0.846, 0.85, -0.22, -0.185, { cut: 1 }); b.use('furn/oak', 0x5c3824).box(-0.12, 0.0, 0.846, 0.864, -0.215, -0.19, { cut: 1 })
    })
    const big = b.proto(() => wheel(b, 0.34, 0.14, 0xd8ac58)); for (const [x, m] of [[l / 2 - 0.55, 5], [-l / 2 + 0.5, 3]]) { for (let i = 0; i < m; i++) b.stamp(big, x + (hash(i + x) - 0.5) * 0.03, i * 0.143, 1.25, i * 1.3); contact(b, x, 1.25, 0.4, 0.4); b.solid(x - 0.34, x + 0.34, 0, m * 0.143 + 0.4, 0.91, 1.59) }
  } else if (which === 'wein') {
    wine(b, l - 0.2)
    for (let i = 0; i < 2; i++) { const x = -1.3 + i * 0.95; b.at(x, 0, 1.35, () => { P.barrel(b, 0, 0.12, 0, 1.15, true); b.use('furn/oak', 0x7c5a3c).box(-0.3, 0.3, 0, 0.16, -0.32, -0.22, { skip: 'y', cut: 1 }).box(-0.3, 0.3, 0, 0.16, 0.22, 0.32, { skip: 'y', cut: 1 }); b.use('brass').rod([0, 0.3, 0.44], [0, 0.3, 0.56], 0.016, 6).rod([0, 0.26, 0.53], [0, 0.35, 0.53], 0.012, 5); b.solid(-0.36, 0.36, 0, 0.9, -0.5, 0.58); contact(b, 0, 0, 0.42, 0.6) }) }
    const c = champagne(b); b.stamp(c, 1.0, 0, 1.25, 0.1); b.stamp(c, 1.62, 0, 1.3, -0.12); b.stamp(c, 1.3, 0.34, 1.27, 0.05); b.solid(0.7, 1.95, 0, 0.75, 1.0, 1.55); contact(b, 1.32, 1.28, 0.7, 0.35)
  } else {
    const c = water(b), n = Math.floor((l - 0.3) / 0.56)
    for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) { const m = r ? 2 + Math.floor(hash(i * 3) * 2) : 4 + (i % 2); for (let y = 0; y < m; y++) b.stamp(y === m - 1 ? c[0] : c[1], -l / 2 + 0.42 + i * 0.56 + (hash(i + y * 7 + r) - 0.5) * 0.03, y * 0.27, 0.28 + r * 0.44, hash(i + y) < 0.5 ? 0 : PI) }
    b.solid(-l / 2, l / 2, 0, 1.2, 0, 0.94); contact(b, 0, 0.5, l / 2, 0.6)
    b.stamp(c[0], -1.2, 0, 1.75, 0.5); b.stamp(c[0], -1.15, 0.27, 1.72, 0.25); contact(b, -1.2, 1.75, 0.34, 0.3); b.solid(-1.5, -0.9, 0, 0.8, 1.5, 2)
    const w = b.proto(() => bottle(b, 0x4f7a56, 0xd8d4c8, false)); for (let i = 0; i < 9; i++) { const x = 0.9 + (i % 5) * 0.085, z = 1.7 + Math.floor(i / 5) * 0.09; b.stamp(w, x, 0.62, z, i) }
    b.at(1.15, 0, 1.75, () => { P.barrel(b, 0, 0, 0, 0.74) }); b.use('furn/oak', 0xb08a60).at(1.15, 0.6, 1.75, () => b.cyl(0, 0, 0, 0.34, 0.34, 0.02, k4(b, 10, 16, 24, 32)))
  }
}
const champagne = (b: Builder) => b.proto(() => { box(b, 0.56, 0.32, 0.4, 44); const p = b.proto(() => bottle(b, 0x26401f, 0xd2a840, true)); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) b.stamp(p, -0.2 + i * 0.1, 0.03, -0.12 + j * 0.12); b.use('matte', 0xd8c070).face([-0.27, 0.16, 0.19], [0.54, 0, 0], [0, 0, -0.38], 1) })
/** Crate of mineral water: with its bottles, and as a cheaper one for the inside of a stack. */
const water = (b: Builder) => [0, 1].map(k => b.proto(() => {
  box(b, 0.52, 0.2, 0.4, 51 + k)
  const n = k4(b, 4, 4, 6, 11), p = b.proto(() => { b.use('gloss', [0x4f7a56, 0x5a8a8c][k]).lathe([[0.033, 0.09], [0.033, 0.12], [0.014, 0.185], [0.013, 0.212]], n); b.use('paint', 0xd8d4c8).lathe([[0.016, 0.208], [0.016, 0.228], [0.001, 0.23]], n) })
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if (!k || j === 3) { if (b.q.tier > 1 || (!k && (b.q.tier ? j > 1 : j === 3))) b.stamp(p, -0.205 + i * 0.082, 0.02, -0.14 + j * 0.092) }
  b.use('matte', 0x1c2018).face([-0.25, 0.1, 0.19], [0.5, 0, 0], [0, 0, -0.38], 1)
}))
/** Two-wheeled hand cart with crates. */
function cart(b: Builder) {
  const n = k4(b, 10, 16, 26, 36), t = b.q.tier
  b.use('furn/oak', 0x9c6e44).box(-0.75, 0.75, 0.44, 0.49, -0.38, 0.38, { cut: 0.7 }); for (const z of [-0.36, 0.36]) { b.box(-1.45, 0.78, 0.39, 0.45, z - 0.025, z + 0.025, { cut: 1 }); b.box(-0.75, 0.75, 0.49, 0.6, z - 0.012, z + 0.012, { cut: 1 }) }
  b.rod([-1.4, 0.42, -0.36], [-1.4, 0.42, 0.36], 0.02, 7); b.box(-0.7, -0.64, 0, 0.44, -0.3, -0.24, { skip: 'yY', cut: 1 }).box(-0.7, -0.64, 0, 0.44, 0.24, 0.3, { skip: 'yY', cut: 1 })
  for (const s of [-1, 1]) b.at(0.15, 0.34, s * 0.45, () => { b.use('furn/oak', 0x7a5234).lathe([[0.27, -0.025], [0.325, -0.025], [0.325, 0.025], [0.27, 0.025], [0.27, -0.025]], n); b.use('iron', 0xffffff).lathe([[0.326, -0.027], [0.34, -0.027], [0.34, 0.027], [0.326, 0.027]], n); b.use('furn/oak', 0x7a5234); for (let i = 0; i < (t ? 5 : 3); i++) { const a = (i / (t ? 5 : 3)) * PI; b.rod([Math.cos(a) * 0.29, 0, Math.sin(a) * 0.29], [-Math.cos(a) * 0.29, 0, -Math.sin(a) * 0.29], 0.016, 5) } b.cyl(0, -0.05, 0, 0.055, 0.055, 0.1, 10) }, 0, HP)
  b.use('iron', 0xffffff).rod([0.15, 0.34, -0.47], [0.15, 0.34, 0.47], 0.018, 6)
  b.stamp(crateOf(b, 'orange', 0.045, 61), 0.38, 0.49, 0, HP); b.stamp(crateOf(b, 'apple', 0.042, 62), -0.1, 0.49, 0, HP); const c = b.proto(() => churn(b)); b.stamp(c, -0.5, 0.49, 0.14, 1); b.stamp(c, -0.5, 0.49, -0.2, 2)
  b.solid(-1.4, 0.8, 0, 0.9, -0.5, 0.5); contact(b, 0, 0, 0.9, 0.55)
}
const sign = (text: string) => (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = '#26332c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9c48c'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#efe2bb'; g.font = `700 ${h * 0.52}px Georgia,serif`; g.fillText(text, w / 2, h * 0.54, w * 0.92) }

export default station('store', {
  size: [-X, X, H, -Z, Z], mood: 'work',
  people: [
    { kind: 'steward', x: 1.15, y: 0, z: 0.95, yaw: PI - 0.4, pose: 'stand', seed: 71 },
    { kind: 'sailor', x: -5.9, y: 0, z: 0.2, yaw: 0.2, pose: 'stand', seed: 73 },
  ],
  *build(b, ctx) {
    const cell = (i: number, text: string): [number, number, number, number, ReturnType<typeof sign>] => [(i % 2) * 512, Math.floor(i / 2) * 64, 510, 62, sign(text)]
    faces = new Faces(b, 256, { obst: cell(0, 'FRUIT'), gemuese: cell(1, 'VEGETABLES'), milch: cell(2, 'MILK & BUTTER'), kaese: cell(3, 'CHEESE'), wein: cell(4, 'WINES'), wasser: cell(5, 'MINERAL WATERS'), door: cell(6, 'ORLOP DECK') })
    shell(b, [-X, X, H, -Z, Z], { wall: 'hall/steel', tint: 0xf4f0e2, floor: 'hall/boards', ftint: 0xd6c6ac })
    b.use('paint', 0xd6d0be); for (let x = -X + 0.6; x < X; x += 1.1) b.box(x - 0.045, x + 0.045, H - 0.1, H, -Z, Z, { skip: 'YzZ', cut: 1.2 })
    // Cooling pipes under the deckhead
    for (const z of [-F - 0.25, F + 0.25, -0.35, 0.35]) b.use('paint', 0xe9ece8).rod([-X, H - 0.15, z], [X, H - 0.15, z], 0.035, k4(b, 4, 6, 8, 12))
    bays(b); yield
    const list = [['obst', 'gemuese'], ['milch', 'kaese'], ['wein', 'wasser']]
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const x0 = PX[2 - i] + 0.03, x1 = PX[3 - i] - 0.03; b.at((x0 + x1) / 2, 0, s * (Z - 0.01), () => goods(b, list[i][s < 0 ? 0 : 1], x1 - x0), s > 0 ? PI : 0); yield }
    b.at(-3.4, 0, -0.55, () => cart(b))
    // Door, platform scales beside it
    b.at(X, 0, 0, () => { b.use('paint', 0x5c6a62).box(-0.62, -0.5, 0, 2.14, 0, 0.1, { skip: 'zy', cut: 1 }).box(0.5, 0.62, 0, 2.14, 0, 0.1, { skip: 'zy', cut: 1 }).box(-0.62, 0.62, 2.12, 2.22, 0, 0.1, { skip: 'z', cut: 1 }); b.tint(0x74847b).box(-0.5, 0.5, 0.02, 2.12, 0, 0.05, { skip: 'zxXyY', cut: 0.7 }); for (const y of [0.35, 1.75]) b.use('iron', 0xffffff).box(-0.5, 0.3, y, y + 0.07, 0.05, 0.07, { skip: 'z', cut: 1 }); b.use('brass').ball(0.4, 1.05, 0.1, 0.034, 8) }, -HP)
    faces.put('door', X - 0.02, 2.36, 0, 0.8, 0.1, [0.6, 0, 0.04], -HP)
    b.at(6.75, 0, -1.3, () => { b.use('iron', 0xffffff).box(-0.3, 0.3, 0.04, 0.12, -0.26, 0.26, { cut: 1 }); b.use('steel', 0xa8a49a).box(-0.26, 0.26, 0.12, 0.135, -0.22, 0.22, { skip: 'y', cut: 1 }); b.use('paint', 0x8a2f22).box(0.22, 0.3, 0.12, 1.2, -0.06, 0.06, { skip: 'y', cut: 1 }); b.use('brass').box(0.25, 0.27, 1.2, 1.25, -0.3, 0.3, { cut: 1 }); b.box(0.23, 0.29, 1.17, 1.28, 0.08, 0.14, { cut: 1 }); b.solid(-0.3, 0.3, 0, 1.2, -0.28, 0.28); contact(b, 0, 0, 0.36, 0.32) })
    for (const x of [-4.9, 0, 4.9]) { P.bulb(b, x, H - 0.02, 0, 1.5, 0xffe0b4, 7); for (const s of [-1, 1]) P.bulb(b, x, H - 0.1, s * 3.0, 1.25, 0xffe0b4, 4.5) }
    yield* finish(b, (x, y, z, _nx, ny, _nz, o) => {
      x -= b.origin[0]; y -= b.origin[1]; z -= b.origin[2]
      const e = Math.max(0, Math.min(X - Math.abs(x), Z - Math.abs(z)))
      o.ao = (0.66 + 0.34 * Math.min(1, e / 0.7)) * (ny < 0.5 && y < 0.5 ? 0.64 + 0.72 * Math.max(0, y) : 1); o.sky = 0
    })
    const m = faces.mesh('store:faces'); m.userData.own = true; b.part('faces', 0, 0, 0, () => {}).add(m)
    exit(b, ctx, 'store', X - 0.1, 0)
    b.spot('store', 6.3, 0, 0.1, PI, -0.06)
    const at = (n: string, i: number, s: number, yaw = 0, pitch = -0.2) => b.spot('store/' + n, (PX[2 - i] + PX[3 - i]) / 2, 0, s * 1.75, s * HP + yaw, pitch)
    at('Obst', 0, -1); at('Gemüse', 0, 1); at('Milch und Butter', 1, -1); at('Käse', 1, 1); at('Weine', 2, -1); at('Mineralwasser', 2, 1)
  },
  update(_dt, ctx) { faces.update(ctx) },
})
