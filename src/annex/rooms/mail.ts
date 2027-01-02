/** Post office: sorting room on G deck, stair and hatch down to the sack store on the orlop deck. */
import type * as T from 'three'
import { material, type Builder } from '../../core/kit.ts'
import { Faces, clockFace, ring } from '../../world/bridgeKit.ts'
import { contact, finish, hash, mul } from '../../world/furniture.ts'
import '../mats.ts'
import * as P from '../props.ts'
import { exit, station } from '../room.ts'

const PI = Math.PI, HP = PI / 2
material('mail/fur', { meters: 0.3, bump: 0.5, size: 0.5, rough: 1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float n=fbm(p*vec2(6.,6.),vec2(6.)), f=fbm(p*vec2(120.,16.),vec2(120.,16.)), s=smoothstep(.45,.6,.5+.5*sin((p.y*5.+n*.5)*6.2832));
  c=mix(vec3(.34,.24,.15),vec3(.10,.075,.055),s)*(.65+.7*f); h=.002*f; r=.9; m=0.; }` })
material('mail/sack', { meters: 0.9, bump: 0.9, size: 0.5, rough: 1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*70.; float w=.5+.25*sin(q.x*6.2832)+.25*sin(q.y*6.2832), n=fbm(p*5.,vec2(5.)), k=fbm(vec2(p.x*9.,p.y*2.),vec2(9.,2.));
  c=vec3(.52,.46,.35)*(.72+.45*n)*(.86+.16*w); h=.0008*w+.02*k; r=.95; m=0.; }` })

/** Sorting room, orlop store; openings in the deck between them for the stair and the hoist. */
const U = [-4.3, 4.3, -2.75, 2.75], LO = [-9.5, 1, -3.4, 3.4], H = 2.56, D = -2.9, CEIL = D + H
const SX0 = -3.9, SX1 = -0.6, SZ = -1.6, HX = -2.5, HZ = 1.8, HR = 0.68
let faces: Faces, lift = 9, purr = 0, home = 0

