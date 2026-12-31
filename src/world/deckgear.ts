/** Loose and mounted equipment: boats, davits, funnels, masts, ventilators, winches, furniture. */
import type { Builder, Proto } from '../core/kit.ts'
import { DECK, FUNNEL, FUNNELS, FOREMAST, MAINMAST, sheer } from '../core/plan.ts'
import { BREAK, WELL, deckEdge } from './deckhull.ts'
import { brass, C, bar, clamp, mix, pane, power, quad, shade } from './deckkit.ts'

type P3 = readonly [number, number, number]
const BD = DECK.boat

// ---- lifeboats -----------------------------------------------------------------
export interface Boat {
  /** Builder part for 1..8, null for the fixed after boats. */
  name: string | null
  /** Historic number: odd to starboard, even to port. */
  n: number
  /** Ship-local rest position: centre of the boat at keel height. */
  x: number; y: number; z: number
  side: 1 | -1
  length: number
  cutter: boolean
}
/** Height of the lifting hooks above the keel and their distance from the centre. */
const HOOK = 1.5, PIVOT = { y: 0.62, z: 13.42 }, HEAD = { y: 3.05, z: -1.22 }, SWUNG = 1.02
/** Davit head for a swing angle (0 = stowed), relative to the pivot. */
const head = (a: number) => ({ y: HEAD.y * Math.cos(a) - HEAD.z * Math.sin(a), z: HEAD.z * Math.cos(a) + HEAD.y * Math.sin(a) })
/** Extra rope while swung out, so that the boat hangs clear below the arms. */
const SLACK = 0.42
const HANG = PIVOT.y + HEAD.y - 0.42 - HOOK

export const BOATS: readonly Boat[] = [56.2, 46.4, 36.2, 26, -27.2, -37.4, -47.6, -57.8].flatMap((x, i) =>
  ([1, -1] as const).map(side => {
    const n = i * 2 + (side > 0 ? 1 : 2), cutter = i === 0, h = head(cutter ? SWUNG : 0)
    return { name: n <= 8 ? 'boat' + n : null, n, x, y: BD + PIVOT.y + h.y - HANG - HOOK - (cutter ? SLACK : 0), z: side * (PIVOT.z + h.z), side, length: cutter ? 7.7 : 9.14, cutter }
  }))
const arms = (o: Boat) => o.length / 2 - 0.42

