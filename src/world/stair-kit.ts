/** Joinery helpers of the grand staircase: swept mouldings, panelling, wrought iron. */
import type { Builder } from '../core/kit.ts'

export type P3 = readonly [number, number, number]
export type P2 = readonly [number, number]
const { cos, sin, PI, hypot, min, max, ceil } = Math

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: P3): P3 => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

/**
 * Moulding: `prof` = [sideways, up] points, counter-clockwise when looking against the path
 * (right, top, left). Sideways is dir × up. Sharp path corners are mitred, gentle ones shaded round.
 */
export function sweep(b: Builder, path: readonly P3[], prof: readonly P2[], o: { up?: P3; closed?: boolean; loop?: boolean; caps?: boolean; cut?: number; fit?: boolean } = {}) {
  const up = o.up ?? [0, 1, 0], low = b.q.tier === 0, cut = o.cut && o.cut * (low ? 2 : 1)
  if (low && !o.loop && prof.length > 4) prof = prof.filter((_, i) => i % 2 === 0 || i === prof.length - 1)
  let pts = path as P3[]
  if (cut) {
    const q: P3[] = [], n = o.closed ? pts.length : pts.length - 1
    for (let i = 0; i < n; i++) {
      const a = pts[i], c = pts[(i + 1) % pts.length], k = max(1, ceil(hypot(...sub(c, a)) / cut))
      for (let j = 0; j < k; j++) q.push([a[0] + (c[0] - a[0]) * j / k, a[1] + (c[1] - a[1]) * j / k, a[2] + (c[2] - a[2]) * j / k])
    }
    if (!o.closed) q.push(pts[pts.length - 1])
    pts = q
  }
  const n = pts.length, segs = o.closed ? n : n - 1, dir: P3[] = [], lat: P3[] = []
  for (let i = 0; i < segs; i++) { dir.push(norm(sub(pts[(i + 1) % n], pts[i]))); lat.push(norm(cross(dir[i], up))) }
  const ring: P3[] = [], round: boolean[] = []
  for (let i = 0; i < n; i++) {
    const a = lat[o.closed ? (i - 1 + n) % n : max(0, i - 1)], c = lat[min(segs - 1, i)], m = norm([a[0] + c[0], a[1] + c[1], a[2] + c[2]]), k = 1 / max(0.3, dot(m, c))
    ring.push([m[0] * k, m[1] * k, m[2] * k]); round.push(dot(a, c) > 0.85)
  }
  // Profile normals: rounded where edges meet gently.
  const np = prof.length, edges = o.loop ? np : np - 1, en: P2[] = []
  for (let i = 0; i < edges; i++) { const a = prof[i], c = prof[(i + 1) % np], l = hypot(c[0] - a[0], c[1] - a[1]) || 1; en.push([(c[1] - a[1]) / l, -(c[0] - a[0]) / l]) }
  const soft = (e: number, f: number): P2 => {
    if (f < 0 || f >= edges) { if (!o.loop) return en[e]; f = (f + edges) % edges }
    const d = en[e][0] * en[f][0] + en[e][1] * en[f][1]
    return d > 0.55 ? [en[e][0] + en[f][0], en[e][1] + en[f][1]] : en[e]
  }
  const total = o.fit ? prof.slice(1).reduce((q, p, i) => q + hypot(p[0] - prof[i][0], p[1] - prof[i][1]), 0) : 1, uv = o.fit ? (u: number, v: number): P2 => [v / (2 * total), 1 - u / total] : (u: number, v: number): P2 => [u, v]
  const mid = pts[n >> 1]
  b.begin(mid[0], mid[1], mid[2])
  let len = 0
  for (let s = 0; s < segs; s++) {
    const i0 = s, i1 = (s + 1) % n, d = dir[s], l = hypot(...sub(pts[i1], pts[i0]))
    const n0 = round[i0] ? norm(ring[i0]) : lat[s], n1 = round[i1] ? norm(ring[i1]) : lat[s]
    let u = 0
    for (let e = 0; e < edges; e++) {
      const a = prof[e], c = prof[(e + 1) % np], na = soft(e, e - 1), nc = soft(e, e + 1), w = hypot(c[0] - a[0], c[1] - a[1])
      const put = (i: number, p: P2, nn: P2, L: P3, uu: number, vv: number) => {
        let x = L[0] * nn[0] + up[0] * nn[1], y = L[1] * nn[0] + up[1] * nn[1], z = L[2] * nn[0] + up[2] * nn[1]
        const k = x * d[0] + y * d[1] + z * d[2]; x -= d[0] * k; y -= d[1] * k; z -= d[2] * k
        const r = ring[i], q = pts[i]
        return b.v(q[0] + r[0] * p[0] + up[0] * p[1], q[1] + r[1] * p[0] + up[1] * p[1], q[2] + r[2] * p[0] + up[2] * p[1], x, y, z, ...uv(uu, vv))
      }
      const A = put(i0, a, na, n0, u, len), B = put(i0, c, nc, n0, u + w, len), C = put(i1, a, na, n1, u, len + l), D = put(i1, c, nc, n1, u + w, len + l)
      b.tri(A, C, D); b.tri(A, D, B)
      u += w
    }
    len += l
  }
  if (o.caps && !o.closed) for (const e of [0, 1]) {
    const i = e ? n - 1 : 0, d = dir[e ? segs - 1 : 0], k = e ? 1 : -1, f: number[] = []
    for (const p of prof) f.push(b.v(pts[i][0] + ring[i][0] * p[0] + up[0] * p[1], pts[i][1] + ring[i][1] * p[0] + up[1] * p[1], pts[i][2] + ring[i][2] * p[0] + up[2] * p[1], d[0] * k, d[1] * k, d[2] * k, p[0], p[1]))
    for (let j = 1; j < np - 1; j++) if (e) b.tri(f[0], f[j + 1], f[j]); else b.tri(f[0], f[j], f[j + 1])
  }
}

