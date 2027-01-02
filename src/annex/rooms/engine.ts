/** Engine room: the starting platform between two four-cylinder triple-expansion engines, with everything that moves moving. */
import * as T from 'three'
import type { Ctx } from '../../core/world.ts'
import { material, type Builder } from '../../core/kit.ts'
import { Faces, arcText, clockFace, gaugeFace, ring } from '../../world/bridgeKit.ts'
import { contact, finish } from '../../world/furniture.ts'
import '../mats.ts'
import { exit, station } from '../room.ts'

type P3 = readonly [number, number, number]
const PI = Math.PI, HP = PI / 2

material('engine/cast', { meters: 1.6, bump: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float n=fbm(p*3.,vec2(3.)), g=fbm(p*60.,vec2(60.)), o=smoothstep(.60,.86,fbm(p*7.+2.,vec2(7.)));
  c=vec3(.215,.275,.262)*(.90+.16*n)*(.94+.12*g); c=mix(c,vec3(.15,.145,.12),o*.35);
  h=.0016*g; r=.34+.16*n-.1*o; m=0.; }` })
material('engine/bright', { meters: 0.8, bump: 0.25, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float a=vn(vec2(p.x*2.,p.y*160.),vec2(2.,160.)), n=fbm(p*4.,vec2(4.)), o=smoothstep(.58,.9,n);
  c=vec3(.52,.55,.58)*(.95+.09*a)*(.94+.1*n); c=mix(c,vec3(.34,.29,.22),o*.3); h=.0003*a; r=.13+.08*a+.10*n; m=.80; }` })
material('engine/wall', { meters: 2.4, bump: 0.8, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float y=p.y*2., row=floor(y), x=p.x+.5*row, dx=abs(fract(x+.5)-.5), dy=abs(fract(y+.5)-.5)*.5, e=min(dx,dy);
  float a=length(vec2(fract(p.x*36.)-.5,(dy-.013)*36.)), b=length(vec2((dx-.013)*36.,fract(p.y*36.)-.5)), riv=max(smoothstep(.32,.2,a),smoothstep(.32,.2,b));
  float n=fbm(p*5.,vec2(5.)), s=fbm(vec2(p.x*40.,p.y*2.),vec2(40.,2.)), rust=smoothstep(.6,.85,s*.6+n*.45);
  c=vec3(.50,.485,.42)*(.84+.24*n); c=mix(c,vec3(.33,.19,.10),rust*.45); c*=1.-.45*smoothstep(.004,.0,e);
  h=.005*riv+.003*smoothstep(.028,.024,dy); r=.45+.2*n; m=0.; }` })
material('engine/clad', { meters: 1.35, bump: 0.8, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float x=p.x*4., e=min(fract(x),1.-fract(x)), seam=1.-smoothstep(.0,.03,e), y=fract(p.y*2.), band=smoothstep(.43,.44,y)*(1.-smoothstep(.56,.57,y));
  vec2 k=vec2(fract(p.x*24.)-.5,(y-.5)*12.); float riv=band*(1.-smoothstep(.16,.26,length(k)));
  float n=fbm(p*6.,vec2(6.)), g=fbm(vec2(p.x*80.,p.y*3.),vec2(80.,3.));
  c=mix(vec3(.15,.19,.185),vec3(.22,.265,.25),g)*(.8+.4*n); c=mix(c,vec3(.58,.40,.16)*(.8+.3*n),band); c*=1.-.55*seam*(1.-band); c+=riv*.12;
  h=band*.006+riv*.004-seam*.003; r=mix(.26,.3,band)+.14*n; m=mix(.35,.8,band); }` })
material('engine/lag', { meters: 1.1, bump: 0.7, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float b=abs(fract(p.y*2.)-.5), k=smoothstep(.05,.04,b), n=fbm(p*4.,vec2(4.)), g=vn(p*vec2(90.,90.),vec2(90.)), w=fbm(vec2(p.x*12.,p.y*4.),vec2(12.,4.));
  c=vec3(.60,.57,.50)*(.84+.22*n)*(.94+.1*g); c*=1.-.14*smoothstep(.5,.8,w); c=mix(c,vec3(.50,.36,.16),k*.85); h=.004*k+.0015*w; r=mix(.85,.35,k); m=.5*k; }` })
material('engine/grate', { meters: 0.48, cutout: true, size: 0.5, rough: 0.5, bump: 0.6, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float a=abs(fract(p.x*12.)-.5)*2., b=abs(fract(p.y*4.)-.5)*2., k=max(smoothstep(.50,.56,a),smoothstep(.76,.80,b)), n=vn(p*20.,vec2(20.));
  c=vec3(.25,.245,.235)*(.75+.5*n)*(.55+.45*smoothstep(.5,.95,max(a,b))); h=.002*k; r=.45; m=k; }` })

/** Room, axis of the engines, height of the shaft, throw, length of the connecting rod. */
const X = 10.5, Z = 11.25, H = 12.8, EZ = 5.3, SY = 1.55, R = 0.95, L = 3.3
/** Cylinders from forward: low pressure, high, intermediate, low pressure. x, radius of the casing. */
const CYL = [[6.5, 1.42], [2.45, 0.96], [-1.95, 1.24], [-6.3, 1.42]] as const
const PHASE = [0, 1.84, 4.71, 3.0]
/** Columns and main bearings. */
const COL = [8.35, 4.5, 0.3, -4.1, -8.35]
/** Eccentrics that drive the valves. */
const ER = 0.17, EL = 2.9
/** Gallery: height, inner and outer edge, aft landing. */
const GY = 4.1, G0 = -3.12, G1 = -2.1, SX0 = -10.3, SX1 = -9.35, FOOT = 2.4

const ORDERS = [['Volle Fahrt voraus', 1, 1.28], ['Halbe Fahrt voraus', 0.5, 0.92], ['Langsam voraus', 0.22, 0.56], ['Stopp', 0, 0]] as const
let faces: Faces, turn = 0, order = 0, pace = 1, needle = ORDERS[0][2] as number

const axX = (b: Builder, x: number, y: number, z: number, fn: () => void) => b.at(x, y, z, fn, 0, 0, -HP)
const axZ = (b: Builder, x: number, y: number, z: number, fn: () => void, ry = 0) => b.at(x, y, z, fn, ry, HP)
const sides = (b: Builder, a: number, c: number, d: number, e: number) => [a, c, d, e][b.q.tier]
/** Horizontal cylinder along x with closed ends. */
const drum = (b: Builder, x0: number, x1: number, y: number, z: number, r: number, n: number) => axX(b, x0, y, z, () => { b.lathe([[r, 0], [r, x1 - x0]], n); b.disc(0, x1 - x0, 0, r, n, true); b.disc(0, 0, 0, r, n, false) })

