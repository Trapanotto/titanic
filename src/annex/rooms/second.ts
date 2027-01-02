/** Dining saloon of the second class on D deck: oak in early English style, long tables, swivel chairs. */
import { material, type Builder } from '../../core/kit.ts'
import { piano } from '../../world/stair-art.ts'
import { bouquet, cloth, contact, crest, frameProf, hash, mould, mul, panel, rect } from '../../world/furniture.ts'
import { exit, station, type Plan } from '../room.ts'
import { base, BEAD, by, clock, daylight, door, fitting, HP, OAK, on, Papers, PI, notice, post, settle, SKY, wainscot, WALNUT } from '../salon.ts'

/** Linoleum tiles in brick, slate and cream. */
material('second/lino', { meters: 1.2, bump: 0.12, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 g=p*2., i=mod(floor(g),2.), f=fract(g)-.5, a=abs(f); float n=fbm(p*24.,vec2(24.)), o=mod(i.x+i.y,2.), d=a.x+a.y, s=min(max(a.x,a.y)-.2,(a.x+a.y)*.7071-.2);
  vec3 A=vec3(.42,.15,.09), B=vec3(.10,.13,.17), C=vec3(.62,.53,.37);
  c=o<.5?A:B; c=mix(c,C,1.-smoothstep(0.,.006,abs(d-.44)-.012)); c=mix(c,C,1.-smoothstep(0.,.006,s)); c=mix(c,o<.5?B:A,1.-smoothstep(0.,.006,length(f)-.1)); c=mix(c,C,1.-smoothstep(0.,.006,length(f)-.045));
  float e=min(.5-a.x,.5-a.y); c*=mix(.55,1.,smoothstep(.0,.008,e)); c*=.86+.26*n; h=smoothstep(0.,.01,e)*.0008; r=.3+.2*n; m=0.; }` })

const X = 10.82, Z = 14.02, H = 3.05, size: Plan['size'] = [-X, X, H, -Z, Z], W = 0xf8f0e0, RED = 0x7c2c26
/** Table rows across the ship; the inner ones start further out behind the sideboard. */
const ROWS = [-7.8, -4.68, -1.56, 1.56, 4.68, 7.8], HW = 0.455
const inner = (x: number) => (x > 3 ? 2.45 : 0.95)

/** Mahogany swivel chair screwed to the deck; sitter looks along +x. */
function swivel(b: Builder) {
  const t = b.q.tier, n = by(b, 4, 5, 5, 11), s = by(b, 2, 2, 2, 8)
  b.use('iron', 0x3c3c3c); if (t > 1) b.lathe([[0.12, 0], [0.11, 0.025], [0.032, 0.05], [0.028, 0.37]], n); else b.cyl(0, 0, 0, 0.04, 0.03, 0.37, 3, false)
  b.use('furn/oak', WALNUT); if (t) b.lathe(t > 2 ? [[0.17, 0.36], [0.215, 0.38], [0.215, 0.41]] : [[0.16, 0.36], [0.215, 0.41]], n)
  b.use('dining/leather', RED).lathe(t > 1 ? [[0.21, 0.41], [0.2, 0.45], [0.001, 0.46]] : [[0.21, 0.41], [0.001, 0.45]], n)
  // Hoop back with upholstered pad.
  const arc = (y: number, r: number, w: number) => Array.from({ length: s + 1 }, (_, i): [number, number, number] => { const a = PI + ((i / s) * 2 - 1) * w; return [Math.cos(a) * r - (y - 0.4) * 0.14, y, Math.sin(a) * r * 1.02] })
  b.use('dining/leather', RED).sheet([arc(0.57, 0.2, 0.85), arc(0.8, 0.205, 0.85)], false); b.use('furn/oak', WALNUT).sheet([arc(0.56, 0.22, 0.9), arc(0.82, 0.225, 0.9)], true)
  if (t > 1) { b.tube(arc(0.825, 0.213, 1).map(p => p as readonly [number, number, number]), 0.022, 3); for (const k of [-1, 1]) b.rod([-0.11, 0.39, k * 0.17], [-0.17, 0.82, k * 0.178], 0.016, by(b, 3, 3, 3, 4)) }
}
/** Place at the edge of the table: guest at -x. Origin on the cloth, at the edge. */
function cover(b: Builder) {
  const t = b.q.tier, n = by(b, 5, 6, 8, 14)
  b.use('gloss', 0xfbf8ee)
  if (t < 2) { b.disc(0.16, 0.012, 0, 0.12, n); if (t) b.use('matte', 0xffffff).at(0.16, 0.012, 0, () => b.lathe([[0.05, 0], [0.001, 0.1]], 4)); return }
  b.at(0.16, 0, 0, () => b.lathe([[0.075, 0.002], [0.125, 0.016], [0.08, 0.01], [0.001, 0.009]], n)); if (t > 2) { b.use('furn/gilt').at(0.16, 0.0165, 0, () => b.lathe([[0.123, -0.001], [0.118, 0]], n)) }
  b.use('furn/silver'); for (const [x, z, l] of [[0.16, -0.15, 0.1], [0.16, 0.15, 0.1], [0.15, 0.17, 0.085]]) { b.face([x - l, 0.005, z + 0.006], [l * 2, 0, 0], [0, 0, -0.012], 2) }
  b.use('matte', 0xffffff).at(0.16, 0.012, 0, () => { b.at(0, 0, 0, () => b.lathe([[0.045, 0], [0.05, 0.03], [0.001, 0.1]], 4), 0.5) })
  b.use('glass', 0xf0f6f4).at(0.31, 0, 0.1, () => b.lathe(t > 2 ? [[0.03, 0.002], [0.005, 0.008], [0.005, 0.06], [0.032, 0.09], [0.034, 0.13], [0.031, 0.15]] : [[0.028, 0.002], [0.004, 0.06], [0.033, 0.1], [0.031, 0.15]], by(b, 4, 4, 5, 9)))
}
/** Castor set of silver and glass. */
function cruet(b: Builder) { const n = by(b, 4, 5, 6, 14); b.use('furn/silver').lathe([[0.09, 0], [0.09, 0.012], [0.01, 0.02], [0.008, 0.24], [0.02, 0.26], [0.001, 0.27]], n); b.use('glass', 0xd8c090); for (let i = 0; i < 4; i++) { const a = i * HP + 0.7; b.at(Math.cos(a) * 0.055, 0.012, Math.sin(a) * 0.055, () => b.lathe([[0.022, 0], [0.024, 0.07], [0.012, 0.14]], by(b, 3, 4, 4, 9))) } }
/** Sideboard casing with mirror towards the entrance; frame +z into the room. */
function sideboard(b: Builder) {
  const t = b.q.tier
  b.use('furn/oak', OAK).box(-1.9, 1.9, 0.08, 0.92, 0, 0.55, { skip: 'yz', turn: true }); b.tint(mul(OAK, 0.5)).box(-1.85, 1.85, 0, 0.08, 0, 0.48, { skip: 'yYz' })
  b.use('furn/marble', 0xf4e8dc).box(-1.95, 1.95, 0.92, 0.97, 0, 0.6, { skip: 'z' })
  b.at(0, 0, 0.55, () => { b.use('furn/oak'); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.625; panel(b, x - 0.27, x + 0.27, 0.16, 0.68, OAK, 0.05, 0.022); panel(b, x - 0.27, x + 0.27, 0.73, 0.89, OAK, 0.025, 0.018); if (t > 1) b.at(x, 0.42, 0.012, () => { b.use('furn/oak', mul(OAK, 0.85)); crest(b, false); b.use('furn/oak') }, 0, 0, 0, 0.5) } b.use('brass'); for (let i = 0; i < 6; i++) b.ball((i - 2.5) * 0.625, 0.81, 0.02, 0.018, by(b, 4, 7, 9, 12)) })
  // Mirror between turned columns under a carved cornice.
  b.use('furn/oak'); mould(b, rect(-1.3, 1.3, 1.16, 2.46), [[0, 0, 0.6], [0.01, 0.07, 1.1], [0.06, 0.05, 0.85], [0.1, 0.055, 1.05], [0.13, 0.006, 0.7]], OAK); b.use('furn/gilt'); mould(b, rect(-1.18, 1.18, 1.28, 2.34), BEAD, 0xffffff)
  b.use('hall/mirror', b.q.tier ? 0xffffff : 0x4a4e50).face([-1.17, 1.29, 0.008], [2.34, 0, 0], [0, 1.04, 0], 3)
  const c = by(b, 6, 9, 14, 20); b.use('furn/oak', OAK)
  for (const x of [-1.68, -1.44, 1.44, 1.68]) b.at(x, 0.97, 0.18, () => b.lathe([[0.06, 0], [0.06, 0.05], [0.035, 0.09], [0.05, 0.3], [0.06, 0.38], [0.035, 0.48], [0.04, 0.9], [0.035, 1.3], [0.06, 1.38], [0.06, 1.48]], c))
  b.box(-1.85, 1.85, 2.45, 2.56, 0, 0.3, { skip: 'z' }); b.box(-1.92, 1.92, 2.56, 2.62, 0, 0.38, { skip: 'z' })
  b.at(0, 2.5, 0.302, () => { b.use('furn/gilt'); crest(b, t > 1) })
  // China, silver and fruit.
  const y = 0.971, k = by(b, 7, 11, 16, 24)
  for (const x of [-0.8, 0.8]) b.at(x, y, 0.32, () => { b.use('furn/silver', 0xb8b8b8).lathe([[0.11, 0], [0.11, 0.015], [0.03, 0.03], [0.14, 0.09], [0.16, 0.16], [0.13, 0.2], [0.05, 0.26], [0.02, 0.28], [0.001, 0.31]], k) })
  b.at(0, y, 0.3, () => { b.use('gloss', 0x2f4f7a).lathe([[0.07, 0], [0.05, 0.03], [0.11, 0.1], [0.07, 0.19], [0.085, 0.21]], k); bouquet(b, 0.16, [0xf0d8b0, 0xd89048, 0xb84838, 0xf4e8d0], 0.95, 6, t > 1) })
  b.use('gloss', 0xf8f4e8); for (const x of [-1.25, 1.2]) for (let i = 0; i < by(b, 2, 5, 7, 9); i++) b.at(x, y + i * 0.014, 0.33, () => b.lathe([[0.08, 0], [0.13, 0.014]], k)); for (let i = 0; i < 5; i++) b.at(-0.4 + (i > 2 ? 0.5 + i * 0.1 : i * 0.1), y, 0.42, () => b.lathe([[0.025, 0], [0.042, 0.06]], by(b, 5, 7, 9, 12)))
  b.solid(-1.95, 1.95, 0, 1, 0, 0.6); contact(b, 0, 0.3, 2, 0.4, 0.9)
}
let playing = false

export default station('second', {
  size, mood: 'salon',
  people: [
    { kind: 'steward', x: -6.3, y: 0, z: 0, yaw: 0, pose: 'walk', path: [[-6.24, 6.8], [-6.24, 0], [2.6, 0], [3.1, 3], [3.1, 6.8]], speed: 0.9, seed: 421 },
    { kind: 'gentleman', x: -1.56 - 0.72, y: 0, z: 2.05, yaw: 0, pose: 'sit', seat: 0.46, seed: 422, dress: 'day' },
    { kind: 'lady', x: -1.56 + 0.72, y: 0, z: 2.05, yaw: PI, pose: 'sit', seat: 0.46, seed: 423, dress: 'day' },
    { kind: 'steward', x: 3.1, y: 0, z: -1.6, yaw: PI, pose: 'stand', seed: 424 },
    { kind: 'gentleman', x: -4.68 + 0.72, y: 0, z: -2.67, yaw: PI, pose: 'sit', seat: 0.46, seed: 425, dress: 'day' },
    { kind: 'girl', x: -1.56 - 0.72, y: 0, z: 2.67, yaw: 0, pose: 'sit', seat: 0.46, seed: 426, dress: 'day' },
    { kind: 'lady', x: 1.56 - 0.72, y: 0, z: 9.0, yaw: 0, pose: 'sit', seat: 0.46, seed: 427, dress: 'day' },
    { kind: 'gentleman', x: 1.56 + 0.72, y: 0, z: 9.0, yaw: PI, pose: 'sit', seat: 0.46, seed: 428, dress: 'day' },
    { kind: 'steward', x: 9.8, y: 0, z: 6.8, yaw: PI, pose: 'stand', seed: 429 },
  ],
  *build(b, ctx) {
    playing = false
    const t = b.q.tier, px = new Papers(b, 2, 2), oak = { mat: 'furn/oak', tint: 0xdcc8ac, low: 0xc4ae94, pitch: 1.05 }
    b.cutDefault = by(b, 2.4, 1.6, 1.1, 0.8)
    base(b, size, 'second/lino', 0xffffff, 'wood', 'salon/white', W)
    on(b, size, 'x', 0, () => { wainscot(b, -Z, Z, H, { ...oak, gaps: [[-0.9, 0.9, 0, 2.16]] }); door(b, 1.8, 2.16, { wood: WALNUT, glass: 0xffe4b4 }) })
    on(b, size, 'X', 0, () => { wainscot(b, -Z, Z, H, { ...oak, gaps: [[-7.5, -6.1, 0, 2.1], [6.1, 7.5, 0, 2.1]] }); for (const s of [-1, 1]) b.at(s * 6.8, 0, 0, () => { door(b, 1.4, 2.1, { wood: WALNUT, glass: 0xf4e6c8 }); px.put(0, 2.3, 0.02, 0.62, 0.12, (a, w, h) => { a.fillStyle = '#e8d9b4'; a.fillRect(0, 0, w, h); a.fillStyle = '#33241a'; a.font = `bold ${h * 0.6}px Georgia`; a.fillText('PANTRY', w / 2, h / 2) }) }) })
    yield
    // ---- windows: pairs behind oak casements with brass frames ----
    const glass = SKY[ctx.sky.time], WX = [-9.2, -6.15, -3.05, 0, 3.05, 6.15, 9.2], win = b.proto(() => {
      const w = 0.72, y = 1.12, h = 1.1, n = by(b, 4, 7, 10, 14)
      // Shaped light: straight sides, flat arch.
      const out: [number, number][] = [[-w / 2, y], [w / 2, y], ...Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = (i / n) * PI; return [(Math.cos(a) * w) / 2, y + h - 0.2 + Math.sin(a) * 0.2] })]
      b.use('salon/pane', glass).at(0, 0, 0.004, () => b.prism(out, 0.001)); b.use('furn/gilt'); mould(b, out, [[0, 0.004, 0.7], [0.004, 0.025, 1.1], [0.025, 0.025, 1], [0.03, 0.004, 0.7]], 0xffffff)
      b.use('brass').box(-0.01, 0.01, y, y + h - 0.01, 0.005, 0.022, { skip: 'zyY', cut: 2 }); b.box(-w / 2, w / 2, y + 0.72, y + 0.74, 0.005, 0.022, { skip: 'zxX', cut: 2 })
      b.use('furn/oak'); mould(b, rect(-w / 2 - 0.1, w / 2 + 0.1, y - 0.1, y + h + 0.1), [[0, 0, 0.6], [0.01, 0.05, 1.08], [0.045, 0.04, 0.9], [0.07, 0.004, 0.7]], 0xc8b090)
    })
    for (const k of ['z', 'Z'] as const) {
      on(b, size, k, 0, () => { wainscot(b, -X, X, H, { ...oak, pitch: 3.07, top: 2.62 }); b.use('furn/oak'); for (let i = 0; i < 8; i++) { const x = Math.max(-X + 0.14, Math.min(X - 0.14, -10.75 + i * 3.07)); b.tint(0xc0a888).box(x - 0.12, x + 0.12, 0, H - 0.14, 0, 0.07, { skip: 'zyY' }); if (t) { b.use('furn/oak'); b.at(0, 0, 0.07, () => mould(b, rect(x - 0.07, x + 0.07, 1.0, 2.5), frameProf(b, 0.025, 0.012), 0xc8b090)) } } })
      for (const x of WX) on(b, size, k, x, () => { for (const s of [-0.52, 0.52]) b.stamp(win, s, 0, 0) })
      for (const x of [-9.2, -3.05, 3.05, 9.2]) daylight(b, ctx, x, 1.7, k === 'z' ? 0.9 - Z : Z - 0.9, 0.8, 4.5)
    }
    yield
    // ---- deckhead: beams, columns, lamps ----
    b.use('salon/white', W)
    for (const z of [-6.8, 6.8]) b.box(-X, X, H - 0.2, H, z - 0.12, z + 0.12, { skip: 'YxX' })
    for (let i = 0; i < 7; i++) { const x = -9.36 + i * 3.12; for (const [a, c] of [[-Z, -6.92], [-6.68, 6.68], [6.92, Z]]) b.box(x - 0.08, x + 0.08, H - 0.12, H, a, c, { skip: 'YzZ' }) }
    if (t) for (const z of [-13.0, -10.4, -4.1, -1.4, 1.4, 4.1, 10.4, 13.0]) for (let i = 0; i < 6; i++) b.box(-9.28 + i * 3.12, -6.32 + i * 3.12, H - 0.05, H, z - 0.04, z + 0.04, { skip: 'YxX' })
    const col = b.proto(() => post(b, H - 0.2, 0.11, 'furn/oak', OAK))
    for (const z of [-6.8, 6.8]) for (const x of [-9.36, -6.24, -3.12, 0, 3.12, 6.24, 9.36]) if (Math.abs(x) % 2 < 1 || t) { b.stamp(col, x, 0, z); b.solid(x - 0.14, x + 0.14, 0, H, z - 0.14, z + 0.14) }
    const fit = b.proto(() => fitting(b, 0, 0, 0, 0.15, 0))
    for (let i = 0; i < 6; i++) for (const z of [-11.2, -8.6, -4, 0, 4, 8.6, 11.2]) { const x = ROWS[i]; if (!z && x > 4) continue; if (t || (i + (z ? 0 : 1)) % 2 === 0) b.stamp(fit, x, H, z); b.lamp(x, H - 0.55, z, 1.12, 0xffe8d0, 6.4) }
    yield
    // ---- sideboard casing aft of the forward wall ----
    b.at(4.25, 0, 0, () => { wainscot(b, -1.95, 1.95, H, { ...oak, gaps: [[-1.95, 1.95, 0, 2.7]] }); b.use('furn/oak', 0xc8b090).face([-1.95, 0, 0], [3.9, 0, 0], [0, 2.7, 0]); sideboard(b) }, -HP)
    for (const s of [1, -1]) b.at(6.5, 0, s * 1.95, () => wainscot(b, -2.25, 2.25, H, oak), s > 0 ? 0 : PI); b.at(8.75, 0, 0, () => { wainscot(b, -1.95, 1.95, H, oak); clock(b, 0, 2.15, 0.17, WALNUT) }, HP)
    b.solid(4.25, 8.75, 0, H, -1.95, 1.95)
    b.lamp(3.1, 2, -1, 0.5, 0xffe0c0, 3); b.lamp(3.1, 2, 1, 0.5, 0xffe0c0, 3)
    yield
    // ---- tables ----
    const PITCH = 0.62, chair = b.proto(() => swivel(b)), cov = b.proto(() => cover(b)), cr = b.proto(() => cruet(b)), leg = b.proto(() => { b.use('furn/oak', OAK).lathe([[0.17, 0], [0.16, 0.04], [0.05, 0.08], [0.085, 0.3], [0.05, 0.44], [0.1, 0.68]], by(b, 4, 6, 7, 14)) })
    const posy = b.proto(() => { b.use('furn/silver').lathe([[0.04, 0], [0.015, 0.02], [0.05, 0.08], [0.06, 0.1]], by(b, 6, 9, 12, 16)); bouquet(b, 0.09, [0xf4e4d0, 0xe0a078, 0xc86058], 0.6, 4, false) }), dish = b.proto(() => { const n = by(b, 5, 7, 9, 16); b.use('furn/silver').lathe([[0.05, 0], [0.02, 0.03], [0.02, 0.07], [0.12, 0.1]], n); b.use('matte'); for (let i = 0; i < by(b, 3, 5, 6, 9); i++) { const a = i * 2.4, r = i < 6 ? 0.065 : 0.02; b.tint([0xc8702a, 0xa83a28, 0xb89a3a][i % 3]).ball(Math.cos(a) * r, 0.13 + (i < 6 ? 0 : 0.055), Math.sin(a) * r, 0.036, by(b, 4, 4, 5, 9)) } })
    let odd = 0
    for (const x of ROWS) for (const s of [-1, 1]) for (const [z0, z1] of [[inner(x), 6.05], [7.55, 13]]) {
      const L = z1 - z0, zc = (s * (z0 + z1)) / 2, n = Math.floor((L - 0.1) / PITCH)
      b.at(x, 0, zc, () => {
        cloth(b, HW, L / 2, 9, 0.752, 0.3); for (const q of L > 4 ? [-1, 0, 1] : [-1, 1]) b.stamp(leg, 0, 0, q * (L / 2 - 0.45)); contact(b, 0, 0, 1, L / 2, 0.6, 0.007, 8)
        b.solid(-HW, HW, 0, 0.78, -L / 2, L / 2); for (const e of [-1, 1]) b.solid(e * 0.72 - 0.22, e * 0.72 + 0.22, 0, 0.85, (-(n - 1) / 2) * PITCH - 0.2, ((n - 1) / 2) * PITCH + 0.2)
        for (let i = 0; i < n; i++) for (const e of [1, -1]) { const u = (i - (n - 1) / 2) * PITCH, q = hash(odd++ * 3.1); b.stamp(chair, -e * 0.72, 0, u, (e > 0 ? 0 : PI) + (q > 0.86 ? (q - 0.93) * 9 : 0)); b.stamp(cov, -e * (HW - 0.02), 0.755, u, e > 0 ? 0 : PI) }
        b.stamp(posy, 0, 0.754, 0); if (t) for (const q of [-1, 1]) { b.stamp(cr, 0, 0.754, q * L * 0.17); if (t > 2 || q > 0) b.stamp(dish, 0, 0.754, q * L * 0.33) }
      })
      yield
    }
    // ---- entrance side: piano, settee wall, notice ----
    on(b, size, 'x', 3.4, () => { b.at(0, 0, 0.36, () => piano(b)); b.solid(-0.8, 0.8, 0, 1.2, 0, 0.72); contact(b, 0, 0.35, 0.85, 0.42, 0.85) }); for (const z of [-11, -5.5, 0, 5.5, 11]) { b.lamp(-9.6, 2.2, z, 0.5, 0xffe8d0, 4); b.lamp(9.6, 2.2, z, 0.5, 0xffe8d0, 4) }
    for (const x of [-7.6, -1.5, 4.6]) for (const z of [-12.9, 12.9]) b.lamp(x, 2.2, z, 0.45, 0xffe8d0, 4)
    b.lamp(-9.9, 1.9, 3.4, 0.5, 0xffe0c0, 2.8)
    on(b, size, 'x', -2.2, () => { b.use('furn/oak', WALNUT).box(-0.34, 0.34, 1.25, 2.1, 0, 0.03, { skip: 'z' }); px.put(0, 1.675, 0.032, 0.58, 0.76, notice([[30, 'R.M.S. TITANIC', '#8b2a1d'], [22, 'SECOND CLASS'], [18, '-'], [26, 'BILL OF FARE'], [-22, 'Consommé Tapioca'], [-22, 'Baked Haddock'], [-22, 'Curried Chicken & Rice'], [-22, 'Spring Lamb, Mint Sauce'], [-22, 'Roast Turkey'], [18, '-'], [-22, 'Plum Pudding'], [-22, 'Wine Jelly'], [-22, 'American Ice Cream']])) })
    px.done()
    exit(b, ctx, 'second', -X, 0)
    b.interact({ id: 'piano', x: -X + 0.6, y: 1.1, z: 3.4, r: 1.8, label: 'Klavier spielen lassen', on: () => { playing = !playing; ctx.sound.music(playing ? 'waltz' : null, { volume: 0.6, x: b.origin[0] - 10.4, y: b.origin[1] + 1, z: 3.4 }) } })
    b.spot('second', -9.7, 0, 0.05, 0.16, -0.06)
    b.spot('second/Lange Tafeln', -6.24, 0, 0.1, 1.15, -0.16)
    b.spot('second/Eichenfenster', 0, 0, 11.4, HP - 0.12, 0.02)
    b.spot('second/Anrichte und Spiegel', 1.9, 0, 0.0, 0, -0.06)
    yield* settle(b, size, (x, y, z, ny) => (y > H - 0.21 && ny < -0.8 ? 0.95 : 1) * (y < 0.7 && ROWS.some(r => Math.abs(x - r) < 0.5) && Math.abs(z) < 13.1 && Math.abs(z) > 0.9 ? 0.72 : 1))
  },
  leave(ctx) { if (playing) { playing = false; ctx.sound.music(null) } },
})
