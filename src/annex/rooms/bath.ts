/** Turkish bath on F deck: Moorish cooling room, treatment rooms, temperate, hot and steam room. */
import * as T from 'three'
import { material, type Builder } from '../../core/kit.ts'
import { contact, hash, mould, mul, rect, type P3 } from '../../world/furniture.ts'
import './pool.ts'
import { exit, station, type Plan } from '../room.ts'
import * as P from '../props.ts'
import { by, door, HP, line, Papers, PI, notice, plate, settle, SKY } from '../salon.ts'

/** Wall tiles after Ottoman patterns: eight-pointed stars in lapis and turquoise with white leaves. */
material('bath/tile', { meters: 0.64, bump: 0.5, glsl: /* glsl */ `
float st(vec2 q,float r){ vec2 a=abs(q); return min(max(a.x,a.y)-r,(a.x+a.y)*.7071-r); }
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 g=p*2., i=mod(floor(g),2.), f=fract(g)-.5, k=fract(g+.5)-.5; float n=fbm(p*14.,vec2(14.)), a=atan(f.y,f.x), l=length(f), s=st(f,.33), v=st(k,.13);
  c=mix(vec3(.05,.30,.30),vec3(.08,.42,.38),n); c=mix(c,vec3(.03,.10,.26),1.-smoothstep(0.,.008,s)); c=mix(c,vec3(.72,.78,.70),1.-smoothstep(.003,.011,abs(s)));
  float pet=l-.21-.055*cos(a*8.); c=mix(c,vec3(.10,.48,.46),1.-smoothstep(0.,.01,pet)); c=mix(c,vec3(.74,.78,.68),1.-smoothstep(0.,.01,l-.12-.035*cos(a*8.+3.1416))); c=mix(c,vec3(.55,.20,.10),1.-smoothstep(0.,.008,l-.055));
  c=mix(c,vec3(.72,.52,.20),1.-smoothstep(0.,.008,v)); c=mix(c,vec3(.03,.12,.28),1.-smoothstep(0.,.008,length(k)-.07));
  vec2 j=min(fract(g),1.-fract(g)); float e=smoothstep(.006,.02,min(j.x,j.y)); c*=mix(.45,1.,e)*(.88+.24*hash(i+3.)*.5+.08*n); h=e*.002; r=mix(.8,.13,e); m=0.; }` })