function wheel(b: Builder, r: number, spokes = 5, mat = 'engine/bright') {
  const t = b.q.tier
  b.use(mat).tube(ring(r, sides(b, 10, 16, 24, 32)), 0.016 + r * 0.03, sides(b, 3, 5, 6, 8), true)
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 2 * PI; b.rod([0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], 0.01 + r * 0.02, t ? 5 : 3) }
  b.use('brass').at(0, 0, -0.03, () => b.lathe([[r * 0.17, 0], [r * 0.17, 0.05], [r * 0.1, 0.07], [0.001, 0.075]], sides(b, 6, 8, 12, 16)), 0, HP)
}
/** Pipe with flanges at both ends and at every bend. */
function pipe(b: Builder, pts: readonly P3[], r: number, mat: string, tint: number, flange = true) {
  const n = sides(b, 7, 12, 18, 26), out: P3[] = [pts[0]]
  // Bends with a real radius.
  for (let i = 1; i < pts.length - 1; i++) {
    const a = new T.Vector3(...pts[i - 1]), p = new T.Vector3(...pts[i]), c = new T.Vector3(...pts[i + 1]), u = a.clone().sub(p), v = c.clone().sub(p), k = Math.min(r * 2.2, u.length() * 0.45, v.length() * 0.45)
    u.setLength(k); v.setLength(k)
    const m = sides(b, 2, 4, 6, 9)
    for (let j = 0; j <= m; j++) { const t = j / m, q = p.clone().addScaledVector(u, (1 - t) ** 2).addScaledVector(v, t * t); out.push([q.x, q.y, q.z]) }
  }
  out.push(pts[pts.length - 1])
  b.use(mat, tint).tube(out, r, n)
  if (!flange) return
  b.use('engine/cast', 0xd8d4c8)
  for (const [i, j] of [[0, 1], [pts.length - 1, pts.length - 2]]) {
    const p = new T.Vector3(...pts[i]), d = new T.Vector3(...pts[j]).sub(p).normalize(), e = p.clone().addScaledVector(d, 0.09)
    b.tube([[p.x, p.y, p.z], [e.x, e.y, e.z]], r * 1.28, n)
    b.tube([[e.x, e.y, e.z], [e.x + d.x * 0.001, e.y + d.y * 0.001, e.z + d.z * 0.001], [e.x + d.x * 0.002, e.y + d.y * 0.002, e.z + d.z * 0.002]], t => r * (t < 0.5 ? 1.28 : 0.98), n)
  }
}
function rail(b: Builder, a: P3, c: P3, every = 1.5, h = 1) {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), k = Math.max(1, Math.round(l / every)), n = sides(b, 3, 5, 7, 9)
  b.use('engine/bright', 0xe8e4da)
  for (const y of [h, h * 0.52]) b.rod([a[0], a[1] + y, a[2]], [c[0], c[1] + y, c[2]], y === h ? 0.022 : 0.015, n)
  for (let i = 0; i <= k; i++) {
    const t = i / k, p: P3 = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t]
    b.use('iron', 0xe0dcd4).rod(p, [p[0], p[1] + h, p[2]], 0.018, n)
    if (b.q.tier) b.use('brass').ball(p[0], p[1] + h, p[2], 0.034, sides(b, 5, 6, 8, 10))
  }
}

