import * as T from 'three'
import { Craft, brass, half, pi, sides } from './craft.ts'
import { basin } from './basin.ts'
import type { Room } from './manifest.ts'

const china = new T.MeshStandardMaterial({ color: 0xfffbec, roughness: 0.19 })
const nickel = new T.MeshStandardMaterial({ color: 0xbfcacc, metalness: 0.74, roughness: 0.24 })
const mahogany = 0x522a1a
const seat = new T.TorusGeometry(0.168, 0.026, 10, 40)
const bowl = new T.LatheGeometry(
  [
    [0.131, 0],
    [0.141, 0.03],
    [0.087, 0.084],
    [0.097, 0.18],
    [0.163, 0.281],
    [0.19, 0.345],
    [0.193, 0.387],
    [0.172, 0.405],
    [0.158, 0.402],
    [0.139, 0.349],
    [0.075, 0.213],
    [0, 0.191],
  ].map(([r, h]) => new T.Vector2(r, h)),
  32,
)
const tub = new T.LatheGeometry(
  [
    [0.259, 0.04],
    [0.314, 0.064],
    [0.352, 0.163],
    [0.403, 0.477],
    [0.457, 0.51],
    [0.461, 0.538],
    [0.407, 0.551],
    [0.369, 0.491],
    [0.292, 0.159],
    [0.245, 0.115],
    [0, 0.114],
  ].map(([r, h]) => new T.Vector2(r, h)),
  56,
)

