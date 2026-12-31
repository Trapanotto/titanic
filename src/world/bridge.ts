/** Wheelhouse and open navigating bridge. */
import type { Zone } from '../core/world.ts'
import type { Builder } from '../core/kit.ts'
import type { PersonOpts } from './people.ts'
import { FRONT, FRONT_SPANS, HEAD, SIDE_SPANS, SILL, TOP, Y, buildShell, shellLamps, type Span } from './bridgeShell.ts'
import { Faces, PI, arcText, clockFace, dim, gaugeFace, grating, panels, ring, script } from './bridgeKit.ts'
import { material } from '../core/kit.ts'

material('bridge/pane', { kind: 'glass', color: 0xcfe0e4, rough: 0.04, opacity: 0.09 })

const TEAK = 0xe6c096, WHITE = 0xf1ecdf
/** Suggested figures. */
export const PEOPLE: PersonOpts[] = [
  { kind: 'captain', x: 69.35, y: Y, z: -5.3, yaw: 0.15, pose: 'stand', seed: 1 },
  { kind: 'officer', x: 67.7, y: Y, z: 3.9, yaw: -0.3, pose: 'stand', seed: 21 },
  { kind: 'officer', x: 69.8, y: Y, z: 9.2, yaw: 0, pose: 'stand', seed: 22 },
  { kind: 'sailor', x: 63.62, y: Y, z: 0, yaw: 0, pose: 'work', seed: 31 },
  { kind: 'officer', x: 68.1, y: Y, z: -9, yaw: 1.57, pose: 'walk', seed: 23, path: [[68.1, -11.6], [68.1, -7.8]], speed: 0.7 },
]
const TELE_X = 69.35, TELE_Z = [-3, -1.5, 0, 1.5, 3]
/** Lever angles from the top, clockwise as seen from aft: stop, slow, half, full ahead … */
const ORDERS = [0, 40, 80, 120, 80, 0, -40, -80, -40]
const tele = TELE_Z.map((_, i) => ({ at: i % 2 ? 3 : 0, now: 0, to: 0 }))
/** Order on the three engine telegraphs for the story (120 full ahead, -120 full astern); without a value back to the free tour's own. */
export const order = (deg?: number) => { for (const i of [1, 2, 3]) tele[i].to = deg ?? ORDERS[tele[i].at] }
const helm = { now: 0, to: 0, t: 0 }
let faces: Faces