/** One engine without its moving parts. Axis along x at z = 0; -z is the side of the starting platform. */
function engine(b: Builder) {
  const t = b.q.tier, N = sides(b, 14, 24, 38, 54), n = sides(b, 6, 10, 16, 22)
  // Bed plate with the crank pits between its girders
  b.use('engine/cast', 0xc9c5b6)
  for (const s of [-1, 1]) {
    b.box(-8.75, 8.75, 0, 0.72, s * 1.62 - 0.3, s * 1.62 + 0.3, { skip: 'y', cut: 1.1 })
    b.box(-8.8, 8.8, 0.72, 0.8, s * 1.62 - 0.38, s * 1.62 + 0.38, { cut: 1.1 })
    if (t) for (let x = -8.2; x < 8.6; x += 0.82) b.box(x - 0.03, x + 0.03, 0, 0.72, s * 1.92, s * 2.0, { skip: 'yY' + (s > 0 ? 'z' : 'Z'), cut: 2 })
  }
  b.use('engine/cast', 0x4a463c).face([-8.7, 0.015, 1.35], [17.4, 0, 0], [0, 0, -2.7], 1.4)
  const strip = (p: readonly [number, number], q: readonly [number, number]) => b.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0, () => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + 0.03; b.box(-l, l, -0.035, 0.035, -0.26, 0.26, { cut: b.q.tier > 1 ? 1.2 : 4 }) }, 0, 0, Math.atan2(q[1] - p[1], q[0] - p[0]))
  const out = [[-1.9, 0.8], [-1.55, 3.0], [-1.2, 5.2], [-1.42, 6.5]] as const, inn = [[-1.05, 0.8], [-0.88, 3.0], [-0.55, 5.2], [-0.3, 6.5]] as const
  const leg = b.proto(() => {
    b.use('engine/cast', 0xdcd8ca).prism([...inn, ...[...out].reverse()], 0.24, -0.12)
    b.tint(0xf4f0e2); for (const e of [out, inn]) for (let i = 0; i < 3; i++) strip(e[i], e[i + 1])
    if (t) {
      for (const y of [1.9, 3.0, 4.1, 5.2]) { const k = (y - 0.8) / 4.4; b.box(-1.9 + 0.7 * k, -1.05 + 0.5 * k, y - 0.03, y + 0.03, -0.2, 0.2, { skip: 'xX', cut: 2 }) }
      b.use('engine/bright'); for (const x of [-1.76, -1.2]) for (const z of [-0.3, 0.3]) b.cyl(x, 0.8, z, 0.05, 0.05, 0.14, 6)
    }
    b.use('engine/cast', 0xdcd8ca).box(-2.0, -0.95, 0.78, 0.86, -0.36, 0.36, { skip: 'y', cut: 2 })
  })
  for (const x of COL) {
    // Cross girder with the main bearing
    b.use('engine/cast', 0xc9c5b6).box(x - 0.34, x + 0.34, 0, 1.2, -1.35, 1.35, { skip: 'y', cut: 1 })
    b.tint(0xe6e2d4).box(x - 0.4, x + 0.4, 1.2, SY, -0.62, 0.62, { skip: 'y', cut: 1 })
    axX(b, x - 0.38, SY, 0, () => { b.lathe([[0.3, 0], [0.56, 0], [0.56, 0.76], [0.3, 0.76]], n, 1, 1) })
    b.use('brass').at(0, 0, 0, () => axX(b, x - 0.41, SY, 0, () => b.lathe([[0.28, 0], [0.4, 0], [0.4, 0.82], [0.28, 0.82]], n)))
    b.use('engine/bright'); for (const z of [-0.47, 0.47]) for (const q of t ? [-0.22, 0.22] : [0]) b.cyl(x + q, SY + 0.28, z, 0.06, 0.06, 0.34, 6)
    for (const s of [0, PI]) b.stamp(leg, x, 0, 0, -HP + s)
    // Tie between the legs
    b.use('engine/cast', 0xdcd8ca).box(x - 0.12, x + 0.12, 5.9, 6.5, -0.6, 0.6, { skip: 'Yy', cut: 2 })
  }
  // Soleplate of the cylinders
  b.use('engine/cast', 0xbdb9aa).box(-8.72, 8.72, 6.5, 6.94, -1.45, 1.45, { cut: 1.1 })
  if (t) { b.tint(0xe6e2d4); for (let x = -8.3; x < 8.6; x += 0.69) b.box(x - 0.025, x + 0.025, 6.55, 6.9, -1.52, -1.45, { skip: 'yYZ', cut: 2 }); b.box(-8.76, 8.76, 6.9, 6.98, -1.56, -1.45, { skip: 'Z', cut: 1.2 }).box(-8.76, 8.76, 6.48, 6.55, -1.56, -1.45, { skip: 'Z', cut: 1.2 }) }
  CYL.forEach(([x, r], i) => {
    const hi = 9.35 + (i === 1 ? -0.1 : 0)
    b.at(x, 0, 0, () => {
      b.use('engine/cast', 0xe6e2d4).lathe([[r + 0.16, 6.94], [r + 0.16, 7.06], [r, 7.08]], N)
      b.use('engine/clad').lathe(t ? [[r, 7.06], [r, 7.6], [r, 8.2], [r, 8.8], [r, hi]] : [[r, 7.06], [r, 8.2], [r, hi]], N)
      b.use('engine/cast', 0xe6e2d4).lathe([[r, hi - 0.02], [r + 0.15, hi], [r + 0.15, hi + 0.13], [r + 0.12, hi + 0.14], [r + 0.12, hi + 0.26], [r - 0.12, hi + 0.28], [r * 0.5, hi + 0.42], [0.2, hi + 0.46], [0.001, hi + 0.46]], N)
      if (t > 1) { b.use('engine/bright'); const m = Math.round(r * 18); const nut = b.proto(() => { b.use('engine/bright').cyl(0, 0, 0, 0.036, 0.034, 0.07, 6, false).disc(0, 0.07, 0, 0.034, 6) }); for (let j = 0; j < m; j++) { const a = (j / m) * 2 * PI; b.stamp(nut, Math.cos(a) * r, hi + 0.265, Math.sin(a) * r); if (Math.sin(a) < 0.2) b.stamp(nut, Math.cos(a) * (r + 0.1), 7.05, Math.sin(a) * (r + 0.1)) } }
      if (t) for (let j = 0; j < 8; j++) b.at(0, hi + 0.26, 0, () => b.use('engine/cast', 0xe6e2d4).prism([[0.22, 0.06], [r - 0.15, 0], [r - 0.15, 0.05], [0.22, 0.2]], 0.04, -0.02), (j / 8) * 2 * PI)
      // Stuffing box of the piston rod
      b.use('brass').lathe([[0.15, 6.2], [0.25, 6.22], [0.25, 6.3], [0.31, 6.32], [0.31, 6.5]], n)
      // Guide of the crosshead
      b.use('engine/cast', 0xdcd8ca).box(-0.5, 0.5, 2.7, 6.5, 0.9, 1.06, { skip: 'yY', cut: 1 })
      b.use('engine/bright').box(-0.4, 0.4, 2.85, 6.3, 0.84, 0.9, { skip: 'Z', cut: 0.9 })
      b.use('engine/cast', 0xe6e2d4); for (const y of [2.72, 4.5, 6.2]) b.box(COL[i + 1] - x + 0.12, COL[i] - x - 0.12, y - 0.12, y + 0.12, 1.0, 1.3, { skip: 'xX', cut: 1.4 })
      for (const q of [-0.5, 0.5]) b.box(q - 0.04, q + 0.04, 2.7, 6.5, 0.9, 1.3, { skip: 'yY', cut: 1.4 })
      // Indicator cocks, drains, oil box with its pipes
      if (t) {
        b.use('brass', 0xffe9c0)
        for (const y of [7.25, hi - 0.22]) b.rod([0, y, -r], [0, y, -r - 0.16], 0.025, 6).ball(0, y, -r - 0.16, 0.045, 7)
        b.rod([0, 7.25, -r - 0.14], [0, hi - 0.22, -r - 0.14], 0.014, 6)
        b.use('engine/cast', 0xe6e2d4).box(-0.24, 0.24, 6.05, 6.2, -1.42, -1.26, { cut: 2 }); b.use('brass', 0xffe9c0)
        for (const q of [-0.16, 0, 0.16]) b.tube([[q, 6.05, -1.34], [q, 5.9, -1.3], [q * 1.4, 5.85, -0.6], [q * 1.4, 6.2, -0.28]], 0.009, 4)
      }
    })
    // Valve chest beside the cylinder and its spindle guide
    const vx = (COL[i] + (i ? CYL[i - 1][0] - CYL[i - 1][1] - 0.12 : COL[0] + 0.55) + x + r + 0.12) / 3, vr = Math.min(0.5, ((i ? CYL[i - 1][0] - CYL[i - 1][1] : 9) - x - r) / 2 - 0.02)
    b.at(vx, 0, -0.35, () => {
      b.use('engine/clad', 0xf4ece0).lathe([[vr, 6.9], [vr, 7.8], [vr, 9.0]], n + 4)
      b.use('engine/cast', 0xe6e2d4).lathe([[vr, 8.96], [vr + 0.08, 8.98], [vr + 0.08, 9.12], [vr * 0.9, 9.15], [0.12, 9.24], [0.001, 9.24]], n + 4)
    })
    if (t) { b.use('brass').cyl(x + 1.17, 6.3, 0, 0.12, 0.14, 0.22, n); b.use('engine/cast', 0xe6e2d4).box(x + 1.02, x + 1.32, 4.95, 5.1, -0.09, 1.02, { cut: 2 }).box(x + 1.02, x + 1.32, 4.85, 5.2, -0.14, 0.14, { cut: 2 }) }
  })
  // Receivers from cylinder to cylinder behind the casings
  for (const [a, c, r] of [[2.45, -1.95, 0.36], [-1.95, -6.3, 0.46]] as const) pipe(b, [[a, 8.3, 1.2], [a, 8.3, 2.05], [c, 8.3, 2.05], [c, 8.3, 1.2]], r, 'engine/lag', 0xfff6e6)
  pipe(b, [[-1.95, 7.6, 1.2], [-1.95, 7.6, 2.5], [6.5, 7.6, 2.5], [6.5, 7.6, 1.2]], 0.44, 'engine/lag', 0xfff6e6)
  // Exhaust of the low-pressure cylinders to the turbine room
  pipe(b, [[6.5, 8.5, 1.3], [6.5, 8.5, 3.5], [6.5, 4.4, 3.9], [-10.4, 4.4, 3.9]], 0.72, 'engine/lag', 0xf0e6d4, false)
  pipe(b, [[-6.3, 8.5, 1.3], [-6.3, 8.5, 3.5], [-6.3, 4.9, 3.9]], 0.72, 'engine/lag', 0xf0e6d4, false)
  // Main steam to the high-pressure cylinder, with its stop valve
  pipe(b, [[10.45, 10.6, -0.2], [2.45, 10.6, -0.2], [2.45, 9.65, -0.2]], 0.26, 'engine/lag', 0xfff6e6)
  b.use('engine/cast', 0xe6e2d4).at(4.9, 10.6, -0.2, () => b.lathe([[0.27, -0.45], [0.42, -0.43], [0.42, -0.35], [0.33, -0.28], [0.44, 0], [0.33, 0.28], [0.42, 0.35], [0.42, 0.43], [0.27, 0.45]], n + 4), 0, 0, HP)
  b.use('engine/bright').rod([4.9, 10.6, -0.3], [4.9, 10.6, -1.25], 0.035, 6); b.at(4.9, 10.6, -1.22, () => wheel(b, 0.34))
  // Shaft into the tunnel; turning wheel at the forward end
  b.use('engine/bright'); drum(b, -10.5, -8.7, SY, 0, 0.27, n); drum(b, -9.3, -9.06, SY, 0, 0.5, n + 4); drum(b, -9.05, -8.9, SY, 0, 0.5, n + 4)
  if (t) for (let j = 0; j < 8; j++) { const a = (j / 8) * 2 * PI; drum(b, -9.38, -8.84, SY + Math.cos(a) * 0.39, Math.sin(a) * 0.39, 0.045, 6) }
  // Starting platform side: guard rails
  rail(b, [-8.6, 0, -2.18], [8.6, 0, -2.18], 2.1, 1.02)
}
/** Crankshaft with four throws and its eccentrics, around its own axis. */
function crank(b: Builder) {
  const t = b.q.tier, n = sides(b, 8, 12, 20, 28)
  b.use('engine/bright')
  const cut = [8.9, ...CYL.flatMap(([x]) => [x + 0.66, x - 0.66]), -8.8]
  for (let i = 0; i < cut.length; i += 2) drum(b, cut[i + 1], cut[i], 0, 0, 0.255, n)
  CYL.forEach(([x], i) => b.at(x, 0, 0, () => {
    b.use('engine/bright'); drum(b, -0.34, 0.34, R, 0, 0.25, n)
    for (const s of [-1, 1]) b.at(s * 0.5, 0, 0, () => {
      // Webs: rounded at both ends
      const k = sides(b, 4, 6, 9, 12), web: [number, number][] = []
      for (let j = 0; j <= k; j++) { const a = -HP + (j / k) * PI - HP; web.push([Math.cos(a) * 0.42, Math.sin(a) * 0.42]) }
      for (let j = 0; j <= k; j++) { const a = (j / k) * PI; web.push([Math.cos(a) * 0.38, R + Math.sin(a) * 0.38]) }
      b.use('engine/bright', 0xf0eeea).at(0, 0, 0, () => b.prism(web, 0.3, -0.15), HP)
    })
    if (t) for (const [q, a] of [[1.06, 1.9], [1.3, -1.5]] as const) { b.use('engine/cast', 0x9c978c); drum(b, q - 0.1, q + 0.1, Math.cos(a) * ER, Math.sin(a) * ER, 0.4, n) }
  }, 0, PHASE[i]))
  // Turning wheel with teeth
  b.use('engine/cast', 0xb8b2a4); drum(b, 8.95, 9.15, 0, 0, 0.3, n)
  axX(b, 8.98, 0, 0, () => b.lathe([[0.78, 0], [0.98, 0], [0.98, 0.14], [0.78, 0.14], [0.78, 0]], n * 2))
  for (let j = 0; j < 6; j++) b.at(9.05, 0, 0, () => b.box(-0.04, 0.04, 0.25, 0.8, -0.06, 0.06, { skip: 'yY', cut: 2 }), 0, (j / 6) * 2 * PI)
  if (t) { b.use('engine/bright', 0xc8c4bc); for (let j = 0; j < 40; j++) b.at(9.05, 0, 0, () => b.box(-0.07, 0.07, 0.96, 1.03, -0.035, 0.035, { skip: 'y', cut: 2 }), 0, (j / 40) * 2 * PI) }
}
/** Connecting rod: crank pin at the origin, crosshead pin at (0, L, 0). */
function rod(b: Builder) {
  const t = b.q.tier, n = sides(b, 7, 12, 18, 26)
  b.use('engine/bright', 0xf4f2ee).box(-0.3, 0.3, 0.06, 0.42, -0.4, 0.4, { cut: 2 }).box(-0.3, 0.3, -0.42, -0.06, -0.4, 0.4, { cut: 2 })
  b.use('brass').box(-0.32, 0.32, -0.06, 0.06, -0.38, 0.38, { cut: 2 }); axX(b, -0.33, 0, 0, () => b.lathe([[0.25, 0], [0.33, 0], [0.33, 0.66], [0.25, 0.66]], n))
  b.use('engine/bright'); for (const z of [-0.33, 0.33]) for (const x of t ? [-0.16, 0.16] : [0]) b.cyl(x, -0.54, z, 0.05, 0.05, 1.1, 6)
  b.lathe([[0.3, 0.42], [0.23, 0.56], [0.185, 0.8], [0.15, 1.9], [0.135, L - 0.75], [0.19, L - 0.55], [0.24, L - 0.45]], n)
  for (const s of [-1, 1]) b.box(s * 0.28 - 0.09, s * 0.28 + 0.09, L - 0.5, L + 0.2, -0.19, 0.19, { cut: 2 })
  b.box(-0.37, 0.37, L - 0.56, L - 0.4, -0.2, 0.2, { cut: 2 })
  b.use('brass'); for (const s of [-1, 1]) drum(b, s * 0.28 - 0.1, s * 0.28 + 0.1, L, 0, 0.145, n)
}
/** Crosshead with slipper and piston rod; gudgeon at the origin, slipper towards +z. */
function cross(b: Builder) {
  const n = sides(b, 7, 12, 18, 26)
  b.use('engine/bright', 0xf4f2ee).box(-0.17, 0.17, -0.2, 0.3, -0.24, 0.3, { cut: 2 }); drum(b, -0.42, 0.42, 0, 0, 0.11, n)
  b.box(-0.24, 0.24, -0.14, 0.24, 0.3, 0.66, { cut: 2 })
  b.use('engine/cast', 0xe6e2d4).box(-0.37, 0.37, -0.46, 0.5, 0.64, 0.78, { cut: 2 }); b.use('brass').box(-0.36, 0.36, -0.45, 0.49, 0.78, 0.835, { cut: 2 })
  b.use('engine/bright').lathe([[0.2, 0.3], [0.2, 0.46], [0.125, 0.5], [0.125, 1.4], [0.125, 2.75]], n)
  if (b.q.tier) { b.use('brass').cyl(0.1, 0.3, -0.16, 0.035, 0.045, 0.12, 8); b.cyl(-0.1, 0.3, -0.16, 0.035, 0.045, 0.12, 8) }
}
/** Eccentric strap with its rod; pin of the valve spindle at (0, EL, 0). */
function eccentric(b: Builder) {
  const n = sides(b, 8, 14, 22, 30)
  axX(b, -0.085, 0, 0, () => { b.use('engine/bright', 0xf0eee8).lathe([[0.41, 0], [0.5, 0], [0.5, 0.17], [0.41, 0.17]], n) })
  b.box(-0.07, 0.07, 0.46, 0.62, -0.17, 0.17, { cut: 2 }).box(-0.03, 0.03, 0.6, EL + 0.06, -0.06, 0.06, { cut: 2 })
  for (const s of [-1, 1]) b.box(-0.06, 0.06, -0.13, 0.13, s * 0.53 - 0.05, s * 0.53 + 0.05, { cut: 2 })
}
function spindle(b: Builder) {
  const n = sides(b, 5, 8, 12, 16)
  b.use('engine/bright').box(-0.1, 0.1, -0.16, 0.16, -0.12, 0.12, { cut: 2 }).lathe([[0.055, 0.14], [0.055, 1.0], [0.055, 2.2]], n)
}