/** Carved and gilded frieze: interlaced arcades on dark ground. */
material('bath/frieze', { meters: 0.5, bump: 1, metal: 0.4, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ vec2 g=p*2., f=fract(g)-.5, k=fract(g+vec2(.5,0.))-.5; float d=min(abs(length(f*vec2(1.,.9))-.36),abs(length(k*vec2(1.,.9))-.36)); vec2 a=abs(f); d=min(d,abs(a.x+a.y-.42)); d=min(d,length(f)-.07); float s=1.-smoothstep(.022,.04,d), n=fbm(p*20.,vec2(20.));
  c=mix(vec3(.20,.045,.035),vec3(.72,.49,.18)*(.8+.3*n),s); h=s*.007; r=mix(.7,.34,s); m=.6*s; }` })
/** Encaustic floor in blue, white and sand. */
material('bath/floor', { meters: 1, bump: 0.25, glsl: /* glsl */ `
float st(vec2 q,float r){ vec2 a=abs(q); return min(max(a.x,a.y)-r,(a.x+a.y)*.7071-r); }
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ vec2 g=p*2., f=fract(g)-.5, k=fract(g+.5)-.5; float n=fbm(p*22.,vec2(22.)), s=st(f,.27), v=st(k,.27);
  c=vec3(.58,.50,.36); c=mix(c,vec3(.06,.17,.34),1.-smoothstep(0.,.007,s)); c=mix(c,vec3(.10,.34,.36),1.-smoothstep(0.,.007,v)); c=mix(c,vec3(.72,.70,.60),1.-smoothstep(.006,.013,min(abs(s+.035),abs(v+.035)))); c=mix(c,vec3(.66,.42,.18),1.-smoothstep(0.,.007,min(length(f),length(k))-.08));
  float e=smoothstep(0.,.008,min(abs(s),abs(v))); c*=mix(.5,1.,e)*(.84+.3*n); h=e*.001; r=.24+.25*n; m=0.; }` })
/** Turned lattice of a Cairo bay window, pierced. */
material('bath/lattice', { meters: 0.32, cutout: true, double: true, bump: 1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ vec2 g=p*8., f=fract(g)-.5, k=fract(g*.5)-.5; float d=min(length(f)-.26,min(abs(f.x),abs(f.y))-.07); d=min(d,abs(abs(k.x)+abs(k.y)-.5)*1.4-.05); c=vec3(.34,.17,.08)*(1.+.9*smoothstep(0.,.25,-d)); h=.004*smoothstep(0.,.2,-d); r=.45; m=clamp(.5-d*8.,0.,1.); }` })
/** Deep red ceiling with gilt stars. */
material('bath/ceiling', { meters: 0.8, bump: 0.6, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ vec2 g=p*2., f=fract(g)-.5, a=abs(f); float n=fbm(p*12.,vec2(12.)), t=atan(f.y,f.x), l=length(f), s=1.-smoothstep(0.,.012,l-.10-.05*cos(t*8.)), e=1.-smoothstep(.012,.022,abs(a.x+a.y-.46)); c=vec3(.42,.075,.055)*(.8+.35*n); c=mix(c,vec3(.70,.48,.19),max(s,e*.8)); h=max(s,e)*.004; r=mix(.55,.35,s); m=.3*s; }` })

const X = 11.58, Z = 6.1, H = 2.74, size: Plan['size'] = [-X, X, H, -Z, Z]
/** Half width of the corridor; cooling room from CX on; temperate room between TX0 and TX1. */
const C = 1.09, CX = 1.52, TX0 = -7.08, TX1 = -2.08, RZ = -2.87, TH = 0.05, TEAK = 0x9a6a46, BRONZE = 0xb98a50, JADE = 0x3f9088, LAPIS = 0x24567c
type Fin = 'moor' | 'plain' | 'none'
/** Opening: middle, half width, height; pointed horseshoe arch if `arch`. */
interface Hole { c: number; w: number; h?: number; arch?: boolean }

function finish2(b: Builder, kind: Fin, a: number, e: number, holes: readonly Hole[]) {
  if (kind === 'none') return
  const t = b.q.tier, hs = [...holes].sort((p, q) => p.c - q.c), lay = kind === 'moor'
    ? [[0, 0.16, 'furn/oak', mul(TEAK, 0.7)], [0.16, 1.9, 'bath/tile', 0xffffff], [1.9, 2.3, 'bath/frieze', 0xffffff], [2.3, H, 'matte', 0x7a2c22]] as const
    : [[0, 0.15, 'pool/wall', LAPIS], [0.15, 1.35, 'pool/wall', 0xffffff], [1.35, 1.65, 'pool/wall', JADE], [1.65, H, 'salon/white', 0xf6f4ea]] as const
  const part = (x0: number, x1: number, lo: number) => {
    if (x1 - x0 < 0.01) return
    for (const [y0, y1, m, k] of lay) if (y1 > lo + 0.01) b.use(m, k).face([x0, Math.max(lo, y0), 0], [x1 - x0, 0, 0], [0, y1 - Math.max(lo, y0), 0], undefined, false, x0, Math.max(lo, y0))
    if (kind === 'moor') {
      if (lo < 1) {
        const n = Math.max(1, Math.round((x1 - x0) / 1.25)); b.use('furn/oak', TEAK)
        for (let i = 0; i <= n; i++) { const x = Math.min(x1 - 0.045, Math.max(x0 + 0.045, x0 + ((x1 - x0) * i) / n)); b.box(x - 0.045, x + 0.045, 0, 1.9, 0, 0.035, { skip: 'zyY', turn: true }) }
        if (t > 1) for (let i = 0; i < n; i++) { const u = x0 + ((x1 - x0) * (i + 0.5)) / n, q = (x1 - x0) / n / 2 - 0.045; if (q > 0.15) { b.use('furn/gilt'); mould(b, rect(u - q, u + q, 0.2, 1.84), [[0, 0, 0.6], [0.008, 0.016, 1.1], [0.02, 0.002, 0.7]], 0xffffff) } }
        b.use('furn/oak'); line(b, x0, x1, 0, [[0, 0.04, 0.6], [0.14, 0.04, 1], [0.18, 0, 0.7]], mul(TEAK, 0.85)); line(b, x0, x1, 1.86, [[0, 0, 0.6], [0.02, 0.05, 1.05], [0.07, 0.055, 1], [0.09, 0, 0.7]], TEAK)
      }
      b.use('furn/gilt'); line(b, x0, x1, Math.max(lo, 2.28), [[0, 0, 0.6], [0.015, 0.035, 1.05], [0.045, 0.03, 0.9], [0.06, 0, 0.7]], 0xffffff)
    } else if (lo < 1.6) b.use('gloss', 0x1c4650).box(x0, x1, 1.64, 1.67, 0, 0.018, { skip: 'zxX' })
  }
  let x = a
  for (const g of hs) { part(x, g.c - g.w, 0); part(g.c - g.w, g.c + g.w, g.h ?? 2.1); x = g.c + g.w }
  part(x, e, 0)
}
/** Spandrels, soffit and gilt rim of a horseshoe arch in a hole; frame of the wall's middle, both faces at ±TH. */
function horseshoe(b: Builder, g: Hole) {
  const n = by(b, 8, 14, 22, 32), w = g.w, h = g.h ?? 2.1, neck = w - 0.13, r = w - 0.05, cy = h - r - 0.1, a0 = -Math.asin(Math.min(1, 0.35)), inn: [number, number][] = [[neck, 0], [neck, cy + Math.sin(a0) * r - 0.06]]
  for (let i = 0; i <= n; i++) { const a = a0 + ((PI - 2 * a0) * i) / n; inn.push([Math.cos(a) * r, cy + Math.sin(a) * r + 0.06 * Math.exp(-((a - HP) ** 2) * 9)]) } inn.push([-neck, inn[1][1]], [-neck, 0])
  const out = inn.map(([x, y]): [number, number] => y < cy ? [x > 0 ? w : -w, y] : (() => { const dx = x, dy = y - cy, k = Math.min(w / Math.max(1e-4, Math.abs(dx)), (h - cy) / Math.max(1e-4, dy)); return [dx * k, cy + dy * k] })())
  for (const s of [1, -1]) { let k = -1, q = 1e9; out.forEach(([x, y], i) => { const d = Math.hypot(x - s * w, y - h); if (d < q) { q = d; k = i } }); out[k] = [s * w, h] }
  for (const s of [1, -1]) b.at(g.c, 0, 0, () => b.at(0, 0, TH, () => {
    const at = (p: [number, number][]) => p.map(([x, y]): [number, number, number] => [x, y, 0])
    b.use('gloss', 0x2c7c78).sheet([at(inn), at(out)], false); b.sheet([at(inn), at(out)], true)
    b.use('furn/gilt'); mould(b, inn, [[0, 0.002, 0.7], [0, 0.03, 1.1], [-0.03, 0.03, 1], [-0.045, 0.002, 0.7]], 0xffffff, false); b.tint(0xffffff); mould(b, [[w, 0], [w, h], [-w, h], [-w, 0]], [[0.03, 0.002, 0.7], [0.02, 0.03, 1], [-0.02, 0.03, 1], [-0.03, 0.002, 0.7]], 0xffffff, false)
  }), s > 0 ? 0 : PI)
  b.at(g.c, 0, 0, () => { b.use('bath/frieze'); const q = (z: number) => inn.map(([x, y]): [number, number, number] => [x, y, z]); b.sheet([q(TH), q(-TH)], true); b.sheet([q(TH), q(-TH)], false) })
}
/** Partition along x ('x': constant z) or along z ('z': constant x), faces to the positive and the negative side. */
function partition(b: Builder, dir: 'x' | 'z', at: number, a: number, e: number, plus: Fin, minus: Fin, holes: readonly Hole[] = []) {
  const flip = (k: number) => holes.map(h => ({ ...h, c: h.c * k }))
  if (dir === 'x') {
    b.at(0, 0, at + TH, () => finish2(b, plus, a, e, holes)); b.at(0, 0, at - TH, () => finish2(b, minus, -e, -a, flip(-1)), PI)
    let x = a; for (const g of [...holes].sort((p, q) => p.c - q.c)) { b.solid(x, g.c - g.w + (g.arch ? 0.13 : 0), 0, H, at - TH, at + TH); x = g.c + g.w - (g.arch ? 0.13 : 0) } b.solid(x, e, 0, H, at - TH, at + TH)
  } else {
    b.at(at + TH, 0, 0, () => finish2(b, plus, -e, -a, flip(-1)), HP); b.at(at - TH, 0, 0, () => finish2(b, minus, a, e, holes), -HP)
    let z = a; for (const g of [...holes].sort((p, q) => p.c - q.c)) { b.solid(at - TH, at + TH, 0, H, z, g.c - g.w + (g.arch ? 0.13 : 0)); z = g.c + g.w - (g.arch ? 0.13 : 0) } b.solid(at - TH, at + TH, 0, H, z, e)
  }
  const frame = (fn: () => void) => dir === 'x' ? b.at(0, 0, at, fn) : b.at(at, 0, 0, fn, -HP)
  frame(() => { for (const g of holes) { const h = g.h ?? 2.1; if (g.arch) { horseshoe(b, g); continue }
    b.use('furn/oak', TEAK); for (const s of [-1, 1]) b.box(g.c + s * g.w - 0.05, g.c + s * g.w + 0.05, 0, h, -TH - 0.03, TH + 0.03, { skip: 'yY', turn: true }); b.box(g.c - g.w - 0.05, g.c + g.w + 0.05, h - 0.02, h + 0.1, -TH - 0.035, TH + 0.035) } })
}
/** Low couch of the cooling room with striped cushions; along local x, head at -x. */
function couch(b: Builder, seed: number) {
  const t = b.q.tier, A = [0x8a3428, 0x2c5f62, 0xa47a34][seed % 3]
  b.use('furn/oak', TEAK).box(-1, 1, 0.1, 0.24, -0.37, 0.37, { skip: 'y', turn: true }); for (const x of [-0.92, 0.92]) for (const z of [-0.3, 0.3]) b.box(x - 0.04, x + 0.04, 0, 0.1, z - 0.04, z + 0.04, { skip: 'yY' })
  if (t) for (const s of [0, PI]) b.at(0, 0, 0, () => b.at(0, 0, 0.371, () => { b.use('bath/frieze').face([-0.97, 0.12, 0], [1.94, 0, 0], [0, 0.1, 0]) }), s)
  const n = by(b, 1, 2, 4, 6), k = 9
  for (let i = 0; i < k; i++) { const x0 = -0.97 + (i * 1.94) / k, x1 = x0 + 1.94 / k, e = (u: number) => 0.24 + 0.17 * Math.min(1, ((1 - Math.abs(u)) * 6) ** 0.5); b.use('furn/damask', i % 2 ? A : mul(A, i % 4 === 0 ? 1.9 : 0.6)); const pr: [number, number][] = [[0.36, 0.24], ...Array.from({ length: 2 * n + 1 }, (_, j): [number, number] => { const u = (1 - j / n) * 0.96; return [u * 0.36, e(u)] }), [-0.36, 0.24]]; b.sheet([x0, x1].map(x => pr.map(([z, y]): [number, number, number] => [x, y, z])), true) }
  b.use('furn/damask', A); for (const [x, s] of [[-0.97, -1], [0.97, 1]] as const) b.face([x, 0.24, s * 0.36], [0, 0, -s * 0.72], [0, 0.16, 0], 1)
  const c = by(b, 6, 9, 13, 18)
  for (const [y, z, q] of [[0.5, 0, 0xc8a050], [0.64, 0.03, 0x2f6a6c]]) b.use('furn/damask', q).at(-0.78 - (y - 0.5) * 0.6, y, z, () => b.ball(0, 0, 0, 0.3, c, 0.33), 0, 0, 0, [0.62, 1, 1.05])
  b.solid(-1, 1, 0, 0.5, -0.37, 0.37); contact(b, 0, 0, 1.05, 0.44, 0.95)
}
/** Octagonal inlaid stool-table. */
function stand(b: Builder) {
  const R = 0.27; b.use('furn/oak', 0x6a4430).lathe([[R - 0.02, 0], [R - 0.02, 0.5], [R + 0.03, 0.52], [R + 0.03, 0.56]], 8); b.disc(0, 0.56, 0, R + 0.03, 8); b.use('furn/gilt').disc(0, 0.5605, 0, R * 0.8, 8); b.use('bath/tile').disc(0, 0.5615, 0, R * 0.74, 8)
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, () => b.at(0, 0, (R - 0.02) * 0.925, () => { b.use('matte', 0x140c08).face([-0.055, 0, 0.002], [0.11, 0, 0], [0, 0.26, 0], 2); if (b.q.tier) { b.use('furn/gilt'); mould(b, [[0.06, 0], [0.06, 0.26], [0, 0.34], [-0.06, 0.26], [-0.06, 0]], [[0, 0.002, 0.8], [0, 0.008, 1.1], [-0.01, 0.002, 0.8]], 0xffffff, false); b.use('bath/frieze').face([-0.075, 0.38, 0.003], [0.15, 0, 0], [0, 0.1, 0], 2) } }), i * PI / 4 + PI / 8)
  const n = by(b, 6, 9, 14, 20); b.use('brass').at(0.05, 0.562, 0.04, () => b.lathe([[0.03, 0], [0.05, 0.04], [0.03, 0.1], [0.022, 0.14], [0.03, 0.16], [0.001, 0.19]], n)); b.use('gloss', 0x2b6a8a); for (const a of [2.6, 4.3]) b.at(Math.cos(a) * 0.13, 0.562, Math.sin(a) * 0.13, () => b.lathe([[0.018, 0], [0.032, 0.045], [0.028, 0.045], [0.001, 0.035]], n))
  b.solid(-0.26, 0.26, 0, 0.6, -0.26, 0.26); contact(b, 0, 0, 0.28, 0.28, 0.9)
}
/** Folding chair of teak and canvas, sitter looks along +x, leaning back. */
function deckChair(b: Builder, tint = 0xe8dcc0) {
  const n = by(b, 3, 4, 6, 8), m = by(b, 3, 5, 8, 12), sag = (u: number): [number, number] => [0.55 - u * 1.25, 0.42 - 0.2 * Math.sin(u * 2.2) + 0.72 * u ** 2.4]
  for (const z of [-0.29, 0.29]) { b.use('furn/oak', TEAK).rod([0.62, 0.47, z], [-0.5, 0, z], 0.02, n); b.rod([0.5, 0, z], [-0.72, 0.98, z], 0.02, n); b.rod([-0.45, 0.58, z * 1.1], [0.2, 0.56, z * 1.1], 0.022, n) } b.rod([0.56, 0.44, -0.29], [0.56, 0.44, 0.29], 0.018, n); b.rod([-0.7, 0.96, -0.29], [-0.7, 0.96, 0.29], 0.018, n)
  const g = [-0.26, 0.26].map(z => Array.from({ length: m + 1 }, (_, i): [number, number, number] => { const [x, y] = sag(i / m); return [x, y, z] })); b.use('hall/linen', tint).sheet(g, false); b.sheet(g, true)
  b.solid(-0.6, 0.55, 0, 0.8, -0.3, 0.3); contact(b, 0, 0, 0.6, 0.34, 0.6)
}
/** Bronze mosque lamp with coloured glass on three chains. */
function mosque(b: Builder) {
  const n = by(b, 7, 11, 18, 26), t = b.q.tier
  b.use('brass', BRONZE).lathe([[0.03, -0.03], [0.05, -0.015], [0.055, 0]], n); b.rod([0, -0.03, 0], [0, -0.16, 0], 0.006, 4)
  b.lathe([[0.075, -0.6], [0.08, -0.585], [0.055, -0.56]], n); b.lathe([[0.125, -0.335], [0.132, -0.32], [0.09, -0.28], [0.1, -0.2], [0.104, -0.19]], n); b.at(0, -0.62, 0, () => b.lathe([[0.001, -0.07], [0.018, -0.05], [0.01, -0.03], [0.03, 0], [0.07, 0.03]], n))
  b.use('lamp', 0xffb060).lathe([[0.055, -0.56], [0.118, -0.47], [0.125, -0.4], [0.118, -0.335]], n)
  if (t) { b.use('brass', BRONZE); const k = t > 2 ? 10 : 6; for (let i = 0; i < k; i++) { const a = (i / k) * 2 * PI, q = (r: number, y: number): P3 => [Math.cos(a) * r, y, Math.sin(a) * r]; b.tube([q(0.06, -0.56), q(0.122, -0.47), q(0.129, -0.4), q(0.122, -0.33)], 0.005, 3) } for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI; b.rod([Math.cos(a) * 0.1, -0.2, Math.sin(a) * 0.1], [0, -0.05, 0], 0.003, 3) } }
}
/** Bay of Cairo lattice work before a lit window; back at z = 0. */
function cairo(b: Builder, w: number, glow: number) {
  const y0 = 0.95, y1 = 1.88
  b.use('salon/pane', glow).face([-w / 2, y0, 0.04], [w, 0, 0], [0, y1 - y0, 0], 3)
  b.use('bath/lattice').face([-w / 2, y0, 0.12], [w, 0, 0], [0, y1 - y0, 0], 2)
  b.use('furn/oak', 0x6e4630); for (const x of [-w / 2, 0, w / 2]) b.box(x - 0.03, x + 0.03, y0 - 0.06, y1 + 0.06, 0.03, 0.15, { skip: 'zyY' }); for (const y of [y0 - 0.05, (y0 + y1) / 2 + 0.1, y1 + 0.02]) b.box(-w / 2 - 0.06, w / 2 + 0.06, y - 0.025, y + 0.03, 0.03, 0.17, { skip: 'z' })
  if (b.q.tier) { b.use('furn/gilt'); for (let i = 0; i < 2; i++) { const u = (i - 0.5) * w / 2, q = w / 4 - 0.05; mould(b, [[u + q, y0 + 0.05], [u + q, y0 + 0.5], [u, y0 + 0.8], [u - q, y0 + 0.5], [u - q, y0 + 0.05]], [[0, 0.13, 0.7], [0, 0.145, 1.1], [-0.015, 0.145, 1], [-0.02, 0.13, 0.7]], 0xffffff, false) } }
}
let water = false, lit = false, tm = 0

export default station('bath', {
  size, mood: 'water',
  people: [
    { kind: 'steward', x: 5.5, y: 0, z: 0, yaw: PI, pose: 'walk', path: [[6.3, 0], [-1.4, 0]], speed: 0.7, seed: 481 },
    { kind: 'gentleman', x: 7.0, y: 0, z: -3.0, yaw: -2.6, pose: 'stand', seed: 482, dress: 'day' },
    { kind: 'steward', x: 5.35, y: 0, z: 2.2, yaw: 2.2, pose: 'stand', seed: 483 },
  ],
  *build(b, ctx) {
    water = lit = false
    const t = b.q.tier, px = new Papers(b, 4, 4), ox = b.origin[0], oy = b.origin[1]
    b.cutDefault = by(b, 1.8, 1.2, 0.8, 0.6)
    b.floor(-X, X, -Z, Z, 0, 0, 'x', 'tile'); b.wall(-X, -Z, X, -Z, 0, H); b.wall(-X, Z, X, Z, 0, H); b.wall(-X, -Z, -X, Z, 0, H); b.wall(X, -Z, X, Z, 0, H)
    const ground = (x0: number, x1: number, z0: number, z1: number, m: string, k = 0xffffff) => b.use(m, k).face([x0, 0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1]), roof = (x0: number, x1: number, z0: number, z1: number, m: string, k = 0xffffff) => b.use(m, k).face([x0, H, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0])
    ground(CX, X, -Z, -C, 'bath/floor'); ground(TX1, CX, RZ, -C, 'bath/floor'); ground(-X, X, -C, C, 'pool/floor', 0xd8e4de); ground(TX1, X, C, Z, 'pool/floor'); ground(TX0, TX1, RZ, -C, 'bath/floor'); ground(TX0, TX1, C, Z, 'bath/floor'); ground(-X, TX0, C, Z, 'pool/floor', 0xe8dcc8)
    roof(CX, X, -Z, -C, 'bath/ceiling'); roof(TX1, CX, RZ, -C, 'bath/ceiling'); roof(-X, X, -C, C, 'salon/white', 0xf6f4ea); roof(TX1, X, C, Z, 'salon/white', 0xf6f4ea); roof(TX0, TX1, RZ, -C, 'salon/white', 0xf0e8d4); roof(TX0, TX1, C, Z, 'salon/white', 0xf0e8d4); roof(-X, TX0, C, Z, 'salon/white', 0xf0e8d4)
    // ---- outer walls ----
    b.at(0, 0, -Z, () => finish2(b, 'moor', CX, X, [])); b.at(0, 0, Z, () => finish2(b, 'plain', -X, X, []), PI)
    b.at(X, 0, 0, () => { finish2(b, 'moor', -Z, -C, []); finish2(b, 'plain', -C, Z, [{ c: 0, w: 0.62, h: 2.1 }]) }, -HP); b.at(-X, 0, 0, () => finish2(b, 'plain', -Z, C, [{ c: 0, w: 0.62, h: 2.1 }]), HP)
    for (const s of [1, -1]) b.at(s * X, 0, 0, () => { door(b, 1.24, 2.1, { wood: TEAK, glass: 0xbfe8d8 }); px.put(0, 2.34, 0.02, s > 0 ? 1.0 : 0.62, 0.15, plate(s > 0 ? 'TURKISH BATHS' : 'F  DECK', '#123c48', '#e8d8a8')) }, -s * HP)
    yield
    // ---- partitions ----
    const AR = [9.84, 2.53]
    partition(b, 'x', -C, CX, X, 'plain', 'moor', AR.map(c => ({ c, w: 0.75, h: 2.28, arch: true }))); partition(b, 'x', -C, TX1, CX, 'plain', 'moor')
    partition(b, 'z', CX, -Z, RZ, 'moor', 'none'); partition(b, 'x', RZ, TX1, CX, 'moor', 'none'); partition(b, 'z', TX1, RZ, -C, 'moor', 'plain')
    partition(b, 'x', C, TX1, X, 'plain', 'plain', [{ c: 9.72, w: 0.52 }, { c: 4.23, w: 0.52 }, { c: -0.37, w: 0.52 }])
    for (const x of [8.53, 5.8, 1.89]) partition(b, 'z', x, C + TH, Z, 'plain', 'plain')
    partition(b, 'z', TX1, C, Z, 'plain', 'moor'); partition(b, 'z', TX1, -C, C, 'plain', 'moor', [{ c: 0, w: 0.75, h: 2.28, arch: true }])
    partition(b, 'x', RZ, TX0, TX1, 'moor', 'none'); b.at(0, 0, Z - 0.02, () => finish2(b, 'moor', -TX1, -TX0, []), PI)
    partition(b, 'z', TX0, RZ, -C, 'moor', 'none'); partition(b, 'z', TX0, -C, C, 'moor', 'plain', [{ c: 0, w: 0.75, h: 2.28, arch: true }]); partition(b, 'z', TX0, C, Z, 'moor', 'plain', [{ c: 2.3, w: 0.52 }, { c: 4.85, w: 0.52 }])
    partition(b, 'x', C, -X, TX0, 'plain', 'plain'); partition(b, 'x', -C, -X, TX0, 'plain', 'none'); partition(b, 'x', 3.62, -X, TX0, 'plain', 'plain')
    // Linen room: closed door.
    b.at(7.09, 0, C - TH, () => door(b, 0.9, 2.05, { wood: TEAK, glass: 0xdcece4 }), PI)
    yield
    // ---- cooling room: ceiling ----
    b.use('furn/gilt', 0xe8d0a0); const BX = [CX + 0.1, 3.54, 5.55, 7.56, 9.57, X - 0.1]
    for (const x of BX) { b.use('bath/frieze').box(x - 0.1, x + 0.1, H - 0.2, H, -Z, -C, { skip: 'YzZ' }); b.use('furn/gilt'); for (const s of [-1, 1]) b.box(x + s * 0.1 - 0.012, x + s * 0.1 + 0.012, H - 0.212, H - 0.18, -Z, -C, { skip: 'zZ', cut: 2 }) }
    for (const z of [-Z + 0.1, -3.6, -C - 0.13]) for (let i = 0; i < 5; i++) { b.use('bath/frieze').box(BX[i] + 0.1, BX[i + 1] - 0.1, H - 0.14, H, z - 0.07, z + 0.07, { skip: 'YxX' }); if (t) { b.use('furn/gilt'); for (const s of [-1, 1]) b.box(BX[i] + 0.1, BX[i + 1] - 0.1, H - 0.15, H - 0.13, z + s * 0.07 - 0.008, z + s * 0.07 + 0.008, { skip: 'xX', cut: 2 }) } }
    const lampP = b.proto(() => mosque(b))
    for (let i = 0; i < 5; i++) { const x = (BX[i] + BX[i + 1]) / 2; for (const z of [-5.0, -3.6, -2.3]) { if (z === -3.6 && i % 2 === 0 && !t) continue; b.stamp(lampP, x, H - (z === -3.6 ? 0.14 : 0), z); b.lamp(x, H - 0.75, z, 0.6, 0xffc890, 3.9) } }
    // Two columns: teak below, tile and gilt capital.
    for (const x of [BX[1] , BX[3]]) b.at(x + 0.0, 0, -3.6, () => {
      const n = by(b, 8, 12, 18, 26); b.use('furn/oak', TEAK).block(0, 0, 0, 0.36, 0.16, 0.36, { skip: 'y' }); b.use('bath/tile').lathe([[0.125, 0.16], [0.125, 1.0]], n); b.use('furn/gilt').lathe([[0.125, 1.0], [0.15, 1.02], [0.15, 1.05], [0.11, 1.08]], n); b.use('gloss', 0x1d5c60).lathe([[0.11, 1.08], [0.1, 1.95]], n)
      b.use('furn/gilt').lathe([[0.1, 1.95], [0.125, 1.97], [0.11, 2.0], [0.13, 2.1], [0.2, 2.3], [0.21, 2.32]], n); b.use('bath/frieze').block(0, 2.32, 0, 0.44, 0.24, 0.44, { skip: 'Y' }); b.solid(-0.17, 0.17, 0, H, -0.17, 0.17); contact(b, 0, 0, 0.23, 0.23, 0.9)
    })
    yield
    // ---- cooling room: furniture ----
    b.at(0, 0, -Z + 0.01, () => { for (const x of [9.58, 5.45, 2.95]) b.at(x, 0, 0, () => { cairo(b, 1.06, 0xffc070) }) }); for (const x of [9.58, 5.45, 2.95]) b.lamp(x, 1.4, -Z + 0.5, 0.5, 0xffb060, 2.2)
    b.at(0, 0, -C - TH - 0.005, () => { for (const x of [-7.66, -5.0]) b.at(x, 0, 0, () => cairo(b, 1.06, 0xffc890)) }, PI)
    for (const [x, z, r, s] of [[9.62, -5.5, 0, 0], [5.39, -5.5, 0, 1], [2.75, -5.5, 0, 2], [7.55, -1.68, PI, 2], [5.1, -1.68, PI, 0]]) { b.at(x, 0, z, () => couch(b, s), r); yield }
    const st = b.proto(() => stand(b)); for (const [x, z] of [[4.08, -5.45], [6.33, -1.72], [8.27, -5.4], [3.8, -1.72], [10.95, -3.2]]) { b.stamp(st, x, 0, z); b.solid(x - 0.27, x + 0.27, 0, 0.6, z - 0.27, z + 0.27) }
    for (const [x, z, r] of [[10.6, -2.3, 2.6], [8.55, -3.55, 2.2], [4.5, -3.3, -0.4]]) b.at(x, 0, z, () => deckChair(b), r)
    // Dressing table with mirror at the forward wall.
    b.at(X - 0.03, 0, -4.35, () => { b.use('furn/oak', TEAK).box(-0.6, 0.6, 0.7, 0.75, 0, 0.45, { skip: 'z' }); for (const x of [-0.5, 0.5]) b.box(x - 0.08, x + 0.08, 0, 0.7, 0.04, 0.4, { skip: 'yY' }); b.box(-0.58, 0.58, 0.58, 0.7, 0.02, 0.42, { skip: 'zY' }); b.use('furn/marble').box(-0.6, 0.6, 0.75, 0.77, 0, 0.45, { skip: 'yz' }); b.use('hall/mirror', b.q.tier ? 0xffffff : 0x4a4e50).face([-0.42, 0.95, 0.055], [0.84, 0, 0], [0, 0.85, 0], 2); b.use('furn/gilt'); mould(b, rect(-0.48, 0.48, 0.89, 1.86), [[0, 0.03, 0.6], [0.01, 0.09, 1.1], [0.05, 0.08, 0.9], [0.065, 0.05, 0.7]], 0xffffff); const n = by(b, 6, 9, 13, 18); for (const [x, c] of [[-0.35, 0x3f9088], [-0.22, 0xc8a050], [0.3, 0x24567c]] as const) b.use('glass', c).at(x, 0.77, 0.22, () => b.lathe([[0.03, 0], [0.035, 0.1], [0.012, 0.13], [0.014, 0.17], [0.02, 0.18]], n)); b.solid(-0.6, 0.6, 0, 0.8, 0, 0.45); contact(b, 0, 0.2, 0.62, 0.3, 0.9) }, -HP)
    // Dressing cubicles of the recess.
    for (let i = 0; i < 3; i++) { const x = TX1 + 0.65 + i * 1.18, n = by(b, 9, 17, 27, 41), z = -2.08, g = [0.08, 1.95].map(y => Array.from({ length: n }, (_, k): [number, number, number] => { const u = k / (n - 1); return [x - 0.55 + u * 1.1, y, z + 0.035 * Math.sin(u * 13 * 2 * PI / 2 + i)] })); b.use('furn/damask', [0x8a3a2c, 0x2f6a68, 0x8a3a2c][i]).sheet(g); b.use('furn/oak', TEAK).box(x + 0.55, x + 0.63, 0, 2.05, RZ, z + 0.04, { skip: 'zyY' }); b.box(x - 0.59, x + 0.63, 1.97, 2.05, z - 0.04, z + 0.05); b.use('bath/frieze').face([x - 0.59, 2.05, z + 0.04], [1.22, 0, 0], [0, 0.3, 0]) } b.solid(TX1, CX, 0, H, RZ, -2.04); b.lamp(-0.2, 2.1, -1.6, 0.8, 0xffc080, 3)
    b.stamp(lampP, 0.5, H, -1.58); b.stamp(lampP, -1.1, H, -1.58)
    yield
    // ---- drinking fountain ----
    b.at(7.43, 0, -Z + 0.02, () => {
      const n = by(b, 8, 14, 22, 32), og = [[-0.46, 0], [0.46, 0], [0.46, 1.5]] as [number, number][]; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; og.push(u < 0.5 ? [0.46 - 0.46 * (2 * u) ** 1.3, 1.5 + 0.5 * Math.sin(u * PI) ** 1.2] : [-(0.46 - 0.46 * (2 * v) ** 1.3), 1.5 + 0.5 * Math.sin(v * PI) ** 1.2]) } og.push([-0.46, 1.5])
      b.use('furn/marble', 0xffffff).prism(og, 0.07); b.use('bath/tile').face([-0.27, 1.04, 0.0735], [0.54, 0, 0], [0, 0.42, 0], 2)
      const nic: [number, number][] = [[0.3, 1.02], [0.3, 1.44], ...Array.from({ length: 11 }, (_, i): [number, number] => { const a = ((i + 1) / 12) * PI; return [Math.cos(a) * 0.3, 1.44 + Math.sin(a) * 0.26] }), [-0.3, 1.44], [-0.3, 1.02]]
      b.use('gloss', 0x1d5c60).prism(nic, 0.0725); b.use('furn/gilt').tube(nic.map(([x, y]) => [x, y, 0.08] as P3), 0.019, by(b, 4, 6, 8, 11), true)
      // Lion mask and spout.
      b.use('brass', BRONZE).at(0, 1.34, 0.08, () => { b.ball(0, 0, 0, 0.075, n, 1.05); b.at(0, -0.02, 0.05, () => b.ball(0, 0, 0, 0.045, n, 0.8)); for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; b.ball(Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0, 0.026, by(b, 4, 5, 7, 9)) } b.tube([[0, -0.03, 0.06], [0, -0.02, 0.14], [0, -0.05, 0.17]], 0.012, 7) })
      // Half-round basin on a clustered shaft.
      b.use('furn/marble', 0xffffff).at(0, 0, 0.07, () => { const half = (pr: [number, number][]) => b.lathe(pr, n, 1, 1, PI, 0); half([[0.2, 0], [0.2, 0.06], [0.1, 0.12], [0.085, 0.5], [0.12, 0.62], [0.36, 0.8], [0.4, 0.86], [0.4, 0.92], [0.35, 0.92], [0.28, 0.84], [0.001, 0.8]]) }, 0)
      b.solid(-0.46, 0.46, 0, 1, 0, 0.48); contact(b, 0, 0.18, 0.45, 0.35, 0.95)
    }); b.lamp(7.43, 1.9, -Z + 0.8, 0.6, 0xffe0b0, 2.4)
    b.part('pond', 7.43, 0.875, -Z + 0.1, () => { b.use('pool/water', 0xffffff).lathe([[0.315, 0], [0.16, 0.001], [0.001, 0.001]], by(b, 8, 12, 18, 26), 1, 1, PI, 0) })
    b.part('stream', 7.43, 0, -Z + 0.1, () => { b.use('pool/water', 0xffffff).tube([[0, 1.285, 0.17], [0, 1.26, 0.2], [0, 1.1, 0.235], [0, 0.88, 0.255]], 0.009, by(b, 4, 5, 7, 9)); b.use('glass', 0xf4ffff).lathe([[0.05, 0.876], [0.03, 0.886], [0.012, 0.89]], 9, 1, 1); })
    b.interact({ id: 'fountain', x: 7.43, y: 1.25, z: -Z + 0.3, r: 1.8, label: 'Trinkbrunnen öffnen', on: () => { water = !water; b.parts.stream.visible = water; ctx.sound.play('valve', { x: ox + 7.43, y: oy + 1.2, z: -Z, volume: 0.5 }) } })
    yield
    // ---- electric bath ----
    b.at(10.0, 0, 4.9, () => {
      const n = by(b, 6, 10, 16, 24)
      b.use('furn/oak', TEAK).box(-1.02, 1.02, 0.08, 0.6, -0.42, 0.42, { skip: 'yY', turn: true }); b.box(-1.06, 1.06, 0.6, 0.65, -0.46, 0.46); b.tint(mul(TEAK, 0.5)).box(-0.98, 0.98, 0, 0.08, -0.38, 0.38, { skip: 'yY' }); for (let i = 0; i < 4; i++) { const u = -0.75 + i * 0.5; b.use('furn/oak'); b.at(0, 0, -0.42, () => mould(b, rect(-u - 0.21, -u + 0.21, 0.16, 0.54), [[0, 0, 0.6], [0.01, 0.02, 1.05], [0.04, 0.004, 0.8]], TEAK), PI) }
      b.use('hall/linen', 0xf4f0e4).box(-0.98, 0.98, 0.65, 0.72, -0.38, 0.38, { skip: 'y' }); b.at(0.78, 0.75, 0, () => b.ball(0, 0, 0, 0.3, n, 0.25), 0, 0, 0, [0.55, 1, 1])
      // Hood with rows of incandescent lamps, half raised.
      b.at(-0.2, 0.68, 0.44, () => {
        const arc = (r: number, x: number) => Array.from({ length: n + 1 }, (_, i): [number, number, number] => { const a = (i / n) * PI; return [x, Math.sin(a) * r, -0.44 + Math.cos(a) * r] })
        b.use('salon/white', 0xffffff).sheet([arc(0.46, -0.8), arc(0.46, 0.62)], true); b.use('steel', 0xe8e8e0).sheet([arc(0.43, -0.8), arc(0.43, 0.62)], false); b.use('brass'); for (const x of [-0.8, -0.1, 0.62]) b.tube(arc(0.455, x), 0.016, by(b, 3, 5, 7, 9))
      }, 0, 0.62)
      b.solid(-1.06, 1.06, 0, 1.2, -0.46, 0.46); contact(b, 0, 0, 1.1, 0.5, 0.95)
    })
    b.part('bulbs', 10.0, 0, 4.9, () => b.at(-0.2, 0.68, 0.44, () => { const s = by(b, 5, 7, 9, 13); b.use('lamp', 0xffd890); for (let i = 0; i < by(b, 4, 6, 7, 7); i++) for (let j = 0; j < by(b, 3, 5, 6, 7); j++) { const a = ((j + 0.7) / by(b, 3.4, 5.4, 6.4, 7.4)) * PI, r = 0.39; b.ball(-0.7 + (i * 1.24) / (by(b, 4, 6, 7, 7) - 1), Math.sin(a) * r, -0.44 + Math.cos(a) * r, 0.03, s, 1.25) } }, 0, 0.62))
    b.interact({ id: 'electric', x: 10, y: 1, z: 4.4, r: 2.7, label: 'Lichtbad einschalten', on: () => { lit = !lit; b.parts.bulbs.visible = lit; ctx.sound.play('snap', { x: ox + 10, y: oy + 1, z: 5, volume: 0.5 }); if (lit) void ctx.ui.say('', 'Glühlampen unter der Haube wärmen den liegenden Gast. Das elektrische Bad gilt 1912 als große Neuheit auf See.') } })
    b.at(X, 0, 3.0, () => { b.use('furn/marble', 0xf0f0ec).box(-0.36, 0.36, 1.05, 1.9, 0, 0.04, { skip: 'z' }); const n = by(b, 8, 13, 20, 28); for (const u of [-0.17, 0.17]) b.at(u, 1.68, 0.04, () => { b.use('brass').at(0, 0, 0, () => b.lathe([[0.11, 0], [0.11, 0.03], [0.095, 0.035]], n), 0, HP); b.use('gloss', 0xf6f2e4).at(0, 0, 0.033, () => b.disc(0, 0, 0, 0.096, n), 0, HP); b.use('matte', 0x201810).rod([0, -0.02, 0.037], [0.045 * (u > 0 ? 1 : -1), 0.06, 0.037], 0.003, 3) }); for (let i = 0; i < 4; i++) { const u = -0.24 + i * 0.16; b.use('brass').box(u - 0.025, u + 0.025, 1.18, 1.22, 0.04, 0.07, { cut: 2 }); b.box(u - 0.025, u + 0.025, 1.38, 1.42, 0.04, 0.07, { cut: 2 }); b.at(u, 1.2, 0.07, () => b.box(-0.012, 0.012, 0, 0.2, 0, 0.012, { cut: 2 }), 0, 0.5); b.use('matte', 0x181412).rod([u, 1.37, 0.17], [u, 1.43, 0.2], 0.014, 5) } }, -HP)
    b.at(X, 0, 4.9, () => { P.shelves(b, 0.9, { h: 1.9, d: 0.3, rows: 5, tint: TEAK, fill: P.FILL.linen(b) }) }, -HP)
    b.at(9.3, 0, Z - 0.02, () => { b.at(0.3, 0, 0, () => P.porthole(b, 2.05, SKY[ctx.sky.time], 0.17)); px.put(-0.9, 2.05, 0.01, 0.5, 0.38, notice([[32, 'ELECTRIC BATH', '#123c48'], [-26, 'by appointment with'], [-26, 'the attendant']])) }, PI)
    b.at(8.53 + TH, 0, 3.6, () => { P.bench(b, 1.3, TEAK); b.solid(-0.65, 0.65, 0, 0.46, -0.1, 0.3) }, HP)
    // ---- wash and massage rooms ----
    const wash = b.proto(() => {
      const n = by(b, 7, 11, 16, 24)
      b.at(0.1, 0, 3.6, () => { b.use('furn/marble', 0xffffff).box(-0.98, 0.98, 0.66, 0.76, -0.38, 0.38); for (const x of [-0.66, 0.66]) b.box(x - 0.1, x + 0.1, 0, 0.66, -0.28, 0.28, { skip: 'yY' }); b.use('pool/wall', JADE).box(-0.56, 0.56, 0.05, 0.3, -0.2, 0.2, { skip: 'y' }); b.use('hall/linen', 0xf2eee0).box(-0.95, -0.55, 0.76, 0.83, -0.25, 0.25, { skip: 'y' }); b.use('hall/linen', 0xcfe0e4).box(0.3, 0.85, 0.76, 0.775, -0.36, 0.36, { skip: 'y' }); contact(b, 0, 0, 1, 0.42, 0.9) })
      // Needle shower in the corner with mixing valves.
      b.at(1.15, 0, 4.42, () => { b.use('brass'); for (const y of [0.55, 0.9, 1.25, 1.6]) { const k = by(b, 7, 10, 15, 22); b.tube(Array.from({ length: k }, (_, j): P3 => { const a = 0.1 * PI + ((j / (k - 1)) * 1.25) * PI; return [Math.cos(a) * 0.43, y, Math.sin(a) * 0.43] }), 0.014, by(b, 4, 5, 7, 9)) } for (const a of [0.1, 0.725, 1.35]) b.rod([Math.cos(a * PI) * 0.43, 0, Math.sin(a * PI) * 0.43], [Math.cos(a * PI) * 0.43, 1.65, Math.sin(a * PI) * 0.43], 0.016, 6); b.tube([[Math.cos(0.725 * PI) * 0.43, 1.6, Math.sin(0.725 * PI) * 0.43], [-0.2, 2.2, 0.28], [0, 2.3, 0.1], [0, 2.26, 0]], 0.016, 6); b.at(0, 2.18, 0, () => b.lathe([[0.001, 0], [0.13, 0], [0.13, 0.015], [0.02, 0.07]], n)); b.use('steel').disc(0, 0.005, 0, 0.08, n) })
      b.at(-1.05, 0, 4.98, () => { b.use('gloss', 0xf8f6ee).box(-0.32, 0.32, 0.72, 0.84, -0.44, 0, { skip: 'Z' }); b.at(0, 0.843, -0.24, () => b.lathe([[0.19, 0], [0.17, -0.005], [0.001, -0.02]].reverse().map(([r, y]) => [r, y]) as [number, number][], n)); b.tint(0xb8c4c0).disc(0, 0.846, -0.24, 0.17, n); b.use('brass'); for (const x of [-0.26, 0.26]) b.rod([x, 0, -0.38], [x, 0.72, -0.38], 0.015, 6); for (const x of [-0.09, 0.09]) b.at(x, 0.84, -0.06, () => b.lathe([[0.02, 0], [0.012, 0.05], [0.03, 0.06], [0.001, 0.08]], n)); b.use('hall/mirror', b.q.tier ? 0xffffff : 0x4a4e50).face([0.25, 1.15, -0.012], [-0.5, 0, 0], [0, 0.6, 0], 2); b.use('brass'); b.at(0, 0, -0.005, () => mould(b, rect(-0.27, 0.27, 1.13, 1.77), [[0, 0, 0.7], [0, 0.02, 1.1], [0.02, 0.015, 0.9]], 0xffffff), PI) })
      // Hose, brushes, towels.
      b.use('matte', 0x3a2c26).tube(Array.from({ length: by(b, 9, 16, 24, 36) }, (_, i): P3 => { const a = i * 0.9; return [-0.2 + Math.cos(a) * 0.12, 1.4 + Math.sin(a) * 0.14, 4.94 - i * 0.002] }), 0.014, 5); b.use('brass').rod([-0.45, 1.58, 4.9], [0.35, 1.58, 4.9], 0.012, 6); b.use('hall/linen', 0xf4f0e6).box(0.05, 0.32, 1.1, 1.59, 4.885, 4.915, { cut: 2 })
    })
    for (const [x, i] of [[3.85, 1], [-0.1, 2]]) { b.stamp(wash, x, 0, 1.09); b.solid(x - 0.88, x + 1.08, 0, 0.8, 4.3, 5.08); b.solid(x - 1.4, x - 0.7, 0, 0.9, 5.6, Z); b.at(i === 1 ? 4.23 : -0.37, 2.32, C - TH - 0.015, () => px.put(0, 0, 0, 0.78, 0.13, plate('SHAMPOOING ROOM ' + i, '#123c48', '#e8d8a8')), PI) }
    b.at(9.72, 2.32, C - TH - 0.015, () => px.put(0, 0, 0, 0.7, 0.13, plate('ELECTRIC BATH', '#123c48', '#e8d8a8')), PI); b.at(7.09, 2.32, C - TH - 0.015, () => px.put(0, 0, 0, 0.5, 0.13, plate('LINEN', '#123c48', '#e8d8a8')), PI)
    yield
    // ---- temperate room ----
    for (const [x, z, r] of [[-3.1, 3.2, PI], [-3.1, 4.6, PI], [-6.0, 5.1, 0.2]]) b.at(x, 0, z, () => deckChair(b, 0xd8c8a0), r)
    const slat = (w: number, d: number, h: number) => { const k = by(b, 3, 5, 7, 7); b.use('furn/oak', 0xc89a68); for (let i = 0; i < k; i++) b.box(-w / 2, w / 2, h - 0.035, h, (i * d) / k + 0.01, ((i + 1) * d) / k - 0.01, { cut: 1.2 }); b.tint(mul(TEAK, 0.9)); for (const s of [-w / 2 + 0.12, w / 2 - 0.12]) { b.box(s - 0.03, s + 0.03, 0, h - 0.035, 0.04, 0.1, { skip: 'yY' }); b.box(s - 0.03, s + 0.03, 0, h - 0.035, d - 0.1, d - 0.04, { skip: 'yY' }) } b.solid(-w / 2, w / 2, 0, h, 0, d); contact(b, 0, d / 2, w / 2, d / 2 + 0.04, 0.8) }
    b.at(-4.58, 0, Z - 0.06, () => slat(2.2, 0.5, 0.45), PI); b.at(-4.58, 0, RZ + TH, () => slat(3.2, 0.5, 0.45)); b.stamp(st, -3.15, 0, 3.9); b.solid(-3.4, -2.9, 0, 0.6, 3.65, 4.15)
    for (const [x, z] of [[-4.58, 2.4], [-4.58, 4.6], [-4.58, -1.2], [-3.1, 0], [-6.1, 0]]) { b.stamp(lampP, x, H, z); b.lamp(x, H - 0.7, z, 0.95, 0xffcc90, 4.2) }
    b.at(-4.58, 0, Z - 0.03, () => { for (const x of [-1.3, 1.3]) b.at(x, 0, 0, () => cairo(b, 1.0, 0xffd090)) }, PI)
    // ---- hot room and steam room ----
    const back = -X
    for (const [z, w, i] of [[2.35, 2.3, 0], [4.88, 2.3, 1]]) {
      b.at(back + 0.02, 0, z, () => { slat(w, 0.55, 0.9); b.at(0, 0, 0.55, () => slat(w, 0.5, 0.45)) }, HP)
      b.at(-9.0, 0, i ? Z - 0.01 : C + TH, () => slat(2.2, 0.48, 0.45), i ? PI : 0)
      b.at(TX0 + TH + 0.02, 2.53, i ? 4.85 : 2.3, () => px.put(0, 0, 0, 0.62, 0.13, plate(i ? 'STEAM ROOM' : 'HOT ROOM', '#123c48', '#e8d8a8')), HP)
      // Steam coils behind a brass guard and a thermometer.
      b.at(-8.2 + i * 0.6, 0, i ? 3.62 + TH : 3.62 - TH, () => { b.use('brass', 0xd8a868); for (let k = 0; k < 4; k++) b.tube([[-0.55, 0.2 + k * 0.16, 0.08], [0.55, 0.2 + k * 0.16, 0.08]], 0.03, by(b, 5, 7, 10, 14)); b.use('furn/oak', TEAK); for (let k = 0; k < 5; k++) b.box(-0.6 + k * 0.3 - 0.02, -0.6 + k * 0.3 + 0.02, 0.08, 0.82, 0.14, 0.17, { cut: 2 }); b.box(-0.64, 0.64, 0.8, 0.84, 0.02, 0.19, { cut: 2 }); b.solid(-0.64, 0.64, 0, 0.84, 0, 0.19); b.box(-0.9, -0.78, 1.3, 1.85, 0, 0.025, { skip: 'z', cut: 2 }); b.use('gloss', 0xf8f4e8).box(-0.87, -0.81, 1.36, 1.8, 0.025, 0.03, { skip: 'z', cut: 2 }); b.use('gloss', 0xa82018).box(-0.843, -0.837, 1.38, 1.55 + i * 0.1, 0.03, 0.033, { skip: 'z', cut: 2 }) }, i ? 0 : PI)
      for (const x of [-10.2, -8.3]) { P.bulb(b, x, H, z, 0, 0xffc890); b.lamp(x, H - 0.5, z, 1.0, i ? 0xffe4c8 : 0xffb878, 4) }
    }
    if (t) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const a = c.getContext('2d')!, g = a.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,252,244,.5)'); g.addColorStop(0.5, 'rgba(255,252,244,.2)'); g.addColorStop(1, 'rgba(255,252,244,0)'); a.fillStyle = g; a.fillRect(0, 0, 64, 64)
      const map = new T.CanvasTexture(c), k = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.5, side: T.DoubleSide, color: 0xd8d2c6 }), q = new T.PlaneGeometry(1.7, 1.5), N = t > 1 ? 9 : 5
      b.part('steam', -9.6, 0, 4.88, () => {}).add(...Array.from({ length: N }, (_, i) => { const m = new T.Mesh(q, k); m.position.set((hash(i) - 0.5) * 2.6, 0.5 + 1.6 * hash(i + 5), (hash(i + 9) - 0.5) * 1.3); m.rotation.y = HP + (hash(i + 2) - 0.5); m.userData.own = true; m.renderOrder = 5; return m }))
    }
    yield
    // ---- corridor and white rooms: light, notices ----
    const fit = b.proto(() => P.bulb(b, 0, 0, 0, 0))
    for (const [x, z, k] of [[10.3, 0, 0.9], [7.4, 0, 0.9], [4.5, 0, 0.9], [1.4, 0, 0.9], [-0.9, 0, 0.8], [-8.6, 0, 0.9], [-10.6, 0, 0.8], [10, 2.6, 1], [10, 4.6, 0.9], [7.2, 3.6, 0.5], [3.9, 2.4, 1], [3.9, 4.8, 1], [-0.1, 2.4, 1], [-0.1, 4.8, 1]]) { b.stamp(fit, x, H, z); b.lamp(x, H - 0.4, z, k, 0xfff0d8, 4.5) }
    b.at(5.7, 0, C - TH, () => px.put(0, 1.95, 0.012, 0.56, 0.42, notice([[30, 'TURKISH BATHS', '#123c48'], [-26, 'Ladies 9 a.m.–12 noon'], [-26, 'Gentlemen 2–6 p.m.'], [-26, 'Tickets at the'], [-26, 'Enquiry Office: 4/-']])), PI)
    b.at(6.2, 0, -C + TH, () => { for (const u of [-3, 0, 3]) { b.at(u - 0.9, 0, 0, () => { b.use('furn/oak', TEAK).box(-0.5, 0.5, 1.55, 1.64, 0, 0.02, { skip: 'z', cut: 1 }); b.use('brass'); for (let i = 0; i < 4; i++) b.rod([-0.36 + i * 0.24, 1.59, 0.02], [-0.36 + i * 0.24, 1.62, 0.09], 0.008, 4); b.use('hall/linen', 0xf2eee2); for (const i of [0, 2]) b.at(-0.36 + i * 0.24, 0.95, 0.06, () => b.lathe([[0.09, 0], [0.1, 0.35], [0.06, 0.56], [0.012, 0.65]], by(b, 5, 8, 11, 14), 1, 0.4)) }) } })
    px.done()
    b.parts.stream.visible = false; b.parts.bulbs.visible = false
    exit(b, ctx, 'bath', X, 0); exit(b, ctx, 'bath', -X, 0)
    b.spot('bath', 10.6, 0, 0.25, -2.35, -0.05)
    b.spot('bath/Trinkbrunnen', 7.43, 0, -Z + 1.5, -PI / 2, -0.12)
    b.spot('bath/Kühlraum', 10.3, 0, -3.35, PI + 0.22, -0.06)
    b.spot('bath/Elektrisches Bad', 9.35, 0, 2.5, 1.2, -0.2)
    b.spot('bath/Wasch- und Massageraum 1', 3.3, 0, 2.3, 1.2, -0.16)
    b.spot('bath/Wasch- und Massageraum 2', -0.9, 0, 2.3, 1.15, -0.16)
    b.spot('bath/Temperierraum', -2.95, 0, 1.4, 2.35, -0.08)
    b.spot('bath/Heißluftbad', -7.75, 0, 2.5, PI, -0.12)
    b.spot('bath/Dampfbad', -7.75, 0, 4.85, PI, -0.12)
    yield* settle(b, size, (x, y, z, ny) => {
      const near = (d: number) => Math.exp(-Math.abs(d) * 5), e = Math.min(1, near(z + C) * (x > CX ? 1 : 0.6) + near(z - C) + near(x - TX0) * 0.6 + near(x - TX1) * 0.6)
      return Math.abs(ny) > 0.8 && (y < 0.03 || y > H - 0.03) ? 1 - 0.25 * e : 1
    })
  },
  update(dt, _ctx, b) {
    tm += dt
    const s = b.parts.steam
    if (s) for (let i = 0; i < s.children.length; i++) { const m = s.children[i]; m.position.y = 0.4 + ((hash(i + 5) * 2 + tm * 0.09) % 2.1); m.position.x = (hash(i) - 0.5) * 2.6 + 0.25 * Math.sin(tm * 0.3 + i * 2); const u = (m.position.y - 0.4) / 2.1; m.scale.setScalar(0.75 + 0.5 * Math.sin(u * PI)) }
    if (water) { const q = b.parts.stream; if (q) { q.scale.x = 1 + 0.18 * Math.sin(tm * 31); q.position.x = b.origin[0] + 7.43 } const p = b.parts.pond; if (p) p.position.y = b.origin[1] + 0.875 + 0.003 * Math.sin(tm * 9) }
  },
})