/** Turned part; the light tier keeps every other profile point. */
export const turn = (b: Builder, p: readonly P2[], segs: number) => b.lathe(b.q.tier || p.length < 5 ? p : p.filter((_, i) => i % 2 === 0 || i === p.length - 1), segs)
/** Single flat triangle, counter-clockwise. */
export function facet(b: Builder, p: P3, q: P3, r: P3) {
  const n = norm(cross(sub(q, p), sub(r, p)))
  b.begin(p[0], p[1], p[2])
  b.tri(b.v(p[0], p[1], p[2], n[0], n[1], n[2], p[0], p[1]), b.v(q[0], q[1], q[2], n[0], n[1], n[2], q[0], q[1]), b.v(r[0], r[1], r[2], n[0], n[1], n[2], r[0], r[1]))
}
/** Flat strip of running carving: o origin, u along, v across (the pattern fills the height). */
export function carved(b: Builder, o: P3, u: P3, v: P3, cut = 0.8) {
  const lu = hypot(...u), h = hypot(...v), n = max(1, ceil(lu / cut)), N = norm(cross(u, v))
  b.begin(o[0] + u[0] / 2, o[1] + u[1] / 2, o[2] + u[2] / 2)
  const f: number[] = []
  for (let i = 0; i <= n; i++) for (const k of [0, 1]) f.push(b.v(o[0] + u[0] * i / n + v[0] * k, o[1] + u[1] * i / n + v[1] * k, o[2] + u[2] * i / n + v[2] * k, N[0], N[1], N[2], i / n * max(0.5, Math.round(lu / h)) / 2, k))
  for (let i = 0; i < n; i++) { b.tri(f[i * 2], f[i * 2 + 2], f[i * 2 + 3]); b.tri(f[i * 2], f[i * 2 + 3], f[i * 2 + 1]) }
}

