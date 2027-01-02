/** Verandah Cafés: two winter gardens either side of the casing, opening aft on a strip of promenade above the stern. */
import type { Builder } from '../../core/kit.ts'
import { material } from '../../core/kit.ts'
import { arch, archWall, bouquet, contact, frameProf, mould, palm, panel, rect, type P2, type P3 } from '../../world/furniture.ts'
import { travel } from '../../play/travel.ts'
import { exit, station } from '../room.ts'
import { HP, RAIL, bistro, by, coffee, fill, hang, art, ivy, line, onWall, oval, shade, trellis, tub } from '../gala.ts'

material('veranda/tiles', { meters: 1.28, bump: 0.25, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*4., f=fract(q)-.5; float k=mod(floor(q.x)+floor(q.y),2.), n=fbm(p*7.+k*3.,vec2(7.)), t=hash(mod(floor(q),4.)+1.);
  float v=abs(fbm(p*5.+n*1.7+k,vec2(5.))-.5); c=mix(vec3(.13,.19,.15),vec3(.74,.71,.62),k)*(.82+.26*n+.1*t); c*=mix(.8,1.,smoothstep(0.,.05,v));
  float e=.5-max(abs(f.x),abs(f.y)); c*=mix(.5,1.,smoothstep(.006,.02,e)); h=smoothstep(0.,.016,e)*.003; r=.2+.25*n; m=0.;
}` })

const X0 = -4.57, X1 = 4.57, XA = -7.5, I = 3.12, W = 10.7, H = 3.35
const GREEN = 0x7f9878, WHITE = 0xf3f0e4, MOSS = 0x56705a
type Proto = ReturnType<Builder['proto']>

export default station('veranda', {
  size: [XA, X1, H, -W, W], view: true, mood: 'veranda', z: 0,
  people: [
    { kind: 'lady', x: 1.19, y: 0, z: 9.02, yaw: Math.PI, pose: 'sit', seed: 31, dress: 'day' },
    { kind: 'gentleman', x: -0.49, y: 0, z: 9.02, yaw: 0, pose: 'sit', seed: 32, dress: 'day' },
    { kind: 'lady', x: 1.19, y: 0, z: -9.02, yaw: Math.PI, pose: 'sit', seed: 33, dress: 'day' },
    { kind: 'steward', x: 4.05, y: 0, z: 7.3, yaw: Math.PI, pose: 'stand', seed: 34 },
    { kind: 'steward', x: -3.4, y: 0, z: -7.5, yaw: 0, pose: 'walk', path: [[-3.6, -7.5], [1.2, -7.5]], speed: 0.7, seed: 35 },
    { kind: 'gentleman', x: -6.9, y: 0, z: 1.6, yaw: Math.PI, pose: 'stand', seed: 36, dress: 'day' },
    { kind: 'gentleman', x: -1.85, y: 0, z: -4.44, yaw: HP, pose: 'sit', seed: 37, dress: 'day' },
  ],
  *build(b, ctx) {
    const an = by(b, 8, 12, 18, 26)
    const chair = b.proto(() => tub(b, { mat: 'gala/wicker', tint: 0xf6e6c6, stint: 0x9db08a, back: 0.9 })), chair2 = b.proto(() => tub(b, { mat: 'gala/wicker', tint: 0xa9c0a0, stint: 0xd8cfa8, back: 0.9 }))
    yield
    const table = b.proto(() => bistro(b, 0.39)), set = b.proto(() => coffee(b, 0.72, 0.6)), posy = b.proto(() => { b.use('furn/silver').lathe([[0.035, 0.72], [0.02, 0.76], [0.045, 0.82]], b.seg(9, 5)); bouquet(b, 0.78, [0xf6ecd8, 0xe89aa4, 0xd8546a], 0.75, 4) })
    const trees = [1, 2].map(i => b.proto(() => palm(b, 1.5, i, 'gloss', 0x6a8a74)))
    yield
    for (const s of [1, -1]) b.at(0, 0, 0, () => court(b, s, { chair, chair2, table, set, posy, trees }, an), 0, 0, 0, [1, 1, s])
    yield

    // ---- after promenade ---------------------------------------------------------------------------
    b.use('hall/boards', 0xe2d2b4).face([XA, 0, W], [X0 - XA, 0, 0], [0, 0, -2 * W]); b.floor(XA, X0, -W, W, 0, 0, 'x', 'wood')
    b.use('hall/ceiling', 0xffffff).face([XA, H, -W], [X0 - XA, 0, 0], [0, 0, 2 * W])
    b.use('paint', WHITE)
    const nb = 10
    for (let i = -nb; i <= nb; i++) b.box(XA, X0, H - 0.17, H, i * (W / nb) - 0.045, i * (W / nb) + 0.045, { skip: 'YxX', cut: 1.5 })
    b.box(XA - 0.08, XA + 0.08, H - 0.28, H + 0.12, -W - 0.1, W + 0.1, { cut: 1.5 })
    // Casing between the cafés: plate wall with louvres
    onWall(b, 'X', X0, 0, () => {
      b.use('paint', WHITE).face([-I, 0, 0], [2 * I, 0, 0], [0, H, 0])
      for (const x of [-2.05, 0, 2.05]) panel(b, x - 0.9, x + 0.9, 0.2, 0.95, WHITE, 0.05, 0.02)
      for (const x of [-2.05, 2.05]) { panel(b, x - 0.9, x + 0.9, 1.12, 2.9, WHITE, 0.05, 0.03); b.use('paint', 0xd6cfb8); const n = by(b, 6, 10, 18, 22); for (let i = 0; i < n; i++) b.at(x, 1.22 + (i * 1.6) / n, 0.01, () => b.face([-0.82, 0, 0], [1.64, 0, 0], [0, 1.6 / n, 0], 1), 0, -0.5) }
      b.use('furn/oak', 0xb98a5c); line(b, -I, I, 1.0, RAIL, 0xb98a5c)
      // Slatted teak bench and lifebuoy
      b.use('furn/oak', 0xc89a68); for (let i = 0; i < 5; i++) b.box(-0.85, 0.85, 0.43, 0.455, 0.1 + i * 0.09, 0.17 + i * 0.09, { cut: 1 }); for (let i = 0; i < 3; i++) b.box(-0.85, 0.85, 0.56 + i * 0.12, 0.64 + i * 0.12, 0.05, 0.075, { cut: 1 })
      for (const x of [-0.75, 0.75]) { b.box(x - 0.03, x + 0.03, 0, 0.9, 0.03, 0.08); b.box(x - 0.03, x + 0.03, 0, 0.43, 0.46, 0.52) } b.solid(-0.85, 0.85, 0, 0.9, 0, 0.55); contact(b, 0, 0.3, 0.88, 0.32, 0.8)
      b.at(0, 1.72, 0.06, () => { b.use('paint', 0xf6f2e6).tube(oval(0.29, 0.29, b.seg(28, 12)).map(([x, y]): P3 => [x, y, 0]), 0.068, b.seg(9, 5), true); b.tint(0xb0362c); for (let i = 0; i < 4; i++) { const a = i * HP + 0.785; b.at(Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0, () => b.at(-0.045, 0, 0, () => b.cyl(0, 0, 0, 0.073, 0.073, 0.09, b.seg(9, 5), false), 0, 0, -HP), 0, 0, a + HP) } })
    })
    b.wall(X0, -I, X0, I, 0, H)
    // Rails and pillars
    const rail = (ax: number, az: number, bx: number, bz: number) => {
      const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / by(b, 1.5, 1.2, 1.05, 1.05))
      b.use('furn/oak', 0xb98a5c); const e = (q: number): [number, number] => [ax + (bx - ax) * q, az + (bz - az) * q]
      if (ax === bx) b.box(ax - 0.06, ax + 0.06, 1.04, 1.09, Math.min(az, bz), Math.max(az, bz)); else b.box(Math.min(ax, bx), Math.max(ax, bx), 1.04, 1.09, az - 0.06, az + 0.06)
      b.use('paint', WHITE); for (let i = 0; i <= n; i++) { const [x, z] = e(i / n); b.rod([x, 0, z], [x, 1.05, z], 0.024, b.seg(7, 4)) }
      for (const y of [0.2, 0.41, 0.62, 0.83]) b.rod([ax, y, az], [bx, y, bz], 0.011, 4)
      b.wall(ax, az, bx, bz, 0, 1.3)
    }
    rail(XA, -W, XA, W); for (const s of [1, -1]) rail(XA, s * W, X0, s * W)
    for (const z of [-10.6, -7.1, -3.55, 0, 3.55, 7.1, 10.6]) { b.use('paint', WHITE).cyl(XA, 0, z, 0.06, 0.06, H - 0.1, b.seg(12, 6), false); b.cyl(XA, 0, z, 0.1, 0.08, 0.1, b.seg(12, 6)); for (const s of [1, -1]) if (Math.abs(z + s * 0.5) < W) b.tube([[XA, H - 0.62, z], [XA, H - 0.4, z + s * 0.1], [XA, H - 0.28, z + s * 0.42]], 0.022, 4) }
    for (const z of [-6.9, 0, 6.9]) { b.at(-6.05, H - 0.04, z, () => lantern(b, 0.14)); b.lamp(-6.05, H - 0.6, z, 1.1, 0xffdfae, 7) }
    art(b, 'nameS', X0 - 0.03, 2.92, 6.8, -HP, 1.9, 0.3, 512, sign, 608); art(b, 'nameP', X0 - 0.03, 2.92, -6.8, -HP, 1.9, 0.3, 512, sign, 608)
    yield
    // ---- the stern below ------------------------------------------------------------------------------
    b.sky(1); astern(b)
    b.sky(0)

    exit(b, ctx, 'veranda', X1, 4.9)
    b.interact({ id: 'smoking', x: X1, y: 1.1, z: -4.9, r: 1.9, label: 'Zum Rauchsalon', on: () => { ctx.sound.play('door', { volume: 0.5 }); void travel(ctx, 'smoking') } })
    b.spot('veranda', 3.4, 0, 5.6, 2.72, -0.07)
    b.spot('veranda/Café an Steuerbord', 3.3, 0, 6.5, 2.66, -0.1)
    b.spot('veranda/Café an Backbord', 3.3, 0, -6.5, -2.66, -0.1)
    b.spot('veranda/Achtere Cafépromenade', -5.55, 0, 8.9, -2.0, -0.13)
    yield* shade(b, [X0, X1, H, -W, W], (x, y, z, _nx, ny, nz) => {
      if (y < -0.1 || y > H + 0.2) return 1
      const a = Math.abs(z), out = Math.min(W - a, x - XA)
      if (x < X0 - 0.02) return Math.min(1, 0.45 + 0.6 * Math.exp(-Math.max(0, out) / 1.2)) * (ny < -0.5 ? 0.6 : 1)
      if (a > W - 0.02) return 1
      const f = 0.62 + 0.38 * (Math.abs(nz) > 0.5 ? -nz * Math.sign(z) * -1 : 0.4)
      return Math.min(0.95, 0.92 * Math.exp(-(W - a) / 4.2) + 0.45 * Math.exp(-(x - X0) / 2.2) + 0.12) * f * (ny < -0.5 ? 0.62 : 1)
    })
  },
  enter(_ctx, b) { hang(b) },
})

const sign = (c: CanvasRenderingContext2D) => { c.fillStyle = '#f2ecd8'; c.fillRect(0, 0, 608, 96); c.strokeStyle = '#5f7a5e'; c.lineWidth = 5; c.strokeRect(7, 7, 594, 82); c.fillStyle = '#3c5540'; c.font = '600 46px Georgia,serif'; c.textAlign = 'center'; c.fillText('VERANDAH  CAFÉ', 304, 64) }

/** Hanging lantern of frosted glass in a green iron cage; top at the origin. */
function lantern(b: Builder, r: number) {
  const t = b.q.tier, n = b.seg(16, 7)
  b.use('brass').lathe([[0.02, -0.16], [0.05, -0.03], [0.07, 0.01]], n).rod([0, -0.2, 0], [0, 0, 0], 0.012, 5)
  b.use('paint', MOSS).lathe([[r * 1.2, -0.235], [r * 1.1, -0.2], [r * 0.4, -0.15]], n)
  b.use('lamp', 0xffecd0).lathe([[0.001, -0.25 - r * 2.1], [r * 0.6, -0.25 - r * 1.9], [r, -0.25 - r * 0.9], [r * 0.95, -0.24]], n)
  if (t) { b.use('brass'); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, c = Math.cos(a), q = Math.sin(a); b.tube([[c * r * 1.08, -0.23, q * r * 1.08], [c * r * 1.1, -0.25 - r, q * r * 1.1], [c * r * 0.62, -0.25 - r * 2, q * r * 0.62], [0, -0.27 - r * 2.3, 0]], 0.006, 4) } b.ball(0, -0.28 - r * 2.35, 0, 0.025, 7) }
}

/** Starboard café in a frame where +z is outboard; the port one is its mirror image. */
function court(b: Builder, s: number, p: { chair: Proto; chair2: Proto; table: Proto; set: Proto; posy: Proto; trees: Proto[] }, an: number) {
  const t = b.q.tier, N = 5, P = (X1 - X0) / N, ow = P - 0.2, sill = 0.62, spring = 2.1, rise = 0.42
  b.use('veranda/tiles').face([X0, 0, W], [X1 - X0, 0, 0], [0, 0, I - W]); b.pad(X0, X1, I, W, 0, 'tile')
  b.use('paint', WHITE).face([X0, H, I], [X1 - X0, 0, 0], [0, 0, W - I])
  // Beams with a light lattice between them
  for (let i = 0; i <= N; i++) { const x = X0 + i * P; b.use('paint', WHITE).box(x - 0.06, x + 0.06, H - 0.2, H, I, W, { skip: 'YzZ' }); b.tint(GREEN).box(x - 0.075, x + 0.075, H - 0.215, H - 0.19, I, W, { skip: 'YzZ' }) }
  if (t > 1) for (let i = 0; i < N; i++) b.at(X0 + (i + 0.5) * P, H - 0.004, (I + W) / 2, () => trellis(b, -P / 2 + 0.1, P / 2 - 0.1, -(W - I) / 2, (W - I) / 2, { ground: WHITE, lath: 0xd3dbc2, pitch: t > 2 ? 0.24 : 0.3, back: false, square: true }), 0, HP)
  const rails = (x0: number, x1: number, gap?: [number, number]) => { for (const [a, e] of gap ? [[x0, gap[0]], [gap[1], x1]] : [[x0, x1]]) { if (e - a < 0.02) continue; b.use('paint', GREEN); line(b, a, e, 0, [[0, 0.03, 0.7], [0.16, 0.03, 1], [0.19, 0, 0.7]], GREEN, 0.02); line(b, a, e, 0.82, RAIL, WHITE, 0.025) } b.use('paint'); line(b, x0, x1, H - 0.36, RAIL, GREEN, 0.02); line(b, x0, x1, H - 0.22, [[0, 0, 0.6], [0.02, 0.06, 1.05], [0.1, 0.1, 1], [0.2, 0.12, 0.9], [0.22, 0, 0.7]], WHITE) }
  const post = (x: number, top = H) => { b.use('paint', GREEN).box(x - 0.055, x + 0.055, 0, top, 0, 0.055, { skip: 'yYz' }); b.tint(WHITE).box(x - 0.014, x + 0.014, 0.2, top - 0.4, 0.055, 0.066, { skip: 'yYz' }) }
  // ---- outboard: five arched windows to the sea
  const wa = arch(ow, sill, spring, rise, an), yt = (x: number) => spring + rise * Math.sqrt(Math.max(0, 1 - (x / (ow / 2)) ** 2))
  const win = b.proto(() => {
    b.use('paint', WHITE); archWall(b, P, H, ow, sill, spring, rise, an); mould(b, wa, [[0, 0, 1], [0, -0.18, 0.8]], 0xe6e2d2); mould(b, arch(ow + 0.1, sill - 0.05, spring, rise + 0.05, an), frameProf(b, 0.06, 0.03), GREEN)
    trellis(b, -ow / 2, ow / 2, 0.16, sill - 0.07, { square: false }); panelEdge(b, -ow / 2, ow / 2, 0.14, sill - 0.05)
    b.use('paint', WHITE).box(-ow / 2 - 0.06, ow / 2 + 0.06, sill - 0.03, sill + 0.01, -0.16, 0.12, { skip: 'z' })
    mould(b, wa, [[0, -0.18, 0.7], [0, -0.11, 0.9], [0.05, -0.11, 1], [0.05, -0.18, 0.6]], WHITE)
    for (const x of [-ow / 6, ow / 6]) b.box(x - 0.016, x + 0.016, sill, yt(x), -0.175, -0.125, { skip: 'yY' })
    b.box(-ow / 2, ow / 2, spring - 0.1, spring - 0.065, -0.175, -0.12, { skip: 'xX' })
    if (t) { b.use('paint', GREEN); for (let i = -3; i <= 3; i++) { const a = i * 0.42; b.at(0, spring - 0.08, -0.15, () => b.box(-0.008, 0.008, 0, 0.4 + 0.3 * Math.abs(Math.sin(a)), -0.01, 0.01, { skip: 'yY' }), 0, 0, -a) } }
  })
  for (let i = 0; i < N; i++) b.stamp(win, X0 + (i + 0.5) * P, 0, W, Math.PI)
  b.use('glass').face([X1, sill, W + 0.16], [X0 - X1, 0, 0], [0, H - sill - 0.5, 0], 4)
  b.at(0, 0, W, () => { rails(-X1, -X0); for (let i = 0; i <= N; i++) post(X0 + i * P) }, Math.PI)
  if (t) b.at(0, 0, W, () => { for (let i = 0; i <= N; i++) { const x = -X1 + i * P; ivy(b, [[x + 0.03, 0.1, 0.07], [x - 0.05, 0.9, 0.07], [x + 0.05, 1.7, 0.07], [x - 0.02, 2.5, 0.07], [x + (i < N ? 0.5 : -0.5), 2.86, 0.07], [x + (i < N ? 1.0 : -1.0), 2.8, 0.07]], 0.14, 130, i * 17 + 3 + s) } }, Math.PI)
  // ---- inboard: trellis with arches, a mirror and ivy
  b.at(0, 0, I, () => {
    trellis(b, X0, X1, 0, H, { pitch: 0.18 }); rails(X0, X1)
    const k = 3, q = (X1 - X0) / k
    for (let i = 0; i <= k; i++) post(X0 + i * q)
    for (let i = 0; i < k; i++) {
      const c = X0 + (i + 0.5) * q, a = arch(1.9, 0.98, 2.1, 0.62, an)
      b.at(c, 0, 0.02, () => {
        b.use('paint', 0xdfe3cc); fill(b, a, 0.006); b.at(0, 0, 0.007, () => trellis(b, -0.66, 0.66, 1.05, 2.3, { ground: 0xcdd6b8, pitch: 0.15 }))
        mould(b, arch(2.02, 0.92, 2.1, 0.68, an), [[0, 0, 0.6], [0.012, 0.045, 1.05], [0.05, 0.045, 1], [0.065, 0.02, 0.8]], WHITE); mould(b, arch(2.16, 0.86, 2.1, 0.75, an), [[0, 0, 0.6], [0.01, 0.035, 1.05], [0.05, 0.03, 1], [0.06, 0, 0.7]], GREEN)
        b.use('paint', GREEN); mould(b, oval(0.42, 0.42, b.seg(28, 12), 0, 1.72), [[0, 0.02, 0.7], [0.01, 0.05, 1.1], [0.04, 0.05, 1], [0.05, 0.02, 0.7]], GREEN); basket(b, 1.72)
      })
    }
    for (let i = 0; i <= 6; i++) { const x = X0 + 0.12 + (i * (X1 - X0 - 0.24)) / 6, d = i % 2 ? 1 : -1; ivy(b, [[x, i % 2 ? 0.9 : 0.05, 0.05], [x + 0.07 * d, 1.2, 0.05], [x - 0.06 * d, 2.0, 0.05], [x + 0.05 * d, 2.7, 0.05], [x + 0.45 * d * (i === 6 ? -1 : 1) * (i === 0 ? -1 : 1), 3.02, 0.05]], 0.13 + 0.05 * (i % 3), 95, i * 31 + 7 * s) }
  })
  b.at(0, 0, 0, () => { b.solid(X0, X1, 0, H, I - 0.4, I + 0.03) })
  b.solid(X0, X1, 0, H, W - 0.02, W + 0.3)
  // ---- forward wall with the door to the smoking room side
  const zd = 4.9
  b.at(X1, 0, 0, () => {
    // Local x = z, local z points aft
    const d0 = zd - 0.62, d1 = zd + 0.62
    trellis(b, I, d0, 0, H); trellis(b, d1, W, 0, H); trellis(b, d0, d1, 2.25, H); rails(I, W, [d0 - 0.08, d1 + 0.08])
    for (const x of [I + 0.05, d0 - 0.04, d1 + 0.04, 7.6, W - 0.05]) post(x)
    b.use('paint', GREEN); mould(b, [[d1, 0], [d1, 2.25], [d0, 2.25], [d0, 0]], [[0, 0, 0.6], [0.01, 0.07, 1.05], [0.06, 0.07, 1], [0.08, 0.02, 0.8]], GREEN, false)
    for (const k of [-1, 1]) {
      b.use('furn/oak', 0xa87048).box(k > 0 ? zd + 0.004 : d0, k > 0 ? d1 : zd - 0.004, 0, 2.25, 0, 0.035, { skip: 'z' })
      b.at(zd + k * 0.31, 0, 0.035, () => { b.use('furn/oak'); panel(b, -0.25, 0.25, 0.16, 0.84, 0xa87048, 0.05, 0.02); b.use('window', 0xcabf9c); pane(b, -0.19, 0.19, 1.02, 2.06); b.use('furn/oak'); panel(b, -0.25, 0.25, 0.96, 2.12, 0xa87048, 0.055, 0.02) })
      b.use('brass').box(zd + k * 0.06 - 0.02, zd + k * 0.06 + 0.02, 1, 1.22, 0.035, 0.05, { skip: 'z' }).ball(zd + k * 0.06, 1.11, 0.09, 0.028, b.seg(9, 6))
    }
    b.at(9.15, 0, 0.02, () => { b.use('paint', 0xdfe3cc); fill(b, arch(2.0, 0.98, 2.1, 0.62, an), 0.006); mould(b, arch(2.12, 0.92, 2.1, 0.68, an), [[0, 0, 0.6], [0.012, 0.045, 1.05], [0.05, 0.045, 1], [0.065, 0.02, 0.8]], WHITE); basket(b, 1.75) })
    for (const [x, d] of [[3.3, 1], [5.72, 1], [7.66, -1], [10.45, -1]]) ivy(b, [[x, 0.05, 0.05], [x + 0.08 * d, 1.0, 0.05], [x - 0.05 * d, 1.9, 0.05], [x + 0.06 * d, 2.75, 0.05], [x + 0.6 * d, 2.98, 0.05], [x + 1.15 * d, 2.92, 0.05]], 0.15, 110, x * 9 + s)
  }, -HP)
  b.solid(X1 - 0.02, X1 + 0.3, 0, H, I, W)
  // ---- after end: wide opening between two windows
  b.at(X0, 0, 0, () => {
    // Local x = -z, local z points forward
    const o0 = 5.7, o1 = 7.9
    for (const [a, e] of [[I, o0], [o1, W]] as const) {
      const c = -(a + e) / 2, w = e - a
      b.at(c, 0, 0, () => {
        const q = w - 0.4
        for (const k of [1, -1]) b.at(0, 0, k > 0 ? 0 : -0.14, () => { b.use('paint', WHITE); archWall(b, w, H, q, 0.9, 2.1, 0.42, an); mould(b, arch(q + 0.1, 0.85, 2.1, 0.47, an), frameProf(b, 0.06, 0.03), GREEN); panelEdge(b, -q / 2, q / 2, 0.18, 0.76); if (k > 0) trellis(b, -q / 2, q / 2, 0.2, 0.74); else panel(b, -q / 2 + 0.06, q / 2 - 0.06, 0.24, 0.7, WHITE) }, k > 0 ? 0 : Math.PI)
        b.use('paint', WHITE); mould(b, arch(q, 0.9, 2.1, 0.42, an), [[0, 0, 1], [0, -0.14, 0.9]], 0xe6e2d2)
        for (const x of [-q / 6, q / 6]) b.box(x - 0.016, x + 0.016, 0.9, 2.1 + 0.42 * Math.sqrt(1 - (x / (q / 2)) ** 2), -0.09, -0.05, { skip: 'yY' }); b.box(-q / 2, q / 2, 2.02, 2.055, -0.09, -0.05, { skip: 'xX' })
        b.use('glass').face([-q / 2, 0.9, -0.07], [q, 0, 0], [0, 1.62, 0], 4)
      })
    }
    const c = -(o0 + o1) / 2, w = o1 - o0
    for (const k of [1, -1]) b.at(c, 0, k > 0 ? 0 : -0.14, () => { b.use('paint', WHITE); const a = arch(w, 0, 2.15, 0.5, an).slice(1); let f = -1; b.begin(0, 2.6, 0); for (let i = 0; i <= an; i++) { const [x, y] = a[an + 1 - i] ?? a[a.length - 1], v = b.v(x, y, 0, 0, 0, 1, x, y); b.v(x, H, 0, 0, 0, 1, x, H); if (f >= 0) { b.tri(f, v, v + 1); b.tri(f, v + 1, f + 1) } f = v } mould(b, [...a, [-w / 2, 0]], [[-0.09, 0, 0.6], [-0.08, 0.05, 1.05], [-0.02, 0.05, 1], [0, 0.03, 0.8]], GREEN, false) }, k > 0 ? 0 : Math.PI)
    b.at(c, 0, 0, () => { b.use('paint'); mould(b, [...arch(w, 0, 2.15, 0.5, an).slice(1), [-w / 2, 0]], [[0, 0, 1], [0, -0.14, 0.9]], WHITE, false) })
    rails(-W, -I, [-o1 - 0.08, -o0 + 0.08])
    for (const [x, d] of [[-o0 + 0.18, 1], [-o1 - 0.18, -1]]) ivy(b, [[x, 0.05, 0.05], [x + 0.08 * d, 1.0, 0.05], [x - 0.03, 1.9, 0.05], [x - 0.08 * d, 2.5, 0.05], [x - 0.5 * d, 2.86, 0.05], [x - 1.1 * d, 2.96, 0.05]], 0.14, 120, x * 13 + s)
    b.solid(-o0 + 0.02, -I, 0, H, -0.16, 0.06); b.solid(-W, -o1 - 0.02, 0, H, -0.16, 0.06)
  }, HP)
  // ---- light
  for (const [x, z] of [[-2.75, 6.9], [0, 6.9], [2.75, 6.9], [0, 9.3], [0, 4.5]] as const) { if (x || z === 6.9) b.at(x, H, z, () => lantern(b, 0.13)); else b.at(x, H, z, () => lantern(b, 0.1)); b.lamp(x, H - 0.75, z, z === 6.9 ? 0.95 : 0.7, 0xffe2b4, 6.5) }
  // ---- tables
  const G: [number, number, number, number][] = [[0.35, 9.02, 0, 2], [-2.75, 9.1, 0.3, 2], [3.15, 8.95, -0.2, 2], [-1.85, 5.25, HP, 2], [1.35, 4.75, 0.25, 2], [-3.3, 4.2, 0.6, 1]]
  G.forEach(([x, z, a, n], i) => {
    b.stamp(p.table, x, 0, z); b.stamp(i % 2 ? p.posy : p.set, x, 0, z, a); b.solid(x - 0.34, x + 0.34, 0, 0.8, z - 0.34, z + 0.34)
    for (let j = 0; j < n; j++) { const q = a + j * Math.PI, cx = x + Math.cos(q) * 0.84, cz = z + Math.sin(q) * 0.84; b.stamp(i % 2 ? p.chair2 : p.chair, cx, 0, cz, -(q + Math.PI)); b.solid(cx - 0.3, cx + 0.3, 0, 0.9, cz - 0.3, cz + 0.3) }
  })
  for (const [x, z, k] of [[4.1, 10.2, 0], [-4.1, 10.2, 1], [4.1, 3.6, 1]] as const) { b.stamp(p.trees[k], x, 0, z, x + z); b.solid(x - 0.2, x + 0.2, 0, 1.2, z - 0.2, z + 0.2) }
}
const pane = (b: Builder, x0: number, x1: number, y0: number, y1: number) => b.face([x0, y0, 0.003], [x1 - x0, 0, 0], [0, y1 - y0, 0], 9)
const panelEdge = (b: Builder, x0: number, x1: number, y0: number, y1: number) => { b.use('paint', GREEN); mould(b, rect(x0 - 0.03, x1 + 0.03, y0, y1 + 0.02), [[0, 0, 0.6], [0.01, 0.03, 1.05], [0.04, 0.028, 1], [0.05, 0, 0.7]], GREEN) }
/** Wall basket with flowers. */
function basket(b: Builder, y: number) {
  b.at(0, y - 0.18, 0.02, () => { b.use('gala/wicker', 0xe8d4ac).at(0, 0, 0.02, () => b.lathe([[0.02, -0.06], [0.1, 0], [0.16, 0.13], [0.17, 0.15], [0.14, 0.14]], b.seg(16, 8), 1, 0.8, Math.PI, 0)); b.at(0, 0, 0.07, () => bouquet(b, 0.05, [0xe8707c, 0xf4e4cc, 0xf0b0b4, 0xd24a5c], 1.05, 3)) })
}
/** Poop and well deck far below, the docking bridge and the ensign: seen from the after rail. */
function astern(b: Builder) {
  const P = -3.15, x1 = -33, x0 = -68
  const plan: P2[] = Array.from({ length: 13 }, (_, i): P2 => { const u = i / 12; return [x1 + (x0 - x1) * u, 10.2 * Math.sqrt(Math.max(0, 1 - u ** 3.4)) + 0.02] })
  const deck = (pts: P2[], y: number) => { b.use('hall/boards', 0xcdbd9e); b.sheet([pts.map(([x, z]): P3 => [x, y, -z]), pts.map(([x]): P3 => [x, y, 0]), pts.map(([x, z]): P3 => [x, y, z])], false) }
  deck(plan, P); deck([[-8, 12.2], [-20, 12], [x1, 11]], -6.2)
  b.use('paint', 0xe9e5d8)
  b.face([x1, -6.2, -10.3], [0, 0, 20.6], [0, 3.05, 0], 4)
  for (const s of [1, -1]) {
    b.tube([...plan.map(([x, z]): P3 => [x, P + 1.05, s * z])], 0.04, 4); b.tube([...plan.map(([x, z]): P3 => [x, P + 0.55, s * z])], 0.02, 3)
    for (let i = 0; i < 12; i++) for (const k of [0, 0.5]) { const a = plan[i], c = plan[i + 1], x = a[0] + (c[0] - a[0]) * k, z = a[1] + (c[1] - a[1]) * k; b.rod([x, P, s * z], [x, P + 1.05, s * z], 0.025, 3) }
    b.box(-20, x1, -6.2, -5.1, s * 11.6 - 0.05, s * 11.6 + 0.05, { cut: 5 })
  }
  // Docking bridge, hatches, winches, mast and flagstaff
  b.box(-53.2, -50.6, P + 2.3, P + 2.45, -10.6, 10.6, { cut: 4 }); for (const z of [-9.8, -5, 0, 5, 9.8]) for (const x of [-52.9, -50.9]) b.rod([x, P, z], [x, P + 3.5, z], 0.05, 4)
  for (const x of [-53.1, -50.7]) for (const y of [2.95, 3.5]) b.rod([x, P + y, -10.5], [x, P + y, 10.5], 0.03, 3)
  b.use('furn/oak', 0xa9855c).box(-25.5, -21, -6.2, -5.3, -2.4, 2.4, { skip: 'y', cut: 3 }); b.box(-31, -28, -6.2, -5.3, -2.2, 2.2, { skip: 'y', cut: 3 }); b.box(-41.5, -37.5, P, P + 0.7, -1.9, 1.9, { skip: 'y', cut: 3 })
  b.use('paint', 0xe9e5d8); for (const [x, z] of [[-35, 5], [-35, -5], [-44, 4.5], [-44, -4.5], [-58, 3], [-58, -3]]) { b.cyl(x, P, z, 0.28, 0.24, 1.3, 8, false); b.at(x, P + 1.45, z, () => b.cyl(-0.3, 0, 0, 0.3, 0.45, 0.45, 8), 0, 0, -1.2) }
  b.use('paint', 0xb98a52).cyl(-34.2, P, 0, 0.3, 0.16, 24, 8, false); b.use('furn/oak', 0xa9855c).rod([-34, P + 2.2, 0.4], [-23.5, P + 6.5, 4.2], 0.14, 6); b.rod([-34, P + 2.2, -0.4], [-23.5, P + 6.5, -4.2], 0.14, 6)
  b.use('paint', 0xf2eee0).rod([-66.8, P, 0], [-69.6, P + 7.2, 0], 0.07, 5)
  // Blue Ensign
  const n = 8, flag = (u0: number, u1: number, v0: number, v1: number) => [0, 1, 2].map(j => Array.from({ length: n + 1 }, (_, i): P3 => { const u = u0 + ((u1 - u0) * i) / n, v = v0 + ((v1 - v0) * j) / 2; return [-69.3 - u * 3.2, P + 6.6 - 1.7 * (1 - v) - u * 0.5, 0.3 * Math.sin(u * 7) * u] }))
  for (const f of [true, false]) { b.use('matte', 0x1d2c5c).sheet(flag(0, 1, 0, 1), f); b.tint(0xb02a30); b.at(0, 0, f ? -0.02 : 0.02, () => { b.sheet(flag(0.02, 0.45, 0.72, 0.8), f); b.sheet(flag(0.2, 0.27, 0.52, 1), f) }) }
}
