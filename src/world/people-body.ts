/** Dresses and builds one figure as a single skinned geometry. Body space: feet at 0, +x forward, +z right. */
import * as T from 'three'
import type { PersonOpts } from './people.ts'
import { HeadMaker, HEAD, type Beard, type Face, type Hair, type Hat } from './people-head.ts'
import { Mesher, blend, gauss, mix, random, shade, sm, spline, steps, type Colour, type Mat, type V3, type Weights } from './people-mesh.ts'

/** Bones: 0 hips 1 chest 2 head · right arm 3 4 5 · left arm 6 7 8 · right leg 9 10 11 · left leg 12 13 14 · 15 lids 16 prop A 17 prop B */
export const B = { hips: 0, chest: 1, head: HEAD, armR: 3, armL: 6, legR: 9, legL: 12, lids: 15, propA: 16, propB: 17 } as const
export interface Rig {
  /** Joint heights and offsets after scaling. */
  hip: V3; knee: number; ankle: number; waist: number; neck: V3; head: V3; shoulder: V3; elbow: number; wrist: number
  /** Overall scale relative to a man, gait and habits. */
  k: number; skirt: boolean; prop: Prop
  /** Eye axis in body space. */
  eye: [number, number]
}
export type Prop = 'none' | 'violin' | 'cello' | 'shovel' | 'doll' | 'cane'
export interface Look { rig: Rig; build(detail: number): T.BufferGeometry }

const MARK = [0, 0.085, 0.49, 0.9, 1.08, 1.43, 1.49, 1.645]
const WOOL: Mat = [0.92, 0, 1, 0], FINE: Mat = [0.8, 0, 0.6, 0], SILK: Mat = [0.42, 0, 0.35, 0], LEATHER: Mat = [0.3, 0, 0, 0], BRASS: Mat = [0.28, 0.9, 0, 0], FUR: Mat = [0.95, 0, 1, 0.66], SKIN: Mat = [0.55, 0, 0, 1], LINEN: Mat = [0.7, 0, 0.2, 0]
const GOLD = 0xd9ab50

// Torso rows: y, front, back, half width, centre x
type Rows = readonly (readonly number[])[]
const NECKLINE = [[1.40, 0.114, 0.124, 0.166, -0.006], [1.445, 0.086, 0.106, 0.142, -0.012], [1.476, 0.062, 0.083, 0.094, -0.014], [1.5, 0.056, 0.066, 0.068, -0.012]]
const CHEST = [[1.07, 0.122, 0.112, 0.156, 0], [1.2, 0.134, 0.119, 0.162, 0], [1.32, 0.137, 0.127, 0.164, -0.002], ...NECKLINE]
const COAT: Rows = [[0.42, 0.162, 0.17, 0.205, 0], [0.62, 0.15, 0.162, 0.197, 0], [0.8, 0.142, 0.154, 0.188, 0], [0.94, 0.136, 0.144, 0.178, 0], ...CHEST]
const JACKET: Rows = [[0.79, 0.142, 0.156, 0.188, 0], [0.86, 0.138, 0.152, 0.184, 0], [0.96, 0.132, 0.14, 0.174, 0], ...CHEST]
const SHORT: Rows = [[0.965, 0.13, 0.138, 0.17, 0], [1.0, 0.126, 0.128, 0.164, 0], ...CHEST]
const SHIRT: Rows = [[0.8, 0.06, 0.08, 0.11, 0], [0.87, 0.1, 0.118, 0.158, 0], [0.92, 0.112, 0.13, 0.17, 0], [0.98, 0.117, 0.122, 0.163, 0], [1.07, 0.113, 0.1, 0.147, 0], [1.2, 0.123, 0.108, 0.155, 0], [1.32, 0.124, 0.116, 0.162, -0.002], ...NECKLINE.map(r => [r[0], r[1] * 0.96, r[2] * 0.96, r[3] * 0.98, r[4]])]
const LNECK = [[1.4, 0.108, 0.106, 0.148, -0.006], [1.445, 0.076, 0.09, 0.122, -0.012], [1.476, 0.052, 0.068, 0.08, -0.014], [1.5, 0.045, 0.054, 0.053, -0.012]]
const BUST = [[1.12, 0.096, 0.094, 0.121, 0], [1.2, 0.11, 0.098, 0.13, 0], [1.29, 0.147, 0.103, 0.143, 0], ...LNECK]
const GOWN: Rows = [[0.025, 0.17, 0.215, 0.192, -0.01], [0.09, 0.158, 0.19, 0.178, -0.006], [0.3, 0.148, 0.17, 0.167, 0], [0.55, 0.142, 0.162, 0.166, 0], [0.76, 0.138, 0.164, 0.176, 0], [0.92, 0.126, 0.154, 0.176, 0], [1.02, 0.108, 0.122, 0.147, 0], ...BUST]
const LCOAT: Rows = [[0.4, 0.17, 0.19, 0.202, 0], [0.6, 0.158, 0.18, 0.194, 0], [0.8, 0.15, 0.176, 0.192, 0], [0.94, 0.138, 0.162, 0.184, 0], [1.06, 0.118, 0.12, 0.147, 0], [1.14, 0.118, 0.108, 0.139, 0], [1.29, 0.16, 0.116, 0.154, 0], ...LNECK.map(r => [r[0], r[1] * 1.09, r[2] * 1.08, r[3] * 1.06, r[4]])]

const bodyWeights = (p: V3): Weights => {
  const [, y, z] = p
  if (y > 0.96) { const t = sm(0.98, 1.2, y); return [B.hips, 1 - t, B.chest, t] }
  const r = sm(-0.09, 0.09, z), l = 1 - r
  if (y > 0.7) { const k = sm(0.93, 0.7, y); return [B.hips, 1 - k, B.legR, k * r, B.legL, k * l] }
  const s = sm(0.58, 0.4, y)
  return [B.legR, r * (1 - s), B.legR + 1, r * s, B.legL, l * (1 - s), B.legL + 1, l * s]
}

