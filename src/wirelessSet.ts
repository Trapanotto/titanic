import * as T from 'three'
import { Craft, brass, cream, dark, group, half, light, pi, sides, type Tick } from './craft.ts'
import type { Floor } from './walk.ts'
import { enamel } from './yard.ts'
import {
  bakelite,
  bronze,
  chair,
  clock,
  handles,
  ink,
  ivory,
  nickel,
  oak,
  rail,
  telegram,
  walnut,
  wire,
} from './wirelessWorkshop.ts'

const copper = 0xa1552f,
  insulating = 0x402828
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const code =
  '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.'.split(
    ' ',
  )

// Same 68 ms dot and inter-character spacing as Sound.morse. Sample the key
// against elapsed time, even when the browser missed a frame during a dit.
export function morsePulses(text: string) {
  const spans: [number, number][] = []
  let t = 0
  for (const letter of text.toUpperCase()) {
    for (const p of code[alphabet.indexOf(letter)] ?? '') {
      const end = t + (p === '.' ? 0.068 : 0.204)
      spans.push([t, end])
      t = end + 0.068
    }
    t += letter === ' ' ? 0.272 : 0.136
  }
  return spans
}
function key(k: Craft, x: number, y: number, z: number) {
  k.box(rail, x, y + 0.013, z, 0.161, 0.026, 0.226)
  k.box(bakelite, x, y + 0.031, z, 0.138, 0.012, 0.207)
  for (const s of sides) {
    k.box(brass, x + s * 0.043, y + 0.055, z - 0.022, 0.024, 0.045, 0.054)
    k.tube(nickel, x + s * 0.043, y + 0.074, z - 0.022, 0.015, 0.037, 1, 18, 0, 0, half)
    k.tube(brass, x + s * 0.047, y + 0.066, z - 0.079, 0.012, 0.069)
    k.tube(bronze, x + s * 0.047, y + 0.092, z - 0.079, 0.019, 0.014, 1, 12)
    wire(k, dark, [x + s * 0.048, y + 0.065, z - 0.077], [x + s * 0.118, y + 0.051, z - 0.366], 0.045, 0.003)
  }
  k.tube(brass, x, y + 0.048, z + 0.074, 0.014, 0.025)
  k.tube(nickel, x, y + 0.052, z - 0.062, 0.009, 0.032)
}
function arm(k: Craft) {
  k.box(brass, 0, 0, 0.031, 0.018, 0.014, 0.181)
  k.tube(nickel, 0, 0, 0, 0.007, 0.116, 1, 12, 0, 0, half)
  k.tube(nickel, 0, 0.005, -0.043, 0.009, 0.038)
  k.tube(bakelite, 0, 0.025, 0.112, 0.034, 0.018, 1.19, 24)
  k.tube(brass, 0, 0.011, 0.112, 0.013, 0.023)
  k.tube(nickel, 0, -0.011, 0.096, 0.007, 0.009)
}
function dials(k: Craft, x: number, y: number, z: number, r: number) {
  k.tube(brass, x, y, z, r, 0.043, 1, 32, 0, half)
  k.tube(ivory, x, y, z + 0.027, r * 0.923, 0.015, 1, 32, 0, half)
  k.ring(brass, x, y, z + 0.035, r, 0.009)
  for (let j = -9; j <= 9; j++) {
    const a = j * 0.148
    k.box(
      dark,
      x + r * 0.765 * Math.sin(a),
      y + r * 0.765 * Math.cos(a),
      z + 0.036,
      j % 3 ? 0.002 : 0.0038,
      r * (j % 3 ? 0.08 : 0.15),
      0.003,
      0,
      0,
      -a,
    )
  }
  const angle = 0.847 * Math.sin(7.71 * x + 3.184)
  k.box(
    bakelite,
    x + 0.34 * r * Math.sin(angle),
    y + 0.34 * r * Math.cos(angle),
    z + 0.038,
    0.004,
    0.77 * r,
    0.004,
    0,
    0,
    -angle,
  )
  k.box(enamel('MARCONI', true), x, y - r * 0.418, z + 0.037, r * 0.836, r * 0.208, 0.004)
  k.ball(brass, x, y, z + 0.041, r * 0.079)
}
function detector(k: Craft, x: number, y: number, z: number) {
  k.box(walnut, x, y + 0.025, z, 0.59, 0.05, 0.285)
  k.box(bakelite, x, y + 0.056, z, 0.564, 0.018, 0.251)
  for (const s of sides) {
    const a = x + s * 0.197
    k.tube(bronze, a, y + 0.135, z, 0.079, 0.136, 1, 20)
    k.ring(brass, a, y + 0.201, z, 0.078, 0.004, half)
    k.tube(bakelite, a, y + 0.232, z, 0.021, 0.054)
    k.tube(nickel, a, y + 0.265, z, 0.012, 0.013)
    for (let i = -2; i <= 2; i++) k.ring(copper, a, y + 0.143 + 0.019 * i, z, 0.081, 0.004, half)
    for (let j = 0; j < 4; j++) k.tube(brass, x + s * 0.255, y + 0.09, z + (j - 1.5) * 0.058, 0.009, 0.049)
  }
  for (const s of sides)
    k.rod(brass, [x - 0.197, y + 0.18, z + s * 0.081], [x + 0.197, y + 0.18, z + s * 0.081], 0.003)
  k.box(rail, x, y + 0.116, z, 0.197, 0.102, 0.116)
  k.box(bakelite, x, y + 0.179, z, 0.207, 0.074, 0.152)
  k.box(enamel('MARCONI'), x, y + 0.127, z + 0.061, 0.137, 0.038, 0.007)
  for (let j = 0; j < 17; j++)
    k.ring(j % 3 === 1 ? copper : insulating, x - 0.081 + j * 0.01, y + 0.186, z + 0.058, 0.039, 0.006, 0, half)
}
function tuner(k: Craft, x: number, y: number, z: number) {
  k.box(walnut, x, y + 0.037, z, 0.538, 0.074, 0.291)
  for (const s of sides) {
    k.box(bakelite, x + s * 0.223, y + 0.166, z, 0.038, 0.25, 0.237)
    k.tube(brass, x + s * 0.254, y + 0.18, z, 0.047, 0.065, 1, 22, 0, 0, half)
    for (const t of sides) k.tube(brass, x + s * 0.194, y + 0.133, z + t * 0.105, 0.012, 0.207)
  }
  k.tube(bakelite, x, y + 0.184, z, 0.092, 0.415, 1, 32, 0, 0, half)
  for (let j = -18; j <= 18; j++)
    k.ring(j % 6 ? copper : brass, x + j * 0.0101, y + 0.184, z, 0.094, 0.0035, 0, half)
  k.rod(nickel, [x - 0.224, y + 0.298, z], [x + 0.224, y + 0.298, z], 0.006)
  k.tube(brass, x - 0.076, y + 0.292, z, 0.014, 0.062)
  k.ball(bakelite, x - 0.076, y + 0.331, z, 0.021)
  k.box(enamel('MARCONI'), x, y + 0.044, z + 0.15, 0.156, 0.033, 0.007)
}
function headset(k: Craft, x: number, y: number, z: number) {
  for (const d of sides) {
    const a = x + d * 0.107
    k.tube(bakelite, a, y, z, 0.047, 0.038, 1, 28, 0, 0, half)
    k.tube(nickel, a + d * 0.019, y, z, 0.039, 0.013, 1, 22, 0, 0, half)
    k.ring(brass, a + d * 0.026, y, z, 0.032, 0.004, 0, half)
    for (const s of sides) {
      for (let j = 0; j < 11; j++) {
        const t = j * 0.102,
          u = t + 0.102
        k.rod(
          nickel,
          [x + d * 0.124 * Math.cos(t), y + 0.213 * Math.sin(t), z + s * 0.016],
          [x + d * 0.124 * Math.cos(u), y + 0.213 * Math.sin(u), z + s * 0.016],
          0.003,
        )
      }
    }
    wire(k, dark, [a, y, z], [x + 0.073, y - 0.242, z + 0.011], 0.071)
  }
  k.box(rail, x, y + 0.199, z, 0.104, 0.016, 0.052)
  wire(k, dark, [x + 0.073, y - 0.242, z + 0.011], [x - 0.32, y - 0.273, z - 0.165], 0.046)
}
export function operating(k: Craft, f: Floor, root: T.Group, ticks: Tick[], L: number) {
  const y = 0.792,
    z = -L + 0.519,
    x = 0.182,
    w = 2.23
  k.box(walnut, x, y - 0.031, z, w, 0.062, 0.854)
  k.box(rail, x, y - 0.073, z + 0.413, w, 0.038, 0.046)
  k.box(0x294134, x, y + 0.002, z + 0.205, 0.797, 0.004, 0.397)
  f.add(x, z, w, 0.853)
  k.shade(x, z, w * 1.414, 1.59)
  for (const s of sides) {
    const u = x + s * 0.859
    k.box(oak, u, 0.373, z, 0.462, 0.746, 0.746)
    for (let j = 0; j < 4; j++) {
      k.box(walnut, u, 0.159 + 0.161 * j, z + 0.383, 0.441, 0.151, 0.034)
      handles(k, u, 0.164 + 0.161 * j, z + 0.407)
    }
  }
  k.box(walnut, x, 0.697, z + 0.29, 1.346, 0.122, 0.214)
  handles(k, x, 0.704, z + 0.402, 0.21)
  for (const h of [1.801, 1.844, 1.886]) {
    k.rod(dark, [-0.997, h, -L + 0.135], [1.418, h, -L + 0.135], 0.007)
    for (const a of [-0.923, -0.18, 0.712, 1.26]) k.tube(ivory, a, h, -L + 0.118, 0.016, 0.064, 1, 12, 0, half)
  }
  for (let j = 0; j < 4; j++) {
    const u = -0.817 + j * 0.092
    k.tube(cream, u, 1.397, -L + 0.223, 0.027, 0.442)
    for (let t = 0; t < 14; t++) k.tube(j < 2 ? brass : copper, u, 1.224 + t * 0.028, -L + 0.223, 0.037, 0.016)
    wire(k, dark, [u, 1.61, -L + 0.224], [u + 0.118, 1.845, -L + 0.137], 0.028)
  }
  k.box(walnut, -0.633, 1.444, -L + 0.116, 0.665, 0.689, 0.074)
  k.box(bakelite, -0.634, 1.454, -L + 0.166, 0.599, 0.582, 0.041)
  k.box(walnut, 0.118, 1.387, -L + 0.208, 0.572, 0.413, 0.205)
  k.box(bakelite, 0.118, 1.386, -L + 0.321, 0.516, 0.378, 0.035)
  dials(k, 0.097, 1.398, -L + 0.368, 0.138)
  for (const s of sides) k.tube(bronze, 0.114 + s * 0.209, 1.262, -L + 0.37, 0.025, 0.052, 1, 12, 0, half)
  k.box(enamel('M G Y'), 0.124, 1.701, -L + 0.144, 0.286, 0.096, 0.042)
  clock(k, 0.846, 2.14, -L + 0.087)
  k.rod(brass, [0.592, 1.594, -L + 0.097], [0.592, 1.594, -L + 0.164], 0.024)
  k.rod(brass, [0.592, 1.594, -L + 0.163], [0.592, 1.768, -L + 0.324], 0.014)
  k.tube(cream, 0.592, 1.74, -L + 0.336, 0.108, 0.091, 0.391)
  k.ball(light, 0.592, 1.683, -L + 0.336, 0.052)
  for (const s of sides)
    wire(k, dark, [0.61, 1.612 + s * 0.01, -L + 0.131], [1.415, 1.691 + s * 0.016, -L + 0.131], 0.128)
  detector(k, -0.537, y, z - 0.156)
  tuner(k, 0.713, y, z - 0.157)
  headset(k, 1.137, 1.189, z + 0.148)
  k.rod(brass, [1.134, 0.794, z + 0.144], [1.134, 1.373, z + 0.144], 0.009)
  k.tube(brass, 1.137, 0.811, z + 0.144, 0.066, 0.037, 0.51)
  k.rod(brass, [1.048, 1.383, z + 0.142], [1.222, 1.383, z + 0.142], 0.012)
  ink(k, 0.27, y, z - 0.081)
  telegram(k, 0.176, y + 0.005, z + 0.204, -0.079, 3)
  telegram(k, 0.782, y, z + 0.214, 0.156, 6)
  k.rod(rail, [0.301, y + 0.018, z + 0.251], [0.412, y + 0.018, z + 0.113], 0.005)
  k.rod(brass, [0.301, y + 0.018, z + 0.251], [0.288, y + 0.018, z + 0.267], 0.004)
  for (let i = 0; i < 4; i++) {
    const u = -0.794 + i * 0.107
    k.tube(bakelite, u, y + 0.06, z + 0.146, 0.036, 0.119)
    k.tube(brass, u, y + 0.119, z + 0.146, 0.043, 0.014)
    k.tube(bakelite, u, y + 0.143, z + 0.146, 0.023, 0.034)
  }
  const keyX = -0.145,
    keyZ = z + 0.256
  key(k, keyX, y, keyZ)
  const lever = group(root, keyX, y + 0.074, keyZ - 0.022),
    shank = new Craft()
  arm(shank)
  shank.bake(lever)
  lever.name = 'MarconiKey'
  const flashes = group(root, -2.968, 0.793, -0.921)
  const flashesCraft = new Craft()
  for (let i = -1; i <= 1; i++)
    flashesCraft.rod(light, [i * 0.058, 0, 0], [i * 0.058 + 0.017, 0.039, 0.012], 0.004)
  flashesCraft.bake(flashes)
  flashes.visible = false
  let queued: [number, number][] = [],
    start = 0
  root.userData.morse = (text = 'MGY') => {
    queued = morsePulses(text)
    start = performance.now()
  }
  ticks.push(() => {
    if (!queued.length) return
    const t = (performance.now() - start) / 1000
    const active = queued.find(([a, b]) => t >= a && t <= b)
    lever.rotation.x = active ? 0.129 * Math.min(1, (t - active[0]) / 0.009, (active[1] - t) / 0.009) : 0
    flashes.visible = !!active
    if (t > queued[queued.length - 1][1]) queued = []
  })
  chair(k, -0.096, -0.349, -0.093, false, false)
  f.add(-0.096, -0.349, 0.482, 0.459)
}