const k4 = (b: Builder, a: number, c: number, d: number, e: number) => [a, c, d, e][b.q.tier]
type Wall = 'x' | 'X' | 'z' | 'Z'
/** Plain wall seen from inside, from `a` to `c` along it. */
function wall(b: Builder, k: Wall, at: number, a: number, c: number, y0: number, y1: number, mat: string, tint = 0xffffff, vo = 0) {
  b.use(mat, tint)
  if (k === 'z') b.face([a, y0, at], [c - a, 0, 0], [0, y1 - y0, 0], undefined, false, a, vo)
  else if (k === 'Z') b.face([c, y0, at], [a - c, 0, 0], [0, y1 - y0, 0], undefined, false, -c, vo)
  else if (k === 'x') b.face([at, y0, c], [0, 0, a - c], [0, y1 - y0, 0], undefined, false, -c, vo)
  else b.face([at, y0, a], [0, 0, c - a], [0, y1 - y0, 0], undefined, false, a, vo)
}
/** Steel door in the wall plane, facing +z. */
function door(b: Builder, tint: number) {
  b.use('paint', mul(tint, 0.8)).box(-0.58, -0.48, 0, 2.12, 0, 0.1, { skip: 'zy', cut: 1 }).box(0.48, 0.58, 0, 2.12, 0, 0.1, { skip: 'zy', cut: 1 }).box(-0.58, 0.58, 2.1, 2.2, 0, 0.1, { skip: 'z', cut: 1 })
  b.tint(tint).box(-0.48, 0.48, 0.02, 2.1, 0, 0.05, { skip: 'zxXyY', cut: 0.7 })
  for (const [y0, y1] of [[0.16, 0.86], [1.0, 1.96]]) b.tint(mul(tint, 1.08)).box(-0.38, 0.38, y0, y1, 0.05, 0.068, { skip: 'z', cut: 0.7 })
  b.use('brass').ball(0.4, 1.03, 0.1, 0.034, 8).rod([0.4, 1.03, 0.04], [0.4, 1.03, 0.1], 0.014, 5)
}
const PAPER = [0xf3ead2, 0xe8dcc0, 0xfaf6ea, 0xd8c49c, 0xcfd8dc, 0xe6cdb4]
/** Pigeon holes with letters, a desk below and drawers; back at z = 0. */
function rack(b: Builder, w: number, seed: number) {
  const cols = Math.round(w / 0.27), rows = 7, y0 = 1.02, y1 = 2.24, d = 0.34, cw = w / cols, rh = (y1 - y0) / rows, t = b.q.tier
  b.use('furn/oak', 0x8a6a4c).face([-w / 2, y0, 0.03], [w, 0, 0], [0, y1 - y0, 0], 0.9)
  b.tint(0xd6b184); for (let j = 0; j <= rows; j++) { const y = y0 + j * rh; b.box(-w / 2, w / 2, y - 0.008, y + 0.008, 0.03, d, { skip: 'zxX', cut: 1 }) }
  for (let i = 0; i <= cols; i++) { const x = -w / 2 + i * cw; b.box(x - 0.008, x + 0.008, y0, y1, 0.03, d - 0.002, { skip: 'zyY', cut: 1.3 }) }
  b.box(-w / 2 - 0.04, w / 2 + 0.04, y1, y1 + 0.05, 0, d + 0.03, { skip: 'z', cut: 1 }).box(-w / 2 - 0.04, -w / 2, 0, y1, 0, d + 0.01, { skip: 'z', cut: 1 }).box(w / 2, w / 2 + 0.04, 0, y1, 0, d + 0.01, { skip: 'z', cut: 1 })
  b.use('matte')
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const s = seed + i * 13 + j * 57, m = Math.floor(hash(s) * (t ? 4 : 2.3)), x = -w / 2 + (i + 0.5) * cw, y = y0 + j * rh + 0.008
    if (m < 3) { let q = y; for (let e = 0; e < m; e++) { const h = 0.012 + 0.035 * hash(s + e), o = (hash(s + e * 3) - 0.5) * 0.04; b.tint(mul(PAPER[Math.floor(hash(s + e * 7) * 6)], 0.92)).box(x - 0.1 + o, x + 0.09 + o, q, q + h, 0.1, d - 0.03 - 0.05 * hash(s + e * 5), { skip: 'yz', cut: 1 }); q += h } }
    else for (let e = 0; e < 5; e++) { const X = x - 0.1 + e * 0.035 + hash(s + e) * 0.01; b.tint(PAPER[Math.floor(hash(s + e * 7) * 6)]).box(X, X + 0.012, y, y + 0.1 + 0.03 * hash(s + e), 0.1, d - 0.05, { skip: 'yz', cut: 1 }) }
    if (t) b.tint(0xf6f0de).box(x - 0.045, x + 0.045, y - 0.007, y + 0.004 - 0.008 + 0.012, d, d + 0.004, { skip: 'zxXyY', cut: 1 })
  }
  // Desk
  b.use('furn/oak', 0xc89e70).box(-w / 2 - 0.04, w / 2 + 0.04, 0.86, 0.9, 0, 0.66, { skip: 'z', cut: 0.8 }); b.use('furn/oak', 0xa57f58).box(-w / 2, w / 2, 0.1, 0.86, 0.05, 0.56, { skip: 'yYz', cut: 0.9 })
  const n = Math.round(w / 0.62)
  for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n; for (const [a, c] of [[0.66, 0.82], [0.14, 0.62]]) b.use('furn/oak', 0xc2986c).box(x - w / n / 2 + 0.03, x + w / n / 2 - 0.03, a, c, 0.56, 0.575, { skip: 'z', cut: 2 }); if (t) b.use('brass').box(x - 0.06, x + 0.06, 0.72, 0.75, 0.575, 0.6, { skip: 'z', cut: 2 }).ball(x + w / n / 2 - 0.1, 0.5, 0.59, 0.014, 5) }
  // Work in progress
  for (let i = 0; i < n * (t ? 3 : 1); i++) letters(b, (hash(seed + i * 3) - 0.5) * (w - 0.5), 0.9, 0.46 + hash(seed + i) * 0.1, seed + i, 1 + Math.floor(hash(seed + i * 9) * 5))
  b.solid(-w / 2, w / 2, 0, 1.0, 0, 0.64); b.solid(-w / 2, w / 2, 0, 2.3, 0, 0.36); contact(b, 0, 0.32, w / 2 + 0.06, 0.42)
}
function letters(b: Builder, x: number, y: number, z: number, seed: number, n: number) {
  b.at(x, y, z, () => { b.use('matte'); for (let i = 0; i < n; i++) b.at((hash(seed + i) - 0.5) * 0.02, i * 0.008, (hash(seed + i * 5) - 0.5) * 0.02, () => { b.tint(PAPER[Math.floor(hash(seed + i * 7) * 6)]).box(-0.085, 0.085, 0.001, 0.008, -0.055, 0.055, { skip: 'y', cut: 1 }); if (i === n - 1 && b.q.tier) { b.tint(hash(seed) > 0.5 ? 0xa83a30 : 0x3c6a4a).box(0.055, 0.075, 0.008, 0.0086, -0.045, -0.02, { skip: 'yxXzZ', cut: 1 }); b.tint(0x4a4a58); for (const q of [-0.005, 0.01, 0.025]) b.box(-0.05, 0.03 - q, 0.008, 0.0085, q, q + 0.003, { skip: 'yxXzZ', cut: 1 }) } }, (hash(seed + i * 3) - 0.5) * 0.4) }, hash(seed) * 6)
}
/** Mail sack: full, tied, with a tag. */
function sack(b: Builder, x: number, y: number, z: number, seed: number, s = 1, lying = false) {
  const n = k4(b, 7, 12, 17, 24), fat = 0.9 + 0.25 * hash(seed + 2)
  b.at(x, y + (lying ? 0.19 * s : 0), z, () => {
    b.use('mail/sack', mul([0xffffff, 0xf2e6d0, 0xe2e0dc][Math.floor(hash(seed + 8) * 3)], 0.85 + 0.2 * hash(seed)))
    const row = (r: number, h: number, w: number) => Array.from({ length: n + 1 }, (_, i) => { const a = (i % n) / n * 2 * PI, q = r * (1 + w * Math.sin(a * 5 + seed) + w * 0.7 * Math.sin(a * 3 + seed * 2)); return [Math.cos(a) * q * fat, h, Math.sin(a) * q * 0.78] as const })
    b.sheet([row(0.001, 0.01, 0), row(0.2, 0, 0.02), row(0.26, 0.09, 0.05), row(0.27, 0.3, 0.05), row(0.22, 0.52, 0.07), row(0.11, 0.63, 0.14), row(0.045, 0.67, 0.05), row(0.085, 0.76, 0.3), row(0.001, 0.73, 0)], true)
    b.use('matte', 0x3a3128).at(0, 0.655, 0, () => b.lathe([[0.05, 0], [0.062, 0.012], [0.05, 0.024]], Math.max(6, n >> 1)))
    if (b.q.tier) b.use('matte', 0xe9d8ac).box(0.05, 0.13, 0.54, 0.64, 0.16, 0.166, { cut: 1 })
  }, hash(seed) * 6.28, lying ? HP : (hash(seed + 1) - 0.5) * 0.2, lying ? 0 : (hash(seed + 4) - 0.5) * 0.2, s)
}
function rail(b: Builder, pts: readonly (readonly [number, number, number])[], h = 0.95) {
  const n = k4(b, 4, 6, 8, 10)
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, c] = [pts[i], pts[i + 1]]
    b.use('furn/oak', 0xa8754c).rod([a[0], a[1] + h, a[2]], [c[0], c[1] + h, c[2]], 0.026, n); b.use('steel', 0xb8b4ac).rod([a[0], a[1] + h / 2, a[2]], [c[0], c[1] + h / 2, c[2]], 0.012, n)
  }
  for (const p of pts) { b.use('steel', 0xb8b4ac).rod(p, [p[0], p[1] + h, p[2]], 0.018, n); b.use('brass').ball(p[0], p[1] + h + 0.01, p[2], 0.034, n) }
}