/** Closed tube of elliptic sections; `fold` ripples the radius like cloth. Sections run upwards. */
export interface Ring { x: number; y: number; z: number; rx: number; rz: number; fold?: number }
export function loft(b: Builder, rings: readonly Ring[], segs = 14, folds = 7, phase = 0) {
  b.sheet(rings.map(r => Array.from({ length: segs + 1 }, (_, i) => {
    const t = (i / segs) * PI * 2, k = 1 + (r.fold ?? 0) * sin(t * folds + phase + r.y * 5)
    return [r.x + cos(t) * r.rx * k, r.y, r.z + sin(t) * r.rz * k] as const
  })), true)
}
/** Limb through points with a radius at each. */
export function limb(b: Builder, pts: readonly P3[], radii: readonly number[], segs = 7) {
  b.tube(pts, t => { const k = t * (radii.length - 1), i = min(radii.length - 2, k | 0); return radii[i] + (radii[i + 1] - radii[i]) * (k - i) }, segs)
  for (const i of [0, pts.length - 1]) b.ball(pts[i][0], pts[i][1], pts[i][2], radii[i], segs)
}
/** Upholstered cushion: superellipsoid. */
export function cushion(b: Builder, x: number, y: number, z: number, w: number, h: number, d: number, e = 0.32) {
  const nu = b.seg(16, 8), nv = b.seg(7, 4), s = (v: number) => Math.sign(v) * Math.abs(v) ** e
  b.sheet(Array.from({ length: nv + 1 }, (_, j) => {
    const p = -PI / 2 + (j / nv) * PI
    return Array.from({ length: nu + 1 }, (_, i) => { const t = (i / nu) * PI * 2; return [x + s(cos(p)) * s(cos(t)) * w / 2, y + h / 2 + s(sin(p)) * h / 2, z + s(cos(p)) * s(sin(t)) * d / 2] as const })
  }), true)
}

