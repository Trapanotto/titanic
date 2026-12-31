/** Sculpture and furniture of the grand staircase. */
import type { Builder } from '../core/kit.ts'
import { carved, cushion, frame, limb, loft, panel, pilaster, rect, sweep, turn, OAK, OAK_L, type P2, type P3 } from './stair-kit.ts'

const { cos, sin, PI, min, max } = Math
const BRONZE = 0xc4ae90, WOOD = 0xf2dcc0

/** Feathered wing spreading from the origin towards +x and up. */
function wing(b: Builder, size: number, m: number) {
  const n = b.seg(9, 5)
  for (const [row, len, y] of [[0, 1, 0], [1, 0.6, 0.03]] as const) for (let i = 0; i < n; i++) {
    const k = i / (n - 1), a = -0.95 + k * 1.75, l = size * len * (0.62 + 0.38 * sin(0.4 + k * 2.2)), c = size * 0.34 * (1 - k * 0.25)
    b.at(m * (0.02 + k * c * 0.5), y + k * size * 0.3, 0.012 * row - 0.01 - k * 0.01, () => b.at(0, l * 0.45, 0, () => b.ball(0, 0, 0, 1, b.seg(8, 5)), 0, 0, 0, [size * 0.075, l * 0.5, 0.014]), 0, 0, -m * (PI / 2 - 0.35 - a))
  }
}

/** Winged, draped figure about 1 m tall, facing +z and turned towards the clock on its m side (+1 right). */
function allegory(b: Builder, m: number, raise: boolean) {
  const s = [9, 16, 32, 48][b.q.tier], F = 0.13, fine = b.q.tier > 1
  // Robe: falling folds, a girdle, the weight on one leg.
  loft(b, [
    { x: -m * 0.05, y: 0, z: 0.02, rx: 0.2, rz: 0.13, fold: F }, { x: -m * 0.05, y: 0.06, z: 0.02, rx: 0.175, rz: 0.12, fold: F }, { x: -m * 0.03, y: 0.24, z: 0.02, rx: 0.145, rz: 0.115, fold: F },
    { x: -m * 0.005, y: 0.42, z: 0.025, rx: 0.14, rz: 0.11, fold: F * 0.7 }, { x: 0, y: 0.53, z: 0.02, rx: 0.13, rz: 0.1, fold: F * 0.4 }, { x: m * 0.01, y: 0.62, z: 0.015, rx: 0.088, rz: 0.076, fold: 0.03 },
    { x: m * 0.02, y: 0.7, z: 0.02, rx: 0.1, rz: 0.088, fold: 0.03 }, { x: m * 0.025, y: 0.765, z: 0.025, rx: 0.105, rz: 0.085 }, { x: m * 0.03, y: 0.83, z: 0.01, rx: 0.1, rz: 0.06 }, { x: m * 0.035, y: 0.865, z: 0.005, rx: 0.045, rz: 0.04 }, { x: m * 0.04, y: 0.91, z: 0.01, rx: 0.031, rz: 0.031 },
  ], s, 9, m)
  // Overskirt swag and girdle.
  b.at(0, 0, 0, () => b.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [-m * 0.15 + m * 0.3 * t, 0.5 - 0.16 * sin(t * PI) - 0.05 * t, 0.1 + 0.05 * sin(t * PI)] as P3 }), t => 0.014 + 0.018 * sin(t * PI), 6))
  b.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI * 2; return [m * 0.01 + cos(a) * 0.095, 0.615, 0.015 + sin(a) * 0.082] as P3 }), 0.009, 5)
  // Knee pushing through the cloth.
  b.at(m * 0.055, 0.31, 0.1, () => b.ball(0, 0, 0, 0.055, s >> 1, 2.6), 0, -0.12)
  // Head bent to the clock, hair in a knot.
  b.at(m * 0.055, 0.985, 0.02, () => { b.ball(0, 0, 0, 0.06, s, 1.2); b.ball(-m * 0.012, 0.018, -0.02, 0.064, s, 1.02); b.ball(-m * 0.055, 0.02, -0.045, 0.032, 8); 
    // Profile: brow, nose, lips and chin; waves of hair above the brow.
    b.at(0, -0.01, 0.055, () => b.ball(0, 0, 0, 0.0095, 6, 1.7), 0, -0.25)
    if (fine) { b.at(0, -0.034, 0.053, () => b.ball(0, 0, 0, 1, 6), 0, 0, 0, [0.013, 0.005, 0.007]); b.ball(0, -0.054, 0.042, 0.017, 7); for (const e of [-1, 1]) { b.at(e * 0.02, 0.012, 0.05, () => b.ball(0, 0, 0, 1, 6), 0, 0, -e * 0.15, [0.017, 0.005, 0.009]); b.tube([[0, 0.056, 0.042], [e * 0.035, 0.04, 0.042], [e * 0.056, 0.005, 0.02], [e * 0.05, -0.012, -0.02]], 0.013, 6) } }
  }, m * 0.6, 0.12, -m * 0.12)
  // Mantle from the shoulder across the breast.
  b.tube([[-m * 0.07, 0.85, 0.0], [-m * 0.055, 0.8, 0.075], [m * 0.02, 0.72, 0.105], [m * 0.09, 0.64, 0.08], [m * 0.12, 0.5, 0.05], [m * 0.13, 0.34, 0.06]], t => 0.014 + 0.017 * sin(0.3 + t * 2.6), b.seg(8, 5))
  if (raise) {
    limb(b, [[m * 0.115, 0.815, 0.015], [m * 0.25, 0.93, 0.05], [m * 0.44, 1.1, 0.03]], [0.036, 0.029, 0.02], 7)
    limb(b, [[-m * 0.06, 0.815, 0.03], [-m * 0.11, 0.66, 0.08], [m * 0.02, 0.58, 0.13]], [0.036, 0.028, 0.02], 7)
  } else {
    limb(b, [[m * 0.115, 0.81, 0.02], [m * 0.17, 0.67, 0.08], [m * 0.29, 0.7, 0.1]], [0.036, 0.029, 0.02], 7)
    limb(b, [[-m * 0.06, 0.81, 0.03], [-m * 0.13, 0.65, 0.05], [-m * 0.05, 0.53, 0.13]], [0.036, 0.028, 0.02], 7)
    b.at(m * 0.3, 0.7, 0.1, () => b.box(-0.075, 0.075, -0.1, 0.1, -0.012, 0.012), m * 0.5, -0.35)
  }
  b.at(-m * 0.05, 0.76, -0.05, () => wing(b, 0.52, -m))
}