function upper(b: Builder) {
  const t = b.q.tier, [x0, x1, z0, z1] = U
  const deck = (a: number, c: number, e: number, f: number) => { b.use('hall/boards', 0xf0e2cc).face([a, 0, f], [c - a, 0, 0], [0, 0, e - f], undefined, false, a, -f); b.floor(a, c, e, f, 0) }
  const under = (a: number, c: number, e: number, f: number) => b.use('hall/ceiling', 0xe8e4da).face([a, CEIL, e], [c - a, 0, 0], [0, 0, f - e], undefined, false, a, e)
  const pieces = [[SX1, x1, z0, z1], [x0, SX1, SZ, HZ - HR], [x0, HX - HR, HZ - HR, z1], [HX + HR, SX1, HZ - HR, z1], [HX - HR, HX + HR, HZ + HR, z1]]
  for (const [a, c, e, f] of pieces) { deck(a, c, e, f); if (a < LO[1]) under(a, Math.min(c, LO[1]), e, f) }
  under(LO[0], x0, LO[2], LO[3]); under(x0, LO[1], z1, LO[3]); under(x0, LO[1], LO[2], z0)
  // Edges of the openings
  b.use('paint', 0xd8d2c0)
  for (const [a, c, e, f] of [[x0, SX1, z0, SZ], [HX - HR, HX + HR, HZ - HR, HZ + HR]]) { b.face([a, CEIL, e], [c - a, 0, 0], [0, -CEIL, 0]); b.face([c, CEIL, f], [a - c, 0, 0], [0, -CEIL, 0]); b.face([a, CEIL, f], [0, 0, e - f], [0, -CEIL, 0]); b.face([c, CEIL, e], [0, 0, f - e], [0, -CEIL, 0]) }
  b.use('hall/ceiling').face([x0, H, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0])
  wall(b, 'z', z0, x0, x1, 0, H, 'hall/third'); wall(b, 'Z', z1, x0, x1, 0, H, 'hall/third'); wall(b, 'x', x0, z0, z1, 0, H, 'hall/third'); wall(b, 'X', x1, z0, z1, 0, H, 'hall/third')
  b.wall(x0, z0, x1, z0, -0.1, H); b.wall(x0, z1, x1, z1, -0.1, H); b.wall(x0, SZ, x0, z1, 0, H); b.wall(x1, z0, x1, z1, 0, H)
  b.use('paint', 0xe4dfd0); for (let x = x0 + 0.5; x < x1; x += 1.15) b.box(x - 0.05, x + 0.05, H - 0.14, H, z0, z1, { skip: 'YzZ', cut: 1.2 })
  // Sorting racks to both sides, table in the middle
  b.at(1.35, 0, z1 - 0.01, () => rack(b, 4.1, 3), PI); b.at(1.75, 0, z0 + 0.01, () => rack(b, 2.7, 90))
  for (const [x, z, s, r] of [[0.4, z1 - 0.38, 'usa', PI], [2.3, z1 - 0.38, 'ny', PI], [1.0, z0 + 0.38, 'can', 0], [2.4, z0 + 0.38, 'mex', 0]] as const) faces.put(s, x, 2.37, z, 0.92, 0.13, [0.6, 0, 0.04], r)
  b.at(1.3, 0, -0.1, () => {
    b.use('furn/oak', 0xc89e70).box(-1.15, 1.15, 0.8, 0.85, -0.46, 0.46, { cut: 0.6 }); b.use('furn/oak', 0xa57f58).box(-1.05, 1.05, 0.68, 0.8, -0.38, 0.38, { skip: 'Yy', cut: 1 })
    for (const x of [-1, 1]) for (const z of [-0.33, 0.33]) b.box(x - 0.045, x + 0.045, 0, 0.7, z - 0.045, z + 0.045, { skip: 'yY', cut: 1 })
    b.box(-1, 1, 0.16, 0.2, -0.33, 0.33, { cut: 1 }); b.solid(-1.15, 1.15, 0, 0.85, -0.46, 0.46); contact(b, 0, 0, 1.2, 0.52)
    for (let i = 0; i < (t ? 26 : 9); i++) { const x = -1 + 1.55 * hash(i + 40), z = (hash(i + 70) - 0.5) * 0.72; letters(b, x, 0.85, z, i + 300, 1 + Math.floor(hash(i + 5) * (i % 4 ? 2 : 9))) }
    for (let i = 0; i < 3; i++) { b.use('furn/oak', 0xb68c60).at(-0.7 + i * 0.62, 0.2, 0, () => { b.box(-0.25, 0.25, 0, 0.16, -0.24, 0.24, { skip: 'yY', cut: 1 }); b.use('matte', PAPER[i]).box(-0.22, 0.22, 0.02, 0.12 + i * 0.02, -0.21, 0.21, { skip: 'y', cut: 1 }) }) }
    // Rubber stamps, ink pad, lamp
    b.use('matte', 0x2b1a3c).box(0.02, 0.16, 0.85, 0.87, -0.36, -0.27, { skip: 'y', cut: 1 }); b.use('furn/oak', 0x7a4a2c); for (let i = 0; i < 3; i++) b.at(0.24 + i * 0.07, 0.85, -0.33, () => b.lathe([[0.022, 0], [0.022, 0.02], [0.009, 0.035], [0.016, 0.075], [0.001, 0.09]], k4(b, 5, 7, 10, 12)))
  })
  // Registered letters with the scales; behind them lattice up to the deckhead
  b.at(x0 + 0.01, 0, -0.35, () => {
    b.use('furn/oak', 0xb98e62).box(-0.95, 0.95, 0.9, 0.95, 0, 0.72, { skip: 'z', cut: 0.7 }); b.use('furn/oak', 0x9a7450).box(-0.9, 0.9, 0.06, 0.9, 0, 0.64, { skip: 'yYz', cut: 0.9 })
    for (let i = 0; i < 3; i++) { b.tint(0xb98e62).box(-0.86 + i * 0.6, -0.34 + i * 0.6, 0.14, 0.82, 0.64, 0.655, { skip: 'z', cut: 1 }); b.use('brass').ball(-0.42 + i * 0.6, 0.55, 0.67, 0.018, 6); b.use('furn/oak') }
    // Lockup with numbered boxes
    b.use('furn/oak', 0xa27a54).box(-0.9, 0.9, 1.5, 2.16, 0, 0.3, { skip: 'z', cut: 0.9 })
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { b.use('paint', 0x66766e).box(-0.86 + i * 0.29, -0.6 + i * 0.29, 1.54 + j * 0.31, 1.82 + j * 0.31, 0.3, 0.312, { skip: 'z', cut: 1 }); b.use('brass').ball(-0.65 + i * 0.29, 1.68 + j * 0.31, 0.32, 0.012, 5) }
    scales(b); b.solid(-0.95, 0.95, 0, 1, 0, 0.72); contact(b, 0, 0.34, 1, 0.46)
    for (let i = 0; i < 5; i++) letters(b, 0.5 + 0.1 * (i % 3), 0.95, 0.3 + 0.12 * (i % 2), 500 + i, 2 + i)
    b.use('matte', 0x7a2620).box(-0.78, -0.5, 0.95, 1.0, 0.25, 0.6, { skip: 'y', cut: 1 }); b.tint(0xf4ecd6).box(-0.775, -0.495, 0.96, 0.992, 0.255, 0.606, { skip: 'yY', cut: 1 })
    // Sealing wax and seal
    b.use('paint', 0xa8281c).box(-0.38, -0.26, 0.95, 0.965, 0.5, 0.52, { skip: 'y', cut: 1 }); b.use('brass').cyl(-0.32, 0.95, 0.4, 0.016, 0.012, 0.05, 8)
  }, HP)
  faces.put('reg', x0 + 0.325, 2.28, -0.35, 1.1, 0.17, [0.6, 0, 0.04], HP)
  // Parcels and their book beside the entrance
  b.at(x1 - 0.01, 0, -1.85, () => {
    P.shelves(b, 1.7, { h: 2.1, d: 0.42, rows: 5, fill: (x, y, w, i) => { for (let e = 0; e < 2; e++) { const X = x - w / 4 + (e * w) / 2, h = 0.13 + 0.2 * hash(i * 3 + e); b.use('matte', [0xb08a5c, 0xc8a878, 0x9c7a50, 0xd8ccb0][Math.floor(hash(i + e * 5) * 4)]).box(X - w * 0.21, X + w * 0.21, y, y + h, 0.06, 0.36, { skip: 'yz', cut: 1 }); b.tint(0x5a4630).box(X - 0.006, X + 0.006, y, y + h + 0.003, 0.06, 0.364, { skip: 'yz', cut: 1 }).box(X - w * 0.21, X + w * 0.21, y + h / 2 - 0.005, y + h / 2 + 0.005, 0.36, 0.364, { skip: 'z', cut: 1 }) } } })
    b.at(0, 0, 0.45, () => {
      b.use('furn/oak', 0xb98e62).box(-0.62, 0.62, 0.92, 0.96, 0, 0.55, { cut: 0.7 }); b.use('furn/oak', 0x9a7450); for (const x of [-0.55, 0.55]) for (const z of [0.05, 0.5]) b.box(x - 0.03, x + 0.03, 0, 0.92, z - 0.03, z + 0.03, { skip: 'yY', cut: 1 })
      b.solid(-0.62, 0.62, 0, 0.96, 0, 0.55); contact(b, 0, 0.26, 0.66, 0.34)
      b.at(0, 0.99, 0.3, () => { b.use('dining/leather', 0x3c2a20).box(-0.3, 0.3, -0.03, -0.018, -0.21, 0.21, { cut: 1 }); b.use('matte', 0xf2e9d2); for (const s of [-1, 1]) b.sheet([0, 1].map(j => Array.from({ length: 6 }, (_, i) => { const u = i / 5; return [s * (s > 0 ? u : 1 - u) * 0.28, 0.022 * Math.sin(Math.min(1, (s > 0 ? u : 1 - u) * 1.6 + 0.12) * PI) - 0.008, 0.2 - j * 0.4] as const }))) })
      b.use('brass').at(0.48, 0.96, 0.14, () => b.lathe([[0.04, 0], [0.045, 0.03], [0.02, 0.05], [0.001, 0.05]], k4(b, 6, 8, 12, 16))); b.use('matte', 0x1c1814).rod([0.46, 1.0, 0.14], [0.53, 1.16, 0.2], 0.005, 4)
    })
  }, -HP)
  for (const [n, s] of [['book', -1], ['book2', 1]] as const) faces.put(n, x1 - 0.77, 1.0135, -1.85 + s * 0.15, 0.25, 0.36, [0.62, 0, 0.03], -HP, -HP)
  faces.put('parcel', x1 - 0.44, 2.25, -1.85, 1.1, 0.17, [0.6, 0, 0.04], -HP)
  b.at(x1, 0, 1.6, () => door(b, 0x6f7f78), -HP); faces.put('gdeck', x1 - 0.02, 2.32, 1.6, 0.5, 0.12, [0.55, 0, 0.04], -HP)
  b.at(x0, 2.2, 1.9, () => b.use('brass').lathe([[0.001, 0], [0.2, 0], [0.2, 0.05], [0.17, 0.06]], k4(b, 10, 16, 24, 32)), 0, 0, -HP); faces.put('clock', x0 + 0.062, 2.2, 1.9, 0.34, 0.34, [0.6, 0, 0.05], HP, 0, 0, 20)
  // Sacks held open by frames next to the table
  for (const [x, z] of [[3.35, 0.55], [-0.55, 2.2], [3.5, 2.35]]) openSack(b, x, z)
  for (const [x, z, s] of [[-0.95, 2.35, 11], [-1.3, 2.1, 12], [-3.85, 2.35, 13], [-3.9, 1.75, 14]]) { sack(b, x, 0, z, s); contact(b, x, z, 0.3, 0.28); b.solid(x - 0.22, x + 0.22, 0, 0.7, z - 0.2, z + 0.2) }
  // Guard of hatch and stair
  const a = HX - HR - 0.05, c = HX + HR + 0.05, e = HZ - HR - 0.05, f = HZ + HR + 0.02
  rail(b, [[a, 0, f], [a, 0, e], [c, 0, e], [c, 0, f]]); b.wall(a, f, a, e, 0, 1); b.wall(a, e, c, e, 0, 1); b.wall(c, e, c, f, 0, 1); b.wall(a, f, c, f, 0, 1)
  rail(b, [[SX1 + 0.02, 0, SZ + 0.05], [-1.7, 0, SZ + 0.05], [-2.8, 0, SZ + 0.05], [x0 + 0.05, 0, SZ + 0.05]]); b.wall(SX1, SZ + 0.05, x0, SZ + 0.05, 0, 1)
  for (const x of [-0.2, 2.9]) P.bulb(b, x, H - 0.14, 0.0, 1.4, 0xffdcae, 6.5)
  P.bulb(b, -3.0, H - 0.14, -0.3, 1.2, 0xffdcae, 5.5)
  b.lamp(1.3, 1.6, 1.3, 0.5, 0xffdcae, 3); b.lamp(1.3, 1.6, -1.4, 0.5, 0xffdcae, 3)
}
function openSack(b: Builder, x: number, z: number) {
  const n = k4(b, 8, 12, 18, 24)
  b.at(x, 0, z, () => {
    b.use('steel', 0x9a968e).tube(ring(0.24, n).map(p => [p[0], 0.82, p[1]] as const), 0.012, k4(b, 3, 4, 6, 8), true); for (const a of [0.6, 2.2, 3.7, 5.3]) b.rod([Math.cos(a) * 0.24, 0.82, Math.sin(a) * 0.24], [Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32], 0.012, 4)
    b.use('mail/sack').lathe([[0.001, 0.02], [0.18, 0.03], [0.22, 0.2], [0.21, 0.6], [0.235, 0.83], [0.25, 0.83], [0.25, 0.74], [0.235, 0.74]], n); b.lathe([[0.235, 0.83], [0.2, 0.6]], n)
    b.use('matte', 0xe6dcc4).disc(0, 0.66, 0, 0.215, n); for (let i = 0; i < 6; i++) letters(b, (hash(i + x) - 0.5) * 0.2, 0.67 + i * 0.008, (hash(i * 3 + z) - 0.5) * 0.2, i + 800, 1)
    b.solid(-0.24, 0.24, 0, 0.8, -0.24, 0.24); contact(b, 0, 0, 0.32, 0.32)
  })
}
/** Letter scales with a pan and weights. */
function scales(b: Builder) {
  const n = k4(b, 8, 12, 20, 28)
  b.at(0, 0.95, 0.42, () => {
    b.use('furn/oak', 0x6a3e26).box(-0.24, 0.24, 0, 0.045, -0.12, 0.12, { skip: 'y', cut: 1 }); b.use('brass')
    b.lathe([[0.05, 0.045], [0.035, 0.06], [0.014, 0.09], [0.012, 0.28], [0.022, 0.3], [0.001, 0.32]], n)
    b.at(0, 0.27, 0, () => { b.box(-0.19, 0.19, -0.007, 0.007, -0.006, 0.006, { cut: 1 }); for (const s of [-1, 1]) { for (const q of [-1, 1]) b.rod([s * 0.185, 0, 0], [s * 0.185 + q * 0.06, -0.15, 0], 0.0025, 3); b.at(s * 0.185, -0.17, 0, () => b.lathe([[0.001, 0], [0.05, 0.004], [0.075, 0.022], [0.07, 0.022], [0.001, 0.008]], n)) } }, 0, 0, 0.07)
    b.box(-0.003, 0.003, 0.28, 0.4, -0.003, 0.003, { cut: 1 })
    for (let i = 0; i < 5; i++) b.cyl(-0.19 + i * 0.045, 0.045, 0.085, 0.017 - i * 0.002, 0.017 - i * 0.002, 0.04 - i * 0.005, 8).ball(-0.19 + i * 0.045, 0.09 - i * 0.005, 0.085, 0.007, 5)
  })
  b.at(0.185, 1.045, 0.42, () => { b.use('matte', 0xf0e6ce).box(-0.05, 0.05, 0.012, 0.02, -0.035, 0.035, { cut: 1 }) }, 0.4)
}
function stair(b: Builder) {
  const n = 13, run = SX1 - SX0, z0 = U[2] + 0.06, a = Math.atan2(-D, run), len = Math.hypot(D, run)
  for (let i = 1; i < n; i++) { const x = SX1 - ((i - 0.5) * run) / n, y = (D * i) / n; b.use('furn/oak', 0xb48a60).box(x - 0.15, x + 0.15, y - 0.035, y, z0, SZ - 0.02, { cut: 1 }); b.use('brass').box(x - 0.155, x - 0.12, y - 0.01, y + 0.004, z0 + 0.05, SZ - 0.07, { skip: 'y', cut: 1 }) }
  b.use('paint', 0x7a8880); for (const z of [z0, SZ - 0.03]) b.at(SX1, -0.02, z, () => b.box(-len, 0, -0.16, 0.06, -0.02, 0.02, { cut: 1 }), 0, 0, a)
  rail(b, [[SX1 - 0.1, -0.05, SZ], [(SX0 + SX1) / 2, D / 2, SZ], [SX0, D, SZ]], 0.9)
  b.floor(SX0, SX1, U[2], SZ, D, 0, 'x')
  for (let i = 0; i < 9; i++) { const x0 = SX0 + (i * run) / 9, y = D * (1 - i / 9); b.wall(x0, SZ, x0 + run / 9, SZ, y, y + 1.1) }
  b.wall(SX0, U[2], SX1, U[2], D, 0)
  // Nobody walks into the underside.
  b.solid(SX0 + 0.9, SX1 + 0.1, D, D + 0.75, U[2], SZ); b.solid(SX0 + 1.5, SX1 + 0.1, D, D + 1.25, U[2], SZ); b.solid(-1.9, SX1 + 0.1, D, D + 1.7, U[2], SZ)
}
function orlop(b: Builder) {
  const [x0, x1, z0, z1] = LO
  b.use('hall/boards', 0xcdbba0).face([x0, D, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1]); b.floor(x0, x1, z0, z1, D)
  for (const [k, at, a, c] of [['z', z0, x0, x1], ['Z', z1, x0, x1], ['x', x0, z0, z1], ['X', x1, z0, z1]] as const) wall(b, k, at, a, c, D, CEIL, 'hall/steel')
  b.wall(x0, z0, x1, z0, D, CEIL); b.wall(x0, z1, x1, z1, D, CEIL); b.wall(x0, z0, x0, z1, D, CEIL); b.wall(x1, z0, x1, z1, D, CEIL)
  b.use('paint', 0xcfc9b8)
  for (let x = x0 + 0.6; x < x1; x += 1.2) { if (x > U[0] - 0.1 && x < SX1 + 0.1) continue; b.box(x - 0.05, x + 0.05, CEIL - 0.16, CEIL, z0, z1, { skip: 'YzZ', cut: 1.2 }) }
  for (let x = x0 + 0.6; x < x1; x += 1.2) for (const s of [-1, 1]) b.box(x - 0.04, x + 0.04, D, CEIL, s > 0 ? z1 - 0.16 : z0, s > 0 ? z1 : z0 + 0.16, { skip: 'yY' + (s > 0 ? 'Z' : 'z'), cut: 1.2 })
  // Sack racks: two tiers each side
  const bags = [0, 1, 2, 3].map(i => b.proto(() => sack(b, 0, 0, 0, i * 7 + 1, 0.95, i === 3)))
  for (const s of [-1, 1]) for (const [a, c] of [[-9.1, -6.9], [-6.5, -4.4]]) {
    const in0 = s * 2.0, in1 = s * 3.2, za = Math.min(in0, in1), zb = Math.max(in0, in1)
    b.use('furn/oak', 0xa8835a)
    for (const y of [0.1, 1.16]) { b.box(a, c, D + y, D + y + 0.05, za, zb, { cut: 0.9 }); b.box(a, c, D + y + 0.28, D + y + 0.34, in0 - 0.015, in0 + 0.015, { cut: 1.1 }) }
    for (const x of [a, c]) for (const z of [in0, in1]) b.box(x - 0.045, x + 0.045, D, CEIL - 0.02, z - 0.045, z + 0.045, { skip: 'yY', cut: 1.2 })
    b.solid(a, c, D, CEIL, za, zb); b.at(0, D, 0, () => contact(b, (a + c) / 2, (za + zb) / 2, (c - a) / 2 + 0.1, 0.7))
    for (const [j, y] of [[0, 0.15], [1, 1.21]]) for (let i = 0; i < 4; i++) for (let r = 0; r < 2; r++) { const q = i * 7 + r * 3 + j * 11 + (s > 0 ? 50 : 0) + Math.round(a * 3); if (j && !r && hash(q) < 0.25) continue; b.stamp(bags[Math.floor(hash(q + 2) * 3)], a + 0.3 + i * ((c - a - 0.6) / 3), D + y, s * (2.32 + r * 0.55), hash(q) * 6, 0.95 + 0.12 * hash(q + 1), 0.1 * (hash(q + 3) - 0.5)) }
    faces.put(s > 0 ? (a < -7 ? 'ny' : 'boston') : a < -7 ? 'chicago' : 'phila', (a + c) / 2, D + 1.02, in0 - s * 0.02, 0.85, 0.12, [0.58, 0, 0.04], s > 0 ? PI : 0)
    b.use('furn/oak', 0x8a6a48).box((a + c) / 2 - 0.46, (a + c) / 2 + 0.46, D + 0.94, D + 1.1, in0 - 0.015, in0 + 0.015, { cut: 1 })
  }
  // Heap at the aft bulkhead
  for (let i = 0; i < 9; i++) { const z = -1.2 + (i % 5) * 0.6, y = i < 5 ? 0 : 0.36; b.stamp(bags[i < 5 ? 3 : 3], x0 + 0.5 + 0.1 * hash(i), D + y, z + (i < 5 ? 0 : 0.3), (hash(i) - 0.5) * 0.7 + HP, 1) }
  b.solid(x0, x0 + 1, D, D + 0.8, -1.6, 1.6); b.at(0, D, 0, () => contact(b, x0 + 0.5, 0, 0.6, 1.6))
  // Landing place of the hoist, sack truck
  b.use('furn/oak', 0x8f6d48).box(HX - 0.6, HX + 0.6, D, D + 0.08, HZ - 0.6, HZ + 0.6, { skip: 'y', cut: 0.7 })
  for (const [x, z, s] of [[-1.3, 2.9, 3], [-0.75, 2.75, 4], [-0.2, 2.95, 5], [-1.0, 2.35, 6], [-3.7, 2.95, 7]]) { sack(b, x, D, z, s); b.solid(x - 0.22, x + 0.22, D, D + 0.7, z - 0.2, z + 0.2); b.at(0, D, 0, () => contact(b, x, z, 0.3, 0.28)) }
  b.at(0.2, D, 2.0, () => { const n = k4(b, 4, 6, 8, 10); b.use('furn/oak', 0x9a7048); for (const z of [-0.2, 0.2]) b.rod([0, 0.1, z], [0.42, 1.25, z], 0.022, n); b.use('iron', 0xffffff); for (const q of [0.15, 0.45, 0.75]) b.rod([0.37 * q + 0.03, 0.1 + 1.0 * q, -0.2], [0.37 * q + 0.03, 0.1 + 1.0 * q, 0.2], 0.014, n); b.box(-0.22, 0.02, 0.06, 0.08, -0.2, 0.2, { cut: 1 }); for (const z of [-0.26, 0.26]) b.at(0.06, 0.1, z, () => b.lathe([[0.1, -0.025], [0.1, 0.025], [0.02, 0.03]], n * 2), 0, HP); b.solid(-0.2, 0.45, 0, 1.2, -0.28, 0.28) })
  b.at(x1, D, 0.4, () => door(b, 0x66746e), -HP); faces.put('orlop', x1 - 0.02, D + 2.32, 0.4, 0.7, 0.12, [0.55, 0, 0.04], -HP)
  P.bulb(b, -7.9, CEIL - 0.02, 0, 1.35, 0xffcf94, 6.5); P.bulb(b, -5.2, CEIL - 0.02, 0.2, 1.25, 0xffcf94, 6); P.bulb(b, 0.0, CEIL - 0.02, 0.6, 1.2, 0xffcf94, 5.5)
  b.lamp(HX, D + 1.9, 0.6, 0.9, 0xffcf94, 4.5)
}
function hoist(b: Builder) {
  const n = k4(b, 8, 12, 18, 24)
  b.use('iron', 0xffffff).box(HX - 1.2, HX + 1.2, H - 0.12, H - 0.1 + 0.02, HZ - 0.07, HZ + 0.07, { cut: 1 }).box(HX - 1.2, HX + 1.2, H - 0.24, H - 0.22, HZ - 0.07, HZ + 0.07, { cut: 1 }).box(HX - 1.2, HX + 1.2, H - 0.23, H - 0.1, HZ - 0.01, HZ + 0.01, { cut: 1 })
  b.use('paint', 0x8a2f22).at(HX, H - 0.46, HZ - 0.06, () => { b.lathe([[0.001, 0], [0.13, 0], [0.15, 0.02], [0.15, 0.1], [0.13, 0.12], [0.001, 0.12]], n) }, 0, HP)
  b.use('iron', 0xffffff).box(HX - 0.03, HX + 0.03, H - 0.34, H - 0.2, HZ - 0.09, HZ + 0.09, { cut: 1 })
  // Hand chain in a loop
  const links = (y0: number, y1: number) => { if (!b.q.tier) { b.use('steel', 0x9c9a94).rod([0, y0, 0], [0, y1, 0], 0.01, 3); return } const k = Math.ceil((y1 - y0) / 0.058), m = b.q.tier > 1 ? 8 : 6, one = b.proto(() => b.use('steel', 0x9c9a94).tube(ring(1, m).map(p => [p[0] * 0.016, p[1] * 0.038, 0] as const), 0.006, b.q.tier > 1 ? 4 : 3, true)); for (let i = 0; i < k; i++) b.stamp(one, 0, y0 + (i + 0.5) * 0.058, 0, (i % 2) * HP) }
  b.at(HX + 0.14, 0, HZ - 0.02, () => links(-1.9, H - 0.46)); b.at(HX + 0.2, 0, HZ - 0.02, () => links(-1.9, H - 0.46))
  b.part('sack', HX, D + 0.09, HZ, () => {
    sack(b, 0, 0, 0, 2, 1.1); b.use('iron', 0xffffff).tube([[0, 0.72, 0], [0.05, 0.76, 0], [0.05, 0.84, 0], [0, 0.88, 0], [0, 0.96, 0]], 0.014, 6)
    b.at(0, 0, 0, () => links(0.94, 4.6))
  })
}
/** The ship's cat, sitting on the sorting table, facing +x. */
function cat(b: Builder, x: number, y: number, z: number, yaw: number) {
  const n = k4(b, 8, 12, 18, 24)
  b.at(x, y, z, () => {
    const body = (px: number, py: number, pz: number, rx: number, ry: number, rz: number, tilt = 0) => b.at(px, py, pz, () => b.ball(0, 0, 0, 1, n), 0, 0, tilt, [rx, ry, rz])
    b.use('mail/fur'); body(-0.06, 0.095, 0, 0.115, 0.1, 0.095); body(0.0, 0.16, 0, 0.082, 0.13, 0.075, -0.28); body(0.055, 0.275, 0, 0.056, 0.05, 0.053); body(0.035, 0.225, 0, 0.05, 0.05, 0.048)
    for (const s of [-1, 1]) {
      body(-0.03, 0.06, s * 0.075, 0.08, 0.06, 0.035)
      b.tube([[0.045, 0.15, s * 0.03], [0.068, 0.08, s * 0.032], [0.072, 0.012, s * 0.032]], 0.017, k4(b, 4, 6, 8, 10))
      b.at(0.045, 0.312, s * 0.034, () => b.lathe([[0.022, 0], [0.014, 0.022], [0.001, 0.042]], k4(b, 4, 5, 7, 9), 0.55, 1), 0, s * 0.3)
    }
    b.tint(0xffffff).use('matte', 0xe8dccb); body(0.055, 0.17, 0, 0.036, 0.06, 0.04, -0.2); body(0.097, 0.262, 0, 0.022, 0.018, 0.026); for (const s of [-1, 1]) { body(0.088, 0.014, s * 0.032, 0.03, 0.014, 0.02); body(0.05, 0.014, s * 0.085, 0.032, 0.014, 0.018) }
    b.use('matte', 0xa85c50); body(0.118, 0.27, 0, 0.005, 0.005, 0.007)
    for (const s of [-1, 1]) { b.use('gloss', 0xb9b040); body(0.1, 0.286, s * 0.023, 0.007, 0.0085, 0.0095); b.use('gloss', 0x060606); body(0.1055, 0.286, s * 0.0235, 0.0025, 0.0075, 0.0028) }
    if (b.q.tier > 1) { b.use('matte', 0xf0ece4); for (const s of [-1, 1]) for (const q of [-0.3, 0, 0.3]) b.rod([0.108, 0.262, s * 0.015], [0.115, 0.262 + q * 0.03, s * 0.075], 0.0006, 3) }
  }, -yaw)
  // Tail over the edge of the table
  const c = Math.cos(yaw), s = Math.sin(yaw)
  b.part('tail', x - c * 0.13, y + 0.036, z - s * 0.13, () => b.use('mail/fur').tube(Array.from({ length: k4(b, 5, 8, 11, 15) + 1 }, (_, i, ) => { const t = i / k4(b, 5, 8, 11, 15); return [-0.02 - 0.15 * t - 0.03 * Math.sin(t * 5), -0.014 + 0.012 * Math.sin(t * 9) * t, 0.13 * Math.sin(t * 2.4)] as const }), t => 0.019 * (1 - 0.45 * t ** 3), k4(b, 5, 7, 9, 12)), -yaw)
  contact(b, x, z, 0.16, 0.12, 0.9, y + 0.003)
}
const label = (text: string, back = '#1f2a3c', ink = '#efe4c8') => (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = ink; g.font = `700 ${h * 0.5}px Georgia,serif`; g.fillText(text, w / 2, h * 0.54, w * 0.92) }
const ledger = (head: string, seed: number) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#f1e7cd'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2a33'; g.font = `600 ${w * 0.075}px Georgia,serif`; g.fillText(head, w / 2, h * 0.05)
  g.strokeStyle = '#b9655a'; g.lineWidth = 1; for (const x of [0.16, 0.68, 0.84]) { g.beginPath(); g.moveTo(w * x, h * 0.09); g.lineTo(w * x, h * 0.97); g.stroke() }
  g.font = `italic ${w * 0.055}px Georgia,serif`; const to = ['New York', 'Boston', 'Chicago', 'Philadelphia', 'Montreal', 'San Francisco', 'Pittsburgh', 'Toronto']
  for (let i = 0; i < 18; i++) { const y = h * (0.125 + i * 0.047); g.strokeStyle = '#9fb0bd'; g.beginPath(); g.moveTo(w * 0.03, y + 6); g.lineTo(w * 0.97, y + 6); g.stroke(); if (i > 13 && seed > 1) continue; g.fillStyle = '#22305a'; g.fillText(String(31 + i + seed * 18), w * 0.09, y); g.fillText(to[(i * 3 + seed) % 8], w * 0.42, y); g.fillText((8 + ((i * 7 + seed * 5) % 31)) + ' oz', w * 0.76, y); g.fillText('✓', w * 0.9, y) }
}

