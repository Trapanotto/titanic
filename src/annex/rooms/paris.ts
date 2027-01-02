/** Café Parisien: a pavement café in trellis and ivy, 18 m of large windows to starboard, bays and sliding doors to the restaurant. */
import type { Builder } from '../../core/kit.ts'
import { material } from '../../core/kit.ts'
import { arch, bouquet, contact, frameProf, mould, palm, panel, rect, type P3, type Prof } from '../../world/furniture.ts'
import { travel } from '../../play/travel.ts'
import { exit, station } from '../room.ts'
import { HP, RAIL, bistro, by, coffee, fill, ivy, line, onWall, oval, pic, shade, trellis, tub } from '../gala.ts'

material('paris/floor', { meters: 1.2, bump: 0.3, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*3., f=fract(q)-.5, k=fract(q+.5)-.5; float n=fbm(p*9.,vec2(9.)), t=hash(mod(floor(q),3.)+5.);
  c=mix(vec3(.62,.50,.36),vec3(.70,.60,.45),t); float d=abs(k.x)+abs(k.y); c=mix(c,vec3(.17,.27,.20),1.-smoothstep(.155,.165,d)); c=mix(c,vec3(.66,.58,.44),1.-smoothstep(.055,.065,d));
  c*=.82+.3*n; float e=min(.5-max(abs(f.x),abs(f.y)),.5-max(abs(f.x),abs(f.y))); c*=mix(.55,1.,smoothstep(.003,.012,e)); h=smoothstep(0.,.01,e)*.002; r=.28+.28*n; m=0.;
}` })

/** Lamp-lit restaurant behind lace and glass, out of focus: one picture per tile. */
material('paris/glow', { kind: 'glow', meters: 1, size: 0.5, gain: 0.95, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float n=fbm(p*vec2(5.,3.),vec2(5.,3.)); c=mix(vec3(.30,.17,.085),vec3(.60,.40,.22),smoothstep(.15,.95,p.y)*.75+.35*n);
  for(int k=0;k<3;k++){ float x=.2+.3*float(k), y=.30+.05*mod(float(k),2.); vec2 q=(p-vec2(x,y))*vec2(1.,1.3); c+=vec3(.75,.42,.28)*exp(-dot(q,q)*160.); c+=vec3(.22,.11,.06)*exp(-dot(q,q)*22.); c*=1.-.45*exp(-pow((p.x-x-.13)*13.,2.)-pow(max(0.,p.y-.36)*12.,2.)); }
  vec2 q=p-vec2(.5,.9); c+=vec3(.55,.42,.26)*exp(-dot(q,q)*90.); h=0.; r=.3; m=0.;
}` })

const X0 = -9.14, X1 = 9.14, Z0 = -2.6, Z1 = 2.6, H = 2.74
const WHITE = 0xf6f2e6, GREEN = 0x86a080, MOSS = 0x55725c, LATH = 0xf4f1e2, GROUND = 0xaec0a0
const N = 9, P = (X1 - X0) / N, size: [number, number, number, number, number] = [X0, X1, H, Z0, Z1]
/** Bays of the restaurant wall. */
const BAYS = [-6.4, -2.9, 2.9, 6.4]
const TOP: Prof = [[0, 0, 0.6], [0.02, 0.05, 1.05], [0.07, 0.06, 0.85], [0.1, 0.12, 1], [0.14, 0.13, 0.9], [0.16, 0, 0.7]]
const TABLES: [number, number, number][] = [[-7.1, 1.55, 0], [-4.95, 1.55, 0], [-2.75, 1.55, 0], [-0.55, 1.55, 0], [1.65, 1.55, 0], [3.85, 1.55, 0], [6.05, 1.55, 0], [-4.7, -1.75, 0], [4.7, -1.75, 0]]