/** Swag of leaves and fruit hanging between two points. */
function garland(b: Builder, a: P3, c: P3, sag: number, r = 0.03) {
  const t = b.q.tier, n = [8, 12, 20, 26][t], g = b.seg(7, 4)
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), k = r * (0.6 + 0.6 * sin(t * PI)), dir = Math.atan2(c[1] - a[1] - sag * 4 * (1 - 2 * t), c[0] - a[0]), s = [-1, 1, 0][i % 3]
    if (s) b.at(x, y, a[2] + k * 0.25, () => b.ball(0, 0, 0, k * 0.55, g, 2.3), 0, 0, dir - PI / 2 + s * 0.75)
    else b.ball(x, y, a[2] + k * 0.5, k * 0.62, g)
  }
}

const NUM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
/** Dial with Roman numerals; the hands are separate moving parts. */
function dial(b: Builder, R: number) {
  const s = b.seg(40, 20)
  b.use('paint', 0xf3ead2).at(0, 0, 0.05, () => b.disc(0, 0, 0, R, s), 0, PI / 2)
  b.tint(0x1d1712)
  const bar = (x0: number, y0: number, x1: number, y1: number, w: number) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = (-dy / l) * w, ny = (dx / l) * w; b.face([x0 + nx / 2, y0 + ny / 2, 0.053], [-nx, -ny, 0], [dx, dy, 0], 9) }
  for (let i = 0; i < 12; i++) b.at(0, 0, 0, () => {
    const h = R * 0.19, y = R * 0.68, g = R * 0.055, wd = (c: string) => (c === 'I' ? 1 : 2.1) * g, str = NUM[i]
    let x = -[...str].reduce((q, c) => q + wd(c), 0) / 2
    for (const c of str) {
      const k = wd(c), m = x + k / 2, e = g * 0.75
      if (c === 'I') bar(m, y, m, y + h, R * 0.03)
      else if (c === 'V') { bar(m - e, y + h, m, y, R * 0.034); bar(m, y, m + e, y + h, R * 0.018) }
      else { bar(m - e, y + h, m + e, y, R * 0.034); bar(m - e, y, m + e, y + h, R * 0.018) }
      x += k
    }
    bar(0, R * 0.91, 0, R * 0.965, R * 0.03)
  }, 0, 0, -i * PI / 6)
  if (b.q.tier) for (let i = 0; i < 60; i++) b.at(0, 0, 0, () => bar(0, R * 0.935, 0, R * 0.965, R * 0.01), 0, 0, -i * PI / 30)
  // Gilt bezel and a carved wreath.
  const circle = (r: number, z: number): P3[] => Array.from({ length: s }, (_, i) => [cos((i / s) * PI * 2) * r, sin((i / s) * PI * 2) * r, z])
  b.use('stair/gilt'); sweep(b, circle(R, 0), [[0.045, 0], [0.045, 0.04], [0.03, 0.07], [0.008, 0.074], [-0.006, 0.05]], { up: [0, 0, 1], closed: true })
  b.use('stair/oak', WOOD)
  const n = b.seg(30, 14)
  for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; b.at(cos(a) * (R + 0.075), sin(a) * (R + 0.075), 0.03, () => b.ball(0, 0, 0, 0.034, b.seg(7, 5), 1.7), 0, 0, a + (i % 2 ? 0.7 : -0.7)) }
}