const engineDial = (words: string[], centre: string) => (g: CanvasRenderingContext2D, w: number) => {
  const c = w / 2
  g.fillStyle = '#f5f1e4'; g.fillRect(0, 0, w, w)
  for (let i = 0; i < 9; i++) {
    const t = ((i - 0.5) / 9) * 2 * PI - PI / 2
    g.fillStyle = i === 0 ? '#c8372a' : i > 3 && i < 6 ? '#e9dfc0' : '#f5f1e4'
    g.beginPath(); g.moveTo(c, c); g.arc(c, c, w * 0.47, t, t + (2 * PI) / 9); g.fill()
  }
  g.strokeStyle = '#14110e'; g.lineWidth = w * 0.01
  for (let i = 0; i < 9; i++) {
    const t = ((i - 0.5) / 9) * 2 * PI
    g.beginPath(); g.moveTo(c + Math.sin(t) * w * 0.2, c - Math.cos(t) * w * 0.2); g.lineTo(c + Math.sin(t) * w * 0.47, c - Math.cos(t) * w * 0.47); g.stroke()
    g.fillStyle = i === 0 ? '#fff' : '#14110e'
    const s = words[i].split(' ')
    s.forEach((l, k) => { g.font = `700 ${w * (s.length > 1 ? 0.056 : 0.088)}px Georgia,serif`; arcText(g, l, c, c, w * (s.length > 1 ? 0.415 - k * 0.08 : 0.365), (i / 9) * 2 * PI, s.length > 1 ? (k ? 0.15 : 0.12) : 0.2) })
  }
  g.beginPath(); g.arc(c, c, w * 0.47, 0, 7); g.stroke()
  g.fillStyle = '#f5f1e4'; g.beginPath(); g.arc(c, c, w * 0.2, 0, 7); g.fill(); g.stroke()
  g.fillStyle = '#14110e'; g.font = `700 ${w * 0.05}px Georgia,serif`
  arcText(g, centre, c, c, w * 0.155, 0, 0.65)
}
const chart = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#e8dfc4'; g.fillRect(0, 0, w, h)
  g.strokeStyle = '#b9ac88'; g.lineWidth = 1
  for (let i = 1; i < 14; i++) { g.beginPath(); g.moveTo((i / 14) * w, 0); g.lineTo((i / 14) * w, h); g.stroke() }
  for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(0, (i / 9) * h); g.lineTo(w, (i / 9) * h); g.stroke() }
  const land = (p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] * w, p[i + 1] * h); g.closePath(); g.fillStyle = '#cdb887'; g.fill(); g.strokeStyle = '#5b4a2c'; g.lineWidth = 2; g.stroke() }
  land([0, 0, 0.16, 0, 0.2, 0.12, 0.27, 0.2, 0.25, 0.3, 0.19, 0.27, 0.15, 0.36, 0.2, 0.42, 0.13, 0.5, 0.07, 0.6, 0.05, 0.8, 0, 0.95])
  land([0.29, 0.22, 0.34, 0.2, 0.36, 0.3, 0.33, 0.36, 0.28, 0.33])
  land([0.84, 0.18, 0.89, 0.1, 0.93, 0.2, 0.96, 0.32, 0.9, 0.36, 0.86, 0.3]); land([0.78, 0.22, 0.82, 0.2, 0.83, 0.3, 0.78, 0.33])
  land([1, 0.4, 0.93, 0.44, 0.95, 0.56, 0.88, 0.6, 0.86, 0.8, 0.92, 0.9, 1, 0.86])
  g.strokeStyle = '#8c1d12'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0.79 * w, 0.34 * h); g.quadraticCurveTo(0.6 * w, 0.36 * h, 0.4 * w, 0.56 * h); g.lineTo(0.09 * w, 0.58 * h); g.stroke()
  g.beginPath(); g.arc(0.385 * w, 0.565 * h, 6, 0, 7); g.stroke()
  g.strokeStyle = '#6a7b86'; g.lineWidth = 1.5
  for (let i = 0; i < 16; i++) { const t = (i / 16) * 2 * PI; g.beginPath(); g.moveTo(0.6 * w, 0.74 * h); g.lineTo(0.6 * w + Math.cos(t) * h * (i % 4 ? 0.13 : 0.2), 0.74 * h + Math.sin(t) * h * (i % 4 ? 0.13 : 0.2)); g.stroke() }
  g.beginPath(); g.arc(0.6 * w, 0.74 * h, h * 0.13, 0, 7); g.stroke()
  g.fillStyle = '#2d2418'; g.font = `600 ${h * 0.07}px Georgia,serif`; g.fillText('NORTH ATLANTIC OCEAN', 0.55 * w, 0.1 * h)
  g.font = `italic ${h * 0.045}px Georgia,serif`; g.fillText('Westward Track', 0.6 * w, 0.47 * h)
}
const compass = (g: CanvasRenderingContext2D, w: number) => {
  const c = w / 2
  g.fillStyle = '#f6f1e2'; g.fillRect(0, 0, w, w); g.fillStyle = g.strokeStyle = '#17130f'
  for (let i = 0; i < 32; i++) {
    const t = (i / 32) * 2 * PI, l = i % 8 === 0 ? 0.4 : i % 4 === 0 ? 0.33 : i % 2 === 0 ? 0.26 : 0.2, k = 0.1
    g.beginPath(); g.moveTo(c + Math.sin(t) * w * l, c - Math.cos(t) * w * l); g.lineTo(c + Math.sin(t + k) * w * 0.12, c - Math.cos(t + k) * w * 0.12); g.lineTo(c, c); g.fill()
  }
  g.lineWidth = w * 0.012; g.beginPath(); g.arc(c, c, w * 0.46, 0, 7); g.stroke()
  g.font = `700 ${w * 0.09}px Georgia,serif`; ;['N', 'O', 'S', 'W'].forEach((l, i) => arcText(g, l, c, c, w * 0.42, (i * PI) / 2 + 0.13, 0.1))
}
const plate = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#6d4a16'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6a953'; g.fillRect(4, 4, w - 8, h - 8)
  g.fillStyle = '#2a1a08'; g.font = `700 ${h * 0.3}px Georgia,serif`; g.fillText('R.M.S. TITANIC', w / 2, h * 0.36)
  g.font = `600 ${h * 0.16}px Georgia,serif`; g.fillText('HARLAND & WOLFF · BELFAST · 1912', w / 2, h * 0.7)
}
const course = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#1c1713'; g.fillRect(0, 0, w, h); g.fillStyle = '#efe8d4'; g.font = `600 ${h * 0.17}px Georgia,serif`
  g.fillText('STEERING COURSE', w / 2, h * 0.24); g.font = `700 ${h * 0.4}px Georgia,serif`; g.fillText('N 71° W', w / 2, h * 0.65)
}

/** Daylight share. With shadows the sun is blocked properly and the room may take in more sky. */
const lit = (b: Builder, v: number) => b.sky(b.q.shadow ? Math.min(1, v * 1.75) : v)