export default station('paris', {
  size, view: true, mood: 'veranda', z: 10.6,
  people: [
    { kind: 'lady', x: -3.57, y: 0, z: 1.55, yaw: 0, pose: 'sit', seed: 41, dress: 'day' },
    { kind: 'gentleman', x: -1.93, y: 0, z: 1.55, yaw: Math.PI, pose: 'sit', seed: 42, dress: 'day' },
    { kind: 'steward', x: -6.1, y: 0, z: -1.15, yaw: 0.25, pose: 'stand', seed: 43 },
    { kind: 'lady', x: 5.52, y: 0, z: -1.75, yaw: Math.PI, pose: 'sit', seed: 44, dress: 'day' },
    { kind: 'gentleman', x: 4.67, y: 0, z: 1.55, yaw: Math.PI, pose: 'sit', seed: 45, dress: 'day' },
    { kind: 'gentleman', x: -5.77, y: 0, z: 1.55, yaw: 0, pose: 'sit', seed: 46, dress: 'day' },
  ],
  *build(b, ctx) {
    const t = b.q.tier, an = by(b, 8, 10, 16, 24)
    b.use('paris/floor').face([X0, 0, Z1], [X1 - X0, 0, 0], [0, 0, Z0 - Z1]); b.floor(X0, X1, Z0, Z1, 0, 0, 'x', 'tile')
    for (const z of [Z0, Z1]) b.wall(X0, z, X1, z, 0, H)
    for (const x of [X0, X1]) b.wall(x, Z0, x, Z1, 0, H)
    const skirt = (x0: number, x1: number) => { b.use('paint'); line(b, x0, x1, 0, [[0, 0.04, 0.7], [0.14, 0.04, 1], [0.17, 0, 0.7]], MOSS) }
    const top = (x0: number, x1: number) => { b.use('paint'); line(b, x0, x1, H - 0.17, TOP, WHITE); line(b, x0, x1, H - 0.22, RAIL, GREEN) }
    /** Batten of green with a white fillet. */
    const post = (x: number, w = 0.05, h = H - 0.2) => { b.use('paint', GREEN).box(x - w, x + w, 0, h, 0, 0.05, { skip: 'yYz' }); b.tint(WHITE).box(x - w * 0.35, x + w * 0.35, 0.18, h, 0.05, 0.062, { skip: 'yYz' }) }

    // ---- seaward side ---------------------------------------------------------------------------------
    const ow = P - 0.42, sill = 0.72, head = 2.24, W1 = rect(-ow / 2, ow / 2, sill, head)
    const win = b.proto(() => {
      b.use('paint', GROUND).face([-P / 2, 0, 0], [P, 0, 0], [0, sill, 0]); b.face([-P / 2, head, 0], [P, 0, 0], [0, H - head, 0])
      for (const s of [1, -1]) b.at(s * (P / 2 - 0.105), 0, 0, () => trellis(b, -0.105, 0.105, sill, head, { ground: GROUND, lath: LATH, pitch: 0.14 }))
      trellis(b, -ow / 2, ow / 2, 0.17, sill - 0.05, { ground: GROUND, lath: LATH, back: t < 2 })
      if (t > 1) b.at(0, 0, 0, () => trellis(b, -P / 2, P / 2, head + 0.02, H - 0.2, { ground: GROUND, lath: LATH, pitch: 0.12, back: false }))
      b.use('paint'); mould(b, W1, [[0, 0, 1], [0, -0.17, 0.8]], 0xe8e4d4); mould(b, rect(-ow / 2 - 0.07, ow / 2 + 0.07, sill - 0.05, head + 0.07), frameProf(b, 0.07, 0.035), WHITE)
      mould(b, W1, [[0, -0.17, 0.7], [0, -0.1, 0.9], [0.055, -0.1, 1], [0.055, -0.17, 0.6]], WHITE)
      b.use('brass'); mould(b, rect(-ow / 2 + 0.055, ow / 2 - 0.055, sill + 0.055, head - 0.055), [[0, -0.13, 0.8], [0.012, -0.12, 1.1], [0.02, -0.14, 0.7]])
      b.use('paint', WHITE).box(-ow / 2 - 0.1, ow / 2 + 0.1, sill - 0.035, sill + 0.005, -0.1, 0.11, { skip: 'z' })
      b.box(-ow / 2, ow / 2, 1.86, 1.89, -0.16, -0.11, { skip: 'xX' })
      if (t) for (const x of [-ow / 4, 0, ow / 4]) b.box(x - 0.01, x + 0.01, 1.89, head, -0.155, -0.12, { skip: 'yY' })
      if (t) { b.use('brass'); for (const x of [-0.25, 0.25]) b.at(x, sill + 0.09, -0.08, () => b.tube([[-0.05, 0, 0], [-0.05, 0.015, 0.03], [0.05, 0.015, 0.03], [0.05, 0, 0]], 0.006, 4)) }
    })
    for (let i = 0; i < N; i++) b.stamp(win, X0 + (i + 0.5) * P, 0, Z1, Math.PI)
    b.use('glass').face([X1, sill, Z1 + 0.15], [X0 - X1, 0, 0], [0, head - sill, 0], 5)
    b.at(0, 0, Z1, () => {
      for (let i = 0; i <= N; i++) { post(X0 + i * P); if (i % 2 === 0 || t > 1) { const x = X0 + i * P, d = i % 2 ? 1 : -1, e = i === 0 ? 1 : i === N ? -1 : d; ivy(b, [[x + 0.02, 0.12, 0.06], [x - 0.04, 0.8, 0.06], [x + 0.05, 1.5, 0.06], [x, 2.15, 0.06], [x + 0.3 * e, 2.42, 0.06], [x + 0.95 * e, 2.4, 0.06]], 0.12, i % 2 ? 70 : 120, i * 13 + 5, 0.09) } }
      skirt(X0, X1); top(X0, X1)
    }, Math.PI)
    yield

    // ---- restaurant side: bays with lit windows, arched trellis, sliding doors ---------------------------
    const bay = b.proto(() => {
      // Three-sided window standing 0.45 m into the café
      const fw = 1.34, d = 0.42, lw = Math.hypot(0.42, d)
      const light = (w: number, lights: number) => {
        b.use('paint', GREEN).face([-w / 2, 0, 0], [w, 0, 0], [0, 0.84, 0]); trellis(b, -w / 2 + 0.06, w / 2 - 0.06, 0.2, 0.76, { ground: GROUND, lath: LATH, pitch: 0.13 }); mould(b, rect(-w / 2 + 0.02, w / 2 - 0.02, 0.16, 0.8), [[0, 0, 0.6], [0.01, 0.03, 1.05], [0.045, 0.028, 1], [0.055, 0, 0.7]], WHITE)
        b.use('paint', WHITE).face([-w / 2, 2.1, 0], [w, 0, 0], [0, H - 2.1, 0])
        b.use('paris/glow'); pic(b, -w / 2, w / 2, 0.84, 2.1, -0.03, [0, w / 1.34, 0, 1], 5)
        b.use('paint'); mould(b, rect(-w / 2, w / 2, 0.84, 2.1), [[0, 0.02, 0.8], [0.01, 0.03, 1.05], [0.05, 0.03, 1], [0.05, -0.03, 0.7]], WHITE)
        for (let i = 1; i < lights; i++) b.box(-w / 2 + (i * w) / lights - 0.014, -w / 2 + (i * w) / lights + 0.014, 0.88, 2.06, -0.03, 0.015, { skip: 'yYz' }); b.box(-w / 2, w / 2, 1.72, 1.745, -0.03, 0.015, { skip: 'xXz' })
        // Lace curtains seen from outside
        b.use('matte', 0xf4ead4); const n = by(b, 4, 8, 16, 24); for (const s of [1, -1]) b.sheet([0.88, 1.5, 2.06].map((y, j) => Array.from({ length: n + 1 }, (_, i): P3 => [s * (w / 2 - 0.05) - (s * i * w * [0.2, 0.22, 0.34][j]) / n, y, -0.012 + 0.008 * Math.sin(i * 1.9)])), s > 0)
        b.use('paint', WHITE).box(-w / 2, w / 2, 0.82, 0.86, 0, 0.09, { skip: 'z' }); line(b, -w / 2, w / 2, 0, [[0, 0.03, 0.7], [0.12, 0.03, 1], [0.15, 0, 0.7]], MOSS); line(b, -w / 2, w / 2, 2.14, RAIL, GREEN); line(b, -w / 2, w / 2, H - 0.17, TOP, WHITE)
      }
      b.at(0, 0, d, () => light(fw, 4))
      for (const s of [1, -1]) b.at(s * (fw / 2 + 0.21), 0, d / 2, () => light(lw, 2), s * Math.PI / 4)
      for (const s of [1, -1]) b.use('paint', GREEN).cyl(s * fw / 2, 0, d, 0.035, 0.035, H - 0.15, b.seg(8, 5), false)
    })
    const fields: [number, number][] = [[X0, -7.49], [-5.31, -3.99], [-1.81, -1.05], [1.05, 1.81], [3.99, 5.31], [7.49, X1]]
    b.at(0, 0, Z0, () => {
      for (const x of BAYS) { b.stamp(bay, x, 0, 0); b.solid(x - 0.9, x + 0.9, 0, H, 0, 0.44) }
      for (const [a, e] of fields) {
        const c = (a + e) / 2, w = e - a
        trellis(b, a, e, 0, H, { ground: GROUND, lath: LATH }); skirt(a, e); top(a, e); post(a + 0.05); post(e - 0.05)
        if (w > 1) b.at(c, 0, 0.026, () => {
          const A = arch(w - 0.42, 0.86, 1.82, 0.42, an); b.use('paint', 0xeaead6); fill(b, A, 0.004); b.at(0, 0, 0.005, () => trellis(b, -w / 2 + 0.34, w / 2 - 0.34, 0.95, 1.95, { ground: 0xd8dfc4, lath: LATH, square: true, pitch: 0.12 }))
          b.use('paint'); mould(b, arch(w - 0.3, 0.8, 1.82, 0.48, an), frameProf(b, 0.07, 0.045), WHITE); mould(b, arch(w - 0.2, 0.75, 1.82, 0.53, an), frameProf(b, 0.045, 0.03), GREEN)
          pot(b, 1.5)
        })
        for (const s of [1, -1]) { const x = c + s * (w / 2 - 0.1); ivy(b, [[x, 0.1, 0.06], [x - 0.05 * s, 0.9, 0.06], [x + 0.03, 1.7, 0.06], [x - 0.1 * s, 2.25, 0.06], [x - s * Math.min(0.5, w / 2), 2.42, 0.06]], 0.13, 105, x * 7 + 40, 0.09) }
      }
      // Sliding doors
      b.use('paint', GROUND).face([-1.05, 2.12, 0], [2.1, 0, 0], [0, H - 2.12, 0]); top(-1.05, 1.05)
      mould(b, [[1.05, 0], [1.05, 2.16], [-1.05, 2.16], [-1.05, 0]], [[-0.0, 0, 0.6], [0.01, 0.07, 1.05], [0.07, 0.06, 1], [0.1, 0.02, 0.8]], WHITE, false)
      for (const k of [-1, 1]) b.at(k * 0.475, 0, 0.012, () => {
        b.use('paris/glow'); pic(b, -0.44, 0.44, 0.86, 2.06, 0, k < 0 ? [0, 0.5, 0, 1] : [0.5, 1, 0, 1], 5); b.use('paint', WHITE); b.face([-0.475, 0, 0.005], [0.95, 0, 0], [0, 0.86, 0]); panel(b, -0.38, 0.38, 0.16, 0.76, WHITE, 0.05, 0.02)
        mould(b, rect(-0.475, 0.475, 0.84, 2.14), [[0, 0, 0.7], [0, 0.03, 1], [0.07, 0.03, 1], [0.08, 0, 0.7]], WHITE); for (const x of [-0.13, 0.13]) b.box(x - 0.012, x + 0.012, 0.9, 2.08, 0, 0.024, { skip: 'yYz' }); for (const y of [1.3, 1.7]) b.box(-0.41, 0.41, y - 0.012, y + 0.012, 0, 0.024, { skip: 'xXz' })
        b.use('brass').box(-k * 0.41 - 0.018, -k * 0.41 + 0.018, 0.98, 1.24, 0.03, 0.05, { skip: 'z' })
      })
    })
    yield

    // ---- ends ---------------------------------------------------------------------------------------------
    for (const s of ['x', 'X'] as const) onWall(b, s, s === 'x' ? X0 : X1, 0, () => {
      trellis(b, Z0, Z1, 0, H, { ground: GROUND, lath: LATH }); top(Z0, Z1); for (const x of [-2.55, -0.72, 0.72, 2.55]) post(x)
      if (s === 'X') {
        skirt(-2.6, -0.62); skirt(0.62, 2.6)
        b.use('furn/oak', 0xa87048).box(-0.52, 0.52, 0, 2.06, 0, 0.05, { skip: 'z' }); b.at(0, 0, 0.05, () => { panel(b, -0.42, 0.42, 0.14, 0.86, 0xa87048, 0.06, 0.022); b.use('window', 0xbfae88); fill(b, oval(0.25, 0.25, b.seg(28, 12), 0, 1.5), 0.006); b.use('brass'); mould(b, oval(0.3, 0.3, b.seg(28, 12), 0, 1.5), [[0, 0, 0.7], [0.01, 0.03, 1.1], [0.04, 0.03, 1], [0.055, 0.004, 0.7]]); b.box(0.4, 0.45, 0.96, 1.2, 0, 0.015, { skip: 'z' }).ball(0.425, 1.08, 0.055, 0.03, b.seg(9, 6)) })
        b.use('paint'); mould(b, [[0.52, 0], [0.52, 2.06], [-0.52, 2.06], [-0.52, 0]], [[-0.1, 0, 0.7], [-0.09, 0.08, 1.05], [-0.02, 0.08, 1], [0, 0.05, 0.8]], WHITE, false)
      } else { skirt(-2.6, 2.6); buffet(b) }
      for (const k of [1, -1]) {
        b.at(k * 1.63, 0, 0.026, () => { const A = arch(1.3, 0.9, 1.78, 0.5, an); b.use('paint', 0xeaead6); fill(b, A, 0.004); mould(b, arch(1.42, 0.84, 1.78, 0.56, an), frameProf(b, 0.07, 0.045), WHITE); mould(b, arch(1.52, 0.79, 1.78, 0.61, an), frameProf(b, 0.045, 0.03), GREEN); b.use('paint', GREEN); mould(b, oval(0.36, 0.36, b.seg(26, 12), 0, 1.55), [[0, 0.01, 0.7], [0.01, 0.04, 1.1], [0.035, 0.04, 1], [0.045, 0.01, 0.7]], GREEN); pot(b, 1.58) })
        ivy(b, [[k * 2.5, 0.1, 0.06], [k * 2.42, 0.9, 0.06], [k * 2.5, 1.8, 0.06], [k * 2.3, 2.4, 0.06], [k * 1.6, 2.46, 0.06]], 0.14, 130, 90 + k, 0.09); ivy(b, [[k * 0.76, 0.1, 0.06], [k * 0.82, 0.9, 0.06], [k * 0.74, 1.8, 0.06], [k * 0.85, 2.34, 0.06]], 0.1, 70, 70 + k, 0.09)
      }
    })
    yield
    // ---- ceiling: white beams with lattice between ----------------------------------------------------------
    b.use('paint', WHITE).face([X0, H, Z0], [X1 - X0, 0, 0], [0, 0, Z1 - Z0])
    for (let i = 0; i <= N; i++) { const x = X0 + i * P; b.use('paint', WHITE).box(x - 0.05, x + 0.05, H - 0.13, H, Z0, Z1, { skip: 'YzZ' }); b.tint(GREEN).box(x - 0.065, x + 0.065, H - 0.145, H - 0.12, Z0, Z1, { skip: 'YzZ' }) }
    for (const z of [-0.95, 0.95]) b.use('paint', WHITE).box(X0, X1, H - 0.11, H, z - 0.04, z + 0.04, { skip: 'YxX' })
    for (let i = 0; i < N; i++) {
      const x = X0 + (i + 0.5) * P
      if (t > 1) for (const [a, e] of [[-2.55, -1], [1, 2.55]]) b.at(x, H - 0.003, (a + e) / 2, () => trellis(b, -P / 2 + 0.07, P / 2 - 0.07, (a - e) / 2, (e - a) / 2, { lath: 0xd6dfc6, back: false, pitch: 0.2 }), 0, HP)
      if (t) b.at(x, H, 0, () => { b.use('paint'); panel(b, -P / 2 + 0.12, P / 2 - 0.12, -0.84, 0.84, 0xdfe6d0, 0.05, 0.025) }, 0, HP)
      if (i % 2 === 0) {
        const n = by(b, 8, 12, 18, 26)
        b.at(x, H, 0, () => { b.use('paint', WHITE).lathe([[0.02, -0.06], [0.15, -0.045], [0.19, -0.02], [0.2, 0]], n); b.use('brass').lathe([[0.1, -0.1], [0.125, -0.08], [0.11, -0.05]], n); b.use('lamp', 0xfff0d4).lathe([[0.001, -0.25], [0.06, -0.235], [0.105, -0.17], [0.108, -0.09]], n) })
        b.lamp(x, H - 0.6, 0, 1.15, 0xffe8c4, 5.5)
      }
    }
    for (const x of BAYS) b.lamp(x, 1.5, Z0 + 0.9, 0.3, 0xffcf90, 2.6)
    // ---- tables ----------------------------------------------------------------------------------------------
    const chair = b.proto(() => tub(b, { mat: 'gala/wicker', tint: 0xfff0d4, stint: 0x9db88c, back: 0.88 })); yield
    const table = b.proto(() => bistro(b, 0.37, 0xf6f2e4, 0xd9dcc8)), set = b.proto(() => coffee(b, 0.72, 0.4)), posy = b.proto(() => { b.use('gloss', 0x7fa08c).lathe([[0.03, 0.72], [0.05, 0.76], [0.03, 0.82], [0.042, 0.84]], b.seg(10, 5)); bouquet(b, 0.79, [0xf8efdc, 0xf0a8a8, 0xe05a66, 0xf6d890], 0.8, 9) })
    yield
    TABLES.forEach(([x, z], i) => {
      b.stamp(table, x, 0, z); b.stamp(i % 2 ? posy : set, x, 0, z, 0); b.solid(x - 0.33, x + 0.33, 0, 0.8, z - 0.33, z + 0.33)
      for (const q of [0, Math.PI]) { const cx = x + Math.cos(q) * 0.82; b.stamp(chair, cx, 0, z, -(q + Math.PI) + 0.12 * Math.sin(i * 3 + q)); b.solid(cx - 0.3, cx + 0.3, 0, 0.9, z - 0.3, z + 0.3) }
    })
    for (const [x, z, k] of [[8.65, 2.1, 1], [8.65, -2.05, 2], [-8.1, 2.15, 3]] as const) { b.at(x, 0, z, () => palm(b, 1.2, k, 'gloss', 0x7c9c84)); b.solid(x - 0.2, x + 0.2, 0, 1.2, z - 0.2, z + 0.2) }
    yield

    // ---- places ------------------------------------------------------------------------------------------------
    b.interact({ id: 'restaurant', x: 0, y: 1.1, z: Z0, r: 1.9, label: 'Zum À-la-carte-Restaurant', on: () => { ctx.sound.play('door', { volume: 0.5 }); void travel(ctx, 'restaurant/Schiebetüren zum Café') } })
    exit(b, ctx, 'paris', X1, 0)
    b.spot('paris', 7.9, 0, -0.45, Math.PI, -0.06)
    b.spot('paris/Fensterplatz', -5.6, 0, -0.15, 0.55, -0.16)
    b.spot('paris/Erker', 2.0, 0, -0.1, -1.05, -0.06)
    b.spot('paris/Restaurantdurchgang', 0, 0, -0.5, -HP, -0.02)
    b.spot('paris/Anrichte im Café', -7.05, 0, 0.0, Math.PI, -0.14)
    yield* shade(b, size, (_x, y, z, _nx, ny, nz) => (z > Z1 + 0.02 ? 0.9 : Math.min(0.92, 0.9 * Math.exp(-(Z1 - z) / 3.6) + 0.1) * (0.66 + 0.34 * Math.max(0, nz)) * (ny < -0.5 ? 0.7 : 1) * (y > 2.5 ? 0.9 : 1)))
  },
})