export default station('mail', {
  size: [U[0], U[1], H, U[2], U[3]], mood: 'work',
  people: [
    { kind: 'officer', x: -0.35, y: 0, z: 1.6, yaw: HP, pose: 'stand', seed: 61 },
    { kind: 'officer', x: 1.5, y: 0, z: -1.72, yaw: -HP, pose: 'stand', seed: 64 },
    { kind: 'sailor', x: -1.3, y: D, z: 1.15, yaw: 2.7, pose: 'stand', seed: 66 },
    { kind: 'officer', x: -8.1, y: D, z: 0.9, yaw: 1.9, pose: 'stand', seed: 69 },
  ],
  *build(b, ctx) {
    const row = (i: number, text: string, back?: string): [number, number, number, number, ReturnType<typeof label>] => [(i % 4) * 256, 320 + Math.floor(i / 4) * 40, 256, 38, label(text, back)]
    faces = new Faces(b, 480, {
      book: [0, 0, 224, 320, ledger('PARCEL POST', 0)], book2: [226, 0, 224, 320, ledger('R.M.S. TITANIC', 2)], clock: [460, 0, 256, 256, clockFace(5, 40)],
      usa: row(0, 'UNITED STATES'), ny: row(1, 'NEW YORK'), can: row(2, 'CANADA'), mex: row(3, 'MEXICO & SOUTH'), boston: row(4, 'BOSTON'), chicago: row(5, 'CHICAGO'), phila: row(6, 'PHILADELPHIA'), reg: row(7, 'REGISTERED MAIL', '#5c1c18'),
      parcel: row(8, 'PARCEL POST', '#5c1c18'), gdeck: row(9, 'G DECK', '#23302a'), orlop: row(10, 'ORLOP DECK', '#23302a'),
    })
    upper(b); yield
    stair(b); orlop(b); yield
    hoist(b); cat(b, 2.1, 0.85, -0.02, 2.5)
    yield* finish(b, (x, y, z, _nx, ny, _nz, o) => {
      x -= b.origin[0]; y -= b.origin[1]; z -= b.origin[2]
      const low = y < -0.3, r = low ? LO : U, f = low ? y - D : y, e = Math.max(0, Math.min(x - r[0], r[1] - x, z - r[2], r[3] - z))
      o.ao = (0.68 + 0.32 * Math.min(1, e / 0.7)) * (ny < 0.5 && f < 0.5 ? 0.66 + 0.68 * Math.max(0, f) : 1) * (low && x < -4.3 && Math.abs(z) > 2.1 && ny > 0.3 ? 0.8 : 1); o.sky = 0
    })
    const m = faces.mesh('mail:faces'); m.userData.own = true; b.part('faces', 0, 0, 0, () => {}).add(m)
    const [ox, oy, oz] = b.origin
    b.interact({ id: 'hoist', x: HX, y: D + 1.1, z: HZ, r: 3.1, label: 'Kettenzug bedienen', on: () => { if (lift < 8) return; lift = 0; ctx.sound.play('lift', { x: HX + ox, y: D + oy + 1, z: HZ + oz, volume: 0.6, time: 6 }); void ctx.ui.say('', 'Der Sack schwebt durch die Luke ins Sortierzimmer und wieder hinab.') } })
    b.interact({ id: 'hoist2', x: HX, y: 1.0, z: HZ, r: 1.9, label: 'Kettenzug bedienen', on: () => b.interacts.find(i => i.id === 'hoist')!.on() })
    b.interact({ id: 'cat', x: 2.1, y: 1.0, z: -0.02, r: 1.7, label: 'Katze streicheln', on: () => { purr = 6; ctx.sound.play('cat', { x: 2.1 + ox, y: oy + 1, z: -0.02 + oz }); void ctx.ui.say('', 'Die Katze schnurrt. Auch Schiffe hielten Katzen gegen Mäuse. Die Stewardess Violet Jessop erinnerte sich später an eine namens Jenny.') } })
    exit(b, ctx, 'mail', U[1] - 0.1, 1.6, 7); exit(b, ctx, 'mail', LO[1] - 0.1, 0.4, 8, D + 1.1, 'Zum Orlopdeck')
    b.spot('mail', 3.5, 0, 1.45, PI + 0.28, -0.06)
    b.spot('mail/Briefsortierung', 0.55, 0, 1.0, HP - 0.35, -0.08); b.spot('mail/Einschreiben und Waage', -2.35, 0, -0.35, PI, -0.3); b.spot('mail/Paketbuch', 2.45, 0, -1.3, -0.3, -0.36)
    b.spot('mail/Postsäcke auf Orlop', -3.7, D, 0.1, PI - 0.25, -0.06); b.spot('mail/Kettenzug', -5.0, D, 0.3, 0.52, 0.03); b.spot('mail/Katze am Sortiertisch', 1.75, 0, 1.0, -1.28, -0.5)
    lift = 9; purr = 0; home = b.parts.sack.position.y
  },
  update(dt, ctx, b) {
    faces.update(ctx)
    const s = b.parts.sack as T.Group
    if (lift < 8) {
      lift = Math.min(8, lift + dt)
      const k = Math.min(1, lift / 3.2, (8 - lift) / 3.2), e = k * k * (3 - 2 * k)
      s.position.y = home + 3.0 * e; s.rotation.y = e * 1.6; s.rotation.x = 0.03 * Math.sin(lift * 3.1) * e; s.updateMatrixWorld()
    }
    purr = Math.max(0, purr - dt)
    const t = b.parts.tail, k = purr > 0 ? 1 : 0.35, p = ctx.time
    t.rotation.y = -2.5 + k * 0.38 * Math.sin(p * (purr > 0 ? 3.4 : 1.1)) + 0.1 * Math.sin(p * 0.63); t.updateMatrixWorld()
  },
})
