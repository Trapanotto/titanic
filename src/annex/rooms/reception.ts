/** Reception room of the first class on D deck, at the foot of the grand staircase. */
import { material, type Builder } from '../../core/kit.ts'
import { travel } from '../../play/travel.ts'
import { bouquet, contact, frameProf, hash, mould, palm, rect, sconce } from '../../world/furniture.ts'
import { balustrade, facet, ironwork, type P3 } from '../../world/stair-kit.ts'
import '../../world/dining.ts'
import { exit, station, type Plan } from '../room.ts'
import { by, CORNICE, curtain, daylight, door, fitting, HP, line, MAHOGANY, on, Papers, PI, post, settle, SKY, wainscot, WALNUT, base } from '../salon.ts'

/** Woven cane, slightly open. */
material('reception/cane', { meters: 0.24, size: 0.5, bump: 1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ vec2 g=p*12., f=fract(g)-.5, i=floor(g); float o=mod(i.x+i.y,2.), a=o<.5?f.x:f.y, q=1.-4.*a*a, e=smoothstep(.5,.36,o<.5?abs(f.x):abs(f.y));
  c=mix(vec3(.16,.09,.04),vec3(.72,.55,.33)*(.8+.3*hash(mod(i,12.))),e*(.35+.65*q)); h=e*q*.0022; r=.5; m=0.; }` })
/** Dark Axminster with medallions in rose, blue and straw. */
material('reception/carpet', { meters: 1.4, bump: 0.4, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p-.5, k=fract(p+.5)-.5, a=abs(q); float n=fbm(p*64.,vec2(64.)), l=min(length(q),length(k)), t=l==length(q)?atan(q.y,q.x):atan(k.y,k.x);
  c=vec3(.085,.075,.13); float v=abs(a.x+a.y-.5+.03*sin((a.x-a.y)*25.13)); c=mix(c,vec3(.26,.20,.13),1.-smoothstep(.004,.012,v)); c=mix(c,vec3(.13,.20,.12),(1.-smoothstep(.006,.016,abs(v-.045-.018*sin((a.x-a.y)*75.4))))*.9);
  float f=l-.15-.022*cos(t*8.); c=mix(c,vec3(.30,.085,.085),1.-smoothstep(0.,.01,f)); c=mix(c,vec3(.56,.44,.26),1.-smoothstep(.003,.009,abs(f))); c=mix(c,vec3(.12,.16,.26),1.-smoothstep(0.,.01,l-.085-.02*cos(t*4.))); c=mix(c,vec3(.60,.40,.30),1.-smoothstep(0.,.008,l-.038-.014*cos(t*8.)));
  vec2 s=min(fract(p+vec2(.5,0.)),1.-fract(p+vec2(.5,0.))), s2=min(fract(p+vec2(0.,.5)),1.-fract(p+vec2(0.,.5))); float d=min(length(s),length(s2)); c=mix(c,vec3(.46,.30,.18),1.-smoothstep(.022,.03,d));
  c*=.72+.55*n; h=n*.003; r=.95; m=0.; }` })

const X = 8.23, Z = 14.02, H = 3.2, room: Plan['size'] = [-X, X, H, -Z, Z], W = 0xfff9ec
/** Casing of the boiler uptake with the tapestry; stair well behind the aft wall. */
const CX = 0.9, CZ = 2.41, S = 1.4, WELL = 2.9, XL = -10.35, XW = -12.2, TOP = 5.5, N = 11, RISE = 0.16, GO = (-6.95 - XL) / N, L = N * RISE
const size: Plan['size'] = [XW, X, TOP, -Z, Z]