class Tailor {
  g = new Mesher()
  d: number
  rows: Rows = COAT
  ease = 0
  constructor(d: number) { this.d = d; this.g.w = bodyWeights }
  n(a: number, b: number, c: number, e: number) { return [a, b, c, e][this.d] }
  /** Row of the current torso surface at height y. */
  row(y: number) {
    const R = this.rows
    let i = 0
    while (i < R.length - 2 && y > R[i + 1][0]) i++
    return spline(R, i + Math.min(1, Math.max(0, (y - R[i][0]) / (R[i + 1][0] - R[i][0]))))
  }
  /** Point in front of the torso at sideways position z. */
  front(z: number, y: number, off: number): V3 {
    const r = this.row(y), s = Math.max(-0.98, Math.min(0.98, z / r[3])), a = Math.asin(Math.sign(s) * Math.abs(s) ** (1 / 0.94)), c = Math.cos(a)
    return [r[4] + Math.abs(c) ** 0.9 * r[1] + off * (0.35 + 0.65 * c), y, z + off * s * 0.8]
  }
  torso(rows: Rows, colour: Colour | ((p: V3, a: number) => Colour), folds = 0, lining: Colour = 0x0c0b0b, seed = 0) {
    const { g } = this, nu = this.n(8, 12, 19, 21), sub = this.n(1, 1, 2, 2)
    this.rows = rows
    const S = steps(rows.length, sub).map(v => spline(rows, v)), hem = rows[0][0]
    const f = (i: number, j: number): V3 => {
      const a = (i / nu) * 6.2832, inner = j < 2, s = S[Math.max(0, j - 2)], c = Math.cos(a), n = Math.sin(a)
      let k = 1 + (this.d ? folds * sm(1.0, hem, s[0]) * (Math.sin(a * 7 + seed) * 0.5 + Math.sin(a * 11 + seed * 2.3) * 0.35) : 0)
      if (inner) k = j ? 0.95 : 0.72
      return [s[4] + Math.sign(c) * Math.abs(c) ** 0.9 * (c > 0 ? s[1] : s[2]) * k, s[0] + (j === 0 ? 0.07 : 0), Math.sign(n) * Math.abs(n) ** 0.94 * s[3] * k]
    }
    g.grid(nu, S.length + 2, true, f, (p, i, j) => j < 2 ? lining : typeof colour === 'function' ? colour(p, (i / nu) * 6.2832) : colour)
  }
  /** Layer sewn onto the front: rows of [y, z0, z1]; borders are tucked in so that it reads as thick cloth. */
  patch(rows: number[][], off: number, colour: Colour | ((p: V3) => Colour), nu = this.n(4, 4, 6, 6), sub = this.n(1, 1, 2, 2), tuck = 0.004) {
    if (this.d < 2) off *= 1.6
    // Long pieces over the chest need rows of their own to follow its curve.
    const span = rows[rows.length - 1][0] - rows[0][0]
    if (rows[rows.length - 1][0] > 1.3) sub = Math.max(sub, Math.ceil(span / (rows.length - 1) / 0.08))
    const S = steps(rows.length, sub).map(v => spline(rows, v)), nv = S.length
    this.g.grid(nu, nv + 2, false, (i, j) => {
      const s = S[Math.min(nv - 1, Math.max(0, j - 1))], rim = i === 0 || i === nu - 1 || j === 0 || j === nv + 1
      const t = i === 0 ? 0 : i === nu - 1 ? 1 : (i - 1) / (nu - 3)
      return this.front(mix(s[1], s[2], t), s[0], rim ? -tuck : off)
    }, typeof colour === 'function' ? p => colour(p) : colour)
  }
  buttons(list: [number, number][], r: number, colour: Colour, off = 0.004) {
    if (this.d < 2) off = off * 1.6 + 0.004
    for (const [z, y] of list) { const p = this.front(z, y, off), q = this.front(z, y, off + 0.05); this.g.dome(p, [q[0] - p[0], 0, q[2] - p[2]], r, r * 0.55, this.n(4, 5, 8, 9), colour) }
  }
  /** Sleeve for side s; rows [y, radius]. */
  sleeve(s: number, colour: Colour | ((p: V3) => Colour), o: { k?: number; end?: number; puff?: number; wrinkle?: number; cuff?: number } = {}) {
    const { g } = this, k = o.k ?? 1, end = o.end ?? 0.905, b = s > 0 ? B.armR : B.armL, seg = this.n(5, 7, 10, 11), sub = this.n(1, 1, 2, 2), pf = o.puff ?? 0
    const all = [[1.474, 0.004, 0.118], [1.469, 0.027, 0.13], [1.447, 0.043 + pf, 0.146], [1.405, 0.0535 + pf, 0.168], [1.345, 0.058 + pf * 0.6, 0.18], [1.25, 0.0535, 0.185], [1.135, 0.048, 0.187], [1.02, 0.0445, 0.187], [0.93, 0.0415, 0.187], [0.905, 0.041, 0.187]]
    const keys = all.filter((r, i) => r[0] > end + 0.02 && (this.d || i !== 4 && i !== 7))
    keys.push([end, keys[keys.length - 1][1] * 0.97, 0.187], [end + 0.003, (o.cuff ?? 0.03) / k, 0.187], [end + 0.03, 0.02, 0.187])
    const old = g.w
    g.w = p => armWeights(p, b)
    const S = steps(keys.length, sub).map(v => spline(keys, v))
    g.grid(seg, S.length, true, (i, j) => {
      const a = (i / seg) * 6.2832, r = S[j], e = r[0]
      const w = this.d > 1 ? (o.wrinkle ?? 1) * 0.0028 * (gauss(e - 1.13, 0.06) * Math.sin(e * 190 + Math.cos(a) * 2.4) + 0.6 * gauss(e - 0.95, 0.04) * Math.sin(e * 210 + a) + 0.4 * gauss(e - 1.34, 0.06) * Math.sin(e * 90 + a * 2)) : 0
      return [-0.004 + Math.cos(a) * (r[1] * k * 1.07 + w), e, s * (r[2] + Math.sin(a) * (r[1] * k * 0.94 + w))]
    }, p => { const c = typeof colour === 'function' ? colour(p) : colour; return shade(c, mix(0.74, 1.02, sm(-0.05, 0.03, s * p[2] - 0.187)) * (p[1] > end + 0.0045 || p[1] < end + 0.001 ? 1 : 0.4)) }, true)
    g.w = old
  }
  /** Rings of braid on the sleeve. */
  braid(s: number, ys: number[], r: number, colour: Colour, h = 0.005) {
    const { g } = this, old = g.w, seg = this.n(5, 7, 10, 11)
    g.w = (s > 0 ? B.armR : B.armL) + 1
    if (!this.d && ys.length > 1) { h = (ys[ys.length - 1] - ys[0]) * 0.36; ys = [(ys[0] + ys[ys.length - 1]) / 2] }
    for (const y of ys) g.grid(seg, 4, true, (i, j) => { const a = (i / seg) * 6.2832, q = r + [-0.004, 0.0022, 0.0022, -0.004][j]; return [-0.004 + Math.cos(a) * q * 1.07, y + [-h, -h, h, h][j], s * (0.187 + Math.sin(a) * q * 0.94)] }, colour)
    g.w = old
  }
  hand(s: number, colour: Colour, m: Mat, bare = false, k = 1) {
    const { g } = this, b = s > 0 ? B.armR : B.armL, seg = this.n(4, 6, 9, 9), old = g.w, z0 = 0.187
    g.m = m
    g.w = p => { const t = sm(0.9, 0.868, p[1]); return [b + 1, 1 - t, b + 2, t] }
    const palm = [[0.93, 0.026 * k, 0.021, 0], [0.89, 0.0265 * k, 0.019, 0.002], [0.868, 0.031 * k, 0.0165, 0.004], [0.84, 0.039 * k, 0.0155, 0.004], [0.805, 0.041 * k, 0.0135, 0.002], [0.79, 0.038 * k, 0.0105, 0.001]]
    const low = this.d < 2
    if (low) palm.push([0.757, 0.036, 0.0115, -0.002], [0.722, 0.03, 0.0095, -0.01], [0.707, 0.012, 0.004, -0.014])
    palm.push([palm[palm.length - 1][0] - 0.001, 0, 0, palm[palm.length - 1][3]])
    const S = steps(palm.length, this.n(1, 1, 1, 2)).map(v => spline(palm, v)), tone = (p: V3) => shade(colour, mix(0.8, 1, sm(0.7, 0.78, p[1])))
    g.grid(seg, S.length, true, (i, j) => { const a = (i / seg) * 6.2832, r = S[j]; return [Math.cos(a) * r[1] - 0.001, r[0], s * (z0 + r[3] + Math.sin(a) * r[2])] }, tone)
    g.w = b + 2
    if (!low) for (let f = 0; f < 4; f++) {
      const x = [0.0285, 0.0095, -0.0095, -0.0275][f] * k, l = [0.07, 0.079, 0.073, 0.058][f], c = 0.5 + f * 0.14, r = [0.0088, 0.0092, 0.0088, 0.0078][f] * (0.55 + 0.45 * k)
      const at = (t: number): V3 => { const a = c * t * 1.25; return [x * (1 - 0.06 * t), 0.796 - l * (Math.sin(a) / (c * 1.25)), s * (z0 + 0.001 - l * (1 - Math.cos(a)) / (c * 1.25))] }
      g.tube([at(0), at(0.36), at(0.7), at(0.93), at(1)], [r, r, r * 0.92, r * 0.78, r * 0.42], this.n(3, 4, 4, 5), p => shade(colour, bare && p[1] < 0.796 - l * 0.84 ? 1.08 : mix(0.8, 1, sm(0.72, 0.8, p[1]))))
    }
    const thumb: V3[] = [[0.018, 0.875, s * (z0 - 0.002)], [0.038 * k, 0.846, s * (z0 - 0.008)], [0.05 * k, 0.818, s * (z0 - 0.014)], [0.053 * k, 0.795, s * (z0 - 0.02)], [0.0525 * k, 0.786, s * (z0 - 0.022)]], tr = [0.01, 0.0125, 0.0105, 0.0088, 0.0045]
    g.tube(this.d ? thumb : [thumb[0], thumb[2], thumb[4]], this.d ? tr : [0.01, 0.0115, 0.006], this.n(4, 5, 7, 8), tone)
    g.w = old
  }
  /** Long evening glove over the bare arm. */
  glove(s: number, colour: Colour) {
    const { g } = this, b = s > 0 ? B.armR : B.armL, seg = this.n(5, 7, 10, 11), old = g.w
    const K = [[1.2, 0.03], [1.198, 0.0365], [1.16, 0.0345], [1.12, 0.034], [1.05, 0.036], [0.97, 0.0305], [0.9, 0.0245], [0.88, 0.024]]
    g.w = p => armWeights(p, b)
    const S = steps(K.length, this.n(1, 1, 1, 2)).map(v => spline(K, v))
    g.grid(seg, S.length, true, (i, j) => { const a = (i / seg) * 6.2832, q = S[j], w = this.d > 1 ? 0.0012 * Math.sin(q[0] * 260 + a) : 0; return [-0.003 + Math.cos(a) * (q[1] + w), q[0], s * (0.187 + Math.sin(a) * (q[1] + w) * 0.95)] }, p => shade(colour, mix(0.76, 1, sm(-0.04, 0.03, s * p[2] - 0.187))), true)
    g.w = old
    this.hand(s, colour, [0.6, 0, 0.1, 0], false, 0.84)
  }
  arms(s: number, colour: Colour, r: number) {
    // Bare arm under a rolled or missing sleeve.
    const { g } = this, b = s > 0 ? B.armR : B.armL, seg = this.n(5, 7, 10, 11), old = g.w
    const K = [[1.472, 0.006, 0.125], [1.46, 0.03, 0.136], [1.415, 0.047, 0.163], [1.345, 0.0505, 0.178], [1.25, 0.0455, 0.185], [1.16, 0.039, 0.187], [1.12, 0.039, 0.187], [1.05, 0.0415, 0.187], [0.97, 0.034, 0.187], [0.9, 0.0255, 0.187], [0.88, 0.024, 0.187]]
    g.w = p => armWeights(p, b); g.m = SKIN
    const S = steps(K.length, this.n(1, 1, 1, 2)).map(v => spline(K, v))
    g.grid(seg, S.length, true, (i, j) => { const a = (i / seg) * 6.2832, q = S[j]; return [-0.003 + Math.cos(a) * q[1] * r * (1.05 + 0.06 * gauss(q[0] - 1.28, 0.05)), q[0], s * (q[2] + Math.sin(a) * q[1] * r * 0.95)] }, p => shade(colour, mix(0.76, 1, sm(-0.04, 0.03, s * p[2] - 0.187))), true)
    g.w = old
  }
  legs(colour: Colour | ((p: V3) => Colour), wide = 1, m: Mat = FINE, top = 1) {
    const { g } = this, seg = this.n(5, 8, 11, 12), old = g.w
    const K = [[0.045, 0.045, 0.058, 0.047], [0.06, 0.058, 0.064, 0.054], [0.12, 0.056, 0.06, 0.052], [0.3, 0.056, 0.064, 0.055], [0.49, 0.063, 0.066, 0.06], [0.68, 0.08, 0.082, 0.072], [0.83, 0.095, 0.104, 0.083], [0.93, 0.1, 0.11, 0.08]].filter((r, i) => r[0] < top && (this.d || i !== 1 && i !== 5))
    const S = steps(K.length, this.n(1, 1, 2, 2)).map(v => spline(K, v))
    g.m = m
    for (const s of [1, -1]) {
      const b = s > 0 ? B.legR : B.legL
      g.w = p => { const k = sm(0.88, 0.76, p[1]), t = sm(0.55, 0.43, p[1]), f = sm(0.1, 0.05, p[1]) * 0.6; return p[1] > 0.6 ? [B.hips, 1 - k, b, k] : p[1] > 0.2 ? [b, 1 - t, b + 1, t] : [b + 1, 1 - f, b + 2, f] }
      g.grid(seg, S.length + 1, true, (i, j) => {
        const a = (i / seg) * 6.2832, r = S[Math.max(0, j - 1)], c = Math.cos(a), n = Math.sin(a), y = r[0], q = j ? 1 : 0.55
        const crease = 0.006 * Math.pow(Math.max(0, c), 14) * sm(0.8, 0.6, y), w = this.d > 1 ? 0.0032 * (gauss(y - 0.11, 0.04) * Math.sin(y * 150 + c * 2) + 0.7 * gauss(y - 0.5, 0.06) * Math.sin(y * 120 + a)) : 0
        return [(y < 0.2 ? -0.006 : 0) + c * ((c > 0 ? r[1] : r[2]) * mix(1, wide, sm(0.9, 0.5, y)) * q + w) + crease * q, y + (j ? 0 : 0.012), s * (mix(0.082, 0.092, sm(0.2, 0.8, y))) + n * (r[3] * mix(1, wide, sm(0.9, 0.5, y)) * q + w)]
      }, p => { const c = typeof colour === 'function' ? colour(p) : colour; return shade(c, mix(0.6, 1, sm(-0.075, 0.03, s * p[2] - 0.085)) * (p[1] > 0.0565 && p[1] < 0.058 ? 0.5 : 1)) })
    }
    g.w = old
  }
  shoes(colour: Colour, o: { heel?: number; k?: number; high?: number; spats?: Colour } = {}) {
    const { g } = this, nu = this.n(5, 7, 9, 10), old = g.w, k = o.k ?? 1, hl = o.heel ?? 0
    const K = [[-0.071, 0.012, 0.03], [-0.066, 0.027, 0.062], [-0.045, 0.034, 0.083], [-0.005, 0.0355, 0.092], [0.035, 0.035, 0.082], [0.075, 0.04, 0.061], [0.12, 0.0455, 0.047], [0.165, 0.042, 0.039], [0.195, 0.029, 0.03], [0.208, 0.012, 0.02]]
    const Q = this.d ? K : K.filter((_, i) => i % 3 === 0 || i === 1 || i === 7), S = steps(Q.length, 1).map(v => spline(Q, v))
    g.m = LEATHER
    for (const s of [1, -1]) {
      const b = (s > 0 ? B.legR : B.legL) + 2, z = s * 0.084
      g.w = b
      g.grid(nu, S.length + 2, true, (i, j) => {
        const r = S[Math.min(S.length - 1, Math.max(0, j - 1))], e = j === 0 || j === S.length + 1 ? 0 : 1, a = (i / nu) * 6.2832, n = Math.sin(a), c = Math.cos(a)
        const lift = hl * sm(0.09, 0.0, r[0])
        const y = n > 0 ? 0.012 + Math.pow(n, 0.72) * (r[2] - 0.012) * e : (n > -0.75 ? 0.008 * (1 + n) : 0)
        return [r[0] * mix(1, k, 0.6), y + lift, z + s * 0.006 * sm(0, 0.15, r[0]) + Math.sign(c) * Math.abs(c) ** 0.7 * r[1] * k * e * (n < 0 ? 1.04 : 1)]
      }, p => p[1] < 0.009 + hl * sm(0.09, 0, p[0]) ? shade(colour, 0.55) : o.spats !== undefined && p[0] < 0.07 && p[1] > 0.016 ? o.spats : colour)
      if (o.high || hl) {
        g.w = p => { const t = sm(0.1, 0.16, p[1]); return [b, 1 - t, b - 1, t] }
        if (o.high) g.grid(nu, 4, true, (i, j) => { const a = (i / nu) * 6.2832, r = [0.044, 0.05, 0.054, 0.036][j]; return [-0.012 + Math.cos(a) * r * 1.15, [0.07, 0.12, o.high!, o.high! + 0.002][j] + hl, z + Math.sin(a) * r] }, colour)
        g.w = b
        if (hl) g.grid(6, 3, true, (i, j) => { const a = (i / 6) * 6.2832, r = [0, 0.017, 0.023][j]; return [-0.042 + Math.cos(a) * r, j < 2 ? 0 : hl + 0.006, z + Math.sin(a) * r] }, shade(colour, 0.7))
      }
    }
    g.w = old
  }
  neck(skin: Colour, k: number, top = 0) {
    const { g } = this, seg = this.n(6, 8, 11, 13)
    g.m = SKIN; const old = g.w
    g.w = p => { const t = sm(1.49, 1.55, p[1]); return [B.chest, 1 - t, B.head, t] }
    const R = [[1.44, 0.058, 0.066, 0.066], [1.48, 0.053, 0.06, 0.059], [1.51, 0.052, 0.058, 0.0565], [1.545, 0.053, 0.056, 0.0555], [1.585, 0.05, 0.054, 0.053]].filter((_, i) => this.d || i % 2 === 0)
    g.grid(seg, R.length, true, (i, j) => { const a = (i / seg) * 6.2832, c = Math.cos(a), r = R[j]; return [-0.013 + 0.006 * sm(1.48, 1.58, r[0]) + c * (c > 0 ? r[1] : r[2]) * k, r[0], Math.sin(a) * r[3] * k] }, p => shade(skin, mix(0.94, 0.66, sm(1.49 + top, 1.545, p[1]) * (p[0] > -0.03 ? 1 : 0.3))))
    g.w = old
  }
  /** Standing or folded collar as a band around the neck. rows: [y, radius grow] */
  collar(rows: number[][], colour: Colour, gap = 0, k = 1) {
    const { g } = this, seg = this.n(7, 10, 15, 17), old = g.w
    g.w = p => { const t = sm(1.51, 1.56, p[1]) * 0.6; return [B.chest, 1 - t, B.head, t] }
    g.grid(seg + 1, rows.length, false, (i, j) => { const a = gap + (i / seg) * (6.2832 - gap * 2), r = rows[j]; return [-0.013 + Math.cos(a) * (0.057 + r[1]) * k, r[0] + (r[2] ?? 0) * Math.cos(a), Math.sin(a) * (0.0615 + r[1]) * k] }, colour)
    g.w = old
  }
  /** Lapels: s = side, from the collar down to y at centre offset z. */
  lapel(s: number, y: number, z: number, w: number, colour: Colour, off = 0.007) {
    const m = mix(y, 1.47, 0.58)
    this.patch([[y, s * z, s * (z + 0.008)], [mix(y, m, 0.6), s * (z + (0.045 - z) * 0.3), s * (z + w * 0.62)], [m, s * mix(z, 0.045, 0.55), s * (0.05 + w * 0.78)], [m + 0.028, s * mix(z, 0.045, 0.65), s * (0.05 + w * 0.6)], [1.455, s * 0.044, s * 0.088], [1.482, s * 0.043, s * 0.066]], off, colour)
  }
  headAt(x: number, y: number, k: number) { this.g.xf = new T.Matrix4().makeScale(k, k, k).setPosition(x, y, 0); this.g.warp = null }
}
const armWeights = (p: V3, b: number): Weights => {
  const y = p[1]
  if (y > 1.4) { const t = sm(1.475, 1.395, y) * 0.85 + 0.15; return [B.chest, 1 - t, b, t] }
  const t = sm(1.185, 1.085, y)
  return [b, 1 - t, b + 1, t]
}

