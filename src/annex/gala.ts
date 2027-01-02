/** Joinery, garden furniture, hearths and pictures shared by the first-class stations of this folder. */
import * as T from 'three'
import type { Builder } from '../core/kit.ts'
import { material } from '../core/kit.ts'
import { shared } from '../core/materials.ts'
import './mats.ts'
import { contact, finish, hash, loft, mould, mul, rect, type P2, type P3, type Prof } from '../world/furniture.ts'

export const HP = Math.PI / 2
export const RAIL: Prof = [[0, 0, 0.6], [0.012, 0.035, 1.08], [0.045, 0.04, 1.02], [0.06, 0, 0.6]]
export const SKIRT: Prof = [[0, 0.03, 0.6], [0.13, 0.03, 0.98], [0.16, 0, 0.7]]
export const CORNICE: Prof = [[0, 0, 0.62], [0.015, 0.05, 1.06], [0.05, 0.055, 0.82], [0.09, 0.12, 0.96], [0.12, 0.17, 1.12], [0.15, 0.175, 0.95], [0.165, 0, 0.7]]
export const BEAD: Prof = [[0, 0, 0.6], [0.012, 0.016, 1.15], [0.026, 0, 0.6]]
/** Values per tier. */
export const by = <A>(b: Builder, ...v: [A, A, A, A]) => v[b.q.tier]
/** Straight moulding along local x. */
export const line = (b: Builder, x0: number, x1: number, y: number, p: Prof, tint = 0xffffff, z = 0) => b.at(0, y, z, () => mould(b, [[x0, 0], [x1, 0]], p, tint, false))
export const oval = (rx: number, ry: number, n: number, cx = 0, cy = 0): P2[] => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 6.28319) * rx, cy + Math.sin((i / n) * 6.28319) * ry])
/** Local frame of a wall: origin on the floor at the wall, +z into the room. Local x is +x on 'z', -x on 'Z', +z on 'X', -z on 'x'. */
export function onWall(b: Builder, side: 'x' | 'X' | 'z' | 'Z', at: number, along: number, fn: () => void, y = 0) {
  if (side === 'z') b.at(along, y, at, fn)
  else if (side === 'Z') b.at(along, y, at, fn, Math.PI)
  else if (side === 'X') b.at(at, y, along, fn, -HP)
  else b.at(at, y, along, fn, HP)
}
/** Picture-like quad in local XY with texture coordinates from u0..u1, v0..v1. */
export function pic(b: Builder, x0: number, x1: number, y0: number, y1: number, z = 0, uv: readonly [number, number, number, number] = [0, 1, 0, 1], cut = b.cutDefault) {
  const n = Math.max(1, Math.ceil((x1 - x0) / cut)), m = Math.max(1, Math.ceil((y1 - y0) / cut)), k = b.mats.meters(b.begin((x0 + x1) / 2, y0, z).mat)
  let f = -1
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const v = b.v(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * j) / m, z, 0, 0, 1, (uv[0] + ((uv[1] - uv[0]) * i) / n) * k, (uv[2] + ((uv[3] - uv[2]) * j) / m) * k); if (f < 0) f = v }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = f + j * (n + 1) + i; b.tri(p, p + 1, p + n + 2); b.tri(p, p + n + 2, p + n + 1) }
}
/** Flat fill of a convex outline in local XY, picture coordinates over its bounding box. */
export function fill(b: Builder, out: readonly P2[], z = 0, uv: readonly [number, number, number, number] = [0, 1, 0, 1]) {
  const xs = out.map(p => p[0]), ys = out.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const k = b.mats.meters(b.begin(cx, cy, z).mat), v = (x: number, y: number) => b.v(x, y, z, 0, 0, 1, (uv[0] + ((uv[1] - uv[0]) * (x - x0)) / (x1 - x0)) * k, (uv[2] + ((uv[3] - uv[2]) * (y - y0)) / (y1 - y0)) * k)
  const c = v(cx, cy), f = out.map(p => v(p[0], p[1]))
  for (let i = 0; i < f.length; i++) b.tri(c, f[i], f[(i + 1) % f.length])
}