function hull(b: Builder) {
  const t = b.q.tier
  b.use('hall/plate', 0xd8d2c8).face([-X, 0, Z], [2 * X, 0, 0], [0, 0, -2 * Z], sides(b, 1.5, 1, 0.7, 0.55)); b.floor(-X, X, -Z, Z, 0, 0, 'x', 'iron')
  b.use('engine/wall', 0xb0aca0).face([-X, H, -Z], [2 * X, 0, 0], [0, 0, 2 * Z], 2)
  const wall = (w: number, deep: number) => {
    b.use('engine/wall').face([-w, 0, 0], [2 * w, 0, 0], [0, H, 0], sides(b, 2, 1.5, 1.1, 0.9))
    b.use('engine/cast', 0xb4b0a4); for (let x = -w + 0.7; x < w; x += deep > 0.3 ? 1.05 : 1.5) b.box(x - 0.045, x + 0.045, 0, H, 0, deep, { skip: 'zyY', cut: sides(b, 5, 3, 1.4, 1) })
  }
  b.at(0, 0, -Z, () => wall(X, 0.36)); b.at(0, 0, Z, () => wall(X, 0.36), PI); b.at(-X, 0, 0, () => wall(Z, 0.13), HP); b.at(X, 0, 0, () => wall(Z, 0.13), -HP)
  // Stringers along the ship's side, beams under the deck far above
  b.use('engine/cast', 0xa8a498); for (const s of [-1, 1]) for (const y of [2.6, 5.6, 8.6]) b.box(-X, X, y, y + 0.1, s > 0 ? Z - 0.5 : -Z, s > 0 ? Z : -Z + 0.5, { skip: 'xX' + (s > 0 ? 'Z' : 'z'), cut: 1.6 })
  for (let x = -9.6; x < 10; x += 1.6) b.box(x - 0.07, x + 0.07, H - 0.5, H, -Z, Z, { skip: 'YzZ', cut: sides(b, 5, 3, 2, 1.5) })
  for (const z of [-3, 3]) b.box(-X, X, H - 0.8, H, z - 0.1, z + 0.1, { skip: 'YxX', cut: 2 })
  for (const s of [-1, 1]) { b.wall(-X, s * (Z - 0.5), X, s * (Z - 0.5), 0, 4); b.wall(s * (X - 0.14), -Z, s * (X - 0.14), Z, 0, 8) }
  // Watertight doors: forward (entrance) and aft
  for (const s of [-1, 1]) b.at(s * (X - 0.02), 0, s > 0 ? 0 : -0.7, () => {
    b.use('engine/cast', 0xe6e2d4).box(-0.82, -0.6, 0, 3.9, 0.02, 0.28, { skip: 'zy', cut: 1 }).box(0.6, 0.82, 0, 3.9, 0.02, 0.28, { skip: 'zy', cut: 1 }).box(-0.82, 0.82, 3.9, 4.05, 0.02, 0.28, { skip: 'z', cut: 1 })
    const y = s > 0 ? 2.02 : 0.02
    if (s > 0) b.use('matte', 0x0c0a08).face([-0.6, 0, 0.14], [1.2, 0, 0], [0, 2.02, 0], 1)
    b.use('engine/cast', 0xb9a890).box(-0.62, 0.62, y, y + 1.85, 0.14, 0.2, { skip: 'z', cut: 0.7 }); b.tint(0xd6c8b0); for (let i = 0; i < 4; i++) b.box(-0.6, 0.6, y + 0.2 + i * 0.46, y + 0.27 + i * 0.46, 0.2, 0.25, { skip: 'z', cut: 2 })
    b.use('brass').rod([0, y + 1.8, 0.24], [0, 4.5, 0.24], 0.03, 7)
  }, s > 0 ? -HP : HP)
  // Auxiliary machinery along the ship's side: ballast and bilge pumps
  const k = sides(b, 8, 12, 18, 26)
  const pump = b.proto(() => {
    b.use('iron', 0xffffff).box(-0.8, 0.8, 0, 0.14, -0.45, 0.45, { skip: 'y', cut: 1 })
    for (const x of [-0.42, 0.42]) {
      b.at(x, 0.14, 0, () => { b.use('engine/cast', 0xb6c0ae).lathe([[0.3, 0], [0.3, 0.06], [0.24, 0.1], [0.24, 0.75], [0.3, 0.78], [0.3, 0.85], [0.1, 0.9]], k); b.use('engine/bright').cyl(0, 0.88, 0, 0.045, 0.045, 0.5, 8, false); for (const q of [-0.2, 0.2]) b.cyl(q, 0.85, 0, 0.025, 0.025, 0.55, 6, false); b.use('engine/clad').lathe([[0.1, 1.36], [0.27, 1.38], [0.27, 2.0], [0.2, 2.06], [0.001, 2.08]], k) })
    }
    b.use('brass').tube([[-0.42, 2.0, 0], [-0.42, 2.35, 0], [0.42, 2.35, 0], [0.42, 2.0, 0]], 0.04, sides(b, 4, 6, 8, 10))
    pipe(b, [[0, 0.6, 0.2], [0, 0.6, 0.75], [0, 3.6, 0.75]], 0.12, 'engine/cast', 0xb05a44, false)
  })
  for (const s of [-1, 1]) for (const x of [-6.6, -2.6, 1.6, 5.6]) { b.stamp(pump, x, 0, s * 9.75, s > 0 ? 0 : PI); b.solid(x - 0.8, x + 0.8, 0, 2, s * 9.75 - 0.45, s * 9.75 + 0.45); contact(b, x, s * 9.75, 0.95, 0.6) }
  for (const s of [-1, 1]) { pipe(b, [[-10.4, 3.7, s * 10.4], [10.4, 3.7, s * 10.4]], 0.16, 'engine/cast', 0xb05a44, false); pipe(b, [[-10.4, 9.7, s * 9.8], [10.4, 9.7, s * 9.8]], 0.24, 'engine/lag', 0xffffff, false) }
  if (t) for (const s of [-1, 1]) for (const [r, y, c] of [[0.05, 3.35, 0xa8522e], [0.035, 3.2, 0x5f7280]] as const) b.use('paint', c).rod([-10.4, y, s * 10.45], [10.4, y, s * 10.45], r, 6)
  // Escape ladders up the forward bulkhead
  for (const z of [-2.2, 2.2]) {
    b.use('iron', 0xffffff); for (const q of [-0.22, 0.22]) b.box(X - 0.36, X - 0.32, 0, H - 1, z + q - 0.025, z + q + 0.025, { skip: 'y', cut: 2 })
    for (let y = 0.3; y < H - 1; y += 0.3) b.use('engine/bright').rod([X - 0.34, y, z - 0.22], [X - 0.34, y, z + 0.22], 0.012, sides(b, 3, 4, 5, 6))
    b.solid(X - 0.4, X, 0, 3, z - 0.27, z + 0.27)
  }
}
/** Stair and gallery at the height of the crossheads, on the port side of the starting platform. */
function gallery(b: Builder) {
  const t = b.q.tier, steps = 20
  const plat = (x0: number, x1: number, z0: number, z1: number, y = GY) => {
    b.use('engine/grate').face([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], sides(b, 2, 1.2, 0.8, 0.6))
    b.use('iron', 0xffffff); for (const z of [z0, z1]) b.box(x0, x1, y - 0.12, y + 0.03, z - 0.02, z + 0.02, { cut: 2 }); for (const x of [x0, x1]) b.box(x - 0.02, x + 0.02, y - 0.12, y + 0.03, z0, z1, { cut: 2 })
    for (let x = x0 + 1.6; x < x1 - 0.5; x += 1.6) b.box(x - 0.025, x + 0.025, y - 0.1, y - 0.01, z0, z1, { skip: 'zZ', cut: 2 })
  }
  plat(SX0, 9.1, G0, G1); b.floor(SX0, 9.1, G0, G1, GY, GY, 'x', 'iron')
  rail(b, [SX1, GY, G1], [9.1, GY, G1], 1.65); rail(b, [SX0, GY, G0], [9.1, GY, G0], 1.65); rail(b, [9.1, GY, G0], [9.1, GY, G1], 1.1)
  b.wall(SX1, G1, 9.1, G1, GY, GY + 1.1); b.wall(SX0, G0, 9.1, G0, GY, GY + 1.1); b.wall(9.1, G0, 9.1, G1, GY, GY + 1.1); b.wall(SX0, G0, SX0, FOOT, GY - 3, GY + 1.1)
  // Brackets from the columns, struts to the floor at the landing
  b.use('engine/cast', 0xdcd8ca); for (const x of COL) b.box(x - 0.07, x + 0.07, GY - 0.3, GY - 0.12, -4.1, G1, { skip: 'z', cut: 2 })
  b.use('iron', 0xffffff); for (const x of [SX0, SX1]) b.box(x - 0.04, x + 0.04, 0, GY - 0.1, G1 - 0.04, G1 + 0.04, { skip: 'yY', cut: 1.5 })
  b.solid(SX1 - 0.06, SX1 + 0.06, 0, 3, G1 - 0.06, G1 + 0.06)
  // Stair across the aft bulkhead
  const run = FOOT - G1, h = (z: number) => ((FOOT - z) / run) * GY, a = Math.atan2(GY, run), len = Math.hypot(GY, run)
  b.use('engine/cast', 0xdcd8ca); for (const x of [SX0, SX1]) b.at(x, 0, FOOT, () => b.box(-0.025, 0.025, -0.16, 0.1, -len, 0, { cut: 1.4 }), 0, a)
  for (let i = 1; i < steps; i++) { const y = (i / steps) * GY, z = FOOT - (i / steps) * run; b.use('engine/grate').face([SX0, y, z + 0.13], [SX1 - SX0, 0, 0], [0, 0, -0.26], 2); if (t) b.use('brass').box(SX0 + 0.03, SX1 - 0.03, y - 0.03, y + 0.005, z + 0.12, z + 0.145, { skip: 'xX', cut: 2 }) }
  rail(b, [SX1, 0.06, FOOT], [SX1, GY, G1], 1.1); rail(b, [SX0, 0.06, FOOT], [SX0, GY, G1], 1.1)
  b.floor(SX0, SX1, G1, FOOT, GY, 0, 'z', 'iron')
  for (let i = 0; i < 12; i++) { const z0 = G1 + (i * run) / 12, z1 = z0 + run / 12, y = h(z1); b.wall(SX1, z0, SX1, z1, y, h(z0) + 1); if (i > 5) b.solid(SX0, SX1, 0, y, z0, z1) }
  // High gratings behind the cylinders, reached by the engineers' ladders
  for (const s of [-1, 1]) { const z0 = s > 0 ? 6.9 : -7.7, z1 = s > 0 ? 7.7 : -6.9; plat(-8.9, 10.4, z0, z1, 6.96); rail(b, [-8.9, 6.96, s * 7.7], [10.4, 6.96, s * 7.7], 2.05, 0.95) }
  plat(9.2, 10.45, -7.7, 7.7, 6.96); rail(b, [9.2, 6.96, -6.9], [9.2, 6.96, 6.9], 1.7, 0.95)
}
/** Handles, wheels, gauges and telegraphs of the starting platform. */
function controls(b: Builder, ctx: Ctx) {
  const t = b.q.tier, n = sides(b, 8, 12, 20, 28)
  const two = b.proto(() => {
    // Console before the middle column: steam, reversing gear, drains
    b.use('engine/cast', 0xb9c2b0).box(-1.1, 1.1, 0, 0.1, -0.3, 0.3, { skip: 'y', cut: 1 }).box(-1.0, 1.0, 0.1, 0.92, -0.2, 0.2, { skip: 'yY', cut: 0.8 }); b.tint(0xe0e0d0).box(-1.08, 1.08, 0.92, 1.0, -0.28, 0.28, { cut: 0.9 })
    b.use('brass').box(-0.94, 0.94, 1.0, 1.02, -0.22, 0.22, { skip: 'y', cut: 1 })
    for (let i = 0; i < 5; i++) {
      const x = -0.84 + i * 0.2, lean = [-0.3, 0.22, -0.12, 0.3, -0.25][i]
      b.use('brass').box(x - 0.045, x + 0.045, 1.02, 1.08, -0.16, 0.16, { skip: 'y', cut: 2 })
      b.at(x, 1.04, 0, () => { b.use('engine/bright').rod([0, 0, 0], [0, 0.62, 0], 0.014, sides(b, 4, 5, 7, 9)); b.use('brass').ball(0, 0.64, 0, 0.032, sides(b, 5, 7, 10, 12)) }, 0, lean)
    }
    b.use('engine/bright').rod([0.62, 1.0, 0], [0.62, 1.38, 0], 0.04, n); b.at(0.62, 1.4, 0, () => wheel(b, 0.3, 6), 0, HP - 0.5)
    b.at(0.3, 0.52, 0.22, () => wheel(b, 0.2), 0); b.at(-0.4, 0.52, 0.22, () => wheel(b, 0.2), 0)
  })
  for (const s of [-1, 1]) {
    b.stamp(two, 0.3, 0, s * 2.62, s > 0 ? PI : 0); b.solid(-0.8, 1.4, 0, 1.1, s * 2.62 - 0.3, s * 2.62 + 0.3); contact(b, 0.3, s * 2.62, 1.25, 0.45)
    // Gauge board on two legs above the console
    b.at(0.3, 0, s * 2.98, () => {
      b.use('engine/bright'); for (const x of [-0.95, 0.95]) b.rod([x, 0, 0], [x, 2.9, 0], 0.03, sides(b, 5, 6, 9, 12))
      b.use('bridge/teak').box(-1.1, 1.1, 1.72, 2.84, -0.03, 0.03, { cut: 0.7 }); b.use('brass').box(-1.12, 1.12, 2.84, 2.87, -0.04, 0.045, { cut: 2 }).box(-1.12, 1.12, 1.69, 1.72, -0.04, 0.045, { cut: 2 })
      const g = (x: number, y: number, r: number) => axZ(b, x, y, 0.03, () => b.use('brass').lathe([[r, 0], [r, 0.05], [r - 0.02, 0.07], [r - 0.035, 0.05]], n + 4))
      for (const [x, y, r] of DIALS) g(x, y, r)
    }, s > 0 ? PI : 0)
    DIALS.forEach(([x, y, r, name]) => faces.put(name, 0.3 + (s > 0 ? -x : x), y, s * (2.98 - 0.082), 2 * r - 0.06, 2 * r - 0.06, [0.62, 0, 0.1], s > 0 ? PI : 0, 0, 0, n))
    faces.put(s > 0 ? 'star' : 'port', 0.3, 2.74, s * (2.98 - 0.034), 0.9, 0.11, [0.55, 0, 0.06], s > 0 ? PI : 0)
  }
  // Two telegraphs from the bridge
  for (const s of [-1, 1]) {
    b.at(-1.9, 0, s * 0.95, () => {
      b.use('brass').lathe([[0.001, 0], [0.24, 0], [0.24, 0.05], [0.15, 0.09], [0.09, 0.16], [0.075, 0.9], [0.1, 0.98], [0.1, 1.02]], n)
      b.at(-0.1, 1.28, 0, () => b.lathe([[0.001, 0], [0.24, 0], [0.285, 0.03], [0.285, 0.17], [0.27, 0.2], [0.235, 0.2]], n * 2), 0, 0, -HP)
      b.rod([0, 1.0, 0], [0, 1.06, 0], 0.07, 8)
      b.use('engine/cast', 0xe6e2d4).tube([[-0.05, 0.02, 0], [-0.3, 0.02, 0]], 0.03, 6)
    })
    faces.put('telegraph', -1.807, 1.28, s * 0.95, 0.47, 0.47, [0.75, 0, 0.12], HP, 0, 0, n * 2)
    b.solid(-2.1, -1.7, 0, 1.5, s * 0.95 - 0.2, s * 0.95 + 0.2); contact(b, -1.9, s * 0.95, 0.34, 0.34)
  }
  b.part('needles', -1.795, 1.28, 0, () => { for (const s of [-1, 1]) b.at(0, 0, s * 0.95, () => b.use('paint', 0x141210).box(0, 0.004, -0.05, 0.2, -0.012, 0.012, { cut: 2 })) })
  b.interact({ id: 'telegraph', x: -1.9, y: 1.1, z: 0, r: 2.3, label: () => 'Telegraf: ' + ORDERS[(order + 1) % 4][0], on: () => {
    order = (order + 1) % 4
    ctx.sound.play('telegraph', { x: -1.9 - 34.2, y: 1.3 - 8.8, z: 0 })
    void ctx.ui.say('', ['Die Zeiger springen auf „Full ahead“. Beide Maschinen laufen mit voller Umdrehung: rund 75 in der Minute.', 'Halbe Fahrt. Der Maschinist drosselt den Dampf zum Hochdruckzylinder.', 'Langsame Fahrt. Jetzt lässt sich jede Kurbel einzeln verfolgen.', 'Stopp. Die Kurbeln kommen zur Ruhe. Zum Umsteuern würden nun die Schieber verstellt.'][order])
  } })
  // Clock and revolution counter at the aft end
  axX(b, -X + 0.13, 3.5, 1.3, () => b.use('brass').lathe([[0.001, 0], [0.3, 0], [0.3, 0.07], [0.27, 0.09], [0.25, 0.07]], n + 6)); faces.put('clock', -X + 0.205, 3.5, 1.3, 0.5, 0.5, [0.6, 0, 0.1], HP, 0, 0, n + 6)
  // Rack of spanners and an oil can bench against the forward bulkhead
  b.use('bridge/teak').box(X - 0.3, X - 0.24, 1.1, 1.9, 3.0, 5.6, { cut: 1 }); b.use('engine/bright'); for (let i = 0; i < 9; i++) { const z = 3.2 + i * 0.28, l = 0.3 + i * 0.045; b.box(X - 0.33, X - 0.3, 1.8 - l, 1.8, z - 0.018, z + 0.018, { skip: 'X', cut: 2 }); if (t) b.box(X - 0.34, X - 0.3, 1.78 - l, 1.84 - l + 0.03, z - 0.045, z + 0.045, { skip: 'X', cut: 2 }) }
  b.use('engine/cast', 0xb9a890).box(X - 0.75, X - 0.15, 0, 0.85, 3.0, 5.6, { skip: 'yX', cut: 1 }); b.solid(X - 0.75, X, 0, 1, 3, 5.6); contact(b, X - 0.45, 4.3, 0.4, 1.4)
  for (let i = 0; i < 4; i++) b.at(X - 0.45, 0.85, 3.3 + i * 0.3, () => { b.use(i % 2 ? 'brass' : 'steel').lathe([[0.08, 0], [0.085, 0.1], [0.03, 0.17], [0.012, 0.19], [0.006, 0.34]], n) })
}
const DIALS = [[-0.8, 2.3, 0.24, 'hp'], [-0.28, 2.3, 0.24, 'ip'], [0.24, 2.3, 0.24, 'lp'], [0.76, 2.3, 0.24, 'vac'], [-0.54, 1.9, 0.14, 'ip'], [-0.02, 1.9, 0.14, 'lp'], [0.5, 1.9, 0.14, 'vac']] as const