/** Clinker-built lifeboat around its keel centre, bow towards +x. `open` adds the inside under the cover. */
export function lifeboat(b: Builder, L: number, B: number, D: number, open: boolean) {
  const t = b.q.tier, nu = [10, 18, 28, 40][t], N = [5, 7, 10, 12][t], a = L / 2
  const W = (s: number) => (B / 2) * Math.pow(1 - Math.min(1, Math.abs(s)) ** 2.4, 0.72)
  const keel = (s: number) => 0.03 + 0.42 * Math.abs(s) ** 7, top = (s: number) => D + 0.42 * s * s
  const pt = (s: number, v: number, o = 0): P3 => {
    const w = W(s), q = v * Math.PI * 0.5, e = 0.62 + 0.75 * Math.abs(s) ** 1.5
    return [a * s * (1 - 0.035 * (1 - v)), keel(s) + (top(s) - keel(s)) * (1 - Math.cos(q)) ** 0.8, w * Math.sin(q) ** e + o]
  }
  const S = Array.from({ length: nu + 1 }, (_, i) => { const u = (i / nu) * 2 - 1; return Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.35) })
  for (const side of [1, -1] as const) b.at(0, 0, 0, () => {
    for (let k = 0; k < N; k++) {
      // Every plank laps over the one below: light upper body, dark lower edge.
      const v0 = k / N, v1 = (k + 1) / N, p0 = S.map(s => pt(s, v0, t ? 0.022 : 0)), p1 = S.map(s => pt(s, v1, 0.002)), nr = p0.length
      b.use('deck/wood').begin()
      const f: number[] = []
      for (const [r, tone] of t ? [[p0, 0.66], [S.map(s => pt(s, mix(v0, v1, 0.22), 0.017)), 1], [p1, 0.93]] as const : [[p0, k ? 0.8 : 0.7], [p1, 1]] as const) {
        b.tint(shade(k === N - 1 ? 0xe9e4d6 : C.white, tone))
        r.forEach((p, i) => {
          const s = S[i], e = 0.02, x = pt(Math.min(1, s + e), v0 + 0.5 / N), y = pt(Math.max(-1, s - e), v0 + 0.5 / N), dv0 = p0[i], dv1 = p1[i]
          const ux = x[0] - y[0], uy = x[1] - y[1], uz = x[2] - y[2], vx = dv1[0] - dv0[0], vy = dv1[1] - dv0[1], vz = dv1[2] - dv0[2]
          const n = b.v(p[0], p[1], p[2], uy * vz - uz * vy, uz * vx - ux * vz, Math.max(1e-3, ux * vy - uy * vx), p[0], v0 * 1.6 + (r === p1 ? 0.16 : 0))
          if (!i) f.push(n)
        })
      }
      for (let j = 0; j < f.length - 1; j++) for (let i = 0; i < nr - 1; i++) { const p = f[j] + i, q = f[j + 1] + i; b.tri(p, p + 1, q + 1); b.tri(p, q + 1, q) }
    }
    // Rubbing strake and grab line.
    b.use('deck/wood', C.teak)
    const g = S.filter((_, i) => t > 1 || i % 2 === 0)
    for (let i = 0; i < g.length - 1; i++) { const p = pt(g[i], 1, 0.05), q = pt(g[i + 1], 1, 0.05); bar(b, [p[0], p[1] + 0.02, p[2]], [q[0], q[1] + 0.02, q[2]], 0.13, 0.085) }
    if (t) {
      b.use('deck/canvas', C.rope)
      const m = t > 1 ? 84 : 42
      b.tube(Array.from({ length: m + 1 }, (_, i) => { const s = mix(-0.86, 0.86, i / m), p = pt(s, 0.86, 0.045); return [p[0], p[1] - 0.13 * Math.abs(Math.sin((i / m) * Math.PI * 7)), p[2] + 0.02] as const }), 0.012, 3)
    }
    if (open) {
      const r = S.map(s => pt(s * 0.985, 0.98, -0.05)), q = S.map(s => { const p = pt(s * 0.97, 0.55, -0.05); return [p[0], p[1], Math.max(0, p[2])] as const }), f = S.map(s => [a * s * 0.95, 0.24 + 0.4 * Math.abs(s) ** 7, 0] as const)
      b.use('deck/wood', 0xb98d5c); b.sheet([f, q, r], true)
      b.use('deck/wood', C.teak)
      for (let i = -3; i <= 3; i++) { const s = i * 0.24, w = pt(s, 0.55)[2] - 0.1; b.box(a * s - 0.12, a * s + 0.12, 0.72 + 0.2 * s * s, 0.76 + 0.2 * s * s, 0, w, { skip: 'zZ', cut: 9, turn: true }) }
    }
  }, 0, 0, 0, [1, 1, side])
  // Keel, stem and stern post.
  b.use('deck/wood', C.dark)
  const K: P3[] = []
  for (let i = 0; i <= nu; i++) K.push([a * S[i] * 0.968, keel(S[i]) - 0.02, 0])
  K.unshift([-a * 1.0, top(1) + 0.03, 0]); K.push([a * 1.0, top(1) + 0.03, 0])
  b.tube(K, 0.042, t ? 5 : 3)
  if (t) b.box(-a - 0.32, -a - 0.02, 0.38, top(1) - 0.1, -0.022, 0.022, { cut: 9, turn: true })
  // Canvas cover, sagging between its ridge supports.
  const nw = [4, 6, 8, 12][t], cover: P3[][] = []
  for (let j = 0; j <= nw; j++) {
    const q = (j / nw) * 2 - 1
    cover.push(S.map(s => {
      const w = W(s) + 0.055, edge = Math.abs(q) > 0.999, sag = 0.045 * Math.abs(Math.sin(s * Math.PI * 4)) * (1 - q * q)
      return [a * s * 1.004, top(s) + 0.04 + (0.44 - 0.12 * s * s) * (1 - Math.abs(q) ** 1.35) - sag - (edge ? 0.13 : 0), q * w * (edge ? 1.02 : 0.99)] as const
    }))
  }
  b.use('deck/canvas', C.canvas); b.sheet(cover, true)
  if (t > 1) {
    b.use('deck/canvas', C.rope)
    for (const side of [1, -1]) for (let i = 1; i < 22; i++) { const s = mix(-0.92, 0.92, i / 22), p = pt(s, 1, 0.075), l = pt(s, 0.86, 0.05); b.rod([p[0], p[1] - 0.07, side * p[2]], [l[0], l[1], side * l[2]], 0.007, 3) }
  }
  b.use('paint', 0x494949)
  if (t) for (const s of [1, -1]) b.rod([s * (a - 0.42), 0.6, 0], [s * (a - 0.42), HOOK, 0], 0.03, 4)
}