/** Gilt ornament with the outline of furniture.ts crest() at a sixth of its triangles; bud = palmette only. */
export function sprig(b: Builder, bud = false) {
  const t = b.q.tier, k = t ? 5 : 3
  for (let i = 0; i < k; i++) {
    const a = (i / (k - 1) - 0.5) * 2.1, l = 0.15 - 0.045 * a * a, w = 0.024, c = Math.cos(a), s = Math.sin(a), o = -0.05
    b.begin(0, 0, 0.01)
    const p = (x: number, y: number, z: number, nx: number) => b.v(x * c + y * s, o + y * c - x * s, z, nx * c, -nx * s, 1, x, y), m = p(0, l * 0.5, 0.022, 0), q = [p(0, 0, 0.004, 0), p(w, l * 0.55, 0.002, 1), p(0, l, 0.004, 0), p(-w, l * 0.55, 0.002, -1)]
    for (let j = 0; j < 4; j++) b.tri(m, q[j], q[(j + 1) % 4])
  }
  if (bud || t < 2) return
  const n = t > 2 ? 9 : 6
  for (const s of [1, -1]) b.tube([...Array.from({ length: n }, (_, i): P3 => { const u = i / (n - 1), a = 2.6 - u * 5.6, r = 0.016 + 0.042 * u; return [s * (0.15 + Math.cos(a) * r), 0.03 + Math.sin(a) * r, 0.01] }), [s * 0.2, -0.055, 0.008], [s * 0.27, -0.03, 0.006], [s * 0.31, 0.02, 0.004]], u => 0.004 + 0.008 * Math.sin(Math.min(1, u * 1.1) * Math.PI), 3)
}

// ---- pictures painted on a canvas ----------------------------------------------------------------
const arts = new WeakMap<Builder, [string, HTMLCanvasElement][]>()
/** Lit panel with a drawing; call hang() from the station's enter. Position in room coordinates, ry as in at(). */
export function art(b: Builder, name: string, x: number, y: number, z: number, ry: number, w: number, h: number, px: number, draw: (c: CanvasRenderingContext2D) => void, design = 1536) {
  const cv = document.createElement('canvas'), k = (px * [0.5, 0.75, 1, 1.35][b.q.tier]) / design
  cv.width = Math.round(design * k); cv.height = Math.round((design * k * h) / w)
  const c = cv.getContext('2d')!
  c.scale(k, k); draw(c)
  b.part(name, x, y, z, () => { b.use('matte'); pic(b, -w / 2, w / 2, -h / 2, h / 2, 0, [0, 1, 0, 1], 0.7) }, ry)
  const list = arts.get(b) ?? []
  list.push([name, cv]); arts.set(b, list)
}
export function hang(b: Builder) {
  for (const [name, cv] of arts.get(b) ?? []) {
    const m = b.parts[name]?.children[0] as T.Mesh | undefined
    if (!m) continue
    const base = b.mats.get('matte') as T.MeshStandardMaterial, own = base.clone(), map = new T.CanvasTexture(cv)
    map.anisotropy = b.q.aniso
    own.map = map; own.onBeforeCompile = base.onBeforeCompile; own.customProgramCacheKey = base.customProgramCacheKey
    m.material = own; m.userData.own = true; m.castShadow = false
  }
  arts.delete(b)
}