function lights(b: Builder) {
  const n = sides(b, 7, 10, 14, 20), LAMP = 0xffe3bd
  // Cage lamps on the columns, pendants above the engines
  const bracket = (x: number, y: number, z: number, s: number, k: number, r: number) => {
    b.use('brass').tube([[x, y + 0.25, z + s * 0.35], [x, y + 0.28, z + s * 0.1], [x, y + 0.1, z]], 0.014, 5); b.at(x, y, z, () => b.lathe([[0.17, 0], [0.12, 0.08], [0.04, 0.13], [0.03, 0.17]], n))
    b.use('lamp', 0xffe2b8).ball(x, y - 0.05, z, 0.065, n); b.lamp(x, y - 0.25, z - s * 0.1, k, LAMP, r)
  }
  for (const s of [-1, 1]) for (const x of [6.45, 2.45, -1.95, -6.3]) { bracket(x - 2.0, 3.45, s * 3.25, s, 1.35, 7.5); b.lamp(x, 7.6, s * 2.4, 1.0, 0xffe6cc, 6) }
  for (const s of [-1, 1]) for (const x of [-7, 0, 7]) {
    b.use('iron', 0xffffff).rod([x, H, s * 2.2], [x, 11.1, s * 2.2], 0.012, 4); b.use('paint', 0xe8e2d2).at(x, 11, s * 2.2, () => b.lathe([[0.3, -0.06], [0.16, 0.08], [0.04, 0.14]], n)); b.use('lamp', 0xffe2b8).ball(x, 10.94, s * 2.2, 0.09, n)
    b.lamp(x, 10.7, s * 2.2, 2.4, 0xffe8ca, 10)
    bracket(x - 1, 3.0, s * 9.0, s, 1.25, 7)
    b.lamp(x, 7.5, s * 9.6, 0.8, 0xffd8a8, 7)
  }
  b.lamp(0, 2.6, 0, 1.1, LAMP, 8); b.lamp(7.5, 2.8, 0, 1.1, LAMP, 7); b.lamp(-8, 2.8, 0, 1.2, LAMP, 7); b.lamp(X - 1.2, 3, 4.3, 0.8, LAMP, 5)
}