/** Swinging arm of a Welin davit; origin = pivot, outboard = +z, stowed position. */
export function davitArm(b: Builder) {
  const t = b.q.tier, P: [number, number][] = [[0, -0.3], [0.17, 0.25], [0.3, 0.9], [0.27, 1.55], [0.05, 2.2], [-0.38, 2.72], [-0.85, 2.98], [HEAD.z, HEAD.y]]
  const n = [5, 9, 14, 18][t], at = (f: number) => { const q = f * (P.length - 1), i = Math.min(P.length - 2, Math.floor(q)), k = q - i, a = P[Math.max(0, i - 1)], c = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; return [0, 1].map(m => 0.5 * (2 * c[m] + (d[m] - a[m]) * k + (2 * a[m] - 5 * c[m] + 4 * d[m] - e[m]) * k * k + (3 * c[m] - a[m] - 3 * d[m] + e[m]) * k ** 3)) }
  b.use('paint', C.white)
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const f = i / n, p = at(f), q = at(Math.min(1, f + 0.02)), r = at(Math.max(0, f - 0.02)), dz = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dz, dy)
    return { p, N: [dy / l, -dz / l], w: mix(0.2, 0.075, f) }
  })
  const W = 0.045, F = 0.085, th = 0.035
  for (let k = 0; k < n; k++) {
    const A = rows[k], B = rows[k + 1]
    // Point at x, measured e outward from the centre line; normals follow the curve.
    const P = (r: typeof A, x: number, e: number) => [x, r.p[1] + r.N[1] * e, r.p[0] + r.N[0] * e] as const
    const face = (x: number, s: number, a0: number, a1: number, b0: number, b1: number) => { const c = [P(A, x, a0), P(A, x, a1), P(B, x, b1), P(B, x, b0)]; quad(b, s < 0 === a1 > a0 ? c.reverse() : c, [s, 0, 0]) }
    const flat = (s: number, a: number, c: number) => { const nA = [0, s * A.N[1], s * A.N[0]] as const, nB = [0, s * B.N[1], s * B.N[0]] as const; quad(b, s > 0 ? [P(A, F, a), P(A, -F, a), P(B, -F, c), P(B, F, c)].reverse() : [P(A, F, a), P(A, -F, a), P(B, -F, c), P(B, F, c)], s > 0 ? nB : nA, s > 0 ? nA : nB) }
    for (const s of [1, -1]) {
      face(s * W, s, -A.w, A.w, -B.w, B.w)
      flat(s, s * A.w, s * B.w)
      if (t > 1) { flat(-s, s * (A.w - th), s * (B.w - th)); for (const e of [1, -1]) face(s * F, s, e * (A.w - th), e * A.w, e * (B.w - th), e * B.w) }
    }
  }
  // Toothed quadrant and head sheave.
  b.use('paint', 0xd9d5ca)
  b.at(0, 0, 0, () => { b.at(0, -0.07, 0, () => { b.lathe([[0.42, 0], [0.42, 0.14]], b.seg(14, 7), 1, 1, Math.PI, 0); b.disc(0, 0.14, 0, 0.42, b.seg(14, 7)); b.disc(0, 0, 0, 0.42, b.seg(14, 7), false) }) }, 0, 0, Math.PI / 2)
  b.use('paint', 0x3f3f3f)
  b.at(-0.1, HEAD.y - 0.02, HEAD.z, () => b.cyl(0, 0, 0, 0.13, 0.13, 0.2, b.seg(10, 6)), 0, 0, -Math.PI / 2)
}
/** Fixed frame at the deck edge with rack, spindle and crank. Origin on deck under the pivot. */
export function davitBase(b: Builder) {
  const t = b.q.tier
  b.use('paint', C.white)
  for (const s of [-0.2, 0.13]) b.at(s, 0, 0, () => b.prism([[-0.44, 0], [0.62, 0], [0.62, 0.09], [0.14, 0.78], [-0.14, 0.78], [-0.44, 0.09]], 0.07), -Math.PI / 2)
  b.box(-0.32, 0.32, 0, 0.07, -0.55, 0.52, { cut: 9 })
  if (t) {
    b.use('paint', 0x555554).rod([0, 0.66, -0.75], [0, 0.66, 0.42], 0.035, 6)
    brass(b, 0xcaa060).rod([0, 0.66, -0.75], [0.0, 0.95, -0.78], 0.02, 5); b.rod([0, 0.95, -0.78], [0, 0.95, -0.95], 0.026, 5)
    b.use('paint', 0x343434).cyl(0.34, 0, -0.35, 0.07, 0.07, 0.45, 7); b.cyl(0.34, 0.4, -0.35, 0.11, 0.11, 0.05, 7)
    b.use('deck/canvas', C.rope); for (let i = 0; i < 3; i++) b.at(0.34, 0.1 + i * 0.09, -0.35, () => b.lathe([[0.09, 0], [0.12, 0.045], [0.09, 0.09]], 8))
  }
}

