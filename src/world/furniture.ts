/** Shared joinery, upholstery and tableware for the lounge and the dining saloon. */
import type { Builder } from '../core/kit.ts'
import { material } from '../core/kit.ts'

export type P2 = readonly [number, number]
export type P3 = readonly [number, number, number]
/** Moulding profile: inward offset, height above the wall, shade factor. */
export type Prof = readonly (readonly [number, number, number])[]

material('furn/oak', { meters: 1.3, bump: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float w=fbm(p*vec2(4.,2.),vec2(4.,2.));
  float g=fbm(vec2(p.x*48.+w*4.,p.y*2.),vec2(48.,2.));
  float ring=.5+.5*sin((p.x*7.+w*2.4)*6.2832), fine=vn(vec2(p.x*220.+w*8.,p.y*5.),vec2(220.,5.));
  float pore=smoothstep(.66,.95,vn(vec2(p.x*260.+w*8.,p.y*16.),vec2(260.,16.)));
  float ray=smoothstep(.70,.9,vn(vec2(p.x*22.+w*2.,p.y*52.),vec2(22.,52.)));
  c=mix(vec3(.55,.325,.150),vec3(.78,.53,.285),smoothstep(.2,.8,g)*.6+ring*.4);
  c*=.92+.14*fine; c=mix(c,c*vec3(1.16,1.15,1.1),ray*.55); c*=1.-pore*.24; c*=.70+.34*w;
  h=(g*.3+fine*.15-pore*.5)*.004; r=.34+.2*g+pore*.2; m=0.;
}` })
material('furn/damask', { meters: 0.34, bump: 0.7, glsl: /* glsl */ `
float pal(vec2 q){ float a=atan(q.x,q.y), r=length(q*vec2(1.2,.86)), d=r-(.150+.030*cos(a*8.)+.022*cos(a));
  d=max(d,-(abs(r-.088)-.012)); return max(d,-(abs(sin(a*4.))*r-.007)-step(r,.10)); }
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p-.5, k=fract(p+.5)-.5; float d=min(pal(vec2(q.x,k.y)),pal(vec2(k.x,q.y)));
  float o=abs(abs(q.x)-(.25-.215*cos(6.2832*q.y)));
  d=min(d,o-.010-.013*(.5+.5*cos(q.y*75.4)));
  float s=1.-smoothstep(-.007,.007,d), tw=.5+.5*sin((p.x*(1.-2.*step(.5,s))+p.y)*6.2832*64.);
  c=vec3(mix(.60,.80,s))*(.93+.10*tw)*(.90+.18*fbm(p*3.,vec2(3.)));
  h=s*.005+tw*.0008; r=mix(.88,.55,s); m=0.;
}` })
material('furn/marble', { meters: 1.4, size: 0.5, bump: 0.1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float w=fbm(p*3.,vec2(3.)); float v=abs(fbm(p*4.+w*2.6,vec2(4.))-.5), u=abs(fbm(p*9.+w*3.,vec2(9.))-.5);
  c=mix(vec3(.80,.76,.70),vec3(.92,.89,.84),w); c=mix(vec3(.36,.33,.33),c,smoothstep(0.,.075,v)); c*=mix(.86,1.,smoothstep(0.,.05,u));
  h=0.; r=.16+.12*w; m=0.;
}` })
material('furn/leaf', { meters: 1, cutout: true, size: 0.5, rough: 0.6, bump: 0.3, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float x=abs(p.x-.5)*2., y=p.y, w=sin(clamp(y,0.,1.)*3.1416)*.5+.5-y*.42;
  float s=fract(y*13.-x*2.6), l=smoothstep(.02,.16,s)*smoothstep(1.,.62,s);
  float a=step(x,w)*step(.34+.5*x,l+step(x,.05)); m=max(a,step(x,.045));
  c=mix(vec3(.045,.105,.022),vec3(.15,.28,.06),l*(.5+.5*x)); c=mix(vec3(.16,.2,.06),c,smoothstep(.02,.07,x)); c*=.8+.4*y;
  h=l*.01; r=.5;
}` })
material('furn/gilt', { color: 0xf2cd80, rough: 0.34, metal: 0.25 })
material('dining/leather', { rough: 0.42 })
material('furn/silver', { color: 0xd9dde0, rough: 0.2, metal: 0.45 })
/** Soft contact shadows; alpha lives in the vertex colour (see finish). */
material('furn/shade', { kind: 'glass', color: 0x000000, rough: 1, opacity: 0.62 })

export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
/** Scale an sRGB colour. */
export const mul = (hex: number, f: number) => {
  const k = (s: number) => Math.min(255, Math.round(((hex >> s) & 255) * f))
  return (k(16) << 16) | (k(8) << 8) | k(0)
}
export const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
/** Outline of an arched opening, counter-clockwise from the lower left. */
export const arch = (w: number, y0: number, spring: number, rise: number, n: number): P2[] => {
  const p: P2[] = [[-w / 2, y0], [w / 2, y0]]
  for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI; p.push([(Math.cos(t) * w) / 2, spring + Math.sin(t) * rise]) }
  return p
}

/**
 * Sweep a profile along a path in the local XY plane, facing +z. Offsets grow to the left of the
 * path, i.e. inwards for counter-clockwise loops. Open paths make cornices and rails.
 */
export function mould(b: Builder, path: readonly P2[], prof: Prof, tint = 0xffffff, closed = true, cut = b.cutDefault * 1.3) {
  const pts: P2[] = [], L = path.length
  for (let i = 0; i < (closed ? L : L - 1); i++) {
    const a = path[i], c = path[(i + 1) % L], n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / cut))
    for (let k = 0; k < n; k++) pts.push([a[0] + ((c[0] - a[0]) * k) / n, a[1] + ((c[1] - a[1]) * k) / n])
  }
  if (!closed) pts.push(path[L - 1])
  const n = pts.length, e = closed ? n : n - 1, N: P2[] = [], M: P2[] = [], S: (P2 | null)[] = [], D = [0]
  for (let i = 0; i < e; i++) {
    const a = pts[i], c = pts[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
    N.push([-(c[1] - a[1]) / l, (c[0] - a[0]) / l]); D.push(D[i] + l)
  }
  for (let i = 0; i < n; i++) {
    const p = N[closed ? (i - 1 + e) % e : Math.max(0, i - 1)], q = N[Math.min(i, e - 1)], d = p[0] * q[0] + p[1] * q[1], k = 1 / Math.max(0.25, 1 + d)
    M.push([(p[0] + q[0]) * k, (p[1] + q[1]) * k])
    const l = Math.hypot(p[0] + q[0], p[1] + q[1]) || 1
    S.push(d > 0.7 ? [(p[0] + q[0]) / l, (p[1] + q[1]) / l] : null)
  }
  let across = 0
  b.begin(pts[0][0], pts[0][1], 0)
  for (let k = 0; k < prof.length - 1; k++) {
    const [o0, z0, s0] = prof[k], [o1, z1, s1] = prof[k + 1], l = Math.hypot(o1 - o0, z1 - z0) || 1, ni = -(z1 - z0) / l, nz = (o1 - o0) / l
    let first = -1
    for (const [o, z, s, w] of [[o0, z0, s0, across], [o1, z1, s1, across + l]]) {
      b.tint(mul(tint, s))
      for (let i = 0; i < e; i++) for (const j of [i, (i + 1) % n]) {
        const q = S[j] ?? N[i], v = b.v(pts[j][0] + M[j][0] * o, pts[j][1] + M[j][1] * o, z, q[0] * ni, q[1] * ni, nz, w, j === i ? D[i] : D[i + 1])
        if (first < 0) first = v
      }
    }
    for (let i = 0; i < e; i++) { const p = first + i * 2, q = p + e * 2; b.tri(p, p + 1, q + 1); b.tri(p, q + 1, q) }
    across += l
  }
  b.tint(tint)
}
/** Classic raised frame around a sunk field. */
export const frameProf = (b: Builder, w = 0.055, d = 0.02): Prof => b.q.tier === 2
  ? [[0, 0, 0.6], [w * 0.3, d, 1.12], [w * 0.7, d * 0.5, 0.92], [w, 0.001, 0.62]] : b.q.tier > 2
  ? [[0, 0, 0.6], [w * 0.12, d * 0.75, 1], [w * 0.38, d, 1.12], [w * 0.62, d * 0.55, 0.86], [w * 0.8, d * 0.5, 1.02], [w, 0.001, 0.62]]
  : [[0, 0, 0.66], [w * 0.3, d, 1.12], [w, 0.001, 0.68]]
export function panel(b: Builder, x0: number, x1: number, y0: number, y1: number, tint: number, w = 0.055, d = 0.02) {
  mould(b, rect(x0, x1, y0, y1), frameProf(b, w, d), tint)
}

/** Wall of width w and height h around an arched opening, without the reveal. Local XY, facing +z, centred on x = 0. */
export function archWall(b: Builder, w: number, h: number, ow: number, sill: number, spring: number, rise: number, n: number, z = 0) {
  const s = (w - ow) / 2
  if (s > 0.001) {
    b.face([-w / 2, 0, z], [s, 0, 0], [0, h, 0], undefined, false, -w / 2, 0)
    b.face([ow / 2, 0, z], [s, 0, 0], [0, h, 0], undefined, false, ow / 2, 0)
  }
  if (sill > 0) b.face([-ow / 2, 0, z], [ow, 0, 0], [0, sill, 0])
  b.begin(0, h, z)
  let p = -1
  for (let i = 0; i <= n; i++) {
    const t = Math.PI - (i / n) * Math.PI, x = (Math.cos(t) * ow) / 2, y = spring + Math.sin(t) * rise
    const q = b.v(x, y, z, 0, 0, 1, x, y); b.v(x, h, z, 0, 0, 1, x, h)
    if (p >= 0) { b.tri(p, q, q + 1); b.tri(p, q + 1, p + 1) }
    p = q
  }
}
/** Superelliptic loft from bottom to top: rows are [inset scale, y]. e = 2 round, higher = squarer. */
export function loft(b: Builder, hx: number, hz: number, rows: readonly (readonly [number, number])[], n: number, e = 2, wave?: (t: number, j: number) => number) {
  const g = rows.map(([s, y], j) => Array.from({ length: n + 1 }, (_, i): P3 => {
    const u = (i / n) * Math.PI * 2, t = e > 4 ? u + 0.15 * Math.sin(4 * u) : u, c = Math.cos(t), q = Math.sin(t), k = s * (Math.abs(c) ** e + Math.abs(q) ** e) ** (-1 / e) + (wave && i < n ? wave(t, j) : wave ? wave(0, j) : 0)
    return [c * k * hx, y, q * k * hz]
  }))
  // Straight weave: planar texture coordinates instead of the wrapped ones.
  const o = b.begin(0, rows[0][1], 0), f = o.n, m = b.mats.meters(o.mat)
  b.sheet(g, true)
  g.flat().forEach((p, i) => { o.uv[(f + i) * 2] = p[2] / m; o.uv[(f + i) * 2 + 1] = (p[0] + p[1]) / m })
}
/** Dark blur on the floor under furniture: half sizes rx, rz. */
export function contact(b: Builder, x: number, z: number, rx: number, rz: number, a = 1, y = 0.006, e = 3) {
  const n = b.q.tier && rx * rz > 0.12 ? 16 : 8
  b.use('furn/shade', 0xffffff)
  b.begin(x, y, z)
  const ring = (k: number, s: number) => { b.tint(mul(0xffffff, s)); let f = -1; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), r = k * (Math.abs(c) ** e + Math.abs(q) ** e) ** (-1 / e), v = b.v(x + c * r * rx, y, z + q * r * rz, 0, 1, 0, 0, 0); if (f < 0) f = v } return f }
  b.tint(mul(0xffffff, a ** 0.45)); const c = b.v(x, y, z, 0, 1, 0, 0, 0), i0 = ring(0.72, a ** 0.45 * 0.86), i1 = ring(1.22, 0)
  for (let i = 0; i < n; i++) { b.tri(c, i0 + i + 1, i0 + i); b.tri(i0 + i, i0 + i + 1, i1 + i + 1); b.tri(i0 + i, i1 + i + 1, i1 + i) }
}

export interface Shade { ao: number; sky: number }
/** Last pass over the finished room: ambient occlusion, daylight share and shadow alpha per vertex. */
export function* finish(b: Builder, fn: (x: number, y: number, z: number, nx: number, ny: number, nz: number, out: Shade) => void): Generator<void> {
  type Raw = { mat: string; n: number; pos: Float32Array; nor: Int8Array; col: Uint8Array; sky: Uint8Array }
  const o: Shade = { ao: 1, sky: 0 }
  for (const k of (b as unknown as { buckets: Map<string, Raw> }).buckets.values()) {
    if (k.mat === 'furn/shade') { for (let i = 0; i < k.n * 4; i += 4) { k.col[i + 3] = k.col[i]; k.col[i] = k.col[i + 1] = k.col[i + 2] = 0 } continue }
    const kind = b.mats.recipe(k.mat).kind
    if (kind === 'glow' || kind === 'lit') continue
    for (let i = 0; i < k.n; i++) {
      if (i % 4096 === 4095) yield
      fn(k.pos[i * 3], k.pos[i * 3 + 1], k.pos[i * 3 + 2], k.nor[i * 4] / 127, k.nor[i * 4 + 1] / 127, k.nor[i * 4 + 2] / 127, o)
      for (let c = 0; c < 3; c++) k.col[i * 4 + c] *= o.ao
      k.sky[i] = o.sky * 255
    }
    yield
  }
}

/** Tapering scroll through points in the XY plane, for rococo carving. */
function scroll(b: Builder, cx: number, cy: number, r: number, a0: number, turns: number, tail: readonly P2[], w: number, z: number, fine = false) {
  const n = b.q.tier ? Math.min(fine ? 11 : 8, b.seg(fine ? 10 : 7, 6)) : 4, p: P3[] = []
  for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + t * turns * Math.PI * 2, k = r * (0.22 + 0.78 * t); p.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k, z + w * (1 - t) * 0.6]) }
  for (const q of tail) p.push([q[0], q[1], z])
  b.tube(p, t => w * (0.55 + 0.75 * Math.sin(Math.min(1, t * 1.15) * Math.PI)) * (1 - t * 0.35), fine && b.q.tier ? 5 : b.q.tier > 2 ? 4 : 3)
}
/** Rocaille crest, about 0.62 wide and 0.3 tall, centred at the origin on the wall plane. */
export function crest(b: Builder, rich = true) {
  for (const s of [1, -1]) b.at(0, 0, 0, () => {
    scroll(b, 0.13, 0.05, 0.055, 1.2, -1.15, [[0.17, -0.045], [0.23, -0.05], [0.3, 0.0]], 0.011, 0.01, true)
    if (b.q.tier && rich) { scroll(b, 0.235, 0.0, 0.032, 3.6, 1.1, [[0.29, 0.05], [0.33, 0.02]], 0.007, 0.01); scroll(b, 0.07, 0.15, 0.028, 0.4, 1.2, [[0.05, 0.1], [0.03, 0.03]], 0.007, 0.012) }
  }, 0, 0, 0, [s, 1, 1])
  // Shell
  const k = b.q.tier ? 7 : 3
  for (let i = 0; i < k; i++) { const a = (i / (k - 1) - 0.5) * 2, l = 0.12 - 0.035 * a * a; b.tube([[0, -0.03, 0.01], [Math.sin(a) * l * 0.6, -0.03 + Math.cos(a) * l * 0.65, 0.026], [Math.sin(a) * l, -0.03 + Math.cos(a) * l, 0.008]], t => 0.004 + 0.011 * Math.sin(t * 2.6), b.q.tier > 1 ? 4 : 3) }
}

// ---- seats and tables: origin on the floor, sitter looks along +x -------------------------------
const leg = (b: Builder, x: number, z: number, h: number, out: number) => {
  if (b.q.tier < 1) { b.block(x, 0, z, 0.045, h, 0.045, { skip: 'yY', cut: 9 }); return }
  const sx = Math.sign(x) * out, sz = Math.sign(z) * out
  b.tube([[x, h, z], [x + sx * 0.9, h * 0.72, z + sz * 0.9], [x + sx * 0.35, h * 0.3, z + sz * 0.35], [x + sx * 0.5, 0.03, z + sz * 0.5], [x + sx * 1.1, 0.008, z + sz * 1.1]], t => 0.031 - 0.018 * Math.sin(t * 2.5), b.seg(6, 4))
}
/** Louis XV bergère or canapé of the given inner width. */
export function bergere(b: Builder, w: number, fabric: number, wood = 0xffffff, gilt = true) {
  const t = b.q.tier, hw = w / 2, n = [8, 12, 18, 26][t], e = w > 1 ? 5 : 2.6
  // Plan curve from the front of one arm around the back to the other.
  const arm = 0.2
  const plan = (u: number, o: number): P2 => {
    if (u < arm || u > 1 - arm) return [0.2 - 0.3 * (Math.min(u, 1 - u) / arm), (u < 0.5 ? 1 : -1) * (hw + o)]
    const a = Math.PI * (0.5 + (u - arm) / (1 - 2 * arm)), c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e)
    return [Math.min(0, c * k) * (0.2 + o) - 0.1, s * k * (hw + o)]
  }
  const top = (u: number) => { const k = Math.min(1, Math.max(0, (0.5 - Math.abs(u - 0.5) - 0.12) / 0.22)); return 0.62 + (0.36 + 0.04 * Math.sin(u * Math.PI)) * k * k * (3 - 2 * k) }
  const U = Array.from({ length: n + 1 }, (_, i) => i / n)
  const prof: [number, number][] = t ? [[0.06, 0], [0.075, 0.6], [0.06, 0.97], [0.03, 1], [-0.005, 0.95], [-0.02, 0.5], [0, 0]] : [[0.06, 0], [0.06, 1], [-0.01, 0.97], [-0.01, 0]]
  b.use('furn/damask', fabric)
  b.sheet(prof.map(([o, h]) => U.map((u): P3 => { const p = plan(u, o); return [p[0], 0.27 + (top(u) - 0.27) * h, p[1]] })), true)
  // Seat cushion with a soft crown.
  const k = t ? 1 : 0, cr: [number, number][] = k ? [[0.97, 0.3], [1, 0.36], [0.985, 0.425], [0.9, 0.455], [0.5, 0.475], [0.001, 0.48]] : [[1, 0.3], [0.97, 0.45], [0.001, 0.475]]
  const m = w > 1.5 ? 3 : w > 1 ? 2 : 1
  for (let i = 0; i < m; i++) b.at(0.02, 0, (i - (m - 1) / 2) * (w / m), () => loft(b, 0.3, w / m / 2 - 0.004, cr, [8, 12, 18, 24][t], 6))
  b.use(gilt ? 'furn/gilt' : 'furn/oak', wood)
  b.block(0.005, 0.235, 0, 0.62, 0.075, w + 0.1, { skip: 'Y', cut: 1 })
  if (t) b.tube(U.map((u): P3 => { const p = plan(u, 0.03); return [p[0], top(u) + 0.008, p[1]] }), 0.018, b.seg(6, 4))
  for (const s of [1, -1]) {
    leg(b, 0.28, s * (hw + 0.01), 0.25, 0.035); leg(b, -0.28, s * (hw - 0.03), 0.25, 0.02)
    if (t) { b.ball(0.16, 0.62, s * (hw + 0.03), 0.032, b.seg(8, 5)); b.tube([[0.16, 0.61, s * (hw + 0.03)], [0.23, 0.5, s * (hw + 0.035)], [0.2, 0.38, s * (hw + 0.03)], [0.27, 0.27, s * (hw + 0.01)]], 0.017, b.seg(6, 4)) }
  }
  contact(b, 0, 0, 0.4, hw + 0.12)
}
/** Light open-back chair for desks and small tables. */
export function sideChair(b: Builder, fabric: number) {
  const t = b.q.tier
  b.use('furn/damask', fabric)
  loft(b, 0.22, 0.225, t ? [[0.98, 0.42], [1, 0.45], [0.9, 0.485], [0.5, 0.5], [0.001, 0.502]] : [[1, 0.42], [0.9, 0.485], [0.001, 0.5]], [8, 12, 16, 22][t], 5)
  b.at(-0.235, 0.74, 0, () => loft(b, 0.165, 0.15, t ? [[0.9, -0.012], [1, 0], [0.85, 0.022], [0.001, 0.03]] : [[1, -0.01], [0.85, 0.02], [0.001, 0.025]], [8, 12, 18, 24][t]), 0, 0, -Math.PI / 2 - 0.12)
  b.use('furn/oak', 0xfff0dc)
  b.block(0, 0.385, 0, 0.45, 0.05, 0.46, { skip: 'Y', cut: 1 })
  const n = t ? b.seg(20, 12) : 8
  b.at(-0.235, 0.74, 0, () => b.tube(Array.from({ length: n }, (_, i): P3 => { const a = (i / n) * Math.PI * 2; return [0, Math.cos(a) * 0.185, Math.sin(a) * 0.17] }), 0.017, t ? 5 : 3, true), 0, 0, 0.12)
  for (const s of [1, -1]) { leg(b, 0.19, s * 0.19, 0.4, 0.03); leg(b, -0.19, s * 0.18, 0.4, 0.02); b.rod([-0.2, 0.42, s * 0.1], [-0.215, 0.58, s * 0.09], 0.014, t ? 5 : 3) }
  contact(b, 0, 0, 0.27, 0.27, 0.85)
}
/** Round table with a central or cabriole support. */
export function roundTable(b: Builder, r: number, h: number, stone = false) {
  const t = b.q.tier, n = [12, 18, 28, 40][t]
  b.use(stone ? 'furn/marble' : 'furn/oak', stone ? 0xf6ece4 : 0xf4dcc0)
  b.lathe([[r - 0.02, h - 0.035], [r, h - 0.018], [r - 0.008, h]], n).disc(0, h, 0, r - 0.008, n)
  b.use('furn/gilt').lathe([[r - 0.05, h - 0.085], [r - 0.05, h - 0.03]], n)
  b.use('furn/oak', 0xf0d2ae)
  if (t) b.lathe([[0.05, 0.2], [0.075, 0.26], [0.03, 0.34], [0.045, 0.5], [0.028, h - 0.12], [0.1, h - 0.05]], b.seg(12, 8)); else b.block(0, 0.1, 0, 0.09, h - 0.15, 0.09, { skip: 'yY' })
  for (let i = 0; i < 3; i++) b.at(0, 0, 0, () => b.tube([[0.02, 0.27, 0], [r * 0.35, 0.24, 0], [r * 0.55, 0.07, 0], [r * 0.72, 0.02, 0]], u => 0.032 - 0.014 * u, t ? b.seg(6, 5) : 4), i * 2.094 + 0.4)
  contact(b, 0, 0, r * 0.95, r * 0.95, 0.75, 0.005, 2)
}
/** Self-lit surface of revolution with a brightness per row: [radius, y, shade]. */
export function glow(b: Builder, rows: readonly (readonly [number, number, number])[], tint: number, n: number) {
  b.begin()
  let f = -1
  for (const [r, y, s] of rows) { b.tint(mul(tint, s)); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, v = b.v(Math.cos(a) * r, y, Math.sin(a) * r, 0, 1, 0, 0, 0); if (f < 0) f = v } }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const p = f + j * (n + 1) + i, q = p + n + 1; b.tri(p, q, q + 1); b.tri(p, q + 1, p + 1) }
}
/** Lamp with a pleated silk shade; add b.lamp() yourself for its pool of light. */
export function tableLamp(b: Builder, y: number, shade: number, s = 1, base = 'furn/gilt') {
  const t = b.q.tier, n = [7, 12, 18, 26][t]
  b.at(0, y, 0, () => {
    b.use(base)
    b.lathe(t ? [[0.075, 0], [0.078, 0.012], [0.03, 0.03], [0.018, 0.06], [0.034, 0.1], [0.024, 0.15], [0.01, 0.17], [0.01, 0.26]] : [[0.07, 0], [0.02, 0.04], [0.03, 0.1], [0.01, 0.2]], t ? b.seg(12, 7) : 5)
    b.use('window'); glow(b, !t ? [[0.138, 0.212, 0.85], [0.12, 0.275, 1.12], [0.079, 0.37, 0.7]] : [[0.138, 0.212, 0.5], [0.138, 0.226, 0.55], [0.134, 0.227, 0.92], [0.12, 0.275, 1.12], [0.088, 0.345, 0.82], [0.078, 0.36, 0.7], [0.079, 0.361, 0.5], [0.079, 0.374, 0.5]], shade, n)
    b.use('lamp', 0xffe2b8).disc(0, 0.355, 0, 0.075, n).disc(0, 0.235, 0, 0.128, n, false)
  }, 0, 0, 0, s)
}
/** Loose bouquet, about 0.3 m across. */
export function bouquet(b: Builder, y: number, hues: readonly number[], s = 1, seed = 1, rich = false) {
  const t = b.q.tier, n = rich ? [7, 14, 22, 32][t] : [4, 7, 9, 13][t]
  b.at(0, y, 0, () => {
    b.use('matte')
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + seed, k = Math.sqrt((i + 0.5) / n), r = k * 0.13, h = 0.1 + 0.1 * (1 - k * k) + hash(i + seed) * 0.03, c = mul(hues[i % hues.length], 0.8 + 0.3 * hash(i * 3 + seed)), z = rich ? 1 : 1.25
      b.tint(c).at(Math.cos(a) * r, h, Math.sin(a) * r, () => {
        if (!t) b.lathe([[0.012, -0.03], [0.045, 0.008], [0.001, 0.022]], 4)
        else if (!rich) { b.lathe([[0.01, -0.022], [0.034, 0.008], [0.012, 0.006]], 6); b.tint(mul(c, 0.7)).lathe([[0.017, 0.004], [0.001, 0.024]], 4) }
        else { b.lathe([[0.006, -0.02], [0.026, -0.006], [0.036, 0.012], [0.03, 0.02], [0.018, 0.008]], 7); b.tint(mul(c, 0.62)).lathe([[0.016, 0.002], [0.017, 0.022], [0.003, 0.026]], 6) }
      }, a, 0, -k * 0.9, z)
    }
    b.tint(0x5a7c46)
    const l = t && rich ? 10 : t ? 5 : 3
    for (let i = 0; i < l; i++) b.at(0, 0.06, 0, () => b.tube([[0.02, -0.04, 0], [0.09, 0.03, 0], [0.17, 0.02 + 0.05 * hash(i), 0]], u => 0.004 + 0.018 * Math.sin(u * 2.9), 3), (i * 6.283) / l + seed)
  }, 0, 0, 0, s)
}
/** Kentia palm in a brass or porcelain jardinière. */
export function palm(b: Builder, h: number, seed: number, pot = 'furn/gilt', tint = 0xffffff) {
  const t = b.q.tier, n = [9, 12, 15, 19][t], m = [3, 5, 7, 9][t]
  b.use(pot, tint).lathe([[0.13, 0], [0.15, 0.02], [0.12, 0.05], [0.2, 0.2], [0.215, 0.32], [0.19, 0.4], [0.205, 0.43], [0.18, 0.42]], t ? b.seg(20, 10) : 8)
  b.use('matte', 0x2c2118).disc(0, 0.4, 0, 0.185, 10)
  b.use('furn/leaf')
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, k = i / n, l = h * (0.62 + 0.3 * hash(i + seed * 7)), up = 1.35 - k * 0.75, w = 0.2 + 0.07 * hash(i + seed)
    b.tint(mul(0xffffff, 0.78 + 0.22 * hash(i * 5 + seed)))
    b.at(0, 0.4, 0, () => {
      let x = 0.03, y = 0, g = up, first = -1
      for (let j = 0; j <= m; j++) {
        const u = j / m, nx = -Math.sin(g), ny = Math.cos(g)
        for (const q of [-1, 0, 1]) { const v = b.v(x + (q ? nx * -0.05 : 0), y + (q ? ny * -0.05 : 0), q * w * (0.5 + u * 0.8), nx, ny, q * 0.35, 0.5 + q * 0.5, 0.02 + u * 0.96); if (first < 0) first = v }
        if (j < m) for (const q of [0, 1]) { const p = first + j * 3 + q; b.tri(p, p + 1, p + 4); b.tri(p, p + 4, p + 3) }
        x += (Math.cos(g) * l) / m; y += (Math.sin(g) * l) / m; g -= (1.15 + 1.1 * k) / m * (0.6 + u)
      }
    }, a)
  }
  contact(b, 0, 0, 0.26, 0.26, 0.95, 0.006, 2)
}
/** Shaded electric candles on a gilt bracket, projecting along +z. */
export function sconce(b: Builder, shade: number, arms = 2) {
  const t = b.q.tier
  b.use('furn/gilt')
  b.at(0, 0, 0.012, () => b.ball(0, 0, 0, 0.05, t ? b.seg(12, 8) : 6, 2.1), 0, 0, 0, [1, 1, 0.4])
  for (let i = 0; i < arms; i++) {
    const s = arms === 1 ? 0 : i * 2 - 1, x = s * 0.12, z = arms === 1 ? 0.15 : 0.11
    b.use('furn/gilt').tube([[0, -0.03, 0.02], [x * 0.5, -0.09, z * 0.7], [x, -0.05, z], [x, 0.0, z]], 0.009, t ? b.seg(6, 4) : 3)
    if (t) b.at(x, 0, z, () => b.lathe([[0.008, -0.01], [0.03, 0.004], [0.012, 0.012], [0.011, 0.06]], 8))
    b.use('window').at(x, 0.05, z, () => glow(b, [[0.062, 0, 0.75], [0.052, 0.035, 1.1], [0.035, 0.095, 0.7]], shade, t ? b.seg(14, 8) : 6))
    b.use('lamp', 0xffe0b0).disc(x, 0.14, z, 0.034, 6).disc(x, 0.056, z, 0.058, 6, false)
  }
}

// ---- dining -------------------------------------------------------------------------------------
/** Oak armchair with leather pads; sitter looks along +x. */
export function diningChair(b: Builder, leather: number) {
  const t = b.q.tier, O = 0xd2c0a4
  b.use('dining/leather', leather)
  if (!t) b.box(-0.2, 0.22, 0.41, 0.48, -0.22, 0.22, { skip: 'yx', cut: 1 }).at(-0.215, 0.58, 0, () => b.box(-0.025, 0.02, 0, 0.36, -0.185, 0.185, { skip: 'yYzZ', cut: 1 }), 0, 0, 0.13)
  else {
    const n = t > 2 ? 16 : 8
    loft(b, 0.215, 0.225, t > 1 ? [[1, 0.42], [0.98, 0.468], [0.8, 0.488], [0.001, 0.494]] : [[1, 0.42], [0.95, 0.475], [0.001, 0.49]], n, 7)
    b.at(-0.245, 0.77, 0, () => { loft(b, 0.175, 0.19, [[1, 0], [0.9, 0.026], [0.001, 0.034]], n, 9); b.at(0, 0, 0, () => loft(b, 0.175, 0.19, [[1, 0], [0.001, 0.014]], n, 9), 0, Math.PI) }, 0, 0, -Math.PI / 2 + 0.13)
  }
  b.use('furn/oak', O)
  const S = { skip: 'yY', cut: 2 }
  for (const s of [1, -1]) {
    if (t) {
      const n = [0, 4, 5, 7][t]
      b.at(0.2, 0, s * 0.215, () => {
        b.lathe(t > 2 ? [[0.016, 0], [0.024, 0.02], [0.018, 0.05], [0.026, 0.1], [0.016, 0.14], [0.027, 0.27], [0.016, 0.31], [0.024, 0.34]] : [[0.022, 0], [0.016, 0.06], [0.027, 0.11], [0.018, 0.16], [0.028, 0.34]], n)
        b.block(0, 0.33, 0, 0.05, 0.1, 0.05, S)
        b.lathe(t > 2 ? [[0.02, 0.43], [0.014, 0.47], [0.022, 0.55], [0.014, 0.65]] : [[0.018, 0.43], [0.022, 0.54], [0.014, 0.65]], n)
      })
      b.tube(t > 2 ? [[-0.265, 0.7, s * 0.215], [-0.05, 0.685, s * 0.23], [0.15, 0.67, s * 0.225], [0.23, 0.655, s * 0.225], [0.235, 0.635, s * 0.225]] : [[-0.265, 0.7, s * 0.215], [0, 0.682, s * 0.23], [0.24, 0.655, s * 0.225]], 0.02, t > 2 ? 6 : 4)
      if (t > 1) b.box(-0.2, 0.2, 0.09, 0.12, s * 0.215 - 0.012, s * 0.215 + 0.012, { skip: 'xXy', cut: 2 })
    } else b.block(0.2, 0, s * 0.21, 0.045, 0.42, 0.045, { skip: 'yYx', cut: 2 })
    const inner = s > 0 ? 'z' : 'Z'
    b.at(-0.2, 0, s * 0.205, () => b.box(-0.022, 0.022, 0, 0.45, -0.022, 0.022, { skip: 'yYX', cut: 2 }))
    b.at(-0.2, 0.42, s * 0.205, () => b.box(-0.02, 0.02, 0, 0.6, -0.02, 0.02, { skip: 'yY' + (t ? '' : inner), cut: 2 }), 0, 0, 0.13)
  }
  b.box(-0.21, 0.22, 0.36, 0.42, -0.225, 0.225, { skip: 'yY', cut: 2 })
  b.at(-0.2, 0.42, 0, () => {
    // Arched crest rail
    if (t < 2) b.box(-0.024, 0.024, 0.53, 0.62, -0.225, 0.225, { skip: 'zZy', cut: 2 })
    else {
      const m = t > 2 ? 8 : 5, p: P2[] = [[0.225, 0.53], [0.225, 0.6]]
      for (let i = 1; i < m; i++) { const u = i / m; p.push([0.225 - 0.45 * u, 0.605 + 0.055 * Math.sin(u * Math.PI) ** 0.7]) }
      p.push([-0.225, 0.6], [-0.225, 0.53])
      b.at(0, 0, 0, () => b.prism(p, 0.044, -0.022), HALF)
    }
  }, 0, 0, 0.13)
  if (t) b.box(-0.012, 0.012, 0.09, 0.12, -0.21, 0.21, { skip: 'zZy', cut: 2 })
  if (t > 1) contact(b, 0, 0, 0.25, 0.25, 0.6)
}
const HALF = Math.PI / 2
/** White linen to y = drop over a table of half size hx, hz; e = 2 round, 9 rectangular. */
export function cloth(b: Builder, hx: number, hz: number, e: number, h = 0.75, drop = 0.24) {
  const t = b.q.tier, n = [16, 24, 40, 56][t], f = e > 4 ? 4 : 1
  b.use('matte', 0xf6f0e4)
  const w = t ? (a: number, j: number) => (j > 2 ? 0 : [0.03, 0.02, 0.006][j] * Math.sin(a * (e > 4 ? 14 : 11) + 1.2 * Math.sin(a * f))) : undefined
  loft(b, hx, hz, t ? [[1.05, drop], [1.03, h - 0.26], [1.008, h - 0.05], [1, h - 0.012], [0.985, h], [0.6, h + 0.001], [0.001, h + 0.001]] : [[1.06, drop], [1, h - 0.01], [0.98, h], [0.001, h]], n, e, w)
  contact(b, 0, 0, hx * 0.98 + (t > 1 ? 0 : 0.18), hz * 0.98 + (t > 1 ? 0 : 0.18), 0.95, 0.007, e > 4 ? 6 : 2)
}
/** One cover seen from the sitter: table edge at the origin, table centre towards +x. y is the table top. */
export function cover(b: Builder, y: number) {
  const t = b.q.tier, n = [6, 9, 11, 16][t]
  b.at(0, y, 0, () => {
    b.use('gloss', 0xf4f0e6)
    if (t) b.at(0.19, 0, 0, () => b.lathe([[0.13, 0.017], [0.085, 0.007], [0.001, 0.006]], n)); else b.disc(0.19, 0.008, 0, 0.125, n)
    if (t > 1) b.tint(0x2f4a7a).at(0.19, 0.0008, 0, () => b.lathe([[0.121, 0.015], [0.111, 0.0125]], n))
    if (t > 2) b.tint(0xf4f0e6).at(0.3, 0, -0.2, () => b.lathe([[0.07, 0.01], [0.04, 0.005], [0.001, 0.005]], 14))
    b.use('matte', 0xfffaf0).at(0.19, 0.006, 0, () => b.lathe(t ? [[0.05, 0], [0.034, 0.06], [0.001, 0.13]] : [[0.048, 0], [0.001, 0.13]], t > 1 ? 6 : 4))
    b.use('furn/silver')
    for (const z of t ? [-0.155, -0.18, 0.155, 0.18] : [-0.165, 0.165]) b.box(0.08, 0.27 - Math.abs(z) * 0.2, 0.002, 0.005, z - 0.006, z + 0.006, { skip: t > 2 ? 'y' : 'yxXzZ', cut: 2 })
    const wine = (x: number, z: number, s: number) => b.at(x, 0, z, () => { b.use('glass'); b.lathe(t > 2 ? [[0.03, 0.001], [0.004, 0.008], [0.004, 0.07], [0.022, 0.085], [0.034, 0.115], [0.03, 0.155]] : t ? [[0.028, 0.001], [0.004, 0.012], [0.005, 0.07], [0.033, 0.11], [0.029, 0.155]] : [], [0, 5, 6, 8][t]) }, 0, 0, 0, s)
    if (t) wine(0.34, 0.13, 1.1); if (t > 1) wine(0.3, 0.205, 0.85)
    if (t > 1) b.use('gloss', 0x6a1220).at(0.34, 0.1, 0.13, () => b.lathe([[0.012, -0.01], [0.032, 0.022], [0.001, 0.022]], t > 2 ? 10 : 5))
  })
}
