import * as T from 'three'
import { Craft, brass, half, pi, sides, type Tick } from './craft.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { company } from './company.ts'
import { enamel } from './yard.ts'
import {
  crate,
  painted,
  metal,
  zinc,
  paint,
  slate,
  planks,
  door,
  panel,
  lamp,
  overhead,
} from './storeFittings.ts'
import { shelf, cask, names } from './storeGoods.ts'

const bend = new T.TorusGeometry(0.092, 0.026, 8, 16, pi)
function cooling(k: Craft, d: number, H: number) {
  // Two interlaced brine loops in the end of each compartment.
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.184
    k.rod(zinc, [x, H - 0.214, 0.334], [x, H - 0.214, d - 0.301], 0.026, 10)
    if (i % 2 === 0) k.put(bend, zinc, [x + 0.092, H - 0.214, 0.334], [1, 1, 1], [-half, 0, 0])
    else if (i < 9) k.put(bend, zinc, [x + 0.092, H - 0.214, d - 0.301], [1, 1, 1], [half, 0, 0])
    for (const z of [0.746, d - 0.711]) k.tube(metal, x, H - 0.216, z, 0.032, 0.062, 1, 9, 0, half)
  }
  for (const s of sides) {
    const x = 0.828 * s
    k.rod(zinc, [x, H - 0.214, d - 0.301], [x, H - 0.214, d + 0.263], 0.026)
    k.rod(zinc, [x, H - 0.214, d + 0.263], [x, 1.219, d + 0.263], 0.032)
    for (const y of [1.214, 1.736, 2.331]) {
      k.tube(metal, x, y, d + 0.263, 0.056, 0.049)
      k.box(metal, x, y, d + 0.109, 0.037, 0.032, 0.312)
    }
    k.rod(brass, [x, 1.294, d + 0.263], [x, 1.294, d + 0.368], 0.028)
    k.ring(0x852f28, x, 1.294, d + 0.368, 0.102, 0.012)
    for (let i = 0; i < 3; i++) {
      const t = (pi * i) / 3
      k.box(metal, x, 1.294, d + 0.368, 0.207, 0.011, 0.014, 0, 0, t)
    }
    k.tube(brass, x, 1.294, d + 0.388, 0.02, 0.024, 1, 8, 0, half)
  }
}
function thermometer() {
  return painted('temperature', 117, 512, (g) => {
    g.fillStyle = '#e4d4ad'
    g.fillRect(0, 0, 117, 512)
    g.fillStyle = '#232b26'
    g.font = 'bold 29px Georgia'
    g.fillText('°F', 36, 42)
    for (let k = 0; k < 41; k++) {
      g.fillRect(54, 61 + k * 10, k % 5 ? 11 : 25, 2)
      if (k % 5 === 0) g.fillText(String(60 - k), 13, 71 + k * 10)
    }
  })
}
function opening(a: Craft, w: number, H: number, d: number, label: string, index: number) {
  for (const s of sides) {
    const length = w - 0.68,
      x = s * (w + 0.68) * 0.5
    const wall = new Craft()
    panel(wall, length, H, true)
    a.merge(wall, x, 0, d)
    a.merge(wall, x, 0, d - 0.192, pi)
    a.box(metal, s * 0.708, 1.036, d - 0.097, 0.077, 2.072, 0.242)
    a.box(paint, s * 0.698, 1.036, d + 0.042, 0.038, 2.072, 0.029)
  }
  a.box(paint, 0, (H + 2.078) * 0.5, d - 0.091, 1.44, H - 2.078, 0.226)
  a.box(slate, 0, 2.055, d - 0.08, 1.493, 0.09, 0.319)
  a.box(enamel(label), 0, 2.215, d + 0.047, 1.21, 0.183, 0.041)
  a.box(zinc, 0, 0.005, d - 0.082, 1.375, 0.01, 0.291)
  // Insulated hatch stays swung fully back along the partition.
  a.box('0', 1.617, 1.028, d + 0.136, 1.404, 2.047, 0.192)
  for (let j = 0; j < 9; j++) a.box('0', 1.617 + (j - 4) * 0.15, 1.028, d + 0.235, 0.145, 1.971, 0.024)
  for (const y of [0.287, 1.024, 1.788]) {
    a.box(metal, 1.575, y, d + 0.263, 1.47, 0.103, 0.037)
    a.tube(zinc, 0.908, y, d + 0.245, 0.038, 0.164)
    for (let j = 0; j < 8; j++) a.tube(zinc, 1.042 + j * 0.166, y, d + 0.289, 0.014, 0.022, 1, 7, 0, half)
  }
  a.box(brass, 2.146, 1.242, d + 0.261, 0.112, 0.311, 0.04)
  a.rod(metal, [2.139, 1.276, d + 0.271], [2.139, 1.276, d + 0.357], 0.029)
  a.rod(metal, [2.139, 1.276, d + 0.357], [1.952, 1.276, d + 0.357], 0.018)
  a.box(enamel(label, true), 1.645, 1.488, d + 0.265, 0.935, 0.152, 0.026)
  a.box(metal, -1.418, 1.49, d + 0.077, 0.139, 0.531, 0.078)
  a.box(thermometer(), -1.418, 1.49, d + 0.12, 0.115, 0.495, 0.01)
  a.box(brass, -1.384, 1.49, d + 0.132, 0.019, 0.445, 0.018)
  const h = 0.117 + 0.02 * index
  a.box(0x8e2018, -1.384, 1.296 + h / 2, d + 0.145, 0.012, h, 0.009)
  a.ball(0x90251b, -1.384, 1.291, d + 0.139, 0.014, 0.02, 0.011)
}
function chamber(
  k: Craft,
  f: Floor,
  root: T.Group,
  index: number,
  W: number,
  H: number,
  span: number,
  z: number,
  s: number,
) {
  const a = new Craft(),
    w = span * 0.5,
    d = W - 1.243
  const back = new Craft()
  panel(back, span, H, true)
  a.merge(back)
  opening(a, w, H, d, names[index], index)
  cooling(a, d, H)
  for (const q of sides) {
    const wall = new Craft()
    panel(wall, d, H, true)
    a.merge(wall, q * (w - 0.089), 0, d * 0.5, -q * half)
    f.add(s * (W - d * 0.5), z + s * q * (w - 0.057), d, 0.166)
    f.add(s * (W - d + 0.028), z + s * q * (w + 0.68) * 0.5, 0.884, w - 0.641)
  }
  a.merge(shelf(index, 0, 4), 0, 0, 0.46)
  f.add(s * (W - 0.436), z, 0.873, span)
  a.merge(shelf(index, 2, 2), -1.899, 0, 1.962, half)
  f.add(s * (W - 1.946), z - s * (w - 0.492), 2.039, 0.998)
  for (let j = 0; j < 3; j++) {
    if (index >= 4) a.merge(cask(), 1.872, 0, 1.219 + j * 0.647, -half)
    else {
      const box = crate(enamel(names[index], true))
      for (let i = 0; i < 1 + ((j + index) % 3); i++)
        a.merge(box, 1.842, 0.484 * i, 1.207 + j * 0.677, (i % 2) * 0.061)
    }
  }
  f.add(s * (W - 1.883), z + s * (w - 0.526), 2.04, 1.063)
  k.merge(a, s * W, 0, z, -s * half)
  lamp(k, root, s * (W - 1.962), H - 0.061, z, 4.723, true)
}
function trolley(k: Craft, f: Floor, z: number) {
  const b = new Craft()
  for (const s of sides) {
    b.tube(metal, 0.321 * s, 0.214, 0, 0.197, 0.056, 1, 22, 0, 0, half)
    b.tube(zinc, 0.321 * s, 0.214, 0, 0.156, 0.061, 1, 22, 0, 0, half)
    b.tube(brass, 0.321 * s, 0.214, 0, 0.044, 0.079, 1, 10, 0, 0, half)
    b.rod('2', [s * 0.262, 0.171, 0], [s * 0.262, 1.42, -0.235], 0.036)
  }
  b.box('2', 0, 0.267, 0.229, 0.578, 0.049, 0.54)
  b.rod(zinc, [-0.325, 0.214, 0], [0.325, 0.214, 0], 0.037)
  b.rod('2', [-0.271, 1.352, -0.23], [0.271, 1.352, -0.23], 0.042)
  for (let i = 0; i < 2; i++) b.merge(crate(enamel('W.S.L.', true)), 0, 0.291 + i * 0.344, 0.241, 0, 0.706)
  k.merge(b, 0, 0, z)
  f.add(0, z + 0.089, 0.813, 1.039)
}
export function store(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height,
    span = (2 * L) / 3
  f.spawn.z -= 1.4
  f.spawn.pitch = -0.129
  door(k, W, H, L, 'ORLOP DECK')
  planks(k, 0, 0, W * 2, L * 2)
  overhead(k, W, H, -L, L)
  const wall = new Craft()
  panel(wall, 2.7, H, true)
  k.merge(wall, 0, 0, -L)
  for (let j = 0; j < 3; j++) {
    const z = span * (1 - j)
    for (const s of sides) chamber(k, f, root, j * 2 + (s > 0 ? 1 : 0), W, H, span, z, s)
    lamp(k, root, 0, H, z, 2.083)
  }
  trolley(k, f, -L + 0.591)
  const who = company(root, ticks, undefined, f)
  who(-3.532, 3.971, 'worker', -1.27)
  who(3.082, -0.418, 'worker', 0, 0.602)
  who(-2.743, -5.912, 'worker', -0.082)
}