// ---- funnels ---------------------------------------------------------------------
export function funnel(b: Builder, i: number, base: number) {
  const x = FUNNELS[i], t = b.q.tier, R = 3.3, sx = FUNNEL.rx / R, sz = FUNNEL.rz / R, H = (FUNNEL.top - base) / Math.cos(FUNNEL.rake), sg = [22, 32, 48, 64][t]
  const topL = 4.5
  b.at(x, base, 0, () => {
    const ring = (a: number, c: number, r = R) => { const p: [number, number][] = []; const n = Math.max(1, Math.round((c - a) / (t ? 2 : 3.4))); for (let k = 0; k <= n; k++) p.push([r, mix(a, c, k / n)]); return p }
    // Casing collar on the roof.
    b.use('deck/plate', C.white).lathe([[R + 0.5, -0.4], [R + 0.5, 0.5], [R + 0.38, 0.62], [R + 0.02, 0.7]], sg, sx, sz)
    b.use('deck/plate', C.buff).lathe(ring(0.5, H - topL), sg, sx, sz)
    b.use('deck/plate', 0x17171a).lathe(ring(H - topL, H), sg, sx, sz)
    b.use('paint', 0x0d0c0c).lathe([[R, H], [R - 0.14, H], [R - 0.14, H - 3.5]], sg, sx, sz)
    b.lathe([[R - 0.75, H - 3.5], [R - 0.75, H - 0.35], [R - 0.85, H - 0.35], [R - 0.9, H - 3.5]], sg, sx, sz)
    b.disc(0, H - 2.6, 0, R - 0.1, sg, true, sx, sz)
    for (const [y, c] of [[H - 0.12, 0x17171a], [H - topL, 0x17171a], [H * 0.56, C.buff], [H * 0.3, C.buff]] as const)
      b.use('paint', c).lathe([[R, y - 0.1], [R + 0.055, y - 0.07], [R + 0.055, y + 0.07], [R, y + 0.1]], sg, sx, sz)
    // Steam pipes before and abaft, with platform and whistles.
    const pipes = i < 3 ? [[1, 0], [-1, 0]] : [[-1, 0]]
    for (const [s] of pipes) {
      const X = s * (FUNNEL.rx + 0.27)
      b.use('paint', C.buff)
      for (const z of [-0.36, 0.36]) b.tube([[X, 0, z], [X, H * 0.5, z], [X, H - topL, z]], 0.13, t ? 8 : 4)
      b.use('paint', 0x17171a)
      for (const z of [-0.36, 0.36]) b.tube([[X, H - topL, z], [X, H + 0.5, z]], 0.13, t ? 8 : 4)
      if (s > 0 && i < 3) {
        const y = H - topL - 1.2
        b.use('paint', C.buff).box(X - 0.2, X + 0.75, y - 0.06, y, -0.85, 0.85, { cut: 9 })
        brass(b)
        for (const [z, r, h] of [[-0.5, 0.11, 0.95], [0, 0.17, 1.35], [0.5, 0.11, 0.8]]) { b.cyl(X + 0.42, y, z, 0.05, 0.05, 0.3, 6); b.cyl(X + 0.42, y + 0.28, z, r, r, h, b.seg(10, 6)); if (t) b.ball(X + 0.42, y + 0.28 + h, z, r, 8, 0.6) }
        if (t) { b.use('paint', 0x494949); for (const z of [-0.85, 0.85]) b.tube([[X, y, z], [X, y + 0.9, z], [X + 0.75, y + 0.9, z], [X + 0.75, y, z]], 0.016, 4) }
      }
    }
    if (t) {
      b.use('deck/wire', shade(C.buff, 0.8))
      for (const z of [-0.2, 0.2]) b.tube([[0.8 + z, 0.6, FUNNEL.rz + 0.1], [0.8 + z, H * 0.5, FUNNEL.rz + 0.1], [0.8 + z, H - 0.6, FUNNEL.rz + 0.1]], 0.018, 3)
      for (let y = 0.8; y < H - 0.8; y += t > 1 ? 0.36 : 0.72) b.rod([0.6, y, FUNNEL.rz + 0.1], [1, y, FUNNEL.rz + 0.1], 0.012, 3)
    }
  }, 0, 0, FUNNEL.rake)
  // Glow of the deck lights on the lower funnel.
  for (const s of [1, -1]) { b.lamp(x + 1.5, base + 0.6, s * 6.4, 1.5, 0xffb566, 13); b.lamp(x - 4, base + 1, s * 5.6, 0.9, 0xffb566, 12) }
  // Stays to the edges of the boat deck.
  b.use('deck/wire', 0x55585c)
  const sn = Math.sin(FUNNEL.rake), cs = Math.cos(FUNNEL.rake), y = H * 0.79
  for (const s of [1, -1]) for (const [q, X] of [[0.75, 6.3], [0.25, 2.2], [-0.25, -2.2], [-0.75, -6.3]]) {
    const px = q * FUNNEL.rx, pz = s * FUNNEL.rz * Math.sqrt(1 - q * q)
    // The after funnel keeps its stays clear of the break.
    const foot = i === 3 ? Math.min(BREAK - 0.4, x + X) : x + X
    b.rod([x + px * cs - y * sn, base + y * cs, pz], [foot, BD + 0.1, s * 13.85], 0.022, 3)
  }
}

