/** A-la-carte restaurant: fawn walnut and gilt, pink lamps, with its reception, a look into galley and pantry, and doors to the café. */
import type { Builder } from '../../core/kit.ts'
import { material } from '../../core/kit.ts'
import { bergere, bouquet, cloth, contact, cover, crest, hash, mould, palm, panel, rect, roundTable, sconce, sideChair, tableLamp, type P3, type Prof } from '../../world/furniture.ts'
import { bowl } from '../../world/lounge.ts'
import { travel } from '../../play/travel.ts'
import { exit, shell, station } from '../room.ts'
import { FILL, bulb, counter, range, shelves, table } from '../props.ts'
import { BEAD, CORNICE, HP, RAIL, by, daylight, line, onWall, oval, shade, sprig } from '../gala.ts'

material('restaurant/walnut', { meters: 0.85, bump: 0.3, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float w=fbm(p*vec2(3.,2.),vec2(3.,2.)), v=fbm(p*vec2(5.,2.)+w,vec2(5.,2.)), k=.5+.5*sin((p.x*2.+w*2.6+v*.8)*12.566), f=vn(p*vec2(150.,9.),vec2(150.,9.));
  c=mix(vec3(.40,.232,.120),vec3(.56,.365,.205),.38*k+.4*v+.2*f); c*=.88+.16*f; h=f*.0004; r=.30+.1*v; m=0.;
}` })
/** Rose trellis on a deeper rose. */
material('restaurant/carpet', { meters: 0.9, bump: 0.35, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 g=vec2(p.x+p.y,p.x-p.y)*2., f=fract(g)-.5; float n=fbm(p*6.,vec2(6.)); c=mix(vec3(.34,.115,.13),vec3(.40,.15,.155),n);
  float l=.5-max(abs(f.x),abs(f.y)), wv=l-.035-.012*sin((f.x+f.y)*37.7); c=mix(c,vec3(.66,.46,.38),1.-smoothstep(.008,.022,abs(wv)));
  float a=atan(f.y,f.x), q=length(f), ro=q-.135*(1.+.16*cos(a*5.)); c=mix(c,vec3(.70,.40,.37),1.-smoothstep(0.,.02,ro)); float s=abs(fract(q*16.-a*.318)-.5); c=mix(c,vec3(.54,.24,.23),(1.-smoothstep(.1,.2,s))*(1.-smoothstep(-.02,0.,ro)));
  vec2 k=.5-abs(f); float kn=length(k)-.07; c=mix(c,vec3(.72,.56,.40),1.-smoothstep(0.,.015,kn)); float lf=abs(q-.20)-.016; c=mix(c,vec3(.34,.27,.19),(1.-smoothstep(0.,.014,lf))*step(.25,cos(a*4.)));
  float t=vn(p*190.,vec2(190.)); c*=.72+.44*t; h=t*.0026; r=.97; m=0.;
}` })
material('restaurant/pane', { kind: 'lit', meters: 0.6, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 g=vec2(p.x+p.y,p.x-p.y)*3., i=floor(g), f=fract(g); float n=hash(mod(i,6.)+2.), w=fbm(p*6.,vec2(6.)); c=mix(vec3(.84,.83,.76),vec3(1.,.97,.90),n)*(.84+.26*w);
  vec2 e=min(f,1.-f); c*=mix(.14,1.,smoothstep(.022,.05,min(e.x,e.y))); h=0.; r=.2; m=0.;
}` })

const X = 9.15, Z = 6.85, H = 3.05, S1 = 12.2, R1 = 17.2, RZ = 4.5, K = 1.15, WOOD = 'restaurant/walnut'
const ROSE = 0xd88a8a, PINK = 0xff9ab8, GILT = 0xffe0a4, WHITE = 0xf6eedf, N = 6, P = (2 * X) / N
type Proto = ReturnType<Builder['proto']>
/** x, z, covers, heading of the first chair. */
const TABLES: [number, number, number, number][] = [
  ...[-7.55, -4.58, -1.5, 1.5, 4.58, 7.55].map((x): [number, number, number, number] => [x, -5.75, 2, 0]), ...[-7.55, -4.58, 4.58, 7.55].map((x): [number, number, number, number] => [x, 5.75, 2, 0]),
  ...[-6.7, -2.3, 2.3, 6.7].flatMap((x): [number, number, number, number][] => [[x, -3.15, 4, 0.785], [x, 3.15, 4, 0.785]]),
]
const CHAIR = 0.8

export default station('restaurant', {
  size: [-X, R1, H, -Z, Z], mood: 'salon', x: -33,
  people: [
    { kind: 'lady', x: 1.5 - CHAIR, y: 0, z: -5.75, yaw: 0, pose: 'sit', seed: 71, dress: 'evening' },
    { kind: 'gentleman', x: 1.5 + CHAIR, y: 0, z: -5.75, yaw: Math.PI, pose: 'sit', seed: 72, dress: 'evening' },
    { kind: 'steward', x: 3.4, y: 0, z: 1.5, yaw: -0.5, pose: 'stand', seed: 73 },
    { kind: 'lady', x: 2.3 + 0.97 * 0.7071, y: 0, z: -3.15 + 0.97 * 0.7071, yaw: -2.356, pose: 'sit', seed: 74, dress: 'evening' },
    { kind: 'gentleman', x: 2.3 - 0.97 * 0.7071, y: 0, z: -3.15 - 0.97 * 0.7071, yaw: 0.785, pose: 'sit', seed: 75, dress: 'evening' },
    { kind: 'steward', x: -1.0, y: 0, z: -0.4, yaw: Math.PI, pose: 'walk', path: [[3.5, -0.4], [-6.5, -0.4]], speed: 0.7, seed: 76 },
    { kind: 'steward', x: 10.6, y: 0, z: -4.25, yaw: -HP, pose: 'work', seed: 77 },
    { kind: 'lady', x: -6.7 - 0.97 * 0.7071, y: 0, z: 3.15 - 0.97 * 0.7071, yaw: 0.785, pose: 'sit', seed: 78, dress: 'evening' },
    { kind: 'gentleman', x: -6.7 + 0.97 * 0.7071, y: 0, z: 3.15 + 0.97 * 0.7071, yaw: -2.356, pose: 'sit', seed: 79, dress: 'evening' },
    { kind: 'lady', x: 14.2, y: 0, z: -3.85, yaw: HP, pose: 'sit', seed: 80, dress: 'evening' },
    { kind: 'steward', x: 15.9, y: 0, z: 1.9, yaw: -2.3, pose: 'stand', seed: 81 },
  ],
  *build(b, ctx) {
    const t = b.q.tier
    b.cutDefault = [2.4, 2.0, 1.15, 0.8][t]
    const wreath = b.proto(() => { b.use('furn/gilt', GILT); if (t > 2) crest(b); else sprig(b) }), small = b.proto(() => { b.use('furn/gilt', GILT); sprig(b) }), bud = b.proto(() => { b.use('furn/gilt', GILT); sprig(b, true) })
    // ---- floors and ceilings --------------------------------------------------------------------------------
    b.use('restaurant/carpet').face([-X, 0, Z], [2 * X, 0, 0], [0, 0, -2 * Z]); b.floor(-X, X, -Z, Z, 0, 0, 'x', 'carpet')
    b.use('restaurant/carpet').face([X, 0, K], [S1 - X, 0, 0], [0, 0, -2 * K]); b.floor(X, S1, -K, K, 0, 0, 'x', 'carpet')
    b.use('restaurant/carpet').face([S1, 0, RZ], [R1 - S1, 0, 0], [0, 0, -2 * RZ]); b.floor(S1, R1, -RZ, RZ, 0, 0, 'x', 'carpet')
    b.use('paint', WHITE); b.face([-X, H, -Z], [2 * X, 0, 0], [0, 0, 2 * Z]); b.face([X, 2.6, -K], [S1 - X, 0, 0], [0, 0, 2 * K]); b.face([S1, H, -RZ], [R1 - S1, 0, 0], [0, 0, 2 * RZ])
    const rose = b.proto(() => { const n = by(b, 12, 14, 36, 52); b.use('paint'); mould(b, oval(0.85, 0.85, n), t ? [[0, 0, 0.7], [0.03, 0.045, 1.05], [0.1, 0.045, 1], [0.13, 0, 0.7]] : [[0, 0, 0.7], [0.06, 0.05, 1.05], [0.13, 0, 0.7]], WHITE); b.use('furn/gilt'); mould(b, oval(0.7, 0.7, n), BEAD, GILT); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; b.stamp(bud, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0, 0, 0.72, 0, a - HP) } })
    b.at(0, H, 0, () => {
      for (const z of [-4.5, 0, 4.5]) for (const x of [-6.1, 0, 6.1]) {
        const hx = 2.75, hy = z ? 1.95 : 1.95, cx = x, cy = z
        b.use('paint'); panel(b, cx - hx, cx + hx, cy - hy, cy + hy, WHITE, 0.11, 0.05); bead(b, rect(cx - hx + 0.17, cx + hx - 0.17, cy - hy + 0.17, cy + hy - 0.17))
        b.stamp(rose, cx, cy, 0.001); if (t) for (const s of [1, -1]) for (const k of [1, -1]) b.stamp(small, cx + s * (hx - 0.5), cy + k * (hy - 0.5), 0.002, 0, 1, 0, Math.atan2(k, s) + HP)
      }
      b.at(14.7, 0, 0, () => { b.use('paint'); panel(b, -2, 2, -3.9, 3.9, WHITE, 0.11, 0.05); bead(b, rect(-1.83, 1.83, -3.73, 3.73)); b.stamp(rose, 0, 0, 0.001, 0, 1.3) })
    }, 0, HP)
    yield

    // ---- panelling --------------------------------------------------------------------------------------------
    const PINE: Prof = [[0, 0.035, 0.6], [0.15, 0.035, 1], [0.19, 0, 0.7]]
    const trim = (x0: number, x1: number) => { b.use(WOOD); line(b, x0, x1, 0, PINE, 0xc8b0a0); line(b, x0, x1, 0.8, RAIL, 0xffffff); line(b, x0, x1, H - 0.165, CORNICE, 0xffffff); b.use('furn/gilt'); line(b, x0, x1, H - 0.2, BEAD, GILT); line(b, x0, x1, 0.875, BEAD, GILT) }
    const field = (x0: number, x1: number, o: { glass?: boolean; lamp?: boolean } = {}) => {
      const w = x1 - x0, c = (x0 + x1) / 2
      b.use(WOOD).face([x0, 0, 0], [w, 0, 0], [0, H, 0], undefined, false, x0, 0)
      panel(b, x0 + 0.08, x1 - 0.08, 0.24, 0.74, 0xffffff); bead(b, rect(x0 + 0.17, x1 - 0.17, 0.33, 0.65))
      b.use(WOOD); panel(b, x0 + 0.08, x1 - 0.08, 0.97, H - 0.27, 0xffffff, 0.07, 0.03)
      if (o.glass) { b.use('hall/mirror', 0xe8e0d4).face([x0 + 0.2, 1.1, 0.008], [w - 0.4, 0, 0], [0, H - 1.5, 0], 4) }
      b.use('furn/gilt'); mould(b, rect(x0 + 0.18, x1 - 0.18, 1.07, H - 0.37), o.glass ? [[0, 0, 0.6], [0.012, 0.03, 1.1], [0.035, 0.03, 1], [0.05, 0.008, 0.6]] : BEAD, GILT)
      if (w > 0.75) { b.stamp(wreath, c, H - 0.55, 0.012, 0, 1.05); if (!o.glass) b.stamp(wreath, c, 1.24, 0.006, 0, 0.9, 0, Math.PI) }
      if (o.lamp) { b.at(c, 1.9, 0.012, () => sconce(b, 0xffb0b8)); const q = b.here(c, 2.05, 0.32); b.lamps.push({ x: q.x, y: q.y, z: q.z, r: 0.5, g: 0.32, b: 0.24, radius: 3 }) }
    }
    const pilaster = b.proto(() => {
      b.use(WOOD).box(-0.15, 0.15, 0, H - 0.2, 0, 0.075, { skip: 'zyY' }); b.box(-0.18, 0.18, 0, 0.24, 0, 0.11, { skip: 'zy' })
      b.at(0, 0, 0.075, () => { bead(b, rect(-0.1, 0.1, 0.96, 2.5)); if (t) { b.use('furn/gilt', GILT).rod([0, 1.15, 0.004], [0, 2.3, 0.004], 0.006, 4); for (let i = 0; i < 4; i++) b.stamp(bud, 0, 1.3 + i * 0.28, 0.001, 0, 0.8) } })
      b.use('furn/gilt', GILT).box(-0.17, 0.17, 2.56, 2.6, 0, 0.1, { skip: 'z' }); b.stamp(t > 2 ? small : bud, 0, 2.66, 0.08, 0, 1.1)
    })
    // Port side: bowed windows with silk curtains
    const bay = b.proto(() => {
      const w = 1.75, y0 = 0.94, y1 = 2.5, hw = P / 2
      b.use(WOOD); b.face([-hw, 0, 0], [P, 0, 0], [0, y0, 0]); b.face([-hw, y1, 0], [P, 0, 0], [0, H - y1, 0]); for (const s of [1, -1]) b.face([s > 0 ? w / 2 : -hw, y0, 0], [hw - w / 2, 0, 0], [0, y1 - y0, 0])
      for (const q of [-1, 1]) { b.use(WOOD); panel(b, q * 0.62 - 0.55, q * 0.62 + 0.55, 0.24, 0.74, 0xffffff); bead(b, rect(q * 0.62 - 0.45, q * 0.62 + 0.45, 0.34, 0.64)) }
      b.use('restaurant/pane').face([-w / 2, y0, -0.1], [w, 0, 0], [0, y1 - y0, 0], 5)
      b.use(WOOD); mould(b, rect(-w / 2, w / 2, y0, y1), [[0, 0, 1], [0, -0.11, 0.7]]); mould(b, rect(-w / 2, w / 2, y0, y1), [[0, -0.005, 1], [-0.02, 0.05, 1.06], [-0.08, 0.05, 1], [-0.11, 0, 0.7]]); b.use('furn/gilt'); mould(b, rect(-w / 2 - 0.05, w / 2 + 0.05, y0 - 0.05, y1 + 0.05), [[0, 0.05, 0.6], [0.01, 0.066, 1.1], [0.02, 0.05, 0.6]], GILT)
      b.use(WOOD); for (const x of [-w / 6, w / 6]) b.box(x - 0.022, x + 0.022, y0, y1, -0.1, -0.04, { skip: 'yYz' }); b.box(-w / 2, w / 2, 2.05, 2.085, -0.1, -0.045, { skip: 'xXz' })
      const n = by(b, 8, 16, 30, 48)
      for (const s of [1, -1]) {
        b.use('matte', 0xf0e2d2).sheet([y0 + 0.01, 1.7, y1].map((y, j) => Array.from({ length: (n >> 1) + 1 }, (_, i): P3 => { const u = i / (n >> 1); return [s * (w / 2 - u * w * [0.26, 0.3, 0.47][j]), y, -0.02 + 0.01 * Math.sin(u * 42)] })), s > 0)
        b.use('furn/damask', ROSE).sheet([[0.2, 0.2], [1.1, 0.14], [1.3, 0.12], [1.7, 0.2], [2.62, 0.3]].map(([y, q]) => Array.from({ length: n + 1 }, (_, i): P3 => { const u = i / n; return [s * (w / 2 + 0.16 - u * q), y, 0.1 + 0.022 * Math.sin(u * 34) + 0.01 * Math.sin(u * 15 + y)] })), s > 0)
        b.use('furn/gilt').block(s * (w / 2 + 0.09), 1.18, 0.1, 0.15, 0.03, 0.09, { skip: 'z' })
      }
      b.use('furn/damask', ROSE).sheet([0, 1].map(j => Array.from({ length: n * 2 + 1 }, (_, i): P3 => { const u = i / (n * 2); return [(u - 0.5) * (w + 0.36), j ? 2.72 : 2.46 - 0.09 * Math.abs(Math.cos(u * Math.PI * 3)), 0.125 + 0.013 * Math.sin(u * 80)] })))
      b.use('furn/gilt', GILT).box(-w / 2 - 0.2, w / 2 + 0.2, 2.7, 2.76, 0.04, 0.16, { skip: 'z' })
    })
    b.at(0, 0, -Z, () => { for (let i = 0; i < N; i++) b.stamp(bay, -X + (i + 0.5) * P, 0, 0); for (let i = 0; i <= N; i++) b.stamp(pilaster, Math.max(-X + 0.15, Math.min(X - 0.15, -X + i * P)), 0, 0); trim(-X, X) })
    // Starboard side: looking glasses, windows to the café and the sliding doors
    b.at(0, 0, Z, () => {
      const e = [-X, -6.1, -4.55, -1.5]
      for (const s of [1, -1]) { const f = (a: number, c: number, fn: (x0: number, x1: number) => void) => (s > 0 ? fn(-c, -a) : fn(a, c)); f(e[0], e[1], (a, c) => cafe(b, a, c)); f(e[1], e[2], (a, c) => field(a, c, { lamp: true })); f(e[2], e[3], (a, c) => cafe(b, a, c)) }
      for (const x of [-X + 0.15, -6.1, -4.55, -1.42, 1.42, 4.55, 6.1, X - 0.15]) b.stamp(pilaster, x, 0, 0)
      trim(-X, -1.27); trim(1.27, X)
      b.use(WOOD).face([-1.5, 0, 0], [3, 0, 0], [0, H, 0]); line(b, -1.27, 1.27, H - 0.165, CORNICE); b.use('furn/gilt'); line(b, -1.27, 1.27, H - 0.2, BEAD, GILT)
      b.use(WOOD); mould(b, [[1.05, 0], [1.05, 2.3], [-1.05, 2.3], [-1.05, 0]], [[-0.15, 0, 0.6], [-0.13, 0.07, 1.06], [-0.04, 0.06, 1], [0, 0.06, 1], [0, 0, 0.7]], 0xffffff, false); b.stamp(wreath, 0, 2.58, 0.02, 0, 1.5)
      for (const s of [-1, 1]) b.at(s * 0.525, 0, 0.012, () => {
        b.use('restaurant/pane').face([-0.5, 0.82, 0], [1, 0, 0], [0, 1.45, 0], 5); b.use(WOOD).face([-0.525, 0, 0.004], [1.05, 0, 0], [0, 0.84, 0]); panel(b, -0.42, 0.42, 0.16, 0.74, 0xffffff, 0.05, 0.02); mould(b, rect(-0.525, 0.525, 0.8, 2.3), [[0, 0, 0.7], [0, 0.03, 1], [0.08, 0.03, 1], [0.09, 0, 0.7]]); b.use('furn/gilt'); mould(b, rect(-0.44, 0.44, 0.885, 2.215), [[0, 0.01, 0.6], [0.01, 0.03, 1.1], [0.022, 0.006, 0.6]], GILT)
        b.use(WOOD); for (const x of [-0.145, 0.145]) b.box(x - 0.012, x + 0.012, 0.88, 2.22, 0, 0.022, { skip: 'yYz' }); for (const y of [1.33, 1.78]) b.box(-0.45, 0.45, y - 0.012, y + 0.012, 0, 0.0225, { skip: 'xXz' }); b.use('furn/gilt').box(-s * 0.48 - 0.018, -s * 0.48 + 0.018, 0.96, 1.26, 0.03, 0.052, { skip: 'z' })
      })
    }, Math.PI)
    yield
    // After wall with the buffet
    onWall(b, 'x', -X, 0, () => {
      const e = [-Z, -4.9, -3.1, -1.5, 1.5, 3.1, 4.9, Z]
      for (let i = 0; i < 7; i++) field(e[i], e[i + 1], { glass: i === 3 || i === 1 || i === 5, lamp: i === 2 || i === 4 }); for (const x of [-Z + 0.15, -4.9, -3.1, -1.5, 1.5, 3.1, 4.9, Z - 0.15]) b.stamp(pilaster, x, 0, 0); trim(-Z, Z); buffet(b, small)
    })
    // Forward wall with the way to the reception
    const opening = (half: number, top: number, h: number) => { b.use(WOOD); b.face([-half - 0.03, top, 0], [2 * half + 0.06, 0, 0], [0, h - top, 0]); mould(b, [[half, 0], [half, top], [-half, top], [-half, 0]], [[-0.17, 0, 0.6], [-0.15, 0.07, 1.06], [-0.04, 0.06, 1], [0, 0.06, 1], [0, 0, 0.7]], 0xffffff, false); b.stamp(wreath, 0, (top + h) / 2 - 0.05, 0.02, 0, 1.3) }
    onWall(b, 'X', X, 0, () => {
      const e = [-Z, -4.6, -2.9, -K - 0.02]; for (const s of [1, -1]) for (let i = 0; i < 3; i++) s > 0 ? field(-e[i + 1], -e[i], { lamp: i === 1, glass: i === 0 }) : field(e[i], e[i + 1], { lamp: i === 1, glass: i === 0 })
      for (const s of [1, -1]) for (const x of [Z - 0.15, 4.6, 2.9]) b.stamp(pilaster, s * x, 0, 0); trim(-Z, -K - 0.16); trim(K + 0.16, Z); opening(K, 2.5, H); b.use(WOOD); line(b, -K - 0.2, K + 0.2, H - 0.165, CORNICE)
    })
    for (const s of [1, -1]) b.wall(X, s * K, X, s * Z, 0, H); b.wall(-X, -Z, -X, Z, 0, H); for (const s of [1, -1]) b.wall(-X, s * Z, X, s * Z, 0, H)
    yield

    // ---- corridor with galley and pantry --------------------------------------------------------------------------
    const D0 = 10.15, D1 = 11.15
    for (const s of [1, -1] as const) onWall(b, s > 0 ? 'Z' : 'z', s * K, 0, () => {
      const q = (a: number, c: number, fn: (x0: number, x1: number) => void) => (s > 0 ? fn(-c, -a) : fn(a, c))
      for (const [a, c] of [[X, D0], [D1, S1]]) q(a, c, (x0, x1) => { b.use(WOOD).face([x0, 0, 0], [x1 - x0, 0, 0], [0, 2.6, 0]); panel(b, x0 + 0.16, x1 - 0.16, 0.24, 0.74, 0xffffff, 0.05); panel(b, x0 + 0.16, x1 - 0.16, 0.92, 2.4, 0xffffff, 0.05); line(b, x0, x1, 0, PINE, 0xc8b0a0) })
      q(D0, D1, (x0, x1) => { const c = (x0 + x1) / 2; b.use(WOOD).face([x0, 2.15, 0], [x1 - x0, 0, 0], [0, 0.45, 0]); b.at(c, 0, 0, () => { b.use(WOOD); mould(b, [[0.5, 0], [0.5, 2.15], [-0.5, 2.15], [-0.5, 0]], [[0, 0, 1], [0, -0.14, 0.8]], 0xffffff, false); mould(b, [[0.5, 0], [0.5, 2.15], [-0.5, 2.15], [-0.5, 0]], [[-0.09, 0, 0.6], [-0.08, 0.04, 1.05], [-0.01, 0.04, 1], [0, 0, 0.8]], 0xffffff, false) }) })
    })
    const hole = (k: 'z' | 'Z'): [typeof k, number, number, number, number] => [k, D0, D1, 0, 2.15]
    for (const s of [1, -1]) b.at(0, 0, 0, () => {
      const z = s * 3.7
      b.at(0, 0, z, () => shell(b, [X + 0.15, S1 - 0.1, 2.6, -2.41, 2.41], { wall: 'gloss', tint: 0xeeece2, floor: 'hall/lino', ftint: 0xd8d0c0, ceil: 'paint', ctint: 0xf0ede2, sound: 'tile', holes: [hole(s > 0 ? 'z' : 'Z')] }))
      b.at((X + S1) / 2 + 0.02, 2.56, z, () => { bulb(b, -0.5, 0, -1.2, 1.15, 0xffe2b8, 5); bulb(b, 0.5, 0, 1.2, 1.0, 0xffe2b8, 5) })
    })
    b.floor(D0, D1, -K - 0.16, -K, 0, 0, 'x', 'tile'); b.floor(D0, D1, K, K + 0.16, 0, 0, 'x', 'tile'); b.use('furn/marble'); for (const s of [1, -1]) b.face([D0, 0.003, s > 0 ? K + 0.16 : -K], [D1 - D0, 0, 0], [0, 0, -0.16])
    // Galley to port
    b.at(10.65, 0, -6.1, () => { range(b, 1.8); b.solid(-0.9, 0.9, 0, 1, 0, 0.8); b.use('steel', 0x9a9c9e).box(-1.0, 1.0, 1.95, 2.02, 0, 0.85, { cut: 1 }); b.sheet([[[-1, 2.02, 0.85], [1, 2.02, 0.85]], [[-0.45, 2.58, 0.3], [0.45, 2.58, 0.3]]], false); for (const s of [1, -1]) b.sheet([[[s, 2.02, 0], [s, 2.02, 0.85]], [[s * 0.45, 2.58, 0], [s * 0.45, 2.58, 0.3]]], s > 0); pots(b, 0.93, t) })
    b.at(X + 0.15, 0, -3.9, () => { shelves(b, 2.4, { h: 2, d: 0.36, rows: [3, 3, 4, 5][t], fill: FILL.crock(b) }); b.solid(-1.2, 1.2, 0, 2, 0, 0.4) }, HP)
    b.at(S1 - 0.1, 0, -3.9, () => { counter(b, 2.6, { top: 'furn/marble', ttint: 0xf4f0e8 }); b.solid(-1.3, 1.3, 0, 1, 0, 0.62); b.use('furn/silver'); for (let i = 0; i < 3; i++) b.at(-0.8 + i * 0.75, 0.9, 0.32, () => b.lathe([[0.2, 0.01], [0.21, 0.02], [0.17, 0.03], [0.15, 0.1], [0.06, 0.16], [0.015, 0.17], [0.02, 0.2], [0.001, 0.21]], b.seg(18, 8))); b.use('furn/oak', 0xc8a070).box(-1.3, 1.3, 1.6, 1.63, 0, 0.26, { skip: 'z' }); b.use('brass'); for (let i = 0; i < 8; i++) b.at(-1.05 + i * 0.3, 1.63, 0.13, () => b.lathe([[0.075, 0], [0.08, 0.03 + 0.02 * (i % 3)], [0.08, 0.11], [0.074, 0.11], [0.07, 0.02]], b.seg(14, 7))) }, -HP)
    // Pantry to starboard
    b.at(X + 0.15, 0, 3.7, () => { counter(b, 3.6, { top: 'furn/marble', ttint: 0xf4f0e8 }); b.at(0, 1.3, 0, () => shelves(b, 3.6, { h: 1.15, d: 0.3, rows: t > 1 ? 3 : 2, fill: FILL.crock(b) })); b.solid(-1.8, 1.8, 0, 2, 0, 0.62); b.use('furn/silver'); for (const x of [-1.2, -0.7]) b.at(x, 0.9, 0.3, () => b.lathe([[0.11, 0], [0.12, 0.03], [0.1, 0.05], [0.12, 0.34], [0.1, 0.4], [0.03, 0.44], [0.001, 0.47]], b.seg(16, 8))); for (let i = 0; i < 9; i++) b.use('gloss', 0xf6f2ea).at(0.1, 0.9 + i * 0.012, 0.3, () => b.lathe([[0.06, 0], [0.13, 0.015], [0.06, 0.008], [0.001, 0.008]], b.seg(16, 8))); b.at(0.9, 0.9, 0.3, () => { b.use('furn/silver').lathe([[0.1, 0], [0.03, 0.03], [0.02, 0.14], [0.17, 0.17], [0.18, 0.19]], b.seg(16, 8)); b.use('gloss'); for (let i = 0; i < 9; i++) b.tint([0xd88a2a, 0xa82a2a, 0x8aa03a][i % 3]).ball(0.09 * Math.cos(i * 2.4), 0.22 + 0.05 * (i % 2), 0.09 * Math.sin(i * 2.4), 0.045, b.seg(8, 5)) }) }, HP)
    b.at(10.65, 0, 6.1, () => { shelves(b, 1.7, { h: 2.1, d: 0.36, rows: [3, 4, 5, 6][t], fill: FILL.bottles(b) }); b.solid(-0.9, 0.9, 0, 2, 0, 0.4) }, Math.PI)
    b.at(11.72, 0, 4.0, () => { table(b, 0.6, 1.6, { mat: 'furn/marble', top: 0xf2ece2 }); b.solid(-0.3, 0.3, 0, 0.8, -0.8, 0.8); bouquet(b, 0.76, [0xf4c0c4, 0xfaf0e2, 0xe07a88], 1.3, 5); b.use('hall/linen', 0xf8f4ea); for (let i = 0; i < 5; i++) b.at(0, 0.752 + i * 0.02, 0.5, () => b.box(-0.17, 0.17, 0, 0.018, -0.15, 0.15, { skip: 'y', cut: 2 }), 0.04 * i) })
    b.lamp(10.65, 2.1, 0, 0.9, 0xffd8ac, 4); b.at(10.65, 2.6, 0, () => bowl(b, 0, 0, 0, 0.13, 'furn/gilt'))
    yield

    // ---- reception -----------------------------------------------------------------------------------------------------
    const C = (S1 + R1) / 2
    onWall(b, 'x', S1, 0, () => { field(-RZ, -2.9); field(-2.9, -K - 0.02, { lamp: true }); field(K + 0.02, 2.9, { lamp: true }); field(2.9, RZ); for (const x of [-RZ + 0.15, -2.9, 2.9, RZ - 0.15]) b.stamp(pilaster, x, 0, 0); trim(-RZ, -K - 0.16); trim(K + 0.16, RZ); opening(K, 2.5, H); b.use(WOOD); line(b, -K - 0.2, K + 0.2, H - 0.165, CORNICE) })
    for (const s of ['z', 'Z'] as const) onWall(b, s, s === 'z' ? -RZ : RZ, C, () => { field(-2.5, -0.95); field(-0.95, 0.95, { glass: true }); field(0.95, 2.5); for (const x of [-2.35, -0.95, 0.95, 2.35]) b.stamp(pilaster, x, 0, 0); trim(-2.5, 2.5) })
    onWall(b, 'X', R1, 0, () => {
      field(-RZ, -2.6); field(-2.6, -1, { lamp: true }); field(1, 2.6, { lamp: true }); field(2.6, RZ); b.use(WOOD).face([-1, 0, 0], [2, 0, 0], [0, H, 0]); for (const x of [-RZ + 0.15, -2.6, -1.02, 1.02, 2.6, RZ - 0.15]) b.stamp(pilaster, x, 0, 0); trim(-RZ, -0.84); trim(0.84, RZ); b.use(WOOD); line(b, -0.9, 0.9, H - 0.165, CORNICE)
      b.use(WOOD); mould(b, [[0.68, 0], [0.68, 2.25], [-0.68, 2.25], [-0.68, 0]], [[-0.15, 0, 0.6], [-0.13, 0.07, 1.06], [-0.04, 0.06, 1], [0, 0.06, 1], [0, 0, 0.7]], 0xffffff, false); b.stamp(wreath, 0, 2.56, 0.02, 0, 1.4)
      for (const s of [-1, 1]) { b.use(WOOD, 0xe8d8cc).box(s > 0 ? 0.004 : -0.68, s > 0 ? 0.68 : -0.004, 0, 2.25, 0, 0.04, { skip: 'z' }); b.at(s * 0.342, 0, 0.04, () => { b.use(WOOD); panel(b, -0.27, 0.27, 0.15, 0.78, 0xffffff, 0.055, 0.022); b.use('restaurant/pane').face([-0.21, 0.96, 0.003], [0.42, 0, 0], [0, 1.1, 0], 5); b.use(WOOD); panel(b, -0.27, 0.27, 0.9, 2.12, 0xffffff, 0.055, 0.022) }); b.use('furn/gilt').box(s * 0.06 - 0.02, s * 0.06 + 0.02, 0.96, 1.2, 0.04, 0.052, { skip: 'z' }).ball(s * 0.06, 1.08, 0.09, 0.027, b.seg(9, 6)) }
    })
    for (const s of [1, -1]) { b.wall(S1, s * RZ, R1, s * RZ, 0, H); b.wall(S1, s * K, S1, s * RZ, 0, H); b.wall(X, s * K, D0, s * K, 0, H); b.wall(D1, s * K, S1, s * K, 0, H) } b.wall(R1, -RZ, R1, RZ, 0, H)
    yield

    // ---- columns and light --------------------------------------------------------------------------------------------------
    const col = b.proto(() => column(b, small)), fitting = b.proto(() => electrolier(b))
    for (const x of [-4.58, 4.58]) for (const z of [-1.75, 1.75]) { b.stamp(col, x, 0, z); b.solid(x - 0.2, x + 0.2, 0, 3, z - 0.2, z + 0.2) }
    for (const x of [-6.1, 0, 6.1]) for (const z of [-4.5, 0, 4.5]) { b.stamp(fitting, x, H, z); b.lamp(x, H - 0.75, z, z ? 1.0 : 1.15, 0xffd8b0, 6.8) }
    b.at(C, H, 0, () => b.stamp(fitting, 0, 0, 0)); b.lamp(C, H - 0.8, -1.6, 1.05, 0xffd8b0, 6); b.lamp(C, H - 0.8, 1.6, 1.05, 0xffd8b0, 6)

    // ---- tables --------------------------------------------------------------------------------------------------------------
    const chair = b.proto(() => sideChair(b, ROSE)); yield
    const two = b.proto(() => cloth(b, 0.42, 0.42, 5)), four = b.proto(() => cloth(b, 0.6, 0.6, 2)), set = b.proto(() => cover(b, 0.752)), lamp = b.proto(() => tableLamp(b, 0.752, PINK, 0.92, 'furn/gilt')); yield
    // The weaker tiers lay ten tables; those with guests always stay
    const LEFT = [[-1.5, -5.75], [4.58, -5.75], [-4.58, 5.75], [-2.3, -3.15], [2.3, 3.15], [6.7, -3.15], [-7.55, 5.75], [6.7, 3.15]]
    TABLES.forEach(([x, z, full, a0], i) => {
      if (t < 2 && LEFT.some(l => l[0] === x && l[1] === z)) return
      const big = full > 2, n = t > 1 ? full : 2
      const r = big ? 0.6 : 0.42, d = big ? 0.97 : CHAIR, lz = big ? 0 : -0.24 * Math.sign(z) * -1
      b.stamp(big ? four : two, x, 0, z); b.stamp(lamp, x, 0, z + lz); b.lamp(x, 1.12, z + lz, 0.62, 0xffb090, 2.5); b.solid(x - r, x + r, 0, 0.8, z - r, z + r)
      for (let j = 0; j < n; j++) { const a = a0 + (j * 2 * Math.PI) / n, c = Math.cos(a), s = Math.sin(a), yaw = a + Math.PI; b.stamp(set, x + c * (r - 0.015), 0, z + s * (r - 0.015), -yaw); b.stamp(chair, x + c * d, 0, z + s * d, -yaw); b.solid(x + c * d - 0.24, x + c * d + 0.24, 0, 0.9, z + s * d - 0.24, z + s * d + 0.24) }
      if (t > 1 && big && i % 2) b.at(x + 0.17, 0.752, z, () => { b.use('furn/silver').lathe([[0.03, 0], [0.012, 0.02], [0.03, 0.09]], b.seg(9, 5)); bouquet(b, 0.06, [0xf0a8ac, 0xfaf0e2], 0.5, i) })
    })
    yield
    // Reception: easy chairs, sofas, palms
    const easy = b.proto(() => bergere(b, 0.52, ROSE)), sofa = b.proto(() => bergere(b, 1.5, 0xe4d2b0)), low = b.proto(() => roundTable(b, 0.34, 0.62, true)), tree = b.proto(() => palm(b, 1.3, 4, 'furn/gilt'))
    const put = (p: Proto, x: number, z: number, yaw: number, hx: number, hz: number) => { b.stamp(p, x, 0, z, -yaw); b.solid(x - hx, x + hx, 0, 0.9, z - hz, z + hz) }
    for (const s of [1, -1]) { put(sofa, 14.2, s * 3.85, -s * HP, 0.88, 0.38); put(easy, 16.1, s * 3.0, Math.PI - s * 0.7, 0.34, 0.34); put(low, 14.75, s * 2.75, 0, 0.28, 0.28) }
    b.stamp(lamp, 14.75, -0.132, 2.75); b.stamp(lamp, 14.75, -0.132, -2.75); for (const s of [1, -1]) b.lamp(14.75, 1, s * 2.75, 0.55, 0xffb090, 2.5)
    for (const [x, z] of ([[16.75, 4.05], [-8.7, -6.35], [8.7, 1.75], [8.7, -1.75], [16.75, -4.05], [-8.7, 6.35]] as const).slice(0, t > 1 ? 6 : 4)) { b.stamp(tree, x, 0, z, x * z); b.solid(x - 0.2, x + 0.2, 0, 1.2, z - 0.2, z + 0.2) }
    yield

    // ---- places -----------------------------------------------------------------------------------------------------------------
    exit(b, ctx, 'restaurant', R1, 0)
    b.interact({ id: 'paris', x: 0, y: 1.1, z: Z, r: 1.9, label: 'Zum Café Parisien', on: () => { ctx.sound.play('door', { volume: 0.5 }); void travel(ctx, 'paris/Restaurantdurchgang') } })
    b.interact({ id: 'menu', x: -4.58, y: 0.9, z: -5.75, r: 1.5, label: 'Speisekarte ansehen', on: () => { ctx.sound.play('paper', { volume: 0.5 }); void ctx.ui.say('', 'Das Restaurant führt Gaspare Gatti auf eigene Rechnung. Wer hier speist, bezahlt jedes Gericht einzeln.') } })
    b.spot('restaurant', 7.9, 0, 0.1, Math.PI + 0.12, -0.06)
    b.spot('restaurant/Restaurantempfang', 16.2, 0, 0.55, Math.PI + 0.12, -0.05)
    b.spot('restaurant/Tisch für zwei', -3.35, 0, -4.65, -2.35, -0.34)
    b.spot('restaurant/Schiebetüren zum Café', 0, 0, 4.7, HP, -0.02)
    b.spot('restaurant/Küche des Restaurants', 10.6, 0, -2.0, -HP, -0.14)
    b.spot('restaurant/Anrichte des Restaurants', 10.85, 0, 2.1, 1.85, -0.14)
    yield* shade(b, [-X, X, H, -Z, Z], (x, _y, z, _nx, ny, nz) => (x > X ? 0 : 0.34 * Math.exp(-(z + Z) / 2) * (0.5 + 0.5 * Math.max(0, -nz)) * (ny < -0.5 ? 0.4 : 1)))
  },
  enter(ctx, b) { daylight(b, 'restaurant/pane', ctx.sky.time, 0.85) },
  update(_dt, ctx, b) { daylight(b, 'restaurant/pane', ctx.sky.time, 0.85) },
})

/** Fine gilt fillet; too thin to need subdividing for the lamps except on the top tier. */
const bead = (b: Builder, r: ReturnType<typeof rect>) => { b.use('furn/gilt'); mould(b, r, b.q.tier > 1 ? BEAD : [[0, 0.006, 1], [0.02, 0.006, 1]], GILT, true, b.q.tier > 2 ? b.cutDefault * 1.3 : 9) }
/** Interior window towards the café between walnut panels; wall frame, from x0 to x1. */
function cafe(b: Builder, x0: number, x1: number) {
  const c = (x0 + x1) / 2, w = x1 - x0, g = w - 0.9, y0 = 0.94, y1 = 2.5
  b.use(WOOD); b.face([x0, 0, 0], [w, 0, 0], [0, y0, 0]); b.face([x0, y1, 0], [w, 0, 0], [0, H - y1, 0]); for (const s of [1, -1]) b.face([s > 0 ? c + g / 2 : x0, y0, 0], [(w - g) / 2, 0, 0], [0, y1 - y0, 0])
  for (const s of [1, -1]) { b.use(WOOD); panel(b, c + s * (w / 4) - w / 4 + 0.14, c + s * (w / 4) + w / 4 - 0.14, 0.24, 0.74, 0xffffff); bead(b, rect(c + s * (w / 4) - w / 4 + 0.24, c + s * (w / 4) + w / 4 - 0.24, 0.34, 0.64)) }
  b.at(c, 0, 0, () => {
    b.use('restaurant/pane').face([-g / 2, y0, -0.08], [g, 0, 0], [0, y1 - y0, 0], 5)
    const r = rect(-g / 2, g / 2, y0, y1); b.use(WOOD); mould(b, r, [[0, 0, 1], [0, -0.09, 0.7]]); mould(b, r, [[0, -0.005, 1], [-0.02, 0.05, 1.06], [-0.08, 0.05, 1], [-0.11, 0, 0.7]]); b.use('furn/gilt'); mould(b, rect(-g / 2 - 0.05, g / 2 + 0.05, y0 - 0.05, y1 + 0.05), [[0, 0.05, 0.6], [0.01, 0.066, 1.1], [0.02, 0.05, 0.6]], GILT)
    b.use(WOOD); for (const q of [-0.25, 0, 0.25]) b.box(q * g - 0.018, q * g + 0.018, y0, y1, -0.08, -0.03, { skip: 'yYz' }); b.box(-g / 2, g / 2, 2.05, 2.08, -0.08, -0.035, { skip: 'xXz' })
    const n = by(b, 6, 10, 20, 30); for (const s of [1, -1]) b.use('furn/damask', ROSE).sheet([[y0 - 0.06, 0.18], [1.3, 0.12], [2.55, 0.3]].map(([y, q]) => Array.from({ length: n + 1 }, (_, i): P3 => { const u = i / n; return [s * (g / 2 + 0.1 - u * q), y, 0.085 + 0.02 * Math.sin(u * 30)] })), s > 0)
    b.use('furn/gilt', GILT).rod([-g / 2 - 0.16, 2.56, 0.1], [g / 2 + 0.16, 2.56, 0.1], 0.016, b.seg(8, 5))
  })
}
/** Fluted walnut column with gilt ribbons and capital. */
function column(b: Builder, wreath: Proto) {
  const t = b.q.tier, n = by(b, 10, 16, 32, 40)
  b.use(WOOD).block(0, 0, 0, 0.42, 0.16, 0.42, { skip: 'y', cut: 1 }); b.use('furn/gilt', GILT).lathe([[0.19, 0.16], [0.2, 0.19], [0.17, 0.22], [0.18, 0.25], [0.15, 0.28]], b.seg(22, 10))
  b.use(WOOD).sheet([0.28, 1, 1.8, H - 0.4].map((y, j) => Array.from({ length: n + 1 }, (_, i): P3 => { const a = (i / n) * 6.28319, k = (0.148 - 0.006 * j) * (t ? 1 - 0.07 * (i % 2) : 1); return [Math.cos(a) * k, y, Math.sin(a) * k] })), true)
  b.use('furn/gilt', GILT); for (const y of [0.95, 1.02, 2.1]) b.lathe([[0.143, y], [0.158, y + 0.015], [0.143, y + 0.03]], b.seg(22, 10))
  b.lathe([[0.13, H - 0.42], [0.15, H - 0.39], [0.13, H - 0.36], [0.15, H - 0.26], [0.22, H - 0.17]], b.seg(22, 10)); b.use(WOOD).block(0, H - 0.17, 0, 0.46, 0.17, 0.46, { skip: 'Y', cut: 1 })
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, () => { b.stamp(wreath, 0, H - 0.27, 0.155, 0, 0.9); if (t) b.stamp(wreath, 0, 1.3, 0.14, 0, 0.7) }, i * HP)
  contact(b, 0, 0, 0.26, 0.26, 0.9, 0.012)
}
/** Gilt ceiling fitting with small silk-shaded lights; top at the origin. */
function electrolier(b: Builder) {
  const t = b.q.tier, n = t > 1 ? 6 : t ? 4 : 3
  b.use('furn/gilt', GILT).lathe(t ? [[0.001, -0.42], [0.045, -0.39], [0.03, -0.33], [0.06, -0.26], [0.02, -0.19], [0.02, -0.06], [0.11, -0.03], [0.14, 0]] : [[0.001, -0.4], [0.05, -0.28], [0.02, -0.05], [0.13, 0]], b.seg(16, 6))
  for (let i = 0; i < n; i++) b.at(0, 0, 0, () => { b.use('furn/gilt', GILT).tube([[0.02, -0.28, 0], [0.16, -0.36, 0], [0.29, -0.3, 0], [0.3, -0.25, 0]], 0.009, t > 1 ? 5 : 3); if (t) b.cyl(0.3, -0.26, 0, 0.025, 0.02, 0.02, 6); b.use('window', 0xffc8b0).at(0.3, -0.235, 0, () => b.lathe([[0.062, 0], [0.032, 0.095]], b.seg(12, 6))); b.use('lamp', 0xffe8cc).at(0.3, -0.2, 0, () => b.ball(0, 0, 0, 0.024, 6)) }, (i / n) * 6.2832)
}
/** Long sideboard with cold dishes, fruit and silver; frame of the after wall. */
function buffet(b: Builder, wreath: Proto) {
  const n = b.seg(18, 8)
  b.use(WOOD).box(-1.3, 1.3, 0.06, 0.86, 0.02, 0.5, { skip: 'zy' }); b.at(0, 0, 0.5, () => { for (const x of [-0.87, 0, 0.87]) { b.use(WOOD); panel(b, x - 0.38, x + 0.38, 0.14, 0.78, 0xffffff); bead(b, rect(x - 0.28, x + 0.28, 0.24, 0.68)); b.stamp(wreath, x, 0.47, 0.006, 0, 0.9) } })
  b.use('furn/marble', 0xf0d8cc).box(-1.36, 1.36, 0.86, 0.9, 0, 0.55, { skip: 'z' }); b.solid(-1.36, 1.36, 0, 1, 0, 0.55); contact(b, 0, 0.27, 1.38, 0.34, 0.9, 0.007, 8)
  b.at(0, 0.9, 0.28, () => { b.use('furn/silver').lathe([[0.12, 0], [0.04, 0.03], [0.03, 0.16], [0.2, 0.2], [0.22, 0.23], [0.18, 0.21]], n); b.use('gloss'); for (let i = 0; i < 14; i++) b.tint([0xd88a2a, 0xa82a2a, 0x8aa03a, 0xe0b040][i % 4]).ball(0.12 * Math.cos(i * 2.4) * (i < 9 ? 1 : 0.4), i < 9 ? 0.25 : 0.33, 0.12 * Math.sin(i * 2.4) * (i < 9 ? 1 : 0.4), 0.048, b.seg(9, 5)); b.use('gloss', 0x3a1a40); for (let i = 0; i < (b.q.tier ? 14 : 0); i++) b.ball(0.17 + 0.03 * hash(i), 0.2 - i * 0.008, 0.06 * (hash(i + 4) - 0.5) + 0.05, 0.016, 5) })
  for (const s of [1, -1]) {
    b.at(s * 0.55, 0.9, 0.3, () => { b.use('furn/silver').lathe([[0.19, 0.012], [0.2, 0.02], [0.15, 0.03], [0.14, 0.1], [0.06, 0.155], [0.015, 0.165], [0.022, 0.19], [0.001, 0.205]], n) })
    b.at(s * 1.05, 0.9, 0.28, () => { b.use('furn/gilt', GILT).lathe([[0.075, 0], [0.08, 0.02], [0.02, 0.05], [0.03, 0.15], [0.016, 0.3], [0.03, 0.34]], n); for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + 0.5; b.use('furn/gilt', GILT).tube([[0, 0.26, 0], [Math.cos(a) * 0.08, 0.24, Math.sin(a) * 0.08], [Math.cos(a) * 0.12, 0.34, Math.sin(a) * 0.12]], 0.008, 4); b.use('window', 0xffc0b0).at(Math.cos(a) * 0.12, 0.37, Math.sin(a) * 0.12, () => b.lathe([[0.055, 0], [0.028, 0.085]], b.seg(12, 6))) } }); const q = b.here(s * 1.05, 1.4, 0.35); b.lamps.push({ x: q.x, y: q.y, z: q.z, r: 0.5, g: 0.33, b: 0.25, radius: 2.5 })
  }
}
/** Copper pots on the range. */
function pots(b: Builder, y: number, t: number) { for (const [x, z, r] of [[-0.55, 0.3, 0.14], [0.05, 0.25, 0.11], [0.5, 0.35, 0.16]] as const) b.at(x, y - 0.03, z, () => { b.use('brass', 0xffb48a).lathe([[r, 0], [r, r * 1.1], [r * 0.94, r * 1.1], [r * 0.9, 0.02], [0.001, 0.02]], b.seg(18, 8)); if (t) b.use('iron').rod([0, r, r], [0.05, r * 1.1, r + 0.2], 0.01, 5) }) }
