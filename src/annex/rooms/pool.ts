/** Swimming bath on F deck: a tiled basin of 9.1 × 4.3 m, thirteen dressing boxes, two showers. */
import * as T from 'three'
import { material, type Builder } from '../../core/kit.ts'
import { contact, hash, mould, type P3, type Prof } from '../../world/furniture.ts'
import { exit, station, type Plan } from '../room.ts'
import * as P from '../props.ts'
import { by, clock, daylight, door, HP, on, Papers, PI, notice, plate, settle, SKY, type Gap } from '../salon.ts'

/** White glazed tiles of 15 cm, each a little different. */
material('pool/wall', { meters: 1.2, bump: 0.7, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ vec2 g=p*8., i=mod(floor(g),8.), f=min(fract(g),1.-fract(g)); float e=smoothstep(.012,.05,min(f.x,f.y)), n=hash(i+1.), w=fbm(p*12.,vec2(12.));
  c=mix(vec3(.58,.58,.54),vec3(.88,.90,.88)*(.92+.1*n)*(.97+.05*w),e); h=e*.0025; r=mix(.8,.10+.06*n,e); m=0.; }` })
/** Floor in white octagons with blue corner stones. */
material('pool/floor', { meters: 0.8, bump: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ vec2 g=p*4., i=mod(floor(g+.5),4.), f=fract(g)-.5, k=fract(g+.5)-.5; float d=.27-(abs(k.x)+abs(k.y)), e=min(.5-abs(f.x),.5-abs(f.y)), n=hash(mod(floor(g),4.)+2.), w=fbm(p*16.,vec2(16.)), a=smoothstep(-.012,.012,d), j=smoothstep(.0,.025,abs(d))*mix(smoothstep(0.,.025,e),1.,a);
  c=mix(vec3(.80,.81,.78)*(.9+.14*n),vec3(.07,.15,.34)*(.8+.5*hash(i)),a); c=mix(vec3(.40,.40,.37),c,j)*(.92+.14*w); h=j*.0018; r=mix(.8,.24,j); m=0.; }` })