// ---- masts and rigging -------------------------------------------------------------
const RAKE = 0.05, TOP = 60
const mastX = (x: number, y: number, y0: number) => x - (y - y0) * Math.tan(RAKE)
export function mast(b: Builder, fore: boolean) {
  const t = b.q.tier, x = fore ? FOREMAST : MAINMAST, y0 = fore ? DECK.b + sheer(FOREMAST) : DECK.a, sg = b.seg(14, 7), X = (y: number) => mastX(x, y, y0)
  b.use('deck/wood', 0xc08a4c)
  b.tube([y0, 20, 28, 36, 44].map(y => [X(y), y, 0] as const), f => mix(0.42, 0.26, f), sg)
  b.use('deck/wood', 0xb07c44).tube([[X(43), 43, 0], [X(52), 52, 0], [X(TOP), TOP, 0]], f => mix(0.2, 0.08, f), sg)
  b.use('paint', C.white).cyl(X(43.4), 42.9, 0, 0.36, 0.36, 0.7, sg); b.ball(X(TOP), TOP + 0.1, 0, 0.17, 8)
  b.use('deck/wire', 0x4c4e52)
  // Shrouds with ratlines.
  const hw = (px: number) => (fore ? deckEdge(px) + 0.02 : 13.9)
  for (const s of [1, -1]) {
    const feet = [2.5, 0.6, -1.3, -3.2, -5.1].map(d => { const px = x + (fore ? d - 1 : d); return [px, (fore ? (px < 84 ? WELL + 1.2 : DECK.b) : DECK.a) + sheer(px), s * hw(px)] as const }), hd = [X(40), 40, s * 0.25] as const
    for (const f of feet) b.rod(f, hd, 0.022, 3)
    if (t) for (let y = 1.6; y < (t > 1 ? 21 : 12); y += t > 1 ? 0.55 : 1.1) { const f = y / 26, p = (q: P3) => [mix(q[0], hd[0], f), mix(q[1], hd[1], f), mix(q[2], hd[2], f)] as const; b.rod(p(feet[0]), p(feet[4]), 0.009, 3) }
  }
  b.use('deck/wire', 0x4c4e52)
  if (!fore) { b.rod([X(44), 44, 0], [-99, DECK.b + 0.4, 0], 0.024, 3); return }
  b.rod([X(44), 44, 0], [131.5, DECK.b + sheer(131.5) + 0.6, 0], 0.028, 3); b.rod([X(56), 56, 0], [133, DECK.b + sheer(133) + 0.6, 0], 0.02, 3)
  // Crow's nest with its bell.
  b.at(X(27.6) + 0.95, 27.6, 0, () => {
    b.use('deck/plate', C.white).lathe([[0.86, 0], [0.9, 1.15]], sg); b.use('paint', C.white).lathe([[0.9, 1.15], [0.95, 1.19], [0.86, 1.2]], sg)
    b.lathe([[0.86, 1.2], [0.82, 0.05]], sg); b.use('deck/wood', C.teak).disc(0, 0.05, 0, 0.85, sg); b.use('paint', C.white).disc(0, 0, 0, 0.86, sg, false)
    brass(b).at(-0.75, 2.0, 0, () => b.lathe([[0.19, -0.3], [0.13, -0.2], [0.11, -0.04], [0.02, 0]], 10))
    b.use('paint', C.white).tube([[-0.4, -1.2, 0.5], [0.3, 0, 0.6]], 0.04, 4); b.tube([[-0.4, -1.2, -0.5], [0.3, 0, -0.6]], 0.04, 4)
  })
  b.use('lamp').ball(X(35) + 0.45, 35, 0, 0.13, 6)
  // Cargo derrick, stowed.
  b.use('deck/wood', 0xc08a4c).tube([[X(14.6) - 0.6, 14.6, 0], [74.5, 24.5, 0]], f => 0.17 - 0.05 * f, 8)
  b.use('deck/wire', 0x4c4e52).rod([74.5, 24.5, 0], [X(41), 41, 0], 0.02, 3)
}
/** Marconi aerial between the mast heads, only the part between xa and xb. */
export function aerial(b: Builder, xa: number, xb: number) {
  const a = mastX(MAINMAST, 59, DECK.a), c = mastX(FOREMAST, 59, DECK.b)
  xa = Math.max(xa, a); xb = Math.min(xb, c)
  if (xb <= xa) return
  b.use('deck/wire', 0x3a3c40)
  const Y = (x: number) => { const f = (x - a) / (c - a); return 59 - 4.4 * (4 * f * (1 - f)) }
  for (const z of [-1.4, -0.47, 0.47, 1.4]) {
    const n = Math.max(1, Math.round((xb - xa) / 14)), p: P3[] = []
    for (let i = 0; i <= n; i++) { const x = mix(xa, xb, i / n); p.push([x, Y(x), z * clamp(Math.min(x - a, c - x) / 5)]) }
    b.tube(p, 0.017, 3)
    // Lead-in down to the wireless cabin.
    if (xa < 47 && xb > 47 && b.q.tier) b.rod([47, Y(47), z], [47.4, BD + 3, -4.5 + z * 0.1], 0.01, 3)
  }
  b.use('deck/wood', C.teak)
  for (const x of [a + 5, c - 5]) if (x > xa && x < xb) b.rod([x, Y(x), -1.6], [x, Y(x), 1.6], 0.05, 4)
}