function caneChair(b: Builder, cloth: number) {
  const t = b.q.tier, n = by(b, 7, 13, 18, 26), R = 0.31
  const rim = (u: number) => 0.62 + 0.32 * Math.cos(Math.min(1, Math.abs(u) * 1.15) * HP) ** 1.5, ang = (u: number) => u * 2.25 + PI
  const at = (u: number, v: number, r: number): P3 => { const a = ang(u), y = 0.3 + (rim(u) - 0.3) * v, k = r * (0.88 + 0.16 * v); return [Math.cos(a) * k, y, Math.sin(a) * k * 0.98] }
  const grid = (r: number) => (t ? [0, 0.5, 1] : [0, 1]).map(v => Array.from({ length: n + 1 }, (_, i) => at((i / n) * 2 - 1, v, r) as [number, number, number]))
  b.use('reception/cane', 0xffffff).sheet(grid(R), true); b.sheet(grid(R - 0.025))
  b.tint(0xe8cfa4); b.tube(Array.from({ length: n + 1 }, (_, i) => at((i / n) * 2 - 1, 1, R - 0.012)), 0.019, by(b, 3, 4, 6, 8))
  b.tint(0xffffff).lathe([[0.25, 0.06], [0.235, 0.18], [0.29, 0.33]], by(b, 7, 12, 16, 22)); if (t) b.tint(0xd8bc8c).lathe([[0.25, 0.04], [0.268, 0.055], [0.25, 0.075]], by(b, 7, 12, 16, 22))
  b.use('furn/damask', cloth).lathe([[0.285, 0.33], [0.3, 0.37], [0.285, 0.42], [0.2, 0.44], [0.001, 0.445]], by(b, 8, 12, 18, 24))
  contact(b, 0, 0, 0.33, 0.33, 0.75)
}
function teaTable(b: Builder) {
  const n = by(b, 10, 16, 24, 32)
  b.use('reception/cane', 0xffffff).lathe([[0.24, 0.02], [0.2, 0.1], [0.1, 0.34], [0.14, 0.52], [0.35, 0.66]], n); b.tint(0xe8cfa4).lathe([[0.36, 0.655], [0.385, 0.665], [0.385, 0.69], [0.37, 0.7]], n)
  b.use('furn/damask', 0xf4ead6).disc(0, 0.701, 0, 0.37, n); contact(b, 0, 0, 0.36, 0.36, 0.75)
}
/** Cup on a saucer, origin at the table top. */
function cup(b: Builder) { const n = by(b, 6, 9, 13, 18); b.use('gloss', 0xf8f4ea).lathe([[0.03, 0], [0.075, 0.012], [0.03, 0.009], [0.024, 0.012], [0.042, 0.055], [0.037, 0.053], [0.001, 0.048]], n); b.use('furn/gilt').lathe([[0.042, 0.053], [0.0435, 0.057], [0.04, 0.056]], n) }
/** Grand piano: player at +z, strings towards -z. */
function grand(b: Builder) {
  const t = b.q.tier, c = by(b, 4, 7, 11, 16), EB = 0x17110e
  const curve: [number, number][] = []; for (let i = 0; i <= c; i++) { const u = i / c, v = 1 - u; curve.push([v ** 3 * 0.74 + 3 * v * v * u * 0.76 + 3 * v * u * u * 0.06 + u ** 3 * 0.12, v ** 3 * 0.55 + 3 * v * v * u * 1.25 + 3 * v * u * u * 0.95 + u ** 3 * 1.62]) }
  for (let i = 1; i <= c; i++) { const a = (i / c) * PI * 0.5; curve.push([-0.26 + 0.38 * Math.cos(a), 1.62 + 0.27 * Math.sin(a)]) }
  const out: [number, number][] = [[-0.74, 0.16], [0.74, 0.16], ...curve, [-0.6, 1.89], [-0.74, 1.75]]
  const flat = (y: number, fn: () => void) => b.at(0, y, 0, fn, 0, -HP)
  b.use('gloss', EB); flat(0.66, () => b.prism(out, 0.29)); b.box(-0.74, 0.74, 0.6, 0.72, -0.16, 0.1); for (const s of [-1, 1]) b.box(s * 0.69 - 0.05, s * 0.69 + 0.05, 0.72, 0.86, -0.16, 0.1)
  b.box(-0.64, 0.64, 0.72, 0.95, -0.2, -0.13, { skip: 'yzZ' })
  // Gilded frame and strings inside, under the raised lid.
  const inn = out.map(([x, y]) => [x * 0.93 - 0.01, 0.3 + (y - 0.16) * 0.84] as [number, number])
  flat(0.952, () => { b.use('furn/gilt', 0xd8b478); b.prism(inn, 0.003) }); flat(0.956, () => { b.use('furn/oak', 0xc8a070); b.prism(inn.map(([x, y]) => [x * 0.9 - 0.01, 0.38 + (y - 0.3) * 0.88] as [number, number]), 0.002) })
  b.use('steel', 0xd8ccb0); for (let i = 0, k = by(b, 0, 12, 22, 40); i < k; i++) { const u = i / k, x = -0.6 + u * 1.1; b.rod([x, 0.966, -0.45], [x * 0.9 - 0.06 * u, 0.966, -(1.62 - 0.95 * u ** 1.3)], 0.0022, 3) }
  b.use('gloss', EB); b.at(-0.745, 0.955, 0, () => b.at(0.745, 0, 0, () => flat(0, () => b.prism(out.slice(0).map(([x, y]) => [x, Math.max(0.42, y)] as [number, number]), 0.022))), 0, 0, 0.62)
  b.rod([0.5, 0.95, -0.75], [0.3, 1.66, -0.75], 0.012, 5)
  b.box(-0.73, 0.73, 0.95, 0.975, -0.42, -0.16, { skip: 'y' })
  // Keys.
  b.use('gloss', 0xf8f2e2).box(-0.63, 0.63, 0.73, 0.752, -0.13, 0.05, { skip: 'yz', cut: 2 }); b.tint(0x141010)
  for (let i = 0; i < 52; i++) { const x = -0.63 + (i * 1.26) / 52; if (t > 1 && i) b.box(x - 0.001, x + 0.001, 0.7521, 0.7525, -0.13, 0.05, { skip: 'yxXzZ', cut: 2 }); if ([0, 1, 3, 4, 5].includes((i + 5) % 7) && i) b.box(x - 0.006, x + 0.006, 0.752, 0.764, -0.13, -0.02, { skip: 'yz', cut: 2 }) }
  b.use('furn/oak', WALNUT).at(0, 0.97, -0.3, () => { b.box(-0.34, 0.34, 0, 0.24, -0.01, 0.01); b.use('matte', 0xf4ecd8); for (const s of [-1, 1]) b.box(s * 0.11 - 0.105, s * 0.11 + 0.105, 0.02, 0.29, 0.011, 0.014, { skip: 'z', cut: 2 }); b.tint(0x5a5248); if (t) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) b.box(s * 0.11 - 0.085, s * 0.11 + 0.085, 0.05 + i * 0.028, 0.055 + i * 0.028, 0.0142, 0.0146, { skip: 'zxXyY', cut: 2 }) }, 0, -0.25)
  b.use('furn/gilt').box(-0.1, 0.1, 0.9, 0.915, -0.128, -0.127, { skip: 'z', cut: 2 })
  const k = by(b, 7, 10, 16, 22); b.use('gloss', EB)
  for (const [x, z] of [[-0.6, -0.15], [0.6, -0.15], [-0.35, -1.55]] as const) b.at(x, 0, z, () => { b.lathe([[0.03, 0.06], [0.035, 0.1], [0.028, 0.14], [0.055, 0.42], [0.075, 0.5], [0.05, 0.53], [0.07, 0.56], [0.075, 0.67]], k); b.use('brass').ball(0, 0.03, 0, 0.032, 7); b.use('gloss', EB) })
  for (const s of [-0.07, 0.07]) b.rod([s, 0.12, -0.3], [s, 0.68, -0.34], 0.012, 5); b.box(-0.13, 0.13, 0.06, 0.13, -0.38, -0.26); b.use('brass'); for (const s of [-0.05, 0.05]) b.box(s - 0.014, s + 0.014, 0.05, 0.065, -0.26, -0.14, { cut: 2 })
  b.at(0, 0, 0.5, () => { b.use('gloss', EB).box(-0.38, 0.38, 0.4, 0.46, -0.17, 0.17); b.use('furn/damask', 0x7a2f35).box(-0.36, 0.36, 0.46, 0.5, -0.155, 0.155, { skip: 'y' }); b.use('gloss', EB); for (const x of [-0.33, 0.33]) for (const z of [-0.13, 0.13]) b.at(x, 0, z, () => b.lathe([[0.016, 0], [0.026, 0.3], [0.022, 0.4]], by(b, 5, 7, 9, 12))); b.solid(-0.38, 0.38, 0, 0.5, -0.17, 0.17); contact(b, 0, 0, 0.42, 0.22, 0.6) })
  b.solid(-0.75, 0.75, 0, 1.1, -1.05, 0.1); b.solid(-0.75, 0.25, 0, 1.1, -1.9, -1.05); contact(b, -0.1, -0.85, 0.75, 1.05, 0.7)
}
/** Gilt standing candelabrum on the newel: foliage stem, seven lights. */
function candelabrum(b: Builder) {
  const t = b.q.tier, n = by(b, 7, 11, 16, 24)
  b.use('furn/gilt').lathe([[0.15, 0], [0.15, 0.03], [0.1, 0.06], [0.05, 0.1], [0.045, 0.14], [0.085, 0.2], [0.1, 0.27], [0.06, 0.34], [0.03, 0.4], [0.03, 0.5], [0.055, 0.54], [0.03, 0.58], [0.022, 0.86], [0.05, 0.9], [0.05, 0.93], [0.02, 0.96]], n)
  const light = b.proto(() => { b.use('furn/gilt').lathe([[0.012, -0.05], [0.045, -0.01], [0.05, 0.01], [0.03, 0.015]], by(b, 5, 8, 11, 16)); b.use('lounge/crystal', 0xffe9c8).lathe([[0.03, 0.01], [0.055, 0.045], [0.056, 0.08], [0.03, 0.12], [0.012, 0.15], [0.001, 0.165]], by(b, 6, 9, 12, 18)) })
  for (const [k, y, r] of [[by(b, 4, 6, 6, 8), 0.5, 0.3], [by(b, 0, 3, 4, 5), 0.78, 0.19]]) for (let i = 0; i < k; i++) b.at(0, y, 0, () => {
    b.use('furn/gilt').tube([[0.02, -0.02, 0], [r * 0.45, -0.09, 0], [r * 0.95, -0.05, 0], [r, 0.07, 0]], 0.011, by(b, 3, 4, 5, 7)); if (t > 1) b.tube([[0.03, 0.06, 0], [r * 0.3, 0.1, 0], [r * 0.5, 0.03, 0], [r * 0.38, -0.02, 0], [r * 0.3, 0.03, 0]], 0.008, 4)
    b.stamp(light, r, 0.1, 0)
  }, (i / k) * 2 * PI + y)
  b.stamp(light, 0, 0.98, 0)
}
/** Settee with buttoned back, back at z = 0. */
function settee(b: Builder, w: number, cloth: number) {
  const k = by(b, 1, 2, 3, 3)
  b.use('furn/oak', MAHOGANY).box(-w / 2, w / 2, 0.14, 0.24, 0.06, 0.78, { skip: 'y' }); for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) for (const z of [0.13, 0.7]) b.at(x, 0, z, () => b.lathe([[0.025, 0], [0.04, 0.05], [0.03, 0.14]], 7))
  b.use('dining/leather', cloth)
  const roll = (x0: number, x1: number, pts: [number, number][]) => { const g = [x0, x1].map(x => pts.map(([z, y]) => [x, y, z] as [number, number, number])); b.sheet(g); for (const [x, s] of [[x0, -1], [x1, 1]] as const) { const m = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); for (let i = 0; i < pts.length; i++) { const e = pts[(i + 1) % pts.length], a: P3 = [x, pts[i][1], pts[i][0]], c: P3 = [x, e[1], e[0]], o: P3 = [x, m[1], m[0]]; if (s > 0) facet(b, o, a, c); else facet(b, o, c, a) } } }
  const arc = (cz: number, cy: number, r: number, a0: number, a1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cz + Math.cos(a) * r, cy + Math.sin(a) * r] as [number, number] }), n = by(b, 5, 8, 12, 18)
  roll(-w / 2 + 0.1, w / 2 - 0.1, [[0.76, 0.22], ...arc(0.7, 0.4, 0.07, 0, HP, k + 1), [0.2, 0.47]].reverse() as [number, number][])
  roll(-w / 2, w / 2, [[0.24, 0.4], [0.2, 0.68], ...arc(0.13, 0.74, 0.1, -0.4, PI + 0.3, n), [0.03, 0.2]].reverse() as [number, number][])
  for (const s of [-1, 1]) b.at(s * (w / 2 - 0.02), 0, 0.42, () => b.at(0, 0, 0, () => roll(-0.36, 0.36, [[0.07, 0.22], [0.07, 0.5], ...arc(0, 0.58, 0.1, -0.5, PI + 0.5, n), [-0.07, 0.5], [-0.07, 0.22]].reverse() as [number, number][]), HP))
  if (b.q.tier) { b.use('furn/gilt'); const c = Math.round(w / 0.2); for (let j = 0; j < 2; j++) for (let i = 0; i < c - j; i++) b.ball(-w / 2 + 0.2 + ((i + j * 0.5) * (w - 0.4)) / (c - 1), 0.55 + j * 0.12, 0.225 - j * 0.02, 0.011, 4) }
  b.solid(-w / 2 - 0.1, w / 2 + 0.1, 0, 0.8, 0, 0.8); contact(b, 0, 0.4, w / 2 + 0.05, 0.42, 0.9)
}
/** Three lift doors with bronze gates in a wall frame. */
function lifts(b: Builder, px: Papers) {
  const t = b.q.tier, gate = b.proto(() => {
    b.use('furn/oak', 0x8a6248).face([-0.5, 0, -0.55], [1, 0, 0], [0, 2.1, 0]); b.face([-0.5, 0, 0], [0, 0, -0.55], [0, 2.1, 0], 2); b.face([0.5, 0, -0.55], [0, 0, 0.55], [0, 2.1, 0], 2); b.face([-0.5, 2.1, -0.55], [1, 0, 0], [0, 0, 0.55], 2); b.face([-0.5, 0.004, 0], [1, 0, 0], [0, 0, -0.55], 2)
    b.use('lounge/crystal', 0xffe9c8).ball(0, 1.95, -0.3, 0.09, by(b, 6, 9, 12, 16)); b.use('hall/mirror', b.q.tier ? 0xffffff : 0x4a4e50).face([-0.3, 1.05, -0.545], [0.6, 0, 0], [0, 0.8, 0], 2)
    b.use('brass', 0xc8985a); const n = by(b, 6, 10, 12, 14); for (let i = 0; i <= n; i++) b.rod([-0.47 + (i * 0.94) / n, 0.04, -0.02], [-0.47 + (i * 0.94) / n, 2.06, -0.02], 0.008, by(b, 3, 4, 5, 6))
    for (const y of [0.05, 0.75, 1.5, 2.05]) b.box(-0.49, 0.49, y - 0.014, y + 0.014, -0.034, -0.006, { cut: 2 })
    if (t) for (let j = 0; j < 2; j++) for (let i = 0; i < n; i += 2) { const x = -0.47 + ((i + 1) * 0.94) / n, y = 0.4 + j * 1.38; b.tube([[x - 0.94 / n, y, -0.02], [x, y + 0.13, -0.02], [x + 0.94 / n, y, -0.02], [x, y - 0.13, -0.02]], 0.006, 3, true) }
    b.use('salon/white'); mould(b, [[0.5, 0], [0.5, 2.1], [-0.5, 2.1], [-0.5, 0]], frameProf(b, 0.1, 0.05).map(([o, d, k]) => [-o, d, k] as const), W, false)
  })
  const num = [0, 1, 2].map(i => i)
  for (const i of num) { const x = (i - 1) * 1.45; b.stamp(gate, x, 0, 0); b.use('furn/gilt').at(x, 2.34, 0.01, () => b.lathe([[0.14, 0], [0.13, 0.015], [0.1, 0.02]], by(b, 10, 16, 24, 32), 1, 1, PI, 0), 0, HP); px.put(x, 2.36, 0.036, 0.15, 0.08, plateD) }
}
const plateD = (a: CanvasRenderingContext2D, w: number, h: number) => { a.fillStyle = '#efe2c2'; a.fillRect(0, 0, w, h); a.fillStyle = '#33241a'; a.font = `bold ${h * 0.6}px Georgia`; a.fillText('D', w / 2, h / 2) }
/** Woven hunt in a wood: paler blues and greens of an Aubusson, border of fruit and leaves. */
function tapestry(a: CanvasRenderingContext2D, w: number, h: number) {
  const R = (i: number) => hash(i * 1.37 + 5)
  a.fillStyle = '#5a3a2a'; a.fillRect(0, 0, w, h)
  a.save(); a.beginPath(); a.rect(24, 24, w - 48, h - 48); a.clip()
  const g = a.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9db0ae'); g.addColorStop(0.42, '#c9c19a'); g.addColorStop(0.5, '#8f9a6c'); g.addColorStop(1, '#4b5638'); a.fillStyle = g; a.fillRect(0, 0, w, h)
  for (let l = 0; l < 3; l++) { a.fillStyle = ['#8ea397', '#75896d', '#5d7350'][l]; for (let i = 0; i < 22; i++) { a.beginPath(); a.ellipse(R(i + l * 40) * w, h * (0.43 + l * 0.05) - R(i + 9 + l * 31) * 16, 12 + 18 * R(i + 3), 10 + 14 * R(i + 7), 0, 0, 7); a.fill() } }
  // Chateau in the distance.
  a.fillStyle = '#b9ad90'; a.fillRect(184, h * 0.3, 44, 26); for (const x of [180, 200, 222]) { a.fillRect(x, h * 0.24, 9, 36); a.beginPath(); a.fillStyle = '#6f7f88'; a.moveTo(x - 2, h * 0.24); a.lineTo(x + 4.5, h * 0.13); a.lineTo(x + 11, h * 0.24); a.fill(); a.fillStyle = '#b9ad90' }
  for (const [x, s] of [[52, 1.1], [112, 0.75], [292, 0.8], [350, 1.15]]) {
    a.strokeStyle = '#4a3a28'; a.lineWidth = 9 * s; a.beginPath(); a.moveTo(x, h * 0.82); a.quadraticCurveTo(x + 8 * s, h * 0.5, x - 4 * s, h * 0.12); a.stroke(); a.lineWidth = 4 * s; a.beginPath(); a.moveTo(x + 3, h * 0.45); a.lineTo(x + 26 * s, h * 0.25); a.moveTo(x + 2, h * 0.5); a.lineTo(x - 24 * s, h * 0.28); a.stroke()
    for (let i = 0; i < 80; i++) { a.fillStyle = ['#3f5238', '#566b42', '#728353', '#8b9460'][i % 4]; a.beginPath(); a.ellipse(x + (R(i + x) - 0.5) * 92 * s, h * (0.06 + 0.34 * R(i + x + 50)), 4 + 4 * R(i), 2.4 + 2 * R(i + 1), R(i) * 3, 0, 7); a.fill() }
  }
  const horse = (x: number, y: number, k: number, c: string, coat: string, d: number) => {
    a.save(); a.translate(x, y); a.scale(k * d, k); a.fillStyle = c; a.beginPath(); a.ellipse(0, 0, 21, 10, 0, 0, 7); a.fill(); a.beginPath(); a.moveTo(12, -5); a.quadraticCurveTo(22, -24, 30, -26); a.lineTo(41, -18); a.lineTo(39, -14); a.lineTo(31, -16); a.quadraticCurveTo(27, -2, 19, 5); a.fill()
    a.strokeStyle = c; a.lineWidth = 4; for (const [p, q, r] of [[14, 24, 20], [10, 8, 24], [-14, -22, 22], [-10, -6, 25]]) { a.beginPath(); a.moveTo(p, 5); a.quadraticCurveTo(q + 4, 14, q, r); a.stroke() } a.lineWidth = 5; a.beginPath(); a.moveTo(-20, -3); a.quadraticCurveTo(-32, 0, -31, 16); a.stroke()
    a.fillStyle = coat; a.beginPath(); a.moveTo(-7, -7); a.lineTo(-5, -28); a.lineTo(7, -28); a.lineTo(9, -6); a.fill(); a.strokeStyle = coat; a.lineWidth = 5; a.beginPath(); a.moveTo(2, -8); a.lineTo(7, 8); a.stroke(); a.lineWidth = 4; a.beginPath(); a.moveTo(4, -24); a.lineTo(16, -14); a.stroke()
    a.fillStyle = '#d8b48c'; a.beginPath(); a.arc(1, -32, 4, 0, 7); a.fill(); a.fillStyle = '#4a2a24'; a.beginPath(); a.ellipse(1, -36, 9, 2.5, 0, 0, 7); a.fill(); a.fillStyle = '#e8dcc0'; a.beginPath(); a.ellipse(-7, -39, 7, 2.5, -0.5, 0, 7); a.fill(); a.restore()
  }
  horse(168, h * 0.62, 0.95, '#d8ccb0', '#8c3a34', 1); horse(232, h * 0.58, 0.85, '#6a4630', '#46608a', 1); horse(94, h * 0.66, 1.05, '#8a5a38', '#a8843c', 1)
  // Hounds and the stag.
  a.fillStyle = '#e0d2b4'; for (const [x, y] of [[252, 0.76], [272, 0.79], [236, 0.81], [290, 0.755]]) { a.beginPath(); a.ellipse(x, h * y, 11, 4, -0.12, 0, 7); a.fill(); a.beginPath(); a.arc(x + 12, h * y - 4, 3.5, 0, 7); a.fill(); a.strokeStyle = '#e0d2b4'; a.lineWidth = 2; for (const q of [-9, -5, 6, 10]) { a.beginPath(); a.moveTo(x + q, h * y + 2); a.lineTo(x + q * 1.5, h * y + 11); a.stroke() } }
  a.fillStyle = '#8c5c34'; a.beginPath(); a.ellipse(322, h * 0.67, 17, 8, -0.15, 0, 7); a.fill(); a.beginPath(); a.moveTo(332, h * 0.66); a.lineTo(342, h * 0.5); a.lineTo(352, h * 0.53); a.lineTo(340, h * 0.69); a.fill(); a.strokeStyle = '#8c5c34'; a.lineWidth = 3; for (const q of [-12, -8, 10, 14]) { a.beginPath(); a.moveTo(322 + q, h * 0.7); a.lineTo(322 + q * 1.5, h * 0.82); a.stroke() } a.strokeStyle = '#5a3c24'; a.lineWidth = 1.8; for (const s of [-1, 1]) { a.beginPath(); a.moveTo(343, h * 0.5); a.quadraticCurveTo(343 + s * 12, h * 0.44, 343 + s * 9, h * 0.35); a.moveTo(343 + s * 8, h * 0.44); a.lineTo(343 + s * 15, h * 0.38); a.stroke() }
  for (let i = 0; i < 70; i++) { a.fillStyle = ['#7c8a50', '#a8a468', '#b06a4c', '#d8c890'][i % 4]; a.beginPath(); a.arc(R(i + 200) * w, h * (0.84 + 0.14 * R(i + 300)), 1.6 + 2 * R(i), 0, 7); a.fill() }
  a.restore()
  for (let i = 0; i < 74; i++) { const u = i / 74, e = 12, p = u * 2 * (w + h), [x, y] = p < w ? [p, e] : p < w + h ? [w - e, p - w] : p < 2 * w + h ? [p - w - h, h - e] : [e, p - 2 * w - h]; a.fillStyle = ['#a8843c', '#7c8a58', '#b0584a', '#d0b878'][i % 4]; a.beginPath(); a.ellipse(x, y, 5.5, 3.5, i, 0, 7); a.fill() }
  a.strokeStyle = '#c8a860'; a.lineWidth = 2; a.strokeRect(22, 22, w - 44, h - 44); a.strokeRect(3, 3, w - 6, h - 6)
  a.globalAlpha = 0.07; a.fillStyle = '#20140c'; for (let i = 0; i < w; i += 2) a.fillRect(i, 0, 1, h); a.globalAlpha = 1
}
let playing = false