/** Repeated moving parts become instances: one draw call for all eight. */
interface Rig { crank: T.Group[]; rod: T.InstancedMesh[]; cross: T.InstancedMesh[]; ecc: T.InstancedMesh[]; spin: T.InstancedMesh[] }
let rig: Rig | null = null, owner: Builder | null = null
function assemble(b: Builder) {
  const inst = (name: string, k: number) => {
    const g = b.parts[name]
    if (!g) return []
    const out = (g.children as T.Mesh[]).map(m => { const i = new T.InstancedMesh(m.geometry, m.material, k); i.name = m.name; i.frustumCulled = false; i.instanceMatrix.setUsage(T.DynamicDrawUsage); return i })
    g.clear(); g.position.set(...(b.origin as [number, number, number])); g.add(...out); g.updateMatrixWorld(true)
    return out
  }
  rig = { crank: [b.parts.crank0, b.parts.crank1], rod: inst('rod', 8), cross: inst('cross', 8), ecc: inst('ecc', 16), spin: inst('spin', 8) }
  owner = b
}
const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), E = new T.Euler()
const set = (list: T.InstancedMesh[], i: number, x: number, y: number, z: number, rx: number, back: boolean) => {
  E.set(back ? -rx : rx, back ? PI : 0, 0, 'YXZ'); M.compose(V.set(x, y, z), Q.setFromEuler(E), ONE)
  for (const m of list) m.setMatrixAt(i, M)
}
function motion() {
  const r = rig!
  for (let e = 0; e < 2; e++) {
    // The two engines turn outwards, a little out of step.
    const s = e ? 1 : -1, th = s * turn + e * 0.7
    r.crank[e].rotation.x = th
    CYL.forEach(([x], i) => {
      const a = th + PHASE[i], k = e * 4 + i, z = s * EZ, py = SY + R * Math.cos(a), pz = R * Math.sin(a), top = Math.sqrt(L * L - pz * pz)
      set(r.rod, k, x, py, z + pz, Math.asin(-pz / L), e === 0)
      set(r.cross, k, x, py + top, z, 0, e === 0)
      if (!r.ecc.length) return
      ;[[1.06, 1.9], [1.3, -1.5]].forEach(([q, p], j) => {
        const c = a + p, ey = SY + ER * Math.cos(c), ez = ER * Math.sin(c)
        // Both rods meet at the link of the running spindle.
        const c0 = a + 1.9, ly = SY + ER * Math.cos(c0) + Math.sqrt(EL * EL - (ER * Math.sin(c0)) ** 2), dy = (j ? SY + EL * 1.0 : ly) - ey, l = Math.hypot(dy, ez)
        set(r.ecc, k * 2 + j, x + q, ey, z + ez, Math.asin(-ez / l), false)
        if (!j) set(r.spin, k, x + 1.17, ly, z, 0, e === 0)
      })
    })
  }
  for (const l of [r.rod, r.cross, r.ecc, r.spin]) for (const m of l) m.instanceMatrix.needsUpdate = true
}

