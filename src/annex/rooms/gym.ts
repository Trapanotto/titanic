/** Gymnasium on the boat deck, starboard: arched windows to the boats, apparatus by Rossel, Schwarz & Co. of Wiesbaden. */
import type { Builder } from '../../core/kit.ts'
import { material } from '../../core/kit.ts'
import { arch, archWall, contact, hash, loft, mould, panel, rect, type P2, type P3, type Prof } from '../../world/furniture.ts'
import { bowl } from '../../world/lounge.ts'
import { exit, station } from '../room.ts'
import { CORNICE, HP, RAIL, SKIRT, art, by, daylight, fill, hang, line, onWall, oval, shade, tub } from '../gala.ts'

material('gym/floor', { meters: 1.2, bump: 0.2, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*3., f=fract(q)-.5, k=fract(q+.5)-.5; float n=fbm(p*8.,vec2(8.)), t=hash(mod(floor(q),3.)+2.);
  c=mix(vec3(.60,.54,.43),vec3(.68,.62,.51),t)*(.84+.3*n); float d=abs(k.x)+abs(k.y); c=mix(c,vec3(.20,.095,.055),1.-smoothstep(.115,.125,d));
  float e=.5-max(abs(f.x),abs(f.y)); c*=mix(.55,1.,smoothstep(.004,.014,e)); h=smoothstep(0.,.012,e)*.002; r=.24+.3*n; m=0.;
}` })
/** Leaded upper lights: milky glass in pale tints. */
material('gym/lead', { kind: 'lit', meters: 0.36, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 g=p*vec2(3.,3.), i=floor(g), f=fract(g); float n=hash(mod(i,3.)+4.), w=fbm(p*6.+n*4.,vec2(6.));
  c=mix(vec3(.70,.80,.76),vec3(.98,.95,.84),n)*(.78+.34*w); vec2 e=min(f,1.-f); float d=min(e.x,e.y); c*=mix(.10,1.,smoothstep(.03,.06,d)); h=0.; r=.2; m=0.;
}` })
material('gym/iron', { color: 0x2a3330, rough: 0.35, metal: 0.25 })
material('gym/nickel', { color: 0xc6c9c8, rough: 0.22, metal: 0.7 })

const X0 = -6.7, X1 = 6.7, Z0 = -2.75, Z1 = 2.75, H = 2.9, N = 8, P = (X1 - X0) / N
const WHITE = 0xf1ece0, OAK = 0xd2b08c, DARK = 0x7a4a30, HIDE = 0x6a3022
const size: [number, number, number, number, number] = [X0, X1, H, Z0, Z1]
type V3 = [number, number, number]
const mid = (i: number) => X0 + (i + 0.5) * P
const BIKE: V3 = [4.0, 0, -1.62], ROW: V3 = [0.9, 0, 1.45], HORSE: V3 = [-3.0, 0, 1.3], CAMEL: V3 = [3.75, 0, 1.3]

/** Seconds left and phase of every machine. */
interface Run { left: number; speed: number; phase: number; beat: number }
const state = new WeakMap<Builder, Record<string, Run>>()

