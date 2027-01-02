/** Library of the second class on C deck: sycamore, mahogany, silk at large windows. */
import { material, type Builder } from '../../core/kit.ts'
import { bergere, bouquet, contact, crest, frameProf, hash, mould, mul, palm, panel, rect, roundTable, tableLamp, type Prof } from '../../world/furniture.ts'
import { exit, station, type Plan } from '../room.ts'
import { base, BEAD, by, clock, CORNICE, curtain, daylight, door, fitting, HP, line, MAHOGANY, on, Papers, PI, settle, wainscot } from '../salon.ts'

/** Figured sycamore, silvery with a ripple across the grain. */
material('library/sycamore', { meters: 1.5, bump: 0.25, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float w=fbm(p*vec2(3.,2.),vec2(3.,2.)), g=fbm(vec2(p.x*36.+w*3.,p.y*2.),vec2(36.,2.)), q=.5+.5*sin((p.y*34.+w*3.+sin(p.x*12.566)*.7)*6.2832);
  float fig=smoothstep(.3,.75,vn(vec2(p.x*9.,p.y*3.),vec2(9.,3.)));
  c=mix(vec3(.60,.49,.345),vec3(.80,.70,.54),g*.7+.3*w); c*=1.-.13*q*fig; c*=.9+.16*w; h=g*.0015; r=.26+.14*g; m=0.; }` })
/** Wilton in moss green with a small trellis. */
material('library/carpet', { meters: 0.9, bump: 0.4, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p-.5, k=fract(p+.5)-.5, a=abs(q); float n=fbm(p*42.,vec2(42.)), w=.02*sin((a.x-a.y)*50.27), d=abs(a.x+a.y-.5+w), l=min(length(q),length(k)), t=l==length(q)?atan(q.y,q.x):atan(k.y,k.x), f=l-.085-.03*cos(t*6.);
  c=vec3(.085,.125,.072); c=mix(c,vec3(.33,.27,.14),1.-smoothstep(.006,.014,d)); c=mix(c,vec3(.34,.13,.09),1.-smoothstep(0.,.012,f)); c=mix(c,vec3(.50,.40,.22),1.-smoothstep(0.,.012,l-.035)); c=mix(c,vec3(.14,.19,.11),(1.-smoothstep(.0,.01,abs(f-.045)-.006)));
  c*=.72+.5*n; h=n*.003; r=.95; m=0.; }` })

const X = 6.1, Z = 8.84, H = 2.74, size: Plan['size'] = [-X, X, H, -Z, Z]
const SYC = 0xffffff, PALE = 0xfff6e4, MAH = MAHOGANY, SILK = 0x86a585, CLOTH = [0x5d7a5a, 0x8a4a40, 0x6a5a78], WP = (2 * X) / 4
const wx = (i: number) => -X + (i + 0.5) * WP
const WW = 1.5, WY = 0.92, WH = 1.34