export default station('reception', {
  size, mood: 'salon',
  people: [
    { kind: 'musician', x: 6.5, y: 0, z: -9.3, yaw: -2.7, pose: 'sit', seat: 0.45, seed: 401 },
    { kind: 'lady', x: -2.5, y: 0, z: -2.3, yaw: -2.2, pose: 'stand', seed: 402, dress: 'evening' },
    { kind: 'gentleman', x: -3.0, y: 0, z: -3.2, yaw: 1.1, pose: 'stand', seed: 403, dress: 'evening' },
    { kind: 'steward', x: -6.7, y: 0, z: 6.2, yaw: PI, pose: 'walk', path: [[-3.6, -4.1], [-3.6, 4.1], [-3.6, 9.5]], speed: 0.8, seed: 404 },
    { kind: 'musician', x: 4.5, y: 0, z: -10.1, yaw: -2.5, pose: 'violin', seed: 405 },
    { kind: 'lady', x: 2.3 - 0.72, y: 0, z: 7.42, yaw: 0, pose: 'sit', seat: 0.45, seed: 406, dress: 'evening' },
    { kind: 'gentleman', x: 2.3 + 0.72, y: 0, z: 7.42, yaw: PI, pose: 'sit', seat: 0.45, seed: 407, dress: 'evening' },
    { kind: 'lady', x: -1.5, y: 0, z: -7.42 - 0.72, yaw: HP, pose: 'sit', seat: 0.45, seed: 408, dress: 'evening' },
    { kind: 'gentleman', x: 5.6, y: 0, z: 5, yaw: PI, pose: 'stand', seed: 409, dress: 'evening' },
    { kind: 'lady', x: -1.5, y: 0, z: 11.82 - 0.72, yaw: HP, pose: 'sit', seat: 0.45, seed: 410, dress: 'evening' },
  ],
  *build(b, ctx) {
    playing = false
    const t = b.q.tier, px = new Papers(b, 2, 2, 128), weave = new Papers(b, 1, 1, 1024, 'tapestry'), ox = b.origin[0], oy = b.origin[1]
    b.cutDefault = by(b, 2.2, 1.4, 1, 0.75)
    base(b, room, 'reception/carpet', 0xffffff, 'carpet', 'dining/plaster', 0xfffaf0, S + 0.1)
    const wood = { mat: 'salon/white', tint: W, field: 0xfffdf6, pitch: 1.05 }
    const lozenge = (x: number, y = 1.72) => { if (!t) return; b.use('salon/white'); mould(b, [[x + 0.24, y], [x, y + 0.5], [x - 0.24, y], [x, y - 0.5]], frameProf(b, 0.045, 0.022), W); if (t > 1) { mould(b, rect(x - 0.085, x + 0.085, y - 0.085, y + 0.085), frameProf(b, 0.03, 0.03), W) } }
    const loz = (x0: number, x1: number) => { const n = Math.max(1, Math.round((x1 - x0) / 1.05)), p = (x1 - x0) / n; for (let i = 0; i < n; i++) lozenge(x0 + (i + 0.5) * p) }
    // ---- aft wall: staircase, saloon doors, lifts ----
    on(b, room, 'x', 0, () => {
      const LC = 8.4, gaps = [[-S - 0.1, S + 0.1, 0, H], [3.35, 5.15, 0, 2.2], [-5.15, -3.35, 0, 2.2], [LC - 2.1, LC + 2.1, 0, 2.62]] as const
      wainscot(b, -Z, Z, H, { ...wood, gaps, cornice: false })
      for (const [a, c] of [[-Z, -5.15], [-3.35, -S - 0.1], [S + 0.1, 3.35], [5.15, LC - 2.1], [LC + 2.1, Z]]) loz(a, c)
      b.use('salon/white'); for (const [a, c] of [[-Z, -S - 0.1], [S + 0.1, Z]]) line(b, a, c, H - 0.15, CORNICE, W)
      for (const s of [-1, 1]) b.at(s * 4.25, 0, 0, () => { door(b, 1.8, 2.2, { wood: 0xf4ead6, mat: 'salon/white', glass: 0xffe2b0 }) })
      b.at(LC, 0, 0, () => { b.use('salon/white', W); for (const x of [-2.1, -0.95, 0.5, 1.95]) b.box(x, x + [0.15, 0.45, 0.45, 0.15][[-2.1, -0.95, 0.5, 1.95].indexOf(x)], 0, 2.1, -0.02, 0.012, { skip: 'yz' }); b.face([-2.1, 2.1, 0.01], [4.2, 0, 0], [0, 0.52, 0]); lifts(b, px) })
      for (const x of [-9.6, -6.5, 5.6, 12.3]) b.at(x - 0.0, 1.75, 0.02, () => sconce(b, 0xffd9a8))
    })
    yield
    // ---- forward wall and casing ----
    on(b, room, 'X', 0, () => { wainscot(b, -Z, -CZ, H, { ...wood, gaps: [[-5, -3.5, 0, 2.15]] }); wainscot(b, CZ, Z, H, { ...wood, gaps: [[3.5, 5, 0, 2.15]] }); for (const [a, c] of [[-Z, -5], [5, Z]]) loz(a, c); for (const s of [-1, 1]) b.at(s * 4.25, 0, 0, () => door(b, 1.5, 2.15, { wood: 0xf4ead6, mat: 'salon/white', glass: 0xf6ecd0 })) })
    b.at(CX, 0, 0, () => {
      wainscot(b, -CZ, CZ, H, { ...wood, pitch: 0.96, gaps: [[-1.72, 1.72, 0.94, 2.86]] })
      b.use('furn/oak', 0x6a4a38).face([-1.72, 0.94, 0.005], [3.44, 0, 0], [0, 1.92, 0]); b.use('furn/gilt'); mould(b, rect(-1.72, 1.72, 0.94, 2.86), [[0, 0.01, 0.6], [0, 0.05, 1.1], [0.05, 0.03, 0.85], [0.09, 0.045, 1.05], [0.12, 0.008, 0.7]], 0xffffff)
      weave.put(0, 1.9, 0.012, 3.19, 1.72, tapestry)
      b.at(0, 0, 0.02, () => settee(b, 2.1, 0x35543f)); for (const s of [-1, 1]) b.at(s * 2.08, 1.9, 0.02, () => sconce(b, 0xffd9a8))
    }, -HP)
    for (const s of [1, -1]) b.at((CX + X) / 2, 0, s * CZ, () => { const h = (X - CX) / 2; wainscot(b, -h, h, H, { ...wood, pitch: 1.05 }); loz(-h, h); for (const x of [-1.6, 1.6]) b.at(x, 1.85, 0.02, () => sconce(b, 0xffd9a8)) }, s > 0 ? 0 : PI)
    b.solid(CX, X, 0, H, -CZ, CZ)
    yield
    // ---- windows to the sea ----
    const glass = SKY[ctx.sky.time], win = b.proto(() => {
      const w = 1.5, y = 0.95, h = 1.72
      b.use('salon/pane', glass).face([-w / 2, y, -0.12], [w, 0, 0], [0, h, 0], 3); b.use('salon/white'); mould(b, rect(-w / 2, w / 2, y, y + h), [[0, 0.03, 1], [0, -0.12, 0.72]], W)
      b.tint(W); for (const x of [-w / 6, w / 6]) b.box(x - 0.025, x + 0.025, y, y + h, -0.12, -0.05, { skip: 'zyY', cut: 2 }); b.box(-w / 2, w / 2, y + 1.2, y + 1.25, -0.12, -0.05, { skip: 'zxX', cut: 2 })
      mould(b, rect(-w / 2 - 0.13, w / 2 + 0.13, y - 0.1, y + h + 0.13), frameProf(b, 0.13, 0.055), W); b.tint(W).box(-w / 2 - 0.16, w / 2 + 0.16, y - 0.06, y, 0, 0.1, { skip: 'z' })
      for (const s of [-1, 1]) curtain(b, s * (w / 2 + 0.2), s * 0.28, 0.1, y + h + 0.1, 0.13, 0x9a5a58, 0.4)
      b.use('furn/gilt').rod([-w / 2 - 0.25, y + h + 0.13, 0.13], [w / 2 + 0.25, y + h + 0.13, 0.13], 0.018, by(b, 4, 6, 8, 10)); for (const s of [-1, 1]) b.ball(s * (w / 2 + 0.28), y + h + 0.13, 0.13, 0.035, by(b, 5, 7, 10, 14))
    })
    for (const k of ['z', 'Z'] as const) { on(b, room, k, 0, () => wainscot(b, -X, X, H, { ...wood, gaps: [-5.4, -1.5, 2.3, 6].map(x => { const c = k === 'z' ? x : -x; return [c - 0.75, c + 0.75, 0.95, 2.67] as const }) })); for (const x of [-5.4, -1.5, 2.3, 6]) { on(b, room, k, x, () => b.stamp(win, 0, 0, 0)); daylight(b, ctx, x, 1.8, k === 'z' ? 0.8 - Z : Z - 0.8, 0.7, 4) } }
    yield
    // ---- staircase ----
    b.solid(-X - 0.14, -X, 0, H, -WELL, -S - 0.1); b.solid(-X - 0.14, -X, 0, H, S + 0.1, WELL)
    b.use('stair/oak'); const OK = 0xf2e4d0
    for (let i = 0; i < N; i++) {
      const x = -6.95 - i * GO, y = (i + 1) * RISE
      b.use('stair/oak', OK).face([x, y - RISE, S], [0, 0, -2 * S], [0, RISE, 0], 1.5); b.face([x - GO, y, S], [GO, 0, 0], [0, 0, -2 * S], 1.5)
      b.at(x, y, 0, () => mould(b, [[S, 0], [-S, 0]], [[-0.03, 0, 0.7], [-0.02, 0.022, 1.1], [0, 0.02, 1.1], [0.001, 0, 1]], OK, false), HP)
      for (const s of [-1, 1]) b.at(0, 0, s * S, () => b.face(s > 0 ? [x - GO, 0, 0] : [x, 0, 0], [s * GO, 0, 0], [0, y, 0], 1), s > 0 ? 0 : 0)
    }
    b.floor(XL, -6.95, -S, S, L, 0, 'x', 'wood'); b.floor(XW, XL, -WELL, WELL, L, L, 'x', 'wood'); b.floor(-6.95, -6.7, -S, S, 0.1, 0, 'x', 'wood')
    b.wall(XW, -WELL, XW, WELL, 0, TOP); for (const s of [-1, 1]) b.wall(XW, s * WELL, XL, s * WELL, 0, TOP)
    b.use('furn/oak', 0xd0b898).face([XW, L, WELL], [XL - XW, 0, 0], [0, 0, -2 * WELL])
    // Side flights that go on to the upper deck.
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const x = XL + i * 0.3, y = L + (i + 1) * 0.16, z0 = s > 0 ? S + 0.12 : -WELL, z1 = s > 0 ? WELL : -S - 0.12; b.use('stair/oak', OK).face([x, y - 0.16, z0], [0, 0, z1 - z0], [0, 0.16, 0], 1.5); b.face([x, y, z1], [0.3, 0, 0], [0, 0, z0 - z1], 1.5); if (s > 0) b.face([x + 0.3, L, z0], [-0.3, 0, 0], [0, y - L, 0], 2); else b.face([x, L, z1], [0.3, 0, 0], [0, y - L, 0], 2); b.at(x, y, (z0 + z1) / 2, () => mould(b, [[(z1 - z0) / 2, 0], [-(z1 - z0) / 2, 0]], [[-0.03, 0, 0.7], [-0.02, 0.022, 1.1], [0, 0.02, 1.1]], OK, false), -HP) }
    for (const s of [-1, 1]) { b.use('stair/oak', OK); const z = s * (S + 0.12); b.face(s > 0 ? [-X, 0, z - 0.02] : [XL, 0, z + 0.02], [s > 0 ? XL + X : -X - XL, 0, 0], [0, L, 0]); b.solid(XL, -X, 0, TOP, Math.min(z, s * WELL), Math.max(z, s * WELL)) }
    b.use('furn/oak', 0xd8c09c)
    b.at(XW, 0, 0, () => b.at(0, L, 0, () => { wainscot(b, -WELL, WELL, TOP - L, { mat: 'furn/oak', tint: 0xd8c09c, low: 0xc8ae8a, pitch: 1.16 }); b.at(0, 1.02, 0.03, () => { b.use('furn/gilt'); mould(b, rect(-0.62, 0.62, 0, 1.5), frameProf(b, 0.09, 0.05), 0xffffff); b.use('hall/mirror', b.q.tier ? 0xffffff : 0x4a4e50).face([-0.56, 0.06, 0.01], [1.12, 0, 0], [0, 1.38, 0], 2) }) }), HP)
    for (const s of [-1, 1]) b.at((XW - X) / 2, L, s * WELL, () => wainscot(b, -(-X - XW) / 2, (-X - XW) / 2, TOP - L, { mat: 'furn/oak', tint: 0xd8c09c, low: 0xc8ae8a, pitch: 1.3 }), s > 0 ? PI : 0)
    b.use('salon/white', W).face([XW, TOP, -WELL], [-X - XW, 0, 0], [0, 0, 2 * WELL]); b.face([-X - 0.14, H, -WELL], [0, 0, 2 * WELL], [0, TOP - H, 0].map(v => v) as unknown as P3); b.box(-X - 0.14, -X + 0.02, H - 0.2, H + 0.02, -S - 0.1, S + 0.1, { skip: 'zZ' })
    b.face([-X - 0.14, L, -WELL], [0, 0, WELL - S - 0.1], [0, H - L, 0]); b.face([-X - 0.14, L, S + 0.1], [0, 0, WELL - S - 0.1], [0, H - L, 0])
    b.at(-X - 0.14, 0, 0, () => { b.use('salon/white'); for (const x of [-1.93, 0, 1.93]) mould(b, rect(x - 0.82, x + 0.82, H + 0.3, TOP - 0.3), frameProf(b, 0.07, 0.03), W); line(b, -WELL, WELL, TOP - 0.15, CORNICE, W); line(b, -WELL, WELL, H + 0.03, [[0, 0, 0.6], [0.02, 0.04, 1.05], [0.07, 0.03, 0.9], [0.09, 0, 0.7]], W) }, -HP)
    for (const s of [-1, 1]) { b.box(-X - 0.14, -X + 0.03, 0, H, Math.min(s * (S + 0.02), s * (S + 0.12)), Math.max(s * (S + 0.02), s * (S + 0.12)), { skip: 'yY' }) }
    yield
    {
      const art = ironwork(t > 2 ? 8 : 6), flower = b.proto(() => { b.use('stair/gilt').ball(0, 0, 0, 0.32, t > 2 ? 8 : 5); for (let i = 0; i < 6; i++) for (const f of [0, PI]) b.at(0, 0, 0, () => b.at(0, 0, 0, () => { const q: P3[] = [[0, 0.15, 0.05], [0.3, 0.68, 0], [0, 1.05, -0.05], [-0.3, 0.68, 0]], e: P3 = [0, 0.62, 0.24]; for (let j = 0; j < 4; j++) facet(b, e, q[j], q[(j + 1) % 4]) }, 0, 0, (i * PI) / 3), f) })
      const sl = (x: number) => 0.17 + ((-6.95 - x) * RISE) / GO
      for (const s of [-1, 1]) balustrade(b, [[-7.1, sl(-7.1), s * (S - 0.06)], [XL + 0.08, sl(XL + 0.08), s * (S - 0.06)]], flower, art)
      balustrade(b, [[-7.25, sl(-7.25), 0], [XL + 0.08, sl(XL + 0.08), 0]], flower, art)
      for (const [x, z, y, h] of [[-6.98, S - 0.06, 0, 1.22], [-6.98, 0.06 - S, 0, 1.22], [-6.98, 0, 0, 1.12], [XL, S - 0.06, L, 1.1], [XL, 0.06 - S, L, 1.1], [XL, 0, L, 1.05]] as const) {
        b.use('stair/oak', OK).box(x - 0.1, x + 0.1, y, y + h, z - 0.1, z + 0.1, { skip: 'yY' }); b.box(x - 0.13, x + 0.13, y, y + 0.18, z - 0.13, z + 0.13, { skip: 'y' }); b.box(x - 0.14, x + 0.14, y + h, y + h + 0.05, z - 0.14, z + 0.14)
        for (let i = 0; i < 4 && t; i++) b.at(x, y, z, () => b.at(0, 0, 0.1, () => { b.use('stair/oak'); mould(b, rect(-0.065, 0.065, 0.26, h - 0.08), frameProf(b, 0.025, 0.014), OK) }), i * HP)
        if (z) { b.use('stair/oak', OK).at(x, y + h + 0.05, z, () => b.lathe([[0.06, 0], [0.04, 0.03], [0.085, 0.1], [0.09, 0.15], [0.05, 0.22], [0.02, 0.26], [0.001, 0.3]], by(b, 7, 10, 16, 22))) }
        b.solid(x - 0.14, x + 0.14, y, y + h, z - 0.14, z + 0.14)
      }
      b.solid(XL, -7, 0, TOP, -0.05, 0.05)
      b.at(-6.98, 1.17, 0, () => candelabrum(b)); b.lamp(-6.5, 1.9, 0, 1.3, 0xffd09c, 4)
    }
    b.stamp(b.proto(() => fitting(b, 0, 0, 0, 0.2, 0)), (XW - X) / 2, TOP, 0); b.lamp((XW - X) / 2, TOP - 1.3, 0, 2, 0xffe2c4, 5.5); b.lamp(XL + 1, 2.9, 0, 1, 0xffe2c4, 4)
    yield
    // ---- ceiling beams, columns and lamps ----
    b.use('salon/white', W)
    const beam = (x0: number, x1: number, z0: number, z1: number) => b.box(x0, x1, H - 0.16, H, z0, z1, { skip: 'Y' })
    for (const z of [-9.67, -5.2, 5.2, 9.67]) beam(-X, X, z - 0.14, z + 0.14)
    for (const x of [-4.1, CX - 0.14]) for (const [a, c] of [[-Z, -9.81], [-9.53, -5.34], [-5.06, 5.06], [5.34, 9.53], [9.81, Z]]) beam(x - 0.13, x + 0.13, a, c)
    const col = b.proto(() => post(b, H - 0.16, 0.13, 'salon/white', W))
    for (const z of [-9.67, -5.2, 5.2, 9.67]) for (const x of [-4.1, CX - 0.14, 5.2]) { b.stamp(col, x, 0, z); b.solid(x - 0.17, x + 0.17, 0, H, z - 0.17, z + 0.17) }
    for (const x of [-6.1, -1.7, 3.2, 6.6]) for (const z of [-11.8, -7.44, 7.44, 11.8]) fitting(b, x, H - 0.01, z, 0.17, 1.25, 0xffe2c4, 6)
    for (const [x, z] of [[-5.9, -3], [-5.9, 3], [-1.7, -2.7], [-1.7, 2.7], [-1.7, 0], [3.2, -3.8], [3.2, 3.8], [6.9, -3.8], [6.9, 3.8]]) fitting(b, x, H - 0.01, z, 0.17, 1.15, 0xffe2c4, 6)
    for (const s of [-1, 1]) b.lamp(CX - 1.1, 1.9, s * 1.9, 0.6, 0xffe2c0, 3)
    yield
    // ---- furniture ----
    const chairs = [0xb9706a, 0x6e8a8e].map(c => b.proto(() => caneChair(b, c))), tab = b.proto(() => teaTable(b)), cp = b.proto(() => cup(b))
    const vase = b.proto(() => { b.use('furn/silver').lathe([[0.035, 0], [0.015, 0.02], [0.028, 0.08], [0.022, 0.12], [0.03, 0.14]], by(b, 6, 9, 12, 16)); bouquet(b, 0.12, [0xf4d8cc, 0xd87a84, 0xf6ecd8], 0.55, 3, false) })
    for (const x of [-5.4, -1.5, 2.3, 6]) for (const z of [-11.82, -7.42, 7.42, 11.82]) {
      if (x === 6 && z === -11.82 || x === -5.4 && z === -7.42) continue
      const k = Math.round(x + z) & 1
      b.stamp(tab, x, 0, z); b.stamp(vase, x, 0.701, z); b.solid(x - 0.34, x + 0.34, 0, 0.7, z - 0.34, z + 0.34)
      for (let i = 0; i < 4; i++) { const a = i * HP, cx = x + Math.cos(a) * 0.74, cz = z + Math.sin(a) * 0.74; b.stamp(chairs[k], cx, 0, cz, -(a + PI) + (hash(i + x * z) - 0.5) * 0.5); b.solid(cx - 0.28, cx + 0.28, 0, 0.9, cz - 0.28, cz + 0.28); if (t && hash(i * 3 + x + z) > 0.3) b.stamp(cp, x + Math.cos(a + 0.2) * 0.25, 0.702, z + Math.sin(a + 0.2) * 0.25) }
      yield
    }
    b.at(6.05, 0, -11.82, () => grand(b), -HP); b.solid(5.9, 7.95, 0, 1.1, -12.6, -11.05); b.stamp(chairs[0], 6.5, 0, -9.3, 2.7)
    for (const [x, z, s] of [[-7.45, 2.35, 1], [-7.45, -2.35, 2], [7.6, -7.4, 3], [7.6, 13.4, 5], [-7.6, 13.4, 6], [-7.6, -13.4, 7], [0.35, 3.1, 8], [0.35, -3.1, 9]] as const) { b.at(x, 0, z, () => palm(b, 1.75, s)); b.solid(x - 0.22, x + 0.22, 0, 1.3, z - 0.22, z + 0.22) }
    weave.done(0xc8c0b4); px.done()
    // ---- doors and things to use ----
    exit(b, ctx, 'reception', X, 4.25); exit(b, ctx, 'reception', X, -4.25)
    for (const s of [-1, 1]) b.interact({ id: 'saloon', x: -X, y: 1.1, z: s * 4.25, r: 1.9, label: 'Zum Speisesaal', on: () => { ctx.sound.play('door', { volume: 0.5 }); void travel(ctx, 'dining') } })
    b.interact({ id: 'lift', x: -X, y: 1.1, z: -8.4, r: 2, label: 'Aufzug zum Bootsdeck', on: () => { ctx.sound.play('lift'); void travel(ctx, 'lift') } })
    b.interact({ id: 'stairs', x: XL - 0.7, y: L + 1, z: 0, r: 1.7, label: 'Die Haupttreppe hinauf', on: () => void travel(ctx, 'stair') })
    b.interact({ id: 'piano', x: 5.5, y: 1, z: -11.82, r: 2.5, label: 'Flügel spielen lassen', on: () => { playing = !playing; ctx.sound.music(playing ? 'waltz' : null, { volume: 0.7, x: ox + 6.6, y: oy + 1, z: -11.8 }) } })
    b.spot('reception', -1.0, 0, 4.1, -2.52, -0.04)
    b.spot('reception/Flügel im Empfangssalon', 3.6, 0, -12.5, 0.2, -0.16)
    yield* settle(b, room, (x, y, z, ny) => (x < -X ? 0.86 : 1) * (y > H - 0.17 && ny < -0.8 ? 0.94 : 1) * (x > CX - 1 && Math.abs(z) < CZ + 0.8 && y < 0.05 ? 0.85 : 1))
  },
  leave(ctx) { if (playing) { playing = false; ctx.sound.music(null) } },
})