// ---- garden room -----------------------------------------------------------------------------------
material('gala/trellis', { meters: 0.5, bump: 1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=vec2(p.x+p.y,p.x-p.y)*3., f=abs(fract(q)-.5); float a=.5-f.x, b2=.5-f.y; float w=.10;
  float s1=1.-smoothstep(w-.015,w,a), s2=1.-smoothstep(w-.015,w,b2), n=fbm(p*6.,vec2(6.));
  vec2 g=abs(fract(q+vec2(.06,.03))-.5); float sh=max(1.-smoothstep(w,w+.1,.5-g.x),1.-smoothstep(w,w+.1,.5-g.y));
  c=vec3(.52,.55,.44)*(1.-.45*sh); c=mix(c,vec3(.86,.86,.78),max(s1,s2)); c*=.93+.12*n; h=max(s1*.010,s2*.014); r=.55; m=0.;
}` })
material('gala/ivy', { meters: 1, cutout: true, size: 0.25, rough: 0.5, bump: 0.4, glsl: /* glsl */ `
float lob(float a,float c,float w){ float d=(a-c)/w; return exp(-d*d); }
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=(p-vec2(.5,.60))*2.; float a=abs(atan(q.x,-q.y)), l=length(q);
  float R=.34+.78*lob(a,0.,.34)+.50*lob(a,1.12,.34)+.36*lob(a,2.2,.36); m=step(l,R);
  float v=min(a,min(abs(a-1.12),abs(a-2.2)))*l; float e=smoothstep(R*.55,R,l);
  c=mix(vec3(.17,.30,.075),vec3(.055,.135,.032),smoothstep(0.,.10,v)); c=mix(c,vec3(.11,.21,.05),e*.6); c*=.85+.3*vn(p*7.,vec2(7.)); h=smoothstep(0.,.06,v)*.02; r=.42;
}` })
material('gala/wicker', { meters: 0.16, bump: 0.9, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*vec2(8.,14.); float row=floor(q.y), f=fract(q.y)-.5; float s=sin((q.x+mod(row,2.))*3.14159), n=hash(vec2(mod(row,14.),3.));
  float k=sqrt(max(0.,1.-4.*f*f)), d=k*(.55+.45*s); c=mix(vec3(.20,.12,.055),vec3(.74,.54,.32),d)*(.85+.25*n)*(.92+.16*vn(p*vec2(40.,14.),vec2(40.,14.)));
  h=d*.02; r=.5; m=0.;
}` })
/** Lattice on a pale ground between battens. Geometry on the higher tiers, painted on the lower ones. */
export function trellis(b: Builder, x0: number, x1: number, y0: number, y1: number, o: { ground?: number; lath?: number; pitch?: number; back?: boolean; square?: boolean; w?: number } = {}) {
  const ground = o.ground ?? 0xb9bd9f, lath = o.lath ?? 0xf0ecd8
  if (b.q.tier < 2 && !o.square) { b.use('gala/trellis', 0xffffff).face([x0, y0, 0.005], [x1 - x0, 0, 0], [0, y1 - y0, 0], undefined, false, x0, y0); return }
  if (o.back !== false) b.use('paint', ground).face([x0, y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0])
  const p = (o.pitch ?? 0.17) * (b.q.tier > 1 ? 1 : 1.5), w = o.w ?? 0.011, W = x1 - x0, H = y1 - y0
  b.use('paint', lath)
  const strip = (ax: number, ay: number, bx: number, by: number, d: number) => {
    const l = Math.hypot(bx - ax, by - ay)
    if (l < 0.03) return
    b.at((ax + bx) / 2, (ay + by) / 2, 0, () => b.box(-l / 2, l / 2, -w, w, 0, d, { skip: 'zxX', cut: 1.2 }), 0, 0, Math.atan2(by - ay, bx - ax))
  }
  if (o.square) {
    const nx = Math.round(W / p), ny = Math.round(H / p)
    for (let i = 1; i < nx; i++) strip(x0 + (W * i) / nx, y0, x0 + (W * i) / nx, y1, 0.014)
    for (let i = 1; i < ny; i++) strip(x0, y0 + (H * i) / ny, x1, y0 + (H * i) / ny, 0.024)
    return
  }
  const P = p * Math.SQRT2
  for (let c = P / 2 - H; c < W; c += P) {
    const a = Math.max(0, c), e = Math.min(W, c + H)
    if (e <= a) continue
    strip(x0 + a, y0 + a - c, x0 + e, y0 + e - c, 0.014)
    strip(x0 + a, y1 - (a - c), x0 + e, y1 - (e - c), 0.024)
  }
}
/** Ivy along a stem in the local XY plane; spread is the half width of the foliage. */
export function ivy(b: Builder, pts: readonly P3[], spread: number, leaves: number, seed: number, size = 0.1) {
  const t = b.q.tier, n = Math.round(leaves * [0.28, 0.5, 1, 1.9][t]), S = size * [1.7, 1.3, 1, 0.9][t]
  b.use('matte', 0x4a3a22)
  if (t) b.tube(pts, u => 0.009 - 0.005 * u, t > 1 ? 5 : 3)
  const L = [0]
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]))
  b.use('gala/ivy')
  const k = b.mats.meters('gala/ivy')
  let s = 1
  for (let i = 0; i < n; i++) {
    const d = ((i + hash(seed + i * 1.7)) / n) * L[L.length - 1]
    while (s < pts.length - 1 && L[s] < d) s++
    const u = (d - L[s - 1]) / (L[s] - L[s - 1] || 1), A = pts[s - 1], B = pts[s], g = (hash(i * 3.1 + seed) + hash(i * 5.3 + seed) - 1) * spread, th = Math.atan2(B[1] - A[1], B[0] - A[0])
    const x = A[0] + (B[0] - A[0]) * u - Math.sin(th) * g, y = A[1] + (B[1] - A[1]) * u + Math.cos(th) * g, z = A[2] + (B[2] - A[2]) * u + 0.018 + 0.055 * hash(i * 7.7 + seed) * (1 - Math.abs(g / spread) * 0.5)
    const r = S * (0.55 + 0.6 * hash(i * 2.3 + seed)), ro = (hash(i * 4.9 + seed) - 0.5) * 1.9, c = Math.cos(ro), q = Math.sin(ro), ti = 0.25 + 0.6 * hash(i * 6.1 + seed), tu = (hash(i * 9.7 + seed) - 0.5) * 0.9
    b.tint(mul(hash(i * 11.3 + seed) > 0.8 ? 0xe2f0a0 : 0xffffff, 0.62 + 0.38 * hash(i * 8.3 + seed)))
    const nx = tu, ny = ti * 0.5, v = (a: number, e: number) => b.v(x + (a * c - e * q) * r, y + (a * q + e * c) * r, z - e * ti * r * 0.9 + a * tu * r, nx, ny, 1, (a + 0.5) * k, (e + 0.5) * k)
    b.begin(x, y, z)
    const p0 = v(-0.5, -0.5), p1 = v(0.5, -0.5), p2 = v(0.5, 0.5), p3 = v(-0.5, 0.5)
    b.tri(p0, p1, p2); b.tri(p0, p2, p3)
  }
}
/** Tub chair: one shell of wicker or padded leather around a round seat. Sitter looks along +x, seat 0.46 high. */
export function tub(b: Builder, o: { mat: string; tint: number; seat?: string; stint?: number; hw?: number; back?: number; arm?: number; th?: number; foot?: number; wood?: number }) {
  const t = b.q.tier, hw = o.hw ?? 0.26, hb = o.back ?? 0.84, ha = o.arm ?? 0.64, th = o.th ?? 0.035, y0 = o.foot ?? 0.04, n = [8, 12, 18, 28][t], A = 0.2, fx = 0.25
  const plan = (u: number, k: number): P2 => {
    if (u < A || u > 1 - A) return [fx * (1 - Math.min(u, 1 - u) / A), (u < 0.5 ? 1 : -1) * (hw + k)]
    const a = HP + ((u - A) / (1 - 2 * A)) * Math.PI
    return [Math.cos(a) * (0.27 + k), Math.sin(a) * (hw + k)]
  }
  const top = (u: number) => { const k = Math.min(1, Math.max(0, (Math.min(u, 1 - u) - 0.12) / 0.3)); return ha + (hb - ha) * k * k * (3 - 2 * k) }
  const U = Array.from({ length: n + 1 }, (_, i) => i / n), soft = th > 0.06
  const rows: [number, number][] = t ? [[1, 0], [soft ? 1.12 : 1, 0.55], [soft ? 1.15 : 1.25, 0.95], [0.9, 1], [0.35, 1], [-0.05, 0.96], [0, 0.5]] : [[1, 0], [1, 0.97], [0, 0.97], [0, 0.5]]
  b.use(o.mat, o.tint)
  b.sheet(rows.map(([k, f]) => U.map((u): P3 => { const p = plan(u, k * th), lean = f * Math.max(0, -p[0]) * 0.28; return [p[0] - lean, y0 + (top(u) - y0) * f, p[1]] })), true)
  // Front edges of the arms and the apron
  for (const s of [1, -1]) { b.tube([[fx, y0, s * (hw + th / 2)], [fx, ha * 0.97, s * (hw + th / 2)]], th * (soft ? 0.66 : 0.75), t ? b.seg(8, 5) : 4); if (t) b.ball(fx, ha * 0.975, s * (hw + th / 2), th * (soft ? 0.7 : 0.85), b.seg(8, 5)) }
  b.box(-0.1, fx - 0.015, y0, 0.4, -hw, hw, { skip: 'xyzZ', cut: 1 })
  b.use(o.seat ?? 'furn/damask', o.stint ?? 0xa4b07a)
  b.at(0.015, 0, 0, () => loft(b, 0.262, hw - 0.005, t ? [[1, 0.38], [1, 0.435], [0.93, 0.465], [0.5, 0.478], [0.001, 0.48]] : [[1, 0.38], [0.95, 0.46], [0.001, 0.475]], [8, 12, 18, 26][t], 3))
  if (o.wood !== undefined) { b.use('furn/oak', o.wood); for (const s of [1, -1]) for (const x of [0.2, -0.18]) b.at(x, 0, s * (hw - 0.03), () => b.lathe([[0.018, 0], [0.03, 0.05], [0.026, y0 + 0.02]], t ? 7 : 4)) }
  contact(b, -0.01, 0, 0.31, hw + 0.07, 0.95)
}
/** Small café table with a wicker or iron foot. */
export function bistro(b: Builder, r = 0.38, top = 0xf4f0e2, foot = 0x8fa27c, h = 0.72) {
  const t = b.q.tier, n = [12, 18, 28, 40][t]
  b.use('gloss', top).lathe([[r - 0.012, h - 0.024], [r, h - 0.012], [r - 0.006, h]], n).disc(0, h, 0, r - 0.006, n)
  b.use('brass').lathe([[r - 0.02, h - 0.04], [r + 0.004, h - 0.03], [r + 0.003, h - 0.014]], n)
  b.use('paint', foot).lathe(t ? [[0.2, 0], [0.205, 0.03], [0.08, 0.07], [0.04, 0.14], [0.055, 0.3], [0.035, 0.42], [0.05, 0.6], [0.16, h - 0.04]] : [[0.2, 0], [0.05, 0.08], [0.04, 0.6], [0.14, h - 0.04]], b.seg(16, 6))
  contact(b, 0, 0, r * 0.9, r * 0.9, 0.75, 0.005, 2)
}
/** Coffee for two on a table of height y. */
export function coffee(b: Builder, y: number, seed = 1) {
  const t = b.q.tier, n = b.seg(12, 7)
  b.at(0, y, 0, () => {
    b.use('furn/silver').lathe([[0.001, 0.003], [0.13, 0.004], [0.145, 0.014], [0.135, 0.008]].map(p => p as [number, number]), n)
    b.at(0.02, 0.006, 0, () => { b.lathe([[0.04, 0], [0.045, 0.05], [0.032, 0.13], [0.034, 0.145], [0.01, 0.165], [0.001, 0.18]], n); if (t) { b.tube([[0.04, 0.05, 0], [0.075, 0.1, 0], [0.085, 0.135, 0]], 0.007, 4); b.tube([[-0.038, 0.13, 0], [-0.085, 0.12, 0], [-0.08, 0.05, 0], [-0.043, 0.04, 0]], 0.005, 4) } })
    b.use('gloss', 0xf8f4ea)
    for (const a of [1.57, -1.57]) b.at(Math.cos(a) * 0.23, 0, Math.sin(a) * 0.23, () => { b.lathe([[0.03, 0.002], [0.07, 0.012], [0.03, 0.007], [0.022, 0.014], [0.042, 0.055], [0.037, 0.055], [0.001, 0.02]], n); if (t) b.tube([[0.038, 0.045, 0], [0.06, 0.04, 0], [0.034, 0.02, 0]], 0.004, 3) }, seed)
  }, seed)
}