function cistern(k: Craft, x: number) {
  k.put(bowl, china, [x, 0.043, -3.462], [1, 1, 1.345])
  k.tube(0x47656a, x, 0.248, -3.487, 0.094, 0.012, 1, 22, 0, 0, 0, 1.29)
  k.put(seat, mahogany, [x, 0.474, -3.458], [1, 1.31, 1], [half, 0, 0])
  k.tube(nickel, x, 1.016, -3.982, 0.04, 1.494)
  k.rod(nickel, [x, 0.281, -3.992], [x, 0.286, -3.594], 0.047)
  k.box(china, x, 1.89, -4.091, 0.612, 0.343, 0.287)
  k.box(mahogany, x, 2.08, -4.091, 0.653, 0.053, 0.337)
  k.box(nickel, x + 0.221, 1.996, -3.891, 0.161, 0.031, 0.031)
  k.rod(brass, [x + 0.282, 2, -3.882], [x + 0.282, 1.233, -3.875], 0.006)
  k.tube('20', x + 0.282, 1.171, -3.873, 0.023, 0.126, 0.53)
  k.box(mahogany, x, 1.016, -4.325, 0.889, 1.992, 0.076)
}
function tap(k: Craft, x: number, z: number) {
  k.tube(nickel, x, 0.561, z, 0.034, 0.986)
  k.tube(brass, x, 0.982, z, 0.061, 0.111)
  k.rod(nickel, [x - 0.073, 1.061, z], [x + 0.073, 1.061, z], 0.014)
  k.tube(china, x, 1.087, z, 0.029, 0.025)
  k.rod(nickel, [x, 0.871, z], [x, 0.856, z + 0.215], 0.023)
  k.tube(nickel, x, 0.832, z + 0.215, 0.025, 0.067)
}
function stand(k: Craft, W: number, z: number, flow: boolean) {
  const a = new Craft()
  a.box('36', 0, 0.911, 0, 0.938, 0.078, 0.566)
  a.tube(china, 0, 0.468, 0, 0.136, 0.862, 0.83)
  a.tube(china, 0, 0.077, 0, 0.184, 0.112, 0.78)
  basin(a, flow)
  a.box(brass, 0, 1.642, -0.272, 0.729, 0.852, 0.046)
  a.glass(0, 1.642, -0.239, 0.667, 0.792)
  a.box('36', 0, 1.178, -0.216, 0.867, 0.026, 0.14)
  a.tube(china, -0.29, 1.251, -0.206, 0.037, 0.117, 1.12)
  a.box(0xe8d8bc, 0.262, 1.211, -0.213, 0.115, 0.034, 0.075)
  k.merge(a, W - 0.394, 0, z, -half)
}
type Block = (x: number, z: number, w: number, d: number) => void
export function washroom(c: Room, k: Craft, block: Block, running: boolean) {
  const W = c.w / 2 - 0.065
  k.box('11/3/5', 0, 0.022, -2.336, c.w - 0.113, 0.023, 4.39)
  for (const s of sides) {
    k.box(0xadaea6, s * (W - 0.034), 1.12, -2.49, 0.066, 2.2, 3.99)
    // Stagger the glazed courses, cutting half tiles at the ends.
    for (let row = 0; row < 12; row++) {
      for (let i = row % 2 ? -1 : 0; i < 12; i++) {
        const start = i + (row % 2) * 0.5
        const l = Math.max(0, start),
          r = Math.min(12, start + 1)
        k.box(
          china,
          s * (W - 0.07),
          0.213 + row * 0.173,
          -0.495 - (l + r) * 0.16625,
          0.012,
          0.169,
          (r - l) * 0.3325 - 0.004,
        )
      }
    }
    for (const h of [0.12, 1.203, 2.218])
      k.box(h === 0.12 ? '1' : 0x497475, s * (W - 0.085), h, -2.49, 0.025, 0.079, 3.99)
    k.rod(nickel, [s * (W - 0.121), 2.324, -0.332], [s * (W - 0.121), 2.324, -4.421], 0.022)
  }
  stand(k, W, -1.44, running)
  block(W - 0.394, -1.44, 0.865, 1.06)
  k.rod(brass, [-W + 0.168, 1.54, -1.941], [-W + 0.168, 1.54, -0.831], 0.021)
  for (const z of [-1.925, -0.847]) k.box(brass, -W + 0.112, 1.542, z, 0.151, 0.037, 0.037)
  for (const z of [-1.69, -1.14]) {
    k.box('33', -W + 0.191, 1.222, z, 0.064, 0.662, 0.401)
    k.box(0x557785, -W + 0.224, 0.939, z, 0.006, 0.027, 0.398)
  }
  if (c.title.startsWith('Toiletten')) {
    for (const s of sides) cistern(k, s * 0.624)
    for (const x of [-1.216, 0, 1.216]) {
      k.box('1', x, 0.975, -3.58, 0.048, 1.597, 1.441)
      k.tube(brass, x, 1.004, -2.86, 0.039, 1.948)
      k.ball(brass, x, 1.994, -2.86, 0.056)
      block(x, -3.58, 0.065, 1.47)
    }
    for (const s of sides) {
      k.box('2', s * 0.092, 1.012, -3.326, 0.074, 1.494, 0.916)
      k.ball(brass, s * 0.151, 0.972, -2.955, 0.028)
      block(s * 0.624, -3.828, 0.481, 1.26)
    }
  } else if (c.title.startsWith('Waschraum')) {
    stand(k, W, -3.16, false)
    block(W - 0.394, -3.16, 0.865, 1.06)
    k.box('2', -W + 0.362, 0.335, -3.065, 0.598, 0.597, 1.387)
    k.box('36', -W + 0.362, 0.654, -3.065, 0.627, 0.044, 1.424)
    for (let j = 0; j < 5; j++)
      k.tube('33', -W + 0.362, 0.771, -3.576 + j * 0.251, 0.088, 0.454, 1, 18, 0, 0, half)
    block(-W + 0.362, -3.065, 0.65, 1.44)
  } else if (/Brause/.test(c.title)) {
    for (const s of sides) {
      const x = 0.65 * s
      k.box('11', x, 0.074, -3.544, 1.166, 0.071, 1.24)
      k.tube(nickel, x, 0.114, -3.544, 0.079, 0.009)
      k.tube(nickel, x, 1.136, -4.046, 0.022, 2.085)
      k.rod(nickel, [x, 2.173, -4.046], [x, 2.172, -3.526], 0.023)
      k.tube(nickel, x, 2.131, -3.526, 0.117, 0.098, 0.34)
      for (const a of sides) k.ball(brass, x + a * 0.066, 0.976, -4.01, 0.051)
      k.rod(nickel, [x - 0.124, 0.976, -4.01], [x + 0.124, 0.976, -4.01], 0.013)
      k.rod(nickel, [s * 1.193, 2.145, -2.889], [0, 2.145, -2.889], 0.019)
      for (let j = 0; j < 6; j++)
        k.tube('33', s * (1.17 - j * 0.046), 1.174, -2.889 + 0.039 * (j % 2), 0.044, 1.89, 1, 10)
    }
    k.box(china, 0, 1.05, -3.554, 0.05, 1.932, 1.345)
    block(0, -3.554, 0.093, 1.415)
  } else {
    k.put(tub, china, [0, 0.112, -3.542], [2.24, 1, 1])
    for (const s of sides) {
      tap(k, 0.176 * s, -3.978)
      for (const a of sides) k.ball(brass, 0.512 * s, 0.123, -3.542 + a * 0.177, 0.07, 0.11, 0.061)
    }
    k.tube(0x779a98, 0, 0.519, -3.54, 0.344, 0.006, 1, 42, half, 0, 0, 2.21)
    for (const u of sides)
      k.rod('2', [-0.804, 0.686, -3.53 + u * 0.04], [-0.225, 0.686, -3.53 + u * 0.04], 0.038)
    k.tube(china, -0.5, 0.745, -3.53, 0.085, 0.043)
    k.box(0xf0decf, -0.506, 0.786, -3.536, 0.083, 0.031, 0.055, pi / 6)
    block(0, -3.558, 2.113, 1.11)
  }
}