/** Free-standing Ionic column. */
function column(b: Builder) {
  const t = b.q.tier, n = by(b, 8, 14, 20, 28)
  b.use('furn/oak', MAH).block(0, 0, 0, 0.36, 0.1, 0.36, { skip: 'y' })
  b.use('salon/white', PALE).lathe([[0.17, 0.1], [0.175, 0.14], [0.14, 0.18], [0.145, 0.22], [0.118, 0.25], [0.118, 0.9], [0.126, 0.92], [0.114, 0.95], [0.1, H - 0.5], [0.112, H - 0.47]], n)
  if (t > 1) for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; b.tint(mul(PALE, 0.72)).at(Math.cos(a) * 0.109, 0, Math.sin(a) * 0.109, () => b.box(-0.006, 0.0015, 0.98, H - 0.54, -0.009, 0.009, { skip: 'xyYzZ', cut: 1 }), -a) }
  b.tint(PALE).block(0, H - 0.47, 0, 0.2, 0.05, 0.2)
  for (const s of [1, -1]) for (const k of [1, -1]) b.at(k * 0.105, H - 0.43, s * 0.06, () => b.at(0, 0, 0, () => b.lathe([[0.001, 0.056], [0.03, 0.056], [0.034, 0.042], [0.05, 0.05], [0.056, 0.03], [0.05, 0]], by(b, 7, 10, 14, 18)), 0, s * HP))
  b.block(0, H - 0.4, 0, 0.27, 0.05, 0.27); b.block(0, H - 0.35, 0, 0.3, 0.11, 0.3, { skip: 'Y' })
  b.use('furn/gilt').at(0, H - 0.5, 0, () => b.lathe([[0.1, 0], [0.114, 0.012], [0.1, 0.025]], n))
  contact(b, 0, 0, 0.22, 0.22, 0.9)
}
/** Large window of one bay with silk, seen from the room. */
function windowBay(b: Builder) {
  const w = WP, t = b.q.tier
  wainscot(b, -w / 2, w / 2, H, { mat: 'library/sycamore', tint: SYC, lowMat: 'furn/oak', low: MAH, pitch: 0.95, gaps: [[-WW / 2, WW / 2, WY, WY + WH]], rail: 0.82, cornice: false })
  b.use('library/sycamore'); for (const s of [-0.5, 0.5]) mould(b, rect(s * 0.74 - 0.3, s * 0.74 + 0.3, 0.24, 0.72), frameProf(b, 0.04, 0.016), PALE)
  // Deep reveal, sashes, sill and pelmet.
  b.use('salon/white'); mould(b, rect(-WW / 2, WW / 2, WY, WY + WH), [[0, 0.02, 1], [0, -0.16, 0.8]], PALE)
  for (const k of [-1, 1]) { const x = k * WW / 4; mould(b, rect(x - WW / 4 + 0.01, x + WW / 4 - 0.01, WY + 0.01, WY + WH - 0.01), [[0, -0.16, 0.7], [0, -0.1, 1], [0.05, -0.1, 1], [0.05, -0.14, 0.8]], PALE); if (t) for (const y of [0.45, 0.9]) b.tint(PALE).box(x - WW / 4 + 0.05, x + WW / 4 - 0.05, WY + y - 0.011, WY + y + 0.011, -0.13, -0.108, { skip: 'zxX', cut: 2 }) }
  b.use('furn/oak', MAH).box(-WW / 2 - 0.13, WW / 2 + 0.13, WY - 0.05, WY, -0.1, 0.1, { skip: 'z' })
  b.use('library/sycamore'); mould(b, rect(-WW / 2 - 0.09, WW / 2 + 0.09, WY, WY + WH + 0.09), frameProf(b, 0.085, 0.035), SYC)
  for (const s of [-1, 1]) curtain(b, s * (WW / 2 + 0.16), s * 0.12, WY - 0.72, WY + WH + 0.06, 0.11, SILK, 0.46)
  // Scalloped silk valance under a carved box.
  const n = by(b, 9, 25, 37, 61), sw = 5, row = (f: number) => Array.from({ length: n }, (_, i): [number, number, number] => { const u = i / (n - 1), k = Math.abs(Math.sin(u * sw * PI)); return [(u - 0.5) * (WW + 0.36), WY + WH + 0.1 - f * (0.12 + 0.13 * k), 0.17 + 0.02 * Math.cos(u * sw * 2 * PI) * f] })
  b.use('furn/damask', mul(SILK, 1.12)).sheet([row(1), row(0.5), row(0)])
  if (t) b.use('furn/gilt').tube(row(1).map(p => [p[0], p[1], p[2] + 0.006] as const), 0.009, 3)
  b.use('library/sycamore', SYC).box(-WW / 2 - 0.22, WW / 2 + 0.22, WY + WH + 0.07, WY + WH + 0.2, 0, 0.2, { skip: 'z' }); b.use('furn/gilt').box(-WW / 2 - 0.225, WW / 2 + 0.225, WY + WH + 0.075, WY + WH + 0.088, 0, 0.206, { skip: 'z', cut: 2 })
}
const HUES = [0x5a2420, 0x27402f, 0x20314e, 0x6e5228, 0x40241c, 0x7c6a4a, 0x6c2330]
/** Breakfront bookcase of seven bays, bowed towards the room; back at z = 0. */
function bookcase(b: Builder) {
  const t = b.q.tier, w = 0.64
  for (let i = -3; i <= 3; i++) {
    const d = i === 0 ? 0.16 : Math.abs(i) === 3 ? 0.1 : 0, z = 0.34 + d
    b.at(i * w, 0, 0, () => {
      b.use('furn/oak', MAH).box(-w / 2, w / 2, 0, 0.64, 0, z + 0.14, { skip: 'yz' }); b.box(-w / 2 - 0.01, w / 2 + 0.01, 0.64, 0.69, 0, z + 0.17, { skip: 'z' })
      b.at(0, 0, z + 0.14, () => { panel(b, -w / 2 + 0.06, w / 2 - 0.06, 0.14, 0.58, MAH, 0.05, 0.02); b.use('furn/gilt').ball(0.19, 0.36, 0.02, 0.014, 6); b.use('furn/oak') })
      b.use('furn/oak', mul(MAH, 0.6)).face([-w / 2, 0.69, 0.05], [w, 0, 0], [0, 1.62, 0]); b.tint(MAH)
      for (const s of [-1, 1]) b.box(s * (w / 2 - 0.015) - 0.018, s * (w / 2 - 0.015) + 0.018, 0.69, 2.31, 0.05, z, { skip: 'zyY', turn: true })
      b.box(-w / 2 - 0.02, w / 2 + 0.02, 2.31, 2.4, 0, z + 0.05, { skip: 'z' }); b.box(-w / 2 - 0.04, w / 2 + 0.04, 2.4, 2.45, 0, z + 0.09, { skip: 'z' })
      for (let j = 0; j < 6; j++) {
        const y = 0.69 + j * 0.27
        if (j) b.use('furn/oak', MAH).box(-w / 2, w / 2, y - 0.012, y, 0.05, z - 0.02, { skip: 'zxX', cut: 1 })
        b.use('matte')
        let x = -w / 2 + 0.04, k = 0
        while (x < w / 2 - 0.065) {
          const a = hash(i * 31 + j * 17 + k * 3), q = (t ? 0.022 : 0.045) + 0.026 * a, h = 0.15 + 0.08 * hash(i * 7 + j * 5 + k), c = mul(HUES[Math.floor(hash(i + j * 9 + (k >> 2)) * 7)], 0.8 + 0.5 * a)
          b.tint(c).box(x, x + q - 0.002, y, y + h, z - 0.17, z - 0.04 - 0.015 * a, { skip: t > 1 ? 'yz' : 'yzxX', cut: 2 })
          if (t > 1) { b.tint(0xc9a050); for (const f of t > 2 ? [0.14, 0.72, 0.88] : [0.8]) b.face([x, y + h * f, z - 0.039 - 0.015 * a], [q - 0.002, 0, 0], [0, 0.006, 0], 2) }
          x += q; k++
        }
      }
      // Glazed door with thin bars.
      b.use('furn/oak'); mould(b, rect(-w / 2 + 0.03, w / 2 - 0.03, 0.71, 2.29), [[0, z, 0.7], [0.005, z + 0.018, 1.1], [0.035, z + 0.016, 1], [0.04, z, 0.7]], MAH)
      b.tint(MAH); if (t) { b.box(-0.009, 0.009, 0.74, 2.26, z, z + 0.012, { skip: 'zyY', cut: 2 }); for (let j = 1; j < 4; j++) b.box(-w / 2 + 0.06, w / 2 - 0.06, 0.71 + j * 0.395 - 0.008, 0.71 + j * 0.395 + 0.008, z, z + 0.012, { skip: 'zxX', cut: 2 }) }
      if (t > 1) b.use('glass', 0xdfeae6).face([-w / 2 + 0.06, 0.74, z + 0.005], [w - 0.12, 0, 0], [0, 1.52, 0], 3)
    })
  }
  // Pediment over the middle.
  b.at(0, 2.45, 0.4, () => { b.use('furn/oak', MAH).prism([[-0.98, 0], [0.98, 0], [0.98, 0.05], [0, 0.26], [-0.98, 0.05]], 0.12); b.use('furn/gilt').at(0, 0.09, 0.125, () => crest(b, t > 1), 0, 0, 0, 0.62) })
  b.solid(-3.5 * w, 3.5 * w, 0, 2.3, 0, 0.66); contact(b, 0, 0.3, 3.55 * w, 0.42, 0.95, 0.007, 8)
}
/** Console table with a tall glass. */
function console_(b: Builder) {
  const t = b.q.tier
  b.use('furn/marble', 0xf0e2d4).box(-0.62, 0.62, 0.8, 0.84, 0, 0.42, { skip: 'z' })
  b.use('furn/oak', MAH).box(-0.58, 0.58, 0.68, 0.8, 0, 0.38, { skip: 'zY' })
  b.at(0, 0.74, 0.381, () => { b.use('furn/gilt'); crest(b, t > 1) })
  b.use('furn/oak', MAH); for (const s of [-1, 1]) b.tube([[s * 0.52, 0.7, 0.33], [s * 0.57, 0.52, 0.37], [s * 0.5, 0.22, 0.28], [s * 0.52, 0.03, 0.34]], u => 0.04 - 0.02 * Math.sin(u * 2.6), by(b, 4, 6, 8, 10))
  b.box(-0.5, 0.5, 0.05, 0.1, 0.05, 0.34)
  b.use('furn/gilt'); mould(b, rect(-0.68, 0.68, 0.98, 2.36), [[0, 0, 0.6], [0.015, 0.05, 1.1], [0.05, 0.03, 0.85], [0.07, 0.035, 1.05], [0.09, 0.004, 0.7]], 0xffffff)
  b.use('hall/mirror', b.q.tier ? 0xffffff : 0x4a4e50).face([-0.6, 1.06, 0.006], [1.2, 0, 0], [0, 1.22, 0], 3)
  b.at(0, 2.36, 0.03, () => { b.use('furn/gilt'); crest(b) })
  b.at(0, 0, 0.2, () => bouquet(b, 0.96, [0xf2dfc8, 0xd98a94, 0xb84a58, 0xf6ead8], 1.15, 5, t > 1)); b.use('gloss', 0x35568a).at(0, 0.84, 0.2, () => b.lathe([[0.045, 0], [0.075, 0.05], [0.06, 0.1], [0.04, 0.13], [0.05, 0.15]], by(b, 7, 12, 18, 24)))
  for (const s of [-1, 1]) b.at(s * 0.42, 0, 0.2, () => tableLamp(b, 0.84, 0xffd0a0, 0.85))
  b.solid(-0.62, 0.62, 0, 0.9, 0, 0.42); contact(b, 0, 0.2, 0.62, 0.3, 0.85)
}
/** Writing table under a window, chair side at -z. */
function bureau(b: Builder, seed: number) {
  b.use('furn/oak', MAH).box(-0.72, 0.72, 0.7, 0.755, -0.3, 0.3); b.box(-0.68, 0.68, 0.58, 0.7, -0.27, 0.27, { skip: 'yY' })
  for (const x of [-0.64, 0.64]) for (const z of [-0.23, 0.23]) b.at(x, 0, z, () => b.lathe([[0.016, 0], [0.024, 0.06], [0.02, 0.12], [0.032, 0.5], [0.03, 0.6]], by(b, 4, 6, 9, 12)))
  b.use('dining/leather', 0x2c5a44).box(-0.5, 0.5, 0.755, 0.758, -0.24, 0.16, { skip: 'y' })
  b.use('furn/oak', MAH).box(-0.5, 0.5, 0.755, 0.93, 0.17, 0.29, { skip: 'y', cut: 1 }); b.use('furn/gilt').box(-0.5, 0.5, 0.925, 0.935, 0.165, 0.295, { skip: 'y', cut: 2 })
  b.use('matte', 0xf4ecd6); for (let i = 0; i < 3; i++) b.at(-0.18 + i * 0.19, 0.76 + i * 0.002, -0.08, () => b.face([-0.08, 0, 0.1], [0.16, 0, 0], [0, 0, -0.2], 2), (hash(seed + i) - 0.5) * 0.8)
  b.use('gloss', 0x1a2030).at(0.34, 0.758, -0.03, () => b.lathe([[0.035, 0], [0.035, 0.025], [0.015, 0.045], [0.001, 0.04]], by(b, 6, 9, 12, 16)))
  b.at(-0.58, 0, 0.16, () => tableLamp(b, 0.755, 0xa8cf9a, 0.9)); b.solid(-0.72, 0.72, 0, 0.8, -0.3, 0.3); contact(b, 0, 0, 0.78, 0.38, 0.7)
}
/** Standing desk with an open atlas, reader at -z. */
function lectern(b: Builder) {
  const t = b.q.tier
  b.use('furn/oak', MAH).box(-0.42, 0.42, 0, 0.09, -0.27, 0.27, { skip: 'y' }); b.box(-0.3, 0.3, 0.09, 0.92, -0.17, 0.17, { skip: 'yY', turn: true })
  for (const r of [0, PI]) b.at(0, 0, 0, () => b.at(0, 0, 0.17, () => { b.use('furn/oak'); panel(b, -0.25, 0.25, 0.2, 0.84, MAH, 0.05, 0.02); b.use('furn/gilt').at(0, 0.52, 0.006, () => crest(b, false), 0, 0, 0, 0.6) }), r)
  b.use('furn/oak', MAH)
  b.at(0, 1.02, 0, () => {
    b.box(-0.5, 0.5, -0.04, 0, -0.33, 0.33); b.box(-0.5, 0.5, 0, 0.035, -0.33, -0.3, { skip: 'y' })
    b.use('dining/leather', 0x5a2420).box(-0.43, 0.43, 0, 0.016, -0.28, 0.28, { skip: 'y', cut: 1 })
    const n = by(b, 3, 6, 9, 12)
    for (const s of [-1, 1]) {
      const leaf = (k: number, e: number) => Array.from({ length: n + 1 }, (_, i): [number, number, number] => { const u = i / n; return [s * (0.005 + u * 0.4), 0.02 + 0.035 * Math.sin(Math.min(1, u * 2.2) * 1.6) * (1 - u * 0.75) + e, k * 0.265] })
      b.use('matte', 0xf6edd6).sheet([leaf(1, 0), leaf(-1, 0)], s < 0)
      // Plates of the atlas: seas, coasts and lines of text.
      b.tint(s < 0 ? 0xa9c4c0 : 0xd8c9a0).sheet([leaf(0.72, 0.0015), leaf(-0.72, 0.0015)].map(r => r.slice(1, n).map(p => [p[0] * 0.98, p[1], p[2]] as [number, number, number])), s < 0)
      if (t) { b.tint(0xb08a50); for (let i = 0; i < 5; i++) b.at(s * (0.12 + 0.2 * hash(i + s)), 0.05 - 0.02 * hash(i), -0.14 + i * 0.06, () => b.disc(0, 0, 0, 0.025 + 0.03 * hash(i * 3), 7, true, 1.4, 0.8), hash(i) * 3) }
    }
  }, 0, -0.3)
  b.solid(-0.5, 0.5, 0, 1.2, -0.33, 0.33); contact(b, 0, 0, 0.5, 0.36, 0.95)
}