// ---- small gear ----------------------------------------------------------------------
export interface Gear { cowl: Proto; bench: Proto; chair: Proto; wall: Proto; ceil: Proto; winch: Proto; crane: Proto; bollard: Proto; capstan: Proto; sky: Proto; fan: Proto; buoy: Proto; mush: Proto; door: Proto; doorDark: Proto; collapsible: Proto; raft: Proto }
export function gear(b: Builder): Gear {
  const t = b.q.tier, o9 = { cut: 9 }
  const doorOf = (glass: number) => () => {
    b.use('deck/wood', C.teak).box(-0.56, 0.56, 0, 2.12, 0, 0.05, { ...o9, skip: 'z', turn: true })
    b.use('deck/wood', C.dark)
    if (t) for (const [x0, x1, y0, y1] of [[-0.4, 0.4, 0.2, 0.85], [-0.4, 0.4, 0.95, 1.12]]) b.box(x0, x1, y0, y1, 0.05, 0.065, { ...o9, skip: 'z' })
    b.box(-0.68, -0.56, 0, 2.24, 0, 0.09, { ...o9, skip: 'z', turn: true }).box(0.56, 0.68, 0, 2.24, 0, 0.09, { ...o9, skip: 'z', turn: true }).box(-0.68, 0.68, 2.12, 2.24, 0, 0.1, { ...o9, skip: 'z' })
    b.use('deck/pane', glass); pane(b, -0.36, 0.36, 1.25, 1.93, 0.066)
    brass(b).box(0.42, 0.47, 0.98, 1.2, 0.05, 0.1, o9)
  }
  return {
    cowl: b.proto(() => {
      const r = 0.36, n = b.seg(8, 4), sg = b.seg(16, 8), p: P3[] = [[0, 0, 0], [0, 1.1, 0]]
      for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([0.42 - 0.42 * Math.cos(a), 1.5 + 0.42 * Math.sin(a), 0]) }
      p.push([0.62, 1.93, 0])
      b.use('paint', C.white).tube(p, f => (f < 0.35 ? r : r * (1 + 1.05 * ((f - 0.35) / 0.65) ** 1.5)), sg)
      b.at(0.62, 1.93, 0, () => { b.lathe([[r * 2.05, 0], [r * 2.12, 0.03], [r * 1.95, 0.05]], sg); b.use('paint', 0x5a1f18).lathe([[r * 1.95, 0.05], [r * 1.5, -0.12]], sg); b.use('paint', 0x120808).disc(0, -0.1, 0, r * 1.62, sg) }, 0, 0, -Math.PI / 2)
      b.use('paint', 0xd6d1c4).lathe([[r + 0.12, 0], [r + 0.12, 0.08], [r, 0.12]], sg)
    }),
    mush: b.proto(() => { const sg = b.seg(14, 7); b.use('paint', C.white).lathe([[0.24, 0], [0.24, 0.8]], sg); b.lathe([[0.42, 0.72], [0.44, 0.8], [0.3, 0.95], [0.01, 1.0]], sg); b.lathe([[0.22, 0.72], [0.42, 0.72]], sg) }),
    bench: b.proto(() => {
      b.use('deck/wood', 0x8a623f)
      const n = [2, 4, 5, 6][t], w = 0.44 / n
      for (let i = 0; i < n; i++) b.box(-0.9, 0.9, 0.42, 0.45, -0.2 + i * w, -0.2 + (i + 0.8) * w, { ...o9, skip: t > 1 ? '' : 'y' })
      for (let i = 0; i < n; i++) { const y = 0.52 + (i * 0.42) / n, z = -0.24 - (y - 0.45) * 0.28; b.box(-0.9, 0.9, y, y + (0.42 / n) * 0.8, z - 0.025, z, o9) }
      b.use('paint', 0x434746)
      for (const x of [-0.82, 0, 0.82]) { b.tube([[x, 0, -0.32], [x, 0.4, -0.2], [x, 0.95, -0.4]], 0.022, 4); b.rod([x, 0, 0.22], [x, 0.42, 0.18], 0.022, 4); if (t && x) b.tube([[x, 0.42, 0.2], [x, 0.68, 0.16], [x, 0.68, -0.3]], 0.02, 4) }
    }),
    // Steamer chair, foot end towards +z.
    chair: b.proto(() => {
      b.use('deck/wood', 0x92693f)
      const slat = (z: number, y: number, dz: number, dy: number) => b.face([-0.26, y, z + dz], [0.52, 0, 0], [0, dy, -dz], 9)
      const n = [3, 7, 9, 11][t]
      for (let i = 0; i < n; i++) { slat(-0.1 + (i * 0.75) / n, 0.34, 0.56 / n, 0); slat(-0.12 - (i * 0.5) / n - 0.42 / n, 0.36 + (i * 0.62) / n, 0.42 / n, 0.52 / n) }
      for (const x of [-0.28, 0.26]) { b.box(x, x + 0.03, 0.29, 0.34, -0.15, 0.95, o9); bar(b, [x + 0.015, 0.34, -0.1], [x + 0.015, 1.0, -0.64], 0.03, 0.05); b.rod([x + 0.015, 0, 0.72], [x + 0.015, 0.33, 0.6], 0.018, 3); b.rod([x + 0.015, 0, -0.35], [x + 0.015, 0.34, 0.02], 0.018, 3); if (t) b.box(x - 0.01, x + 0.05, 0.54, 0.57, -0.35, 0.16, o9) }
      if (t) { b.use('deck/canvas', 0x5d6b5a).box(-0.25, 0.25, 0.35, 0.375, 0.1, 0.72, { cut: 9 }) }
    }),
    wall: b.proto(() => {
      // Bulkhead light: brass back plate, well glass and a guard of crossed ribs. Faces +z.
      const sg = b.seg(14, 7)
      brass(b, 0xf0dcae); b.at(0, 0, 0, () => b.lathe([[0.135, 0], [0.135, 0.025], [0.1, 0.045], [0.02, 0.05]], sg), 0, Math.PI / 2)
      b.use('lamp').ball(0, 0, 0.09, 0.078, b.seg(12, 6), 1.1)
      if (t) {
        brass(b, 0xf0dcae)
        for (const a of [0, Math.PI / 2]) b.at(0, 0, 0, () => b.tube([[-0.105, 0, 0.03], [-0.1, 0, 0.13], [-0.045, 0, 0.19], [0.045, 0, 0.19], [0.1, 0, 0.13], [0.105, 0, 0.03]], 0.008, 4), 0, 0, a)
        b.tube(Array.from({ length: sg }, (_, i) => { const a = (i / sg) * 6.2832; return [Math.cos(a) * 0.104, Math.sin(a) * 0.104, 0.1] as const }), 0.008, 4, true)
      }
    }),
    ceil: b.proto(() => { const sg = b.seg(12, 6); b.use('lamp').ball(0, -0.05, 0, 0.12, sg, 0.6); brass(b, 0xe6d2a4).lathe([[0.17, 0], [0.17, -0.04], [0.12, -0.06]].reverse() as [number, number][], sg) }),
    winch: b.proto(() => {
      b.use('paint', 0x555656).box(-0.9, 0.9, 0, 0.18, -0.8, 0.8, o9)
      b.use('paint', 0x6f6d66)
      for (const z of [-0.62, 0.5]) b.at(0, 0, z, () => b.prism([[-0.7, 0.18], [0.7, 0.18], [0.35, 0.95], [-0.35, 0.95]], 0.12))
      b.use('paint', 0x5f5f5e)
      const sg = b.seg(12, 7)
      b.at(0, 0.72, -1.05, () => { b.cyl(0, 0, 0, 0.24, 0.17, 0.25, sg); b.cyl(0, 0.5, 0, 0.17, 0.17, 0.95, sg); b.cyl(0, 0.42, 0, 0.36, 0.36, 0.06, sg); b.cyl(0, 1.5, 0, 0.36, 0.36, 0.06, sg); b.cyl(0, 1.85, 0, 0.17, 0.24, 0.25, sg) }, 0, Math.PI / 2)
      b.use('deck/canvas', C.rope).at(0, 0.72, -0.5, () => b.lathe([[0.26, 0], [0.26, 0.85]], sg), 0, Math.PI / 2)
      b.use('paint', 0x55534e).box(0.4, 1.0, 0.18, 0.62, -0.4, 0.4, o9)
    }),
    crane: b.proto(() => {
      const sg = b.seg(16, 8)
      b.use('paint', C.white).lathe([[0.75, 0], [0.75, 0.2], [0.5, 0.35], [0.46, 2.3]], sg)
      b.use('paint', 0xdcd6c8).box(-0.95, 0.75, 2.3, 3.5, -0.55, 0.55, o9)
      b.use('paint', C.white)
      for (const z of [-0.32, 0.32]) bar(b, [0.6, 2.75, z], [6.6, 6.3, z * 0.3], 0.1, 0.22)
      if (t) for (let i = 1; i < 8; i++) { const f = i / 8, g = (i + 0.9) / 8, p = (q: number, s: number) => [mix(0.6, 6.6, q), mix(2.65, 6.2, q), s * mix(0.32, 0.1, q)] as const; b.rod(p(f, 1), p(Math.min(1, g), -1), 0.022, 3) }
      b.use('paint', 0x3f3f3f).rod([-0.5, 3.6, 0], [6.6, 6.35, 0], 0.016, 3); b.rod([6.6, 6.2, 0], [6.6, 3.7, 0], 0.014, 3); b.ball(6.6, 3.6, 0, 0.12, 6)
      b.cyl(-0.4, 3.5, 0, 0.18, 0.18, 0.25, 8)
    }),
    bollard: b.proto(() => { const sg = b.seg(12, 6); b.use('paint', 0x494b4b).box(-0.75, 0.75, 0, 0.07, -0.28, 0.28, o9); for (const x of [-0.42, 0.42]) b.at(x, 0.07, 0, () => { b.lathe([[0.17, 0], [0.16, 0.5], [0.21, 0.54], [0.21, 0.6], [0.12, 0.63], [0.001, 0.64]], sg) }) }),
    capstan: b.proto(() => { const sg = b.seg(16, 8); b.use('paint', 0x555554).lathe([[0.75, 0], [0.75, 0.1], [0.5, 0.14], [0.36, 0.4], [0.33, 0.75], [0.52, 1.0], [0.54, 1.08]], sg); brass(b, 0xb89858).lathe([[0.54, 1.08], [0.5, 1.16], [0.001, 1.2]], sg) }),
    // Pitched skylight, 2.4 m along x.
    sky: b.proto(() => {
      b.use('deck/wood', C.teak).box(-1.2, 1.2, 0, 0.5, -0.8, 0.8, { ...o9, skip: 'yY' })
      for (const s of [1, -1] as const) b.at(0, 0.5, 0, () => {
        b.use('deck/wood', C.teak).face([-1.28, -0.05, 0.92], [2.56, 0, 0], [0, 0.62, -0.92], 9)
        b.use('deck/pane', 0xd9a25c)
        for (let i = 0; i < 3; i++) b.face([-1.12 + i * 0.77, 0.06, 0.81], [0.7, 0, 0], [0, 0.42, -0.623], 9)
        brass(b, 0xb8965a)
        if (t) for (let i = 0; i < 9; i++) b.rod([-1.05 + i * 0.262, 0.1, 0.83], [-1.05 + i * 0.262, 0.46, 0.27], 0.009, 3)
      }, s > 0 ? 0 : Math.PI)
      b.use('deck/wood', C.dark)
      for (const s of [1, -1]) b.at(s > 0 ? 1.2 : -1.2, 0.5, 0, () => b.prism([[-0.85, 0], [0.85, 0], [0, 0.58]], 0.02), s * Math.PI / 2)
    }),
    fan: b.proto(() => { b.use('paint', 0xe2ddcf).box(-0.7, 0.7, 0, 1.15, -0.55, 0.55, o9); b.box(-0.8, 0.8, 1.15, 1.25, -0.65, 0.65, o9); b.use('paint', 0x35332f); for (let i = 0; i < (t ? 6 : 2); i++) b.box(-0.55, 0.55, 0.25 + i * 0.13, 0.31 + i * 0.13, 0.55, 0.57, { ...o9, skip: 'z' }); b.use('paint', C.white).at(-0.2, 1.2, 0, () => b.lathe([[0.3, 0], [0.3, 0.9]], b.seg(12, 6))); b.use('paint', 0x111111).disc(-0.2, 2.05, 0, 0.3, 8) }),
    // Life ring facing +z.
    buoy: b.proto(() => {
      const n = b.seg(20, 10), r = 0.3
      for (let k = 0; k < 4; k++) for (const [c, a0, a1] of [[C.white, 0.12, 0.88], [0xb23a2c, 0.88, 1.12]] as const) {
        b.use('paint', c); const m = c === C.white ? Math.max(2, n >> 2) : 1, p: P3[] = []
        for (let i = 0; i <= m; i++) { const a = ((k + mix(a0, a1, i / m)) * Math.PI) / 2; p.push([Math.cos(a) * r, Math.sin(a) * r, 0.07]) }
        b.tube(p, 0.062, t ? 7 : 4)
      }
    }),
    door: b.proto(doorOf(0xffcf8a)), doorDark: b.proto(doorOf(0x4a321c)),
    collapsible: b.proto(() => {
      // Engelhardt boat, sides folded down.
      const L = 4.15, n = [6, 10, 16, 22][t], w = (s: number) => 1.18 * Math.pow(1 - Math.abs(s) ** 2.6, 0.62), S = Array.from({ length: n + 1 }, (_, i) => (i / n) * 2 - 1)
      for (const s of [1, -1]) b.at(0, 0, 0, () => {
        b.use('deck/wood', C.white).sheet([S.map(q => [q * L * 0.94, 0.02, w(q) * 0.55] as const), S.map(q => [q * L, 0.34 + 0.12 * q * q, w(q)] as const), S.map(q => [q * L, 0.5 + 0.12 * q * q, w(q)] as const)])
        b.use('deck/wood', C.teak); for (let i = 0; i < n; i++) bar(b, [S[i] * L, 0.54 + 0.12 * S[i] ** 2, w(S[i])], [S[i + 1] * L, 0.54 + 0.12 * S[i + 1] ** 2, w(S[i + 1])], 0.12, 0.08)
      }, 0, 0, 0, [1, 1, s])
      b.use('deck/canvas', 0xc9c2ae).sheet([-1, -0.5, 0, 0.5, 1].map(q => S.map(s => [s * L * 0.99, 0.55 + 0.12 * s * s + 0.13 * (1 - q * q), q * w(s) * 0.97] as const)), true)
    }),
    raft: b.proto(() => { b.use('deck/wood', C.white).box(-0.65, 0.65, 0, 0.55, -0.3, 0.3, o9); b.use('deck/wood', C.teak).box(-0.7, 0.7, 0.55, 0.6, -0.35, 0.35, o9) }),
  }
}

/** Davit frames and arms for one boat position, starboard frame (mirror for port). */
export { PIVOT, SWUNG, HANG, HOOK, HEAD, SLACK, arms, head, power }