const pick = <A>(r: () => number, a: readonly A[]) => a[Math.min(a.length - 1, Math.floor(r() * a.length))]

/** Decide how a person looks. Geometry is made later, once per level of detail. */
export function look(o: PersonOpts, indoors: boolean): Look {
  const r = random((o.seed ?? Math.round(o.x * 31 + o.z * 57)) + 7), kind = o.kind, fem = kind === 'lady', girl = kind === 'girl'
  const evening = (o.dress ?? (indoors ? 'evening' : 'day')) === 'evening'
  const age = kind === 'captain' ? 1 : girl ? 0 : kind === 'operator' ? 0.05 : fem ? r() * 0.5 : r() * r() * 0.95
  const skin = pick(r, [0xe8bd9f, 0xdfae8e, 0xeac4aa, 0xd9a585, 0xe3b596]), oldHair = age > 0.7
  const face: Face = {
    fem: fem || girl ? 1 : 0, child: girl ? 1 : 0, age, jaw: r() * 1.4 - 0.4, nose: 0.86 + r() * 0.3 - (fem ? 0.24 : 0), noseW: 0.92 + r() * 0.22 - (fem ? 0.12 : 0), brow: 0.6 + r() * 0.8, full: kind === 'captain' ? 0.8 : r() * 0.9,
    skin, hair: kind === 'captain' ? 0xe4e1da : oldHair ? pick(r, [0xb5b1aa, 0x8e8a86]) : pick(r, [0x2c1d14, 0x46301f, 0x5f4128, 0x1d1613, 0x7c5633, 0x8c6a42]), iris: pick(r, [0x5f8196, 0x6f8a78, 0x5a3f2a, 0x4a6f8c, 0x6b5a3a]), soot: kind === 'stoker' ? 0.55 : 0,
  }
  const H = girl ? 0.7 : (fem ? 0.945 : 1) * (0.975 + r() * 0.055), girth = (girl ? 0.76 : fem ? 0.95 : 1) * (kind === 'captain' ? 1.09 : 0.95 + r() * 0.13)
  const to = girl ? [0, 0.062, 0.335, 0.635, 0.76, 1.0, 1.04, 1.146] : MARK.map(v => v * H)
  const Y = (y: number) => { let i = 0; while (i < 6 && y > MARK[i + 1]) i++; return mix(to[i], to[i + 1], (y - MARK[i]) / (MARK[i + 1] - MARK[i])) }
  const armK = girl ? 0.74 : H, gz = girl ? 0.72 : fem ? 0.9 * girth / 0.95 : girth
  const prop: Prop = kind === 'musician' ? (o.pose === 'sit' ? 'cello' : o.pose === 'work' ? 'none' : 'violin') : kind === 'stoker' ? 'shovel' : girl ? 'doll' : kind === 'gentleman' && !evening && (o.pose ?? 'stand') === 'stand' && r() < 0.4 ? 'cane' : 'none'
  const hk = girl ? 0.885 : fem ? 0.95 : 0.99 + r() * 0.03
  const rig: Rig = {
    hip: [0, Y(0.9), 0.086 * gz], knee: Y(0.49), ankle: Y(0.085), waist: Y(1.06), neck: [-0.012, Y(1.5), 0], head: [0.012 * armK, Y(1.645), 0], shoulder: [-0.004, Y(1.41), 0.168 * gz], elbow: Y(1.135), wrist: Y(0.885),
    k: armK, skirt: fem || girl, prop, eye: [0.012 * armK + 0.0615 * hk, Y(1.645)],
  }

  // Wardrobe, decided once so that both levels of detail match.
  const navy = 0x1c2131, black = 0x2a2a30, gloves = r() < 0.55, pal = r(), pal2 = r(), stripes = kind === 'captain' ? 4 : 1 + Math.floor(r() * 2.99), hatPick = r(), stick = r()
  let hair: Hair = fem ? 'pompadour' : girl ? 'long' : r() < 0.6 ? 'slick' : 'short', beard: Beard = 'none', hat: Hat = 'none', hatC = black, trim = 0x18181c
  if (kind === 'captain') { beard = 'full'; hat = 'captain'; hatC = 0x202536 }
  else if (kind === 'officer') { beard = pick(r, ['none', 'moustache', 'none', 'none'] as const); hat = 'officer'; hatC = 0x202536 }
  else if (kind === 'sailor') { beard = pick(r, ['none', 'moustache', 'stubble'] as const); hat = 'sailor'; hatC = 0x252a3a }
  else if (kind === 'stoker') { beard = pick(r, ['moustache', 'stubble', 'none', 'stubble'] as const); hat = hatPick < 0.5 ? 'flat' : 'none'; hatC = 0x35302b }
  else if (kind === 'operator') hat = 'phones'
  else if (kind === 'musician') beard = hatPick < 0.4 ? 'moustache' : 'none'
  else if (kind === 'gentleman') { beard = age > 0.7 && pal < 0.5 ? 'full' : pick(r, ['handlebar', 'moustache', 'moustache', 'none', 'none'] as const); if (!evening) { hat = hatPick < 0.45 ? 'bowler' : hatPick < 0.72 ? 'top' : 'flat'; hatC = hat === 'flat' ? pick(r, [0x6a5a44, 0x55544f, 0x4a4238]) : hat === 'bowler' ? pick(r, [0x232225, 0x3b2d24, 0x232225]) : 0x1b1b20 } }
  else if (fem) { if (evening) { hat = hatPick < 0.6 ? 'comb' : 'none'; trim = 0xcfc6b4 } else hat = hatPick < 0.42 ? 'picture' : hatPick < 0.8 ? 'plume' : 'toque' }
  else if (girl) { hat = 'ribbon'; trim = pick(r, [0xb8323c, 0xe9e2d6, 0x4a6ca0]) }
  const coat = fem ? pick(r, [0x59403c, 0x3a4a5c, 0x6d6656, 0x4b2f3f, 0x3d4a3e, 0x80705c, 0x2f2f3a]) : girl ? pick(r, [0xa8433f, 0x5f7a96, 0xb59a72]) : pick(r, [0x34343a, 0x4a4540, 0x2b2d36, 0x55504a, 0x3c332c])
  const gown = evening ? pick(r, [0x8fa9a6, 0xb98e8c, 0x7a3440, 0xcbb98e, 0x4e6a86, 0x8c7aa0, 0x2c2a33]) : blend(coat, 0xd8cbb8, 0.25)
  if (fem && !evening) { hatC = pal < 0.5 ? (shade(coat, 0.85).reduce((a, v) => a * 256 + Math.round(v), 0)) : pick(r, [0x26232a, 0x4e3a30, 0xcdbfa6]); trim = pick(r, [0xb7566a, 0xd9c7a8, 0x6f86a8, 0xc9973f, 0x8c4058]) }
  const fur = pick(r, [0x4a3224, 0x2b211c, 0x8a7358, 0xb9ab97])

  const build = (d: number) => {
    const t = new Tailor(d), g = t.g, warp = (p: V3): V3 => { return [p[0] * (girl ? 0.74 : fem ? 0.96 : 1) * (p[1] < 0.2 ? 1 : girth / (girl ? 0.76 : fem ? 0.95 : 1)), Y(p[1]), p[2] * gz] }
    g.warp = warp
    g.ao = p => { const q = Math.abs(p[2]); return 1 - 0.3 * gauss(q - 0.15, 0.03) * sm(0.8, 0.95, p[1]) * sm(1.4, 1.3, p[1]) * (p[0] < 0.11 ? 1 : 0.4) }
    const vee = (p: V3, c: Colour, low = 1.38, w: Colour = 0xf2efe8, wide = 0): Colour => d > 1 && p[0] > 0.02 && p[1] > low && Math.abs(p[2]) < (wide || 0.05 * sm(low - 0.03, 1.45, p[1])) ? w : c
    const both = (f: (s: number) => void) => { f(1); f(-1) }
    const shirtFront = (low: number, w: number, c: Colour = 0xf2efe8, off = 0.0045) => { g.m = LINEN; t.patch([[low, -0.004, 0.004], [mix(low, 1.46, 0.5), -w * 0.72, w * 0.72], [1.44, -w, w], [1.485, -w * 0.95, w * 0.95]], off, c, undefined, undefined, 0.006) }
    const wing = (c: Colour = 0xf4f1ea) => { g.m = LINEN; t.collar([[1.478, 0.004], [1.49, 0.0045], [1.535, 0.003, -0.006], [1.535, 0.0005, -0.006], [1.5, 0]], c, 0.1) }
    const tie = (c: Colour, low: number) => { g.m = SILK; t.patch([[low, -0.012, 0.012], [mix(low, 1.48, 0.6), -0.017, 0.017], [1.468, -0.009, 0.009]], 0.0115, c, 4, undefined, 0.002); g.ball(0.052, 1.482, 0, 0.011, 0.014, 0.0135, t.n(4, 5, 7, 7), c) }
    const bow = (c: Colour) => { g.m = SILK; const q = t.n(4, 5, 7, 8); both(s => g.grid(q, 4, false, (i, j) => { const u = i / (q - 1), w = 0.005 + 0.013 * sm(0, 0.8, u); return [0.054 - u * 0.006 + 0.004 * Math.cos((j / 3 - 0.5) * 3), 1.497 + (j / 3 - 0.5) * 2 * w, s * u * 0.04] }, c, s < 0)); g.ball(0.057, 1.497, 0, 0.007, 0.008, 0.007, t.n(4, 5, 7, 7), c) }
    const skinHands = kind === 'stoker' ? blend(skin, 0x15120f, 0.5) : skin

    if (kind === 'captain' || kind === 'officer') {
      const c = navy, dbl = kind === 'captain' ? 0.85 : 1
      g.m = WOOL
      t.torso(COAT, p => vee(p, shade(c, mix(0.82, 1.06, sm(0.4, 1.3, p[1])))), 0.028, 0x0b0b10, pal * 6)
      // Overlapping front with its edge, two rows of buttons.
      t.patch([[0.425, -0.1, 0.03], [0.7, -0.085, 0.03], [1.0, -0.073, 0.03], [1.2, -0.078, 0.028], [1.27, -0.066, 0.018]], 0.004, shade(c, 1.06))
      shirtFront(1.245, 0.045); wing(); tie(0x111115, 1.3)
      g.m = WOOL
      both(s => t.lapel(s, 1.245, s > 0 ? 0.006 : 0.012, 0.062, shade(c, 1.12), s > 0 ? 0.011 : 0.012))
      t.collar([[1.462, 0.02, -0.01], [1.485, 0.0165, -0.004], [1.512, 0.0125, -0.01], [1.514, 0.008, -0.01], [1.48, 0.006]], shade(c, 1.12), 0.62)
      g.m = BRASS
      const bt: [number, number][] = []
      for (const y of [1.2, 1.1, 1.0, 0.9]) bt.push([-0.062 * dbl - (y > 1.15 ? 0.006 : 0), y], [0.062 * dbl + (y > 1.15 ? 0.006 : 0), y])
      t.buttons(bt, 0.0105, GOLD, 0.0055)
      g.m = WOOL
      if (d) both(s => t.patch([[0.915, s * 0.095, s * 0.152], [0.955, s * 0.093, s * 0.15]], 0.0045, shade(c, 0.95), 5))
      both(s => { g.m = WOOL; t.sleeve(s, c); g.m = [0.35, 0.75, 0, 0]; t.braid(s, Array.from({ length: stripes }, (_, i) => 0.945 + i * 0.0155), 0.042, GOLD, 0.0042); if (d) { g.m = LINEN; t.braid(s, [0.9], 0.031, 0xefece4, 0.012) } })
      if (kind === 'captain' && d) { g.m = FINE; t.patch([[1.29, -0.115, -0.075], [1.306, -0.115, -0.075]], 0.004, p => p[2] < -0.095 ? 0x2c4a8c : 0xa8353a, 5) }
      t.legs(0x1b1e2b, 1, FINE, 0.6); t.shoes(0x141212)
      both(s => t.hand(s, kind === 'officer' && gloves ? 0x2a211c : skinHands, kind === 'officer' && gloves ? LEATHER : SKIN, true))
    } else if (kind === 'steward' || kind === 'operator' || kind === 'gentleman' || kind === 'musician') {
      const over = kind === 'gentleman' && !evening && hat !== 'flat', tail = evening && kind === 'gentleman' || kind === 'musician', st = kind === 'steward', op = kind === 'operator'
      const c: Colour = st ? 0xeeeae0 : op ? navy : tail ? 0x3e3e46 : over ? coat : pick(random(pal * 999), [0x5b5347, 0x4d5058, 0x6b5e4c, 0x3f3f46]), tr: Colour = st || tail ? 0x36363e : op ? 0x1c2030 : over ? 0x3c3b3f : c
      g.m = FINE
      if (st || tail) t.torso([[0.8, 0.06, 0.08, 0.11, 0], [0.87, 0.1, 0.118, 0.158, 0], [0.94, 0.114, 0.13, 0.17, 0], [1.03, 0.112, 0.112, 0.156, 0]], tr)
      g.m = st ? LINEN : over ? WOOL : FINE
      t.torso(over ? COAT : st || tail ? SHORT : JACKET, p => vee(p, shade(c, mix(0.85, 1.05, sm(0.5, 1.3, p[1]))), tail ? 1.05 : 1.3, 0xf2efe8, tail ? 0.058 : 0), over ? 0.026 : 0.012, st ? 0x8f8a80 : 0x0d0c0c, pal * 6)
      const low = tail ? 1.02 : over ? 1.2 : st ? 1.27 : 1.17
      if (tail) {
        // White waistcoat over the shirt front.
        shirtFront(1.0, 0.058, 0xf6f4ee, 0.008)
        g.m = LINEN; t.patch([[0.985, -0.045, 0.045], [1.05, -0.062, 0.062], [1.16, -0.066, 0.066]], 0.013, 0xdcd5c4); if (d) t.buttons([[0, 1.03], [0, 1.08], [0, 1.13]], 0.005, 0xffffff, 0.0145)
        bow(kind === 'musician' ? 0x18181b : 0xf6f4ee)
        g.m = FINE
        // Tails
        const n = t.n(4, 6, 10, 10), v = t.n(4, 4, 6, 7)
        for (const s of [1, -1]) g.grid(n, v, false, (i, j) => { const u = i / (n - 1), y = mix(0.52, 1.0, j / (v - 1)), a = Math.PI - s * (0.05 + u * mix(0.62, 1.05, j / (v - 1))); const q = t.row(Math.max(0.97, y)); return [Math.cos(a) * (q[2] + 0.014 + (1 - j / (v - 1)) * 0.012), y, Math.sin(a) * (q[3] + 0.01)] }, shade(c, 0.94), s < 0)
      } else {
        shirtFront(low, 0.043)
        if (!st && !op && !over) { g.m = FINE; t.patch([[low - 0.02, -0.01, 0.01], [1.27, -0.036, 0.036], [1.34, -0.044, 0.044]], 0.003, shade(c, 0.8)) }
        tie(st || op ? 0x141417 : pick(random(pal2 * 777), [0x3a2030, 0x23364f, 0x4b3a22, 0x1a1a1e, 0x5a2a2a]), over ? 1.28 : low + 0.03)
        g.m = st ? LINEN : over ? WOOL : FINE
        t.patch([[over ? 0.425 : st ? 0.97 : 0.8, op || (over && pal > 0.5) ? -0.085 : -0.022, 0.012], [1.0, op || (over && pal > 0.5) ? -0.07 : -0.02, 0.012], [low, -0.03, 0.008]], 0.0035, shade(c, 1.05))
      }
      wing()
      g.m = tail ? SILK : over && pal2 > 0.45 ? FUR : st ? LINEN : over ? WOOL : FINE
      const lap: Colour = tail ? 0x3c3c44 : over && pal2 > 0.45 ? (pal2 > 0.75 ? fur : 0x1a1719) : shade(c, st ? 1.02 : 1.12)
      both(s => t.lapel(s, low, tail ? 0.066 : s > 0 ? 0.004 : 0.01, over ? 0.055 : 0.05, lap, s > 0 ? 0.0105 : 0.0115))
      t.collar([[1.462, 0.019, -0.01], [1.485, 0.015, -0.004], [1.508, 0.011, -0.01], [1.51, 0.007, -0.01], [1.48, 0.005]], lap, 0.68)
      if (!tail) {
        const dbl = op || (over && pal > 0.5), m = op || st ? GOLD : 0x17161a
        g.m = op || st ? BRASS : [0.3, 0, 0, 0]
        const ys = over ? [1.15, 1.03, 0.91] : st ? [1.22, 1.15, 1.08, 1.01] : [1.12, 1.02, 0.92]
        t.buttons(ys.flatMap(y => dbl ? [[-0.052, y], [0.052, y]] as [number, number][] : [[-0.006, y]] as [number, number][]), op || st ? 0.0085 : 0.0095, m, 0.005)
        g.m = st ? LINEN : FINE
        if (d) both(s => t.patch(st ? [[1.06, s * 0.09, s * 0.13], [1.066, s * 0.09, s * 0.13]] : [[0.9, s * 0.085, s * 0.145], [0.945, s * 0.083, s * 0.143]], 0.0045, shade(c, 0.94), 5))
      }
      both(s => { g.m = st ? LINEN : over ? WOOL : FINE; t.sleeve(s, c, { k: over ? 1 : 0.95 }); g.m = LINEN; t.braid(s, [0.899], 0.031, 0xf2efe8, 0.013); if (op) { g.m = BRASS; t.braid(s, [0.945], 0.04, GOLD, 0.003) } })
      if (kind === 'gentleman' && d) { g.m = BRASS; if (!over && !tail) { const cn: V3[] = [0, 1, 2, 3, 4].map(i => t.front(-0.06 + i * 0.028, 1.075 - Math.sin(i * 0.785) * 0.018, 0.009)); g.tube(cn, cn.map(() => 0.0018), 4, GOLD) } }
      t.legs(tr, 1, FINE, over ? 0.6 : 1); t.shoes(tail ? 0x101012 : 0x1a1412, { spats: over && stick > 0.6 ? 0xcfc7b6 : undefined })
      both(s => t.hand(s, over && gloves ? 0x3a2c22 : skinHands, over && gloves ? LEATHER : SKIN, true))
    } else if (kind === 'sailor' || kind === 'stoker') {
      const sk = kind === 'stoker', c = sk ? pick(random(pal * 99), [0xa8a294, 0x8f8a80, 0x9a8f7c]) : 0x262c42, tr = sk ? 0x37332f : 0x222739
      const grime = (p: V3, a: Colour) => sk ? blend(a, 0x15120f, 0.16 + 0.26 * Math.sin(p[1] * 23 + p[2] * 17) * Math.sin(p[2] * 31 + p[0] * 19)) : a
      g.m = sk ? LINEN : WOOL
      const bare = blend(skin, 0x15120f, 0.3)
      t.torso(SHIRT, p => {
        if (p[1] < 1.0) return grime(p, tr)
        // Singlet with deep neckline and shoulder straps.
        if (sk && (p[1] > 1.36 && (Math.abs(p[2]) > 0.105 || (p[0] > 0 && Math.abs(p[2]) < 0.062 + (p[1] - 1.36) * 0.2) || p[1] > 1.465))) return grime(p, bare)
        return grime(p, shade(c, mix(0.85, 1.05, sm(1.0, 1.35, p[1]))))
      }, 0, tr)
      g.m = LEATHER
      t.patch([[0.975, -0.145, 0.145], [1.008, -0.145, 0.145]], 0.004, sk ? 0x3a261a : 0x15151a, t.n(4, 6, 10, 12))
      if (sk) {
        both(s => t.arms(s, bare, 1.06))
        // Braces and a sweat rag.
        g.m = FINE; both(s => t.patch([[1.0, s * 0.055, s * 0.078], [1.2, s * 0.062, s * 0.085], [1.36, s * 0.075, s * 0.098], [1.44, s * 0.08, s * 0.1]], 0.004, 0x2c2520, 4))
        if (hatPick > 0.3) { g.m = FUR; t.collar([[1.462, 0.012, -0.012], [1.475, 0.021, -0.012], [1.5, 0.019, -0.012], [1.512, 0.006, -0.01]], blend(0x9a4438, 0x15120f, 0.3)) }
      } else {
        g.m = WOOL; t.collar([[1.47, 0.01], [1.5, 0.011], [1.532, 0.008, -0.004], [1.534, 0.003, -0.004], [1.5, 0]], shade(c, 1.1))
        both(s => t.sleeve(s, c, { k: 0.96 }))
        if (d > 0) { g.m = [0.7, 0, 0, 0]; t.patch([[1.265, -0.075, 0.075], [1.273, -0.075, 0.075]], 0.002, 0xb44a48, 9); t.patch([[1.245, -0.05, 0.05], [1.252, -0.05, 0.05]], 0.002, 0xb44a48, 7) }
      }
      t.legs(p => grime(p, tr), 1.1, WOOL); t.shoes(0x17130f, { k: 1.08 })
      both(s => t.hand(s, skinHands, SKIN, true, 1.06))
    } else if (fem) {
      const drape = (p: V3, c: Colour) => shade(c, mix(0.8, 1.05, sm(0.05, 1.2, p[1])))
      if (evening) {
        g.m = SILK
        const sash = blend(gown, 0x2a2024, 0.55), deep = 1.385
        t.torso(GOWN, (p, a) => p[1] > deep + 0.035 * (1 - Math.cos(a)) * 0.5 ? skin : p[1] > 1.095 && p[1] < 1.165 ? sash : p[1] > 1.3 ? blend(gown, 0xf6efe2, 0.55) : drape(p, gown), 0.05, 0x1a1516, pal * 6)
        // Lace overskirt, open at one side.
        const n = t.n(9, 12, 22, 26), v = t.n(4, 4, 7, 9)
        if (d) g.grid(n, v, false, (i, j) => { const u = i / (n - 1), a = 0.35 + u * 5.75, y = mix(0.36 + 0.2 * Math.abs(Math.sin(u * Math.PI)) * (pal > 0.5 ? -0.4 : 0.6), 1.12, j / (v - 1)), q = t.row(y), k = 1.075 + 0.02 * Math.sin(a * 9) * (1 - j / (v - 1)), c = Math.cos(a), e = Math.sin(a); return [q[4] + Math.sign(c) * Math.abs(c) ** 0.9 * (c > 0 ? q[1] : q[2]) * k, y, Math.sign(e) * Math.abs(e) ** 0.94 * q[3] * k] }, (p, _i, j) => j === 0 ? blend(gown, 0xfff4dc, 0.55) : drape(p, blend(gown, 0xfff4e4, 0.16)))
        g.m = [0.35, 0.3, 0, 0]
        if (d) t.patch([[1.12, -0.022, 0.022], [1.142, -0.022, 0.022]], 0.006, GOLD, 5)
        both(s => { t.arms(s, skin, 0.8); g.m = SILK; t.sleeve(s, blend(gown, 0xf6efe2, 0.35), { end: 1.25, k: 0.88, puff: 0.003, cuff: 0.036, wrinkle: 0.5 }); g.m = [0.6, 0, 0.1, 0]; t.glove(s, 0xf3eee2) })
        // Pearls
        g.m = [0.2, 0, 0, 0]
        const np = t.n(7, 9, 17, 19), pearls: V3[] = Array.from({ length: np }, (_, i) => { const a = (i / np) * 6.2832; return [-0.008 + Math.cos(a) * 0.062, 1.483 - 0.018 * Math.cos(a), Math.sin(a) * 0.063] })
        for (const p of pearls) g.ball(p[0], p[1], p[2], 0.0052, 0.0052, 0.0052, d > 1 ? 6 : 4, 0xf4eee2)
        t.neck(skin, 0.86)
      } else {
        g.m = SILK
        t.torso(GOWN.slice(0, 6), p => drape(p, gown), 0.05, 0x141012, pal * 6)
        g.m = WOOL
        t.torso(LCOAT, p => vee(p, drape(p, coat), 1.36, 0xf3ecdd), 0.024, 0x141012, pal2 * 6)
        t.patch([[0.405, -0.075, 0.02], [0.8, -0.062, 0.02], [1.1, -0.05, 0.018], [1.24, -0.04, 0.012]], 0.004, shade(coat, 1.07))
        g.m = [0.35, 0, 0.2, 0]
        t.buttons([[-0.03, 1.08], [-0.034, 0.98], [-0.04, 0.88]], 0.0145, shade(coat, 0.5), 0.005)
        // Lace jabot and high collar.
        g.m = LINEN; t.patch([[1.24, -0.006, 0.006], [1.36, -0.028, 0.028], [1.47, -0.04, 0.04]], 0.0105, p => shade(0xf3ecdd, 0.86 + 0.14 * Math.sin(p[1] * 210)))
        t.collar([[1.472, 0], [1.5, -0.006], [1.535, -0.005, -0.006], [1.535, -0.009, -0.006]], 0xefe6d4, 0, 0.98)
        g.m = FUR
        const fc = (p: V3) => shade(fur, 0.8 + 0.3 * Math.abs(Math.sin(p[1] * 70 + p[2] * 90 + p[0] * 50))), q = t.n(4, 6, 9, 9)
        // Shawl collar of fur around the shoulders and down the front.
        const half: V3[] = [t.front(0.012, 1.17, 0.004), t.front(0.03, 1.27, 0.01), t.front(0.058, 1.37, 0.012), [0.055, 1.448, 0.084], [-0.02, 1.488, 0.098], [-0.085, 1.497, 0.05], [-0.1, 1.498, 0]]
        const pts = [...half, ...half.slice(0, 6).reverse().map(p => [p[0], p[1], -p[2]] as V3)], wd = [0.014, 0.024, 0.033, 0.036, 0.036, 0.037, 0.038]
        g.tube(pts, [...wd, ...wd.slice(0, 6).reverse()], q, fc, t.n(1, 1, 2, 2))
        both(s => { g.m = WOOL; t.sleeve(s, coat, { k: 0.9 }); g.m = FUR; const w = g.w; g.w = (s > 0 ? B.armR : B.armL) + 1; const R = [0.03, 0.05, 0.056, 0.05, 0.034], sg = t.n(5, 7, 11, 12); g.grid(sg, 5, true, (i, j) => { const a = (i / sg) * 6.2832; return [-0.004 + Math.cos(a) * R[j], 0.9 + j * 0.02, s * (0.187 + Math.sin(a) * R[j])] }, fc); g.w = w; t.hand(s, gloves ? 0xe6dcc8 : 0x2a2422, [0.55, 0, 0, 0], false, 0.86) })
        t.neck(skin, 0.86)
      }
      t.shoes(evening ? blend(gown, 0xffffff, 0.2) : 0x1c1514, { heel: 0.024, k: 0.82, high: evening ? 0 : 0.2 })
    } else {
      // Girl: A-line coat with cape collar, white stockings, buttoned boots.
      g.m = WOOL
      const G: Rows = [[0.5, 0.2, 0.21, 0.235, 0], [0.64, 0.182, 0.19, 0.216, 0], [0.82, 0.16, 0.165, 0.19, 0], [1.0, 0.14, 0.138, 0.167, 0], [1.16, 0.13, 0.12, 0.158, 0], [1.32, 0.126, 0.118, 0.158, 0], [1.4, 0.108, 0.116, 0.155, -0.006], [1.445, 0.08, 0.098, 0.132, -0.012], [1.476, 0.06, 0.076, 0.09, -0.014], [1.5, 0.052, 0.06, 0.062, -0.012]]
      t.torso(G, p => shade(coat, mix(0.82, 1.05, sm(0.45, 1.3, p[1]))), 0.04, 0xe9e2d4, pal * 6)
      t.patch([[0.505, -0.03, 0.02], [0.9, -0.024, 0.016], [1.38, -0.018, 0.012]], 0.004, shade(coat, 1.07))
      g.m = [0.3, 0, 0, 0]; t.buttons([[-0.004, 1.28], [-0.004, 1.16], [-0.004, 1.04], [-0.005, 0.92]], 0.013, 0xefe6d6, 0.005)
      g.m = LINEN
      // Broad white collar
      const n = t.n(10, 14, 22, 24)
      g.grid(n + 1, 5, false, (i, j) => { const a = 0.14 + (i / n) * 6.0, u = j / 4, y = mix(1.5, 1.4 - 0.02 * Math.cos(a), u ** 1.15), q = t.row(Math.max(1.39, y)), e = 0.009 + (j === 4 ? -0.004 : 0); return [q[4] + Math.cos(a) * ((Math.cos(a) > 0 ? q[1] : q[2]) + e), y, Math.sin(a) * (q[3] + e)] }, p => shade(0xf3eee4, p[1] < 1.415 ? 0.86 : 1))
      both(s => { g.m = WOOL; t.sleeve(s, coat, { k: 0.95 }); g.m = LINEN; t.braid(s, [0.912], 0.039, 0xefe9dc, 0.012); t.hand(s, skin, SKIN, true, 0.86) })
      t.legs(0xe8e2d6, 0.74, LINEN, 0.7); t.shoes(0x2a1b16, { k: 0.9, high: 0.2 }); t.neck(skin, 0.8)
    }
    if (!fem && !girl) t.neck(kind === 'stoker' ? blend(skin, 0x15120f, 0.4) : skin, 1)
    if (o.vest) {
      // Cork lifebelt of 1912: canvas panels front and back, tied at the sides.
      g.m = [0.9, 0, 0.7, 0]; g.ao = null
      const base = fem ? LCOAT : girl ? COAT : COAT, nv = [1.02, 1.03, 1.2, 1.21, 1.22, 1.41, 1.425]
      t.rows = base
      const nu = t.n(10, 14, 25, 28)
      g.grid(nu, nv.length, true, (i, j) => { const a = (i / nu) * 6.2832, q = t.row(nv[j]), c = Math.cos(a), seam = d ? 0.012 * Math.abs(Math.sin(a * 5)) ** 0.5 : 0.01, e = j === 0 || j === 6 ? 0 : j === 3 ? 0.014 : 0.026 + seam, side = 1 - 0.75 * gauss(c, 0.16); return [q[4] + c * ((c > 0 ? q[1] : q[2]) + e * side), nv[j], Math.sin(a) * (q[3] + e * side * 0.7)] }, (p, _i, j) => shade(0xe6dfcd, j === 3 ? 0.7 : 0.9 + 0.06 * Math.sin(p[1] * 60)))
      both(s => t.patch([[1.38, s * 0.07, s * 0.105], [1.44, s * 0.078, s * 0.11], [1.462, s * 0.08, s * 0.108]], 0.02, 0xddd5c0, 5, undefined, 0.01))
    }
    g.ao = null
    props(t, prop, d)
    t.headAt(rig.head[0], rig.head[1], hk)
    new HeadMaker(g, face, d).build(hair, beard, hat, hatC, trim)
    return g.geometry()
  }
  return { rig, build }
}

