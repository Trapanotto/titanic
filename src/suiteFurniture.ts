import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, half, pi, brass, cream, linen, sides, type Finish } from './craft.ts'
import { props } from './clutterProps.ts'
import { chair, cushionForBerth, table } from './furniture.ts'
import { basin } from './basin.ts'
import { luggage, border } from './joinery.ts'
import { bouquet, palm } from './botany.ts'
import type { Obstacle } from './gallery.ts'

const velvet = new RoundedBoxGeometry(1, 1, 1, 3, 0.214)
const edge = new RoundedBoxGeometry(1, 1, 1, 2, 0.078)
const china = new T.MeshStandardMaterial({ color: 0xfffcf1, roughness: 0.226 })
const walnut = '31',
  gold = 0xc9934d

function mirror(k: Craft, y: number, w: number, h: number, z: number) {
  k.box(walnut, 0, y, z, w + 0.149, h + 0.158, 0.057)
  border(k, 0, y, z + 0.042, w + 0.093, h + 0.099, brass, 0.028)
  border(k, 0, y, z + 0.053, w + 0.031, h + 0.035, gold, 0.032)
  k.glass(0, y, z + 0.057, w, h)
  for (const q of sides) {
    for (const j of sides) {
      k.ball(brass, q * (w / 2 + 0.051), y + j * (h / 2 + 0.051), z + 0.064, 0.029, 0.031, 0.019)
    }
    k.ball(brass, 0.066 * q, y + h / 2 + 0.102, z + 0.052, 0.084, 0.025, 0.021)
  }
  k.ring(brass, 0, y + h / 2 + 0.117, z + 0.038, 0.056, 0.012)
  k.ball(brass, 0, y + h / 2 + 0.117, z + 0.039, 0.032, 0.032, 0.023)
}
function mantel(k: Craft, oak: boolean) {
  const stone = oak ? '31' : '36'
  k.shade(0, 0.26, 2.98, 1.421)
  k.box('36', 0, 0.044, 0.246, 1.719, 0.081, 0.537)
  k.box('24', 0, 0.449, 0.13, 1.277, 0.817, 0.182)
  k.box(0x110e0b, 0, 0.45, 0.225, 0.936, 0.683, 0.013)
  k.box(stone, 0, 0.886, 0.168, 1.503, 0.293, 0.346)
  k.box(oak ? '22/2/.25' : '3/2/.26', 0, 0.9, 0.348, 1.199, 0.183, 0.033)
  for (const [y, d, h] of [
    [0.756, 0.387, 0.032],
    [1.015, 0.374, 0.053],
    [1.056, 0.407, 0.037],
    [1.096, 0.438, 0.041],
  ])
    k.box(h === 0.037 ? brass : stone, 0, y, d / 2, 1.514 + d * 0.32, h, d)
  for (const q of sides) {
    const x = q * 0.651
    k.box(stone, x, 0.511, 0.151, 0.235, 0.871, 0.283)
    k.tube(stone, x, 0.489, 0.306, 0.083, 0.709, 0.844, 24)
    for (let i = -3; i <= 3; i++) {
      const a = (i * pi) / 8
      k.tube(gold, x + 0.073 * Math.sin(a), 0.481, 0.298 + 0.071 * Math.cos(a), 0.006, 0.567, 1, 6)
    }
    for (const y of [0.143, 0.191, 0.784, 0.861, 0.898]) {
      k.tube(brass, x, y, 0.299, 0.095, 0.028)
    }
    k.box(stone, x, 0.138, 0.257, 0.232, 0.119, 0.279)
    k.box(stone, x, 0.923, 0.257, 0.232, 0.115, 0.279)
    k.ball(brass, x, 0.929, 0.397, 0.051, 0.051, 0.026)
    k.tube(brass, q * 0.397, 0.215, 0.458, 0.021, 0.27)
    k.ball(brass, q * 0.397, 0.353, 0.458, 0.034)
    // Symmetrical blue porcelain mantel urns with gilt handles.
    k.tube(brass, x, 1.132, 0.211, 0.082, 0.028, 0.8)
    k.ball('7', x, 1.251, 0.211, 0.083, 0.108, 0.083)
    k.tube(brass, x, 1.359, 0.211, 0.045, 0.056, 1.42)
    k.ball(brass, x, 1.402, 0.211, 0.025)
    for (const j of sides) k.ring(brass, x + j * 0.079, 1.293, 0.212, 0.043, 0.008)
  }
  // On the shelf: the clock, faces from home, and whatever the post brought.
  k.merge(props.clock(), 0.03, 1.118, 0.17)
  k.merge(props.photographs(), oak ? -0.33 : 0.36, 1.118, 0.2, oak ? 0.1 : -0.12)
  k.merge(props.invitations(), oak ? 0.35 : -0.34, 1.118, 0.1)
  k.merge(props.handkerchief(), oak ? 0.2 : -0.18, 1.118, 0.28, 0.6)
  // Ash and cinders on the hearth.
  k.ball(0x5d5852, 0.02, 0.09, 0.4, 0.3, 0.014, 0.06)
  for (let i = 0; i < 14; i++)
    k.ball(
      i % 4 ? 0x4c4741 : 0x1b1b1e,
      Math.sin(i * 2.7) * 0.42,
      0.092,
      0.37 + 0.09 * Math.sin(i * 1.3),
      0.011,
      0.008,
      0.012,
    )
  for (let i = -6; i <= 6; i++) {
    k.rod(0x392b21, [i * 0.061, 0.13, 0.262], [i * 0.061, 0.223, 0.446], 0.01)
    k.ball(0x27272b, i * 0.056, 0.191, 0.335, 0.057, 0.049, 0.067)
  }
  for (let j = 0; j < 4; j++)
    k.rod(brass, [-0.395, 0.169 + j * 0.044, 0.426], [0.395, 0.169 + j * 0.044, 0.426], 0.009)
  mirror(k, 1.713, 1.112, 0.922, 0.046)
}
function chester(k: Craft, x: number, z: number, yaw: number, w: number, mat: Finish) {
  const b = new Craft()
  b.shade(0, 0, w * 1.557, 1.517)
  b.put(edge, '1', [0, 0.264, 0], [w, 0.193, 0.746])
  b.put(velvet, mat, [0, 0.691, -0.292], [w, 0.671, 0.223], [-0.154, 0, 0])
  b.put(velvet, mat, [0, 0.982, -0.349], [w, 0.154, 0.246])
  for (const q of sides) {
    for (const r of sides) {
      b.tube(walnut, q * (w / 2 - 0.102), 0.132, r * 0.282, 0.046, 0.231, 1.241)
      b.ball(brass, q * (w / 2 - 0.102), 0.044, r * 0.282, 0.038)
    }
    b.put(velvet, mat, [q * (w / 2 - 0.1), 0.538, 0], [0.19, 0.387, 0.738])
    b.put(velvet, mat, [q * (w / 2 - 0.1), 0.73, 0], [0.235, 0.159, 0.79])
    b.ball(brass, q * (w / 2 - 0.1), 0.702, 0.396, 0.037, 0.034, 0.009)
  }
  for (let i = 0; i < 3; i++) {
    const x = ((i - 1) * (w - 0.339)) / 3
    b.put(velvet, mat, [x, 0.427, 0.064], [(w - 0.372) / 3, 0.161, 0.555])
    b.seats.push({ x, z: 0.068, yaw: pi, pitch: -0.16 })
  }
  for (let i = -12; i <= 12; i++) b.ball(brass, (i * (w - 0.144)) / 24, 0.317, 0.371, 0.009)
  k.merge(b, x, 0, z, yaw)
}
export function saloon(k: Craft, s: number, x: number, block: Obstacle) {
  const port = s < 0
  const a = new Craft()
  mantel(a, port)
  k.merge(a, 22.861, 0, s * 6.476, -half)
  block(22.586, 6.476, 0.645, 1.742)
  chester(k, 19.391, 8.03 * s, half, 1.926, port ? '26/2/1' : '34/2/1')
  block(19.391, 8.03, 0.78, 1.92)
  table(k, 20.274, s * 8.091, 0.353, 0, 'lounge')
  k.merge(props.tea(), 20.48, 0.59, s * 8.091 + 0.14, 0.6)
  k.merge(props.letter(), 20.1, 0.59, s * 8.091 + 0.19, port ? 0.4 : 2.1)
  k.merge(props[port ? 'spectacles' : 'gloves'](), 20.26, 0.59, s * 8.091 - 0.23, 0.3)
  block(20.274, 8.091, 0.659, 0.66)
  const upholstery = port ? '26' : 0x4b7252
  for (const [x1, z, ang] of [
    [19.99, 5.124, 0.876],
    [22.202, 7.922, -1.872],
    [21.963, 4.719, -0.597],
  ]) {
    chair(k, x1, z * s, (s > 0 ? 0 : pi) + s * ang, upholstery)
    block(x1, z, 0.512, 0.531)
  }
  palm(k, x + 1.59, s * 8.89, 0.72)
  block(x + 1.59, 8.89, 0.338, 0.359)
  const sideboard = new Craft()
  drawers(sideboard, 1.212, 0.841, port ? '20' : '31')
  bouquet(sideboard, -0.379, 0.891, 0.011)
  for (let j = 0; j < 3; j++) {
    sideboard.box('26', 0.204, 0.913 + j * 0.053, 0.027, 0.256, 0.051, 0.332, j * 0.16)
    sideboard.box(cream, 0.214, 0.913 + j * 0.053, 0.027, 0.248, 0.035, 0.333, j * 0.16)
  }
  sideboard.box(brass, 0, 1.59, -0.252, 1.14, 0.813, 0.041)
  sideboard.box(port ? '12' : '35', 0, 1.59, -0.224, 1.048, 0.727, 0.026)
  k.merge(sideboard, 19.264, 0, s * 4.746, half)
  block(19.264, 4.746, 0.564, 1.227)
}
function drawers(a: Craft, w: number, y: number, wood: Finish) {
  a.shade(0, 0, w * 1.612, 1.101)
  a.box(wood, 0, y / 2 + 0.049, 0, w, y - 0.106, 0.471)
  a.put(edge, '36', [0, y + 0.02, 0], [w + 0.046, 0.06, 0.502])
  for (let i = 0; i < 3; i++) {
    const h = (y - 0.16) / 3,
      v = 0.119 + (i + 0.5) * h
    a.box('31', 0, v, 0.244, w - 0.07, h - 0.011, 0.027)
    border(a, 0, v, 0.263, w - 0.128, h - 0.066, '1', 0.018)
    for (const q of sides) {
      a.ball(brass, q * w * 0.288, v, 0.266, 0.033, 0.032, 0.018)
      a.ring(brass, q * w * 0.288, v - 0.026, 0.292, 0.031, 0.006)
    }
  }
  for (const q of sides)
    for (const t of sides) a.ball(wood, q * (w / 2 - 0.06), 0.083, t * 0.184, 0.055, 0.082, 0.055)
}
function periodBed(wood: Finish, cloth: Finish, w: number, style: number) {
  const b = new Craft()
  b.shade(0, 0, w * 1.766, 3.126)
  b.put(edge, linen, [0, 0.484, 0], [w, 0.276, 2.02])
  b.put(edge, '32/3/4', [0, 0.534, 0.202], [w + 0.047, 0.226, 1.698])
  b.put(edge, '28/3/2', [0, 0.662, -0.511], [w + 0.042, 0.069, 0.316])
  b.put(edge, cloth, [0, 0.651, 0.68], [w + 0.077, 0.043, 0.449])
  for (const q of sides) {
    b.box(wood, (q * w) / 2, 0.364, 0, 0.056, 0.204, 2.026)
    b.box(brass, (q * w) / 2, 0.466, 0, 0.051, 0.009, 2.026)
    const h = q === 1 ? 0.813 : 1.173,
      z = q * 1.022
    const frame = style === 54 ? cream : wood
    if (style === 54) {
      // Brass and enamel bedstead for the Empire bedroom.
      for (const y of [0.357, h - 0.049]) b.rod(brass, [-w / 2, y, z], [w / 2, y, z], 0.023, 16)
      for (let i = -6; i <= 6; i++) {
        const x = (w * i) / 14
        b.tube(cream, x, (h + 0.304) / 2, z, 0.014, h - 0.396, 1, 12)
        for (const j of [0.403, h - 0.103]) b.ball(brass, x, j, z, 0.021, 0.029, 0.021)
      }
      for (let j = 0; j < 12; j++) {
        const x1 = w * (j / 12 - 0.5),
          x2 = w * ((j + 1) / 12 - 0.5)
        b.rod(
          brass,
          [x1, h + 0.092 * Math.cos((pi * x1) / w), z],
          [x2, h + 0.092 * Math.cos((pi * x2) / w), z],
          0.021,
          12,
        )
      }
    } else {
      b.box(wood, 0, (h + 0.342) / 2, z, w, h - 0.342, 0.095)
      for (const t of sides) {
        b.box(style === 53 ? '2' : '0', 0, (h + 0.342) / 2, z + t * 0.055, w - 0.153, h - 0.411, 0.02)
        border(b, 0, (h + 0.342) / 2, z + t * 0.071, w - 0.128, h - 0.397, brass, 0.013)
        if (style !== 53) {
          b.ball('2', 0, h - 0.026, z + t * 0.045, w * 0.394, 0.107, 0.044)
          b.ring(brass, 0, h, z + t * 0.097, 0.054, 0.01)
          b.ball(brass, 0, h, z + t * 0.099, 0.027, 0.027, 0.016)
        }
      }
      b.rod(wood, [-w / 2, h, z], [w / 2, h, z], 0.038, 18)
    }
    for (const p of sides) {
      const x = (p * w) / 2
      b.tube(frame, x, h / 2 + 0.038, z, style === 54 ? 0.029 : 0.044, h + 0.051)
      for (const j of [0.075, 0.23, h - 0.044, h + 0.05])
        b.tube(brass, x, j, z, style === 54 ? 0.037 : 0.051, 0.019)
      b.ball(brass, x, h + 0.101, z, 0.053, 0.067, 0.053)
    }
  }
  // Tucked edge and fringes of the coverlet.
  for (let i = -17; i <= 17; i++) {
    const x = (i * w) / 36
    b.rod(cloth, [x, 0.677, 0.483], [x + 0.003 * Math.sin(i), 0.678, 0.418 + 0.012 * Math.cos(i)], 0.0037, 5)
  }
  cushionForBerth(b, 0, 0.714, -0.796, w * 0.985)
  return b
}
export function bedroom(k: Craft, s: number, x: number, n: number, block: Obstacle) {
  const rear = n >= 55,
    yaw = s > 0 ? pi : 0,
    wood = n === 53 ? '1' : n === 54 ? '31' : '0'
  const cloth = n === 53 ? '26' : rear ? '28' : '33'
  const bed = periodBed(wood, cloth, 1.089, n)
  for (const q of sides) {
    k.merge(bed, x + q * 1.018, 0, s * 8.109, yaw)
    block(x + q * 1.018, 8.109, 1.186, 2.138)
  }
  const cabinet = new Craft()
  drawers(cabinet, 0.61, 0.646, wood)
  cabinet.tube(brass, 0, 0.825, 0, 0.023, 0.336)
  cabinet.tube(brass, 0, 0.715, 0, 0.103, 0.037, 0.647)
  cabinet.tube('28', 0, 1.046, 0, 0.151, 0.176, 0.611)
  for (const h of [0.954, 1.132]) cabinet.ring(brass, 0, h, 0, h > 1 ? 0.096 : 0.15, 0.007, half)
  k.merge(cabinet, x, 0, s * 8.829, yaw)
  block(x, 8.829, 0.641, 0.516)
  const dresser = new Craft()
  drawers(dresser, 1.399, 0.792, wood)
  mirror(dresser, 1.486, 0.831, 1.054, -0.236)
  bouquet(dresser, -0.512, 0.842, 0.054)
  for (let i = 0; i < 3; i++) {
    const u = 0.41 + 0.083 * i
    dresser.tube(i === 1 ? brass : china, u, 0.91, 0, 0.035, 0.131, 0.89)
    dresser.ball(brass, u, 0.993, 0, 0.021)
  }
  k.merge(dresser, x - 1.523, 0, s * 4.926, half)
  block(x - 1.523, 4.926, 0.541, 1.416)
  luggage(k, x + 1.321, 4.547 * s, 0, !rear)
  luggage(k, x + 1.321, 4.547 * s, 0.318, rear)
  block(x + 1.321, 4.547, 0.654, 0.417)
  chair(k, x + 1.386, 5.419 * s, -half, cloth)
  block(x + 1.386, 5.419, 0.516, 0.51)
}
// A continuous, double-walled enamel bath with a rolled lip.
const tub = new T.LatheGeometry(
  [
    [0, 0.16],
    [0.519, 0.16],
    [0.697, 0.16],
    [0.802, 0.21],
    [0.89, 0.405],
    [0.969, 0.595],
    [1, 0.62],
    [0.994, 0.646],
    [0.949, 0.659],
    [0.916, 0.635],
    [0.838, 0.402],
    [0.745, 0.269],
    [0.67, 0.233],
    [0.469, 0.218],
    [0, 0.216],
  ].map(([r, y]) => new T.Vector2(r, y)),
  72,
)
function bathtub() {
  const a = new Craft()
  a.shade(0, 0, 1.542, 2.566)
  a.put(tub, china, [0, 0, 0], [0.422, 1, 0.963])
  for (const q of sides)
    for (const j of sides) {
      a.ball(brass, q * 0.211, 0.149, j * 0.463, 0.051, 0.101, 0.063)
      a.ball(brass, q * 0.222, 0.053, j * 0.489, 0.069, 0.048, 0.073)
    }
  a.tube(brass, 0, 0.232, -0.426, 0.044, 0.009)
  for (let i = 0; i < 43; i++) {
    const t = i / 42
    a.ring(
      brass,
      0.087 * Math.sin(t * pi),
      0.766 - 0.52 * Math.sin(t * half),
      -0.801 + 0.376 * t,
      0.01,
      0.0025,
      0,
      i % 2 ? 0.53 : 1.49,
    )
  }
  a.rod(walnut, [-0.408, 0.679, 0.502], [0.408, 0.679, 0.502], 0.021)
  for (let i = -2; i <= 2; i++) a.box('0', 0, 0.68, 0.501 + i * 0.043, 0.79, 0.028, 0.038)
  a.ball(0xeed6bb, -0.178, 0.716, 0.47, 0.071, 0.023, 0.041)
  a.put(velvet, '32', [0.141, 0.751, 0.482], [0.213, 0.104, 0.16])
  for (const q of sides) {
    a.tube(brass, q * 0.142, 0.433, -0.931, 0.021, 0.829)
    a.rod(brass, [0, 0.76, -0.931], [q * 0.142, 0.76, -0.931], 0.031)
    a.tube(china, q * 0.142, 0.865, -0.931, 0.036, 0.048)
  }
  a.rod(brass, [0, 0.76, -0.931], [0, 0.76, -0.684], 0.023)
  a.tube(brass, 0, 0.741, -0.684, 0.024, 0.077)
  return a
}
export function dressing(k: Craft, s: number, block: Obstacle, running: boolean) {
  const yaw = s > 0 ? 0 : pi
  k.merge(bathtub(), 14.31, 0, 8.157 * s, yaw)
  block(14.31, 8.157, 0.879, 1.933)
  // Enamel splashback, soap ledge and brass towel rail.
  const wall = new Craft()
  for (let j = 0; j < 6; j++) {
    for (let i = -5; i <= 5; i++) wall.box(china, i * 0.286, 0.129 + j * 0.227, 0, 0.283, 0.224, 0.057)
  }
  wall.box('7/11/1', 0, 1.433, 0, 3.262, 0.123, 0.062)
  wall.box(brass, 0, 1.508, 0, 3.262, 0.016, 0.078)
  wall.box('36', -0.36, 1.293, 0.094, 0.746, 0.063, 0.151)
  wall.ball(0xf6e6c5, -0.454, 1.351, 0.085, 0.077, 0.022, 0.048)
  wall.rod(brass, [-0.486, 1.734, 0.19], [0.492, 1.734, 0.19], 0.018, 14)
  for (const q of sides) {
    wall.ball(brass, q * 0.508, 1.734, 0.19, 0.036)
    wall.rod(brass, [q * 0.448, 1.734, 0.19], [q * 0.448, 1.734, 0.0], 0.016)
    const x = q * 0.214
    wall.put(velvet, '32', [x, 1.574, 0.194], [0.336, 0.386, 0.083])
    wall.box('33', x, 1.432, 0.235, 0.29, 0.009, 0.004)
    wall.box(brass, x, 1.449, 0.235, 0.29, 0.004, 0.004)
    for (let j = -9; j <= 9; j++) wall.tube(linen, x + 0.015 * j, 1.374, 0.214, 0.004, 0.044)
  }
  k.merge(wall, 13.29, 0, s * 9.283, yaw + pi)
  const wash = new Craft()
  drawers(wash, 1.121, 0.899, '31')
  basin(wash, running)
  mirror(wash, 1.681, 0.754, 0.791, -0.244)
  k.merge(wash, 12.072, 0, s * 8.181, half)
  block(12.072, 8.181, 0.598, 1.159)
  for (const x of [12.16, 14.42]) {
    const clothes = new Craft()
    clothes.box('20', 0, 1.036, 0, 0.953, 2.036, 0.522)
    for (const q of sides) {
      clothes.box('2', q * 0.229, 1.061, 0.277, 0.438, 1.821, 0.048)
      clothes.ball(brass, 0.059 * q, 1.051, 0.327, 0.035)
    }
    luggage(clothes, 0, 0, 2.064, x < 13)
    k.merge(clothes, x, 0, s * 4.278, yaw)
    block(x, 4.278, 0.959, 0.578)
  }
  const wc = new Craft()
  wc.box('20', 0, 1.704, -0.414, 0.607, 0.449, 0.208)
  wc.tube(brass, 0, 0.931, -0.409, 0.022, 1.141)
  wc.tube(china, 0, 0.196, 0, 0.123, 0.392, 1.407)
  wc.ball(china, 0, 0.361, 0, 0.232, 0.116, 0.298)
  wc.tube('20', 0, 0.461, 0, 0.24, 0.049, 1, 36, 0, 0, 0, 1.271)
  wc.ball(china, 0, 0.481, 0, 0.178, 0.015, 0.229)
  wc.rod(brass, [0.293, 1.661, -0.383], [0.338, 1.226, -0.383], 0.008)
  wc.ball(cream, 0.338, 1.223, -0.383, 0.027, 0.071, 0.029)
  k.merge(wc, 13.29, 0, s * 4.618, yaw)
  block(13.29, 4.618, 0.488, 0.661)
}