export default station('gym', {
  size, view: true, mood: 'hall', z: 6.1,
  people: [
    { kind: 'steward', x: 1.9, y: 0, z: -0.55, yaw: 0.35, pose: 'stand', seed: 21 },
    { kind: 'gentleman', x: -5.55, y: 0, z: -1.2, yaw: -0.75, pose: 'stand', seed: 24, dress: 'day' },
    { kind: 'lady', x: -3.9, y: 0, z: -0.1, yaw: 0.55, pose: 'stand', seed: 27, dress: 'day' },
  ],
  *build(b, ctx) {
    const t = b.q.tier, an = by(b, 8, 12, 18, 28)
    // ---- shell ----------------------------------------------------------------------------------
    b.use('gym/floor').face([X0, 0, Z1], [X1 - X0, 0, 0], [0, 0, Z0 - Z1]); b.floor(X0, X1, Z0, Z1, 0, 0, 'x', 'tile')
    b.use('paint', WHITE).face([X0, H, Z0], [X1 - X0, 0, 0], [0, 0, Z1 - Z0])
    for (let i = 0; i <= 8; i++) { const x = X0 + i * P; b.box(x - 0.06, x + 0.06, H - 0.15, H, Z0, Z1, { skip: 'YzZ' }); if (t) b.box(x - 0.08, x + 0.08, H - 0.165, H - 0.145, Z0, Z1, { skip: 'YzZ' }) }
    for (const z of [-0.9, 0.9]) b.box(X0, X1, H - 0.2, H, z - 0.07, z + 0.07, { skip: 'YxX' })
    /** Oak dado of one field. */
    const dado = (x0: number, x1: number) => b.at(0, 0, 0.007, () => {
      b.use('furn/oak', OAK).face([x0, 0, 0], [x1 - x0, 0, 0], [0, 0.78, 0], undefined, false, x0, 0)
      panel(b, x0 + 0.1, x1 - 0.1, 0.2, 0.68, OAK, 0.05, 0.02); if (t > 1) panel(b, x0 + 0.2, x1 - 0.2, 0.29, 0.59, 0xb98f6a, 0.022, 0.01)
    })
    const trims = (x0: number, x1: number) => { b.use('furn/oak', OAK); line(b, x0, x1, 0, SKIRT, 0xa98262); line(b, x0, x1, 0.75, RAIL, OAK); b.use('paint'); line(b, x0, x1, H - 0.165, CORNICE, WHITE) }
    const pilaster = (h0 = 0.82) => {
      b.use('paint', WHITE).box(-0.07, 0.07, h0, H - 0.16, 0, 0.05, { skip: 'yYz' })
      if (t) for (const x of [-0.035, 0, 0.035]) b.tint(0xffffff).box(x - 0.007, x + 0.007, h0 + 0.12, H - 0.5, 0.05, 0.06, { skip: 'yYz' })
      b.tint(WHITE).box(-0.09, 0.09, h0, h0 + 0.07, 0, 0.07, { skip: 'yz' }).box(-0.095, 0.095, H - 0.42, H - 0.36, 0, 0.08, { skip: 'z' })
      if (t) for (const s of [1, -1]) b.at(s * 0.06, H - 0.3, 0.06, () => b.cyl(0, -0.03, 0, 0.032, 0.032, 0.06, 10), 0, HP)
      b.use('furn/oak', OAK).box(-0.085, 0.085, 0, 0.82, 0, 0.055, { skip: 'yYz' })
    }
    const col = b.proto(pilaster)
    // ---- windows to starboard --------------------------------------------------------------------
    const ow = 1.14, sill = 0.84, spring = 1.98, rise = 0.5, wa = arch(ow, sill, spring, rise, an), yt = (x: number) => spring + rise * Math.sqrt(Math.max(0, 1 - (x / (ow / 2)) ** 2))
    const REVEAL: Prof = [[0, 0, 1], [0, -0.16, 0.72]]
    const win = b.proto(() => {
      b.use('paint', WHITE); archWall(b, P, H, ow, sill, spring, rise, an); mould(b, wa, REVEAL, 0xe4ddcc)
      mould(b, arch(ow + 0.16, sill - 0.02, spring, rise + 0.08, an), [[0, 0, 0.6], [0.015, 0.035, 1.05], [0.06, 0.03, 1], [0.078, 0, 0.7]], WHITE)
      dado(-P / 2, P / 2); trims(-P / 2, P / 2)
      b.use('furn/oak', OAK).box(-ow / 2 - 0.1, ow / 2 + 0.1, sill - 0.03, sill + 0.01, -0.12, 0.13, { skip: 'z' })
      b.use('paint', WHITE).box(-0.05, 0.05, spring + rise + 0.03, spring + rise + 0.16, 0, 0.07, { skip: 'z' })
      // Sash: white frame, mullions, leaded arch over a clear pane
      mould(b, wa, [[0, -0.16, 0.7], [0, -0.1, 0.9], [0.05, -0.1, 1], [0.05, -0.16, 0.6]], 0xe9e2d2)
      for (const x of [-0.19, 0.19]) b.box(x - 0.014, x + 0.014, sill, yt(x), -0.155, -0.115, { skip: 'yY' })
      for (const y of [1.42, spring - 0.03]) b.box(-ow / 2, ow / 2, y - 0.016, y + 0.016, -0.155, -0.11, { skip: 'xX' })
      b.use('gym/lead', 0xffffff); fill(b, arch(ow - 0.04, spring, spring, rise - 0.02, an).slice(1), -0.135, [0, 3, 0, 1.5])
      if (t) { b.use('brass').box(-0.05, 0.05, sill + 0.07, sill + 0.1, -0.1, -0.07, { skip: 'z' }); b.use('paint', 0x6a685c); b.at(0, spring, -0.12, () => mould(b, arch(0.5, 0, 0, 0.26, an).slice(1), [[0, 0, 0.8], [0.012, 0.012, 1.1], [0.02, 0, 0.8]], 0x6a685c, false)) }
    })
    for (let i = 0; i < N; i++) { b.stamp(win, mid(i), 0, Z1, Math.PI); b.stamp(col, X0 + i * P, 0, Z1, Math.PI) }
    b.stamp(col, X1, 0, Z1, Math.PI)
    b.use('glass', 0xffffff).face([X1, sill, Z1 + 0.145], [X0 - X1, 0, 0], [0, spring - sill, 0], 4)
    yield
    // ---- inner wall and ends ------------------------------------------------------------------------
    const blind = (w: number) => { b.use('paint', WHITE).face([-w / 2, 0.78, 0], [w, 0, 0], [0, H - 0.78, 0]); panel(b, -w / 2 + 0.14, w / 2 - 0.14, 0.94, H - 0.32, WHITE, 0.055, 0.02); if (t) panel(b, -w / 2 + 0.22, w / 2 - 0.22, 1.02, H - 0.4, 0xe4ddcc, 0.02, 0.01); dado(-w / 2, w / 2); trims(-w / 2, w / 2) }
    const blank = b.proto(() => blind(P))
    for (let i = 0; i < N; i++) { b.stamp(blank, mid(i), 0, Z0); b.stamp(col, X0 + i * P, 0, Z0) }
    b.stamp(col, X1, 0, Z0)
    for (const s of ['x', 'X'] as const) onWall(b, s, s === 'x' ? X0 : X1, 0, () => {
      if (s === 'x') { for (let i = 0; i < 3; i++) b.at((i - 1) * (5.5 / 3), 0, 0, () => blind(5.5 / 3)); for (const x of [-0.917, 0.917]) b.stamp(col, x, 0, 0) }
      else {
        for (const k of [-1, 1]) b.at(k * (0.62 + (2.75 - 0.62) / 2), 0, 0, () => blind(2.75 - 0.62))
        b.use('paint', WHITE).face([-0.62, 2.1, 0], [1.24, 0, 0], [0, H - 2.1, 0]); line(b, -0.62, 0.62, H - 0.165, CORNICE, WHITE)
        b.use('furn/oak', OAK); mould(b, [[0.62, 0], [0.62, 2.2], [-0.62, 2.2], [-0.62, 0]], [[0, 0, 0.6], [0.01, 0.06, 1.05], [0.05, 0.05, 1], [0.09, 0.06, 1.1], [0.11, 0.0, 0.7]], OAK, false)
        for (const k of [-1, 1]) {
          b.use('furn/oak', 0xc49a74).box(k > 0 ? 0.004 : -0.515, k > 0 ? 0.515 : -0.004, 0, 2.1, 0, 0.03, { skip: 'z' })
          b.at(k * 0.26, 0, 0.03, () => { panel(b, -0.2, 0.2, 0.16, 0.86, 0xc49a74, 0.045, 0.018); b.use('glass', 0xffffff).face([-0.18, 1.02, 0.004], [0.36, 0, 0], [0, 0.9, 0], 2); b.use('furn/oak'); panel(b, -0.2, 0.2, 1.0, 1.94, 0xc49a74, 0.04, 0.02) })
          b.use('brass').box(k * 0.05 - 0.02, k * 0.05 + 0.02, 0.96, 1.16, 0.03, 0.045, { skip: 'z' }).ball(k * 0.05, 1.08, 0.08, 0.028, b.seg(9, 6))
        }
      }
    })
    for (const z of [Z0, Z1]) b.wall(X0, z, X1, z, 0, H)
    for (const x of [X0, X1]) b.wall(x, Z0, x, Z1, 0, H)
    yield
    // ---- boat deck outside ------------------------------------------------------------------------------
    b.sky(1)
    b.use('hall/boards', 0xd8c8ac).face([X0 - 9, -0.12, Z1 + 5.2], [X1 - X0 + 18, 0, 0], [0, 0, -5.1], 3)
    b.use('paint', 0xeceade).box(X0 - 9, X1 + 9, -0.14, -0.02, Z1 + 5.1, Z1 + 5.25, { cut: 4 })
    b.use('furn/oak', 0xb98a5c).box(X0 - 9, X1 + 9, 0.94, 0.99, Z1 + 5.08, Z1 + 5.2, { cut: 4 })
    b.use('paint', 0xf4f2ea)
    for (let i = 0; i <= by(b, 12, 20, 24, 24); i++) { const x = X0 - 9 + (i * (X1 - X0 + 18)) / by(b, 12, 20, 24, 24); b.rod([x, -0.1, Z1 + 5.14], [x, 0.95, Z1 + 5.14], 0.022, 4) }
    for (const y of [0.25, 0.48, 0.71]) b.rod([X0 - 9, y, Z1 + 5.14], [X1 + 9, y, Z1 + 5.14], 0.012, 4)
    boat(b, -3.1, 0.42, Z1 + 3.9)
    b.sky(0)
    yield
    // ---- light ------------------------------------------------------------------------------------------
    for (const x of [-5.02, -1.68, 1.68, 5.02]) { bowl(b, x, H - 0.0, 0, 0.17, 'brass'); b.lamp(x, H - 0.55, 0, 1.2, 0xffe6c6, 6.5) }
    // ---- apparatus ----------------------------------------------------------------------------------------
    b.at(...BIKE, () => bike(b, false), HP); b.solid(BIKE[0] - 0.33, BIKE[0] + 0.33, 0, 1.2, BIKE[2] - 0.8, BIKE[2] + 0.72)
    b.at(BIKE[0] + 1.05, 0, BIKE[2], () => { bike(b, false); bikeWheel(b, 0.3, 0.507); bikeCrank(b, -0.065, 0.396) }, HP); b.solid(BIKE[0] + 0.72, BIKE[0] + 1.38, 0, 1.2, BIKE[2] - 0.8, BIKE[2] + 0.72)
    bikeDial(b, BIKE[0] + 0.525)
    b.part('bikeWheel', BIKE[0], 0.507, BIKE[2] + 0.3, () => bikeWheel(b, 0, 0), HP)
    b.part('bikeCrank', BIKE[0], 0.396, BIKE[2] - 0.065, () => bikeCrank(b, 0, 0), HP)
    b.part('bikeHand', BIKE[0] + 0.525, 1.66, Z0 + 0.135, () => { b.use('gloss', 0xb02024).box(-0.008, 0.008, -0.06, 0.24, 0, 0.005, { skip: 'z' }); b.disc(0, 0, 0.004, 0.001, 3) })
    yield
    b.at(...ROW, () => rower(b), Math.PI); b.solid(ROW[0] - 1, ROW[0] + 0.85, 0, 0.5, ROW[2] - 0.5, ROW[2] + 0.5)
    b.part('rowSeat', ROW[0] - 0.2, 0, ROW[2], () => { b.use('furn/oak', OAK).box(-0.16, 0.16, 0.36, 0.42, -0.22, 0.22); b.use('dining/leather', HIDE); loft(b, 0.155, 0.21, [[1, 0.42], [0.95, 0.445], [0.001, 0.455]], b.seg(16, 8), 5) }, Math.PI)
    for (const s of [1, -1]) b.part('rowOar' + s, ROW[0] + 0.2, 0.7, ROW[2] + s * 0.72, () => { b.use('furn/oak', DARK).rod([0, 0, 0.1 * s], [0, 0, -s * 0.62], 0.024, b.seg(8, 5)); b.use('gym/nickel').rod([0, 0, 0.12 * s], [0, 0, -0.05 * s], 0.036, b.seg(8, 5)) })
    b.at(...HORSE, () => mount(b, false), Math.PI); b.at(...CAMEL, () => mount(b, true), Math.PI)
    for (const q of [HORSE, CAMEL]) b.solid(q[0] - 0.75, q[0] + 0.75, 0, 1.2, q[2] - 0.45, q[2] + 0.45)
    b.part('horse', HORSE[0], 1.05, HORSE[2], () => saddle(b, false), Math.PI)
    b.part('camel', CAMEL[0], 1.05, CAMEL[2], () => saddle(b, true), Math.PI)
    b.at(-4.75, 0, 1.3, () => { mount(b, false); b.at(0, 1.05, 0, () => saddle(b, false)) }, Math.PI); b.solid(-5.5, -4, 0, 1.2, 0.85, 1.75)
    yield
    pulleys(b, -4.6); ball(b, -6.05, -2.05); clubs(b, 2.55)
    const chair = b.proto(() => tub(b, { mat: 'gala/wicker', tint: 0xf2dcb8, stint: 0xb0a070, back: 0.92 }))
    for (const [x, z, y] of [[2.1, -2.2, HP], [-6.15, 2.1, -0.75]] as const) { b.stamp(chair, x, 0, z, -y); b.solid(x - 0.3, x + 0.3, 0, 0.9, z - 0.3, z + 0.3) }
    // ---- wall charts -------------------------------------------------------------------------------------------
    for (const x of [-2.55, 0.35]) onWall(b, 'z', Z0, x, () => b.at(0, 1.72, 0.05, () => { b.use('furn/oak', OAK).box(-1.4, 1.4, -0.72, 0.72, -0.05, 0.0, { skip: 'z' }); mould(b, rect(-1.42, 1.42, -0.74, 0.74), [[0, 0, 0.6], [0.012, 0.045, 1.08], [0.05, 0.05, 1], [0.075, 0.02, 0.8], [0.09, 0.012, 1]], OAK); b.use('brass'); mould(b, rect(-1.33, 1.33, -0.65, 0.65), [[0, 0.01, 0.8], [0.008, 0.016, 1.1], [0.016, 0.008, 0.8]]) }))
    art(b, 'chartShip', -2.55, 1.72, Z0 + 0.062, 0, 2.62, 1.26, 1536, chartShip)
    art(b, 'chartWorld', 0.35, 1.72, Z0 + 0.062, 0, 2.62, 1.26, 1024, chartWorld)
    yield

    // ---- doing things --------------------------------------------------------------------------------------------
    const runs: Record<string, Run> = {}
    state.set(b, runs)
    const go = (id: string, x: number, z: number, label: string, speed: number, text: string) => {
      runs[id] = { left: 0, speed, phase: 0, beat: 0 }
      b.interact({ id, x, y: 1, z, r: 2.1, label: () => (runs[id].left > 0 ? 'Anhalten' : label), on: () => { const r = runs[id]; if (r.left > 0) { r.left = Math.min(r.left, 0.6); return } r.left = 9; ctx.sound.play('valve', { x: b.origin[0] + x, y: b.origin[1] + 0.8, z: b.origin[2] + z, volume: 0.25 }); void ctx.ui.say('', text) } })
    }
    go('bike', BIKE[0], BIKE[2], 'In die Pedale treten', 6.3, 'Der Zeiger an der Wand zeigt die gefahrene Strecke.')
    go('row', ROW[0], ROW[2], 'Rudern', 2.2, 'Der Rollsitz läuft vor und zurück, die Griffe bremst ein Widerstand.')
    go('horse', HORSE[0], HORSE[2], 'Pferd einschalten', 5.2, 'Ein Elektromotor lässt den Sattel traben.')
    go('camel', CAMEL[0], CAMEL[2], 'Kamel einschalten', 2.9, 'Das Kamel schaukelt langsamer und wiegt dabei zur Seite.')
    exit(b, ctx, 'gym', X1, 0)
    b.spot('gym', 5.75, 0, -0.1, Math.PI, -0.08)
    b.spot('gym/Fahrrad', BIKE[0] - 0.95, 0, -0.35, -0.85, -0.3)
    b.spot('gym/Rudergerät', ROW[0] - 0.55, 0, 0.0, 0.95, -0.42)
    b.spot('gym/Mechanisches Pferd', HORSE[0] + 0.5, 0, -0.35, 1.95, -0.26)
    b.spot('gym/Mechanisches Kamel', CAMEL[0] - 0.65, 0, -0.2, 1.1, -0.26)
    b.spot('gym/Schautafeln', -1.5, 0, 0.1, -HP - 0.25, 0.0)
    yield* shade(b, size, (x, y, z, _nx, _ny, nz) => (z > Z1 + 0.09 ? 1 : x < X0 - 0.1 || x > X1 + 0.1 ? 1 : Math.min(0.85, 0.8 * Math.exp(-(Z1 - z) / 3) + 0.14) * (0.6 + 0.4 * nz) * (y > 2.5 ? 0.6 : 1)))
  },
  enter(ctx, b) { hang(b); daylight(b, 'gym/lead', ctx.sky.time) },
  update(dt, ctx, b) {
    daylight(b, 'gym/lead', ctx.sky.time)
    const R = state.get(b), p = b.parts
    if (!R) return
    for (const id in R) {
      const r = R[id]
      if (r.left <= 0) continue
      r.left -= dt
      const k = Math.min(1, r.left / 1.5, (9 - r.left) / 0.8 + 0.1)
      r.phase += dt * r.speed * Math.max(0, k)
      const f = r.phase, e = Math.max(0, k), n = Math.floor(f / Math.PI)
      if (n !== r.beat) { r.beat = n; const g = p[id === 'bike' ? 'bikeWheel' : id === 'row' ? 'rowSeat' : id]; if (id !== 'bike' || n % 2) ctx.sound.play(id === 'row' ? 'paper' : 'valve', { x: g.position.x, y: g.position.y, z: g.position.z, volume: 0.07 }) }
      if (id === 'bike') { p.bikeWheel.rotation.set(0, HP, -f * 1.9, 'YXZ'); p.bikeCrank.rotation.set(0, HP, -f, 'YXZ'); p.bikeHand.rotation.z = -f * 0.09 }
      else if (id === 'row') {
        const s = Math.sin(f)
        p.rowSeat.position.x = b.origin[0] + ROW[0] - 0.2 - 0.24 * (1 - Math.cos(f)) * 0.5 * e
        for (const q of [1, -1]) p['rowOar' + q].rotation.set(0.14 * s * e * q, -q * 0.55 * Math.cos(f + 0.3) * e, 0)
      } else {
        const g = p[id], c = id === 'camel'
        g.position.y = b.origin[1] + 1.05 + e * (c ? 0.045 : 0.07) * Math.sin(f)
        g.rotation.set(c ? 0.1 * e * Math.cos(f) : 0, Math.PI + (c ? 0.2 * e * Math.sin(f) : 0), 0.06 * e * Math.cos(f))
      }
      // Parts do not update their matrices by themselves everywhere
      for (const g of Object.values(p)) if (!g.matrixAutoUpdate) g.updateMatrix()
    }
  },
})

