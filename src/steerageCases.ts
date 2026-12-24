import * as T from 'three'
import { Craft, brass, cream, dark, half, sides, pi } from './craft.ts'
import type { Floor } from './walk.ts'
import { luggage } from './joinery.ts'
import { hang } from './thirdWalls.ts'
const hide = new T.MeshStandardMaterial({ color: 0x72472e, roughness: 0.547 })
const buckles = new T.MeshStandardMaterial({ color: 0x8f7548, metalness: 0.57, roughness: 0.36 })
const button = new T.SphereGeometry(0.006, 6, 5)
const twine = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    [
      [-0.148, 0.311, 0.266],
      [-0.138, 0.256, 0.291],
      [0, 0.239, 0.297],
      [0.138, 0.256, 0.291],
      [0.148, 0.311, 0.266],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  ),
  18,
  0.017,
  7,
  false,
)
export function baggage(k: Craft, f: Floor, x: number, z: number, d: number, index: number) {
  const a = new Craft(),
    shade = index % 2 ? 0x343e38 : 0x643d28
  a.box(shade, 0, 0.264, 0, 1.038, 0.501, 0.517)
  for (let j = 0; j < 8; j++) {
    const u = (j - 3.5) * 0.063
    a.box(hide, 0, 0.521 + 0.035 * Math.cos(u * 6.21), u, 1.038, 0.04, 0.063, 0, 0.209 * Math.sin(u * 6.21))
  }
  for (const h of [0.037, 0.372, 0.491]) {
    a.box('0', 0, h, 0, 1.057, 0.038, 0.538)
    for (const s of sides) for (let i = 0; i < 11; i++) a.put(button, brass, [(i - 5) * 0.095, h, s * 0.271])
  }
  for (const s of sides) {
    a.box(hide, s * 0.311, 0.265, 0, 0.057, 0.53, 0.551)
    a.box(hide, s * 0.311, 0.556, 0, 0.057, 0.028, 0.514)
    for (const q of sides) {
      for (const h of [0.079, 0.453]) a.box(buckles, s * 0.493, h, q * 0.23, 0.074, 0.138, 0.078)
      a.box(buckles, q * 0.311, 0.409, s * 0.282, 0.079, 0.097, 0.024)
      a.box(dark, q * 0.311, 0.421, s * 0.297, 0.053, 0.049, 0.011)
      a.box(brass, q * 0.311, 0.396, s * 0.305, 0.01, 0.071, 0.014)
    }
  }
  a.put(twine, hide, [0, 0, 0])
  for (const q of sides) a.box(brass, 0.148 * q, 0.32, 0.277, 0.053, 0.084, 0.028)
  a.box(cream, -0.205, 0.154, 0.265, 0.14, 0.074, 0.007, 0, 0, 0.146)
  a.box(0x9c553a, -0.205, 0.154, 0.27, 0.128, 0.044, 0.005, 0, 0, 0.146)
  a.shade(0, 0, 1.819, 1.164)
  const bag = new Craft()
  luggage(bag, 0, 0, 0, index % 2 === 1)
  a.merge(bag, 0.072, 0.578, 0, index % 2 ? -0.119 : 0.157, 0.929)
  // A narrow, retaining shelf over the passenger's baggage.
  a.box('0', 0, 1.585, -0.168, 1.119, 0.037, 0.339)
  for (const s of sides) {
    a.rod(dark, [s * 0.411, 1.379, -0.327], [s * 0.411, 1.577, -0.036], 0.012)
    a.rod(brass, [s * 0.499, 1.587, -0.027], [s * 0.499, 1.684, -0.027], 0.009)
  }
  a.rod(brass, [-0.512, 1.682, -0.027], [0.512, 1.682, -0.027], 0.009)
  for (let j = 0; j < 6; j++) {
    const u = -0.466 + j * 0.047,
      h = 0.211 + (j % 3) * 0.024
    a.box([0x364641, 0x5e4327, 0x733830][(j + index) % 3], u, 1.605 + h / 2, -0.187, 0.044, h, 0.169)
    a.box(0xe6d4af, u, 1.607 + h / 2, -0.177, 0.034, h - 0.008, 0.139)
    for (const y of [1.638, 1.777]) a.box(brass, u, y, -0.101, 0.04, 0.007, 0.006)
  }
  for (let j = 0; j < 4; j++) a.box(0xf3e6cb, 0.185, 1.606 + j * 0.007, -0.167, 0.158, 0.007, 0.106, 0.18 * j)
  a.tube(0x293630, 0.369, 1.658, -0.155, 0.043, 0.107, 1, 16)
  a.tube(brass, 0.369, 1.721, -0.155, 0.031, 0.022, 1, 16)
  k.merge(a, x, 0, z, d > 0 ? pi : 0)
  f.add(x, z, 1.088, 0.631)
}
const shoe = new T.SphereGeometry(1, 14, 8)
const boot = new T.MeshStandardMaterial({ color: 0x4d3325, roughness: 0.339 })
export function pegs(k: Craft, x: number, z: number, d: number) {
  const a = new Craft()
  a.box('0', 0, 1.671, 0.069, 0.881, 0.123, 0.04)
  for (let i = -2; i <= 2; i++) {
    const u = i * 0.171
    a.tube(brass, u, 1.642, 0.09, 0.024, 0.029, 1, 10, 0, half)
    a.rod(brass, [u, 1.642, 0.1], [u, 1.682, 0.185], 0.009)
    a.ball(brass, u, 1.682, 0.185, 0.015)
  }
  // Jackets and caps on some of the hooks.
  for (let i = -2; i <= 2; i++) hang(a, Math.abs(Math.round(x * 3 + z * 5)) + i + 2, i * 0.171, 1.64, 0.1, 0)
  const hat = new Craft()
  hat.tube(0x564332, 0, 0.061, 0, 0.119, 0.127, 0.901, 24, 0, 0, 0, 1.122)
  hat.tube(0x282622, 0, 0.033, 0, 0.122, 0.042, 0.964, 24, 0, 0, 0, 1.117)
  hat.tube(0x584536, 0, 0.01, 0, 0.184, 0.012, 1, 28, 0, 0, 0, 1.146)
  a.merge(hat, 0.192, 1.808, 0.144)
  a.box('1', 0, 1.786, 0.182, 0.891, 0.044, 0.353)
  for (const u of [-0.188, -0.073]) {
    a.put(shoe, dark, [u, 0.018, 0.206], [0.058, 0.021, 0.145])
    a.put(shoe, boot, [u, 0.058, 0.237], [0.053, 0.049, 0.116])
    a.tube(boot, u, 0.101, 0.137, 0.062, 0.163, 0.844, 16)
    a.tube(dark, u, 0.184, 0.137, 0.041, 0.003, 1, 16)
    for (let i = 0; i < 5; i++)
      a.rod(
        dark,
        [u - 0.023, 0.108 + i * 0.012, 0.201 - i * 0.006],
        [u + 0.023, 0.113 + i * 0.012, 0.201 - i * 0.006],
        0.003,
      )
  }
  k.merge(a, x, 0, z, d > 0 ? pi : 0)
}
export function stool(k: Craft, f: Floor, x: number, z: number, d: number) {
  for (const u of sides) {
    for (const v of sides)
      k.rod('0', [x + u * 0.176, 0, z + v * 0.165], [x + u * 0.128, 0.431, z + v * 0.113], 0.017)
    k.rod('1', [x + u * 0.158, 0.17, z - 0.136], [x + u * 0.158, 0.17, z + 0.136], 0.012)
  }
  k.tube('0', x, 0.433, z, 0.212, 0.048, 1, 24)
  k.tube(0xb59469, x, 0.46, z, 0.183, 0.011, 1, 24)
  k.shade(x, z, 0.817)
  f.add(x, z, 0.432, 0.432)
  k.seats.push({ x, z, yaw: d * half, pitch: -0.175 })
}
