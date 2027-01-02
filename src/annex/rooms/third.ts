/** Dining saloon of the third class on F deck: two rooms in white enamel, with the stairs from Scotland Road. */
import { material, type Builder } from '../../core/kit.ts'
import { contact, hash, mould, mul, rect } from '../../world/furniture.ts'
import { exit, station, type Plan } from '../room.ts'
import * as P from '../props.ts'
import { base, by, clock, door, HP, on, Papers, PI, notice, plate, settle, SKY, type Gap } from '../salon.ts'

/** Enamelled matchboard: upright boards with fine joints. */
material('third/board', { meters: 0.96, size: 0.5, bump: 0.6, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ float f=fract(p.x*8.), e=min(f,1.-f), n=fbm(p*vec2(8.,5.),vec2(8.,5.)); c=vec3(.86,.85,.79)*(.93+.1*n)*mix(.62,1.,smoothstep(.0,.05,e)); h=smoothstep(0.,.07,e)*.003; r=.3+.12*n; m=0.; }` })
/** Scrubbed deck covering in two reds with worn walks. */
material('third/floor', { meters: 1.2, bump: 0.15, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ vec2 g=p*3., i=mod(floor(g),3.), f=min(fract(g),1.-fract(g)); float n=fbm(p*9.,vec2(9.)), k=fbm(p*50.,vec2(50.)), o=mod(floor(g.x)+floor(g.y),2.);
  c=mix(vec3(.33,.15,.10),vec3(.44,.24,.16),hash(i+4.)*.6+.3*n); float e=min(f.x,f.y); c*=mix(.55,1.,smoothstep(.0,.03,e))*(.85+.3*k); h=smoothstep(0.,.03,e)*.0008; r=.5+.25*n; m=0.; }` })

const X = 15.24, Z = 14.1, H = 2.59, room: Plan['size'] = [-X, X, H, -Z, Z], W = 0xfbf8ee, DADO = 0xb9ae98, PINE = 0xc9a070
/** Stair well: half width, foot, landing, after wall, top. */
const SZ = 3.05, S0 = 1.81, S1 = 5.79, S2 = 7.64, TOP = H + 2.69, N = 15, RISE = H / N, GO = (S1 - S0) / N
const size: Plan['size'] = [-X, X, TOP, -Z, Z], AISLE = 3.84, DW = 0.915
const CASE = [[-11.64, -2.76, 2.62], [S2 + 0.05, 13.2, 2.62]] as const
const ROWS = [-12.45, -9.77, -7.09, -4.48, -1.88, 1.88, 4.48, 7.09, 9.77, 12.45]

