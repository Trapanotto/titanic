/** Marconi room, call sign MGY. */
import * as T from 'three'
import type { Ctx, Zone } from '../core/world.ts'
import { material, type Builder } from '../core/kit.ts'
import type { PersonOpts } from './people.ts'
import { ROOM } from '../core/plan.ts'
import { Faces, PI, clockFace, dim, gaugeFace, panels, ring, script } from './bridgeKit.ts'

material('radio/lino', { meters: 0.8, bump: 0.35, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*2., f=abs(fract(q)-.5)*2.; float k=mod(floor(q.x)+floor(q.y),2.), n=fbm(p*8.,vec2(8.)), v=smoothstep(.47,.5,n)*smoothstep(.55,.5,n);
  float e=smoothstep(.965,.99,max(f.x,f.y));
  c=mix(vec3(.11,.17,.185),vec3(.50,.49,.43),k)*(.78+.45*n); c=mix(c,c*1.3+.03,v*.6); c*=1.-.5*e;
  h=-.001*e; r=.32+.3*n; m=0.; }` })
material('radio/spark', { kind: 'lit', color: 0xbcd2ff, gain: 5 })

const [X0, X1, Y, Y1, Z0, Z1] = ROOM.radio
const H = Y1 - Y, W = X1 - X0, BLUE = 0x86abc6, WHITE = 0xe6edf2, TEAK = 0xe0b88c
/** Desk frame: origin at its left end as seen by the operator; local x to the right, z into the room. */
const DX = 47.42, DZ = Z1 - 0.11
const desk = (x: number, z: number) => [DX - x, DZ - z] as const
/** Morse key and spark gap, ship-local. */
export const KEY = { x: DX - 2.25, y: Y + 0.85, z: DZ - 0.56 }
export const SPARK = { x: DX - 0.36, y: Y + 1.27, z: DZ - 0.33 }
export const PEOPLE: PersonOpts[] = [
  { kind: 'operator', x: DX - 1.95, y: Y, z: DZ - 1.12, yaw: PI / 2, pose: 'sit', seed: 41 },
  { kind: 'operator', x: 44.75, y: Y, z: -4.62, yaw: 1.1, pose: 'stand', seed: 42 },
]
let faces: Faces
/** Pending on/off times of the key in seconds; empty when idle. */
let beat: number[] = [], clock = 0

/** Send dots and dashes: key moves, spark flashes. Used by the interaction and the story. */
export function sendMorse(ctx: Ctx, code = '-.-. --.-') {
  beat = []; clock = 0
  let t = 0.05
  const u = 0.085
  for (const c of code) {
    if (c === ' ') { t += u * 2; continue }
    beat.push(t, (t += c === '-' ? u * 3 : u)); t += u
  }
  ctx.sound.play('morse', { x: KEY.x, y: KEY.y, z: KEY.z })
}

const netChart = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#eae3cc'; g.fillRect(0, 0, w, h); g.fillStyle = '#23211d'
  g.font = `700 ${h * 0.055}px Georgia,serif`; g.fillText('THE MARCONI COMPANY', w / 2, h * 0.06)
  g.font = `600 ${h * 0.04}px Georgia,serif`; g.fillText('NORTH ATLANTIC COMMUNICATION CHART · APRIL 1912', w / 2, h * 0.115)
  g.strokeStyle = '#9a927b'; g.lineWidth = 1
  for (let i = 0; i <= 24; i++) { g.beginPath(); g.moveTo(w * (0.05 + i * 0.0375), h * 0.16); g.lineTo(w * (0.05 + i * 0.0375), h * 0.94); g.stroke() }
  for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(w * 0.05, h * (0.16 + i * 0.065)); g.lineTo(w * 0.95, h * (0.16 + i * 0.065)); g.stroke() }
  for (let i = 0; i < 26; i++) {
    const a = ((i * 37) % 100) / 100, k = 0.18 + ((i * 53) % 40) / 100, east = i % 2
    g.strokeStyle = ['#1d1b18', '#8a2418', '#234a78'][i % 3]; g.lineWidth = 1.6
    g.beginPath(); g.moveTo(w * (0.05 + a * 0.6), h * (east ? 0.94 : 0.16)); g.lineTo(w * Math.min(0.95, 0.05 + a * 0.6 + k), h * (east ? 0.16 : 0.94)); g.stroke()
  }
}
const mgy = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#16130f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#cfa04a'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12)
  g.fillStyle = '#e8c06a'; g.font = `700 ${h * 0.56}px Georgia,serif`; g.fillText('M G Y', w / 2, h * 0.54)
}

function shell(b: Builder) {
  const t = 0.11, x0 = X0 + t, x1 = X1 - t, z0 = Z0 + t, z1 = Z1 - t
  b.sky(0.12).use('radio/lino').face([X0, Y + 0.01, Z1], [W, 0, 0], [0, 0, Z0 - Z1], 0.4)
  b.use('bridge/board', WHITE).face([x0, Y + H - 0.01, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], 0.4)
  b.use('paint', dim(WHITE, 0.95))
  for (let x = 44.4; x < 47.9; x += 1.08) b.box(x - 0.045, x + 0.045, Y + H - 0.12, Y + H, z0, z1, { skip: 'YzZ', cut: 0.5 })
  // One wall in local XY facing +z.
  const wall = (w: number, y0: number, k = 1) => {
    const n = Math.max(1, Math.round(w / 0.55))
    if (y0 < 1) {
      b.at(0, 0, 0, () => panels(b, w, 1, n, 1, 'bridge/board', dim(BLUE, k), { depth: 0.02 }))
      b.use('paint', dim(WHITE, k)).box(0, w, 1, 1.045, 0, 0.045, { skip: 'zxX', cut: 0.5 })
      b.tint(dim(0x59707a, k)).box(0, w, 0, 0.11, 0.0, 0.03, { skip: 'zyxX', cut: 0.5 })
    }
    const a = Math.max(y0, 1.045)
    b.at(0, a, 0, () => panels(b, w, H - a, n, 1, 'bridge/board', dim(WHITE, k), { depth: 0.018 }))
    b.use('paint', dim(WHITE, k * 0.95)).box(0, w, H - 0.09, H, 0, 0.05, { skip: 'zxXY', cut: 0.5 })
  }
  b.at(x1, Y, z1, () => wall(x1 - x0, 0), PI)
  b.sky(0.2).at(x0, Y, z1, () => wall(z1 - z0, 0), PI / 2)
  b.at(x1, Y, z0, () => wall(z1 - z0, 0), -PI / 2)
  b.sky(0.08)
  b.at(x0, Y, z0, () => wall(45.2 - x0, 0)); b.at(46.4, Y, z0, () => wall(x1 - 46.4, 0)); b.at(45.2, Y, z0, () => wall(1.2, 2.2))
  // Door frame through the wall
  b.sky(0.6).use('bridge/teak', TEAK)
  b.box(45.2, 45.225, Y, Y + 2.2, Z0, z0 + 0.03, { skip: 'xyz' }).box(46.375, 46.4, Y, Y + 2.2, Z0, z0 + 0.03, { skip: 'Xyz' }).box(45.2, 46.4, Y + 2.17, Y + 2.2, Z0, z0 + 0.03, { skip: 'Yz', turn: true })
  b.sky(0.1).box(45.1, 45.2, Y, Y + 2.3, z0, z0 + 0.035, { skip: 'yz' }).box(46.4, 46.5, Y, Y + 2.3, z0, z0 + 0.035, { skip: 'yz' }).box(45.1, 46.5, Y + 2.2, Y + 2.3, z0, z0 + 0.036, { skip: 'z', turn: true })
  b.sky(0.6).use('brass').box(45.2, 46.4, Y + 0.012, Y + 0.022, Z0, z0, { skip: 'yxX' })
  b.wall(x0, z0, 45.15, z0, Y, Y + H); b.wall(46.45, z0, x1, z0, Y, Y + H); b.wall(x0, z1, x1, z1, Y, Y + H); b.wall(x0, z0, x0, z1, Y, Y + H); b.wall(x1, z0, x1, z1, Y, Y + H)
  b.floor(X0, X1, Z0 - 0.4, Z1, Y)
}
function deskAndSet(b: Builder, seg: number) {
  const w = 3.42, d = 0.8
  b.sky(0.06).at(DX, Y, DZ, () => {
    // --- desk
    b.use('bridge/teak', dim(TEAK, 0.75))
    for (const a of [0.03, w - 0.6]) {
      b.box(a, a + 0.57, 0.08, 0.76, 0, d - 0.06, { skip: 'yYz', cut: 0.4 })
      for (let j = 0; j < 4; j++) { b.use('bridge/teak', TEAK).box(a + 0.03, a + 0.54, 0.12 + j * 0.157, 0.262 + j * 0.157, d - 0.06, d - 0.042, { skip: 'z', turn: true }); b.use('brass').box(a + 0.22, a + 0.35, 0.18 + j * 0.157, 0.2 + j * 0.157, d - 0.042, d - 0.02, { skip: 'z' }) }
      b.use('bridge/teak', dim(TEAK, 0.75))
    }
    b.use('bridge/teak', dim(TEAK, 0.3)).face([0.6, 0, 0.03], [w - 1.2, 0, 0], [0, 0.76, 0])
    b.tint(TEAK).box(0, w, 0.76, 0.8, 0, d, { skip: 'z', turn: true, cut: 0.28 })
    b.use('bridge/cloth', 0x24453a).face([1.2, 0.803, d - 0.07], [1.6, 0, 0], [0, 0, -0.5], 0.28)

    // --- ten-inch coil with spark gap
    b.at(0.36, 0.8, 0.33, () => {
      b.use('bridge/teak', dim(TEAK, 0.8)).box(-0.31, 0.31, 0, 0.07, -0.17, 0.17, { turn: true })
      b.use('gloss', 0x14120f).at(0, 0.2, 0, () => b.lathe([[0.001, -0.25], [0.135, -0.25], [0.135, -0.225], [0.1, -0.22], [0.1, 0.22], [0.135, 0.225], [0.135, 0.25], [0.001, 0.25]], seg * 2), 0, 0, PI / 2)
      b.tint(0x5a1a12).at(0, 0.2, 0, () => b.lathe([[0.102, -0.09], [0.106, -0.08], [0.106, 0.08], [0.102, 0.09]], seg * 2), 0, 0, PI / 2)
      b.use('brass')
      for (const s of [-1, 1]) {
        b.rod([s * 0.2, 0.3, 0], [s * 0.2, 0.5, 0], 0.011, 8).ball(s * 0.2, 0.5, 0, 0.024, 8)
        b.rod([s * 0.27, 0.47, 0], [s * 0.06, 0.47, 0], 0.007, 6).ball(s * 0.055, 0.47, 0, 0.026, 10)
        b.tube([[s * 0.2, 0.52, 0], [s * 0.24, 0.66, -0.08], [s * 0.5, 0.74, -0.24]], 0.005)
        b.at(s * 0.26, 0.07, 0.13, () => b.lathe([[0.018, 0], [0.018, 0.02], [0.008, 0.025], [0.012, 0.05], [0.001, 0.055]], 8))
      }
    })
    // --- multiple tuner
    b.at(0.98, 0.8, 0.26, () => {
      b.use('bridge/teak', dim(TEAK, 0.9)).box(-0.24, 0.24, 0, 0.27, -0.15, 0.15, { skip: 'y', turn: true })
      b.use('gloss', 0x171412).box(-0.215, 0.215, 0.02, 0.25, 0.15, 0.158, { skip: 'z' }).box(-0.22, 0.22, 0.27, 0.28, -0.13, 0.13, { skip: 'y' })
      for (let i = 0; i < 3; i++) {
        b.use('brass').at(-0.14 + i * 0.14, 0.16, 0.158, () => { b.lathe([[0.052, 0], [0.052, 0.006], [0.045, 0.01], [0.001, 0.01]], seg * 2); b.use('gloss', 0x0d0c0b).lathe([[0.024, 0.01], [0.022, 0.035], [0.001, 0.038]], 10) }, 0, PI / 2)
        b.use('brass').at(-0.15 + i * 0.15, 0.28, 0.05, () => b.lathe([[0.03, 0], [0.03, 0.012], [0.012, 0.02], [0.014, 0.05], [0.001, 0.055]], 10))
      }
      for (let i = 0; i < 5; i++) b.ball(-0.16 + i * 0.08, 0.055, 0.162, 0.009, 5)
    })
    // --- magnetic detector: two pulleys, moving wire, horseshoe magnets
    b.at(1.55, 0.8, 0.22, () => {
      b.use('bridge/teak', TEAK).box(-0.27, 0.27, 0, 0.3, -0.09, 0.09, { skip: 'y', turn: true })
      b.tint(dim(TEAK, 0.8)).box(-0.28, 0.28, 0.3, 0.315, -0.1, 0.1).box(-0.28, 0.28, 0, 0.015, -0.1, 0.1)
      for (const s of [-1, 1]) {
        b.use('gloss', 0x15110e).at(s * 0.15, 0.17, 0.09, () => b.lathe([[0.095, 0], [0.095, 0.01], [0.086, 0.016], [0.095, 0.022], [0.095, 0.03], [0.001, 0.032]], seg * 2), 0, PI / 2)
        b.use('brass').ball(s * 0.15, 0.17, 0.124, 0.02, 8)
        b.use('paint', 0x9a1f14).tube([[s * 0.03 - 0.022, 0.12, 0.13], [s * 0.03 - 0.022, 0.05, 0.13], [s * 0.03 - 0.012, 0.03, 0.13], [s * 0.03 + 0.012, 0.03, 0.13], [s * 0.03 + 0.022, 0.05, 0.13], [s * 0.03 + 0.022, 0.12, 0.13]], 0.009, 6)
      }
      b.use('brass').rod([-0.15, 0.257, 0.107], [0.15, 0.257, 0.107], 0.0035, 4).rod([-0.15, 0.084, 0.107], [0.15, 0.084, 0.107], 0.0035, 4)
      b.at(0, 0.17, 0.11, () => b.lathe([[0.024, -0.045], [0.024, 0.045]], 10), 0, 0, PI / 2)
      for (let i = 0; i < 4; i++) b.ball(-0.045 + i * 0.03, 0.325, 0.05, 0.01, 5)
    })
    // --- headphones on the log
    b.use('gloss', 0x151312)
    for (const s of [-1, 1]) b.at(1.32 + s * 0.09, 0.812, 0.6, () => { b.lathe([[0.034, 0], [0.036, 0.018], [0.026, 0.03], [0.001, 0.03]], 12) }, 0, 0.15 * s)
    b.use('steel', 0xb0a890).tube([[1.23, 0.84, 0.6], [1.22, 0.835, 0.5], [1.27, 0.835, 0.42], [1.37, 0.835, 0.42], [1.42, 0.835, 0.5], [1.41, 0.84, 0.6]], 0.006, 5)
    b.use('bridge/cloth', 0x3a2a1c).tube([[1.41, 0.815, 0.62], [1.5, 0.808, 0.7], [1.66, 0.808, 0.62], [1.62, 0.808, 0.4], [1.6, 0.82, 0.32]], 0.004, 4)
    // --- key base (the lever is a part)
    b.at(2.25, 0.8, 0.56, () => {
      b.use('bridge/teak', dim(TEAK, 0.7)).box(-0.065, 0.065, 0, 0.018, -0.12, 0.1)
      b.use('brass').box(-0.05, 0.05, 0.018, 0.024, -0.1, 0.05)
      for (const s of [-1, 1]) b.box(s * 0.022 - 0.006, s * 0.022 + 0.006, 0.024, 0.056, -0.034, -0.014)
      b.at(0, 0.018, 0.05, () => b.lathe([[0.012, 0], [0.012, 0.012], [0.001, 0.013]], 8)); b.at(0, 0.018, -0.09, () => b.lathe([[0.014, 0], [0.014, 0.014], [0.001, 0.015]], 8))
      b.tube([[0.05, 0.012, -0.12], [0.12, 0.008, -0.22], [0.05, 0.008, -0.4]], 0.004, 4)
    })
    // --- green shaded lamp, ink, spike, forms
    b.at(2.62, 0.8, 0.26, () => {
      b.use('brass').lathe([[0.085, 0], [0.085, 0.012], [0.05, 0.03], [0.014, 0.05], [0.01, 0.12], [0.018, 0.2], [0.01, 0.22], [0.01, 0.4]], seg)
      b.use('paint', 0x15603e).lathe([[0.17, 0.33], [0.15, 0.38], [0.09, 0.44], [0.03, 0.465]], seg * 2)
      b.use('lamp', 0xd8f0c0); b.lathe([[0.03, 0.455], [0.08, 0.43], [0.14, 0.375], [0.165, 0.332]].map(p => [p[0] * 0.985, p[1] - 0.004] as const), seg * 2)
      b.use('lamp', 0xffe0b0).ball(0, 0.37, 0, 0.035, 8)
    })
    b.use('gloss', 0x101820).at(2.42, 0.8, 0.2, () => b.lathe([[0.03, 0], [0.034, 0.03], [0.014, 0.05], [0.016, 0.06], [0.001, 0.06]], 10))
    b.use('steel').rod([2.95, 0.8, 0.5], [2.95, 0.98, 0.5], 0.003, 4)
    b.use('paint', 0xeee5cc); for (let i = 0; i < 5; i++) b.at(2.95, 0.815 + i * 0.022, 0.5, () => b.box(-0.09, 0.09, 0, 0.003, -0.06, 0.06), i * 1.3, 0.08 * (i % 2 ? 1 : -1))
    b.box(3.05, 3.27, 0.8, 0.85, 0.2, 0.5, { cut: 1 })
    // --- shelf with books above the instruments
    b.use('bridge/teak', TEAK).box(0.12, 1.45, 1.56, 1.585, 0, 0.23, { turn: true }).box(0.12, 0.14, 1.585, 1.8, 0, 0.21).box(1.43, 1.45, 1.585, 1.8, 0, 0.21)
    for (const a of [0.3, 1.27]) b.use('brass').tube([[a, 1.56, 0.19], [a, 1.46, 0.09], [a, 1.38, 0.02]], 0.007)
    const cl = [0x5c1f18, 0x22395c, 0x2c4a34, 0x7a5a2a, 0x25221f, 0x6b2b20, 0x8b8068]
    let a = 0.17
    for (let i = 0; a < 1.0; i++) { const t = 0.03 + ((i * 7) % 5) * 0.008, hh = 0.19 + ((i * 5) % 4) * 0.018; b.use('bridge/cloth', cl[(i * 3) % 7]).box(a, a + t - 0.003, 1.585, 1.585 + hh, 0.03, 0.18); a += t }
    b.use('bridge/teak', dim(TEAK, 0.7)).box(1.1, 1.36, 1.585, 1.71, 0.03, 0.2)
    // --- clock
    b.use('brass').at(1.95, 2.16, 0, () => b.lathe([[0.18, 0], [0.185, 0.05], [0.165, 0.075], [0.15, 0.068]], seg * 2), 0, PI / 2)
    // --- pneumatic tube to the enquiry office
    b.use('brass'); b.tube([[3.22, H, 0.1], [3.22, 1.42, 0.1], [3.22, 1.28, 0.12], [3.22, 1.2, 0.2]], 0.038, seg)
    for (const y of [2.3, 1.75]) b.at(3.22, y, 0.1, () => b.lathe([[0.04, -0.02], [0.052, -0.015], [0.052, 0.015], [0.04, 0.02]], seg))
    b.at(3.22, 1.2, 0.2, () => b.lathe([[0.038, 0], [0.05, 0.03], [0.06, 0.05], [0.055, 0.055], [0.04, 0.05]], seg), 0, PI / 2 + 0.5)
    b.box(3.1, 3.34, 0.98, 0.995, 0.06, 0.36).rod([3.1, 1.06, 0.36], [3.34, 1.06, 0.36], 0.005).rod([3.1, 0.99, 0.36], [3.1, 1.06, 0.36], 0.005).rod([3.34, 0.99, 0.36], [3.34, 1.06, 0.36], 0.005)
    b.tint(0xe8d8c0).at(3.2, 1.03, 0.22, () => b.lathe([[0.001, -0.09], [0.03, -0.085], [0.03, 0.085], [0.001, 0.09]], 10), 0, 0, PI / 2)
    // --- aerial lead on porcelain
    for (const s of [-1, 1]) {
      const ax = 0.36 + s * 0.5
      b.use('gloss', 0xf4f1ea).at(ax, H - 0.02, 0.1, () => b.lathe([[0.001, -0.17], [0.028, -0.16], [0.042, -0.13], [0.026, -0.11], [0.046, -0.08], [0.028, -0.06], [0.05, -0.02], [0.05, 0]], 10))
      b.use('brass').rod([ax, H - 0.18, 0.1], [ax, 1.54, 0.09], 0.006)
    }
    b.solid(0, w, 0, 0.9, 0, d)
    // --- chair
    b.at(1.95, 0, 1.14, () => {
      b.use('bridge/teak', dim(TEAK, 0.72)).lathe([[0.001, 0.43], [0.21, 0.435], [0.215, 0.46], [0.18, 0.472], [0.001, 0.46]], seg * 2)
      b.lathe([[0.03, 0.12], [0.035, 0.43]], 8)
      for (let i = 0; i < 4; i++) { const t = (i + 0.5) * PI / 2; b.tube([[0, 0.2, 0], [Math.cos(t) * 0.16, 0.14, Math.sin(t) * 0.16], [Math.cos(t) * 0.27, 0.02, Math.sin(t) * 0.27]], 0.02, 6) }
      const arc = (y: number, r: number) => Array.from({ length: 9 }, (_, i) => { const t = -0.15 + (i / 8) * (PI + 0.3); return [Math.cos(t) * r, y + (i > 1 && i < 7 ? 0.05 : 0), Math.sin(t) * r * 0.95] as const })
      b.tube(arc(0.7, 0.25), 0.02, 6)
      for (let i = 1; i < 8; i++) { const t = (i / 8) * PI; b.rod([Math.cos(t) * 0.19, 0.46, Math.sin(t) * 0.19], [Math.cos(t) * 0.25, 0.73, Math.sin(t) * 0.24], 0.008) }
    }, 0.15)
    b.solid(1.75, 2.15, 0, 0.7, 0.98, 1.36)
  }, PI)
  b.lamp(DX - 2.55, Y + 1.12, DZ - 0.42, 1.45, 0xffc988, 2.7)
  b.lamp(DX - 2.55, Y + 1.5, DZ - 0.3, 0.16, 0x7fe0a0, 1.5)
  // Faces on and above the desk
  const put = (n: string, x: number, y: number, z: number, w2: number, h2: number, s: number, rz = 0, round = 0) => { const [wx, wz] = desk(x, z); faces.put(n, wx, Y + y, wz, w2, h2, [s, 0.12, 0.03], PI, 0, rz, round) }
  const flat = (n: string, x: number, y: number, z: number, w2: number, h2: number, s: number, rz = 0) => { const [wx, wz] = desk(x, z); faces.put(n, wx, Y + y, wz, w2, h2, [s, 0.1, 0.03], PI, -PI / 2, rz) }
  put('clock', 1.95, 2.16, 0.072, 0.31, 0.31, 0.62, 0, seg * 2)
  put('net', 2.45, 1.62, 0.022, 0.74, 0.52, 0.72)
  put('form1', 1.72, 1.66, 0.023, 0.19, 0.25, 0.55, 0.04); put('form3', 1.72, 1.36, 0.024, 0.2, 0.15, 0.6, -0.05)
  put('form2', 2.94, 1.72, 0.023, 0.17, 0.23, 0.62, -0.03); put('form1', 2.95, 1.47, 0.025, 0.17, 0.22, 0.75, 0.06); put('form3', 2.45, 1.26, 0.025, 0.2, 0.14, 0.85, 0.03); put('form2', 2.18, 1.22, 0.024, 0.14, 0.18, 0.75, -0.05)
  put('mgy', 0.8, 1.98, 0.024, 0.42, 0.2, 0.55)
  flat('log', 1.88, 0.81, 0.55, 0.5, 0.33, 0.85, 0.04); flat('form1', 2.52, 0.808, 0.6, 0.15, 0.2, 0.95, -0.25); flat('form2', 2.7, 0.812, 0.58, 0.15, 0.2, 0.95, 0.2); flat('form2', 3.16, 0.853, 0.35, 0.19, 0.27, 0.6)
}
function rest(b: Builder, seg: number) {
  const xw = X1 - 0.11
  // --- side bench: condensers, jigger and the slate switchboard of the 1.5 kW set
  b.sky(0.1).at(xw, Y, -6.72, () => {
    const w = 2.1, d = 0.5
    b.use('bridge/teak', dim(TEAK, 0.7)).box(0, w, 0.76, 0.8, 0, d, { skip: 'z', turn: true, cut: 0.4 }).box(0, w, 0.1, 0.14, 0.02, d - 0.03, { skip: 'z', turn: true })
    for (const x of [0.02, w - 0.08]) for (const z of [0.03, d - 0.08]) b.box(x, x + 0.06, 0, 0.76, z, z + 0.05, { skip: 'yY' })
    // Condenser tanks below
    for (let i = 0; i < 3; i++) {
      b.use('bridge/teak', dim(TEAK, 0.85)).box(0.12 + i * 0.64, 0.68 + i * 0.64, 0.14, 0.6, 0.05, d - 0.07, { skip: 'yz', cut: 0.5 })
      b.use('brass').box(0.14 + i * 0.64, 0.66 + i * 0.64, 0.52, 0.55, d - 0.07, d - 0.062, { skip: 'z' })
      for (const s of [-1, 1]) b.use('gloss', 0xf0ede4).at(0.4 + i * 0.64 + s * 0.12, 0.6, 0.22, () => b.lathe([[0.03, 0], [0.022, 0.03], [0.03, 0.05], [0.012, 0.08], [0.001, 0.082]], 8))
    }
    // Oscillation transformer: two square frames wound with copper
    b.at(0.52, 0.8, 0.26, () => {
      for (const [k, z] of [[1, -0.08], [0.86, 0.09]]) {
        const s = 0.25 * k
        b.use('bridge/teak', TEAK).box(-s - 0.03, s + 0.03, 0, 0.03, z - 0.05, z + 0.05).box(-s, s, 2 * s + 0.03, 2 * s + 0.06, z - 0.04, z + 0.04).box(-s, -s + 0.035, 0.03, 2 * s + 0.03, z - 0.04, z + 0.04).box(s - 0.035, s, 0.03, 2 * s + 0.03, z - 0.04, z + 0.04)
        b.use('brass', 0xf0a070)
        const n = b.q.tier ? 6 : 3
        for (let i = 0; i < n; i++) { const r = s - 0.05 - i * (0.15 / n); b.tube(ring(r, seg * 2, z).map(p => [p[0], p[1] + s + 0.03, p[2]] as const), 0.006, 5, true) }
      }
    })
    b.use('gloss', 0x171412).box(1.05, 1.55, 0.8, 0.9, 0.12, 0.42)
    b.use('brass'); for (let i = 0; i < 4; i++) b.at(1.12 + i * 0.12, 0.9, 0.27, () => b.lathe([[0.028, 0], [0.028, 0.14], [0.02, 0.16], [0.001, 0.165]], 10))
    // Slate panel with meters and knife switches
    b.use('bridge/teak', TEAK).box(0.95, 2.05, 1.12, 2.1, 0, 0.05, { skip: 'z' })
    b.use('gloss', 0x2c3236).box(1.0, 2.0, 1.17, 2.05, 0.05, 0.075, { skip: 'z', cut: 0.4 })
    b.use('brass')
    for (const x of [1.25, 1.75]) b.at(x, 1.82, 0.075, () => b.lathe([[0.135, 0], [0.135, 0.05], [0.12, 0.06]], seg * 2), 0, PI / 2)
    for (let i = 0; i < 3; i++) { const x = 1.2 + i * 0.3; b.box(x - 0.035, x + 0.035, 1.3, 1.325, 0.075, 0.11).box(x - 0.035, x + 0.035, 1.48, 1.505, 0.075, 0.11); b.at(x, 1.31, 0.1, () => { b.box(-0.022, -0.012, 0, 0.2, 0, 0.012).box(0.012, 0.022, 0, 0.2, 0, 0.012); b.use('gloss', 0x100e0c).rod([0, 0.2, 0.006], [0, 0.28, 0.006], 0.014, 8); b.use('brass') }, 0, i === 1 ? 0.7 : 0.05) }
    b.at(1.5, 1.58, 0.075, () => b.lathe([[0.03, 0], [0.03, 0.02], [0.02, 0.03], [0.001, 0.03]], 10), 0, PI / 2)
    b.tube([[1.5, 2.1, 0.04], [1.5, H, 0.04]], 0.016)
    b.solid(0, w, 0, 1, 0, d)
  }, -PI / 2)
  faces.put('amp', xw - 0.133, Y + 1.82, -5.47, 0.24, 0.24, [0.42, 0.2, 0.03], -PI / 2, 0, 0, seg * 2)
  faces.put('volt', xw - 0.133, Y + 1.82, -4.97, 0.24, 0.24, [0.45, 0.2, 0.03], -PI / 2, 0, 0, seg * 2)
  // --- bunk behind a curtain
  const x0 = X0 + 0.11, zb = Z0 + 0.12
  b.sky(0.05)
  b.use('bridge/teak', dim(TEAK, 0.85)).box(x0, 44.52, Y, Y + 0.42, zb, zb + 1.98, { skip: 'yxz', cut: 0.5 })
  b.tint(TEAK).box(44.48, 44.53, Y + 0.42, Y + 0.66, zb, zb + 0.5).box(44.48, 44.53, Y + 0.42, Y + 0.52, zb + 0.5, zb + 1.98, { turn: true })
  for (let i = 0; i < 2; i++) { b.tint(dim(TEAK, 1.05)).box(44.52, 44.54, Y + 0.1, Y + 0.36, zb + 0.08 + i * 0.95, zb + 0.95 + i * 0.95, { skip: 'x', turn: true }); b.use('brass').box(44.54, 44.555, Y + 0.24, Y + 0.26, zb + 0.44 + i * 0.95, zb + 0.6 + i * 0.95); b.use('bridge/teak') }
  const soft = (n: number, m: number, f: (u: number, v: number) => readonly [number, number, number]) => b.sheet(Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => f(i / n, j / m))))
  b.use('bridge/cloth', 0xf0ece0); soft(4, 3, (u, v) => [x0 + 0.05 + v * 0.7, Y + 0.62 + 0.07 * Math.sin(u * PI) * Math.sin(v * PI), zb + 0.06 + u * 0.42])
  b.use('bridge/cloth', 0x7c1e1a); soft(b.seg(14, 6), 6, (u, v) => [x0 + v * 0.77, Y + 0.56 + 0.045 * Math.sin(v * PI) + 0.012 * Math.sin(u * 19 + v * 5) - (v > 0.95 ? 0.07 : 0), zb + 0.42 + u * 1.54])
  b.use('bridge/cloth', 0xf0ece0); soft(3, 4, (u, v) => [x0 + v * 0.78, Y + 0.605 + 0.045 * Math.sin(v * PI), zb + 0.5 + u * 0.2])
  // Curtain with folds, drawn half way
  b.use('brass').rod([44.62, Y + 2.12, zb - 0.02], [44.62, Y + 2.12, zb + 2.05], 0.013, 8)
  b.use('bridge/teak', TEAK).box(x0, 44.66, Y, Y + H, zb + 2.0, zb + 2.05, { skip: 'yYx', cut: 0.5 })
  b.sky(0.12).use('bridge/cloth', 0x2f5a52)
  // Folds are drawn as pleats whose valleys are tinted dark.
  const n = b.seg(56, 28), L = 1.05, F = 9
  for (const out of [true, false]) {
    b.begin()
    const id: number[][] = []
    for (let j = 0; j <= 4; j++) {
      id.push([])
      for (let i = 0; i <= n; i++) {
        const u = i / n, v = j / 4, t = u * F * 2 * PI + 0.7 * Math.sin(u * 9), a = 0.03 + 0.035 * v, s = Math.sin(t), c = Math.cos(t) * a * 2 * PI * F / L, o = out ? 1 : -1
        b.tint(dim(0x35685f, (out ? 0.62 + 0.38 * s : 0.62 - 0.38 * s) * (1 - 0.15 * v)))
        id[j].push(b.v(44.62 + s * a, Y + 2.1 - v * 2.03 + 0.012 * s * v, zb + 2.0 - u * L * (1 + 0.05 * v), o, 0, o * c, u * 1.6, v * 2))
      }
    }
    for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const p = id[j][i], q = id[j + 1][i]; if (out) { b.tri(p, q, q + 1); b.tri(p, q + 1, p + 1) } else { b.tri(p, q + 1, q); b.tri(p, p + 1, q + 1) } }
  }
  b.use('brass'); for (let i = 0; i < 9; i++) b.at(44.62, Y + 2.115, zb + 1.97 - i * 0.115, () => b.tube(ring(0.022, 8), 0.004, 4, true))
  b.solid(x0, 44.6, Y, Y + 2, zb, zb + 2.05)
  // --- cupboard between bunk and desk
  b.sky(0.06).at(x0, Y, -3.44, () => {
    b.use('bridge/board', dim(BLUE, 0.9)).box(0, 1.0, 0, 2.05, 0, 0.22, { skip: 'yz', cut: 0.5 })
    for (let i = 0; i < 2; i++) b.at(0.03 + i * 0.475, 0.06, 0.22, () => panels(b, 0.465, 1.94, 1, 3, 'bridge/board', BLUE, { depth: 0.02, stile: 0.07 }))
    b.use('brass'); for (const x of [0.46, 0.54]) b.ball(x, 1.05, 0.255, 0.016, 8)
    b.use('bridge/teak', dim(TEAK, 0.7)).box(0.1, 0.5, 2.05, 2.28, 0.02, 0.2); b.use('bridge/cloth', 0x6a4f33).box(0.56, 0.94, 2.05, 2.2, 0.02, 0.2)
  }, PI / 2)
  // --- jacket and cap by the door
  b.sky(0.05).use('brass').rod([47.2, Y + 1.72, Z0 + 0.12], [47.2, Y + 1.75, Z0 + 0.22], 0.01).rod([47.5, Y + 1.72, Z0 + 0.12], [47.5, Y + 1.75, Z0 + 0.22], 0.01)
  b.use('bridge/cloth', 0x1b2233).at(47.2, Y + 0.95, Z0 + 0.22, () => { b.lathe([[0.2, 0], [0.18, 0.3], [0.21, 0.62], [0.17, 0.72], [0.05, 0.79]], 12, 1, 0.45); for (const s of [-1, 1]) b.tube([[s * 0.18, 0.68, 0], [s * 0.24, 0.4, 0.02], [s * 0.23, 0.12, 0.03]], 0.045, 7) })
  b.at(47.5, Y + 1.7, Z0 + 0.25, () => { b.lathe([[0.09, -0.02], [0.095, 0.03], [0.13, 0.07], [0.001, 0.085]], 12); b.use('gloss', 0x0c0c0d).box(-0.07, 0.07, -0.03, -0.02, 0.06, 0.13) }, 0, 0.9)
  // --- ceiling light
  const lx = 45.8, lz = -5.55
  b.use('brass').at(lx, Y + H - 0.12, lz, () => b.lathe([[0.1, -0.03], [0.11, 0], [0.05, 0.06], [0.03, 0.12]], seg * 2))
  b.use('lamp', 0xffd8b0).at(lx, Y + H - 0.15, lz, () => b.lathe([[0.001, -0.085], [0.055, -0.07], [0.092, -0.02], [0.095, 0]], seg * 2))
  b.lamp(lx, Y + H - 0.42, lz, 0.72, 0xffd9ac, 4.4)
}
/** Round soft light, additive. */
function halo(r: number, color: number, k: number) {
  const n = 20, p = [0, 0, 0], c = new T.Color(color).multiplyScalar(k), col = [c.r, c.g, c.b], idx: number[] = []
  for (const [q, f] of [[0.3, 0.32], [1, 0]]) for (let i = 0; i < n; i++) { const t = (i / n) * 2 * PI; p.push(Math.cos(t) * r * q, Math.sin(t) * r * q, 0); col.push(c.r * f, c.g * f, c.b * f) }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(0, 1 + i, 1 + j, 1 + i, 1 + n + i, 1 + n + j, 1 + i, 1 + n + j, 1 + j) }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx)
  return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false }))
}

export const radio: Zone = {
  id: 'radio', label: 'Funkraum', bounds: [ROOM.radio], margin: 12, seen: (p, from) => from === 'deck' && p.y > 17.5 && p.z < 0,
  *build(b, ctx) {
    const seg = b.seg(11, 7)
    faces = new Faces(b, 512, {
      clock: [0, 0, 192, 192, clockFace(11, 25)],
      amp: [192, 0, 160, 160, gaugeFace('AMPERES', 40, 0.55)],
      volt: [352, 0, 160, 160, gaugeFace('VOLTS', 160, 0.7)],
      net: [512, 0, 448, 320, netChart],
      log: [0, 192, 256, 170, (g, w, h) => { script('', 9, 5)(g, w / 2, h); g.translate(w / 2, 0); script('', 7, 91)(g, w / 2, h) }],
      form1: [256, 192, 120, 160, script('MARCONIGRAM', 8, 17)],
      form2: [380, 192, 120, 160, script('S.S. "TITANIC"', 7, 443, '#e8dcb8')],
      form3: [256, 356, 180, 130, script('ICE REPORT', 5, 2911, '#f2ead6')],
      mgy: [512, 330, 256, 122, mgy],
    })
    shell(b)
    yield
    deskAndSet(b, seg)
    yield
    rest(b, seg)
    b.part('radioFaces', 0, 0, 0, () => {}).add(faces.mesh('radio:faces'))
    const key = b.part('key', KEY.x, Y + 0.846, KEY.z + 0.024, () => {
      b.sky(0.06).use('brass').box(-0.009, 0.009, -0.005, 0.006, -0.075, 0.1)
      b.at(0, 0.006, 0.09, () => b.lathe([[0.007, 0], [0.007, 0.012]], 8))
      b.use('gloss', 0x0f0d0c).at(0, 0.016, 0.09, () => b.lathe([[0.012, 0], [0.026, 0.006], [0.026, 0.012], [0.012, 0.02], [0.001, 0.021]], 12))
    }, PI)
    key.rotation.order = 'YXZ'
    const spark = b.part('spark', SPARK.x, SPARK.y, SPARK.z, () => {
      b.use('radio/spark')
      for (let k = 0; k < 3; k++) b.tube([[-0.032, 0, 0], [-0.014, 0.008 * (k - 1) + 0.006, 0.006 * k], [0.002, 0.006 * (1 - k), -0.004], [0.016, 0.009 * (k - 1), 0.005], [0.032, 0, 0]], 0.0022, 4)
      b.ball(0, 0, 0, 0.007, 6)
    }, PI)
    const near = halo(0.2, 0x9fc0ff, 0.9), wall = halo(1.1, 0x6f9dff, 0.28)
    near.position.z = 0.03; wall.position.z = -(DZ - SPARK.z) + 0.03
    spark.add(near, wall)
    spark.visible = false
    b.interact({ id: 'key', x: KEY.x, y: KEY.y, z: KEY.z, r: 1.7, label: 'Morsetaste', on: () => sendMorse(ctx) })
    b.spot('radio', 45.8, Y, -6.55, PI / 2)
    b.spot('operator', DX - 1.95, Y, DZ - 1.2, PI / 2)
  },
  update(dt, ctx, b) {
    faces.update(ctx)
    if (!beat.length) return
    clock += dt
    let on = false
    for (let i = 0; i < beat.length; i += 2) if (clock >= beat[i] && clock < beat[i + 1]) on = true
    const { spark, key } = b.parts
    spark.visible = on
    // Crackle: the arc never looks the same twice.
    spark.scale.set(1, on && Math.random() < 0.5 ? -1 : 1, 1)
    key.rotation.x = on ? 0.045 : 0
    if (clock > beat[beat.length - 1] + 0.05) { beat = []; spark.visible = false; key.rotation.x = 0 }
  },
}
