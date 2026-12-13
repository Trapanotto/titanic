import * as T from 'three'
import { Craft, brass, cream, dark, half, pi, sides } from './craft.ts'
import { station, locker } from './berthsOutfit.ts'
import type { Floor } from './walk.ts'
import { enamel } from './yard.ts'

const porcelain = new T.MeshStandardMaterial({ color: 0xeee9d9, roughness: 0.256 })
const steel = new T.MeshStandardMaterial({ color: 0x535a5a, metalness: 0.57, roughness: 0.524 })
const bowl = new T.LatheGeometry(
  [
    [0.128, 0.021],
    [0.136, 0.053],
    [0.104, 0.11],
    [0.099, 0.214],
    [0.126, 0.269],
    [0.166, 0.311],
    [0.183, 0.349],
    [0.181, 0.396],
    [0.154, 0.396],
    [0.143, 0.339],
    [0.11, 0.309],
    [0.063, 0.24],
    [0, 0.217],
  ].map((a) => new T.Vector2(...a)),
  32,
)
const chain = new T.TorusGeometry(0.007, 0.0019, 5, 8)
const seat = new T.TorusGeometry(0.176, 0.029, 9, 36)
const deck = 0xaca897
function stall(k: Craft, f: Floor, x: number, z: number) {
  const a = new Craft()
  a.put(bowl, porcelain, [0, 0, 0.424], [1, 1, 1.291])
  a.tube(steel, 0, 0.019, 0.424, 0.156, 0.038, 1, 20, 0, 0, 0, 1.301)
  a.tube(0x708986, 0, 0.253, 0.424, 0.076, 0.012, 1, 20, 0, 0, 0, 1.262)
  a.put(seat, '1', [0, 0.423, 0.424], [1, 1.29, 0.651], [half, 0, 0])
  a.box('1', 0, 0.41, 0.204, 0.314, 0.039, 0.084)
  a.tube(steel, 0, 1.018, 0.12, 0.026, 1.545)
  a.rod(steel, [0, 0.258, 0.12], [0, 0.258, 0.332], 0.025)
  a.box(steel, 0, 1.943, 0.156, 0.534, 0.311, 0.238)
  for (const h of [1.793, 2.092]) a.box(dark, 0, h, 0.156, 0.563, 0.039, 0.249)
  for (const h of [0.446, 1.1, 1.695]) a.tube(brass, 0, h, 0.12, 0.034, 0.042)
  a.rod(brass, [0.127, 1.976, 0.278], [0.269, 2.013, 0.378], 0.011)
  for (let i = 0; i < 38; i++)
    a.put(chain, brass, [0.269, 2.008 - i * 0.016, 0.378], [1, 1.7, 1], [0, i % 2 ? half : 0, 0])
  a.tube('0', 0.269, 1.379, 0.378, 0.023, 0.099, 0.68, 14)
  for (const s of sides) a.ball(brass, 0.269, 1.379 + s * 0.054, 0.378, 0.018)
  a.shade(0, 0.476, 0.903, 1.05)
  k.merge(a, x, 0, z)
  f.add(x, z + 0.341, 0.492, 0.726)
}
export function lavatory(k: Craft, f: Floor, W: number, L: number) {
  const z = L / 3,
    center = 2 * z
  k.box('11/4/3', (W + 0.97) / 2, 0.005, center, W - 0.97, 0.009, 2 * z - 0.098)
  k.box(steel, 4.226, 0.012, center, 5.793, 0.012, 0.078)
  for (let i = 0; i < 115; i++) k.box(dark, 1.376 + i * 0.05, 0.019, center, 0.022, 0.009, 0.066)
  for (let i = 0; i < 6; i++) station(k, f, 1.771 + i * 0.954, L - 0.336, pi, true, i % 3 === 1)
  k.rod(steel, [1.113, 0.284, L - 0.131], [W - 0.17, 0.284, L - 0.131], 0.038, 12)
  k.rod(brass, [1.113, 0.473, L - 0.131], [W - 0.17, 0.473, L - 0.131], 0.021, 12)
  for (let j = 0; j < 4; j++) {
    const u = 1.124 + j * 1.331
    k.box(0xbbc2b9, u, 1.112, z + 0.966, 0.055, 1.929, 1.777)
    k.box('0', u, 2.076, z + 0.966, 0.082, 0.037, 1.794)
    k.tube(steel, u, 1.04, z + 1.846, 0.036, 2.077)
    k.tube(dark, u, 0.05, z + 1.846, 0.051, 0.095)
    f.add(u, z + 0.951, 0.09, 1.866)
    if (j === 3) break
    const x = u + 0.6655
    stall(k, f, x, z + 0.062)
    // Doors are secured against the side partitions in their open position.
    k.box(deck, u + 0.087, 1.114, z + 1.314, 0.049, 1.843, 1.041)
    k.box(brass, u + 0.116, 0.967, z + 0.947, 0.024, 0.174, 0.071)
    k.ball(brass, u + 0.168, 1.011, z + 0.947, 0.035)
    for (const h of [0.346, 1.89]) k.tube(brass, u + 0.061, h, z + 1.842, 0.018, 0.126)
    f.add(u + 0.087, z + 1.314, 0.108, 1.04)
    k.box(cream, x, 2.121, z + 1.846, 1.349, 0.11, 0.079)
  }
  locker(k, f, 6.683, z + 0.322, 0, 8)
  locker(k, f, W - 0.289, center + 1.958, -half, 6)
  k.box(enamel('WASH PLACE'), W - 0.113, 2.139, center, 1.011, 0.223, 0.056, -half)
  // Oak changing bench.
  for (const d of sides) {
    k.box('0', 6.632, 0.461, center + d * 0.168, 0.382, 0.057, 1.182)
    k.box(steel, 6.632, 0.407, center + d * 0.609, 0.331, 0.037, 0.079)
    for (const s of sides) k.tube(steel, 6.632 + s * 0.133, 0.211, center + d * 0.59, 0.019, 0.422)
    k.seats.push({ x: 6.632, z: center + d * 0.42, yaw: half, pitch: -0.147 })
  }
  k.shade(6.632, center, 1.117, 2.263)
  f.add(6.632, center, 0.431, 1.556)
}