/** Inner face of a wheelhouse wall in local XY facing +z. Teak panels, windows, doors. */
function inner(b: Builder, spans: readonly Span[], o: number, sky: number) {
  const t = 0.12
  const fill = (a: number, c: number) => {
    const w = c - a
    lit(b, sky * 0.6).at(a - o, 0, 0, () => panels(b, w, SILL, Math.max(1, Math.round(w / 0.6)), 1, 'bridge/teak', TEAK))
  }
  let last = spans[0][0]
  const solid = (a: number, c: number) => { fill(a, c); lit(b, sky * 0.7).at(a - o, SILL, 0, () => panels(b, c - a, TOP - SILL, Math.max(1, Math.round((c - a) / 0.6)), 1, 'bridge/teak', TEAK)) }
  for (const [a, c, kind] of spans) {
    if (a > last) solid(last, a)
    last = c
    const A = a - o, C = c - o
    if (kind === 'wall') { solid(a, c); continue }
    if (kind === 'win') fill(a, c)
    const y0 = kind === 'win' ? SILL : 0, y1 = kind === 'win' ? HEAD : 2.2
    lit(b, sky).use('bridge/teak', TEAK)
    b.box(A, C, y1, TOP, 0, 0.018, { skip: 'zYxX', turn: true })
    b.face([A, y1, -t], [C - A, 0, 0], [0, 0, t], 0.8, true)
    b.face([A, y0, 0], [0, 0, -t], [0, y1 - y0, 0]); b.face([C, y0, -t], [0, 0, t], [0, y1 - y0, 0])
    // Architrave
    b.tint(dim(TEAK, 1.08))
    b.box(A - 0.0, A + 0.055, y0, y1, 0, 0.04, { skip: 'zy' }).box(C - 0.055, C, y0, y1, 0, 0.04, { skip: 'zy' }).box(A, C, y1 - 0.055, y1 + 0.03, 0, 0.045, { skip: 'zxX', turn: true })
    if (kind === 'win') {
      b.box(A, C, SILL - 0.03, SILL + 0.012, -t, 0.09, { turn: true, skip: 'z' })
      b.box(A + 0.055, C - 0.055, SILL + 0.6, SILL + 0.63, -0.075, -0.045, { skip: 'xX', turn: true })
      lit(b, 1).use('bridge/pane').face([A, SILL, -0.06], [C - A, 0, 0], [0, HEAD - SILL, 0], 3)
    } else {
      b.use('brass').box(A, C, 0.012, 0.022, -t, 0, { skip: 'yxX' })
    }
  }
}
function *wheelhouse(b: Builder, seg: number) {
  const x0 = 60.62, x1 = 66.38, z = 5.88
  // Floor, ceiling, walls
  lit(b, 0.5).use('bridge/floor', 0xc99a72).face([60.5, Y + 0.012, 6], [6, 0, 0], [0, 0, -12], 0.55)
  lit(b, 0.6).use('bridge/board', WHITE).face([x0, Y + TOP - 0.01, -z], [x1 - x0, 0, 0], [0, 0, 2 * z], 0.55, true)
  lit(b, 0.2).use('paint', 0xe9e2d0)
  for (let k = -4; k <= 4; k++) b.box(x0, x1, Y + TOP - 0.15, Y + TOP, k * 1.3 - 0.05, k * 1.3 + 0.05, { skip: 'YxX', cut: 0.6 })
  b.at(x1, Y, 0, () => inner(b, FRONT_SPANS, 0, 0.7), -PI / 2)
  yield
  b.at(0, Y, z, () => inner(b, SIDE_SPANS.map(([a, c, k]) => [-c, -a, k] as Span).reverse(), 0, 0.65), PI)
  b.at(0, Y, -z, () => inner(b, SIDE_SPANS, 0, 0.65))
  yield
  lit(b, 0.5).at(x0, Y, z, () => { panels(b, 5.2, TOP, 8, 2, 'bridge/teak', TEAK); b.at(6.56, 0, 0, () => panels(b, 5.2, TOP, 8, 2, 'bridge/teak', TEAK)) }, PI / 2)
  // Closed door to the chart room
  b.at(x0, Y, 0.68, () => {
    b.use('bridge/teak', dim(TEAK, 0.8)).box(0, 1.36, 0, TOP, -0.02, 0.01, { skip: 'z', cut: 0.6 })
    b.at(0.18, 0.02, 0.012, () => panels(b, 1, 2.1, 2, 3, 'bridge/teak', dim(TEAK, 1.1), { stile: 0.1 }))
    b.use('bridge/teak', dim(TEAK, 1.1)).box(0.06, 0.18, 0, 2.2, 0, 0.06).box(1.18, 1.3, 0, 2.2, 0, 0.06).box(0.04, 1.32, 2.12, 2.26, 0, 0.07, { turn: true })
    b.use('brass').ball(1.08, 1.0, 0.075, 0.032, 10); b.box(1.05, 1.11, 0.9, 1.1, 0.03, 0.042)
    faces.put('clock', 60.7, Y + 2.52, 0, 0.36, 0.36, [0.5, 0.35, 0.05], PI / 2, 0, 0, seg * 2)
    b.at(0.68, 2.52, 0.0, () => b.lathe([[0.22, 0], [0.22, 0.06], [0.2, 0.085], [0.18, 0.078]], seg * 2), 0, PI / 2)
  }, PI / 2)
  // Cornice and skirting
  lit(b, 0.45).use('bridge/teak', dim(TEAK, 0.9))
  for (const s of [-1, 1]) b.box(x0, x1, Y + TOP - 0.1, Y + TOP, s > 0 ? z - 0.06 : -z, s > 0 ? z : -z + 0.06, { skip: 'YxX', turn: true, cut: 0.8 })
  b.box(x0, x0 + 0.06, Y + TOP - 0.1, Y + TOP, -z, z, { skip: 'Yz', turn: true, cut: 0.8 }).box(x1 - 0.06, x1, Y + TOP - 0.1, Y + TOP, -z, z, { skip: 'Yz', turn: true, cut: 0.8 })
  // Small ceiling lamps
  for (const [lx, lz] of [[62.4, -3.6], [62.4, 3.6]]) {
    b.use('brass').at(lx, Y + TOP - 0.1, lz, () => b.lathe([[0.11, -0.06], [0.1, -0.02], [0.04, 0.02], [0.03, 0.1]], seg))
    b.use('lamp', 0xd8a878).ball(lx, Y + TOP - 0.17, lz, 0.075, 10)
    b.lamp(lx, Y + TOP - 0.35, lz, 0.85, 0xffd3a2, 5.2)
  }
  // Collision: walls with the openings of the plan
  const side = (zz: number) => { b.wall(60.5, zz, 62.55, zz, Y, Y + TOP); b.wall(63.85, zz, 66.5, zz, Y, Y + TOP) }
  side(5.94); side(-5.94)
  b.wall(x0, -6, x0, 6, Y, Y + TOP)
  for (const s of [-1, 1]) b.wall(66.44, s * 6, 66.44, s * 2.25, Y, Y + TOP)
  b.wall(66.44, -0.95, 66.44, 0.95, Y, Y + TOP)
}
function helmStand(b: Builder, seg: number) {
  const hx = 64.75, hy = Y + 1.08
  grating(b, 63.0, 64.45, Y + 0.012, -0.75, 0.75)
  // Telemotor: cast base, column, cylinder head
  lit(b, 0.6).at(65.12, Y, 0, () => {
    b.use('brass', 0xe8e0d0).lathe([[0.3, 0.012], [0.3, 0.05], [0.24, 0.09], [0.16, 0.16], [0.125, 0.3], [0.115, 0.78], [0.15, 0.84], [0.17, 0.88], [0.17, 1.26], [0.15, 1.3], [0.08, 1.34], [0.03, 1.36], [0.03, 1.4], [0.001, 1.42]], seg * 2)
    b.use('brass')
    for (const y of [0.9, 1.24]) b.at(0, y, 0, () => b.lathe([[0.17, -0.02], [0.19, -0.012], [0.19, 0.012], [0.17, 0.02]], seg * 2))
    b.at(-0.36, 1.08, 0, () => b.lathe([[0.055, 0], [0.06, 0.03], [0.06, 0.2], [0.085, 0.22], [0.085, 0.3]], seg), 0, 0, -PI / 2)
    for (const s of [-1, 1]) {
      b.at(0, 0.5, s * 0.15, () => b.lathe([[0.001, -0.3], [0.045, -0.29], [0.045, 0.52], [0.03, 0.55], [0.001, 0.56]], seg))
      b.tube([[0, 0.2, s * 0.15], [0, 0.06, s * 0.17], [0, 0.03, s * 0.3], [0.1, 0.02, s * 0.45]], 0.018)
    }
    b.at(-0.17, 1.18, 0.0, () => b.at(0, 0, 0, () => b.lathe([[0.075, 0], [0.08, 0.03], [0.07, 0.035]], seg), 0, 0, PI / 2))
  })
  faces.put('pressure', 65.12 - 0.207, Y + 1.18, 0, 0.14, 0.14, [0.7, 0.4, 0.03], -PI / 2, 0, 0, seg)
  // Wheel
  const g = b.part('wheel', hx, hy, 0, () => {
    lit(b, 0.6)
    const n = Math.max(24, seg * 3)
    b.use('bridge/teak', 0xf0c89a)
    for (const s of [-1, 1]) b.tube(ring(0.5, n, s * 0.016), 0.03, 7, true)
    b.tube(ring(0.545, n), 0.03, 7, true)
    b.at(0, 0, 0, () => b.lathe([[0.001, -0.06], [0.09, -0.055], [0.12, -0.03], [0.12, 0.03], [0.09, 0.055], [0.001, 0.06]], seg * 2), 0, PI / 2)
    for (let i = 0; i < 10; i++) b.at(0, 0, 0, () => b.lathe([[0.022, 0.1], [0.03, 0.14], [0.018, 0.2], [0.026, 0.3], [0.018, 0.4], [0.026, 0.46], [0.024, 0.56], [0.018, 0.59], [0.03, 0.65], [0.031, 0.7], [0.022, 0.76], [0.001, 0.775]], Math.max(6, seg >> 1)), 0, 0, (i / 10) * 2 * PI)
    b.use('brass')
    b.at(0, 0, 0, () => b.lathe([[0.001, -0.075], [0.06, -0.07], [0.075, -0.06], [0.075, 0.06], [0.06, 0.07], [0.03, 0.09], [0.001, 0.095]], seg * 2), 0, PI / 2)
    for (const s of [-1, 1]) b.tube(ring(0.52, n, s * 0.045), 0.007, 5, true)
    // King spoke
    b.at(0, 0.69, 0, () => b.lathe([[0.033, -0.03], [0.036, 0], [0.033, 0.03]], 10))
  }, -PI / 2)
  g.rotation.z = 0
  b.solid(64.7, 65.42, Y, Y + 1.3, -0.45, 0.45)
  b.lamp(64.0, Y + 1.9, 0, 0.32, 0xffdcb8, 2.6)
  b.lamp(63.2, Y + 2.3, 0, 0.26, 0xffd0a0, 5.5)
  // Binnacle
  b.at(65.86, Y, 0, () => {
    lit(b, 0.6).use('bridge/teak', dim(TEAK, 0.95)).lathe([[0.27, 0.012], [0.27, 0.08], [0.215, 0.13], [0.2, 0.5], [0.19, 0.86], [0.23, 0.92], [0.23, 0.98]], 8)
    b.use('brass')
    for (const y of [0.1, 0.9]) b.at(0, y, 0, () => b.lathe([[0.2, -0.02], [0.235, -0.01], [0.235, 0.01], [0.2, 0.02]], 8))
    b.lathe([[0.2, 0.98], [0.21, 1.0], [0.21, 1.1], [0.205, 1.12]], seg * 2)
    // Hood with its slanting window facing the helmsman
    b.lathe([[0.2, 1.12], [0.195, 1.2], [0.17, 1.29], [0.11, 1.355], [0.04, 1.38], [0.03, 1.42], [0.001, 1.43]], seg * 2)
    b.at(-0.16, 1.22, 0, () => { b.box(-0.03, 0.05, -0.1, 0.09, -0.11, 0.11) }, 0, 0, -0.35)
    b.use('iron').box(-0.03, 0.03, 0.96, 1.0, -0.42, 0.42)
    b.use('gloss', 0x7a1810).ball(0, 1.1, -0.36, 0.105, seg); b.use('gloss', 0x125030).ball(0, 1.1, 0.36, 0.105, seg)
    b.use('brass').at(0.2, 1.05, 0.14, () => b.lathe([[0.04, 0], [0.045, 0.12], [0.02, 0.16]], 8))
  })
  faces.put('compass', 65.86 - 0.198, Y + 1.233, 0, 0.19, 0.15, [0.85, 0.45, 0.06], -PI / 2, -0.35)
  b.solid(65.6, 66.3, Y, Y + 1.4, -0.42, 0.42)
}
function furniture(b: Builder, seg: number) {
  // --- chart table, port aft
  lit(b, 0.5).at(60.62, Y + 0.012, -3.15, () => {
    // Local: x runs to port, z into the room.
    const W = 2.5, D = 1.05
    b.use('bridge/teak', dim(TEAK, 0.85)).box(0, W, 0, 0.08, 0.04, D - 0.05, { skip: 'yz' }).box(0.03, W - 0.03, 0.08, 0.88, 0, D - 0.03, { skip: 'yYz', cut: 0.6 })
    b.tint(TEAK).box(-0.03, W + 0.03, 0.88, 0.925, 0, D + 0.02, { skip: 'z', turn: true, cut: 0.5 })
    for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) {
      const a = 0.08 + i * 1.2, y = 0.12 + j * 0.15
      b.use('bridge/teak', dim(TEAK, 1.05)).box(a, a + 1.12, y, y + 0.135, D - 0.03, D - 0.01, { skip: 'z', turn: true })
      b.use('brass')
      for (const k of [0.28, 0.84]) b.box(a + k - 0.05, a + k + 0.05, y + 0.05, y + 0.075, D - 0.01, D + 0.012, { skip: 'z' })
    }
    b.use('bridge/teak', dim(TEAK, 0.9)).box(0, W, 0.925, 1.0, 0, 0.03, { skip: 'yz' })
    // Ruler, dividers, books, brass lamp
    b.use('bridge/teak', 0x2c2018).at(1.62, 0.93, 0.62, () => b.box(-0.24, 0.24, 0.004, 0.012, -0.03, 0.03), 0.5)
    b.use('brass').rod([0.7, 0.935, 0.55], [0.86, 0.935, 0.66], 0.005).rod([0.7, 0.935, 0.55], [0.88, 0.935, 0.6], 0.005)
    ;[0x5a1d18, 0x1f3350, 0x274030, 0x6a4a22, 0x1c1c1e, 0x5a1d18].forEach((c, i) => b.use('bridge/cloth', c).box(2.05 + i * 0.062, 2.108 + i * 0.062, 0.925, 1.16 + (i % 3) * 0.03, 0.05, 0.24))
    b.at(0.32, 0.925, 0.3, () => {
      b.use('brass').lathe([[0.09, 0], [0.09, 0.015], [0.02, 0.04], [0.012, 0.36]], seg)
      b.tube([[0, 0.34, 0], [0.02, 0.44, 0.03], [0.12, 0.47, 0.12]], 0.01)
      b.at(0.13, 0.36, 0.13, () => { b.lathe([[0.15, 0], [0.12, 0.06], [0.04, 0.12], [0.02, 0.13]], seg); b.use('lamp', 0xffd0a0).ball(0, 0.035, 0, 0.04, 8) })
    })
    b.lamp(0.6, 1.28, 0.45, 1.3, 0xffcf96, 2.8)
    b.solid(0, W, 0, 1, 0, D)
  }, PI / 2)
  faces.put('chart', 61.16, Y + 0.942, -4.4, 1.7, 0.85, [0.85, 0.3, 0.02], PI / 2, -PI / 2, 0)
  faces.put('log', 61.42, Y + 0.945, -3.42, 0.3, 0.4, [0.5, 0.3, 0.02], PI / 2, -PI / 2, 0.25)
  faces.put('course', 60.66, Y + 1.75, -4.4, 0.62, 0.36, [0.55, 0.35, 0.03], PI / 2)
  b.use('bridge/teak', dim(TEAK, 0.7)).box(60.62, 60.655, Y + 1.53, Y + 1.97, -4.75, -4.05)

  // --- telephones, a row of four
  lit(b, 0.5)
  const phone = b.proto(() => {
    lit(b, 0.5).use('bridge/teak', dim(TEAK, 0.8)).box(-0.13, 0.13, -0.24, 0.24, 0, 0.13, { skip: 'z' }).box(-0.15, 0.15, -0.27, -0.24, 0, 0.16, { skip: 'z' })
    b.use('brass')
    b.at(0, 0.06, 0.12, () => b.lathe([[0.022, 0], [0.024, 0.07], [0.04, 0.13], [0.085, 0.19], [0.095, 0.2]], seg), 0, PI / 2 + 0.25)
    b.at(-0.17, 0.12, 0.07, () => b.lathe([[0.045, -0.12], [0.03, -0.09], [0.018, 0], [0.018, 0.08], [0.028, 0.1]], 8))
    for (const s of [-1, 1]) b.ball(s * 0.055, 0.29, 0.06, 0.045, 8)
    b.tube([[-0.17, -0.02, 0.07], [-0.16, -0.32, 0.08], [-0.05, -0.36, 0.05], [0, -0.26, 0.03]], 0.007)
    b.box(-0.05, 0.05, -0.17, -0.12, 0.13, 0.136)
  })
  for (let i = 0; i < 4; i++) b.stamp(phone, 60.65, Y + 1.5, -1.2 - i * 0.48, PI / 2)

  // --- flags locker, starboard aft
  b.at(60.63, Y + 0.012, 5.72, () => {
    const W = 2.5, H = 1.75, D = 0.36, nx = 9, ny = 6
    lit(b, 0.45).use('bridge/teak', dim(TEAK, 0.3)).face([0, 0.1, 0.05], [W, 0, 0], [0, H - 0.1, 0])
    b.tint(TEAK).box(-0.04, W + 0.04, H, H + 0.05, 0, D + 0.03, { skip: 'z', turn: true }).box(0, W, 0, 0.12, 0, D, { skip: 'zy', turn: true })
    for (let i = 0; i <= nx; i++) b.box((i / nx) * W - 0.012, (i / nx) * W + 0.012, 0.12, H, 0.05, D, { skip: 'zyY', cut: 0.7 })
    for (let j = 1; j < ny; j++) b.box(0, W, 0.12 + (j / ny) * (H - 0.12) - 0.01, 0.12 + (j / ny) * (H - 0.12) + 0.01, 0.05, D - 0.005, { skip: 'zxX', turn: true, cut: 0.9 })
    const col = [0xa8231a, 0xe8e2d2, 0x1d3a78, 0xd8a722, 0x1b1b1d]
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const k = (i * 7 + j * 5) % 11, x = ((i + 0.5) / nx) * W, y = 0.12 + ((j + 0.42) / ny) * (H - 0.12)
      if (k === 3) continue
      b.use('bridge/cloth', col[(i * 3 + j * 2) % 5]).at(x, y, 0.08, () => { b.lathe([[0.075, 0], [0.078, 0.2], [0.06, 0.235]], 7); b.tint(col[(i + j * 3 + 1) % 5]).lathe([[0.06, 0.235], [0.03, 0.245], [0.001, 0.24]], 7) }, 0, PI / 2)
    }
    b.solid(0, W, 0, H, 0, D)
  }, PI / 2)
  // Rolled charts and a lifebuoy
  b.use('paint', 0xe6dcc2)
  for (let i = 0; i < 4; i++) b.rod([60.72 + i * 0.075, Y + 1.86, 3.5 + i * 0.05], [60.72 + i * 0.075, Y + 1.86, 4.5 + i * 0.09], 0.034, 8)
  b.use('paint', 0xf2efe6).at(60.72, Y + 1.72, 2.55, () => {
    b.tube(ring(0.27, 20), 0.062, 8, true); b.use('bridge/cloth', 0xb02a1e)
    for (let i = 0; i < 4; i++) { const t = (i + 0.5) * PI / 2; b.at(Math.cos(t) * 0.27, Math.sin(t) * 0.27, 0, () => b.lathe([[0.068, -0.05], [0.068, 0.05]], 8), 0, 0, t) }
  }, PI / 2)
  // Oilskins on brass hooks
  for (const [i, c] of [0xc89a35, 0x20221f, 0xc08f2c].entries()) {
    const cz = 1.15 + i * 0.34
    b.use('brass').rod([60.64, Y + 1.72, cz], [60.72, Y + 1.74, cz], 0.012)
    b.use('gloss', c).at(60.77, Y + 0.6, cz, () => {
      b.lathe([[0.155, 0], [0.15, 0.3], [0.125, 0.7], [0.14, 0.86], [0.12, 0.96], [0.06, 1.03], [0.035, 1.12], [0.01, 1.14]], 12, 0.5, 1)
      b.tint(dim(c, 0.82))
      for (const s of [-1, 1]) b.tube([[0, 0.95, s * 0.09], [0.01, 0.8, s * 0.155], [0.02, 0.5, s * 0.165], [0.03, 0.34, s * 0.15]], 0.045, 7)
      b.tint(dim(c, 0.55)).box(0.07, 0.074, 0.02, 0.9, -0.006, 0.006)
    })
  }
  // Settee under the forward starboard windows, cabinet to port with signal lamps
  lit(b, 0.6)
  b.use('bridge/teak', dim(TEAK, 0.85)).box(65.7, 66.37, Y, Y + 0.38, 3, 5.6, { skip: 'yX', cut: 0.6 })
  b.use('bridge/cloth', 0x3c1512)
  for (let i = 0; i < 3; i++) b.box(65.68, 66.33, Y + 0.38, Y + 0.48, 3.02 + i * 0.86, 3.86 + i * 0.86, { cut: 0.4 })
  b.solid(65.68, 66.4, Y, Y + 0.5, 3, 5.6)
  b.at(66.37, Y, -5.5, () => {
    b.use('bridge/teak', dim(TEAK, 0.85)).box(0, 2.3, 0, 0.88, 0, 0.42, { skip: 'yz', cut: 0.6 }); b.tint(TEAK).box(-0.02, 2.32, 0.88, 0.92, 0, 0.46, { turn: true, skip: 'z' })
    b.at(0, 0.06, 0.42, () => panels(b, 2.3, 0.78, 4, 1, 'bridge/teak', TEAK))
    b.use('brass').box(0.25, 1.15, 0.92, 1.1, 0.1, 0.26)
    for (let i = 0; i < 6; i++) b.use('lamp', i === 4 ? 0x992010 : 0x6a5030).ball(0.35 + i * 0.14, 1.04, 0.26, 0.022, 6)
    b.use('brass').at(1.75, 0.92, 0.22, () => b.lathe([[0.1, 0], [0.1, 0.03], [0.06, 0.05], [0.055, 0.16], [0.09, 0.2], [0.001, 0.22]], seg))
    b.solid(0, 2.3, 0, 1, 0, 0.46)
  }, -PI / 2)
  // Barometer and builder's plate between door and window
  b.use('brass').at(60.64, Y + 1.72, -3.0, () => b.lathe([[0.13, 0], [0.13, 0.05], [0.115, 0.06]], seg * 2), 0, 0, -PI / 2)
  faces.put('baro', 60.705, Y + 1.72, -3.0, 0.22, 0.22, [0.5, 0.35, 0.03], PI / 2, 0, 0, seg)
  faces.put('plate', 60.66, Y + 2.52, -1.9, 0.6, 0.2, [0.5, 0.35, 0.02], PI / 2)
}
function telegraphs(b: Builder, seg: number) {
  const stand = b.proto(() => {
    lit(b, 0.75).use('brass')
    b.lathe([[0.21, 0], [0.21, 0.025], [0.19, 0.045], [0.12, 0.075], [0.085, 0.13], [0.068, 0.22], [0.062, 0.55], [0.07, 0.72], [0.095, 0.77], [0.095, 0.79], [0.07, 0.81], [0.075, 0.9]], seg)
    // Drum with bevelled rims
    b.at(0, 1.08, 0, () => b.lathe([[0.18, -0.092], [0.205, -0.1], [0.222, -0.085], [0.222, -0.066], [0.205, -0.055], [0.205, 0.055], [0.222, 0.066], [0.222, 0.085], [0.205, 0.1], [0.18, 0.092]], seg * 2), 0, PI / 2)
    b.at(0, 0.44, 0.0, () => b.lathe([[0.066, -0.02], [0.08, -0.01], [0.08, 0.01], [0.066, 0.02]], seg))
    for (let i = 0; i < 4; i++) { const t = (i + 0.5) * PI / 2; b.ball(Math.cos(t) * 0.165, 0.045, Math.sin(t) * 0.165, 0.016, 6) }
    b.lathe([[0.04, 1.28], [0.045, 1.3], [0.03, 1.33], [0.001, 1.345]], 8)
  })
  TELE_Z.forEach((z, i) => {
    b.stamp(stand, TELE_X, Y, z, -PI / 2)
    const dial = i % 2 || i === 2 ? 'engine' : 'dock'
    faces.put(dial, TELE_X - 0.094, Y + 1.08, z, 0.38, 0.38, [0.62, 0.5, 0.05], -PI / 2, 0, 0, seg * 2)
    faces.put(dial, TELE_X + 0.094, Y + 1.08, z, 0.38, 0.38, [0.62, 0.5, 0.05], PI / 2, 0, 0, seg)
    b.solid(TELE_X - 0.17, TELE_X + 0.17, Y, Y + 1.3, z - 0.17, z + 0.17)
    b.part(i === 2 ? 'telegraph' : 'telegraph' + (i < 2 ? i + 1 : i), TELE_X, Y + 1.08, z, () => {
      lit(b, 0.5).use('brass')
      for (const s of [-1, 1]) {
        b.box(-0.014, 0.014, -0.03, 0.31, s * 0.112 - 0.005, s * 0.112 + 0.005)
        b.at(0, 0, s * 0.105, () => b.lathe([[0.001, -0.02], [0.028, -0.016], [0.032, 0], [0.028, 0.016], [0.001, 0.02]], 10), 0, PI / 2)
      }
      b.box(-0.014, 0.014, 0.3, 0.325, -0.117, 0.117)
      b.use('gloss', 0x1b130d).at(0, 0.32, 0, () => b.lathe([[0.012, 0], [0.016, 0.03], [0.026, 0.08], [0.022, 0.12], [0.001, 0.135]], 8))
    }, -PI / 2)
  })
  // Glasses box, megaphone and speaking tubes along the front
  lit(b, 0.6)
  for (const z of [-4.9, 4.9]) b.use('bridge/teak', dim(TEAK, 0.95)).box(70.2, 70.43, Y + 0.62, Y + 0.86, z - 0.34, z + 0.34, { skip: 'X' })
  b.use('brass')
  for (const z of [-0.75, 0.75]) b.tube([[70.38, Y, z], [70.38, Y + 0.8, z], [70.33, Y + 0.93, z], [70.22, Y + 1.0, z]], t => 0.018 + 0.03 * Math.max(0, t - 0.8) * 5, 8)
  // Ship's bell under the beam
  b.at(67.3, Y + 2.32, -5.6, () => b.lathe([[0.14, 0], [0.115, 0.06], [0.085, 0.16], [0.075, 0.24], [0.03, 0.28], [0.02, 0.36]], seg * 2))
  grating(b, 67.7, 68.95, Y + 0.004, -3.75, 3.75, 0xd6c6a8)
}