// ---- hearth -----------------------------------------------------------------------------------------
/** Marble chimneypiece against the wall (local z = 0), 2 half-width w, shelf at 1.2 m. */
export function hearth(b: Builder, o: { w?: number; marble?: number; coal?: boolean; seed?: number } = {}) {
  const t = b.q.tier, w = o.w ?? 1.15, k = w / 1.15, M = o.marble ?? 0xf4e6de, open = 0.62 * k
  b.use('furn/marble', M)
  b.box(-w, w, 0, 0.03, 0, 0.66, { skip: 'zy', cut: 0.5 })
  const S = { skip: 'zy', cut: 0.35 }
  for (const s of [1, -1]) {
    b.box(s > 0 ? open : -w + 0.15, s > 0 ? w - 0.15 : -open, 0, 1.12, 0, 0.16, S)
    b.box(s > 0 ? w - 0.45 : -w + 0.21, s > 0 ? w - 0.21 : -w + 0.45, 0.12, 0.94, 0.16, 0.2, { skip: 'z', cut: 0.35 })
    b.box(s > 0 ? w - 0.49 : -w + 0.17, s > 0 ? w - 0.17 : -w + 0.49, 0, 0.12, 0.16, 0.23, { skip: 'zy', cut: 0.35 })
    if (t) b.at(s * (w - 0.33), 1.0, 0.2, () => b.tube([[0, 0.09, 0], [0, 0.07, 0.09], [0, 0, 0.09], [0, -0.05, 0.03], [0, -0.14, 0.02], [0, -0.17, 0.05]], u => 0.055 - 0.02 * u, b.seg(8, 5)))
    b.at(s * (w - 0.33), 0.55, 0.2, () => mould(b, rect(-0.075, 0.075, -0.34, 0.3), [[0, 0, 0.6], [0.01, 0.012, 1.1], [0.03, 0.001, 0.7]], mul(M, 0.95)))
  }
  b.box(-open, open, 0.86, 1.12, 0, 0.13, { skip: 'z', cut: 0.35 })
  b.at(0, 0, 0.13, () => mould(b, rect(-open + 0.09, open - 0.09, 0.92, 1.06), [[0, 0, 0.6], [0.01, 0.012, 1.1], [0.03, 0.001, 0.7]], mul(M, 0.95)))
  b.box(-w + 0.03, w - 0.03, 1.12, 1.16, 0, 0.27, { skip: 'z', cut: 0.35 }).box(-w - 0.03, w + 0.03, 1.16, 1.205, 0, 0.32, { skip: 'z', cut: 0.35 })
  // Fire box, bars and fuel
  b.use('matte', 0x1b1512).box(-open, open, 0.03, 0.86, -0.02, 0.01, { skip: 'z', cut: 0.3 })
  for (const s of [1, -1]) b.face([s * (open - 0.002), 0.03, s > 0 ? 0.13 : 0], [0, 0, s > 0 ? -0.13 : 0.13], [0, 0.83, 0], 0.3)
  b.use('furn/gilt'); mould(b, [[open - 0.02, 0.03], [open - 0.02, 0.84], [-open + 0.02, 0.84], [-open + 0.02, 0.03]], [[0, 0.02, 0.6], [0.02, 0.05, 1.1], [0.06, 0.03, 0.8]], 0xd8bf8c, false)
  const g = 0.42 * k, B = Math.round(8 * k)
  b.use('iron').box(-g, g, 0.1, 0.14, 0.03, 0.3, { cut: 0.4 }).box(-g, g, 0.3, 0.325, 0.28, 0.3, { cut: 0.4 })
  for (let i = 0; i <= B; i++) b.rod([-g + (2 * g * i) / B, 0.12, 0.29], [-g + (2 * g * i) / B, 0.33, 0.29], 0.007, 4)
  const m = Math.round((t ? 30 : 14) * k)
  for (let i = 0; i < m; i++) { const h = hash(i + (o.seed ?? 0)); b.use(o.coal && h < 0.35 ? 'matte' : 'lamp', h > 0.72 ? 0xb03a0a : h > 0.35 ? 0x7a1d06 : o.coal ? 0x181412 : 0x2a0a04).at(-g + 0.06 + hash(i * 3 + 1) * (2 * g - 0.12), 0.17 + 0.13 * hash(i * 7), 0.09 + hash(i + 9) * 0.15, () => b.lathe([[0.01, -0.045], [0.05, -0.02], [0.045, 0.02], [0.005, 0.045]], 5), h * 6, h, h * 2) }
  // Fire-dogs and fender
  for (const s of [1, -1]) b.use('furn/gilt').at(s * (g + 0.05), 0.03, 0.4, () => { b.lathe([[0.05, 0], [0.03, 0.05], [0.02, 0.2], [0.045, 0.26], [0.02, 0.33], [0.001, 0.36]], b.seg(10, 6)) })
  b.solid(-w - 0.03, w + 0.03, 0, 1.25, 0, 0.5)
}
/** Living flames above the grate; x, y, z in room coordinates, ry turns their face (local +z) into the room. */
export function flames(b: Builder, name: string, x: number, y: number, z: number, ry: number, w: number, h: number) {
  const g = b.part(name, x, y, z, () => {}, ry), pos: number[] = [], uv: number[] = [], ph: number[] = [], ix: number[] = []
  const n = b.q.tier ? 3 : 2
  for (let i = 0; i < n; i++) { const o = pos.length / 3, q = (w / 2) * (1 - i * 0.12), d = (i - (n - 1) / 2) * 0.06; pos.push(-q, 0, d, q, 0, d, q, h, d, -q, h, d); uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let k = 0; k < 4; k++) ph.push(i * 2.7 + 0.4); ix.push(o, o + 1, o + 2, o, o + 2, o + 3) }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('phase', new T.Float32BufferAttribute(ph, 1)); geo.setIndex(ix)
  const m = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: { uTime: shared.uTime }, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'attribute float phase; varying vec2 vUv; varying float vP; void main(){ vUv=uv; vP=phase; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `varying vec2 vUv; varying float vP; uniform float uTime;
