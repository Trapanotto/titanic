import { Craft, brass, cream, dark, light, half, sides } from './craft.ts'
import { border } from './joinery.ts'
import { enamel } from './yard.ts'

// D-deck joinery, origin on the bulkhead, finished face toward local +Z.
// At the entrance to the dining saloon the two faces share a single pair
// of pivoting leaves. Only the jambs and sign are fixed to each side.
export function receptionDoor(k: Craft, x: number, z: number, title: string, yaw = 0, shared = false) {
  const a = new Craft()
  const ivory = 0xfdf7e7
  if (!shared) a.box(dark, 0, 1.186, 0.006, 2.32, 2.372, 0.012)
  for (const sign of sides) {
    const mid = 0.574 * sign
    if (!shared) {
      a.box(cream, mid, 1.183, 0.032, 1.143, 2.342, 0.052)
      a.box(cream, mid, 0.406, 0.061, 0.884, 0.511, 0.016)
      border(a, mid, 0.406, 0.081, 0.91, 0.54, ivory, 0.036)
      border(a, mid, 0.406, 0.072, 0.841, 0.472, brass, 0.012)
      a.box('5', mid, 1.509, 0.063, 0.902, 1.438, 0.012)
      border(a, mid, 1.509, 0.073, 0.937, 1.47, ivory, 0.044)
      border(a, mid, 1.509, 0.085, 0.893, 1.426, brass, 0.016)
      for (const d of sides) {
        a.box(brass, mid + d * 0.31, 1.51, 0.08, 0.014, 1.432, 0.015)
        a.box(brass, mid, 1.51 + d * 0.47, 0.08, 0.902, 0.014, 0.015)
        for (const h of sides) {
          a.rod(brass, [mid + d * 0.31, 1.51, 0.082], [mid, 1.51 + h * 0.47, 0.082], 0.01)
          a.ring(brass, mid + d * 0.201, 1.51 + h * 0.349, 0.084, 0.083, 0.009)
        }
        a.ring(brass, mid, 1.51 + d * 0.587, 0.084, 0.111, 0.012)
      }
      a.ring(brass, mid, 1.51, 0.086, 0.174, 0.014)
      a.ring(brass, mid, 1.51, 0.086, 0.127, 0.006)
      a.tube(brass, mid, 1.51, 0.087, 0.071, 0.023, 1, 8, 0, half)
      a.ball(ivory, mid, 1.51, 0.098, 0.042, 0.042, 0.017)
    }
    const jamb = 1.235 * sign
    a.box(cream, jamb, 1.218, 0.047, 0.168, 2.436, 0.1)
    for (const d of [-1, 0, 1]) a.box(ivory, jamb + d * 0.054, 1.236, 0.097, 0.023, 2.125, 0.032)
    for (const y of [0.1, 2.35]) a.box(ivory, jamb, y, 0.066, 0.2, 0.188, 0.132)
    for (const y of [0.196, 2.248, 2.455]) a.box(brass, jamb, y, 0.081, 0.212, 0.013, 0.125)
    if (!shared) {
      a.box(brass, mid, 0.067, 0.071, 1.127, 0.092, 0.019)
      a.box(brass, sign * 0.069, 1.027, 0.067, 0.076, 0.311, 0.024)
      a.box(brass, sign * 0.069, 1.054, 0.139, 0.027, 0.211, 0.026)
      for (const y of [0.949, 1.16]) a.tube(brass, sign * 0.069, y, 0.105, 0.021, 0.082, 1, 12, 0, half)
    }
    for (const y of [0.307, 1.093, 2.008]) a.tube(brass, sign * 1.144, y, 0.076, 0.014, 0.12)
    a.tube(brass, jamb, 2.354, 0.142, 0.064, 0.025, 1, 16, 0, half)
    a.ball(light, jamb, 2.354, 0.164, 0.044)
  }
  a.box(cream, 0, 2.577, 0.051, 2.639, 0.412, 0.102)
  a.box('29/3/1', 0, 2.597, 0.106, 2.508, 0.266, 0.012)
  for (const y of [2.403, 2.745]) a.box(ivory, 0, y, 0.074, 2.642, 0.045, 0.143)
  a.box(cream, 0, 2.797, 0.075, 2.676, 0.066, 0.15)
  a.box(brass, 0, 2.838, 0.077, 2.691, 0.016, 0.159)
  a.box(brass, 0, 2.579, 0.119, 1.451, 0.266, 0.026)
  a.box(enamel(title), 0, 2.579, 0.137, 1.424, 0.244, 0.017)
  a.box(brass, 0, 0.012, 0.093, 2.294, 0.022, 0.186)
  k.merge(a, x, 0, z, yaw)
}