export const bridge: Zone = {
  id: 'bridge', label: 'Kommandobrücke', bounds: [[60.5, 66.5, Y, Y + 3, -6, 6], [66.5, FRONT + 0.1, Y, Y + 3, -14, 14]], margin: 45, seen: (p, from) => from === 'stair' ? Math.abs(p.z) > 5.4 : from === 'deck' && (p.y > 17.5 || p.x > 62),
  *build(b, ctx) {
    const seg = b.seg(12, 7)
    faces = new Faces(b, 768, {
      engine: [0, 0, 384, 384, engineDial(['STOP', 'SLOW', 'HALF', 'FULL', 'STAND BY', 'FINISHED ENGINES', 'FULL', 'HALF', 'SLOW'], 'ENGINES')],
      dock: [384, 0, 384, 384, engineDial(['STOP', 'SLACK AWAY', 'HOLD ON', 'LET GO', 'ALL CLEAR', 'NOT CLEAR', 'MAKE FAST', 'HEAVE AWAY', 'SLOW ASTERN'], 'DOCKING')],
      compass: [768, 0, 256, 256, compass],
      clock: [768, 256, 192, 192, clockFace(10, 10)],
      chart: [0, 384, 640, 320, chart],
      log: [640, 384, 128, 176, script('LOG BOOK', 11, 71)],
      course: [768, 448, 256, 144, course],
      plate: [640, 592, 256, 84, plate],
      baro: [896, 592, 128, 128, gaugeFace('BAROMETER', 32, 0.72)],
      pressure: [640, 676, 90, 90, gaugeFace('LBS', 300, 0.6)],
    })
    buildShell(b)
    yield
    shellLamps(b)
    yield* wheelhouse(b, seg)
    helmStand(b, seg)
    yield
    furniture(b, seg)
    yield
    telegraphs(b, seg)
    // Visible to all: boat deck planking belongs to the deck module, walking area is repeated here.
    b.floor(60.5, FRONT, -6.2, 6.2, Y); b.floor(66.2, FRONT + 0.1, -14.1, 14.1, Y)
    b.part('bridgeFaces', 0, 0, 0, () => {}).add(faces.mesh('bridge:faces'))

    tele.forEach((t, i) => { t.now = t.to = ORDERS[t.at]; b.parts[i === 2 ? 'telegraph' : 'telegraph' + (i < 2 ? i + 1 : i)].rotation.z = (-t.now * PI) / 180 })
    TELE_Z.forEach((z, i) => b.interact({
      id: i === 2 ? 'telegraph' : 'telegraph' + (i < 2 ? i + 1 : i), x: TELE_X, y: Y + 1.1, z, r: 1.5, label: 'Maschinentelegraf',
      on: () => { const t = tele[i]; t.at = (t.at + 1) % ORDERS.length; t.to = ORDERS[t.at]; ctx.sound.play('telegraph', { x: TELE_X, y: Y + 1.1, z }) },
    }))
    b.interact({ id: 'wheel', x: 64.75, y: Y + 1.1, z: 0, r: 1.7, label: 'Steuerrad', on: () => { helm.to += helm.to > 0.5 ? -4.2 : 4.2; ctx.sound.play('creak', { volume: 0.15, x: 64.75, y: Y + 1.1, z: 0 }) } })
    b.spot('bridge', 66.95, Y, -1.5, 0)
    b.spot('wheel', 63.1, Y, 0, 0)
    b.spot('captain', 69.35, Y, -5.3, 0.15)
  },
  update(dt, ctx, b) {
    faces.update(ctx)
    tele.forEach((t, i) => {
      if (Math.abs(t.to - t.now) < 0.02) return
      t.now += (t.to - t.now) * (1 - Math.exp(-dt * 5))
      b.parts[i === 2 ? 'telegraph' : 'telegraph' + (i < 2 ? i + 1 : i)].rotation.z = (-t.now * PI) / 180
    })
    helm.t += dt
    helm.now += (helm.to - helm.now) * (1 - Math.exp(-dt * 1.6))
    // The helmsman's constant small corrections.
    b.parts.wheel.rotation.z = -helm.now + Math.sin(helm.t * 0.23) * 0.09 + Math.sin(helm.t * 0.61) * 0.03
  },
}