export default station('engine', {
  size: [-X, X, H, -Z, Z], mood: 'engine',
  people: [
    { kind: 'officer', x: -0.9, y: 0, z: 1.75, yaw: 0.9, pose: 'stand', seed: 11 },
    { kind: 'officer', x: -1.1, y: 0, z: -1.9, yaw: -0.8, pose: 'stand', seed: 24 },
    { kind: 'sailor', x: 4.6, y: 0, z: -1.75, yaw: -HP, pose: 'stand', seed: 31 },
    { kind: 'sailor', x: 4.2, y: 0, z: 8.5, yaw: 0, pose: 'walk', path: [[-6, 8.5], [7.5, 8.5]], seed: 42, speed: 0.8 },
    { kind: 'officer', x: -9.85, y: GY, z: -2.65, yaw: 0.35, pose: 'stand', seed: 17 },
  ],
  *build(b, ctx) {
    faces = new Faces(b, 512, {
      telegraph: [0, 0, 256, 256, (g, w) => {
        const c = w / 2, cell = ['STOP', 'SLOW', 'HALF', 'FULL', 'FINISHED', 'STAND BY', 'FULL', 'HALF', 'SLOW'], at = [0, 0.56, 0.92, 1.28, 1.85, -1.85, -1.28, -0.92, -0.56]
        g.fillStyle = '#f2ecdc'; g.fillRect(0, 0, w, w); g.fillStyle = '#9c2217'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, w * 0.49, PI, PI * 1.5 - 0.3); g.fill()
        g.fillStyle = '#f2ecdc'; g.beginPath(); g.arc(c, c, w * 0.27, 0, 7); g.fill(); g.strokeStyle = '#1b1714'; g.lineWidth = 2
        at.forEach((a, i) => { g.save(); g.translate(c, c); g.rotate(a); g.fillStyle = i > 5 ? '#fff6e6' : '#1b1714'; g.font = `700 ${w * (i === 0 ? 0.07 : 0.042)}px Georgia,serif`; if (Math.abs(a) > 1.6) { g.translate(0, -w * 0.37); g.rotate(a > 0 ? -HP : HP); g.fillText(cell[i], 0, 0) } else g.fillText(cell[i], 0, -w * 0.4); g.restore() })
        for (const a of [-1.5, -1.1, -0.74, -0.3, 0.3, 0.74, 1.1, 1.5]) { g.beginPath(); g.moveTo(c + Math.sin(a) * w * 0.28, c - Math.cos(a) * w * 0.28); g.lineTo(c + Math.sin(a) * w * 0.49, c - Math.cos(a) * w * 0.49); g.stroke() }
        g.fillStyle = '#1b1714'; g.font = `700 ${w * 0.05}px Georgia,serif`; g.fillText('ASTERN', c - w * 0.13, c + w * 0.1); g.fillText('AHEAD', c + w * 0.13, c + w * 0.1); g.font = `${w * 0.036}px Georgia,serif`; arcText(g, 'J.W.RAY & CO. LIVERPOOL', c, c, -w * 0.43, 0, -0.075)
      }],
      hp: [256, 0, 192, 192, gaugeFace('H.P.', 300, 0.7)], ip: [448, 0, 192, 192, gaugeFace('I.P.', 120, 0.62)], lp: [640, 0, 192, 192, gaugeFace('L.P.', 40, 0.5)], vac: [832, 0, 192, 192, gaugeFace('VACUUM', 30, 0.9)],
      clock: [0, 256, 256, 256, clockFace(5, 40)],
      star: [256, 200, 512, 56, sign('STARBOARD ENGINE')], port: [256, 260, 512, 56, sign('PORT ENGINE')], plate: [256, 330, 512, 150, (g, w, h) => { g.fillStyle = '#b08a3c'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#2b2010'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20); g.font = `700 ${h * 0.24}px Georgia,serif`; g.fillText('HARLAND & WOLFF LTD', w / 2, h * 0.35); g.font = `${h * 0.19}px Georgia,serif`; g.fillText('BELFAST  ·  1911', w / 2, h * 0.66) }],
    })
    lights(b)
    const unit = b.proto(() => engine(b))
    yield
    b.stamp(unit, 0, 0, EZ); b.stamp(unit, 0, 0, -EZ, 0, [1, 1, -1])
    yield
    for (const s of [-1, 1]) {
      b.solid(-10.5, 9.25, 0, 3, Math.min(s * 3.1, s * 7.4), Math.max(s * 3.1, s * 7.4))
      contact(b, 0, s * EZ, 9.1, 2.35, 0.9, 0.008, 8)
      for (const x of [4.5, -4.1]) faces.put('plate', x, 6.72, s * (EZ - 1.535), 0.62, 0.18, [0.6, 0, 0.05], s > 0 ? PI : 0)
      b.part(s > 0 ? 'crank1' : 'crank0', 0, SY, s * EZ, () => crank(b))
    }
    b.part('rod', 2.45, SY + 0.6, EZ, () => rod(b)); b.part('cross', 2.45, 4.85, EZ, () => cross(b))
    if (b.q.tier) { b.part('ecc', 3.6, SY, EZ, () => eccentric(b)); b.part('spin', 3.6, 4.4, EZ, () => spindle(b)) }
    yield
    hull(b); yield
    gallery(b); controls(b, ctx)
    yield
    yield* finish(b, (x, y, z, _nx, ny, _nz, o) => {
      x -= b.origin[0]; y -= b.origin[1]; z -= b.origin[2]
      const e = Math.min(X - Math.abs(x), Z - Math.abs(z)), under = Math.abs(Math.abs(z) - EZ) < 1.4 && y < 6.6 && Math.abs(x) < 8.8
      o.ao = (0.66 + 0.34 * Math.min(1, e / 1.1)) * (y < 0.5 && ny < 0.5 ? 0.72 + 0.56 * Math.max(0, y) : 1) * (under ? 0.8 : 1)
      o.sky = 0
    })
    const m = faces.mesh('engine:faces'); m.userData.own = true
    b.part('faces', 0, 0, 0, () => {}).add(m)
    exit(b, ctx, 'engine', X - 0.2, 0)
    b.spot('engine', 9.0, 0, 0.3, PI - 0.04, 0.24)
    b.spot('engine/Manöverstand', 3.5, 0, -0.9, PI - 0.5, 0.13)
    b.spot('engine/Kurbeltrieb', 2.9, 0, 1.75, HP + 0.12, 0.02)
    b.spot('engine/Kreuzkopf', -0.7, GY, -2.62, -HP - 0.42, -0.24)
    rig = null
  },
  enter(_ctx, b) { if (owner !== b || !rig) assemble(b); order = 0; pace = 1; motion() },
  update(dt, ctx, b) {
    if (owner !== b || !rig) assemble(b)
    faces.update(ctx)
    pace += (ORDERS[order][1] - pace) * (1 - Math.exp(-dt * 0.9))
    if (pace < 0.004 && !ORDERS[order][1]) pace = 0
    turn = (turn + dt * 7.85 * pace * ctx.sea.speed) % (2 * PI)
    needle += (ORDERS[order][2] - needle) * (1 - Math.exp(-dt * 7)); b.parts.needles.children.length && needles(b, needle)
    motion()
  },
})
function needles(b: Builder, a: number) {
  // Both pointers live in one part; turn each about its own dial.
  const g = b.parts.needles
  if (g.children.length === 1 && !g.userData.two) { g.userData.two = true; const m = g.children[0] as T.Mesh; for (const s of [-1, 1]) { const h = new T.Group(); h.position.z = s * 0.95; const c = new T.Mesh(m.geometry.clone(), m.material); c.geometry.translate(0, 0, -s * 0.95); const ix = c.geometry.index!, half = ix.count / 2; c.geometry.setDrawRange(s < 0 ? 0 : half, half); h.add(c); g.add(h) } g.remove(m); m.geometry.dispose() }
  for (const h of g.children) { h.rotation.x = -a; h.updateMatrixWorld() }
}
function sign(text: string) { return (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = '#b08a3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#241a0c'; g.font = `700 ${h * 0.6}px Georgia,serif`; g.fillText(text, w / 2, h * 0.54) } }