function motor(k: Craft, dx: number, z: number) {
  k.box('24', dx, 0.136, z, 1.772, 0.204, 0.677)
  k.box(rail, dx, 0.253, z, 1.649, 0.035, 0.615)
  k.tube(nickel, dx, 0.563, z, 0.056, 1.774, 1, 20, 0, 0, half)
  for (const s of sides) {
    const x = dx + s * 0.462
    k.box(bakelite, x, 0.319, z, 0.445, 0.145, 0.536)
    k.tube(0x30473f, x, 0.56, z, 0.274, 0.431, 1, 36, 0, 0, half)
    for (let j = 0; j < 25; j++) {
      const t = (j * pi * 2) / 25
      k.box(0x23342e, x, 0.56 + 0.278 * Math.cos(t), z + 0.278 * Math.sin(t), 0.418, 0.024, 0.019, 0, t)
    }
    for (const d of sides) {
      const a = x + d * 0.225
      k.tube(brass, a, 0.56, z, 0.285, 0.028, 1, 36, 0, 0, half)
      k.tube(bakelite, a + d * 0.031, 0.56, z, 0.257, 0.046, 0.938, 32, 0, 0, half)
      for (let i = 0; i < 10; i++) {
        const t = (i * pi) / 5
        k.tube(
          nickel,
          a + d * 0.062,
          0.56 + 0.237 * Math.cos(t),
          z + 0.237 * Math.sin(t),
          0.013,
          0.016,
          1,
          6,
          0,
          0,
          half,
        )
      }
    }
    k.box(enamel(s < 0 ? 'MOTOR' : 'ALTERNATOR', true), x, 0.589, z + 0.292, 0.261, 0.071, 0.012)
    for (const t of sides) k.tube(brass, x + t * 0.153, 0.281, z + 0.231, 0.024, 0.038, 1, 6)
  }
  k.tube(insulating, dx, 0.564, z, 0.191, 0.211, 1, 28, 0, 0, half)
  for (let j = -3; j <= 3; j++) k.tube(copper, dx + j * 0.032, 0.564, z, 0.203, 0.022, 1, 26, 0, 0, half)
}
export function silent(k: Craft, f: Floor, L: number) {
  const x = -2.481,
    z = -L + 0.448
  motor(k, x, z)
  f.add(x, z, 1.835, 0.747)
  k.shade(x, z, 2.377, 1.395)
  k.box('1/2/1', x, 1.683, -L + 0.131, 2.126, 1.359, 0.141)
  for (let i = 0; i < 4; i++) {
    const a = -3.238 + i * 0.499
    k.box(bakelite, a, 1.729, -L + 0.226, 0.467, 1.194, 0.059)
    for (const s of sides)
      for (const t of sides) k.ball(brass, a + s * 0.202, 1.723 + t * 0.558, -L + 0.257, 0.011)
    dials(k, a, 2.054, -L + 0.282, 0.14)
    k.box(enamel(['VOLTS', 'AMPERES', 'MARCONI', 'VOLTS'][i], true), a, 1.846, -L + 0.267, 0.263, 0.057, 0.016)
    for (const s of sides) {
      const b = a + s * 0.075
      k.tube(ivory, b, 1.662, -L + 0.285, 0.052, 0.067, 1, 14, 0, half)
      k.tube(brass, b, 1.662, -L + 0.359, 0.027, 0.071, 1, 12, 0, half)
      k.box(copper, b, 1.514, -L + 0.401, 0.026, 0.302, 0.027)
      k.tube(cream, b, 1.396, -L + 0.315, 0.053, 0.133, 1, 12, 0, half)
      k.rod(brass, [b, 1.397, -L + 0.385], [b, 1.331, -L + 0.489], 0.01)
      wire(k, insulating, [b, 1.397, -L + 0.297], [x + (i - 1.5) * 0.222, 0.77, z - 0.028], 0.12, 0.006)
    }
    k.rod(bakelite, [a - 0.095, 1.331, -L + 0.489], [a + 0.095, 1.331, -L + 0.489], 0.024)
  }
  // Oscillation transformer, polished winding and porcelain feet.
  const u = -3.412,
    v = 0.323
  f.add(u, v, 0.62, 1.377)
  k.box(rail, u, 0.179, v, 0.534, 0.349, 1.229)
  for (const h of [0.377, 1.224]) k.box(oak, u, h, v, 0.584, 0.064, 1.293)
  for (const s of sides) {
    k.tube(ivory, u, 0.817, v + s * 0.508, 0.079, 0.827)
    for (let i = 0; i < 10; i++) k.tube(copper, u, 0.51 + i * 0.072, v + s * 0.508, 0.091, 0.01)
    k.tube(brass, u, 1.286, v + s * 0.508, 0.08, 0.098)
    wire(k, bakelite, [u, 1.306, v + s * 0.508], [u + 0.028, 2.525, v + s * 0.477], 0.003, 0.009)
  }
  k.tube(insulating, u, 0.819, v, 0.161, 0.722, 1, 26, 0, half)
  for (let j = -16; j <= 16; j++) k.ring(j % 3 === 0 ? brass : bronze, u, 0.819, v + 0.023 * j, 0.177, 0.009)
  for (const s of sides) k.box(walnut, u, 0.819 + s * 0.184, v, 0.074, 0.031, 0.83)
  for (const s of sides) k.rod(bakelite, [u, 2.53, v + s * 0.476], [u, 2.53, -1.373], 0.009)
  k.box(oak, -2.217, 0.572, L - 0.21, 1.21, 1.116, 0.328)
  k.box(bakelite, -2.217, 1.144, L - 0.221, 1.306, 0.047, 0.427)
  for (let i = 0; i < 8; i++) {
    const a = -2.723 + i * 0.144
    k.tube(0x345959, a, 1.393, L - 0.244, 0.059, 0.449, 1, 18)
    k.tube(brass, a, 1.603, L - 0.244, 0.066, 0.054, 1, 18)
    k.tube(copper, a, 1.701, L - 0.244, 0.014, 0.143, 1, 12)
    k.tube(nickel, a, 1.289, L - 0.244, 0.061, 0.171)
  }
  k.rod(brass, [-2.787, 1.774, L - 0.244], [-1.642, 1.774, L - 0.244], 0.015)
  f.add(-2.217, L - 0.235, 1.322, 0.457)
}
