import * as T from 'three'
import { Craft, brass, dayglass, cream, dark, light, lit, sides, half, pi, type Tick } from './craft.ts'
import type { Floor } from './walk.ts'
import type { Place } from './catalog.ts'
import { enamel } from './yard.ts'
import { border } from './joinery.ts'
import { company } from './company.ts'
import { machines, iron, nickel } from './gymMachines.ts'
import { charts, linoleum, cathedral } from './gymCharts.ts'

const ivory = 0xfffaed,
  paint = 0xdeddd1,
  oak = '0',
  mahogany = '1'
const arch = new T.TorusGeometry(0.459, 0.034, 10, 48, pi)
const lead = new T.TorusGeometry(0.195, 0.012, 7, 36, pi)
function casing(a: Craft, u: number, H: number, w: number, glazed: boolean) {
  a.box(oak, u, 0.382, 0, w, 0.771, 0.134)
  border(a, u, 0.371, 0.08, w - 0.214, 0.459, mahogany, 0.036)
  a.box(oak, u, 0.384, 0.075, w - 0.302, 0.381, 0.034)
  for (const h of [0.067, 0.122, 0.709, 0.784])
    a.box(h === 0.709 ? mahogany : oak, u, h, 0.074, w, 0.058, 0.113)
  a.box(paint, u, 1.847, -0.056, w, H - 0.77, 0.092)
  a.box(cream, u, H - 0.146, 0.016, w, 0.272, 0.148)
  for (const q of sides) {
    const x = u + q * w * 0.5
    a.box(cream, x, 1.791, 0.046, 0.136, 2.023, 0.129)
    for (let j = -1; j <= 1; j++) a.box(ivory, x + 0.027 * j, 1.653, 0.117, 0.011, 1.584, 0.013)
    for (const y of [0.826, 1.058, 2.387, 2.649, 2.722]) a.box(ivory, x, y, 0.095, 0.191, 0.032, 0.178)
    a.rod(ivory, [x, 2.424, 0.121], [x, 2.683, 0.304], 0.043)
    a.ring(cream, x, 2.629, 0.25, 0.067, 0.024, 0, half)
  }
  for (const [y, h, d] of [
    [H - 0.196, 0.042, 0.222],
    [H - 0.083, 0.116, 0.176],
    [H - 0.022, 0.039, 0.26],
  ])
    a.box(cream, u, y, d / 2, w, h, d)
  if (!glazed) {
    a.box(cream, u, 1.685, 0.002, w - 0.201, 1.651, 0.046)
    border(a, u, 1.692, 0.037, w - 0.236, 1.645, ivory, 0.051)
    border(a, u, 1.692, 0.041, w - 0.322, 1.558, paint, 0.024)
    return
  }
  const crown = 2.021
  const b = new Craft()
  b.box(dayglass, 0, (crown + 0.771) / 2, 0.012, 0.919, crown - 0.771, 0.011)
  b.put(archedTop, dayglass, [0, crown, 0.019])
  b.box(cathedral(), 0, (crown + 0.771) / 2, 0.029, 0.919, crown - 0.771, 0.013)
  b.put(archedTop, cathedral(), [0, crown, 0.042])
  b.put(arch, ivory, [0, crown, 0.094])
  b.put(arch, 0x7c7967, [0, crown, 0.061], [0.964, 0.964, 0.571])
  b.put(lead, brass, [0, crown, 0.058])
  for (const q of sides) {
    b.box(ivory, q * 0.462, 1.387, 0.098, 0.069, 1.274, 0.126)
    b.box(0x605546, q * 0.435, 1.412, 0.064, 0.023, 1.24, 0.064)
    b.box(0x605546, q * 0.194, 1.412, 0.064, 0.017, 1.24, 0.036)
    b.rod(brass, [q * 0.127, crown + 0.144, 0.053], [q * 0.296, crown + 0.344, 0.053], 0.009, 8)
  }
  b.box(ivory, 0, crown + 0.428, 0.088, 0.096, 0.133, 0.102)
  b.box(cream, 0, 0.822, 0.08, 1.118, 0.062, 0.243)
  for (let j = 0; j < 3; j++) b.box(0x605546, 0, crown - j * 0.395, 0.063, 0.888, 0.021, 0.044)
  b.box(brass, 0, 1.248, 0.116, 0.057, 0.049, 0.037)
  b.rod(brass, [-0.042, 1.24, 0.156], [0.048, 1.246, 0.144], 0.009)
  a.merge(b, u, 0, 0)
}
const archedTop = new T.CircleGeometry(0.459, 48, 0, pi)
function door(k: Craft, W: number, L: number, H: number) {
  const a = new Craft()
  for (const q of sides) {
    for (let j = 0; j < 2; j++) casing(a, q * (0.55 + ((j + 0.5) * (W - 0.55)) / 2), H, (W - 0.55) / 2, false)
    a.box(oak, q * 0.593, 1.046, 0.077, 0.086, 2.092, 0.139)
    a.box(mahogany, q * 0.634, 1.046, 0.135, 0.022, 2.092, 0.031)
  }
  a.box(cream, 0, (H + 2.04) / 2, 0, 1.145, H - 2.04, 0.119)
  a.box(oak, 0, 2.092, 0.074, 1.334, 0.102, 0.141)
  a.box(enamel('BOAT DECK'), 0, 2.326, 0.071, 0.793, 0.174, 0.019)
  a.box(oak, 0, 1.018, 0.022, 1.096, 2.034, 0.109)
  for (const x of [-0.224, 0.224])
    for (const [y, h] of [
      [0.463, 0.582],
      [1.383, 0.963],
    ]) {
      border(a, x, y, 0.083, 0.386, h, mahogany, 0.026)
      a.box(oak, x, y, 0.079, 0.32, h - 0.083, 0.036)
    }
  for (const h of [0.226, 1.023, 1.829]) a.tube(brass, 0.545, h, 0.124, 0.017, 0.138)
  a.box(brass, -0.445, 0.993, 0.122, 0.066, 0.217, 0.035)
  a.tube(dark, -0.445, 0.936, 0.143, 0.009, 0.017, 1, 16, 0, half)
  a.rod(brass, [-0.445, 1.022, 0.124], [-0.445, 1.022, 0.202], 0.025)
  a.rod(brass, [-0.445, 1.022, 0.202], [-0.316, 1.022, 0.202], 0.019)
  k.merge(a, 0, 0, L, pi)
}
function column(k: Craft, x: number, z: number, H: number) {
  k.tube(iron, x, H / 2, z, 0.092, H, 0.874, 28)
  for (let j = 0; j < 18; j++) {
    const r = (j * pi) / 9
    k.tube(iron, x + 0.087 * Math.sin(r), 1.574, z + 0.087 * Math.cos(r), 0.011, 1.956, 0.911, 9)
  }
  for (const [h, r, d] of [
    [0.075, 0.16, 0.15],
    [0.198, 0.111, 0.133],
    [0.563, 0.119, 0.078],
    [0.641, 0.12, 0.041],
    [H - 0.207, 0.129, 0.137],
    [H - 0.124, 0.151, 0.085],
    [H - 0.061, 0.168, 0.039],
  ]) {
    k.tube(iron, x, h, z, r, d, 1, 24)
    k.ring(nickel, x, h + d / 2, z, r, 0.009, half)
  }
  for (const s of sides) {
    k.rod(brass, [x, 1.836, z + s * 0.077], [x, 1.773, z + s * 0.159], 0.009)
    k.rod(brass, [x, 1.773, z + s * 0.159], [x, 1.812, z + s * 0.174], 0.009)
    k.ball(brass, x, 1.82, z + s * 0.174, 0.016)
  }
  k.shade(x, z, 0.651)
}
function shell(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  k.box(linoleum(), 0, -0.073, 0, 2 * W, 0.146, 2 * L)
  k.box(cream, 0, H + 0.072, 0, 2 * W, 0.144, 2 * L)
  for (const s of sides) {
    const a = new Craft()
    for (let j = 0; j < 8; j++) casing(a, ((j - 3.5) * L) / 4, H, L / 4, s < 0)
    k.merge(a, s * W, 0, 0, -s * half)
  }
  const rear = new Craft()
  for (let j = -2; j <= 2; j++) casing(rear, j * W * 0.4, H, W * 0.4, j === -2 || j === -1)
  k.merge(rear, 0, 0, -L)
  door(k, W, L, H)
  charts(k, W)
  f.add(W - 0.172, 0, 0.353, 6.264)
  for (let j = -8; j <= 8; j++) {
    const z = (j * L) / 8.5
    k.box(cream, 0, H - 0.074, z, 2 * W, 0.151, 0.102)
    k.box(ivory, 0, H - 0.147, z, 2 * W, 0.032, 0.136)
    for (const x of [-1.615, 0, 1.615]) k.ball(cream, x, H - 0.134, z, 0.048)
  }
  for (const x of [-0.864, 0.864]) {
    k.box(cream, x, H - 0.115, 0, 0.172, 0.231, 2 * L)
    k.box(ivory, x, H - 0.211, 0, 0.221, 0.037, 2 * L)
  }
  for (const z of [-2.427, 2.427]) {
    column(k, 0.864, z, H)
    f.add(0.864, z, 0.338, 0.341)
  }
  for (let j = -2; j <= 2; j++) {
    const z = j * 2.449
    k.tube(brass, 0, H - 0.108, z, 0.072, 0.187)
    k.tube(oak, 0, H - 0.162, z, 0.158, 0.074)
    k.ball(light, 0, H - 0.264, z, 0.123, 0.129, 0.123)
    for (let i = 0; i < 6; i++) {
      const t = (i * pi) / 3
      k.rod(
        brass,
        [Math.sin(t) * 0.139, H - 0.211, z + Math.cos(t) * 0.139],
        [Math.sin(t) * 0.059, H - 0.389, z + Math.cos(t) * 0.059],
        0.006,
      )
    }
    k.tube(brass, 0, H - 0.391, z, 0.061, 0.019)
    const bulb = lit(root, 0, H - 0.539, z, 3.109, 5.72, 0xffe2b8)
    ticks.push(() => {
      bulb.intensity = 3.109 - 1.312 * dayglass.uniforms.night.value
    })
  }
  for (const z of [-4.192, -0.838, 0.838, 4.192]) {
    const l = lit(root, -W + 0.542, 1.917, z, 2.419, 5.18, 0xc5deff)
    ticks.push(() => {
      l.intensity = 2.419 * (1 - dayglass.uniforms.night.value)
    })
  }
}
function weights(k: Craft, f: Floor) {
  const a = new Craft()
  a.box(oak, 0, 0.039, 0, 0.812, 0.078, 0.928)
  for (const s of sides) {
    a.tube(iron, s * 0.291, 1.312, 0, 0.039, 2.513, 0.779)
    for (const h of [0.153, 0.727, 1.694, 2.471]) a.tube(nickel, s * 0.291, h, 0, 0.061, 0.039, 1.114)
    for (const q of sides) {
      const x = s * 0.204
      a.rod(nickel, [x, 0.139, q * 0.119], [x, 2.176, q * 0.119], 0.008)
      a.rod(iron, [x, 1.623, q * 0.029], [x, 2.424, q * 0.444], 0.027)
      a.rod(iron, [x, 1.956, q * 0.045], [x, 2.424, q * 0.444], 0.011)
      a.ring(iron, x, 2.418, q * 0.434, 0.077, 0.019, 0, half)
      a.tube(brass, x, 2.418, q * 0.434, 0.024, 0.077, 1, 12, 0, 0, half)
      a.rod(0x604122, [x, 2.491, q * 0.434], [x, 2.053, q * 0.119], 0.007)
      a.rod(0x604122, [x, 2.416, q * 0.506], [x, 1.153, q * 0.513], 0.007)
      for (const dir of sides)
        a.rod(nickel, [x, 1.153, q * 0.513], [x + dir * 0.076, 1.041, q * 0.513], 0.007)
      a.rod(mahogany, [x - 0.076, 1.041, q * 0.513], [x + 0.076, 1.041, q * 0.513], 0.016)
      for (let j = 0; j < 12; j++) a.box(iron, x, 0.173 + 0.047 * j, q * 0.119, 0.149, 0.04, 0.129)
    }
  }
  for (const y of [0.112, 0.827, 1.617, 2.087, 2.483]) a.box(iron, 0, y, 0, 0.635, 0.062, 0.129)
  a.box(enamel('WIESBADEN'), 0, 1.616, 0.073, 0.253, 0.058, 0.024)
  k.merge(a, 1.438, 0, -2.409)
  f.add(1.438, -2.409, 0.817, 1.095)
}
// Punching ball on its platform: a leather ball on a swivel under a round board.
function punchingBall(k: Craft, f: Floor) {
  const a = new Craft()
  a.shade(0, 0, 1.3)
  a.box(oak, 0, 0.035, 0, 0.78, 0.07, 0.78)
  a.tube(iron, -0.3, 1.13, 0, 0.032, 2.12, 1, 16)
  a.tube(nickel, -0.3, 0.1, 0, 0.075, 0.06, 1, 20)
  a.rod(iron, [-0.3, 2.17, 0], [0.12, 2.17, 0], 0.028)
  a.rod(iron, [-0.3, 1.85, 0], [-0.02, 2.17, 0], 0.016)
  a.tube(oak, 0.1, 2.12, 0, 0.33, 0.045, 1, 40)
  a.ring(nickel, 0.1, 2.12, 0, 0.332, 0.012, half)
  a.ball(nickel, 0.1, 2.07, 0, 0.026)
  a.rod(0x3a2417, [0.1, 2.07, 0], [0.1, 1.86, 0], 0.012)
  a.ball(0x8a4f2a, 0.1, 1.68, 0, 0.115, 0.17, 0.115)
  for (let i = 0; i < 4; i++) a.ring(0x5b3219, 0.1, 1.68, 0, 0.114, 0.003, 0, (i * pi) / 4)
  k.merge(a, -2.02, 0, -2.85)
  f.add(-2.02, -2.85, 0.8, 0.8)
}
const cane = 0xab763e
const wicker = new T.TorusGeometry(0.347, 0.009, 6, 27, pi)
function chairs(k: Craft, f: Floor) {
  const b = new Craft()
  for (let i = 0; i < 27; i++) {
    const t = (pi * i) / 26
    const u = 0.348 * Math.cos(t),
      v = 0.349 * Math.sin(t)
    b.rod(cane, [u * 0.888, 0.423, v * 0.888], [u, 1.058, v], 0.009, 6)
  }
  for (let j = 0; j < 24; j++)
    b.put(
      wicker,
      j % 4 ? cane : 0x835020,
      [0, 0.467 + j * 0.025, 0],
      [0.896 + j * 0.0046, 0.896 + j * 0.0046, 1],
      [half, 0, 0],
    )
  for (const s of sides)
    for (const q of sides) {
      b.rod(cane, [s * 0.243, 0.034, q * 0.256], [s * 0.213, 0.462, q * 0.213], 0.021)
      b.tube(brass, s * 0.243, 0.026, q * 0.256, 0.028, 0.041)
    }
  b.tube(cane, 0, 0.428, 0, 0.347, 0.089)
  b.ball(0xb49866, 0, 0.466, 0, 0.344, 0.061, 0.344)
  b.shade(0, 0, 1.12)
  b.seats.push({ x: 0, z: 0, yaw: 0, pitch: -0.122 })
  for (const z of [0.934, 2.049]) {
    k.merge(b, 1.895, 0, z, half)
    f.add(1.895, z, 0.743, 0.751)
  }
}
function trainer(k: Craft, f: Floor) {
  const a = new Craft()
  a.box(oak, 0, 0.06, 0, 0.917, 0.12, 1.741)
  for (const s of sides) {
    for (const q of sides) a.tube(iron, s * 0.311, 0.296, q * 0.542, 0.048, 0.386, 0.766)
    a.rod(iron, [s * 0.337, 0.47, 0.601], [s * 0.337, 1.199, -0.691], 0.028)
    for (let j = 0; j < 5; j++) a.tube(brass, s * 0.313, 0.506 + j * 0.101, -0.34, 0.021, 0.093)
  }
  a.box(mahogany, 0, 0.514, 0, 0.783, 0.091, 1.537)
  a.box(0x572c1c, 0, 0.587, 0.415, 0.774, 0.086, 0.58)
  a.box(oak, 0, 0.887, -0.266, 0.76, 0.092, 1.041, 0, 0.584)
  a.box(0x572c1c, 0, 0.947, -0.219, 0.731, 0.11, 1.037, 0, 0.584)
  a.ball(0x51251c, 0, 1.244, -0.489, 0.352, 0.107, 0.108)
  a.tube(iron, 0, 0.279, 0.184, 0.14, 0.543, 1, 24, 0, 0, half)
  a.ring(brass, 0.286, 0.284, 0.187, 0.15, 0.021, 0, half)
  a.shade(0, 0, 1.439, 2.219)
  k.merge(a, -1.804, 0, -5.159)
  f.add(-1.804, -5.159, 0.983, 1.807)
}
export function gym(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  shell(k, f, root, ticks, p)
  machines(k, f, root, ticks)
  weights(k, f)
  punchingBall(k, f)
  chairs(k, f)
  trainer(k, f)
  const who = company(root, ticks, undefined, f)
  who(-0.381, -3.249, 'steward', -0.281, 0, 0)
  f.spawn.pitch = -0.119
}