/** White clinker-built lifeboat on its chocks between davits. */
function boat(b: Builder, x: number, y: number, z: number) {
  const n = by(b, 8, 12, 18, 26), m = by(b, 4, 6, 8, 11), L = 4.55, B = 1.35
  b.at(x, y, z, () => {
    b.use('paint', 0xf3f1e8)
    const rows = Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i): P3 => { const u = (i / n) * 2 - 1, a = (j / m) * Math.PI, w = B * Math.max(0, 1 - Math.abs(u) ** 2.6) ** 0.75, d = 1.1 * (1 - 0.35 * Math.abs(u) ** 5), s = 0.28 * u * u; return [u * L * (1 - 0.05 * Math.sin(a)), 1.12 + s - Math.sin(a) ** 0.75 * d * (w > 0.01 ? 1 : 0.6), Math.cos(a) * w] }))
    b.sheet(rows)
    b.use('matte', 0xd9d2bd).sheet([0, 1, 2, 3, 4].map(j => Array.from({ length: n + 1 }, (_, i): P3 => { const u = (i / n) * 2 - 1, k = j / 2 - 1, w = (B + 0.03) * Math.max(0, 1 - Math.abs(u) ** 2.6) ** 0.75; return [u * L, 1.14 + 0.28 * u * u + 0.28 * (1 - Math.abs(k)) * Math.max(0, 1 - u * u), k * w] })), true)
    b.use('furn/oak', 0xb0845a).tube(Array.from({ length: n + 1 }, (_, i): P3 => { const u = (i / n) * 2 - 1; return [u * L, 1.13 + 0.28 * u * u, -B * Math.max(0, 1 - Math.abs(u) ** 2.6) ** 0.75] }), 0.035, 4)
    b.use('paint', 0xe6e2d4)
    for (const u of [-2.6, 2.6]) b.box(u - 0.08, u + 0.08, -0.54, 0.2, -0.8, 0.8)
    for (const u of [-4.9, 4.9]) { b.box(u - 0.35, u + 0.35, -0.54, -0.1, -0.5, 0.6); b.tube([[u, -0.2, 0.5], [u, 1.2, 0.62], [u, 2.2, 0.45], [u * 0.98, 2.75, 0.1], [u * 0.94, 2.8, -0.15]], k => 0.11 - 0.05 * k, b.seg(8, 4)); b.use('matte', 0xb9a67c).rod([u * 0.94, 2.75, -0.1], [u * 0.9, 1.4, 0], 0.03, 4); b.use('paint', 0xe6e2d4) }
  })
}
// ---- machines: local +x is the way the rider faces ----------------------------------------------------
function bike(b: Builder, _m: boolean) {
  const t = b.q.tier, n = b.seg(7, 4), I = 'gym/iron'
  b.use('furn/oak', DARK).box(-0.8, 0.72, 0, 0.09, -0.3, 0.3, { skip: 'y' }); b.use('furn/oak', OAK).box(-0.76, 0.68, 0.09, 0.115, -0.27, 0.27, { skip: 'y' })
  b.use(I)
  for (const q of [1, -1]) {
    const u = q * 0.18
    b.rod([-0.64, 0.14, u], [0.6, 0.14, u], 0.024, n)
    b.rod([-0.55, 0.14, u], [-0.3, 0.507, q * 0.072], 0.02, n); b.rod([0.42, 0.14, u], [-0.3, 0.507, q * 0.072], 0.02, n)
    b.rod([-0.63, 0.14, u], [-0.28, 1.01, q * 0.05], 0.018, n); b.rod([-0.3, 0.507, q * 0.072], [-0.265, 1.02, q * 0.05], 0.018, n); b.rod([0.49, 0.14, u], [0.42, 0.985, q * 0.04], 0.02, n)
  }
  b.rod([-0.29, 0.417, 0], [0.42, 0.99, 0], 0.02, n); b.rod([0.42, 0.99, 0], [-0.28, 0.99, 0], 0.02, n)
  b.use('gym/nickel').rod([0.42, 0.95, 0], [0.42, 1.18, 0], 0.02, n); b.rod([-0.26, 0.98, 0], [-0.26, 1.07, 0], 0.02, n)
  for (const q of [1, -1]) { b.tube([[0.42, 1.17, 0], [0.37, 1.17, q * 0.22], [0.25, 1.08, q * 0.26], [0.12, 1.07, q * 0.26]], 0.013, n) }
  b.use('matte', 0x1f1814); for (const q of [1, -1]) b.rod([0.25, 1.08, q * 0.26], [0.1, 1.07, q * 0.26], 0.022, n)
  b.use('dining/leather', HIDE).at(-0.3, 1.08, 0, () => { b.at(0, 0, 0, () => b.ball(0, 0, 0, 0.12, b.seg(12, 7)), 0, 0, 0, [0.95, 0.4, 1.05]); b.at(0.13, 0, 0, () => b.ball(0, 0, 0, 0.1, b.seg(10, 6)), 0, 0, 0, [1.3, 0.34, 0.5]) })
  if (t) { b.use('brass'); for (const [x, y, r] of [[0.065, 0.396, 0.112], [-0.3, 0.507, 0.06]]) b.at(x, y, 0.11, () => b.tube(oval(r, r, b.seg(20, 10)).map(([c, s]): P3 => [c, s, 0]), 0.009, 4, true)); b.use('matte', 0x1f1814); for (const q of [1, -1]) b.rod([0.065, 0.396 + q * 0.112, 0.11], [-0.3, 0.507 + q * 0.06, 0.11], 0.007, 3) }
  contact(b, -0.04, 0, 0.8, 0.34, 0.9, 0.006, 6)
}
/** Flywheel: placed on the axle, turning about local z. */
function bikeWheel(b: Builder, back: number, y: number) {
  b.at(-back, y, 0, () => {
    const n = b.seg(30, 12), s = by(b, 6, 10, 18, 28)
    b.use('gym/nickel').tube(oval(0.33, 0.33, n).map(([c, q]): P3 => [c, q, 0]), 0.024, b.seg(7, 4), true)
    b.at(0, 0, -0.06, () => b.cyl(0, 0, 0, 0.04, 0.04, 0.12, b.seg(12, 6)), 0, HP)
    for (let i = 0; i < s; i++) { const a = (i / s) * 6.2832; b.rod([0, 0, i % 2 ? 0.045 : -0.045], [Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0], 0.005, 3) }
  })
}
function bikeCrank(b: Builder, back: number, y: number) {
  b.at(-back, y, 0, () => { b.use('gym/nickel'); const n = b.seg(6, 4); b.rod([0, 0, -0.15], [0, 0, 0.15], 0.018, n); for (const q of [1, -1]) { b.rod([0, 0, q * 0.147], [0, 0.155 * q, q * 0.147], 0.016, n); b.rod([0, 0.155 * q, q * 0.147], [0, 0.155 * q, q * 0.27], 0.012, n); b.box(-0.045, 0.045, 0.155 * q - 0.013, 0.155 * q + 0.013, q > 0 ? 0.17 : -0.27, q > 0 ? 0.27 : -0.17) } })
}
/** Big distance dial on the wall in front of the two bicycles. */
function bikeDial(b: Builder, x: number) {
  const n = b.seg(40, 18)
  b.at(x, 0, Z0, () => {
    b.use('furn/oak', DARK).box(-0.42, 0.42, 1.22, 2.1, 0, 0.09, { skip: 'z' }); b.at(0, 0, 0.09, () => panel(b, -0.42, 0.42, 1.22, 2.1, OAK, 0.045, 0.018))
    b.at(0, 1.66, 0.09, () => {
      b.use('brass'); mould(b, oval(0.35, 0.35, n), [[0, 0, 0.7], [0.005, 0.045, 1.1], [0.028, 0.045, 1.05], [0.034, 0.02, 0.8]])
      b.use('gloss', 0xf8f0da); fill(b, oval(0.322, 0.322, n), 0.022); b.use('matte', 0x24303a)
      const m = by(b, 10, 20, 50, 50)
      for (let i = 0; i < m; i++) { const a = (i / m) * 6.2832, l = i % (m / 10) ? 0.018 : 0.05; b.at(0, 0, 0.025, () => b.face([0.305 - l, -0.004, 0], [l, 0, 0], [0, 0.008, 0]), 0, 0, a) }
      b.use('gloss', 0x2a4c9c).at(0, 0, 0.03, () => b.box(-0.008, 0.008, -0.06, 0.2, 0, 0.005, { skip: 'z' }), 0, 0, -1.1)
      b.use('brass').ball(0, 0, 0.055, 0.018, 8)
    })
  })
}
/** Rowing bench: the sitter faces local +x, the feet are forward. */
function rower(b: Builder) {
  const n = b.seg(8, 5)
  for (const s of [1, -1]) {
    b.use('furn/oak', OAK).box(-0.62, 0.72, 0.22, 0.3, s * 0.15 - 0.035, s * 0.15 + 0.035)
    b.use('gym/nickel').box(-0.6, 0.7, 0.3, 0.312, s * 0.15 - 0.02, s * 0.15 + 0.02, { skip: 'y' })
    b.use('gym/iron'); for (const x of [-0.5, 0.6]) b.cyl(x, 0, s * 0.15, 0.06, 0.03, 0.23, n)
    b.cyl(-0.2, 0, s * 0.72, 0.1, 0.045, 0.1, n); b.cyl(-0.2, 0.1, s * 0.72, 0.036, 0.03, 0.6, n); b.rod([-0.2, 0.1, s * 0.72], [0.1, 0.05, s * 0.2], 0.018, n)
    b.use('brass').cyl(-0.2, 0.62, s * 0.72, 0.055, 0.055, 0.03, n); b.use('gym/nickel').ball(-0.2, 0.7, s * 0.72, 0.058, b.seg(10, 6))
    b.use('furn/oak', DARK).at(0.68, 0.3, s * 0.115, () => b.box(-0.02, 0.02, -0.14, 0.24, -0.09, 0.09), 0, 0, -0.45)
    b.use('matte', 0x1f1814).at(0.66, 0.34, s * 0.115, () => b.box(-0.03, 0.0, -0.03, 0.04, -0.092, 0.092), 0, 0, -0.45)
  }
  b.use('furn/oak', DARK).box(-0.7, 0.85, 0, 0.06, -0.24, 0.24, { skip: 'y' })
  contact(b, 0.05, 0, 0.85, 0.4, 0.85, 0.006, 5)
}
/** Base of horse and camel with the drive visible. */
function mount(b: Builder, camel: boolean) {
  const t = b.q.tier, n = b.seg(8, 5)
  b.use('furn/oak', DARK).box(-0.74, 0.74, 0, 0.09, -0.43, 0.43, { skip: 'y' }); b.use('furn/oak', OAK).box(-0.7, 0.7, 0.09, 0.13, -0.4, 0.4, { skip: 'y' })
  if (camel) {
    b.use('furn/oak', OAK).box(-0.54, 0.54, 0.13, 0.68, -0.3, 0.3, { skip: 'y' })
    for (const s of [1, -1]) b.at(0, 0, s * 0.3, () => { for (const x of [-0.35, 0, 0.35]) panel(b, x - 0.15, x + 0.15, 0.2, 0.6, OAK, 0.035, 0.016) }, s > 0 ? 0 : Math.PI)
    for (const s of [1, -1]) onWall(b, s > 0 ? 'x' : 'X', s * 0.54, 0, () => panel(b, -0.24, 0.24, 0.2, 0.6, OAK, 0.035, 0.016))
    b.use('furn/oak', DARK).box(-0.58, 0.58, 0.68, 0.74, -0.34, 0.34)
    b.use('brass').cyl(0, 0.74, 0, 0.19, 0.17, 0.06, b.seg(20, 9)); b.use('gym/nickel').cyl(0, 0.78, 0, 0.07, 0.07, 0.2, n)
  } else {
    for (const s of [1, -1]) {
      b.use('gym/iron'); for (const q of [1, -1]) b.rod([q * 0.56, 0.14, s * 0.29], [0, 0.84, s * 0.29], 0.03, n)
      b.rod([-0.6, 0.15, s * 0.29], [0.6, 0.15, s * 0.29], 0.028, n)
      if (t) for (let j = 0; j < by(b, 0, 4, 9, 12); j++) { const h = 0.2 + j * by(b, 0, 0.14, 0.064, 0.048), d = 0.55 - (h - 0.15) * 0.8; if (d > 0.02) b.rod([-d, h, s * 0.29], [d, h, s * 0.29], 0.005, 3) }
      b.use('gym/nickel').at(0, 0.46, s * 0.2, () => b.tube(oval(0.24, 0.24, b.seg(24, 12)).map(([c, q]): P3 => [c, q, 0]), 0.022, b.seg(6, 4), true))
    }
    b.use('gym/iron').rod([0, 0.46, -0.3], [0, 0.46, 0.3], 0.045, n); b.rod([0, 0.83, -0.32], [0, 0.83, 0.32], 0.045, n)
    b.at(0.36, 0.32, -0.19, () => b.cyl(0, 0, 0, 0.14, 0.14, 0.38, b.seg(16, 8)), 0, HP); b.use('brass').at(0.36, 0.32, 0.19, () => b.cyl(0, 0, 0, 0.1, 0.1, 0.03, b.seg(16, 8)), 0, HP)
    b.use('gym/nickel').cyl(0, 0.83, 0, 0.065, 0.065, 0.14, n)
  }
  b.use('gym/iron').rod([0.62, 0.13, 0.28], [0.64, 0.95, 0.28], 0.014, n); b.use('matte', 0x1f1814).ball(0.64, 0.97, 0.28, 0.035, 7)
  contact(b, 0, 0, 0.78, 0.48, 0.9, 0.006, 6)
}
/** Leather saddle; origin at its middle, 1.05 m above the floor. */
function saddle(b: Builder, camel: boolean) {
  const n = by(b, 10, 16, 24, 36), m = by(b, 4, 6, 8, 12)
  b.use('dining/leather', camel ? 0x74442a : HIDE)
  const at = (u: number, v: number): P3 => { const x = u * 0.44, w = 0.27 * (1 - 0.25 * u * u), a = v * 1.25; return [x, 0.1 + (camel ? 0.16 : 0.1) * u * u - (1 - Math.cos(a)) * 0.24, Math.sin(a) * w] }
  b.sheet(Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => at((i / n) * 2 - 1, 1 - (j / m) * 2))))
  for (const s of [1, -1]) { b.tube(Array.from({ length: m + 1 }, (_, j) => at(s, (j / m) * 2 - 1)), 0.035, b.seg(7, 4)); b.at(0.02, -0.14, s * 0.25, () => b.box(-0.17, 0.17, -0.22, 0.1, -0.012, 0.012), 0, -s * 0.12) }
  b.use('matte', 0x241a14).box(-0.36, 0.36, -0.08, 0.02, -0.14, 0.14)
  b.use('gym/nickel'); b.cyl(0, -0.2, 0, 0.05, 0.1, 0.16, b.seg(10, 6))
  for (const s of [1, -1]) { b.rod([0.1, -0.05, s * 0.29], [0.1, -0.52, s * 0.33], 0.012, 4); b.tube([[0.03, -0.64, s * 0.33], [0.05, -0.56, s * 0.33], [0.1, -0.52, s * 0.33], [0.15, -0.56, s * 0.33], [0.17, -0.64, s * 0.33], [0.03, -0.64, s * 0.33]], 0.009, 4) }
  b.use('dining/leather', 0x3a2018).tube([[0.36, 0.14, -0.13], [0.42, 0.3, -0.11], [0.43, 0.34, 0], [0.42, 0.3, 0.11], [0.36, 0.14, 0.13]], 0.018, b.seg(7, 4))
}
/** Wall pulleys with weights. */
function pulleys(b: Builder, x: number) {
  const n = b.seg(8, 4)
  b.at(x, 0, Z0 + 0.03, () => {
    b.use('furn/oak', OAK).box(-0.5, 0.5, 0, 0.07, 0, 0.5, { skip: 'yz' })
    for (const s of [1, -1]) {
      b.use('gym/iron').rod([s * 0.42, 0.07, 0.14], [s * 0.42, 2.45, 0.14], 0.034, n)
      b.use('gym/nickel'); for (const d of [0.13, 0.29]) b.rod([s * d, 0.1, 0.14], [s * d, 2.3, 0.14], 0.009, 4)
      b.use('gym/iron'); for (let j = 0; j < by(b, 1, 5, 9, 9); j++) { const h = by(b, 0.5, 0.1, 0.055, 0.055); b.box(s * 0.21 - 0.12, s * 0.21 + 0.12, 0.13 + j * h, 0.13 + j * h + h * 0.85, 0.06, 0.22) }
      b.at(s * 0.21, 2.34, 0.28, () => b.tube(oval(0.075, 0.075, b.seg(16, 8)).map(([c, q]): P3 => [0, q, c]), 0.016, 4, true)); b.rod([s * 0.21, 2.42, 0.1], [s * 0.21, 2.34, 0.28], 0.02, n)
      b.use('matte', 0x5a4226).tube([[s * 0.21, 0.66, 0.14], [s * 0.21, 2.34, 0.2], [s * 0.21, 2.42, 0.28], [s * 0.21, 2.34, 0.36], [s * 0.21, 1.2, 0.36]], 0.007, 4)
      b.use('furn/oak', DARK).rod([s * 0.21 - 0.08, 1.12, 0.36], [s * 0.21 + 0.08, 1.12, 0.36], 0.017, n)
    }
    b.use('gym/iron'); for (const y of [0.1, 1.6, 2.43]) b.box(-0.46, 0.46, y, y + 0.06, 0.1, 0.18)
    b.use('brass').box(-0.14, 0.14, 1.605, 1.655, 0.18, 0.19, { skip: 'z' })
    b.solid(-0.5, 0.5, 0, 2, 0, 0.5); contact(b, 0, 0.25, 0.52, 0.3, 0.85, 0.006, 5)
  })
}
/** Punching ball under its round board. */
function ball(b: Builder, x: number, z: number) {
  const n = b.seg(8, 5)
  b.at(x, 0, z, () => {
    b.use('furn/oak', OAK).box(-0.4, 0.4, 0, 0.07, -0.4, 0.4, { skip: 'y' })
    b.use('gym/iron').cyl(-0.3, 0.07, 0, 0.035, 0.035, 2.1, n); b.rod([-0.3, 2.14, 0], [0.12, 2.14, 0], 0.028, n); b.rod([-0.3, 1.8, 0], [0, 2.1, 0], 0.016, n)
    b.use('furn/oak', DARK).cyl(0.1, 2.05, 0, 0.33, 0.33, 0.045, b.seg(30, 12)); b.use('gym/nickel').ball(0.1, 2.02, 0, 0.03, 6)
    b.use('matte', 0x2a1a12).rod([0.1, 2.02, 0], [0.1, 1.84, 0], 0.01, 4); b.use('dining/leather', 0xa05a30).ball(0.1, 1.67, 0, 0.13, b.seg(18, 8), 1.35)
    b.solid(-0.4, 0.4, 0, 2, -0.4, 0.4); contact(b, 0, 0, 0.42, 0.42, 0.8, 0.006, 5)
  })
}
/** Rack with Indian clubs and dumb-bells between chart and bicycles. */
function clubs(b: Builder, x: number) {
  b.at(x, 0, Z0, () => {
    b.use('furn/oak', DARK); for (const y of [1.15, 1.62]) b.box(-0.3, 0.3, y, y + 0.03, 0, 0.16, { skip: 'z' })
    for (let i = 0; i < 4; i++) { b.use('furn/oak', i % 2 ? 0xe0b27e : 0xc99462).at(-0.22 + i * 0.147, 1.65, 0.09, () => b.lathe([[0.03, 0], [0.045, 0.1], [0.036, 0.2], [0.014, 0.32], [0.014, 0.4], [0.022, 0.42], [0.001, 0.435]], b.seg(10, 5))); b.use('gym/iron').at(-0.22 + i * 0.147, 1.22, 0.09, () => { b.ball(0, 0, -0.05, 0.04, b.seg(8, 5)); b.ball(0, 0, 0.05, 0.04, b.seg(8, 5)); b.rod([0, 0, -0.05], [0, 0, 0.05], 0.014, 4) }) }
  })
}