// ---- panelling (local frame: x along the wall, y up, z into the room) ----------------
export const OAK = 0xffffff, OAK_D = 0xc9b8a4, OAK_L = 0xfff4e4
const FRAME: P2[] = [[0.03, 0], [0.028, 0.016], [0.012, 0.026], [-0.004, 0.02], [-0.014, 0.008], [-0.03, 0]]
const FRAME0: P2[] = [[0.03, 0], [0.012, 0.026], [-0.03, 0]]
export const rect = (x: number, y: number, w: number, h: number, z = 0): P3[] => [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]]
export function frame(b: Builder, x: number, y: number, w: number, h: number, z = 0) {
  sweep(b, rect(x, y, w, h, z), b.q.tier ? FRAME : FRAME0, { up: [0, 0, 1], closed: true })
}
/** Moulded frame with a sunk margin and a raised field. */
export function panel(b: Builder, x: number, y: number, w: number, h: number, tint = OAK, field = true) {
  b.tint(tint); frame(b, x, y, w, h)
  if (!field || min(w, h) < 0.2) return
  const m = 0.075
  // Sunk margin reads darker, as wax and shade gather there.
  b.tint(0xc2ad97).face([x + 0.02, y + 0.02, 0.003], [w - 0.04, 0, 0], [0, h - 0.04, 0], 9)
  b.tint(tint)
  if (b.q.tier) sweep(b, rect(x + m, y + m, w - 2 * m, h - 2 * m, 0.003), [[0, 0], [-0.028, 0.011]], { up: [0, 0, 1], closed: true })
  const k = b.q.tier ? m + 0.028 : m
  b.face([x + k, y + k, 0.0142], [w - 2 * k, 0, 0], [0, h - 2 * k, 0], b.q.tier > 1 ? 0.7 : 1.4)
}
/** Pilaster standing on y = 0 with centre x. */
export function pilaster(b: Builder, x: number, h: number, w = 0.24, y0 = 0) {
  const d = 0.055, t = b.q.tier, hw = w / 2
  b.use('stair/oak', OAK)
  b.box(x - hw - 0.03, x + hw + 0.03, y0, y0 + 0.2, 0, d + 0.03, { skip: 'zy' })
  b.box(x - hw - 0.015, x + hw + 0.015, y0 + 0.2, y0 + 0.26, 0, d + 0.015, { skip: 'zy' })
  const top = y0 + h - 0.3, prof: P2[] = [[hw, 0], [hw, d]]
  if (t > 1) {
    const n = 4, g = (w - 0.05) / n
    for (let i = 0; i < n; i++) for (let k = 0; k <= (t > 2 ? 5 : 3); k++) { const a = (k / (t > 2 ? 5 : 3)) * PI; prof.push([hw - 0.025 - g * (i + 0.5) + cos(a) * g * 0.36, d - sin(a) * g * 0.3]) }
  }
  prof.push([-hw, d], [-hw, 0])
  sweep(b, [[x, y0 + 0.26, 0], [x, top, 0]], prof, { up: [0, 0, 1], cut: t > 1 ? 0.8 : 1.4 })
  if (t < 2) { b.tint(0x9a856d); for (let i = 0; i < 4; i++) b.face([x - hw + 0.045 + i * (w - 0.05) / 4, y0 + 0.32, d + 0.002], [0.02, 0, 0], [0, top - y0 - 0.4, 0], 9) }
  // Capital: gilt necking, carved bell, moulded abacus.
  b.use('stair/gilt', 0xfff0d8).box(x - hw - 0.008, x + hw + 0.008, top, top + 0.022, 0, d + 0.01, { skip: 'z' })
  b.use('stair/carve', OAK_L)
  b.at(x, top + 0.022, 0, () => {
    const q = 0.035, H = 0.2
    carved(b, [-hw, 0, d], [w, 0, 0], [0, H, q]); carved(b, [hw, 0, d], [0, 0, -d], [q, H, 0]); carved(b, [-hw, 0, 0], [0, 0, d], [-q, H, 0])
  })
  b.use('stair/oak', OAK).box(x - hw - 0.05, x + hw + 0.05, top + 0.222, y0 + h, 0, d + 0.05, { skip: 'z' })
}
const SKIRT: P2[] = [[0, 0.045], [-0.15, 0.045], [-0.17, 0.03], [-0.2, 0.012], [-0.2, 0]]
const DADO: P2[] = [[0.04, 0], [0.034, 0.022], [0.012, 0.03], [0.006, 0.048], [-0.02, 0.05], [-0.03, 0.03], [-0.03, 0]]
const CORN: P2[] = [[0.2, 0.17], [0.17, 0.17], [0.155, 0.145], [0.13, 0.13], [0.1, 0.085], [0.06, 0.05], [0.035, 0.045], [0.02, 0.02], [0, 0.015], [0, 0]]
export interface Bay { w: number; kind?: 'panel' | 'window' | 'plain' }
/** Panelled wall from x = 0 with the given bays; pilasters at every joint. */
export function wainscot(b: Builder, bays: readonly Bay[], H: number, ends = 3) {
  const L = bays.reduce((s, v) => s + v.w, 0), t = b.q.tier, c = [1.3, 0.9, 0.6, 0.45][t], Z: P3 = [0, 0, 1]
  b.use('stair/oak', 0xd8c8b4)
  b.face([0, 0, 0], [L, 0, 0], [0, H, 0], c)
  // Path runs towards -x so that "right" is up.
  const run = (y: number, p: P2[], tint: number, m = 'stair/oak') => { b.use(m, tint); sweep(b, [[L, y, 0], [0, y, 0]], p.map(q => [q[0], q[1]] as P2), { up: Z, cut: 1.3, caps: true }) }
  run(0, SKIRT.map(q => [-q[0], q[1]] as P2).reverse(), 0xb59d84)
  run(0.98, DADO, OAK_L)
  let x = 0
  for (const [i, v] of bays.entries()) {
    if ((i > 0 || ends & 1)) pilaster(b, x + (i ? 0 : 0.13), H - 0.17)
    const a = x + (i || ends & 1 ? (i ? 0.17 : 0.3) : 0.07), e = x + v.w - (i < bays.length - 1 || ends & 2 ? (i < bays.length - 1 ? 0.17 : 0.3) : 0.07), w = e - a
    x += v.w
    if (w < 0.15 || v.kind === 'plain') continue
    b.use('stair/oak')
    panel(b, a + 0.03, 0.28, w - 0.06, 0.58)
    const y = 1.12, h = H - 0.17 - 0.32 - y
    if (v.kind === 'window') leaded(b, a + 0.03, y, w - 0.06, h)
    else if (w > 1.05) { const k = w * 0.24; panel(b, a + 0.03, y, k - 0.05, h); panel(b, a + k + 0.03, y, w - 2 * k - 0.06, h, OAK_L); panel(b, e - k + 0.02, y, k - 0.05, h) }
    else panel(b, a + 0.03, y, w - 0.06, h, OAK_L)
  }
  if (ends & 2) pilaster(b, L - 0.13, H - 0.17)
  // Carved frieze behind the capitals, then the cornice.
  b.use('stair/carve', OAK_L); carved(b, [0, H - 0.44, 0.012], [L, 0, 0], [0, 0.24, 0], c)
  run(H - 0.2, CORN.map(q => [q[0], q[1]] as P2), OAK)
}
/** Milky leaded window with a semicircular head. */
function leaded(b: Builder, x: number, y: number, w: number, h: number) {
  const r = w / 2, n = b.seg(16, 8), cx = x + r, sy = y + h - r, arc: P3[] = []
  for (let i = 0; i <= n; i++) { const a = (i / n) * PI; arc.push([cx + cos(a) * r, sy + sin(a) * r, 0]) }
  b.use('stair/pane').begin(cx, sy, 0)
  const uv = (px: number, py: number) => b.v(px, py, 0.006, 0, 0, 1, (px - x) / 0.42, (py - y) / 0.42)
  const c = uv(cx, sy), f = arc.map(p => uv(p[0], p[1])), l = uv(x, y), q = uv(x + w, y)
  for (let i = 0; i < n; i++) b.tri(c, f[i], f[i + 1])
  b.tri(c, f[n], l); b.tri(c, l, q); b.tri(c, q, f[0])
  b.use('stair/oak', OAK_L)
  sweep(b, [[x, y, 0], [x + w, y, 0], ...arc], [[0.055, 0], [0.05, 0.035], [0.02, 0.05], [0, 0.035], [-0.012, 0.012], [-0.012, 0]], { up: [0, 0, 1], closed: true })
  b.use('stair/gilt', 0xb89a62)
  b.box(cx - 0.012, cx + 0.012, y, sy + r, 0, 0.022, { skip: 'zyY', cut: 9 }); b.box(x, x + w, sy - 0.012, sy + 0.012, 0, 0.022, { skip: 'zxX', cut: 9 })
}