/** Sea water under lamps. */
material('pool/water', { kind: 'glass', color: 0x6fc4c8, opacity: 0.5, rough: 0.07, meters: 1.6, bump: 1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ float a=fbm(p*4.+.3*vn(p*3.,vec2(3.)),vec2(4.)), b=fbm(p*9.,vec2(9.)); h=.030*a+.010*b; c=vec3(.50,.84,.86); r=.06; m=0.; }` })

const X = 6.86, Z = 4.57, H = 2.74, size: Plan['size'] = [-X, X, H, -Z, Z], W = 0xfbfaf4
/** Basin: half sizes, water line, depth shown, depth walked. */
const BX = 4.572, BZ = 2.134, WL = -0.16, DEEP = -1.85, WADE = -1.12, BLUE = 0x2c4f9c, NAVY = 0x1c2f66
/** Marble steps: first edge and far end in x, width in z. */
const SX = BX - 0.02, SE = BX - 2.1, SZ0 = 0.85, SZ1 = BZ, NS = 7
const CZ = -3.3, PITCH = 0.97, cab = (i: number) => (7 - i) * PITCH, TEAK = 0xa8764c

/** Glazed wall: blue foot, white field, blue band and white enamel above. */
function tiled(b: Builder, x0: number, x1: number, gaps: readonly Gap[] = [], h = H) {
  const part = (a: number, c: number, lo: number, hi: number) => { if (c - a < 0.01) return; for (const [y0, y1, m, k] of [[0, 0.15, 'pool/wall', BLUE], [0.15, 1.35, 'pool/wall', 0xffffff], [1.35, 1.5, 'pool/wall', BLUE], [1.5, 1.65, 'pool/wall', 0xffffff], [1.65, h, 'salon/white', W]] as const) { const p = Math.max(lo, y0), q = Math.min(hi, y1); if (q - p > 0.01) b.use(m, k).face([a, p, 0], [c - a, 0, 0], [0, q - p, 0], undefined, false, a, p) } if (lo <= 1.64 && hi > 1.66) b.use('gloss', NAVY).box(a, c, 1.63, 1.67, 0, 0.02, { skip: 'zxX' }) }
  let a = x0
  for (const [f, t, lo, hi] of gaps) { part(a, f, 0, h); if (lo > 0) part(f, t, 0, lo); part(f, t, hi, h); a = t }
  part(a, x1, 0, h)
}
/** Gathered cotton curtain between two rings; striped blue. */
function drape(b: Builder, x0: number, x1: number, y0: number, y1: number, z: number) {
  const n = by(b, 7, 14, 24, 40), f = Math.max(2, Math.round((x1 - x0) / 0.085))
  for (let i = 0; i < n; i++) { const p = (k: number): [number, number] => { const u = k / n; return [x0 + (x1 - x0) * u, z + 0.03 * Math.sin(u * f * 2 * PI)] }, [a, za] = p(i), [c, zc] = p(i + 1); b.use('hall/linen', i % 3 === 1 ? 0x5f80bc : 0xf0eee4).sheet([[[a, y0, za], [c, y0, zc]], [[a, y1, za], [c, y1, zc]]], false); b.sheet([[[a, y0, za - 0.004], [c, y0, zc - 0.004]], [[a, y1, za - 0.004], [c, y1, zc - 0.004]]], true) }
}
let clockT = 0

export default station('pool', {
  size, mood: 'water',
  people: [
    { kind: 'steward', x: -5.7, y: 0, z: -2.75, yaw: 0.3, pose: 'stand', seed: 461 },
    { kind: 'gentleman', x: 2.62, y: 0, z: 4.05, yaw: -HP, pose: 'sit', seat: 0.46, seed: 462, dress: 'day' },
    { kind: 'gentleman', x: -2.4, y: 0, z: 3.0, yaw: -HP, pose: 'stand', seed: 463, dress: 'day' },
  ],
  *build(b, ctx) {
    clockT = 0
    const t = b.q.tier, px = new Papers(b, 5, 4), glass = SKY[ctx.sky.time]
    b.cutDefault = by(b, 1.8, 1.1, 0.7, 0.5)
    // Walls and deck around the basin; the floor is laid by hand because of the opening.
    b.use('salon/white', W).face([-X, H, -Z], [2 * X, 0, 0], [0, 0, 2 * Z])
    b.wall(-X, -Z, X, -Z, 0, H); b.wall(-X, Z, X, Z, 0, H); b.wall(-X, -Z, -X, Z, 0, H); b.wall(X, -Z, X, Z, 0, H)
    for (const [x0, x1, z0, z1] of [[-X, -BX, -Z, Z], [BX, X, -Z, Z], [-BX, BX, -Z, -BZ], [-BX, BX, BZ, Z]]) { b.use('pool/floor').face([x0, 0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1]); b.floor(x0, x1, z0, z1, 0, 0, 'x', 'tile') }
    on(b, size, 'x', 0, () => { tiled(b, -Z, Z, [[0.02, 1.18, 0, 2.05]]); b.at(0.6, 0, 0, () => { door(b, 1.16, 2.05, { wood: 0xece8dc, mat: 'salon/white', frame: TEAK, fmat: 'furn/oak', glass: 0xe8ecd8 }); px.put(0, 2.24, 0.02, 0.62, 0.13, plate('F  DECK')) }) })
    on(b, size, 'X', 0, () => { tiled(b, -Z, Z, [[-1.18, -0.02, 0, 2.05]]); b.at(-0.6, 0, 0, () => { door(b, 1.16, 2.05, { wood: 0xece8dc, mat: 'salon/white', frame: TEAK, fmat: 'furn/oak', glass: 0xe8ecd8 }); px.put(0, 2.24, 0.02, 0.8, 0.13, plate('STAIRCASE')) }) })
    on(b, size, 'z', 0, () => tiled(b, -X, X)); on(b, size, 'Z', 0, () => tiled(b, -X, X))
    yield
    // ---- basin ----
    const side = (k: 'x' | 'X' | 'z' | 'Z') => on(b, [-BX, BX, 0, -BZ, BZ], k, 0, () => {
      const h = k === 'x' || k === 'X' ? BZ : BX
      for (const [y0, y1, c] of [[DEEP, DEEP + 0.15, BLUE], [DEEP + 0.15, -0.6, 0xe8f4f4], [-0.6, -0.45, BLUE], [-0.45, 0, 0xffffff]] as const) b.use('pool/wall', c).face([-h, y0, 0], [2 * h, 0, 0], [0, y1 - y0, 0], undefined, false, -h, y0)
    })
    for (const k of ['x', 'X', 'z', 'Z'] as const) side(k)
    b.use('pool/wall', 0xe4f2f2).face([-BX, DEEP, BZ], [2 * BX, 0, 0], [0, 0, -2 * BZ]); b.tint(BLUE)
    for (const z of [-1.07, 0, 1.07]) b.face([-BX + 0.5, DEEP + 0.004, z + 0.075], [2 * BX - 1, 0, 0], [0, 0, -0.15])
    for (const x of [-BX + 0.5, BX - 0.65]) b.face([x, DEEP + 0.003, 1.15], [0.15, 0, 0], [0, 0, -2.3])
    b.floor(-BX, BX, -BZ, BZ, WADE, WADE, 'x', 'tile')
    b.floor(SE, BX, SZ0, SZ1, WADE, 0, 'x', 'tile')
    // Teak coaming with a rounded inner edge over a marble kerb; open at the steps.
    const kerb: Prof = [[0.24, 0, 0.7], [0.24, 0.09, 1], [0.22, 0.11, 1.08], [0.02, 0.11, 1], [-0.03, 0.09, 1.08], [-0.03, 0.02, 0.8], [0, 0, 0.6]]
    b.at(0, 0, 0, () => b.at(0, 0, 0, () => { b.use('furn/oak', TEAK); mould(b, [[BX, -SZ0], [BX, BZ], [-BX, BZ], [-BX, -BZ], [BX - 0, -BZ]], kerb.map(([o, d, k]) => [-o, d, k] as const), 0xffffff, false) }, 0, -HP))
    for (const [x0, x1, z0, z1] of [[-BX - 0.24, BX + 0.24, -BZ - 0.24, -BZ], [-BX - 0.24, BX + 0.24, BZ, BZ + 0.24], [-BX - 0.24, -BX, -BZ, BZ], [BX, BX + 0.24, -BZ, SZ0]]) b.floor(x0, x1, z0, z1, 0.11, 0.11, 'x', 'wood')
    b.use('furn/marble', 0xffffff).box(BX, BX + 0.3, 0, 0.03, SZ0, SZ1, { skip: 'yx' })
    yield
    // Marble steps along the starboard side of the basin.
    for (let i = 0; i < NS; i++) { const w = (SX - SE) / NS, x1 = SX - i * w, y = -((i + 1) * -WADE) / NS + 0.02; b.use('furn/marble', i % 2 ? 0xf0ece4 : 0xffffff).box(x1 - w - 0.02, x1, y - 0.05, y, SZ0, SZ1, { cut: 0.8 }); b.use('pool/wall', 0xffffff).box(x1 - w, x1, DEEP, y - 0.05, SZ0 + 0.03, SZ1, { skip: 'yYZ' }); b.use('gloss', NAVY).box(x1 - w - 0.022, x1 - w + 0.03, y - 0.004, y + 0.002, SZ0 + 0.05, SZ1, { skip: 'yzZ', cut: 2 }) }
    b.use('pool/wall', 0xffffff).face([SE, DEEP, SZ0 + 0.03], [0, 0, SZ1 - SZ0], [0, -WADE - 0.02 + (WADE - DEEP) * 0, 0].map((v, i) => (i === 1 ? WADE - DEEP : v)) as unknown as P3)
    const rail = (pts: P3[]) => { b.use('brass').tube(pts, 0.022, by(b, 5, 7, 10, 14)) }
    for (const z of [SZ0 - 0.02, SZ1 - 0.08]) { rail([[BX + 0.35, 0, z], [BX + 0.33, 0.78, z], [BX + 0.1, 0.9, z], [BX - 0.3, 0.72, z], [SE + 0.15, WADE + 0.75, z], [SE - 0.05, WADE + 0.5, z], [SE - 0.05, DEEP + 0.4, z]]) }
    yield
    // ---- hand rails and ladder ----
    for (const z of [BZ - 0.1, -BZ + 0.1]) { const a = -BX + 0.3, c = z > 0 ? SE - 0.3 : BX - 0.3; b.use('brass').rod([a, -0.05, z], [c, -0.05, z], 0.016, by(b, 4, 6, 8, 12)); for (let i = 0; i <= 6; i++) { const x = a + ((c - a) * i) / 6; b.ball(x, -0.05, z, 0.026, by(b, 4, 6, 8, 10)); b.rod([x, -0.05, z], [x, -0.05, Math.sign(z) * BZ], 0.012, 4) } }
    b.at(-BX, 0, -1.2, () => { for (const s of [-0.24, 0.24]) b.use('brass').tube([[-0.34, 0, s], [-0.32, 0.72, s], [-0.14, 0.86, s], [0.07, 0.68, s], [0.08, DEEP + 0.3, s]], 0.02, by(b, 5, 7, 9, 12)); b.use('furn/oak', TEAK); for (let i = 0; i < 6; i++) b.box(0.03, 0.13, -0.25 - i * 0.26, -0.22 - i * 0.26, -0.24, 0.24, { cut: 2 }) })
    // ---- shell side: frames, portholes, benches ----
    b.use('paint', W)
    for (let i = 0; i < 9; i++) { const x = -6.2 + i * 1.55; b.use('paint', W).box(x - 0.04, x + 0.04, 1.67, H, Z - 0.15, Z, { skip: 'yYZ' }); b.box(x - 0.075, x + 0.075, 1.67, H, Z - 0.165, Z - 0.15, { skip: 'Y', cut: 2 }); if (t > 1) for (let j = 0; j < 6; j++) for (const s of [-0.055, 0.055]) b.ball(x + s, 1.75 + j * 0.16, Z - 0.166, 0.01, 4); if (x > -5 && i < 8) on(b, size, 'Z', x + 0.775, () => P.porthole(b, 2.08, glass, 0.18)) }
    b.use('paint', W); for (let i = 0; i < 9; i++) { const x = -6.2 + i * 1.55; if (t || i % 2) { b.box(x - 0.012, x + 0.012, H - 0.16, H, -Z, Z, { skip: 'YzZ' }); b.box(x - 0.06, x + 0.06, H - 0.18, H - 0.16, -Z, Z, { skip: 'zZ' }) } }
    for (const [z, r, c] of [[3.9, 0.05, 0xf4f0e4], [3.72, 0.03, 0xc8b48c], [-2.9, 0.04, 0xf4f0e4]]) b.use('paint', c).tube([[-X, H - 0.25, z], [X, H - 0.25, z]], r, by(b, 5, 7, 10, 14))
    for (const x of [-2.9, 0, 2.9]) b.at(x, 0, Z - 0.34, () => { b.use('furn/oak', TEAK); for (let i = 0; i < by(b, 2, 4, 5, 5); i++) { const n = by(b, 2, 4, 5, 5), d = 0.4 / n; b.box(-0.85, 0.85, 0.42, 0.46, -0.2 + i * d + 0.01, -0.2 + (i + 1) * d - 0.005, { cut: 1 }) } for (const s of [-0.7, 0.7]) { b.box(s - 0.03, s + 0.03, 0, 0.42, -0.17, -0.11, { skip: 'yY' }); b.box(s - 0.03, s + 0.03, 0, 0.42, 0.11, 0.17, { skip: 'yY' }); b.box(s - 0.025, s + 0.025, 0.34, 0.42, -0.11, 0.11, { skip: 'YzZ' }) } b.solid(-0.85, 0.85, 0, 0.47, -0.2, 0.2); contact(b, 0, 0, 0.9, 0.26, 0.8) })
    yield
    // ---- dressing boxes ----
    const box = b.proto(() => {
      const w = PITCH, d = Z + CZ
      b.use('furn/oak', TEAK).face([-w / 2 + 0.02, 0, 0.004], [w - 0.04, 0, 0], [0, 2.05, 0], undefined, true)
      for (const s of [-1, 1]) b.box(s * w / 2 - 0.02, s * w / 2 + 0.02, 0.08, 2.05, 0, d, { skip: 'z' })
      b.box(-w / 2, w / 2, 2.05, 2.11, d - 0.05, d + 0.02, { cut: 1 }); b.box(-w / 2 + 0.02, w / 2 - 0.02, 0.4, 0.44, 0, 0.36, { skip: 'z', cut: 1 }); b.box(-0.03, 0.03, 0, 0.4, 0.26, 0.32, { skip: 'yY' })
      b.use('brass').rod([-w / 2, 1.96, d - 0.06], [w / 2, 1.96, d - 0.06], 0.012, by(b, 4, 5, 7, 9)); for (const u of [-0.25, 0.25]) b.rod([u, 1.6, 0], [u, 1.64, 0.08], 0.008, 4)
      b.use('hall/mirror', b.q.tier ? 0xffffff : 0x4a4e50).face([-0.12, 1.28, 0.012], [0.24, 0, 0], [0, 0.3, 0], 2)
      contact(b, 0, d / 2, w / 2 - 0.02, d / 2, 0.7)
    })
    on(b, size, 'z', 0, () => {
      for (let i = 1; i <= 13; i++) {
        const x = cab(i), w = PITCH, d = Z + CZ, q = hash(i * 5)
        b.stamp(box, x, 0, 0)
        // Curtains drawn back to one side, two boxes in use.
        const shut = i === 4 || i === 9; drape(b, x - w / 2 + 0.03, x - w / 2 + (shut ? w - 0.03 : 0.2 + 0.1 * q), 0.16, 1.94, d - 0.06)
        if (q > 0.35) { b.use('hall/linen', q > 0.7 ? 0xf6f2e6 : 0xdfe6ee).at(x + 0.25, 1.02, 0.07, () => b.lathe([[0.1, 0], [0.11, 0.3], [0.07, 0.52], [0.015, 0.61]], by(b, 5, 8, 10, 14), 1, 0.4)) } else { b.use('hall/linen', 0xf2efe2); for (let j = 0; j < 3; j++) b.box(x - 0.2, x + 0.14, 0.44 + j * 0.035, 0.47 + j * 0.035, 0.06, 0.28, { skip: 'y', cut: 2 }) }
        px.put(x, 2.18, d + 0.0, 0.16, 0.12, plate(String(i), '#f4f0e0', '#1c2f66'))
        if (shut) b.solid(x - w / 2, x + w / 2, 0, 2.05, d - 0.08, d - 0.04)
        b.solid(x - w / 2 + 0.02, x + w / 2 - 0.02, 0, 0.45, 0, 0.36)
      }
      for (let i = 0; i <= 13; i++) { const x = 6.5 * PITCH - i * PITCH; b.solid(x - 0.02, x + 0.02, 0, 2.05, 0, Z + CZ) }
    })
    yield
    // ---- showers ----
    for (const [i, z] of [[0, 2.14], [1, 3.406]] as const) b.at(-X, 0, z, () => {
      const w = 1.266, k = by(b, 7, 11, 16, 22)
      b.use('furn/marble', 0xffffff); for (const s of i ? [-1, 1] : [-1]) { b.box(s * w / 2 - 0.02, s * w / 2 + 0.02, 0.05, 2.0, 0, 1.3); b.solid(s * w / 2 - 0.02, s * w / 2 + 0.02, 0, 2, 0, 1.3) }
      b.use('furn/marble', 0xe8e4dc).box(-w / 2, w / 2, 0, 0.05, 1.22, 1.32, { skip: 'y' })
      b.use('brass').tube([[-0.18, 0.95, 0.06], [-0.18, 1.2, 0.06], [0, 1.28, 0.06], [0, 2.2, 0.06], [0, 2.34, 0.14], [0, 2.34, 0.5]], 0.018, by(b, 5, 7, 10, 12)); b.rod([0.18, 0.95, 0.06], [0.14, 1.22, 0.06], 0.018, 6)
      b.at(0, 2.2, 0.5, () => b.lathe([[0.001, 0], [0.13, 0.0], [0.135, 0.02], [0.05, 0.05], [0.02, 0.14]], k))
      // Needle bath: hoops with fine jets.
      for (const y of [0.5, 0.85, 1.2, 1.55]) b.tube(Array.from({ length: by(b, 7, 10, 14, 20) }, (_, j) => { const a = (-0.15 + (1.3 * j) / (by(b, 7, 10, 14, 20) - 1)) * PI; return [Math.cos(a) * 0.46, y, 0.56 - Math.sin(a) * 0.46] as P3 }), 0.014, by(b, 4, 5, 7, 9)); for (const s of [-0.46, 0.46]) b.rod([s, 0.05, 0.56], [s, 1.6, 0.56], 0.016, 6)
      for (const s of [-0.18, 0.18]) b.at(s, 0.95, 0.06, () => { b.lathe([[0.035, 0], [0.04, 0.02], [0.02, 0.04]], k, 1, 1); b.use('gloss', s < 0 ? 0xb03028 : 0x2c4f9c).at(0, 0, 0.06, () => b.lathe([[0.04, 0], [0.035, 0.02], [0.001, 0.024]], k), 0, HP); b.use('brass') })
      b.use('steel').disc(0, 0.006, 0.6, 0.09, k); drape(b, w / 2 - 0.3, w / 2 - 0.04, 0.12, 1.98, 1.26); b.use('brass').rod([-w / 2, 2, 1.26], [w / 2, 2, 1.26], 0.012, 5)
      px.put(0, 2.12, 1.28, 0.44, 0.12, plate('SHOWER ' + (i + 1), '#f4f0e0', '#1c2f66'))
    }, HP)
    b.interact({ id: 'shower', x: -X + 0.5, y: 1.2, z: 2.8, r: 1.7, label: 'Dusche aufdrehen', on: () => { ctx.sound.play('valve', { x: b.origin[0] - X, y: b.origin[1] + 2, z: 2.8, volume: 0.6 }); void ctx.ui.say('', 'Erst Seewasser, dann süßes: Zwei Brausen stehen neben dem Becken bereit.') } })
    // Towels, notices, clock.
    on(b, size, 'X', 2.7, () => { P.shelves(b, 1.5, { h: 1.7, d: 0.34, rows: 4, tint: TEAK, fill: P.FILL.linen(b) }) }); on(b, size, 'X', 0, () => clock(b, 1.9, 2.2, 0.17, 0x7c5238))
    on(b, size, 'X', -2.2, () => { px.put(0.2, 1.95, 0.012, 0.62, 0.52, notice([[32, 'SWIMMING BATH', '#1c2f66'], [-25, 'Gentlemen 6–9 a.m. free'], [-25, 'Ladies 10 a.m.–1 p.m.'], [-25, 'Gentlemen 2–6 p.m.'], [-25, 'Tickets: one shilling']])) })
    on(b, size, 'x', 1.95, () => { px.put(0, 1.95, 0.012, 0.62, 0.3, plate('DEPTH 6 FEET', '#f4f0e0', '#8b1d18')) })
    // Life buoy.
    on(b, size, 'X', 0.95, () => { b.use('matte', 0xf4efe2).at(0, 1.95, 0.07, () => b.tube(Array.from({ length: by(b, 9, 14, 20, 28) }, (_, i) => { const a = (i / by(b, 9, 14, 20, 28)) * 2 * PI; return [Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0] as P3 }), 0.06, by(b, 5, 7, 10, 14), true)); b.tint(0xa82c24); for (let i = 0; i < 4; i++) { const a = i * HP + 0.78; b.at(Math.cos(a) * 0.27, 1.95 + Math.sin(a) * 0.27, 0.07, () => b.cyl(0, -0.05, 0, 0.065, 0.065, 0.1, 9), 0, 0, a) } })
    yield
    // ---- light ----
    const fit = b.proto(() => P.bulb(b, 0, 0, 0, 0)), lamp = (x: number, z: number, k: number) => { b.stamp(fit, x, H - 0.16, z); b.lamp(x, H - 0.45, z, k, 0xfff0d8, 5.5) }
    for (const x of [-5.4, -2.35, 0.75, 3.85, 6.1]) { lamp(x, -2.6, 0.95); lamp(x, 2.9, 0.95); lamp(x, 0, 0.7) }
    for (const x of [-3.2, 0, 3.2]) b.lamp(x, -0.9, 0, 0.8, 0xa8e8f0, 3.4)
    for (let i = 1; i <= 13; i += 2) b.lamp(-cab(i), 1.9, CZ + 0.15, 0.35, 0xffecd0, 1.8)
    for (const x of [-3.9, 0.8, 5]) daylight(b, ctx, x, 1.9, Z - 0.7, 0.6, 3.5)
    // ---- water: one sheet whose points move ----
    const nx = by(b, 10, 18, 28, 44), nz = by(b, 5, 9, 14, 20)
    b.part('water', 0, WL, 0, () => { b.use('pool/water', 0xffffff).sheet(Array.from({ length: nz + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i): [number, number, number] => [-BX + (2 * BX * i) / nx, 0, BZ - (2 * BZ * j) / nz]))) })
    if (t > 1) {
      // Net of light on the bottom.
      const c = document.createElement('canvas'), n = 256; c.width = c.height = n; const a = c.getContext('2d')!, im = a.createImageData(n, n), P0 = Array.from({ length: 22 }, (_, i) => [hash(i * 3.3) * n, hash(i * 7.7 + 1) * n])
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let d1 = 1e9, d2 = 1e9; for (const [u, v] of P0) { let dx = Math.abs(u - x), dy = Math.abs(v - y); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d } else if (d < d2) d2 = d } const e = Math.max(0, 1 - (Math.sqrt(d2) - Math.sqrt(d1)) / 15) ** 2.4, o = (y * n + x) * 4; im.data[o] = 150 * e; im.data[o + 1] = 215 * e; im.data[o + 2] = 205 * e; im.data[o + 3] = 255 }
      a.putImageData(im, 0, 0); yield
      const map = new T.CanvasTexture(c); map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(4.4, 2); map.colorSpace = T.SRGBColorSpace
      const m = new T.Mesh(new T.PlaneGeometry(2 * BX, 2 * BZ).rotateX(-HP), new T.MeshBasicMaterial({ map, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.4 })); m.userData.own = true; m.name = 'pool:caustics'; m.renderOrder = -1
      b.part('net', 0, DEEP + 0.012, 0, () => {}).add(m)
    }
    px.done()
    exit(b, ctx, 'pool', -X, -0.6)
    b.interact({ id: 'exitStairs', x: X, y: 1.1, z: -0.6, r: 1.7, label: 'Zum Gang', on: () => b.interacts.find(i => i.id === 'exit6')?.on?.() })
    b.spot('pool', -6.05, 0, -0.9, 0.16, -0.2)
    for (let i = 1; i <= 13; i++) b.spot('pool/Umkleide ' + i, cab(i), 0, i === 4 || i === 9 ? -2.75 : -3.72, HP, -0.14)
    b.spot('pool/Dusche 1', -4.98, 0, 2.5, PI - 0.12, 0); b.spot('pool/Dusche 2', -4.98, 0, 3.3, PI, 0)
    yield* settle(b, size, (x, y, z) => (y < 0 && Math.abs(x) <= BX + 0.01 && Math.abs(z) <= BZ + 0.01 ? 0.95 : 1) * (z < CZ && y < 2.05 ? 0.85 : 1))
  },
  update(dt, _ctx, b) {
    clockT += dt
    const g = b.parts.water?.children[0] as T.Mesh | undefined, s = clockT
    if (g && b.q.tier) {
      const p = g.geometry.attributes.position as T.BufferAttribute, n = g.geometry.attributes.normal as T.BufferAttribute | undefined, r = 0.006 * Math.sin(s * 0.55), q = 0.0035 * Math.sin(s * 0.4 + 1)
      const gx = g.position.x, gz = g.position.z
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) + gx, z = p.getZ(i) + gz, a = x * 1.9 + s * 1.5, c = z * 2.7 - s * 1.2 + x * 0.7, d = x * 4.3 - z * 3.1 + s * 2.3
        p.setY(i, r * z * 1.6 + q * x + 0.011 * Math.sin(a) + 0.009 * Math.sin(c) + 0.004 * Math.sin(d))
        if (n && !(n as unknown as { normalized: boolean }).normalized) n.setXYZ(i, -(0.021 * Math.cos(a) + 0.0063 * Math.cos(c) + 0.017 * Math.cos(d)), 1, -(0.0243 * Math.cos(c) - 0.0124 * Math.cos(d)))
      }
      p.needsUpdate = true; if (n) n.needsUpdate = true
    }
    const net = (b.parts.net?.children.find(m => m.name === 'pool:caustics') as T.Mesh | undefined)?.material as T.MeshBasicMaterial | undefined
    if (net?.map) { net.map.offset.set(0.05 * Math.sin(s * 0.31) + s * 0.012, 0.06 * Math.sin(s * 0.23)); net.opacity = 0.34 + 0.08 * Math.sin(s * 1.1) }
  },
})