/** Enamelled wall: stone-coloured dado, boards, rail and skirting. */
function wall(b: Builder, x0: number, x1: number, h: number, gaps: readonly Gap[] = []) {
  const run = (a: number, c: number, lo: number, hi: number) => { if (c - a < 0.01 || hi - lo < 0.01) return; b.face([a, lo, 0], [c - a, 0, 0], [0, hi - lo, 0], undefined, false, a, lo) }
  const strip = (a: number, c: number) => { if (c - a < 0.02) return; b.use('third/board', DADO); run(a, c, 0, 1.09); b.tint(W); run(a, c, 1.09, h); b.use('paint', mul(DADO, 0.55)).box(a, c, 0, 0.13, 0, 0.02, { skip: 'yzxX' }); b.use('furn/oak', PINE).box(a, c, 1.07, 1.13, 0, 0.03, { skip: 'zxX' }) }
  let a = x0
  for (const [f, t, , hi] of gaps) { strip(a, f); b.use('third/board', W); run(f, t, hi, h); a = t }
  strip(a, x1)
}
/** Plain chair of birch with spindle back; sitter looks along +x. */
function chair(b: Builder) {
  const t = b.q.tier, n = by(b, 3, 3, 3, 5), c = 0xb88454
  b.use('furn/oak', c)
  if (!t) { b.face([-0.2, 0.455, 0.19], [0.4, 0, 0], [0, 0, -0.38], 2); for (const s of [-1, 1]) b.face([-0.2, 0.5, -s * 0.18], [0, 0, s * 0.36], [-0.08, 0.38, 0], 2); for (const s of [-1, 1]) b.face([-0.17 , 0, s * 0.15], [0.34, 0, 0], [0, 0.45, 0], 2); return }
  b.box(-0.2, 0.2, 0.43, 0.46, -0.19, 0.19, { skip: 'y', cut: 2 })
  for (const s of [-1, 1]) { b.rod([0.17, 0, s * 0.17], [0.15, 0.44, s * 0.15], 0.016, n); b.rod([-0.22, 0, s * 0.17], [-0.18, 0.44, s * 0.155], 0.016, n); b.rod([-0.18, 0.44, s * 0.165], [-0.27, 0.9, s * 0.175], 0.016, n); if (t > 1) b.rod([0.16, 0.2, s * 0.16], [-0.2, 0.2, s * 0.16], 0.01, 3) }
  b.at(-0.265, 0.84, 0, () => b.box(-0.012, 0.012, -0.045, 0.045, -0.185, 0.185, { cut: 2 }), 0, 0, 0.19)
  if (t > 1) for (const z of t > 2 ? [-0.11, -0.037, 0.037, 0.11] : [-0.08, 0.08]) b.rod([-0.18, 0.45, z], [-0.257, 0.82, z], 0.008, 3)
}
/** Place at the edge: guest at -x. */
function cover(b: Builder) {
  const t = b.q.tier, n = by(b, 5, 6, 7, 12)
  b.use('gloss', 0xf6f4ec)
  if (t < 2) { b.disc(0.15, 0.012, 0, 0.11, n); if (t) b.at(0.27, 0, 0.15, () => b.lathe([[0.036, 0], [0.04, 0.075], [0.001, 0.055]], 4)); return }
  b.at(0.15, 0, 0, () => b.lathe(t > 2 ? [[0.07, 0.002], [0.115, 0.016], [0.07, 0.009], [0.001, 0.008]] : [[0.08, 0.002], [0.115, 0.016], [0.001, 0.008]], n)); b.at(0.27, 0, 0.15, () => b.lathe([[0.036, 0], [0.04, 0.075], [0.001, 0.055]], by(b, 4, 4, 5, 12)))
  if (t > 2) b.tint(0x9c2c24).at(0.15, 0.0162, 0, () => b.lathe([[0.115, 0], [0.11, 0]], n))
  b.use('steel', 0xc8c8c4); for (const s of [-0.14, 0.14]) b.face([0.05, 0.004, s + 0.007], [0.19, 0, 0], [0, 0, -0.014], 2)
}
const poster = (name: string, year: string): ((a: CanvasRenderingContext2D, w: number, h: number) => void) => (a, w, h) => {
  const g = a.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e2b66c'); g.addColorStop(0.5, '#e9d8a8'); g.addColorStop(0.62, '#3f6f7c'); g.addColorStop(1, '#1f4550'); a.fillStyle = g; a.fillRect(0, 0, w, h)
  a.save(); a.translate(w * 0.5, h * 0.6)
  a.fillStyle = '#20242a'; a.beginPath(); a.moveTo(-165, -42); a.lineTo(172, -30); a.lineTo(150, 26); a.lineTo(-142, 26); a.fill(); a.fillStyle = '#7c2c22'; a.fillRect(-146, 18, 298, 8)
  a.fillStyle = '#f4efe0'; a.beginPath(); a.moveTo(-130, -42); a.lineTo(-118, -66); a.lineTo(112, -60); a.lineTo(128, -34); a.fill(); a.fillStyle = '#6a5a48'; for (let i = 0; i < 26; i++) a.fillRect(-118 + i * 9, -54 + i * 0.3, 4, 4)
  for (let i = 0; i < 4; i++) { a.fillStyle = '#c98a3e'; a.beginPath(); a.moveTo(-88 + i * 48, -62); a.lineTo(-96 + i * 48, -122); a.lineTo(-74 + i * 48, -122); a.lineTo(-66 + i * 48, -62); a.fill(); a.fillStyle = '#1e1c1c'; a.fillRect(-97 + i * 48, -128, 24, 12) }
  a.strokeStyle = '#3a2c20'; a.lineWidth = 2; for (const x of [-132, 140]) { a.beginPath(); a.moveTo(x, -40); a.lineTo(x - 6, -160); a.stroke() }
  a.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 24; i++) a.fillRect(-170 + i * 15, 24 + 6 * hash(i), 20 * hash(i + 3), 3); a.restore()
  a.fillStyle = '#f2e6c4'; a.fillRect(0, 0, w, h * 0.14); a.fillRect(0, h * 0.84, w, h * 0.16); a.fillStyle = '#8b1d18'; a.font = `bold ${h * 0.075}px Georgia`; a.fillText('WHITE STAR LINE', w / 2, h * 0.075, w * 0.9); a.fillStyle = '#20303a'; a.font = `bold ${h * 0.055}px Georgia`; a.fillText(name, w / 2, h * 0.89, w * 0.9); a.font = `italic ${h * 0.04}px Georgia`; a.fillText(year, w / 2, h * 0.95, w * 0.9)
}