// ---- charts -----------------------------------------------------------------------------------------
type C = CanvasRenderingContext2D
const sheetOf = (c: C, title: string, sub: string) => {
  c.fillStyle = '#efe4c6'; c.fillRect(0, 0, 1536, 739)
  for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? '#a98d5012' : '#ffffff18'; c.fillRect(hash(i) * 1536, hash(i + 400) * 739, 90 * hash(i + 7), 40 * hash(i + 9)) }
  c.strokeStyle = '#6a5034'; c.lineWidth = 4; c.strokeRect(20, 20, 1496, 699); c.lineWidth = 1.5; c.strokeRect(29, 29, 1478, 681)
  c.fillStyle = '#2c3138'; c.textAlign = 'center'; c.font = '600 40px Georgia,serif'; c.fillText(title, 768, 80); c.font = 'italic 24px Georgia,serif'; c.fillText(sub, 768, 114)
}
/** Longitudinal section of the ship with decks, boilers and engines, and six cross sections. */
function chartShip(c: C) {
  sheetOf(c, 'WHITE STAR LINE  ·  TRIPLE-SCREW STEAMERS', 'R.M.S. “Olympic” & R.M.S. “Titanic”  —  longitudinal section')
  const x0 = 110, x1 = 1426, keel = 440, sheer = (u: number) => 300 - 16 * Math.abs(u * 2 - 1) ** 2.2, X = (u: number) => x0 + (x1 - x0) * u
  const hull = () => { c.beginPath(); c.moveTo(X(0), sheer(0)); for (let i = 1; i <= 40; i++) c.lineTo(X(i / 40), sheer(i / 40)); c.lineTo(X(0.985), keel - 12); c.quadraticCurveTo(X(0.975), keel, X(0.955), keel); c.lineTo(X(0.07), keel); c.quadraticCurveTo(X(0.05), keel - 60, X(0.02), keel - 90); c.closePath() }
  hull(); c.fillStyle = '#d9c49a'; c.fill(); c.save(); c.clip()
  const tones = ['#e7d6a8', '#cfa98a', '#b9c3ae', '#d8b98c', '#c9b79c', '#e0cfae']
  for (let d = 0; d < 7; d++) for (let i = 0; i < 74; i++) { c.fillStyle = tones[Math.floor(hash(d * 31 + Math.floor(i / 4) * 7) * 6)]; c.fillRect(x0 + i * 18, 292 + d * 15, 17, 13) }
  c.fillStyle = '#5e5248'; c.fillRect(x0, 396, 1400, 50); c.fillStyle = '#8e3a2c'; c.fillRect(x0, keel - 7, 1400, 8)
  for (let i = 0; i < 29; i++) { const x = X(0.36) + i * 21 + Math.floor(i / 5) * 9; c.fillStyle = '#2b2724'; c.beginPath(); c.arc(x, 419, 10, 0, 7); c.fill(); c.fillStyle = '#e58b3c'; for (const k of [-5, 0, 5]) { c.beginPath(); c.arc(x + k, 424, 1.8, 0, 7); c.fill() } }
  c.fillStyle = '#3c4a4e'; for (const u of [0.265, 0.295, 0.325]) { c.fillRect(X(u), 352, 20, 84); c.fillRect(X(u) - 4, 345, 28, 10) } c.fillRect(X(0.2), 405, 52, 26)
  c.strokeStyle = '#3a342c'; c.lineWidth = 2.2; for (let i = 1; i < 16; i++) { const x = X(0.05 + i * 0.058); c.beginPath(); c.moveTo(x, 322); c.lineTo(x, keel); c.stroke() }
  c.restore(); hull(); c.lineWidth = 3.5; c.strokeStyle = '#26282c'; c.stroke()
  // Superstructure, funnels, masts
  c.lineWidth = 1.6
  for (const [a, e, k] of [[0.2, 0.84, 0], [0.24, 0.81, 1], [0.27, 0.79, 2]]) { const y = 280 - k * 16; c.fillStyle = '#f6eed8'; c.fillRect(X(a), y, X(e) - X(a), 15); c.strokeRect(X(a), y, X(e) - X(a), 15); c.fillStyle = '#8fa4a6'; for (let x = X(a) + 6; x < X(e) - 8; x += 11) c.fillRect(x, y + 4, 5, 7) }
  for (const u of [0.335, 0.46, 0.585, 0.71]) { c.save(); c.translate(X(u), 248); c.transform(1, 0, 0.14, 1, 0, 0); c.fillStyle = '#c59243'; c.fillRect(-17, -88, 34, 88); c.fillStyle = '#25211e'; c.fillRect(-17, -104, 34, 20); c.strokeRect(-17, -104, 34, 104); c.restore(); c.fillStyle = '#4a443c55'; c.fillRect(X(u) - 9, 249, 18, 150) }
  c.lineWidth = 3; for (const u of [0.13, 0.88]) { c.beginPath(); c.moveTo(X(u), 292); c.lineTo(X(u) - 12, 128); c.stroke() } c.lineWidth = 1; c.beginPath(); c.moveTo(X(0.13) - 12, 130); c.lineTo(X(0.88) - 12, 130); c.stroke()
  for (const [u, v] of [[0.0, 0.13], [0.24, 0.13], [0.76, 0.88], [0.99, 0.88]]) { c.beginPath(); c.moveTo(X(u), 284); c.lineTo(X(v) - 11, 140); c.stroke() }
  c.fillStyle = '#4d6f80'; c.fillRect(60, 384, 48, 3); c.fillRect(1430, 384, 48, 3)
  c.fillStyle = '#9a6a34'; c.beginPath(); c.ellipse(X(0.045), keel - 22, 5, 20, 0, 0, 7); c.fill()
  // Cross sections
  for (let i = 0; i < 6; i++) { const cx = 210 + i * 223, w = [44, 72, 88, 88, 76, 46][i]; c.save(); c.translate(cx, 500)
    const P = () => { c.beginPath(); c.moveTo(-w, 0); c.lineTo(w, 0); c.lineTo(w, 92); c.quadraticCurveTo(w, 140, w * 0.55, 144); c.lineTo(-w * 0.55, 144); c.quadraticCurveTo(-w, 140, -w, 92); c.closePath() }
    P(); c.save(); c.clip(); for (let j = 0; j < 9; j++) for (let k = -5; k < 5; k++) { c.fillStyle = tones[Math.floor(hash(i * 91 + j * 13 + k * 3) * 6)]; c.fillRect(k * 18, j * 16, 17, 15) } if (i > 1 && i < 5) { c.fillStyle = '#2b2724'; for (const k of [-54, -18, 18, 54]) { c.beginPath(); c.arc(k, 118, 15, 0, 7); c.fill() } } c.restore(); P(); c.lineWidth = 2.5; c.strokeStyle = '#26282c'; c.stroke()
    c.fillStyle = '#2c3138'; c.font = '600 19px Georgia,serif'; c.fillText('SECTION ' + 'ABCDEF'[i], 0, 176); c.restore() }
}
/** Routes of the line across the North Atlantic. */
function chartWorld(c: C) {
  sheetOf(c, 'WHITE STAR LINE  ·  ROYAL & UNITED STATES MAIL STEAMERS', 'North Atlantic services')
  c.save(); c.beginPath(); c.rect(60, 136, 1416, 556); c.clip(); c.fillStyle = '#b7cdcb'; c.fillRect(60, 136, 1416, 556)
  c.strokeStyle = '#7d9a9c'; c.lineWidth = 1; for (let i = 0; i < 20; i++) { c.beginPath(); c.moveTo(60 + i * 76, 136); c.lineTo(60 + i * 76, 692); c.stroke() } for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(60, 136 + i * 70); c.lineTo(1476, 136 + i * 70); c.stroke() }
  // Longitude -98..18, latitude 20..66
  const p = (lon: number, lat: number): P2 => [60 + ((lon + 98) / 116) * 1416, 692 - ((lat - 20) / 46) * 556]
  const land = (pts: number[][], fillStyle: string) => { c.beginPath(); pts.forEach(([a, e], i) => { const [x, y] = p(a, e), q = pts[(i + 1) % pts.length], [X, Y] = p(q[0], q[1]); if (!i) c.moveTo(x, y); for (let k = 1; k <= 5; k++) c.lineTo(x + ((X - x) * k) / 5 + (k < 5 ? (hash(i * 9 + k) - 0.5) * 9 : 0), y + ((Y - y) * k) / 5 + (k < 5 ? (hash(i * 5 + k * 3) - 0.5) * 9 : 0)) }); c.closePath(); c.fillStyle = fillStyle; c.fill(); c.strokeStyle = '#4c5348'; c.lineWidth = 2; c.stroke() }
  land([[-100, 70], [-62, 70], [-62, 60], [-56, 52], [-60, 50], [-66, 50], [-65, 48], [-61, 46], [-66, 43.6], [-70, 43.5], [-70, 41.6], [-74, 40.5], [-76, 37], [-75.6, 35.2], [-81, 31.5], [-80, 25.5], [-82, 27], [-84, 30], [-90, 29], [-97, 28], [-100, 26]], '#d8c390')
  land([[-100, 26], [-97, 22], [-92, 18], [-100, 15]], '#c6b486'); land([[-59, 47.6], [-53, 46.7], [-53, 48.5], [-55.5, 51.5], [-58, 49.5]], '#cdb98a'); land([[-84, 22], [-75, 20], [-80, 23]], '#c6b486')
  land([[-48, 61], [-43, 60], [-30, 68], [-54, 70], [-52, 64]], '#e6e2cc'); land([[-24, 65], [-14, 65], [-18, 63.3], [-22, 63.8]], '#d8cfa4')
  land([[-10, 51.6], [-6.2, 52.2], [-6, 54.5], [-8, 55.3], [-10, 54]], '#a9b27c'); land([[-5.6, 50], [1.4, 51.2], [1.6, 52.8], [-1.6, 55], [-2, 57.6], [-5, 58.5], [-5, 54.8], [-3, 53.4], [-5, 51.7]], '#c98f76')
  land([[20, 70], [5, 62], [5, 58.5], [10, 59], [12, 56], [20, 55]], '#cbbd92'); land([[20, 54], [8.5, 54], [4, 51.5], [-1.5, 49.6], [-4.7, 48.4], [-1.2, 46], [-1.5, 43.4], [-9, 43.2], [-9, 37], [-5.6, 36], [0, 39], [3, 42], [9, 44.2], [16, 39], [20, 40]], '#b9b98a'); land([[20, 32], [10, 37], [-6, 35.6], [-10, 30], [-17, 21], [-17, 15], [20, 15]], '#dcc894')
  c.strokeStyle = '#a02a22'; c.lineWidth = 3.5
  const route = (a: P2, m: P2, e: P2) => { c.beginPath(); c.moveTo(...p(...a)); c.quadraticCurveTo(...p(...m), ...p(...e)); c.stroke() }
  route([-1.4, 50.6], [-5, 49.4], [-8.2, 51.6]); route([-1.4, 50.6], [-1.6, 50.2], [-1.6, 49.7]); route([-8.2, 51.6], [-30, 51], [-47, 42]); route([-47, 42], [-60, 40.6], [-73.8, 40.4]); route([-3.2, 53.4], [-6, 51.4], [-8.2, 51.6]); route([-47, 42], [-60, 42.4], [-70.8, 42.3])
  c.textAlign = 'left'; c.font = '600 21px Georgia,serif'; c.fillStyle = '#24303a'
  for (const [n, a, e, dx, dy] of [['New York', -74, 40.6, -112, 4], ['Boston', -71, 42.3, -84, -6], ['Queenstown', -8.2, 51.7, -126, -8], ['Southampton', -1.4, 50.7, 14, -4], ['Liverpool', -3, 53.4, 12, -6], ['Cherbourg', -1.6, 49.6, 14, 18]] as const) { const [x, y] = p(a, e); c.beginPath(); c.arc(x, y, 6, 0, 7); c.fillStyle = '#a02a22'; c.fill(); c.fillStyle = '#24303a'; c.fillText(n, x + dx, y + dy) }
  c.font = 'italic 34px Georgia,serif'; c.fillStyle = '#4a6a74'; c.fillText('NORTH  ATLANTIC  OCEAN', 520, 500); c.restore()
  c.strokeStyle = '#6a5034'; c.lineWidth = 2; c.strokeRect(60, 136, 1416, 556)
}
