import { bouquet } from './botany.ts'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, half, pi, light, brass, red, cream, dark, linen, sides, type Finish } from './craft.ts'

export function chandelier(k: Craft, x: number, y: number, z: number, size = 1) {
  const a = new Craft()
  a.tube(brass, 0, -0.068, 0, 0.136, 0.135, 1.7)
  a.rod(brass, [0, -0.12, 0], [0, -0.79, 0], 0.029)
  a.ball(brass, 0, -0.582, 0, 0.123, 0.162, 0.123)
  for (let i = 0; i < 8; i++) {
    const u = Math.cos((i * pi) / 4),
      v = Math.sin((i * pi) / 4)
    a.rod(brass, [0, -0.665, 0], [u * 0.409, -0.59, v * 0.409], 0.022)
    a.tube(brass, u * 0.41, -0.551, v * 0.41, 0.045, 0.088, 1.75)
    a.ball(light, u * 0.41, -0.428, v * 0.41, 0.085, 0.113, 0.085)
    a.rod(brass, [u * 0.18, -0.623, v * 0.18], [u * 0.18, -0.78, v * 0.18], 0.015)
    a.ball(light, u * 0.18, -0.805, v * 0.18, 0.028, 0.066, 0.028)
  }
  for (let j = 0; j < 16; j++) {
    const u = Math.sin((j * pi) / 8),
      v = Math.cos((j * pi) / 8)
    a.rod(brass, [u * 0.233, -0.689, v * 0.233], [u * 0.304, -0.615, v * 0.304], 0.013)
    a.ball(brass, u * 0.242, -0.673, v * 0.242, 0.029)
    a.ball(cream, u * 0.24, -0.749, v * 0.24, 0.025, 0.046, 0.025)
    a.ball(light, u * 0.242, -0.805, v * 0.242, 0.012, 0.034, 0.012)
  }
  a.ring(brass, 0, -0.67, 0, 0.242, 0.019, half)
  a.ball(light, 0, -0.746, 0, 0.181, 0.137, 0.181)
  a.ball(brass, 0, -0.883, 0, 0.057)
  k.merge(a, x, y, z, 0, size)
}
const cushion = new RoundedBoxGeometry(1, 1, 1, 4, 0.25)
const mattress = new RoundedBoxGeometry(1, 1, 1, 3, 0.125)
const pillow = new RoundedBoxGeometry(0.822, 0.154, 0.46, 9, 0.076)
{
  const p = pillow.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i)
    const crown = (1 - (x / 0.415) ** 2) * (1 - (z / 0.235) ** 2)
    const pinch = Math.sin(x * 56 + z * 8) * Math.cos(z * 41 + x * 3) * 0.007
    p.setY(i, y * (0.6 + 0.96 * crown) + pinch + 0.033 * Math.pow(x / 0.41, 4))
  }
  pillow.computeVertexNormals()
}
export function chair(k: Craft, x: number, z: number, yaw: number, color: Finish = red, wide = false) {
  const a = new Craft(),
    frame = wide ? '1' : '0'
  const w = wide ? 0.68 : 0.48
  for (const s of sides) {
    a.rod(frame, [s * w * 0.42, 0.39, -0.187], [s * w * 0.42, 0.914, -0.265], 0.032)
    for (const q of sides) {
      a.rod(frame, [s * w * 0.46, 0.015, q * 0.223], [s * w * 0.408, 0.4, q * 0.185], 0.031)
      a.ball(frame, s * w * 0.438, 0.31, q * 0.202, 0.042, 0.076, 0.042)
    }
    if (wide) {
      a.put(cushion, '34', [s * w * 0.49, 0.525, 0], [0.122, 0.253, 0.49])
      a.put(cushion, '34', [s * w * 0.49, 0.658, 0], [0.144, 0.111, 0.542])
    }
  }
  a.box(frame, 0, 0.378, 0, w, 0.079, 0.46)
  a.put(cushion, wide ? '34/2/2' : color, [0, 0.441, 0], [w, 0.114, 0.47])
  a.box(frame, 0, 0.73, -0.245, w, 0.436, 0.083, 0, -0.136)
  a.put(cushion, wide ? '34/2/2' : color, [0, 0.728, -0.208], [w - 0.061, 0.365, 0.108], [-0.136, 0, 0])
  a.ball(frame, 0, 0.94, -0.277, w * 0.54, 0.056, 0.051)
  a.shade(0, 0, w * 1.84, 1.12)
  k.merge(a, x, 0, z, yaw)
  k.seats.push({ x, z, yaw: yaw - pi, pitch: -0.21 })
}
export function table(k: Craft, x: number, z: number, r: number, count: number, type: string) {
  const low = ['lounge', 'smoking', 'suite', 'reception', 'library'].includes(type)
  const cloth = ['restaurant', 'dining', 'paris', 'second'].includes(type)
  const y = low ? 0.6 : 0.773
  k.shade(x, z, r * 3)
  k.tube('1', x, 0.05, z, r * 0.58, 0.09, 0.85)
  k.tube('0', x, y * 0.46, z, 0.093, y * 0.86)
  k.ball('1', x, 0.27, z, 0.149, 0.156, 0.149)
  k.tube('1', x, y - 0.054, z, r, 0.086, 1, 28)
  if (cloth) k.tube(linen, x, y - 0.084, z, r + 0.044, 0.165, 0.96, 32)
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * pi) / count + pi / 4,
      u = Math.sin(a),
      v = Math.cos(a)
    chair(
      k,
      x + u * (r + 0.357),
      z + v * (r + 0.357),
      pi + a,
      type === 'smoking' ? 0x723e25 : type === 'lounge' ? 0x697755 : cloth ? 0x84473c : 0xa67a41,
      low,
    )
    const X = x + u * (r - 0.184),
      Z = z + v * (r - 0.184)
    if (cloth) {
      k.tube(cream, X, y + 0.011, Z, 0.119, 0.023, 1.09)
      k.ring(brass, X, y + 0.024, Z, 0.098, 0.003, half)
      for (const s of sides)
        k.box(0xbfc3c0, X + s * v * 0.153, y + 0.012, Z - s * u * 0.153, 0.013, 0.015, 0.19, a)
      const gx = X - u * 0.145 + v * 0.12,
        gz = Z - v * 0.145 - u * 0.12
      k.tube(0xc0c0b6, gx, y + 0.007, gz, 0.039, 0.01)
      k.tube(0xc0c0b6, gx, y + 0.047, gz, 0.006, 0.093, 1, 8)
      k.tube(0xa08570, gx, y + 0.126, gz, 0.024, 0.082, 1.54, 12)
      k.ring(brass, gx, y + 0.169, gz, 0.037, 0.003, half)
      k.box(linen, X - u * 0.022, y + 0.034, Z - v * 0.022, 0.081, 0.024, 0.142, a + 0.19)
      k.box(brass, X - u * 0.022, y + 0.047, Z - v * 0.022, 0.082, 0.008, 0.017, a + 0.19)
    } else {
      k.tube(cream, X, y + 0.001, Z, 0.079, 0.019)
      k.tube(linen, X, y + 0.048, Z, 0.035, 0.08, 1.29)
      k.tube(0x371f14, X, y + 0.089, Z, 0.038, 0.005)
      k.ring(linen, X + 0.047, y + 0.043, Z, 0.023, 0.007)
    }
  }
  if (type === 'restaurant' || type === 'writing' || type === 'library') {
    k.tube(brass, x, y + 0.19, z, 0.023, 0.39)
    k.tube(brass, x, y + 0.032, z, 0.133, 0.063, 0.52)
    k.tube(type === 'restaurant' ? 0xed9a88 : 0x416859, x, y + 0.39, z, 0.167, 0.191, 0.66)
    k.ball(light, x, y + 0.298, z, 0.064)
  } else if (type !== 'third') {
    bouquet(k, x, y, z)
  }
}
export { palm } from './botany.ts'
export function cushionForBerth(k: Craft, x: number, y: number, z: number, scale: number) {
  k.put(pillow, linen, [x, y, z], [scale, 0.76, 0.82], [0.13, -0.049, 0.015])
}
export function bed(k: Craft, x: number, z: number, bunk: boolean, span = 1) {
  k.shade(x, z, 1.82, 3.1)
  for (const s of sides)
    for (const t of sides) {
      k.tube(
        bunk ? dark : brass,
        x + s * 0.461 * span,
        bunk ? 0.92 : 0.54,
        z + t * 0.971,
        0.027,
        bunk ? 1.84 : 1.08,
      )
      k.ball(brass, x + s * 0.461 * span, bunk ? 1.84 : 1.08, z + t * 0.971, 0.051)
    }
  for (const y of bunk ? [0.4, 1.39] : [0.51]) {
    k.box(bunk ? dark : '0', x, y - 0.11, z, 0.946 * span, 0.105, 1.96)
    k.put(mattress, linen, [x, y, z], [0.93 * span, 0.167, 1.938])
    k.box(bunk ? 0x767b72 : '32', x, y + 0.08, z + 0.194, 0.945 * span, 0.058, 1.56)
    k.put(pillow, linen, [x, y + 0.191, z - 0.698], [span, 1, 1], [0.238, -0.039, 0.021])
    for (const t of sides)
      k.rod(
        brass,
        [x - 0.46 * span, y + 0.33, z + t * 0.971],
        [x + 0.46 * span, y + 0.33, z + t * 0.971],
        0.023,
      )
  }
}
export function desk(k: Craft, x: number, z: number, powered = true) {
  for (const s of sides) {
    k.box('1', x + s * 0.631, 0.373, z, 0.36, 0.746, 0.68)
    for (let j = 0; j < 3; j++) {
      k.box('0', x + s * 0.631, 0.165 + 0.213 * j, z + 0.356, 0.32, 0.194, 0.04)
      k.ball(brass, x + s * 0.631, 0.165 + 0.213 * j, z + 0.397, 0.029)
    }
  }
  k.box('1', x, 0.776, z, 1.71, 0.09, 0.738)
  k.box(cream, x - 0.135, 0.823, z, 0.304, 0.008, 0.233, 0.16)
  k.box(0x3e5036, x + 0.378, 0.854, z, 0.249, 0.068, 0.173, -0.1)
  k.tube(brass, x - 0.63, 1.029, z, 0.024, 0.44)
  k.tube(brass, x - 0.63, 0.851, z, 0.134, 0.058, 0.65)
  k.tube(0x336449, x - 0.63, 1.213, z, 0.182, 0.2, 0.67)
  k.ball(powered ? light : cream, x - 0.63, 1.11, z, 0.063)
  chair(k, x, z + 0.771, pi)
}
