import * as T from 'three'
import { hourTurn, minuteTurn } from './shipTime.ts'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, brass, cream, half, pi, sides, light, dark, type Finish } from './craft.ts'
import type { Room } from './manifest.ts'
import type { Floor } from './walk.ts'
import { border, luggage } from './joinery.ts'
import { chair, cushionForBerth } from './furniture.ts'
import { basin } from './basin.ts'
import { bouquet } from './botany.ts'

const pillow = new RoundedBoxGeometry(1, 1, 1, 4, 0.192)
const slab = new RoundedBoxGeometry(1, 1, 1, 2, 0.072)
function turned(points: number[][]) {
  return new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    36,
  )
}
const spindle = turned([
  [0.033, 0],
  [0.045, 0.033],
  [0.036, 0.054],
  [0.036, 0.093],
  [0.019, 0.106],
  [0.04, 0.195],
  [0.052, 0.23],
  [0.03, 0.28],
  [0.046, 0.3],
  [0.041, 0.33],
  [0.034, 0.36],
  [0.031, 0.415],
  [0.036, 0.48],
  [0.053, 0.51],
  [0.042, 0.56],
  [0.04, 0.69],
])
const bath = turned([
  [0, 0.113],
  [0.526, 0.113],
  [0.682, 0.14],
  [0.733, 0.178],
  [0.967, 0.582],
  [1, 0.623],
  [0.967, 0.655],
  [0.901, 0.631],
  [0.684, 0.252],
  [0.615, 0.218],
  [0.558, 0.204],
  [0.35, 0.194],
  [0, 0.192],
])
const china = new T.MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.143 })
const jug = turned([
  [0, 0.008],
  [0.083, 0.008],
  [0.073, 0.031],
  [0.107, 0.122],
  [0.086, 0.194],
  [0.055, 0.215],
  [0.047, 0.244],
  [0.058, 0.267],
  [0.053, 0.274],
  [0.043, 0.255],
  [0.042, 0.217],
  [0.066, 0.194],
  [0.071, 0.152],
  [0, 0.151],
])
function framed(k: Craft, y: number, w: number, h: number, z: number) {
  k.box('31', 0, y, z, w + 0.146, h + 0.136, 0.046)
  k.glass(0, y, z + 0.04, w, h)
  border(k, 0, y, z + 0.047, w + 0.032, h + 0.032, brass, 0.031)
  border(k, 0, y, z + 0.053, w + 0.117, h + 0.117, brass, 0.018)
  for (const q of sides) {
    for (const r of sides) {
      k.ring(brass, w * 0.5 * q, y + r * h * 0.5, z + 0.068, 0.04, 0.009)
      k.ball(brass, w * 0.5 * q, y + r * h * 0.5, z + 0.068, 0.019, 0.025, 0.018)
    }
    for (let j = 0; j < 5; j++) {
      k.ball(
        brass,
        q * (0.025 + 0.026 * j),
        y + h / 2 + 0.071,
        z + 0.059,
        0.024,
        0.025 + (0.025 * (4 - j)) / 4,
        0.018,
      )
    }
  }
  k.ball(brass, 0, y + h / 2 + 0.108, z + 0.055, 0.023, 0.043, 0.021)
}
function fireplace(k: Craft, wood: Finish) {
  k.shade(0, 0.286, 2.406, 1.169)
  k.put(slab, '36', [0, 0.038, 0.244], [1.624, 0.068, 0.528])
  k.box('24', 0, 0.453, 0.124, 1.294, 0.874, 0.245)
  k.box('36', 0, 0.821, 0.173, 1.452, 0.335, 0.349)
  k.box(0x201611, 0, 0.421, 0.239, 0.924, 0.686, 0.086)
  k.box('22/2/.25', 0, 0.886, 0.348, 1.271, 0.143, 0.043)
  for (const q of sides) {
    const x = q * 0.619
    k.put(spindle, '36', [x, 0.091, 0.353], [1.76, 1.039, 1.76])
    k.box('36', x, 0.457, 0.177, 0.319, 0.772, 0.323)
    k.box(wood, x, 0.887, 0.194, 0.215, 0.167, 0.386)
    k.ball(brass, x, 0.885, 0.406, 0.051, 0.056, 0.021)
    k.box('36', x, 0.148, 0.266, 0.234, 0.166, 0.226)
    for (const y of [0.228, 0.708, 0.774]) k.tube(brass, x, y, 0.33, 0.091, 0.029)
    k.tube(brass, q * 0.452, 0.214, 0.473, 0.017, 0.285)
    k.ball(brass, q * 0.452, 0.352, 0.473, 0.03)
  }
  for (const [y, w, d] of [
    [0.985, 1.442, 0.375],
    [1.021, 1.507, 0.407],
    [1.049, 1.55, 0.423],
  ]) {
    k.box(y === 1.021 ? brass : '36', 0, y, d / 2, w, 0.039, d)
  }
  for (let i = -6; i <= 6; i++) {
    k.ball(0x302622, i * 0.057, 0.148, 0.374, 0.064, 0.081 + (i % 3) * 0.009, 0.067)
    k.rod(dark, [i * 0.057, 0.118, 0.324], [i * 0.057, 0.285, 0.42], 0.012)
  }
  for (let j = 0; j < 3; j++)
    k.rod(brass, [-0.454, 0.183 + 0.049 * j, 0.457], [0.454, 0.183 + 0.049 * j, 0.457], 0.011)
  framed(k, 1.702, 1.186, 1.024, 0.095)
  // Ebonised mantel clock, pair of brass feet, turned bezel and hands.
  k.put(slab, 0x281915, [0, 1.137, 0.284], [0.302, 0.139, 0.174])
  k.tube(0x281915, 0, 1.248, 0.29, 0.128, 0.143, 1, 34, 0, half)
  k.tube(china, 0, 1.248, 0.37, 0.096, 0.026, 1, 36, 0, half)
  k.ring(brass, 0, 1.248, 0.389, 0.096, 0.008)
  for (let j = 0; j < 12; j++) {
    const a = (j * pi) / 6
    k.box(dark, 0.079 * Math.sin(a), 1.248 + 0.079 * Math.cos(a), 0.385, 0.004, 0.018, 0.005, 0, 0, -a)
  }
  for (const q of sides) {
    k.ball(brass, 0.098 * q, 1.084, 0.338, 0.022)
    const angle = q < 0 ? hourTurn() : minuteTurn(),
      hand = q < 0 ? 0.043 : 0.066
    k.rod(dark, [0, 1.248, 0.395], [hand * Math.sin(angle), 1.248 + hand * Math.cos(angle), 0.395], 0.003)
    k.put(jug, china, [q * 0.535, 1.065, 0.226], [0.664, 0.665, 0.664])
    k.ring(brass, q * 0.535, 1.24, 0.226, 0.038, 0.003, half)
  }
}
function decoDesk(k: Craft, mirror: boolean, on: boolean) {
  k.shade(0, 0, 2.068, 1.055)
  for (const q of sides) for (const t of sides) k.put(spindle, '1', [q * 0.628, 0.009, t * 0.234], [1, 1, 1])
  k.box('1', 0, 0.687, 0, 1.402, 0.179, 0.527)
  k.put(slab, mirror ? '36' : '31', [0, 0.781, 0], [1.464, 0.054, 0.593])
  for (const q of sides) {
    k.box('31', q * 0.339, 0.688, 0.268, 0.661, 0.141, 0.033)
    border(k, q * 0.338, 0.688, 0.291, 0.594, 0.103, brass, 0.009)
    k.ring(brass, q * 0.338, 0.685, 0.298, 0.027, 0.005)
  }
  if (mirror) {
    framed(k, 1.455, 0.889, 0.975, -0.23)
    k.put(jug, china, [0.49, 0.806, -0.011])
    k.ring(china, 0.594, 0.963, -0.011, 0.064, 0.012)
    for (let j = 0; j < 3; j++) {
      const x = -0.445 - 0.068 * j
      k.tube(j === 0 ? 0x1b4648 : china, x, 0.889, 0.004 * j, 0.032, 0.144, 0.878)
      k.ball(brass, x, 0.978, 0.006 * j, 0.023)
    }
  } else {
    k.box('34', 0.043, 0.812, 0.028, 0.763, 0.009, 0.422)
    k.box(cream, 0.114, 0.822, 0.043, 0.22, 0.009, 0.315, 0.283)
    k.box(cream, -0.147, 0.828, 0.019, 0.207, 0.007, 0.28, -0.207)
    k.rod('1', [-0.221, 0.835, 0.16], [0.01, 0.835, 0.094], 0.008)
    k.tube(0x233344, 0.319, 0.859, -0.09, 0.039, 0.083)
    k.tube(brass, 0.319, 0.915, -0.09, 0.027, 0.03)
    k.tube(brass, -0.529, 0.839, -0.086, 0.127, 0.064, 0.604)
    k.tube(brass, -0.529, 1.025, -0.086, 0.02, 0.35)
    k.ball(on ? light : cream, -0.529, 1.191, -0.086, 0.058)
    k.tube('28', -0.529, 1.262, -0.086, 0.172, 0.199, 0.578)
    k.ring(brass, -0.529, 1.161, -0.086, 0.17, 0.007, half)
    k.ring(brass, -0.529, 1.359, -0.086, 0.099, 0.006, half)
    k.box('31', 0, 1.842, -0.25, 1.259, 0.801, 0.042)
    k.box('35', 0, 1.842, -0.221, 1.173, 0.716, 0.017)
    border(k, 0, 1.842, -0.199, 1.175, 0.722, brass, 0.023)
  }
}
function couch(k: Craft, cloth: Finish, w: number) {
  k.shade(0, 0, w * 1.503, 1.263)
  for (const q of sides)
    for (const r of sides) k.put(spindle, '1', [q * (w / 2 - 0.085), 0, r * 0.231], [0.96, 0.41, 0.96])
  k.put(slab, '31', [0, 0.295, 0], [w, 0.154, 0.651])
  k.put(pillow, cloth, [0, 0.429, 0.01], [w - 0.12, 0.178, 0.633])
  k.put(pillow, cloth, [0, 0.666, -0.227], [w, 0.666, 0.184], [-0.123, 0, 0])
  k.put(pillow, cloth, [0, 0.982, -0.266], [w + 0.061, 0.127, 0.227])
  for (let i = -7; i <= 7; i++) {
    k.ball(brass, (i * w) / 16, 0.31, 0.333, 0.01)
    k.ball(brass, (i * w) / 16, 0.68 + (i % 2) * 0.07, -0.131, 0.009)
  }
  for (const q of sides) {
    k.put(pillow, cloth, [q * (w / 2 - 0.038), 0.533, 0], [0.163, 0.456, 0.658])
    k.put(pillow, cloth, [q * (w / 2 - 0.038), 0.755, 0], [0.202, 0.157, 0.699])
    k.put(
      pillow,
      '28',
      [q * (w / 2 - 0.337), 0.641, 0.012],
      [0.354, 0.351, 0.137],
      [-0.371, 0.185 * q, 0.559 * q],
    )
    k.seats.push({ x: q * 0.295, z: 0.059, yaw: pi, pitch: -0.19 })
  }
}
function berth(k: Craft, number: number) {
  const wood = number === 57 ? '1' : number === 64 ? cream : '0'
  k.shade(0, 0, 1.744, 3.263)
  k.put(slab, '32', [0, 0.536, 0], [1.097, 0.261, 2.001])
  k.put(slab, '28/3/4', [0, 0.579, 0.249], [1.117, 0.214, 1.543])
  k.put(slab, '32/3/1', [0, 0.677, -0.434], [1.107, 0.068, 0.26])
  k.put(slab, number === 57 ? '26' : '33', [0, 0.697, 0.639], [1.117, 0.047, 0.409])
  cushionForBerth(k, 0, 0.747, -0.747, 1.156)
  for (const q of sides) {
    const h = q > 0 ? 0.845 : 1.121,
      z = 1.015 * q
    k.box(wood, 0.527 * q, 0.355, 0, 0.071, 0.175, 2.081)
    k.box(wood, 0, 0.565, z, 1.098, 0.566, 0.073)
    k.box(wood, 0, h - 0.177, z, 1.098, 0.334, 0.086)
    for (const j of sides) {
      k.box(number === 64 ? '3' : '2', 0, (h + 0.322) / 2, z + 0.051 * j, 0.951, h - 0.436, 0.026)
      border(k, 0, (h + 0.322) / 2, z + 0.074 * j, 0.958, h - 0.418, brass, 0.011)
      k.put(spindle, wood, [j * 0.53, 0.014, z], [1.024, h / 0.69, 1.024])
      k.tube(brass, j * 0.53, h + 0.019, z, 0.053, 0.041)
      k.ball(brass, j * 0.53, h + 0.089, z, 0.054, 0.074, 0.054)
    }
    k.rod(wood, [-0.56, h, z], [0.56, h, z], 0.047, 20)
    if (number === 59 || number === 66) k.ball('2', 0, h - 0.039, z, 0.409, 0.135, 0.069)
  }
}
function wardrobe(k: Craft) {
  k.box('31', 0, 1.024, 0, 1.381, 2.044, 0.426)
  for (const q of sides) {
    k.box('2', q * 0.336, 1.048, 0.225, 0.647, 1.862, 0.039)
    k.ball(brass, q * 0.065, 1.023, 0.28, 0.032)
    border(k, q * 0.336, 1.049, 0.251, 0.622, 1.826, brass, 0.012)
  }
  luggage(k, 0.183, 0, 2.066, true)
}
function bathroom(k: Craft, s: number, running: boolean) {
  const a = new Craft()
  a.shade(0, 0, 1.598, 2.546)
  a.put(bath, china, [0, 0, 0], [0.421, 1, 0.978])
  for (const q of sides) {
    for (const t of sides) {
      a.ball(brass, q * 0.198, 0.112, t * 0.47, 0.075, 0.099, 0.063)
      a.ball(brass, q * 0.207, 0.052, t * 0.507, 0.066, 0.051, 0.063)
    }
    a.tube(brass, q * 0.127, 0.414, -0.939, 0.021, 0.818)
    a.tube(china, q * 0.127, 0.841, -0.939, 0.026, 0.054)
    a.rod(brass, [q * 0.127, 0.756, -0.939], [0, 0.756, -0.939], 0.027)
  }
  a.rod(brass, [0, 0.756, -0.939], [0, 0.756, -0.729], 0.025)
  a.tube(brass, 0, 0.732, -0.729, 0.026, 0.073)
  a.tube(brass, 0, 0.204, -0.399, 0.039, 0.01)
  k.merge(a, 12.763, 0, 13.319 * s, half)
  const w = new Craft()
  w.shade(0, 0, 1.615, 1.375)
  w.tube(china, 0, 0.463, 0, 0.118, 0.846, 0.749)
  w.tube(china, 0, 0.068, 0, 0.209, 0.101, 0.688)
  w.put(slab, '36', [0, 0.909, 0], [0.978, 0.082, 0.592])
  basin(w, running)
  framed(w, 1.695, 0.654, 0.738, -0.256)
  k.merge(w, 12.064, 0, s * 11.89, half)
  k.rod(brass, [13.772, 0.947, 12.293 * s], [13.772, 0.947, 12.856 * s], 0.017)
  k.put(slab, '32', [13.751, 0.746, 12.612 * s], [0.068, 0.474, 0.377])
}
function lavatory(k: Craft) {
  k.box('31', 0, 1.702, -0.411, 0.627, 0.452, 0.187)
  k.tube(brass, 0, 0.976, -0.421, 0.024, 1.081)
  k.rod(brass, [0.273, 1.588, -0.418], [0.318, 1.066, -0.409], 0.006)
  k.ball(china, 0.318, 1.051, -0.409, 0.028, 0.063, 0.03)
  k.tube(china, 0, 0.197, 0, 0.124, 0.354, 1.338)
  k.ball(china, 0, 0.343, 0, 0.248, 0.129, 0.285)
  k.tube('31', 0, 0.468, 0, 0.249, 0.064, 1, 34, 0, 0, 0, 1.214)
  k.ball(china, 0, 0.501, 0, 0.172, 0.021, 0.23)
}
export function cFurniture(k: Craft, c: Room, on: boolean, running: boolean, f?: Floor) {
  const s = c.side,
    yaw = s > 0 ? 0 : pi,
    x = c.x
  function put(model: (a: Craft) => void, x: number, z: number, w: number, d: number, angle: number) {
    const a = new Craft()
    model(a)
    k.merge(a, x, 0, z * s, angle)
    f?.add(x, z * s, w, d)
  }
  switch (c.area) {
    case 'salon': {
      const velvet = s > 0 ? '26' : '34'
      put((a) => fireplace(a, s > 0 ? '1' : '0'), x, 13.871, 1.607, 0.993, yaw + pi)
      put((a) => decoDesk(a, false, on), x - 1.579, 8.396, 0.663, 1.481, half)
      put((a) => couch(a, velvet, 1.891), x + 1.559, 9.116, 0.723, 1.99, -half)
      k.shade(x, 11.591 * s, 2.176)
      k.tube('1', x, 0.071, 11.591 * s, 0.393, 0.124, 0.771)
      k.put(spindle, '1', [x, 0, 11.591 * s], [2.822, 1.015, 2.822])
      k.tube('31', x, 0.698, 11.591 * s, 0.599, 0.089, 1.048, 52)
      k.tube('37', x, 0.745, 11.591 * s, 0.514, 0.009, 1, 48)
      bouquet(k, x, 0.752, 11.591 * s)
      f?.add(x, 11.591 * s, 1.113, 1.113)
      for (const q of sides) {
        chair(k, x + q * 1.041, 11.569 * s, -q * half, velvet)
        f?.add(x + q * 1.041, 11.569 * s, 0.54, 0.523)
      }
      break
    }
    case 'front':
    case 'rear': {
      put((a) => decoDesk(a, true, on), x - 1.446, 11.812, 0.649, 1.484, half)
      put((a) => berth(a, c.number), x + 1.087, 12.573, 1.181, 2.104, yaw + pi)
      if (c.area === 'front') put((a) => berth(a, c.number), x + 1.087, 8.458, 1.181, 2.098, yaw)
      else put((a) => couch(a, '28', 1.914), x - 1.366, 8.742, 0.696, 1.962, half)
      const q = c.area === 'rear' ? 1 : -1
      put((a) => luggage(a, 0, 0, 0, s > 0), x + q * 1.084, 7.725, 0.66, 0.403, yaw)
      chair(k, x - 0.719, s * 13.504, yaw + pi - 0.24 * s, c.number === 57 ? '26' : '33')
      f?.add(x - 0.719, s * 13.504, 0.581, 0.59)
      break
    }
    case 'dresser':
    case 'closet':
      put(wardrobe, x, 7.578, 1.405, 0.482, yaw)
      break
    case 'bath':
      bathroom(k, s, running)
      f?.add(12.763, s * 13.319, 1.984, 0.884)
      f?.add(12.064, s * 11.89, 0.619, 0.985)
      break
    case 'wc':
      put(lavatory, x, 13.291, 0.554, 0.692, yaw + pi)
      break
  }
}
