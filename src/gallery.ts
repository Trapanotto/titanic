import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, half, pi, brass, cream, light, sides, dayglass, type XYZ } from './craft.ts'
import { aft, fore, porch, shell } from './parlours.ts'
import { windowPitch, windowX, serviceDoor } from './sashes.ts'
import { palm, bouquet } from './botany.ts'

export type Obstacle = (x: number, z: number, w: number, d: number) => void
const green = 0x234938,
  cane = 0x936237,
  wood = '20'
const pad = new RoundedBoxGeometry(1, 1, 1, 3, 0.14)
const weave = new T.PlaneGeometry(1, 1, 28, 9)
function profile(u: number, v: number): XYZ {
  const bend = Math.pow(2 * u, 4)
  return [u * (0.92 + v * 0.08), v * (0.98 - 0.118 * bend), 0.097 * bend - 0.116 * v]
}
{
  const pos = weave.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...profile(pos.getX(i), pos.getY(i) + 0.5))
  weave.computeVertexNormals()
}
type Kind = 'sofa' | 'arm' | 'chair' | 'deck'
function wicker(kind: Kind) {
  const k = new Craft(),
    deck = kind === 'deck',
    sofa = kind === 'sofa',
    slim = kind === 'chair'
  const w = sofa ? 1.98 : slim ? 0.495 : 0.666,
    h = deck ? 0.782 : slim ? 0.538 : 0.607
  const y = deck ? 0.361 : 0.418
  const at = (u: number, v: number): XYZ => {
    const [x, Y, z] = profile(u, v)
    return [x * w, y + Y * h, -0.222 + z - (deck ? 0.262 * v : 0)]
  }
  k.shade(0, 0, w * 1.87, deck ? 2.92 : 1.38)
  k.box('25', 0, y - 0.036, 0, w, 0.096, 0.536)
  k.put(pad, deck ? '33' : '28', [0, y + 0.037, 0.034], [w - 0.06, 0.099, 0.512])
  // Curved woven panel with bindings, uprights and a rear face.
  if (deck) {
    k.box('25', 0, y + h * 0.47, -0.404, w - 0.031, h + 0.035, 0.034, 0, -0.449)
    k.box('25', 0, y - 0.128, 0.57, w - 0.078, 0.049, 0.849, 0, 0.26)
    k.shade(0, 0.71, w * 1.44, 1.163)
  } else {
    k.put(weave, sofa ? '25/4/1' : '25', [0, y, -0.222], [w, h, 1])
    k.put(weave, sofa ? '25/4/1' : '25', [0, y, -0.242], [w, h, 1], [0, pi, 0])
  }
  const n = sofa ? 32 : 16
  for (let i = 0; i <= n; i++) {
    const u = i / n - 0.5
    if (i > 0) k.rod(cane, at(u - 1 / n, 1), at(u, 1), 0.021)
    if (i % 2 === 0) k.rod(cane, at(u, 0), at(u, 1), 0.009)
    k.rod(cane, [u * w, y - 0.079, 0.271], [u * w, y + 0.011, 0.271], 0.006)
  }
  for (const q of sides) {
    const x = q * (w * 0.5 - 0.019)
    for (const j of sides) {
      k.rod(cane, [x, 0.012, j * 0.265], [x * 0.95, y - 0.031, j * 0.212], 0.025)
      for (const a of [0.046, 0.064, 0.082]) k.tube('25', x * 0.99, a, j * (0.265 - 0.13 * a), 0.027, 0.013)
    }
    k.rod(cane, [x, 0.149, -0.239], [x, 0.149, 0.239], 0.014)
    if (!slim) {
      for (let j = 0; j < 8; j++) {
        const z = -0.268 + j * 0.071
        k.rod(cane, [x * 0.96, y, z], [x, y + 0.214 - (0.02 * j) / 7, z], 0.01)
      }
      k.rod(cane, [x, y + 0.219, deck ? -0.336 : -0.238], [x, y + 0.195, 0.237], 0.032)
      k.rod(cane, [x, y + 0.195, 0.237], [x * 0.95, y, 0.228], 0.025)
      k.ball(cane, x, y + 0.195, 0.237, 0.036)
    }
    if (deck) {
      k.rod(cane, [x, y, 0.168], [x, 0.123, 0.995], 0.023)
      k.rod(cane, [x, 0.048, -0.644], [x, y + 0.256, -0.291], 0.02)
      k.rod(cane, [x, 0.06, 0.22], [x, 0.207, 0.815], 0.023)
    }
  }
  k.rod(cane, [-w * 0.489, 0.149, -0.23], [w * 0.489, 0.149, -0.23], 0.018)
  for (const x of sofa ? [-0.644, 0, 0.644] : [0]) k.seats.push({ x, z: 0.02, yaw: pi, pitch: -0.141 })
  return k
}
function teaTable(i: number) {
  const k = new Craft()
  k.shade(0, 0, 1.63, 1.29)
  k.box('25', 0, 0.718, 0, 0.762, 0.086, 0.762)
  k.box('37', 0, 0.765, 0, 0.711, 0.008, 0.711)
  k.box('25', 0, 0.217, 0, 0.63, 0.048, 0.639)
  for (const q of sides)
    for (const r of sides) {
      k.rod(cane, [q * 0.348, 0.012, r * 0.348], [q * 0.311, 0.7, r * 0.311], 0.025)
      k.rod(cane, [q * 0.312, 0.456, r * 0.312], [q * 0.12, 0.678, r * 0.312], 0.014)
      k.rod(cane, [q * 0.312, 0.456, r * 0.312], [q * 0.312, 0.678, r * 0.12], 0.014)
    }
  if (i === 1) {
    for (let j = 0; j < 4; j++)
      k.box(j % 2 === 0 ? '1' : '32', -0.13, 0.776 + 0.018 * j, 0.105, 0.214, 0.018, 0.291, -0.317)
    k.box('35', -0.13, 0.842, 0.105, 0.181, 0.005, 0.257, -0.317)
  } else {
    bouquet(k, 0, 0.763, -0.106)
  }
  for (const q of sides) {
    const x = q * 0.224,
      z = i === 1 ? -0.195 : 0.167
    k.tube(cream, x, 0.782, z, 0.09, 0.018, 1.06, 32)
    k.tube(cream, x, 0.827, z, 0.035, 0.072, 1.321)
    k.tube(0x502113, x, 0.861, z, 0.044, 0.003)
    k.ring(brass, x, 0.865, z, 0.046, 0.002, half)
    k.ring(brass, x, 0.793, z, 0.079, 0.002, half)
    k.ring(cream, x + 0.054, 0.827, z, 0.019, 0.006)
    k.box(brass, x - 0.055, 0.798, z, 0.008, 0.005, 0.124, 0.054)
    k.ball(brass, x - 0.058, 0.799, z - 0.059, 0.013, 0.004, 0.023)
  }
  return k
}
function doubleDoor(k: Craft, x: number, z: number, a: number, w: number) {
  const d = new Craft()
  for (const q of sides) {
    d.box('20', (q * w) / 4, 1.084, 0, w / 2 - 0.007, 2.168, 0.083)
    for (const [y, h] of [
      [0.493, 0.748],
      [1.534, 1.019],
    ])
      d.box('2', (q * w) / 4, y, 0.052, w / 2 - 0.129, h, 0.043)
    d.box(wood, (q * w) / 2, 1.141, 0, 0.108, 2.282, 0.17)
    d.box(brass, q * 0.079, 1.031, 0.085, 0.067, 0.235, 0.021)
    d.ball(brass, q * 0.079, 1.061, 0.153, 0.046)
    for (const h of [0.212, 1.024, 1.91]) d.tube(brass, q * (w / 2 - 0.057), h, 0.072, 0.016, 0.151)
  }
  d.box(wood, 0, 2.212, 0, w + 0.185, 0.096, 0.184)
  k.merge(d, x, 0, z, a)
}
function heater(k: Craft, x: number, z: number, yaw: number) {
  const a = new Craft()
  a.box('1', 0, 0.432, 0, 1.116, 0.647, 0.142)
  a.box(0x251d18, 0, 0.432, 0.088, 0.979, 0.494, 0.04)
  for (let i = -21; i <= 21; i++) a.box(brass, i * 0.023, 0.432, 0.121, 0.008, 0.486, 0.011)
  for (let i = -8; i <= 8; i++) a.box(brass, 0, 0.432 + i * 0.03, 0.124, 0.989, 0.008, 0.009)
  for (const q of sides) {
    a.box('22/2/.25', 0, 0.432 + q * 0.268, 0.121, 1.057, 0.059, 0.046)
    a.box(brass, q * 0.503, 0.432, 0.121, 0.056, 0.533, 0.046)
  }
  a.ring(brass, 0, 0.43, 0.14, 0.108, 0.015)
  a.ball(brass, 0, 0.43, 0.14, 0.065, 0.065, 0.022)
  k.merge(a, x, 0, z, yaw)
}
export function privateDeck(k: Craft, s: number, block: Obstacle, on: boolean) {
  const length = fore - aft,
    center = (fore + aft) / 2,
    yaw = s > 0 ? 0 : pi
  const span = windowPitch
  const set = { arm: wicker('arm'), chair: wicker('chair'), deck: wicker('deck'), sofa: wicker('sofa') }
  function seat(kind: Kind, x: number, z: number, a: number) {
    k.merge(set[kind], x, 0, z * s, yaw + s * a)
    const w = kind === 'sofa' ? 1.98 : kind === 'chair' ? 0.496 : 0.673,
      deck = kind === 'deck'
    block(
      x + (deck ? 0.176 * Math.sin(a) : 0),
      z + (deck ? 0.176 * Math.cos(a) : 0),
      w + 0.042,
      deck ? 1.58 : 0.58,
    )
  }
  for (const x of [aft + 0.496, fore - 0.496])
    for (const z of [porch + 0.46, shell - 0.46]) {
      palm(k, x, s * z, 0.91)
      block(x, z, 0.418, 0.418)
    }
  for (const q of sides) k.box(wood, center, 2.426, s * (11.685 + q * 1.119), length, 0.205, 0.121)
  for (let i = 0; i < 12; i++) {
    const x = windowX(i),
      door = serviceDoor(s, i)
    k.box(wood, x - span / 2, 2.449, 11.685 * s, 0.117, 0.192, 4.57)
    for (const q of sides) {
      const z = (11.685 + q * 2.199) * s
      if (q === 1 || Math.abs(x - span / 2 - 20.91) > 0.72)
        k.box(wood, x - span / 2, 1.247, z, 0.101, 2.495, 0.097)
      k.box(wood, x, 2.302, z, span, 0.096, 0.094)
      const left = x - span / 2,
        right = x + span / 2
      const l = q === -1 && left >= 20.22 ? Math.max(left, 21.6) : left
      const r = q === -1 && right <= 21.6 ? Math.min(right, 20.22) : right
      if (r <= l) continue
      for (const y of [0.114, 0.776]) k.box(wood, (l + r) / 2, y, z, r - l, 0.095, 0.119)
      k.box(green, (l + r) / 2, 0.437, z, r - l, 0.589, 0.074)
      for (let j = 0; j < 4; j++) k.box(0x355444, l + ((r - l) * (j + 0.5)) / 4, 0.439, z, 0.023, 0.586, 0.085)
      if (q === 1 || Math.abs(x - span / 2 - 20.91) > 0.72)
        k.rod(wood, [x - span / 2, 2.05, z], [x - span / 2, 2.417, z - q * s * 0.356], 0.053)
    }
    if (door) {
      k.box(cream, x, 1.261, s * shell, span, 2.54, 0.069)
      doubleDoor(k, x, s * (shell - 0.172), yaw + pi, 1.109)
    } else {
      k.box(cream, x, 0.435, s * shell, span, 0.87, 0.092)
      k.box(cream, x, 2.352, s * shell, span, 0.395, 0.092)
      k.box(dayglass, x, 1.5, s * shell, span, 1.339, 0.052)
      const frameZ = s * (shell - 0.097)
      for (const q of sides) {
        k.box(cream, x + q * (span / 2 - 0.046), 1.503, frameZ, 0.136, 1.422, 0.127)
        k.box(wood, x, 1.504 + q * 0.652, frameZ, span, 0.079, 0.184)
        k.box(brass, x + q * (span / 2 - 0.131), 1.503, frameZ, 0.022, 1.284, 0.109)
        k.box(brass, x + 0.311 * q, 0.978, frameZ - s * 0.064, 0.041, 0.108, 0.042)
        k.ball(brass, x + 0.311 * q, 1.016, frameZ - s * 0.112, 0.028)
      }
    }
    if (i % 2 === 0)
      for (const q of sides) {
        const z = s * (11.685 + q * 1.124)
        k.tube(brass, x, 2.278, z, 0.088, 0.114, 0.791)
        k.tube(brass, x, 2.208, z, 0.052, 0.062, 1.714)
        k.ball(on ? light : cream, x, 2.129, z, 0.085, 0.113, 0.085)
      }
  }

  k.box('3/3/1', aft + 0.058, 1.27, s * 11.685, 0.042, 2.54, 4.52)
  k.box(wood, aft + 0.104, 1.604, s * 11.685, 0.054, 0.906, 1.413)
  k.box('35', aft + 0.137, 1.604, s * 11.685, 0.018, 0.801, 1.296)
  for (const x of [13.257, 21.98]) heater(k, x, s * (porch + 0.186), yaw)
  const groups = s > 0 ? [10.099, 14.442, 18.656] : [10.121, 14.428, 18.711]
  for (const [i, x] of groups.entries()) {
    k.merge(teaTable(i), x, 0, s * 10.886, s < 0 ? pi : 0)
    block(x, 10.886, 0.762, 0.762)
    if (i !== 1) seat('sofa', x, 10.036, 0)
    else for (const q of sides) seat('chair', x + q * 0.382, 10.073, q * -0.125)
    seat(i === 1 ? 'chair' : 'arm', x - 0.907, 10.924, half + 0.195)
    seat('arm', x + 0.902, 10.959, -half - 0.131)
  }
  for (const x of [12.233, 16.472]) seat('chair', x, 10.211, x === 12.233 ? 0.19 : -0.194)
  for (const x of s > 0 ? [11.89, 15.58, 19.031] : [10.274, 14.311, 18.471])
    seat('deck', x, 12.88, s > 0 ? -0.328 : 0.246)
}