/** Hand props around their own origin: they are placed every frame by a bone. */
function props(t: Tailor, kind: Prop, d: number) {
  const { g } = t, warp = g.warp
  if (kind === 'none') return
  g.warp = null
  const wood = kind === 'cello' ? 0x7c3f1c : 0x8a4418
  if (kind === 'violin' || kind === 'cello') {
    // +y along the neck, body from 0 (chin end) to 0.355, top facing +x.
    const k = kind === 'cello' ? 2.08 : 1, seg = t.n(9, 12, 21, 24), tk = kind === 'cello' ? 1.55 : 1
    g.w = B.propA; g.m = [0.22, 0, 0.3, 0]
    const w = (y: number) => Math.max(0, 0.103 * Math.sqrt(Math.max(0, 1 - ((y - 0.092) / 0.0925) ** 2)), 0.083 * Math.sqrt(Math.max(0, 1 - ((y - 0.272) / 0.0835) ** 2)), 0.055 * sm(0.09, 0.13, y) * sm(0.27, 0.23, y))
    const R = [[0, -0.018], [0.8, -0.021], [1, -0.017], [1, 0.013], [0.97, 0.017], [0.6, 0.0215], [0, 0.024]]
    g.grid(seg, R.length, true, (i, j) => { const u = (i / seg) * 6.2832, y = 0.178 - 0.178 * Math.cos(u), s = Math.sign(Math.sin(u)) || 1, q = R[j][0]; return [R[j][1] * k * tk, mix(0.178, y, q) * k, s * w(y) * q * k] }, (_p, _i, j) => j === 2 || j === 3 ? shade(wood, 0.6) : shade(wood, 0.8 + 0.07 * j))
    g.m = [0.3, 0, 0, 0]
    const rod = (a: V3, b: V3, r: number, c: Colour, sg = t.n(4, 4, 5, 5)) => g.tube([a, b], [r * k, r * k], sg, c)
    const at = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k]
    rod(at(0.006, 0.34), at(0.012, 0.485), 0.0105, wood); rod(at(0.022, 0.23), at(0.026, 0.48), 0.0085, 0x15100d); rod(at(0.028, 0.03), at(0.034, 0.12), 0.012, 0x15100d)
    g.tube([at(0.012, 0.48), at(0.006, 0.53), at(-0.008, 0.55), at(-0.012, 0.535)], [0.009 * k, 0.0085 * k, 0.009 * k, 0.004 * k], 6, wood)
    if (d) { rod(at(0.024, 0.16, -0.02), at(0.024, 0.16, 0.02), 0.004, 0xb08040); rod(at(0.034, 0.16, -0.016), at(0.034, 0.16, 0.016), 0.004, 0xb08040); for (const y of [0.5, 0.52]) rod(at(0.006, y, -0.03), at(0.006, y, 0.03), 0.004, 0x15100d) }
    if (d > 2) for (const z of [-0.0075, -0.0025, 0.0025, 0.0075]) g.tube([at(0.036, 0.06, z), at(0.0405, 0.16, z), at(0.032, 0.48, z * 0.7)], [0.001, 0.001, 0.001], 3, 0xd9d2c0)
    if (d > 1) for (const s of [1, -1]) g.tube([at(0.0215, 0.125, s * 0.034), at(0.023, 0.15, s * 0.03), at(0.023, 0.175, s * 0.026), at(0.0225, 0.195, s * 0.021)], [0.0015, 0.002, 0.002, 0.0015].map(v => v * k), 4, 0x100806)
    if (kind === 'cello') { g.m = [0.3, 0.8, 0, 0]; g.tube([at(0, 0.01), at(0, -0.13)], [0.004 * k, 0.003 * k], 5, 0xa0a0a0) }
    // Bow: origin at the frog, +y towards the tip, hair on -x.
    g.w = B.propB; g.m = [0.3, 0, 0, 0]
    g.tube([[0, -0.03, 0], [0, 0.2, 0], [0.004, 0.45, 0], [0, 0.69, 0]], [0.0045, 0.004, 0.0035, 0.003], 5, 0x5c2f14); g.tube([[-0.016, 0.0, 0], [-0.016, 0.68, 0]], [[0.0012, 0.004], [0.0012, 0.004]], 4, 0xe8e2d2)
    g.tube([[-0.008, -0.01, 0], [-0.008, 0.035, 0]], [[0.01, 0.006], [0.01, 0.006]], 5, 0x141010); g.tube([[0, 0.67, 0], [-0.017, 0.69, 0]], [0.004, 0.003], 4, 0x141010)
  } else if (kind === 'shovel') {
    // Origin at the upper grip, -y towards the blade.
    g.w = B.propB; g.m = [0.7, 0, 0.5, 0]
    g.tube([[0, 0.06, 0], [0, -0.4, 0], [0.0, -0.86, 0]], [0.016, 0.0165, 0.018], t.n(4, 5, 7, 7), 0x6b4d30)
    g.tube([[0, 0.065, -0.055], [0, 0.065, 0.055]], [0.013, 0.013], t.n(4, 5, 7, 7), 0x55391f)
    g.m = [0.42, 0.75, 0.6, 0]
    const n = t.n(4, 5, 9, 9), v = t.n(4, 4, 6, 6)
    g.grid(n, v, false, (i, j) => { const u = -1 + (2 * i) / (n - 1), s = j / (v - 1), w = mix(0.1, 0.135, sm(0, 0.35, s)); return [0.004 + 0.035 * Math.abs(u) ** 2.4 * (1 - s * 0.5) + 0.025 * sm(0, 0.9, s), -0.82 - s * 0.32 + 0.03 * u * u * (s > 0.95 ? 1 : 0), u * w] }, (_p, _i, j) => shade(0x6a6560, 0.6 + 0.12 * j))
  } else if (kind === 'cane') {
    g.w = B.propB; g.m = [0.25, 0, 0, 0]
    g.tube([[0, 0.02, 0], [0, -0.4, 0], [0, -0.86, 0]], [0.0105, 0.0095, 0.0075], t.n(5, 5, 6, 8), p => p[1] < -0.6 ? 0x4a4038 : 0x2c1a12)
    g.m = [0.25, 0.9, 0, 0]; g.ball(0, 0.032, 0, 0.019, 0.017, 0.019, t.n(5, 6, 8, 10), 0xc9ccd0)
  } else if (kind === 'doll') {
    // Rag doll with porcelain head, +y up, facing +x.
    g.w = B.propA; g.m = [0.9, 0, 0.8, 0]
    const q = t.n(5, 7, 10, 10), dress = 0x8fa6c4
    const K = [[0, 0.062], [0.03, 0.058], [0.1, 0.036], [0.13, 0.026], [0.165, 0.03], [0.185, 0.014], [0.2, 0.01]]
    g.grid(q, K.length + 1, true, (i, j) => { const a = (i / q) * 6.2832, r = j ? K[j - 1][1] * (1 + (j < 3 ? 0.1 * Math.sin(a * 5) : 0)) : 0.02; return [Math.cos(a) * r * 0.8, K[Math.max(0, j - 1)][0] + (j ? 0 : 0.02), Math.sin(a) * r] }, p => p[1] < 0.012 ? 0xf0eadc : dress)
    for (const s of [1, -1]) { g.tube([[0, 0.168, s * 0.02], [0.012, 0.13, s * 0.046], [0.022, 0.095, s * 0.05]], [0.011, 0.01, 0.008], t.n(4, 4, 5, 5), dress); g.tube([[0, 0.02, s * 0.02], [0.004, -0.05, s * 0.022], [0.018, -0.058, s * 0.022]], [0.011, 0.01, 0.008], t.n(4, 4, 5, 5), p => p[1] < -0.035 ? 0x2a1b16 : 0xf0eadc) }
    g.m = [0.3, 0, 0, 1]; g.ball(0.002, 0.222, 0, 0.027, 0.031, 0.026, q, p => p[0] > 0.02 && Math.abs(Math.abs(p[2]) - 0.012) < 0.006 && Math.abs(p[1] - 0.226) < 0.008 ? 0x2a3440 : p[0] > 0.016 && Math.abs(p[1] - 0.21) < 0.007 ? 0xe09a8c : 0xf3dccb)
    g.m = [0.6, 0, 1, 0.33]; g.ball(-0.007, 0.23, 0, 0.0285, 0.031, 0.0305, q, 0xb8863c)
    if (d) for (const s of [1, -1]) g.dome([0.0268, 0.226, s * 0.0105], [1, 0, s * 0.3], 0.004, 0.0012, 6, 0x1b2430)
  }
  g.warp = warp
}
