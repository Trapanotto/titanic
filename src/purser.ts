import type * as T from 'three'
import { panels } from './ceilings.ts'
import { Craft, brass, cream, half, lit, pi, sides, type Tick } from './craft.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { company } from './company.ts'
import { enamel } from './yard.ts'
import { cabinet, desk, enquiry, safe } from './purserWork.ts'
import {
  chair,
  clock,
  door,
  ink,
  ivory,
  oak,
  pendant,
  rail,
  telegram,
  trim,
  walnut,
} from './wirelessWorkshop.ts'

function wainscot(k: Craft, span: number, H: number, service = false) {
  const m = service ? walnut : oak,
    n = Math.ceil(span / 1.046),
    w = span / n
  k.box(service ? 0xddd4bd : 0xe6dcc2, 0, H * 0.5, 0.047, span, H, 0.094)
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w - span / 2
    k.box(m, x, 0.497, 0.117, w, 0.962, 0.041)
    k.box(service ? '0' : '2', x, 0.513, 0.137, w - 0.121, 0.656, 0.024)
    trim(k, x, 0.513, 0.154, w - 0.141, 0.643, rail, 0.033, 0.025)
    trim(k, x, 0.513, 0.169, w - 0.187, 0.594, 0xb08f55, 0.009, 0.013)
    if (!service) {
      k.box('3', x, 1.746, 0.112, w - 0.073, 1.266, 0.038)
      trim(k, x, 1.746, 0.129, w - 0.088, 1.268, cream, 0.043, 0.066)
      k.box(cream, x + w / 2, 1.746, 0.137, 0.073, 1.472, 0.083)
    }
  }
  for (const [y, b, d] of [
    [0.086, 0.162, 0.182],
    [0.901, 0.047, 0.181],
    [0.984, 0.071, 0.208],
    [H - 0.265, 0.054, 0.135],
    [H - 0.167, 0.132, 0.211],
    [H - 0.077, 0.075, 0.243],
  ]) {
    k.box(m, 0, y, d / 2, span, b, d)
    k.box(service ? rail : brass, 0, y + b * 0.5, d - 0.006, span, 0.012, 0.018)
  }
}
function walls(k: Craft, f: Floor, W: number, L: number, H: number) {
  k.box('10/3/4', 0, -0.083, 0, W * 2, 0.166, L * 2)
  k.box('11/4/2', 0, 0.002, (L + 0.161) * 0.5, W * 2, 0.004, L - 0.161)
  k.box('9/2/2', -1.084, 0.002, -2.082, 4.013, 0.004, 3.284)
  k.box(panels(W * 2, L * 2, 1.6), 0, H + 0.061, 0, W * 2, 0.122, L * 2)
  const end = new Craft(),
    rear = new Craft()
  wainscot(rear, W * 2, H, true)
  k.merge(rear, 0, 0, -L)
  wainscot(end, W * 2, H)
  k.merge(end, 0, 0, L, pi)
  door(k, 0, L - 0.206, H, 'FIRST CLASS')
  for (const s of sides) {
    const publicSide = new Craft(),
      workSide = new Craft()
    wainscot(publicSide, L - 0.282, H)
    wainscot(workSide, L + 0.282, H, true)
    k.merge(publicSide, s * W, 0, (L + 0.282) / 2, -s * half)
    k.merge(workSide, s * W, 0, (-L + 0.282) / 2, -s * half)
  }
  // The enquiry clerk and purser can meet directly through the side door.
  const x = 1.064
  for (const [l, r] of [
    [-L, -2.426],
    [-1.216, 0.267],
  ]) {
    const a = new Craft(),
      w = r - l
    wainscot(a, w, H, true)
    for (const s of sides) k.merge(a, x, 0, (l + r) / 2, s * half)
    f.add(x, (l + r) / 2, 0.368, w)
  }
  // The partition ends behind the counter: a cased post instead of raw plaster,
  // and the keys of the cabins on the face that shows through the grille.
  k.box(walnut, x, H / 2, 0.29, 0.31, H, 0.07)
  for (const y of [0.2, 1.02, H - 0.3]) k.box(walnut, x, y, 0.293, 0.36, 0.09, 0.1)
  for (const [y, h] of [
    [0.61, 0.6],
    [(H + 0.76) / 2, H - 1.55],
  ])
    for (const s of sides) k.box(brass, x + s * 0.1, y, 0.327, 0.01, h, 0.006)
  k.box('2', x, (H + 0.76) / 2, 0.325, 0.17, H - 1.65, 0.01)
  for (const s of sides) {
    const rack = new Craft()
    rack.box(walnut, 0, 1.66, 0.012, 1.18, 1.02, 0.024)
    rack.box(0x294837, 0, 1.66, 0.026, 1.1, 0.94, 0.008)
    for (let i = 0; i < 5; i++) {
      rack.box(walnut, 0, 1.29 + i * 0.19, 0.036, 1.1, 0.016, 0.02)
      for (let j = 0; j < 11; j++) {
        const u = -0.49 + j * 0.098
        rack.rod(brass, [u, 1.262 + i * 0.19, 0.03], [u, 1.262 + i * 0.19, 0.058], 0.004, 6)
        if ((i * 7 + j * 5) % 6 === 0) continue
        rack.box((i + j) % 4 ? brass : ivory, u, 1.222 + i * 0.19, 0.052, 0.026, 0.05, 0.005)
      }
    }
    k.merge(rack, x + s * 0.097, 0, -0.47, s * half)
  }
  k.box(walnut, x, 2.103, -1.821, 0.403, 0.139, 1.275)
  k.box('5', x, (H + 2.173) / 2, -1.821, 0.136, H - 2.173, 1.232)
  k.box(enamel('PURSER'), x + 0.221, 2.107, -1.821, 0.703, 0.126, 0.031, half)
  for (const s of sides) {
    k.box(walnut, x, 1.063, -1.821 + s * 0.626, 0.408, 2.127, 0.079)
    k.box(brass, x + 0.211, 1.063, -1.821 + s * 0.626, 0.023, 2.127, 0.009)
  }
}
function notices(k: Craft, W: number) {
  const a = new Craft()
  a.box(walnut, 0, 1.674, 0.038, 1.673, 1.163, 0.087)
  a.box(0x294837, 0, 1.674, 0.09, 1.536, 1.031, 0.035)
  trim(a, 0, 1.674, 0.123, 1.554, 1.047, brass, 0.013, 0.024)
  a.box(enamel('WHITE STAR LINE'), 0, 2.038, 0.124, 0.984, 0.151, 0.027)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.458
    a.box(ivory, x, 1.534, 0.121, 0.399, 0.534, 0.017)
    a.box(enamel(['BATHS', 'DECK CHAIRS', 'MARCONI'][i + 1], true), x, 1.72, 0.137, 0.366, 0.079, 0.012)
    for (let j = 0; j < 7; j++)
      a.box(0x877967, x - 0.018, 1.637 - j * 0.051, 0.136, 0.275 - 0.039 * (j % 3), 0.009, 0.004)
    for (const d of sides) a.ball(brass, x + 0.172 * d, 1.781, 0.143, 0.012)
  }
  k.merge(a, W - 0.14, 0, 2.17, -half)
}
export function purser(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  f.spawn = { x: 0, z: L - 1.7, yaw: 0, pitch: -0.057 }
  f.region[3] = L - 0.127
  walls(k, f, W, L, H)
  enquiry(k, f, root, ticks, W, H)
  cabinet(k, 2.084, -L + 0.163, 1.532, true)
  f.add(2.084, -L + 0.365, 1.732, 0.741)
  cabinet(k, -2.568, -L + 0.162, 0.749, false)
  f.add(-2.568, -L + 0.381, 0.883, 0.726)
  safe(k, 0.352, -L + 0.182)
  f.add(0.352, -L + 0.604, 1.061, 1.094)
  desk(k, -1.175, -2.962)
  f.add(-1.175, -2.962, 1.877, 0.858)
  chair(k, -0.628, -2.288, 0.027, true)
  f.add(-0.628, -2.277, 0.438, 0.401)
  clock(k, -1.143, 1.986, -L + 0.122, 1.418)
  notices(k, W)
  const writing = new Craft()
  writing.box(walnut, 0, 0.786, 0.343, 1.592, 0.073, 0.699)
  writing.box(0x274735, 0, 0.826, 0.353, 1.377, 0.006, 0.531)
  for (const d of sides)
    for (const v of [0.102, 0.61]) {
      writing.tube(oak, d * 0.691, 0.385, v, 0.039, 0.769, 1.216)
      writing.tube(brass, d * 0.691, 0.029, v, 0.048, 0.052)
    }
  ink(writing, -0.448, 0.828, 0.268)
  telegram(writing, -0.091, 0.829, 0.405, 0.132, 3)
  telegram(writing, 0.423, 0.829, 0.268, -0.135, 8)
  k.merge(writing, -W + 0.153, 0, 2.189, half)
  f.add(-W + 0.413, 2.189, 0.929, 1.624)
  chair(k, -1.861, 2.296, 1.656, true)
  f.add(-1.861, 2.296, 0.475, 0.46)
  const a = new Craft()
  a.box(oak, 0, 1.745, 0.091, 1.282, 0.747, 0.065)
  a.box('35', 0, 1.745, 0.127, 1.173, 0.634, 0.026)
  trim(a, 0, 1.745, 0.161, 1.197, 0.667, brass, 0.018, 0.027)
  k.merge(a, -W + 0.077, 0, -1.631, half)
  for (const [x, z] of [
    [-1.494, -1.558],
    [2.151, -1.682],
    [-1.367, 2.114],
    [1.49, 2.114],
  ]) {
    pendant(k, x, H, z)
    lit(root, x, H - 0.449, z, 2.68, 5.476, 0xffdeb3)
  }
  const who = company(root, ticks, undefined, f)
  who(-1.554, -0.765, 'steward', 0.243)
  who(0.747, 1.261, 'guest', pi)
}