/** "Honour and Glory Crowning Time". Local frame: x right, y up from the landing, z towards the room. */
export const CLOCK_Y = 1.8
export function honourAndGlory(b: Builder, half: number, shoulder: number) {
  const n = b.seg(28, 14), ar = 1.16, ay = 1.98, t = b.q.tier
  const arc = (r: number, z: number): P3[] => Array.from({ length: n + 1 }, (_, i) => [cos((i / n) * PI) * r, ay + sin((i / n) * PI) * r, z])
  b.use('stair/oak', 0xd8c4ac).face([-half, 0, 0], [half * 2, 0, 0], [0, shoulder, 0], [1.2, 0.8, 0.5, 0.4][t])
  // Arched field behind the figures, front and back.
  for (const [z, nz, r] of [[0.02, 1, ar], [-0.14, -1, ar + 0.14]] as const) {
    b.use('stair/oak', nz > 0 ? 0xb89c7e : OAK); b.begin(0, ay, z)
    const c = b.v(0, ay + 0.3, z, 0, 0, nz, 0, ay + 0.3), f = arc(r, z).map(p => b.v(p[0], p[1], z, 0, 0, nz, p[0], p[1])), g0 = b.v(-r, 0.86, z, 0, 0, nz, -r, 0.86), g1 = b.v(r, 0.86, z, 0, 0, nz, r, 0.86), all = [g1, ...f, g0]
    for (let i = 0; i < all.length; i++) { const p = all[i], q = all[(i + 1) % all.length]; if (nz > 0) b.tri(c, p, q); else b.tri(c, q, p) }
  }
  // Sunburst rays behind the clock.
  b.use('stair/oak', 0xcdb494)
  const rays = b.seg(44, 14)
  for (let i = 0; i <= rays; i++) { const a = (i / rays) * PI * 1.24 - 0.12 * PI, l = i % 2 ? 1.05 : 0.86; b.at(0, CLOCK_Y, 0.02, () => b.sheet([[[-0.009, 0.3, 0], [0, 0.3, 0.01], [0.009, 0.3, 0]], [[-0.017, l * 0.97, 0], [0, l, 0.012], [0.017, l * 0.97, 0]]]), 0, 0, a - PI / 2) }
  b.use('stair/oak', OAK_L)
  sweep(b, arc(ar, -0.14), [[0.14, 0], [0.14, 0.2], [0.115, 0.235], [0.09, 0.24], [0.075, 0.215], [0.02, 0.205], [0, 0.19], [-0.02, 0.17], [-0.02, 0.155]], { up: [0, 0, 1], caps: true })
  b.use('stair/gilt', 0xe6c484); for (let i = 1; i < n * 2; i++) if (t) { const a = (i / (n * 2)) * PI; b.ball(cos(a) * (ar + 0.045), ay + sin(a) * (ar + 0.045), 0.068, 0.017, 5) }
  // Keystone cartouche and palmette.
  b.use('stair/oak', WOOD)
  b.at(0, ay + ar + 0.08, 0.08, () => { b.ball(0, 0, 0, 0.1, b.seg(12, 8), 1.25); for (let i = -3; i <= 3; i++) b.at(0, 0.05, -0.02, () => b.at(0, 0.13, 0, () => b.ball(0, 0, 0, 1, 7), 0, 0, 0, [0.026, 0.1 - Math.abs(i) * 0.012, 0.025]), 0, 0, -i * 0.42) })
  // Pilasters, entablature and shelf.
  for (const m of [-1, 1]) { pilaster(b, m * 1.36, shoulder - 0.1, 0.3); pilaster(b, m * (half - 0.16), shoulder - 0.1, 0.24) }
  b.use('stair/carve', OAK_L); for (const m of [-1, 1]) carved(b, [m > 0 ? 1.52 : -half + 0.3, shoulder - 0.38, 0.012], [half - 1.82, 0, 0], [0, 0.24, 0])
  b.use('stair/oak', OAK)
  sweep(b, [[1.2, 0.84, 0], [-1.2, 0.84, 0]], [[0.09, 0], [0.09, 0.2], [0.06, 0.23], [0.02, 0.22], [0, 0.16], [-0.05, 0.1], [-0.08, 0.03], [-0.08, 0]], { up: [0, 0, 1], caps: true })
  for (const m of [-1, 1]) { const w = half - 1.86; b.use('stair/oak'); panel(b, m > 0 ? 1.56 : -1.56 - w, 0.16, w, 0.6); panel(b, m > 0 ? 1.56 : -1.56 - w, 0.92, w, shoulder - 1.4, OAK_L)
    b.use('stair/oak', WOOD); const c = m * (1.56 + w / 2); garland(b, [c - w * 0.3, 2.05, 0.03], [c + w * 0.3, 2.05, 0.03], 0.24, 0.036)
    for (const q of [-1, 1]) { b.ball(c + q * w * 0.3, 2.07, 0.03, 0.05, b.seg(8, 6)); garland(b, [c + q * w * 0.3, 2.04, 0.03], [c + q * w * 0.31, 1.66, 0.03], 0, 0.024) } }
  // Panel below: carved trophy.
  panel(b, -1.12, 0.14, 2.24, 0.6, OAK, true)
  b.use('stair/carve', OAK_L); carved(b, [-0.96, 0.26, 0.02], [1.92, 0, 0], [0, 0.36, 0])
  b.use('stair/oak', WOOD); b.at(0, 0.44, 0.04, () => { b.ball(0, 0, 0, 0.13, b.seg(16, 8), 1.15); garland(b, [-0.5, 0.1, 0], [-0.13, 0.05, 0], 0.09, 0.035); garland(b, [0.13, 0.05, 0], [0.5, 0.1, 0], 0.09, 0.035) })
  // Pedestal under the clock: globe between scrolls.
  b.at(0, 0.93, 0.12, () => {
    turn(b, [[0.2, 0], [0.2, 0.05], [0.15, 0.08], [0.13, 0.2], [0.17, 0.25], [0.17, 0.28]], b.seg(18, 10)); b.disc(0, 0.28, 0, 0.17, 12)
    b.ball(0, 0.4, 0, 0.135, b.seg(18, 10))
    for (const m of [-1, 1]) limb(b, [[m * 0.32, 0.02, 0], [m * 0.27, 0.16, 0], [m * 0.17, 0.2, 0.03], [m * 0.14, 0.34, 0.02], [m * 0.24, 0.42, 0]], [0.045, 0.035, 0.03, 0.026, 0.035], 7)
  })
  b.at(0, CLOCK_Y, 0.03, () => dial(b, 0.29))
  // Laurel crown held over Time.
  b.use('stair/gilt', 0xffd890)
  b.at(0, CLOCK_Y + 0.44, 0.09, () => { const k = b.seg(16, 10); for (let i = 0; i < k; i++) { const a = (i / k) * PI * 2; b.at(cos(a) * 0.12, sin(a) * 0.03, sin(a) * 0.05, () => b.ball(0, 0, 0, 0.02, 6, 2.1), 0, 0, -cos(a) * 0.5) } })
  b.use('stair/oak', WOOD)
  for (const m of [-1, 1]) b.at(m * 0.66, 0.93, 0.14, () => allegory(b, -m, m < 0), 0, 0, 0, 1.12)
}