export default station('third', {
  size, mood: 'hall',
  people: [
    { kind: 'steward', x: -13.6, y: 0, z: 3.84, yaw: 0, pose: 'walk', path: [[-13.6, 3.84], [13.9, 3.84]], speed: 0.9, seed: 441 },
    { kind: 'lady', x: -9.77 - 0.62, y: 0, z: 5.5, yaw: 0, pose: 'sit', seat: 0.46, seed: 442, dress: 'day' },
    { kind: 'gentleman', x: -9.77 + 0.62, y: 0, z: 5.5, yaw: PI, pose: 'sit', seat: 0.46, seed: 443, dress: 'day' },
    { kind: 'girl', x: -9.77 - 0.62, y: 0, z: 6.13, yaw: 0, pose: 'sit', seat: 0.46, seed: 444, dress: 'day' },
    { kind: 'steward', x: 13.5, y: 0, z: -3.84, yaw: PI, pose: 'walk', path: [[13.5, -3.84], [0.9, -3.84]], speed: 0.8, seed: 445 },
    { kind: 'gentleman', x: -12.45 + 0.62, y: 0, z: -5.5, yaw: PI, pose: 'sit', seat: 0.46, seed: 446, dress: 'day' },
    { kind: 'gentleman', x: 4.48 + 0.62, y: 0, z: 6.75, yaw: PI, pose: 'sit', seat: 0.46, seed: 447, dress: 'day' },
    { kind: 'lady', x: 4.48 - 0.62, y: 0, z: 6.75, yaw: 0, pose: 'sit', seat: 0.46, seed: 448, dress: 'day' },
    { kind: 'gentleman', x: -12.45 - 0.62, y: 0, z: -7.4, yaw: 0, pose: 'sit', seat: 0.46, seed: 449, dress: 'day' },
  ],
  *build(b, ctx) {
    const t = b.q.tier, px = new Papers(b, 4, 3), glass = SKY[ctx.sky.time]
    b.cutDefault = by(b, 2.6, 1.7, 1.2, 0.85)
    base(b, room, 'third/floor', 0xffffff, 'steel', null)
    // Ceiling with the opening over the stairs.
    b.use('salon/white', W)
    for (const [x0, x1, z0, z1] of [[-X, S0, -Z, Z], [S2, X, -Z, Z], [S0, S2, -Z, -SZ], [S0, S2, SZ, Z]]) b.face([x0, H, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0])
    on(b, room, 'x', 0, () => { wall(b, -Z, Z, H, [[-0.8, 0.8, 0, 2.1]]); door(b, 1.6, 2.1, { wood: 0xe6e0d0, mat: 'salon/white', frame: PINE, fmat: 'furn/oak', glass: 0xffe8bc }) })
    on(b, room, 'X', 0, () => { wall(b, -Z, Z, H, [[-4.6, -3.1, 0, 2.1], [3.1, 4.6, 0, 2.1]]); for (const s of [-1, 1]) b.at(s * 3.85, 0, 0, () => { door(b, 1.5, 2.1, { wood: 0xe6e0d0, mat: 'salon/white', frame: PINE, fmat: 'furn/oak', glass: 0xf4e8c8 }); px.put(0, 2.26, 0.02, 0.66, 0.11, plate(s < 0 ? 'PANTRY' : 'GALLEY', '#f0ead8', '#33241a')) }) })
    for (const k of ['z', 'Z'] as const) on(b, room, k, 0, () => wall(b, -X, X, H))
    yield
    // ---- shell: riveted frames and portholes, brackets under the beams ----
    const rib = b.proto(() => { b.use('paint', W).box(-0.045, 0.045, 0.14, H, 0, 0.15, { skip: 'zyY' }); b.box(-0.085, 0.085, 0.14, H, 0.13, 0.15, { skip: 'yY', cut: 2 }); b.prism([[0.0, 0], [0, -0.42], [0.02, -0.42], [0.35, 0]].map(([x, y]) => [x, y + H - 0.17] as [number, number]), 0.02); if (t > 1) for (let i = 0; i < 12; i++) for (const s of [-0.063, 0.063]) if (t > 2) b.ball(s, 0.25 + i * 0.19, 0.151, 0.011, 4, 0.7); else b.tint(0xb0aca0).face([s - 0.009, 0.24 + i * 0.19, 0.152], [0.018, 0, 0], [0, 0.018, 0], 2) }), port = b.proto(() => P.porthole(b, 1.66, glass, 0.19))
    const D = 1.27
    for (const k of ['z', 'Z'] as const) for (let i = 0; i < 24; i++) { const x = -X + 0.6 + i * D; if (Math.abs(x) < 0.15) continue; if (t || i % 2) on(b, room, k, x, () => b.stamp(rib, 0, 0, 0)); if (i % 2) on(b, room, k, x + D / 2, () => b.stamp(port, 0, 0, 0)) }
    // Deck beams from side to side.
    b.use('paint', W)
    for (let i = 0; i < 24; i++) { const x = -X + 0.6 + i * D; if (!t && i % 2 === 0) continue; for (const [a, c] of x > S0 - 0.1 && x < S2 + 0.1 ? [[-Z, -SZ - 0.06], [SZ + 0.06, Z]] : [[-Z, Z]]) { b.box(x - 0.012, x + 0.012, H - 0.17, H, a, c, { skip: 'YzZ' }); b.box(x - 0.06, x + 0.06, H - 0.19, H - 0.17, a, c, { skip: 'zZ' }) } }
    for (const z of [-8.9, 8.9, -3.2, 3.2]) if (Math.abs(z) > 4) for (const x of [-10.3, -6.0, 6.0, 10.9]) { b.cyl(x, 0, z, 0.075, 0.075, H - 0.19, by(b, 7, 10, 14, 20), false); b.solid(x - 0.1, x + 0.1, 0, H, z - 0.1, z + 0.1) }
    // Pipes along the deckhead.
    for (const z of [-11.2, 11.2, -5.1, 5.1]) { b.use(z > 0 ? 'paint' : 'brass', z > 0 ? 0xe8e2d2 : 0xffffff).tube([[-X, H - 0.25, z], [X, H - 0.25, z]], 0.04, by(b, 4, 6, 8, 10)) }
    yield
    // ---- cross bulkhead with its two watertight doors ----
    const gaps: Gap[] = [-AISLE, AISLE].map(z => [z - DW, z + DW, 0, 2.05] as const)
    for (const s of [1, -1]) b.at(s * 0.05, 0, 0, () => wall(b, -Z, Z, H, gaps), s * HP)
    for (const [a, c] of [[-Z, -AISLE - DW], [-AISLE + DW, AISLE - DW], [AISLE + DW, Z]]) b.solid(-0.05, 0.05, 0, H, a, c)
    b.use('paint', 0xd8d2c2)
    for (const z of [-AISLE, AISLE]) {
      b.box(-0.09, 0.09, 2.05, 2.17, z - DW - 0.1, z + DW + 0.1); for (const s of [-1, 1]) b.box(-0.09, 0.09, 0, 2.05, z + s * (DW + 0.05) - 0.05, z + s * (DW + 0.05) + 0.05, { skip: 'yY' }); b.box(-0.07, 0.07, 0, 0.015, z - DW, z + DW, { skip: 'y' })
      // The sliding plate, run back along the bulkhead.
      const zc = z - Math.sign(z) * 1.98; b.box(0.06, 0.13, 0.05, 2.08, zc - 0.98, zc + 0.98, { skip: 'x' }); for (const y of [0.5, 1.05, 1.6]) b.box(0.13, 0.17, y - 0.03, y + 0.03, zc - 0.95, zc + 0.95, { skip: 'x', cut: 2 }); b.box(0.05, 0.19, 2.1, 2.16, Math.min(zc, z) - 1, Math.max(zc, z) + 1, { skip: 'x', cut: 2 }); b.solid(0.05, 0.18, 0, 2.1, zc - 0.98, zc + 0.98)
      if (t > 1) for (let i = 0; i < 9; i++) for (const y of [0.1, 2.02]) b.ball(0.132, y, zc - 0.9 + i * 0.225, 0.016, 5)
      b.use('paint', 0xd8d2c2)
    }
    b.use('brass'); for (const z of [-AISLE, AISLE]) b.box(0.131, 0.16, 1.0, 1.1, z - Math.sign(z) * 1.1 - 0.08, z - Math.sign(z) * 1.1 + 0.08, { skip: 'x', cut: 2 })
    yield
    // ---- uptake casings ----
    for (const [x0, x1, w] of CASE) {
      const m = (x0 + x1) / 2, h = (x1 - x0) / 2
      for (const s of [1, -1]) { b.at(m, 0, s * w, () => wall(b, -h, h, H), s > 0 ? 0 : PI); b.at(s > 0 ? x1 : x0, 0, 0, () => wall(b, -w, w, H), s * HP) }
      b.solid(x0, x1, 0, H, -w, w)
      // Louvres, pegs with coats, notices along the aisles.
      for (const s of [1, -1]) b.at(m, 0, s * w, () => {
        for (const u of h > 3 ? [-3.2, 3.2] : [-1.6]) { b.use('paint', 0xd8d2c0).box(u - 0.5, u + 0.5, 1.75, 2.3, 0, 0.03, { skip: 'z' }); b.tint(0x8f8a7c); for (let i = 0; i < by(b, 4, 7, 9, 9); i++) b.at(0, 1.8 + i * (t > 1 ? 0.052 : 0.08), 0.035, () => b.box(u - 0.45, u + 0.45, 0, 0.006, -0.01, 0.035, { cut: 2 }), 0, 0.6) }
        b.use('furn/oak', PINE).box(-1.6, 1.6, 1.68, 1.78, 0, 0.025, { skip: 'z' })
        const C = [0x3a3a40, 0x5a4a3a, 0x2f4038, 0x6a5a48, 0x483038]
        for (let i = 0; i < 12; i++) { const u = -1.5 + i * 0.27; b.use('brass').rod([u, 1.73, 0.02], [u, 1.755, 0.1], 0.008, 4); const q = hash(i * 3 + x0 + s); if (q > 0.45) continue; const len = 0.75 + 0.35 * hash(i + s), c = C[Math.floor(q * 10) % 5], n = by(b, 5, 8, 11, 16); b.use('matte', c).at(u, 1.74 - len, 0.1, () => b.lathe([[0.17, 0], [0.15, len * 0.45], [0.13, len * 0.8], [0.06, len * 0.94], [0.012, len]], n, 1, 0.5)); if (t && q < 0.3) b.tint(mul(c, 1.5)).at(u, 1.77, 0.11, () => b.lathe([[0.11, 0], [0.12, 0.012], [0.075, 0.02], [0.07, 0.08], [0.001, 0.1]], n)) }
      }, s > 0 ? 0 : PI)
    }
    const frame = (x: number, y: number, w: number, h: number) => { b.use('furn/oak'); mould(b, rect(x - w / 2 - 0.035, x + w / 2 + 0.035, y - h / 2 - 0.035, y + h / 2 + 0.035), [[0, 0, 0.6], [0.006, 0.025, 1.1], [0.032, 0.022, 1], [0.04, 0.005, 0.7]], PINE) }
    const card = notice([[38, 'R.M.S. TITANIC', '#8b2a1d'], [26, 'THIRD CLASS'], [18, '-'], [30, 'BREAKFAST'], [-24, 'Oatmeal Porridge & Milk'], [-24, 'Smoked Herrings'], [-24, 'Jacket Potatoes'], [-24, 'Ham & Eggs'], [-24, 'Fresh Bread & Butter'], [-24, 'Marmalade'], [-24, 'Tea · Coffee'], [18, '-'], [17, 'DINNER · TEA · SUPPER'], [17, 'AS ANNOUNCED']])
    b.at(-11.64, 0, 0, () => {
      const hang = (x: number, w: number, h: number, d: Parameters<Papers['put']>[5], y = 1.68) => { px.put(x, y, 0.012, w, h, d); frame(x, y, w, h) }
      hang(0.2, 0.62, 0.84, card)
      hang(1.25, 0.72, 0.96, poster('OLYMPIC · TITANIC', 'Southampton · Cherbourg · Queenstown · New York'))
      hang(-0.85, 0.72, 0.5, notice([[34, 'MEAL HOURS', '#1d3a5a'], [18, '-'], [26, 'Breakfast  8'], [26, 'Dinner  12'], [26, 'Tea  5'], [-22, 'in two sittings']]), 1.85); hang(-0.85, 0.72, 0.28, notice([[44, 'NO SMOKING', '#8b1d18'], [-28, 'in the dining saloon']]), 1.38)
      hang(-1.85, 0.7, 0.9, (a, w, h) => { a.fillStyle = '#b9cbc4'; a.fillRect(0, 0, w, h); a.strokeStyle = '#94aaa2'; a.lineWidth = 1; for (let i = 1; i < 8; i++) { a.beginPath(); a.moveTo(i * 50, 0); a.lineTo(i * 50, h); a.moveTo(0, i * 62); a.lineTo(w, i * 62); a.stroke() } a.fillStyle = '#d2bb84'; for (const l of [[0, 90, 90, 100, 120, 160, 80, 230, 40, 300, 0, 330], [300, 130, 326, 120, 340, 165, 312, 178], [400, 90, 356, 130, 366, 200, 332, 260, 340, 340, 400, 360]]) { a.beginPath(); for (let i = 0; i < l.length; i += 2) a.lineTo(l[i], l[i + 1]); a.fill() } a.strokeStyle = '#8b2a1d'; a.lineWidth = 4; for (const q of [215, 250]) { a.beginPath(); a.moveTo(308, 178); a.quadraticCurveTo(190, q, 62, 262); a.stroke() } a.fillStyle = '#33281e'; a.font = 'bold 27px Georgia'; a.fillText('NORTH ATLANTIC TRACKS', 200, 440, 360); a.font = 'italic 20px Georgia'; a.fillText('Winter and Summer Routes', 200, 474) })
    }, -HP)
    for (const s of [1, -1]) b.at(s * 0.05, 0, 0, () => { px.again(s > 0 ? 3 : 2, 0.35, 1.65, 0.014, 0.66, 0.88); frame(0.35, 1.65, 0.66, 0.88); px.put(-0.45, 1.75, 0.014, 0.56, 0.42, s > 0 ? notice([[30, 'NOTICE', '#8b1d18'], [-26, 'Passengers are requested'], [-26, 'to keep to their own'], [-26, 'part of the ship.']]) : notice([[30, 'DIVINE SERVICE'], [-26, 'will be held on Sunday'], [-26, 'in this saloon.']])); frame(-0.45, 1.75, 0.56, 0.42) }, s * HP)
    yield
    // ---- stairs to Scotland Road ----
    for (const s of [1, -1]) { b.at((S0 + S2) / 2, 0, s * SZ, () => wall(b, -(S2 - S0) / 2, (S2 - S0) / 2, TOP), s > 0 ? PI : 0); b.at((S0 + S2) / 2, 0, s * (SZ + 0.06), () => wall(b, -(S2 - S0) / 2, (S2 - S0) / 2, H), s > 0 ? 0 : PI); b.solid(S0, S2, 0, TOP, s * (SZ + 0.03) - 0.03, s * (SZ + 0.03) + 0.03); b.use('paint', W).box(S0 - 0.05, S0 + 0.06, 0, H, Math.min(s * SZ - s * 0.02, s * (SZ + 0.08)), Math.max(s * SZ - s * 0.02, s * (SZ + 0.08)), { skip: 'yY' }) }
    b.at(S0, 0, 0, () => { b.use('third/board', W).face([-SZ, H, 0], [2 * SZ, 0, 0], [0, TOP - H, 0]); clock(b, 0, H + 1.19, 0.2, 0x7c5238) }, HP)
    b.use('salon/white', W).face([S0, TOP, -SZ], [S2 - S0, 0, 0], [0, 0, 2 * SZ]); b.box(S0 - 0.06, S0 + 0.02, H - 0.2, H + 0.02, -SZ, SZ, { skip: 'zZ' })
    b.at(S2, H, 0, () => { wall(b, -SZ, SZ, TOP - H, [[-0.8, 0.8, 0, 2.1]]); door(b, 1.6, 2.1, { wood: 0xe6e0d0, mat: 'salon/white', frame: PINE, fmat: 'furn/oak', glass: 0xffe8bc }); px.put(0, 2.28, 0.02, 1.05, 0.13, plate('WORKING PASSAGE', '#f0ead8', '#33241a')) }, -HP); b.solid(S2 - 0.02, S2 + 0.04, 0, TOP, -SZ, SZ)
    for (let i = 0; i < N; i++) { const x = S0 + i * GO, y = (i + 1) * RISE, e = i === N - 1 ? S2 : x + GO; b.use('furn/oak', 0xb0906a).face([x, y - RISE, -SZ], [0, 0, 2 * SZ], [0, RISE, 0], 1.6); b.use('third/floor', 0xe0d0c0).face([x, y, SZ], [e - x, 0, 0], [0, 0, -2 * SZ], 1.6); b.use('brass', 0xd8c090).box(x - 0.012, x + 0.05, y - 0.02, y + 0.006, -SZ, SZ, { skip: 'yXzZ', cut: 2 }) }
    b.floor(S0, S1, -SZ, SZ, 0, H, 'x', 'wood'); b.floor(S1, S2, -SZ, SZ, H, H, 'x', 'wood')
    for (const z of [-SZ + 0.09, -1.05, 1.05, SZ - 0.09]) {
      const y = (x: number) => ((x - S0) / GO) * RISE + RISE, mid = Math.abs(z) < 2, n = by(b, 4, 6, 9, 12)
      b.use('furn/oak', 0x8a5c3c).tube([[S0 + 0.1, y(S0) + 0.88, z], [S1, H + 0.94, z], ...(mid ? [] : [[S2, H + 0.94, z] as const])], 0.03, n)
      if (!mid) { b.use('brass'); for (let i = 0; i < 5; i++) { const x = S0 + 0.4 + i * 0.85; b.rod([x, y(x) + 0.84, z], [x, y(x) + 0.8, Math.sign(z) * SZ], 0.01, 5) } continue }
      b.use('paint', 0xe8e2d2); for (let i = 0; i <= 14; i++) { const x = S0 + 0.12 + i * ((S1 - S0 - 0.16) / 14); b.rod([x, y(x) - 0.17, z], [x, y(x) + 0.87, z], i % 7 ? 0.011 : 0.028, i % 7 ? by(b, 3, 4, 5, 7) : n) } for (const q of [0.25, 0.55]) b.rod([S0 + 0.12, y(S0) + q, z], [S1, H + q + 0.08, z], 0.01, 4)
      b.solid(S0 + 0.1, S1, 0, TOP, z - 0.04, z + 0.04)
    }
    const fit = b.proto(() => P.bulb(b, 0, 0, 0, 0)), lamp = (x: number, y: number, z: number, k: number, r = 6) => { b.stamp(fit, x, y, z); b.lamp(x, y - 0.25, z, k, 0xffe8cc, r) }
    lamp(3.2, TOP, -1.5, 1.1); lamp(3.2, TOP, 1.5, 1.1); lamp(6.7, TOP, 0, 1.2); b.lamp(2.4, 2, 0, 0.9, 0xffe8cc, 4)
    yield
    // ---- tables ----
    const PITCH = 0.624, Z0 = 4.86, Z1 = 12.35, L = Z1 - Z0, ch = b.proto(() => chair(b)), cov = b.proto(() => cover(b)), leg = b.proto(() => { b.use('furn/oak', PINE).box(-0.28, 0.28, 0, 0.06, -0.04, 0.04, { cut: 2 }); b.box(-0.05, 0.05, 0.06, 0.7, -0.035, 0.035, { skip: 'yY', cut: 1 }); b.box(-0.3, 0.3, 0.66, 0.71, -0.035, 0.035, { skip: 'Y', cut: 2 }) })
    const set = b.proto(() => { const n = by(b, 5, 7, 9, 16); b.use('matte', 0xc98a4a).at(0, 0.05, 0, () => b.ball(0, 0, 0, 0.085, n, 0.62)); b.use('gloss', 0xf4f2ea).lathe([[0.11, 0], [0.14, 0.02]], n); b.use('gloss', 0xdde6ea).at(0, 0, 0.32, () => b.lathe([[0.075, 0], [0.08, 0.12], [0.045, 0.19], [0.05, 0.21], [0.001, 0.23]], n)); b.use('glass', 0xe0e8e0).at(0, 0, -0.26, () => b.lathe([[0.03, 0], [0.032, 0.08], [0.012, 0.11], [0.015, 0.14]], by(b, 4, 5, 6, 12))) })
    let odd = 0
    for (const x of ROWS) for (const s of [-1, 1]) {
      b.at(x, 0, (s * (Z0 + Z1)) / 2, () => {
        b.use('furn/oak', PINE).box(-0.4, 0.4, 0.71, 0.745, -L / 2, L / 2); b.use('hall/linen', 0xf4efe2).box(-0.385, 0.385, 0.745, 0.749, -L / 2 + 0.03, L / 2 - 0.03, { skip: 'y', cut: 1.5 })
        for (let i = 0; i < 4; i++) b.stamp(leg, 0, 0, -L / 2 + 0.4 + (i * (L - 0.8)) / 3); contact(b, 0, 0, 0.85, L / 2, 0.55, 0.007, 8)
        b.solid(-0.4, 0.4, 0, 0.76, -L / 2, L / 2); for (const e of [-1, 1]) b.solid(e * 0.6 - 0.16, e * 0.6 + 0.16, 0, 0.85, -L / 2 + 0.1, L / 2 - 0.1)
        for (let i = 0; i < 12; i++) for (const e of [1, -1]) { const u = (i - 5.5) * PITCH, q = hash(odd++ * 2.7), a = q > 0.8 ? (q - 0.9) * 5 : (q - 0.4) * 0.2; b.stamp(ch, -e * (0.6 + 0.07 * hash(odd)), 0, u + 0.03 * (q - 0.5), (e > 0 ? 0 : PI) + a); b.stamp(cov, -e * 0.375, 0.749, u, e > 0 ? 0 : PI) }
        for (const q of [-0.36, 0, 0.36]) b.stamp(set, 0, 0.749, q * L)
      })
      yield
    }
    // Loose chairs at the cross passage, a few pushed aside.
    for (const [x, z, r] of [[-8.45, -4.7, 0.5], [-7.75, -4.45, 2.2], [-8.2, -3.05, -1.2], [-5.75, -4.5, 1.1], [-14.5, -2.4, 0.2], [-14.5, -3.2, -0.3], [-14.55, 2.2, 0], [14.5, 0.8, PI], [14.5, 1.5, PI - 0.3]]) { b.stamp(ch, x, 0, z, r); contact(b, x, z, 0.24, 0.24, 0.6); b.solid(x - 0.2, x + 0.2, 0, 0.9, z - 0.2, z + 0.2) }
    // Dressers against the forward wall.
    for (const s of [-1, 1]) on(b, room, 'X', s * 1.55 - 0.9 * (s > 0 ? 0 : 0), () => { if (s > 0) return; P.shelves(b, 2.2, { h: 2, d: 0.34, rows: 5, tint: PINE, fill: P.FILL.crock(b) }) })
    // ---- lamps ----
    for (const x of [-13.8, -9.8, -5.9, -1.9, 1.9, 5.9, 9.8, 13.8]) for (const z of [-11.8, -8.2, -4.0, 4.0, 8.2, 11.8]) lamp(x + 0.1, H - 0.02, z, 1.15, 6.6)
    for (const x of [-13.5, -1.6, 1.0, 14.3]) lamp(x, H - 0.02, 0, 0.8, 5)
    px.done(0xd6d2c8)
    exit(b, ctx, 'third', -X, 0); exit(b, ctx, 'third', S2, 0, 5, H + 1.1, 'Zur Scotland Road')
    b.spot('third', -14.3, 0, 2.6, 0.34, -0.1)
    b.spot('third/Frühstückskarte', -13.0, 0, 0.35, 0.1, 0.02)
    b.spot('third/Stühle am Quergang', -8.9, 0, -3.5, -0.95, -0.24)
    b.spot('third/Treppe zur Scotland Road', 6.5, H, 0, PI, -0.3)
    b.spot('third/Achterer Speisesaal', -13.9, 0, 3.84, 0.3, -0.12)
    yield* settle(b, room, (x, y, z, ny) => (x > S0 && x < S2 && Math.abs(z) < SZ + 0.02 && y > 0.1 ? 0.95 : y > H - 0.2 && ny > -0.8 ? 0.9 : 1) * (y < 0.7 && Math.abs(z) > 4.9 && Math.abs(z) < 12.3 && ROWS.some(r => Math.abs(x - r) < 0.45) ? 0.75 : 1))
  },
})