export default station('library', {
  size, mood: 'salon', view: true,
  people: [
    { kind: 'gentleman', x: -3.05 + 0.92, y: 0, z: 5.35, yaw: PI, pose: 'sit', seat: 0.44, seed: 331, dress: 'day' },
    { kind: 'lady', x: 3.05, y: 0, z: -5.35 + 0.92, yaw: -HP, pose: 'sit', seat: 0.44, seed: 332, dress: 'day' },
    { kind: 'steward', x: -1, y: 0, z: -2.35, yaw: HP, pose: 'walk', path: [[-1.2, -2.6], [-1.2, 2.6]], speed: 0.8, seed: 333 },
    { kind: 'lady', x: wx(3), y: 0, z: Z - 1.25, yaw: HP, pose: 'sit', seat: 0.48, seed: 334, dress: 'day' },
    { kind: 'gentleman', x: 4.55, y: 0, z: 1.2, yaw: 0, pose: 'stand', seed: 335, dress: 'day' },
  ],
  *build(b, ctx) {
    const t = b.q.tier, px = new Papers(b, 2, 1)
    b.cutDefault = by(b, 2, 1.3, 0.9, 0.65)
    base(b, size, 'library/carpet', 0xffffff, 'carpet', 'salon/white', PALE)
    const wood = { mat: 'library/sycamore', tint: SYC, lowMat: 'furn/oak', low: MAH, rail: 0.82, pitch: 1.1, field: PALE }
    on(b, size, 'x', 0, () => { wainscot(b, -Z, Z, H, { ...wood, gaps: [[-0.72, 0.72, 0, 2.12]] }); door(b, 1.44, 2.12, { wood: MAH, glass: 0xf4e6c8 }) })
    on(b, size, 'X', 0, () => wainscot(b, -Z, Z, H, wood))
    yield
    const bay = b.proto(() => windowBay(b))
    for (let i = 0; i < 4; i++) { on(b, size, 'z', wx(i), () => b.stamp(bay, 0, 0, 0)); on(b, size, 'Z', wx(i), () => b.stamp(bay, 0, 0, 0)) }
    for (const k of ['z', 'Z'] as const) on(b, size, k, 0, () => { b.use('library/sycamore'); line(b, -X, X, H - 0.15, CORNICE, SYC) })
    yield
    // ---- sheltered promenade outside ----
    for (const s of [1, -1]) {
      const z0 = s * (Z + 0.2), z1 = s * (Z + 3.3), lo = Math.min(z0, z1), hi = Math.max(z0, z1)
      b.use('hall/boards', 0xe8dcc8).face([-X - 2, -0.03, hi], [2 * X + 4, 0, 0], [0, 0, lo - hi], 2); b.use('salon/white', 0xffffff).face([-X - 2, H, lo], [2 * X + 4, 0, 0], [0, 0, hi - lo], 2)
      b.box(-X - 2, X + 2, -0.03, 1.02, Math.min(z1, z1 + s * 0.08), Math.max(z1, z1 + s * 0.08), { cut: 2 }); b.use('furn/oak', 0xa88860).box(-X - 2, X + 2, 1.02, 1.08, z1 - 0.09, z1 + 0.09, { cut: 2 })
      b.use('salon/white'); for (let i = 0; i < 7; i++) b.box(-X + i * 2.033 - 0.05, -X + i * 2.033 + 0.05, 1.08, H, z1 - 0.05, z1 + 0.05, { skip: 'yY', cut: 2 })
      for (const x of [-X - 2, X + 2]) b.box(x - 0.03, x + 0.03, 0, H, lo, hi, { cut: 2 })
      for (let i = 0; i < 4; i++) { daylight(b, ctx, wx(i), 1.7, s * (Z + 1.7), 2, 4.5); daylight(b, ctx, wx(i), 1.55, s * (Z - 0.6), 0.55, 3.6) }
      for (const x of [-7.2, 7.2]) daylight(b, ctx, x, 1.7, s * (Z + 1.7), 1.6, 4)
      if (ctx.sky.time === 'night') for (const x of [-4, 0, 4]) b.lamp(x, 2.5, s * (Z + 1.7), 0.8, 0xffd8a0, 4.5)
    }
    // ---- ceiling: beams over columns, lamps ----
    b.use('salon/white', PALE)
    for (const z of [-3.36, 3.36]) { b.box(-X, X, H - 0.24, H, z - 0.12, z + 0.12, { skip: 'YxX' }); for (const s of [1, -1]) b.at(0, H - 0.24, z + s * 0.12, () => { b.use('salon/white'); line(b, -X, X, 0.14, CORNICE.map(([o, q, k]) => [o * 0.6, q * 0.6, k]) as unknown as Prof, PALE) }, s > 0 ? 0 : PI) }
    for (let i = -3; i <= 3; i++) if (i % 2 || t) b.box(i * 1.74 - 0.05, i * 1.74 + 0.05, H - 0.09, H, -Z, Z, { skip: 'YzZ' })
    const col = b.proto(() => column(b))
    for (const z of [-3.36, 3.36]) for (const x of [-5.5, -1.85, 1.85, 5.5]) { b.stamp(col, x, 0, z); b.solid(x - 0.16, x + 0.16, 0, H, z - 0.16, z + 0.16) }
    for (const x of [-4.35, -0.87, 2.61, 4.35]) for (const z of [-6.6, -4.9, -1.6, 1.6, 4.9, 6.6]) fitting(b, x, H - 0.01, z, 0.115, 0.95, 0xffe6cc, 5.5)
    yield
    // ---- furniture ----
    on(b, size, 'X', 0, () => bookcase(b)); b.lamp(4.2, 2.3, 0, 1.1, 0xffe6cc, 4)
    yield
    on(b, size, 'x', 2.55, () => console_(b), 0.03); b.lamp(-5.5, 1.35, 2.15, 0.5, 0xffc890, 2.4); b.lamp(-5.5, 1.35, 2.95, 0.5, 0xffc890, 2.4)
    on(b, size, 'x', -2.55, () => {
      // Track chart of the line in a mahogany frame over a settee.
      b.use('furn/oak'); mould(b, rect(-0.95, 0.95, 1.12, 2.3), [[0, 0, 0.6], [0.01, 0.04, 1.1], [0.05, 0.03, 0.9], [0.06, 0.006, 0.7]], MAH); b.use('furn/gilt'); mould(b, rect(-0.89, 0.89, 1.18, 2.24), BEAD, 0xffffff)
      px.put(0, 1.71, 0.012, 1.76, 1.04, (a, w, h) => {
        const g = a.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fb7c4'); g.addColorStop(0.55, '#d8c9a8'); g.addColorStop(0.56, '#4f7178'); g.addColorStop(1, '#27424a'); a.fillStyle = g; a.fillRect(0, 0, w, h)
        a.fillStyle = 'rgba(250,240,220,.35)'; for (let i = 0; i < 26; i++) { a.beginPath(); a.ellipse(hash(i) * w, h * 0.38 * hash(i + 9), 30 + 50 * hash(i + 4), 5 + 9 * hash(i + 2), 0, 0, 7); a.fill() }
        a.fillStyle = '#3a2c22'; a.beginPath(); a.moveTo(120, h * 0.58); a.quadraticCurveTo(200, h * 0.64, 292, h * 0.55); a.lineTo(276, h * 0.66); a.lineTo(140, h * 0.66); a.fill()
        for (const [x, k] of [[158, 0.9], [204, 1], [246, 0.8]]) { a.fillRect(x - 1.5, h * (0.6 - 0.44 * k), 3, h * 0.44 * k); a.fillStyle = '#e9dcc0'; for (let j = 0; j < 4; j++) { const q = h * (0.54 - j * 0.1 * k), s = 21 * k * (1 - j * 0.17); a.beginPath(); a.moveTo(x - s, q); a.quadraticCurveTo(x + 6, q - h * 0.045, x - s * 0.8, q - h * 0.085 * k); a.lineTo(x + s * 0.8, q - h * 0.085 * k); a.quadraticCurveTo(x + 10, q - h * 0.04, x + s, q); a.fill() } a.fillStyle = '#3a2c22' }
        a.strokeStyle = 'rgba(220,232,226,.4)'; for (let i = 0; i < 60; i++) { const y = h * (0.6 + 0.4 * hash(i)), x = hash(i + 40) * w; a.beginPath(); a.moveTo(x, y); a.lineTo(x + 12 + 30 * hash(i + 3), y); a.stroke() }
      })
    })
    b.at(-5.62, 0, -2.55, () => { bergere(b, 1.5, CLOTH[0], MAH, false); b.solid(-0.38, 0.36, 0, 0.95, -0.85, 0.85) })
    on(b, size, 'x', 0, () => clock(b, 0, 2.38, 0.11, MAH), 0.05)
    // Long reading table in the middle.
    b.at(1.5, 0, 0, () => {
      b.use('furn/oak', MAH).box(-0.5, 0.5, 0.71, 0.765, -1.15, 1.15); b.box(-0.44, 0.44, 0.6, 0.71, -1.08, 1.08, { skip: 'yY' }); b.use('dining/leather', 0x6a2c26).box(-0.4, 0.4, 0.765, 0.768, -1.04, 1.04, { skip: 'y' })
      b.use('furn/oak', MAH); for (const x of [-0.38, 0.38]) for (const z of [-1, 1]) b.at(x, 0, z, () => b.lathe([[0.035, 0], [0.045, 0.05], [0.025, 0.1], [0.055, 0.3], [0.03, 0.42], [0.045, 0.6]], by(b, 5, 8, 12, 16)))
      b.box(-0.06, 0.06, 0.1, 0.16, -1, 1); for (const s of [-0.62, 0.62]) b.at(0, 0, s, () => tableLamp(b, 0.768, 0xffcf98, 1.1))
      const C = [0x8a2f28, 0x2d5b7a, 0xd6c69c, 0x46663f, 0xb88a32]
      for (let i = 0; i < by(b, 6, 9, 12, 14); i++) b.at((i % 2 ? 1 : -1) * (0.22 + 0.06 * hash(i)), 0.769 + 0.008 * (i % 3), -0.95 + i * 0.148, () => { b.use('matte', C[i % 5]).box(-0.1, 0.1, 0, 0.012, -0.14, 0.14, { skip: 'y', cut: 2 }); b.tint(0xf2e8d0).face([-0.075, 0.0125, 0.03], [0.15, 0, 0], [0, 0, -0.12], 2) }, (hash(i * 3) - 0.5) * 0.9)
      b.at(0, 0, 0, () => bouquet(b, 0.84, [0xf0e0c8, 0xd8b060, 0xc86a50], 1, 2, t > 1)); b.use('furn/silver').at(0, 0.768, 0, () => b.lathe([[0.04, 0], [0.02, 0.02], [0.06, 0.07], [0.05, 0.1]], by(b, 7, 10, 16, 20)))
      b.solid(-0.5, 0.5, 0, 0.8, -1.15, 1.15); contact(b, 0, 0, 0.56, 1.22, 0.9)
    }); for (const z of [-0.62, 0.62]) b.lamp(1.5, 1.25, z, 0.75, 0xffc890, 3)
    yield
    const chairs = CLOTH.map(c => b.proto(() => bergere(b, 0.56, c, MAH, false))), tb = b.proto(() => roundTable(b, 0.44, 0.7)), lp = b.proto(() => tableLamp(b, 0.702, 0xffc890, 1))
    const cup = b.proto(() => { const n = by(b, 6, 9, 13, 18); b.use('gloss', 0xf6f2e6).lathe([[0.03, 0], [0.075, 0.012], [0.03, 0.008], [0.025, 0.012], [0.042, 0.05], [0.038, 0.05], [0.001, 0.045]], n) })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * 3.05, z = sz * 5.35, c = chairs[sx * sz > 0 ? 0 : 1]
      b.stamp(tb, x, 0, z); b.stamp(lp, x, 0, z); b.lamp(x, 1.15, z, 0.7, 0xffc488, 3); b.solid(x - 0.34, x + 0.34, 0, 0.75, z - 0.34, z + 0.34)
      for (let i = 0; i < 4; i++) { const a = i * HP, px_ = x + Math.cos(a) * 0.95, pz = z + Math.sin(a) * 0.95, off = (hash(i + x + z) - 0.5) * 0.3; b.stamp(c, px_, 0, pz, -(a + PI) + off); b.solid(px_ - 0.32, px_ + 0.32, 0, 0.95, pz - 0.32, pz + 0.32) }
      for (const a of [0.9, 2.5, 4.4]) b.stamp(cup, x + Math.cos(a + x) * 0.28, 0.702, z + Math.sin(a + x) * 0.28)
    }
    yield
    const desks: [number, number][] = [[0, 1], [1, 1], [2, 1], [3, 1], [0, -1], [2, -1], [3, -1]]
    const side = chairs[2]
    for (const [i, s] of desks) { const x = wx(i); b.at(x, 0, s * (Z - 0.55), () => bureau(b, i + s), s > 0 ? 0 : PI); b.lamp(x - s * 0.58, 1.15, s * (Z - 0.75), 0.5, 0xffd098, 2.4); b.stamp(side, x, 0, s * (Z - 1.3), s > 0 ? -HP : HP); b.solid(x - 0.3, x + 0.3, 0, 0.9, s * (Z - 1.3) - 0.3, s * (Z - 1.3) + 0.3) }
    b.at(wx(1), 0, -(Z - 0.95), () => lectern(b), PI)
    for (const [x, z] of [[-5.6, -4.3], [-5.6, 4.3], [5.55, -4.2], [5.55, 4.2], [5.5, -2.75], [5.5, 2.75]] as const) { b.at(x, 0, z, () => palm(b, 1.25, x + z)); b.solid(x - 0.22, x + 0.22, 0, 1.2, z - 0.22, z + 0.22) }
    px.done()
    exit(b, ctx, 'library', -X, 0)
    b.spot('library', -5.1, 0, 0.0, 0, -0.06)
    b.spot('library/Lesepult', wx(1), 0, -(Z - 2.15), -HP, -0.28)
    b.spot('library/Bücherschrank', 3.6, 0, 0.0, 0, -0.06)
    b.spot('library/Konsolspiegel', -3.9, 0, 2.55, PI, -0.05)
    yield* settle(b, size, (_x, y, z) => (Math.abs(z) > Z + 0.05 ? 0.9 : y > H - 0.25 && Math.abs(Math.abs(z) - 3.36) < 0.25 ? 0.9 : 1))
  },
})
