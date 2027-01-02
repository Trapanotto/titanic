/** Squash racquet court on G deck, two decks high, with the spectators' gallery at the height of F deck. */
import { material, type Builder } from '../../core/kit.ts'
import { Faces } from '../../world/bridgeKit.ts'
import { finish } from '../../world/furniture.ts'
import '../mats.ts'
import * as P from '../props.ts'
import { exit, station } from '../room.ts'

const PI = Math.PI, HP = PI / 2
/** Playing surface in room coordinates; the front wall stands on the side towards the bow. */
export const COURT = { x0: -4.55, x1: 4.55, z0: -3.05, z1: 3.05, wall: 'X' as const }
/** Heights of the lines on the front wall: top of the board, service line, out line. */
export const LINES = { board: 0.48, service: 1.83, out: 4.57 }
const C = COURT, H = 5.5, G = 2.8, A = -7.5, B0 = -4.7, SX = -6.55, TOP = -1.75, FOOT = 1.9, RED = 0x9c2018

material('squash/wall', { meters: 3.05, bump: 0.35, glsl: /* glsl */ `
float dot2(vec2 a){ return dot(a,a); }
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float n=fbm(p*4.,vec2(4.)), g=fbm(p*70.,vec2(70.)), k=0.;
  for(int i=0;i<26;i++){ vec2 q=vec2(hash(vec2(float(i),3.)),hash(vec2(float(i),8.))), d=abs(p-q); d=min(d,1.-d); float s=.0035+.003*hash(vec2(float(i),5.)); k=max(k,(1.-smoothstep(s*.5,s,length(d*vec2(1.,.8))))*(.25+.5*hash(vec2(float(i),6.)))); }
  c=vec3(.74,.72,.65)*(.93+.1*n)*(.97+.05*g); c=mix(c,vec3(.22,.21,.20),k*.8); h=.0012*g; r=.62+.2*n; m=0.; }` })