/** Bronze cherub lifting a torch lamp; about 0.95 m with the flame. Faces +x. */
export function cherub(b: Builder) {
  const s = b.seg(16, 8)
  b.use('stair/gilt', BRONZE)
  turn(b, [[0.15, 0], [0.15, 0.03], [0.12, 0.05], [0.11, 0.09], [0.001, 0.1]], b.seg(20, 12))
  b.ball(0, 0.1, 0, 0.09, s, 0.6)
  limb(b, [[0.005, 0.36, 0.045], [0.045, 0.245, 0.05], [0.015, 0.15, 0.045]], [0.056, 0.043, 0.026], s >> 1); limb(b, [[0.015, 0.15, 0.045], [0.06, 0.14, 0.05]], [0.024, 0.017], 6)
  limb(b, [[-0.005, 0.36, -0.045], [0, 0.25, -0.075], [-0.085, 0.2, -0.085]], [0.056, 0.042, 0.026], s >> 1); limb(b, [[-0.085, 0.2, -0.085], [-0.1, 0.155, -0.085]], [0.024, 0.016], 6)
  loft(b, [{ x: 0, y: 0.31, z: 0, rx: 0.04, rz: 0.055 }, { x: 0, y: 0.345, z: 0, rx: 0.072, rz: 0.092 }, { x: 0.012, y: 0.41, z: 0, rx: 0.08, rz: 0.086 }, { x: 0.006, y: 0.48, z: 0, rx: 0.069, rz: 0.08 }, { x: 0, y: 0.545, z: -0.004, rx: 0.056, rz: 0.084 }, { x: 0, y: 0.58, z: -0.006, rx: 0.036, rz: 0.044 }, { x: 0.004, y: 0.61, z: -0.006, rx: 0.028, rz: 0.028 }], s)
  b.at(0.012, 0.665, -0.008, () => {
    b.ball(0, 0, 0, 0.07, s, 1.05); b.ball(0.067, -0.012, 0, 0.011, 5); b.ball(0.045, -0.024, 0.027, 0.026, 6); b.ball(0.045, -0.024, -0.027, 0.026, 6)
    const n = b.seg(26, 9); for (let i = 0; i < n; i++) { const a = i * 2.4, k = i / n, y = 0.075 - k * 0.095, r = Math.sqrt(max(0.0005, 0.0056 - y * y * 0.9)); if (cos(a) * r > 0.045 && y < 0.05) continue; b.ball(cos(a) * r - 0.008, y, sin(a) * r, 0.021, 5) }
  }, 0.25, 0, -0.1)
  limb(b, [[0, 0.55, -0.078], [0.035, 0.62, -0.135], [0.05, 0.735, -0.11]], [0.033, 0.027, 0.018], s >> 1)
  limb(b, [[0, 0.55, 0.078], [0.03, 0.46, 0.14], [0.085, 0.42, 0.1]], [0.033, 0.026, 0.017], s >> 1)
  b.tube([[0.085, 0.45, 0.11], [0.05, 0.36, 0.12], [-0.02, 0.33, 0.09], [-0.09, 0.35, 0], [-0.06, 0.3, -0.09], [-0.05, 0.16, -0.1]], t => 0.015 + 0.014 * sin(t * PI), 6)
  for (const m of [-1, 1]) b.at(-0.055, 0.5, m * 0.03, () => wing(b, 0.17, m), PI / 2 + m * 0.35)
  // Torch and flame-shaped globe.
  b.at(0.055, 0.66, -0.11, () => {
    turn(b, [[0.004, 0], [0.014, 0.03], [0.012, 0.12], [0.03, 0.17], [0.046, 0.185], [0.046, 0.2]], b.seg(12, 8))
    b.use('window', 0xffe6bc); const p: P2[] = [[0.03, 0.2], [0.058, 0.24], [0.062, 0.285], [0.045, 0.34], [0.018, 0.385], [0.001, 0.41]]; turn(b, p, b.seg(14, 8))
    b.use('lamp', 0xffe2ae).ball(0, 0.28, 0, 0.045, 8, 1.4)
  })
}