// ---- wrought iron ------------------------------------------------------------------------
type Eye = readonly [x: number, y: number, r: number, deg: number, turn: number]
/** Curl from the eye outwards, leaving radius r at angle `deg`. */
const curl = ([x, y, r, deg, d]: Eye, n: number) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, t = deg * PI / 180 - d * (1 - k) * 2.1 * PI, q = r * (0.22 + 0.78 * k ** 0.9); return [x + cos(t) * q, y + sin(t) * q] as P2 })
/** Two curls joined by a flowing bar. */
function scroll(A: Eye, B: Eye, tight: number, n: number): P2[] {
  const p = curl(A, n), q = curl(B, B[2] < 0.01 ? 1 : n), s = p[p.length - 1], e = q[q.length - 1], k = hypot(e[0] - s[0], e[1] - s[1]) * tight, o: P2[] = [], m = max(3, n - 3)
  const tan = (E: Eye): P2 => [-sin(E[3] * PI / 180) * E[4] * k, cos(E[3] * PI / 180) * E[4] * k], ta = tan(A), tb = tan(B)
  for (let i = 1; i < m; i++) { const t = i / m, u = 1 - t, c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; o.push([0, 1].map(j => c[0] * s[j] + c[1] * (s[j] + ta[j]) + c[2] * (e[j] + tb[j]) + c[3] * e[j]) as unknown as P2) }
  return [...p, ...o, ...q.reverse()]
}
export const PANEL_W = 0.92, PANEL_H = 0.7
/** Ironwork of one balustrade panel in metres, left half (mirrored about its centre) and gilt positions. */
export function ironwork(n: number): { lines: P2[][]; gilt: [number, number, number][] } {
  return {
    lines: [
      scroll([0.2, 0.555, 0.1, 85, -1], [0.2, 0.145, 0.1, -85, 1], 0.5, n), scroll([0.088, 0.425, 0.055, 180, 1], [0.088, 0.275, 0.055, 180, -1], 0.35, n - 1), scroll([0.215, 0.4, 0.042, 0, -1], [0.215, 0.3, 0.042, 0, 1], 0.4, n - 1),
      scroll([0.37, 0.617, 0.042, 70, -1], [0.46, 0.53, 0.0001, 90, 1], 0.45, n - 1), scroll([0.37, 0.083, 0.042, -70, 1], [0.46, 0.17, 0.0001, -90, -1], 0.45, n - 1),
    ],
    gilt: [[0.46, 0.35, 0.062], [0.15, 0.35, 0.034], [0.46, 0.565, 0.019], [0.46, 0.135, 0.019], [0.2, 0.555, 0.014], [0.2, 0.145, 0.014]],
  }
}
/** The same drawing as GLSL distance code for the cut-out texture of the light tiers. */
export function ironGlsl() {
  const { lines, gilt } = ironwork(6), f = (v: number) => v.toFixed(3)
  return `float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
  void surf(vec2 u,out vec3 c,out float h,out float r,out float m){ vec2 p=u*vec2(${PANEL_W},${PANEL_H}); p.x=min(p.x,${PANEL_W}-p.x); float d=1.,g=1.;
  ${lines.map(l => l.slice(1).map((q, i) => `d=min(d,sg(p,vec2(${f(l[i][0])},${f(l[i][1])}),vec2(${f(q[0])},${f(q[1])})));`).join('')).join('\n')}
  ${gilt.map(q => `{vec2 e=p-vec2(${f(q[0])},${f(q[1])});float a=atan(e.y,e.x);g=min(g,length(e)-${f(q[2])}*(.8+.25*cos(a*6.)));}`).join('\n')}
  d=min(d-.0085,min(p.x-.008,min(p.y,${PANEL_H}-p.y)-.008)); float gi=smoothstep(.003,-.003,g);
  c=mix(vec3(.035,.032,.03),vec3(.75,.47,.15)*(.7+.5*smoothstep(0.,-.03,g)),gi); h=0.; r=.45; m=smoothstep(.006,-.006,min(d,g)); }`
}