/** Flowers in a small green trough on the wall. */
function pot(b: Builder, y: number) {
  b.at(0, y - 0.16, 0.03, () => { b.use('gala/wicker', 0xe0cba0).at(0, 0, 0.015, () => b.lathe([[0.02, -0.06], [0.09, 0], [0.14, 0.11], [0.15, 0.13], [0.12, 0.12]], b.seg(16, 8), 1, 0.8, Math.PI, 0)); b.at(0, 0, 0.06, () => bouquet(b, 0.04, [0xf8efdc, 0xf0a8a8, 0xe05a66, 0xf6d890], 0.95, y * 7)) })
}
/** Sideboard with shelves of cups, coffee pots and plates. */
function buffet(b: Builder) {
  const t = b.q.tier, n = b.seg(14, 7)
  b.use('furn/oak', 0xa87048).box(-0.68, 0.68, 0.04, 0.84, 0.01, 0.46, { skip: 'yz' })
  b.at(0, 0, 0.46, () => { for (const s of [1, -1]) { panel(b, s * 0.33 - 0.29, s * 0.33 + 0.29, 0.12, 0.78, 0xa87048, 0.05, 0.02); b.use('brass').ball(s * 0.07, 0.5, 0.02, 0.018, 6) } })
  b.use('furn/marble').box(-0.72, 0.72, 0.84, 0.88, 0, 0.5, { skip: 'z' })
  b.use('paint', 0x8fa886).box(-0.64, 0.64, 0.88, 2.06, 0.03, 0.055, { skip: 'z' }); for (const s of [1, -1]) b.tint(WHITE).box(s * 0.64 - 0.02, s * 0.64 + 0.02, 0.88, 2.06, 0.03, 0.27, { skip: 'z' })
  for (let j = 0; j < 4; j++) {
    const y = 1.2 + j * 0.285
    b.use('paint', WHITE).box(-0.66, 0.66, y - 0.03, y, 0.03, 0.27, { skip: 'z' }); if (t) b.tint(GREEN).box(-0.66, 0.66, y - 0.05, y - 0.02, 0.27, 0.28, { skip: 'z' })
    if (j > 2) break
    b.use('gloss', 0xfaf6ec)
    for (let i = 0; i < by(b, 5, 7, 9, 9); i++) { const x = -0.55 + (i * 1.1) / (by(b, 5, 7, 9, 9) - 1); b.at(x, y, 0.16, () => { if (j === 1) b.at(0, 0.095, -0.05, () => b.lathe([[0.09, 0.012], [0.06, 0.003], [0.001, 0.003]], n), 0, HP - 0.25); else b.lathe([[0.022, 0], [0.042, 0.05], [0.044, 0.07], [0.038, 0.07], [0.001, 0.02]], n) }) }
    if (t) { b.use('brass').rod([-0.64, y + 0.045, 0.265], [0.64, y + 0.045, 0.265], 0.006, 4) }
  }
  b.at(-0.36, 0.88, 0.28, () => coffee(b, 0, 2)); for (let j = 0; j < 7; j++) b.use('gloss', 0xfaf6ec).at(0.12, 0.882 + j * 0.011, 0.3, () => b.lathe([[0.05, 0], [0.11, 0.014], [0.05, 0.008], [0.001, 0.008]], n))
  b.use('furn/silver').at(0.48, 0.88, 0.26, () => { b.lathe([[0.07, 0], [0.03, 0.03], [0.08, 0.1], [0.09, 0.2], [0.05, 0.28], [0.02, 0.3], [0.02, 0.33], [0.001, 0.35]], n); b.tube([[0, 0.1, 0.085], [0, 0.1, 0.13], [0, 0.07, 0.14]], 0.01, 4) })
  b.solid(-0.72, 0.72, 0, 2, 0, 0.5); contact(b, 0, 0.25, 0.74, 0.3, 0.9, 0.006, 6)
}