float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
void main(){ float t=uTime, y=vUv.y, x=vUv.x*2.-1.; x+=(ns(vec2(vUv.x*3.,y*2.-t*1.4)+vP)-.5)*.35*y;
  float n=ns(vec2(x*3.2+vP*3.,y*1.7-t*1.9)), k=ns(vec2(x*7.-vP,y*3.6-t*3.3)), top=.35+.55*ns(vec2(x*2.6+vP,t*.55));
  float s=smoothstep(0.,.3,(n*.62+k*.38)*1.15-y/top*.72+.02)*smoothstep(1.,.55,abs(x))*smoothstep(0.,.08,y);
  vec3 c=mix(vec3(.85,.14,.015),vec3(2.1,1.05,.26),s*(1.-y*.6))*s*.62; gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }))
  m.userData.own = true; m.renderOrder = 6; m.name = name
  g.add(m)
}
/** Clock face in the local XY plane, hands at half past eleven or as given. */
export function dial(b: Builder, r: number, hour = 11.5, rim = 0xffe2a8) {
  const n = b.seg(28, 14)
  b.use('furn/gilt'); mould(b, oval(r * 1.2, r * 1.2, n), [[0, 0, 0.6], [r * 0.05, r * 0.25, 1.1], [r * 0.2, r * 0.22, 1], [r * 0.25, r * 0.08, 0.7]], rim)
  b.use('gloss', 0xf6f0e0); fill(b, oval(r, r, n), 0.008)
  b.use('matte', 0x1c1816)
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; b.rod([Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76, 0.01], [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, 0.01], i % 3 ? r * 0.02 : r * 0.035, 3) }
  const hand = (a: number, l: number, w: number, z: number) => b.rod([0, 0, z], [Math.sin(a) * l * r, Math.cos(a) * l * r, z], w * r, 3)
  hand((hour / 12) * 6.2832, 0.5, 0.035, 0.014); hand((hour % 1) * 6.2832, 0.78, 0.022, 0.018)
}
/** Oil painting or print: material 'name' shown once, in a stepped frame. Centre at the local origin. */
export function framed(b: Builder, mat: string, w: number, h: number, frame = 'furn/gilt', tint = 0xffe2b0, fw = 0.09, uv?: readonly [number, number, number, number]) {
  b.use(mat); pic(b, -w / 2, w / 2, -h / 2, h / 2, 0.012, uv, 0.5)
  b.use(frame); mould(b, rect(-w / 2 - fw, w / 2 + fw, -h / 2 - fw, h / 2 + fw), [[0, 0, 0.55], [fw * 0.1, 0.05, 1.05], [fw * 0.4, 0.055, 1.12], [fw * 0.55, 0.032, 0.8], [fw * 0.85, 0.036, 1], [fw * 1.02, 0.012, 0.6]], tint)
}
/** Ambient occlusion and daylight for a box-shaped room: last step of build(). Coordinates arrive in room space. */
export function* shade(b: Builder, [x0, x1, h, z0, z1]: readonly number[], sky: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number = () => 0, ao?: (x: number, y: number, z: number, side: boolean) => number): Generator<void> {
  const [ox, oy, oz] = b.origin
  yield* finish(b, (X, Y, Z, nx, ny, nz, o) => {
    const x = X - ox, y = Y - oy, z = Z - oz, side = Math.abs(ny) < 0.8, d = Math.min(x - x0, x1 - x, z - z0, z1 - z)
    let k = 1
    if (d > -0.02) {
      if (side) k -= 0.32 * Math.exp(-Math.max(0, y) * 3) + 0.24 * Math.exp(-Math.max(0, h - y) * 3.6)
      else if (y < 0.05) k -= 0.4 * Math.exp(-Math.max(0, d) * 4.5)
      else if (y > h - 0.08) k -= 0.26 * Math.exp(-Math.max(0, d) * 3)
      if (side) { const e = Math.min(Math.max(0, Math.min(x - x0, x1 - x)) + Math.max(0, Math.min(z - z0, z1 - z)), 2); k -= 0.12 * Math.exp(-e * 4) }
    }
    o.ao = Math.max(0.3, k * (ao ? ao(x, y, z, side) : 1)); o.sky = Math.min(1, Math.max(0, sky(x, y, z, nx, ny, nz)))
  })
}
/** Daylight behind closed panes: bright by day, afterglow at dusk, dark at night. */
export const DAY = { day: [1.28, 1.3, 1.26], dusk: [0.62, 0.36, 0.3], night: [0.028, 0.042, 0.07] } as Record<string, [number, number, number]>
export function daylight(b: Builder, mat: string, time: string, k = 1) {
  const [r, g, u] = DAY[time] ?? DAY.day
  ;(b.mats.get(mat) as T.MeshBasicMaterial).color.setRGB(r * k, g * k, u * k)
}