material('squash/floor', { meters: 1.8, bump: 0.4, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float y=p.y*24., i=floor(y), e=abs(fract(y)-.5)*2., k=hash(vec2(i,3.)), x=fract(p.x+k), j=1.-smoothstep(.0,.0025,min(x,1.-x)), v=max(smoothstep(.95,1.,e),j), g=fbm(vec2(p.x*5.+k*5.,p.y*130.),vec2(5.,130.)), n=fbm(p*4.,vec2(4.));
  c=mix(vec3(.60,.44,.27),vec3(.76,.60,.40),g)*(.86+.2*k)*(.92+.14*n); c*=1.-.5*v; h=-.002*v; r=.30+.18*n+.1*g; m=0.; }` })

let faces: Faces
const k4 = (b: Builder, a: number, c: number, d: number, e: number) => [a, c, d, e][b.q.tier]

function court(b: Builder) {
  const w = C.x1 - C.x0, d = C.z1 - C.z0
  b.use('squash/floor').face([C.x0, 0, C.z1], [w, 0, 0], [0, 0, -d], k4(b, 2, 1.2, 0.8, 0.6)); b.floor(C.x0, C.x1, C.z0, C.z1, 0)
  const cut = k4(b, 2, 1.1, 0.75, 0.55)
  b.use('squash/wall', 0xf0e9da)
  b.face([C.x1, 0, C.z0], [0, 0, d], [0, H, 0], cut); b.face([C.x0, 0, C.z0], [w, 0, 0], [0, H, 0], cut); b.face([C.x1, 0, C.z1], [-w, 0, 0], [0, H, 0], cut)
  b.wall(C.x1, C.z0, C.x1, C.z1, 0, H); b.wall(C.x0, C.z0, C.x1, C.z0, 0, H); b.wall(C.x0, C.z1, C.x1, C.z1, 0, H)
  // Back wall with the door to the lobby
  for (const [a, c, y0, y1] of [[C.z0, -0.45, 0, G - 0.14], [0.45, C.z1, 0, G - 0.14], [-0.45, 0.45, 2.02, G - 0.14]] as const) { b.face([C.x0, y0, c], [0, 0, a - c], [0, y1 - y0, 0], cut, false, -c, y0); b.use('hall/third').face([B0, y0, a], [0, 0, c - a], [0, y1 - y0, 0], cut, false, a, y0); b.use('squash/wall', 0xf0e9da); if (!y0) b.solid(B0, C.x0, 0, G, a, c) }
  b.use('furn/oak', 0xb08a64); for (const s of [-1, 1]) b.box(B0 - 0.03, C.x0 + 0.002, 0, 2.02, s > 0 ? 0.42 : -0.5, s > 0 ? 0.5 : -0.42, { skip: 'yYX', cut: 1 }); b.box(B0 - 0.03, C.x0 + 0.002, 2.0, 2.08, -0.5, 0.5, { skip: 'X', cut: 1 })
  // Door leaf, folded back against the lobby wall
  b.box(B0 - 0.075, B0 - 0.035, 0.02, 2.0, 0.52, 1.38, { cut: 0.8 }); b.use('brass').ball(B0 - 0.11, 1.0, 1.3, 0.03, 8)
  // Red lines: board with its strip, service, out; short and half-court lines on the floor
  const x = C.x1 - 0.006
  b.use('paint', 0xcfc6b0).box(C.x1 - 0.035, C.x1, 0, LINES.board, C.z0, C.z1, { skip: 'XyzZ', cut: 1 }); b.tint(RED).box(C.x1 - 0.045, C.x1, LINES.board, LINES.board + 0.05, C.z0, C.z1, { skip: 'XzZ', cut: 1 })
  for (const y of [LINES.service, LINES.out]) b.box(x, C.x1, y, y + 0.05, C.z0, C.z1, { skip: 'XzZyY', cut: 0.8 })
  const slope = (s: number) => { const z = s * (C.z1 - 0.005), l = Math.hypot(w, LINES.out - 2.5), a = Math.atan2(LINES.out - 2.5, w); b.at(C.x0, 2.5, z, () => { if (s > 0) b.face([l, -0.025, 0], [-l, 0, 0], [0, 0.05, 0], 0.8); else b.face([0, -0.025, 0], [l, 0, 0], [0, 0.05, 0], 0.8) }, 0, 0, a) }
  slope(1); slope(-1)
  const line = (a: number, c: number, e: number, f: number) => b.face([a, 0.004, f], [c - a, 0, 0], [0, 0, e - f], 0.8)
  const sx = C.x1 - 5.49; line(sx - 0.025, sx + 0.025, C.z0, C.z1); line(C.x0, sx, -0.025, 0.025)
  for (const s of [-1, 1]) { const q = s * (C.z1 - 1.6); line(sx - 1.6, sx, q - 0.025, q + 0.025); line(sx - 1.625, sx - 1.575, Math.min(q, s * C.z1), Math.max(q, s * C.z1)) }
}
function racquet(b: Builder) {
  const n = k4(b, 10, 16, 24, 32), r = (k: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [Math.cos(a) * 0.088 * k, 0.56 + Math.sin(a) * 0.115 * k, 0] as const })
  b.use('furn/oak', 0xd8b488).tube(r(1), 0.008, k4(b, 3, 4, 6, 8), true); b.rod([0, 0.17, 0], [0, 0.45, 0], 0.009, k4(b, 4, 5, 7, 9)); b.use('dining/leather', 0x6a2c20).rod([0, 0, 0], [0, 0.18, 0], 0.015, k4(b, 4, 6, 8, 10))
  if (!b.q.tier) return
  b.use('matte', 0xe8dfc8); for (let i = -4; i <= 4; i++) { const q = i * 0.019, h = 0.113 * Math.sqrt(1 - (q / 0.088) ** 2), v = i * 0.024, w = 0.086 * Math.sqrt(Math.max(0, 1 - (v / 0.115) ** 2)); b.rod([q, 0.56 - h, 0], [q, 0.56 + h, 0], 0.0008, 3).rod([-w, 0.56 + v, 0], [w, 0.56 + v, 0], 0.0008, 3) }
}
function lobby(b: Builder) {
  const t = b.q.tier, n = k4(b, 4, 6, 8, 10)
  b.use('hall/boards', 0xe8d8c0).face([A, 0, C.z1], [C.x0 - A, 0, 0], [0, 0, C.z0 - C.z1]); b.floor(A, C.x0 + 0.01, C.z0, C.z1, 0)
  // Walls of lobby and gallery, one storey each
  for (const y of [0, G]) {
    const h = y ? H - G : G - 0.14
    for (const [y0, k] of [[y, 2.5], [y + 2.5, h - 2.5]]) { if (y0 > y) b.use('paint', 0xe4dfd0); else b.use('hall/third'); b.face([A, y0, C.z1], [0, 0, C.z0 - C.z1], [0, k, 0], undefined, false, 0, 0); b.face([A, y0, C.z0], [C.x0 - A, 0, 0], [0, k, 0], undefined, false, A, 0); b.face([C.x0, y0, C.z1], [A - C.x0, 0, 0], [0, k, 0], undefined, false, -C.x0, 0) }
    b.wall(A, C.z0, A, C.z1, y, y + h); b.wall(A, C.z0, C.x0, C.z0, y, y + h); b.wall(A, C.z1, C.x0, C.z1, y, y + h)
  }
  b.use('paint', 0xd8d2c0).face([A, G - 0.14, C.z1], [0, 0, TOP - C.z1 + 0.0], [0, 0.14, 0])
  // Gallery: floor, underside, edges
  const plat = (x0: number, x1: number, z0: number, z1: number) => { b.use('hall/boards', 0xe8d8c0).face([x0, G, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1]); b.use('hall/ceiling').face([x0, G - 0.14, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0]); b.floor(x0, x1, z0, z1, G) }
  plat(SX, C.x0, C.z0, C.z1); plat(A, SX, C.z0, TOP)
  b.use('furn/oak', 0xa8805a).box(C.x0 - 0.02, C.x0 + 0.02, G - 0.16, G + 0.05, C.z0, C.z1, { skip: 'zZ', cut: 1 }).box(SX - 0.02, SX + 0.02, G - 0.16, G + 0.03, TOP, C.z1, { skip: 'zZ', cut: 1 }).box(A, SX, G - 0.16, G + 0.03, TOP - 0.02, TOP + 0.02, { skip: 'xX', cut: 1 })
  // Balustrade over the court: turned balusters under a broad oak rail, netting above
  const rail = (a: readonly [number, number, number], c: readonly [number, number, number], step: number) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), k = Math.max(1, Math.round(l / step)); b.use('furn/oak', 0xa06a44).rod([a[0], a[1] + 0.95, a[2]], [c[0], c[1] + 0.95, c[2]], 0.035, n); b.use('paint', 0xe6e0d0); for (let i = 0; i <= k; i++) { const q = i / k, x = a[0] + (c[0] - a[0]) * q, y = a[1] + (c[1] - a[1]) * q, z = a[2] + (c[2] - a[2]) * q; b.box(x - 0.014, x + 0.014, y, y + 0.94, z - 0.014, z + 0.014, { skip: 'yY', cut: 1 }) } }
  rail([C.x0 - 0.06, G, C.z0], [C.x0 - 0.06, G, C.z1], t ? 0.13 : 0.4); b.wall(C.x0 - 0.06, C.z0, C.x0 - 0.06, C.z1, G, G + 1.1)
  rail([SX, G, TOP], [SX, G, C.z1], t ? 0.16 : 0.5); b.wall(SX, TOP, SX, C.z1, G, G + 1.1)
  // Stair up along the after wall
  const run = FOOT - TOP, steps = 14, a = Math.atan2(G, run), len = Math.hypot(G, run)
  for (let i = 1; i < steps; i++) { const y = (i * G) / steps, z = FOOT - ((i - 0.5) * run) / steps; b.use('furn/oak', 0xb48e66).box(A + 0.04, SX - 0.04, y - 0.035, y, z - 0.15, z + 0.15, { cut: 1 }); b.use('paint', 0xe0dac8).box(A + 0.05, SX - 0.05, y - 0.2, y - 0.035, z + 0.1, z + 0.115, { skip: 'yYxX', cut: 1 }) ; b.use('brass').box(A + 0.1, SX - 0.1, y - 0.012, y + 0.004, z + 0.13, z + 0.155, { skip: 'y', cut: 1 }) }
  b.use('furn/oak', 0xa8805a); for (const x of [A + 0.02, SX - 0.02]) b.at(x, 0.02, FOOT, () => b.box(-0.02, 0.02, -0.16, 0.08, -len, 0, { cut: 1 }), 0, a)
  rail([SX, 0.05, FOOT], [SX, G, TOP], t ? 0.2 : 0.6); b.floor(A, SX, TOP, FOOT, G, 0, 'z')
  for (let i = 0; i < 10; i++) { const z0 = TOP + (i * run) / 10, y0 = G * (1 - i / 10), y1 = G * (1 - (i + 1) / 10); b.wall(SX, z0, SX, z0 + run / 10, y1, y0 + 1); if (y1 < 1.8) b.solid(A, SX, 0, Math.max(0.01, y1), z0, z0 + run / 10) }
  // Doors: G deck below, F deck above
  for (const y of [0, G]) {
    b.at(-5.6, y, C.z0, () => { b.use('furn/oak', 0xa8805a).box(-0.56, -0.46, 0, 2.1, 0, 0.08, { skip: 'zy', cut: 1 }).box(0.46, 0.56, 0, 2.1, 0, 0.08, { skip: 'zy', cut: 1 }).box(-0.56, 0.56, 2.08, 2.18, 0, 0.08, { skip: 'z', cut: 1 }); b.tint(0xc29a70).box(-0.46, 0.46, 0.02, 2.08, 0, 0.04, { skip: 'zxXyY', cut: 0.7, turn: true }); for (const [p, q] of [[0.16, 0.86], [1, 1.94]]) b.tint(0xd2aa7c).box(-0.36, 0.36, p, q, 0.04, 0.056, { skip: 'z', cut: 0.7, turn: true }); b.use('brass').ball(0.39, 1.02, 0.09, 0.032, 8) })
    faces.put(y ? 'f' : 'g', -5.6, y + 2.29, C.z0 + 0.02, 0.62, 0.13, [0.6, 0, 0.04])
  }
  // Racquets on the wall, bench with towels, scoring slate
  const q = b.proto(() => racquet(b))
  b.use('furn/oak', 0x9c744e).box(-6.35, -4.85, 1.72, 1.8, C.z1 - 0.03, C.z1, { skip: 'Z', cut: 1 }); for (let i = 0; i < 5; i++) { const x = -6.2 + i * 0.3; b.stamp(q, x, 1.02, C.z1 - 0.04, 0); b.use('brass').rod([x - 0.03, 1.755, C.z1 - 0.03], [x - 0.03, 1.755, C.z1 - 0.09], 0.005, 4).rod([x + 0.03, 1.755, C.z1 - 0.03], [x + 0.03, 1.755, C.z1 - 0.09], 0.005, 4) }
  b.at(-5.6, 0, C.z1 - 0.3, () => { P.bench(b, 1.5); b.use('hall/linen', 0xf2efe6).box(0.25, 0.6, 0.46, 0.52, -0.13, 0.13, { skip: 'y', cut: 1 }).box(0.27, 0.58, 0.52, 0.57, -0.12, 0.12, { skip: 'y', cut: 1 }); b.use('dining/leather', 0x5e3b24).box(-0.62, -0.2, 0.46, 0.7, -0.12, 0.12, { skip: 'y', cut: 1 }) })
  faces.put('rules', -5.6 + 1.0 - 0.1, 1.5, C.z0 + 0.015, 0.5, 0.68, [0.6, 0, 0.04]); faces.put('score', B0 - 0.02, 1.55, -1.6, 0.9, 0.62, [0.6, 0, 0.04], -HP)
  b.use('furn/oak', 0x8a6442).box(B0 - 0.02, B0, 1.2, 1.9, -2.1, -1.1, { skip: 'X', cut: 1 })
  // Chairs on the gallery
  b.at(0, G, 0, () => { for (const z of [-0.5, 0.2, 1.8, 2.5]) P.chair(b, -5.95, z, 0, 0x6f2f30) })
}
function above(b: Builder) {
  const w = C.x1
  b.use('hall/ceiling', 0xe8e6de).face([A, H, C.z0], [w - A, 0, 0], [0, 0, C.z1 - C.z0]); b.use('paint', 0xd6d2c4); for (let x = A + 0.5; x < w; x += 1.25) b.box(x - 0.06, x + 0.06, H - 0.26, H, C.z0, C.z1, { skip: 'YzZ', cut: 1.2 })
  b.box(A, w, H - 0.3, H, -0.08, 0.08, { skip: 'YxX', cut: 1.2 })
  const n = k4(b, 7, 10, 16, 22)
  for (const x of [-2.6, 0.3, 3.1]) for (const s of [-1, 1]) {
    const z = s * 1.55
    b.use('paint', 0x3a4a44).at(x, H - 0.36, z, () => b.lathe([[0.27, -0.12], [0.2, 0], [0.06, 0.07], [0.05, 0.14]], n)); b.use('paint', 0xf6f2e6).at(x, H - 0.37, z, () => b.lathe([[0.05, 0.05], [0.19, -0.01], [0.265, -0.12]].reverse() as [number, number][], n)); b.use('lamp', 0xffe8c8).ball(x, H - 0.45, z, 0.075, n)
    if (b.q.tier) { b.use('steel', 0x9a968e); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI; b.tube([[x + Math.cos(a) * 0.26, H - 0.48, z + Math.sin(a) * 0.26], [x + Math.cos(a) * 0.2, H - 0.58, z + Math.sin(a) * 0.2], [x, H - 0.63, z], [x - Math.cos(a) * 0.2, H - 0.58, z - Math.sin(a) * 0.2], [x - Math.cos(a) * 0.26, H - 0.48, z - Math.sin(a) * 0.26]], 0.005, 4) } }
    b.lamp(x, H - 0.75, z, 1.2, 0xffe9cc, 8.5)
  }
  b.lamp(0.5, 1.6, 0, 0.55, 0xffeed8, 7)
  P.bulb(b, -5.5, G - 0.14, -1.2, 1.1, 0xffdcae, 5); P.bulb(b, -5.5, G - 0.14, 1.5, 1.0, 0xffdcae, 5); P.bulb(b, -5.6, H - 0.26, 0, 1.2, 0xffdcae, 5.5)
}
const plate = (text: string) => (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = '#23302a'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#e8dcb8'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.font = `700 ${h * 0.5}px Georgia,serif`; g.fillText(text, w / 2, h * 0.54) }

export default station('squash', {
  size: [A, C.x1, H, C.z0, C.z1], mood: 'water',
  people: [
    { kind: 'gentleman', x: -5.05, y: G, z: -1.3, yaw: 0.15, pose: 'stand', seed: 82, dress: 'day' },
    { kind: 'lady', x: -5.05, y: G, z: -2.1, yaw: 0.35, pose: 'stand', seed: 85, dress: 'day' },
    { kind: 'steward', x: -5.15, y: 0, z: -1.9, yaw: 2.2, pose: 'stand', seed: 88 },
  ],
  *build(b, ctx) {
    faces = new Faces(b, 512, {
      g: [0, 0, 384, 80, plate('SQUASH  ·  G DECK')], f: [0, 84, 384, 80, plate('GALLERY  ·  F DECK')],
      rules: [400, 0, 250, 340, (g, w, h) => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5a34'; g.lineWidth = 8; g.strokeRect(0, 0, w, h); g.fillStyle = '#241c14'; g.font = `700 ${w * 0.1}px Georgia,serif`; g.fillText('SQUASH', w / 2, h * 0.11); g.fillText('RACQUETS', w / 2, h * 0.19); g.font = `${w * 0.06}px Georgia,serif`; ['The Court is at the disposal', 'of First Class Passengers.', '', '2/- per half hour,', 'racquets and balls included.', '', 'Balls may be purchased from', 'the Professional in charge.', '', 'One hour at a time only', 'while others are waiting.'].forEach((s, i) => g.fillText(s, w / 2, h * (0.3 + i * 0.058))) }],
      score: [660, 0, 364, 250, (g, w, h) => { g.fillStyle = '#20262a'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#e6e6dc'; g.lineWidth = 2; g.font = `italic ${h * 0.12}px Georgia,serif`; g.fillText('Court  ·  Game', w / 2, h * 0.14); g.beginPath(); g.moveTo(w * 0.5, h * 0.25); g.lineTo(w * 0.5, h * 0.92); g.moveTo(w * 0.08, h * 0.42); g.lineTo(w * 0.92, h * 0.42); g.stroke(); g.fillText('A', w * 0.28, h * 0.34); g.fillText('B', w * 0.72, h * 0.34); [['15', '11'], ['9', '15'], ['6', '4']].forEach((r, i) => r.forEach((s, j) => g.fillText(s, w * (j ? 0.72 : 0.28), h * (0.54 + i * 0.15)))) }],
    })
    court(b); yield
    lobby(b); above(b); yield
    b.part('ball', 1.4, 0.023, 0.9, () => b.use('matte', 0x15130f).ball(0, 0, 0, 0.022, k4(b, 7, 10, 16, 22)))
    yield* finish(b, (x, y, z, _nx, ny, _nz, o) => {
      x -= b.origin[0]; y -= b.origin[1]; z -= b.origin[2]
      const inside = x > C.x0 - 0.01, e = Math.max(0, Math.min(C.z1 - Math.abs(z), C.x1 - x, inside ? (y < G ? x - C.x0 : 9) : Math.min(x - A, 9)))
      o.ao = (0.76 + 0.24 * Math.min(1, e / 0.7)) * (ny < 0.5 && y < 0.5 ? 0.78 + 0.44 * Math.max(0, y) : 1); o.sky = 0
    })
    const m = faces.mesh('squash:faces'); m.userData.own = true; b.part('faces', 0, 0, 0, () => {}).add(m)
    exit(b, ctx, 'squash', -5.6, C.z0 + 0.1, 7); exit(b, ctx, 'squash', -5.6, C.z0 + 0.1, 6, G + 1.1, 'Zum F-Deck')
    b.spot('squash', -4.0, 0, 0.35, -0.04, 0.12); b.spot('squash/Galerie', -5.15, G, 0.9, -0.05, -0.2)
  },
  update(_dt, ctx) { faces.update(ctx) },
})