// ---- fittings and furniture ----------------------------------------------------------------
/** Ceiling bowl of cut crystal in a gilt mount; hangs from y = 0. */
export function bowl(b: Builder, R = 0.24) {
  const s = b.seg(24, 12)
  b.use('stair/gilt'); turn(b, [[R * 0.75, -0.075], [R + 0.025, -0.06], [R + 0.035, -0.035], [R + 0.01, -0.02], [R * 1.2, 0]], s)
  // Facets alternate in brightness like cut glass.
  const P: P2[] = [[0.012, -0.2], [R * 0.36, -0.19], [R * 0.68, -0.158], [R * 0.9, -0.11], [R * 0.97, -0.055]]
  b.use('window')
  for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < s; i++) {
    b.tint((i + j) % 2 ? [0xffe8c0, 0xffdcaa, 0xf4c68c, 0xe0a868][j] : [0xf2cf9c, 0xe8bd84, 0xd9a468, 0xc08a50][j])
    const q = (r: P2, k: number): P3 => { const a = (k / s) * PI * 2; return [cos(a) * r[0], r[1], sin(a) * r[0]] }, a = q(P[j], i), c = q(P[j], i + 1), d = q(P[j + 1], i + 1), e = q(P[j + 1], i), v = [a, c, d, e].map(o => b.v(o[0], o[1], o[2], 0, -1, 0, 0, 0))
    b.tri(v[0], v[2], v[1]); b.tri(v[0], v[3], v[2])
  }
  b.use('stair/gilt').ball(0, -0.205, 0, 0.022, 7)
}
const drop = (b: Builder, x: number, y: number, z: number, r: number, h: number, i: number) => { b.tint([0xfff4de, 0xe0b67c, 0xfffaf0][i % 3]); b.at(x, y, z, () => turn(b, [[0.0006, -h], [r, -h * 0.3], [0.0006, 0]], 4), i) }
/** Crystal lustre under the crown of the dome. Hangs from y = 0, about 1.5 m. */
export function lustre(b: Builder) {
  const n = b.seg(24, 12), t = b.q.tier
  b.use('stair/gilt'); b.rod([0, 0, 0], [0, -0.75, 0], 0.014, 6); b.ball(0, -0.7, 0, 0.055, 10)
  turn(b, [[0.3, -0.78], [0.33, -0.77], [0.33, -0.74], [0.3, -0.73]], b.seg(28, 14)); turn(b, [[0.6, -1.03], [0.635, -1.015], [0.635, -0.955], [0.6, -0.94]], b.seg(36, 18)); turn(b, [[0.6, -0.94], [0.6, -1.03]], b.seg(36, 18))
  b.use('window')
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2, c = cos(a), s = sin(a), k = t > 1 ? 7 : 4
    for (let j = 0; j < k; j++) { const f = (j + 0.5) / k, r = 0.31 + (0.61 - 0.31) * f; drop(b, c * r, -0.76 - 0.2 * f - 0.08 * sin(f * PI), s * r, 0.012 + 0.006 * f, 0.055, i + j) }
    drop(b, c * 0.62, -1.02, s * 0.62, 0.017, 0.12, i)
    if (t) for (let j = 0; j < k; j++) { const f = (j + 0.5) / k, r = 0.6 * cos(f * 1.35); drop(b, c * r, -1.05 - 0.34 * sin(f * 1.45), s * r, 0.013, 0.06, i + j) }
  }
  drop(b, 0, -1.4, 0, 0.035, 0.13, 0)
  b.use('lamp', 0xffe0ac); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; b.ball(cos(a) * 0.45, -0.98, sin(a) * 0.45, 0.032, 6, 1.4) }
}
/** Two-light gilt wall bracket at the origin of a wall frame. */
export function sconce(b: Builder) {
  b.use('stair/gilt'); b.at(0, 0, 0.012, () => b.ball(0, 0, 0, 1, b.seg(10, 5)), 0, 0, 0, [0.036, 0.105, 0.02])
  for (const m of [-1, 1]) {
    b.tube([[0, -0.03, 0.02], [m * 0.05, -0.07, 0.07], [m * 0.115, -0.05, 0.1], [m * 0.125, 0.02, 0.1]], 0.008, b.q.tier ? 5 : 3)
    if (b.q.tier) b.cyl(m * 0.125, 0.02, 0.1, 0.014, 0.03, 0.02, 7)
    b.use('window', 0xfff0d4).at(m * 0.125, 0.04, 0.1, () => { turn(b, [[0.024, 0], [0.043, 0.035]], b.seg(12, 6)); b.tint(0xffdfae); turn(b, [[0.043, 0.035], [0.045, 0.07]], b.seg(12, 6)); b.tint(0xe6b980); turn(b, [[0.045, 0.07], [0.06, 0.115]], b.seg(12, 6)) }); b.use('stair/gilt')
  }
}
const seatLegs = (b: Builder, w: number, d: number, h: number) => { b.use('stair/oak', 0x8a6a52); for (const x of [-1, 1]) for (const z of [-1, 1]) b.at(x * (w / 2 - 0.05), 0, z * (d / 2 - 0.05), () => b.lathe(b.q.tier ? [[0.016, 0], [0.022, 0.03], [0.014, 0.05], [0.026, h * 0.8], [0.03, h]] : [[0.016, 0], [0.03, h]], b.seg(8, 4))) }
/** Armchair or sofa facing +z, `w` wide. */
export function seat(b: Builder, w: number, tint: number) {
  const d = 0.72, h = 0.2, n = max(1, Math.round((w - 0.24) / 0.62)), cw = (w - 0.26) / n
  seatLegs(b, w, d, h)
  b.use('stair/oak', 0x9a765a).box(-w / 2 + 0.02, w / 2 - 0.02, h, h + 0.07, -d / 2 + 0.03, d / 2 - 0.02, { skip: 'yY' })
  b.use('stair/cloth', tint)
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.13 + cw * (i + 0.5); cushion(b, x, h + 0.05, 0.05, cw - 0.01, 0.2, d - 0.16); b.at(x, h + 0.2, -d / 2 + 0.13, () => cushion(b, 0, 0, 0, cw - 0.01, 0.56, 0.17, 0.4), 0, -0.16) }
  for (const m of [-1, 1]) { cushion(b, m * (w / 2 - 0.075), h + 0.02, 0.01, 0.15, 0.42, d - 0.06, 0.3) }
  b.use('stair/oak', 0x9a765a)
  sweep(b, Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [w / 2 - 0.04 - (w - 0.08) * k, h + 0.74 + 0.07 * sin(k * PI), -d / 2 + 0.02] as P3 }), [[0.03, 0], [0.03, 0.035], [0, 0.05], [-0.03, 0.035], [-0.03, 0]], { caps: true })
}
export function table(b: Builder, r = 0.36) {
  b.use('stair/oak', 0x8a6650); turn(b, [[0.2, 0], [0.19, 0.03], [0.06, 0.07], [0.035, 0.2], [0.05, 0.38], [0.03, 0.52], [0.1, 0.62]], b.seg(14, 8))
  turn(b, [[r - 0.03, 0.62], [r, 0.63], [r, 0.65], [r - 0.012, 0.66]], b.seg(28, 14)).disc(0, 0.66, 0, r - 0.012, b.seg(28, 14))
}
/** Kentia palm in a glazed pot, about 1.9 m. */
export function palm(b: Builder, seed: number) {
  const t = b.q.tier, R = (i: number) => { const v = sin(seed * 91.7 + i * 37.13) * 43758.5; return v - Math.floor(v) }
  b.use('gloss', 0x2f5a5a); turn(b, [[0.15, 0], [0.17, 0.03], [0.16, 0.06], [0.22, 0.24], [0.23, 0.34], [0.26, 0.37], [0.26, 0.4], [0.22, 0.4]], b.seg(20, 10)); if (t) b.use('stair/gilt'), turn(b, [[0.232, 0.29], [0.237, 0.3], [0.234, 0.312]], b.seg(20, 10))
  b.use('matte', 0x2a1c12).disc(0, 0.37, 0, 0.23, 10)
  const n = [8, 9, 13, 16][t], m = [6, 9, 15, 20][t]
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + R(i) * 0.5, l = 1.0 + R(i + 50) * 0.45 + 0.25 * (1 - i / n), el = 1.45 - (i / n) * 0.6, ca = cos(a), sa = sin(a), pts: P3[] = []
    for (let k = 0; k <= 8; k++) { const f = k / 8, r = l * (f * cos(el) + 0.45 * f * f), y = 0.38 + l * (f * sin(el) * 1.25 - 0.62 * f * f * f); pts.push([ca * r, y, sa * r]) }
    b.use('stair/leaf', 0x9aa060); b.tube(t ? pts : pts.filter((_, k) => k % 2 === 0), q => 0.009 * (1 - q * 0.8), t > 1 ? 4 : 3)
    for (let k = 2; k <= m; k++) {
      const f = 0.22 + 0.78 * (k / m), q = min(7, Math.floor(f * 8)), g = f * 8 - q, A = pts[q], C = pts[q + 1], p: P3 = [A[0] + (C[0] - A[0]) * g, A[1] + (C[1] - A[1]) * g, A[2] + (C[2] - A[2]) * g]
      const L = 0.4 * sin(0.35 + f * 2.5) + 0.05, w = [0.034, 0.025, 0.02, 0.017][t]
      for (const s of [-1, 1]) {
        b.tint([0xffffff, 0xd4e8b4, 0xb2cc94][(k + i) % 3])
        const dx = -sa * s * 0.8 + ca * 0.6, dz = ca * s * 0.8 + sa * 0.6, dy = -0.3 - R(k + i * 9) * 0.35, mx = p[0] + dx * L * 0.5, my = p[1] + dy * L * 0.28, mz = p[2] + dz * L * 0.5
        b.begin(p[0], p[1], p[2])
        const v = [b.v(p[0], p[1], p[2], 0, 1, 0, 0, 0), b.v(mx - ca * w, my, mz - sa * w, ca * -0.4, 0.9, sa * -0.4, 0, 0), b.v(mx + ca * w, my, mz + sa * w, ca * 0.4, 0.9, sa * 0.4, 0, 0), b.v(p[0] + dx * L, p[1] + dy * L, p[2] + dz * L, dx * 0.4, 0.8, dz * 0.4, 0, 0)]
        b.tri(v[0], v[1], v[2]); b.tri(v[2], v[1], v[3])
      }
    }
  }
}
/** Rug lying on y = 0 with the pattern stretched over it. */
export function rug(b: Builder, w: number, l: number) {
  b.use('stair/rug').begin(0, 0, 0)
  const n = b.seg(6, 3), f: number[][] = []
  for (let j = 0; j <= n; j++) { f.push([]); for (let i = 0; i <= n; i++) f[j].push(b.v((i / n - 0.5) * w, 0.012, (0.5 - j / n) * l, 0, 1, 0, i / n, j / n)) }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { b.tri(f[j][i], f[j][i + 1], f[j + 1][i + 1]); b.tri(f[j][i], f[j + 1][i + 1], f[j + 1][i]) }
}
/** Glazed oak notice board in a wall frame; x, y = lower left corner. */
export function noticeBoard(b: Builder, w: number, h: number) {
  b.use('matte', 0x27442f).face([0, 0, 0.02], [w, 0, 0], [0, h, 0], 0.8)
  b.use('stair/oak', OAK_L); sweep(b, rect(0, 0, w, h, 0), [[0.05, 0], [0.05, 0.05], [0.02, 0.07], [-0.02, 0.045], [-0.03, 0.02]], { up: [0, 0, 1], closed: true })
  frame(b, w * 0.2, h + 0.06, w * 0.6, 0.12); b.use('stair/gilt').face([w * 0.23, h + 0.08, 0.012], [w * 0.54, 0, 0], [0, 0.08, 0], 9)
  const paper = (x: number, y: number, pw: number, ph: number, lines: number) => {
    b.use('matte', 0xf0e6cc).face([x, y, 0.024], [pw, 0, 0], [0, ph, 0], 9); b.tint(0x3a3028)
    b.face([x + pw * 0.25, y + ph * 0.86, 0.026], [pw * 0.5, 0, 0], [0, ph * 0.045, 0], 9)
    for (let i = 0; i < lines; i++) b.face([x + pw * 0.12, y + ph * (0.76 - i * 0.68 / lines), 0.026], [pw * (0.55 + 0.22 * ((i * 7) % 3) / 2), 0, 0], [0, ph * 0.012, 0], 9)
  }
  paper(w * 0.08, h * 0.3, w * 0.36, h * 0.6, 11); paper(w * 0.52, h * 0.52, w * 0.4, h * 0.38, 7); paper(w * 0.54, h * 0.12, w * 0.3, h * 0.32, 6)
}
/** Upright piano facing +z. */
export function piano(b: Builder) {
  const O = 0xb08a68, w = 1.46
  b.use('stair/oak', O)
  b.box(-w / 2, w / 2, 0.06, 1.24, -0.3, 0.02, { skip: 'z' }); b.box(-w / 2 - 0.03, w / 2 + 0.03, 1.24, 1.275, -0.33, 0.05)
  for (const m of [-1, 1]) { b.box(m * w / 2 - 0.05, m * w / 2 + 0.05, 0, 0.72, 0.02, 0.33); b.box(m * w / 2 - 0.05, m * w / 2 + 0.05, 0.6, 0.84, 0.02, 0.36) }
  b.box(-w / 2, w / 2, 0.6, 0.67, 0.02, 0.34)
  b.at(0, 0, 0.02, () => { panel(b, -w / 2 + 0.08, 0.84, 0.36, 0.34, O); panel(b, -0.22, 0.84, 0.44, 0.34, O); panel(b, w / 2 - 0.44, 0.84, 0.36, 0.34, O); panel(b, -w / 2 + 0.1, 0.14, w - 0.2, 0.4, O) })
  b.use('gloss', 0xf4ecd8).box(-w / 2 + 0.06, w / 2 - 0.06, 0.67, 0.71, 0.16, 0.33, { skip: 'yz' })
  b.tint(0x14110f); const n = 36; for (let i = 0; i < n; i++) if (b.q.tier && [0, 1, 3, 4, 5].includes(i % 7)) { const x = -w / 2 + 0.08 + ((i + 0.68) / n) * (w - 0.16); b.box(x, x + 0.016, 0.71, 0.722, 0.16, 0.26, { skip: 'yz', cut: 9 }) }
  b.use('stair/gilt'); for (const m of [-1, 1]) { b.tube([[m * 0.5, 1.02, 0.03], [m * 0.5, 0.98, 0.1], [m * 0.5, 1.02, 0.14]], 0.008, 5); b.use('window', 0xffe2b4).cyl(m * 0.5, 1.03, 0.14, 0.01, 0.012, 0.09, 6); b.use('stair/gilt') }
  b.at(0, 0, 0.72, () => { seatLegs(b, 0.6, 0.36, 0.42); b.use('stair/cloth', 0x6a2024); cushion(b, 0, 0.41, 0, 0.6, 0.11, 0.36) })
}