const IRON = 0x35312c
const HAND: P2[] = [[0.032, 0], [0.036, 0.018], [0.058, 0.032], [0.06, 0.055], [0.046, 0.076], [0.02, 0.086], [-0.02, 0.086], [-0.046, 0.076], [-0.06, 0.055], [-0.058, 0.032], [-0.036, 0.018], [-0.032, 0]]
const HAND0: P2[] = [[0.032, 0], [0.06, 0.045], [0.03, 0.086], [-0.03, 0.086], [-0.06, 0.045], [-0.032, 0]]
export const RAIL = 0.93
/** Balustrade over a floor line (may slope and curve): oak plinth and handrail, iron panels, gilt flowers. */
export function balustrade(b: Builder, path: readonly P3[], flower: ReturnType<Builder['proto']>, art: ReturnType<typeof ironwork>) {
  const t = b.q.tier, cum = [0]
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][2] - path[i - 1][2]))
  const L = cum[cum.length - 1], n = max(1, Math.round(L / PANEL_W)), w = L / n, y0 = 0.13
  const P = (s: number, y: number): P3 => {
    let i = 1; while (i < cum.length - 1 && cum[i] < s) i++
    const a = path[i - 1], c = path[i], k = (s - cum[i - 1]) / (cum[i] - cum[i - 1])
    return [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k + y, a[2] + (c[2] - a[2]) * k]
  }
  const lift = (y: number) => path.map(p => [p[0], p[1] + y, p[2]] as P3)
  b.use('stair/oak', OAK_L); sweep(b, lift(RAIL - 0.08), t ? HAND : HAND0, { caps: true, loop: true, cut: 1.2 })
  b.tint(OAK_D); sweep(b, lift(0), [[0.055, 0], [0.055, 0.07], [0.035, 0.09], [-0.035, 0.09], [-0.055, 0.07], [-0.055, 0]], { caps: true, cut: 1.2 })
  if (t < 2) {
    b.use('stair/iron')
    const k = path.length > 2 ? 3 : 1
    b.begin(...P(L / 2, 0))
    for (let i = 0; i < n * k; i++) {
      const s0 = (i / k) * w, s1 = ((i + 1) / k) * w, a = P(s0, y0), c = P(s1, y0), dx = c[0] - a[0], dz = c[2] - a[2], u0 = i / k, u1 = (i + 1) / k, l = hypot(dx, dz)
      const q = [[a, u0, 0], [c, u1, 0], [c, u1, 1], [a, u0, 1]].map(([p, u, v]) => { const e = p as P3; return b.v(e[0], e[1] + (v as number) * PANEL_H, e[2], -dz / l, 0, dx / l, u as number, v as number) })
      b.tri(q[0], q[1], q[2]); b.tri(q[0], q[2], q[3])
    }
    return
  }
  const seg = t > 2 ? 4 : 3, k = w / PANEL_W
  for (let i = 0; i < n; i++) {
    const s = i * w
    b.use('paint', IRON)
    for (const l of art.lines) for (const m of [0, 1]) b.tube(l.map(q => P(s + (m ? PANEL_W - q[0] : q[0]) * k, y0 + q[1])), 0.0075, seg)
    b.rod(P(s, 0.08), P(s, RAIL - 0.07), 0.011, seg)
    b.rod(P(s + w / 2, 0.08), P(s + w / 2, y0 + 0.1), 0.007, 4); b.rod(P(s + w / 2, y0 + 0.6), P(s + w / 2, RAIL - 0.07), 0.007, 4)
    const a = P(s, 0), c = P(s + w, 0), yaw = -Math.atan2(c[2] - a[2], c[0] - a[0])
    for (const g of art.gilt) for (const m of g[0] === 0.46 ? [0] : [0, 1]) { const p = P(s + (m ? PANEL_W - g[0] : g[0]) * k, y0 + g[1]); if (g[2] > 0.03) b.stamp(flower, p[0], p[1], p[2], yaw, g[2]); else b.use('stair/gilt').ball(p[0], p[1], p[2], g[2], t > 2 ? 6 : 4) }
  }
  b.use('paint', IRON).rod(P(L, 0.08), P(L, RAIL - 0.07), 0.011, seg)
  for (const y of [y0 - 0.005, y0 + PANEL_H + 0.005]) b.tube(path.length > 2 ? path.map((_, i) => P(cum[i], y)) : [P(0, y), P(L, y)], 0.008, 4)
}
