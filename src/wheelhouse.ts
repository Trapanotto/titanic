import { CircleGeometry } from 'three'
import { Craft, cream, half, light, sides, pi } from './craft.ts'
import { compass } from './bridgeFaces.ts'
import { golden, honey, ebony, glazing } from './bridgeInstruments.ts'
import { enamel } from './yard.ts'
import type { Floor } from './walk.ts'
import { leafModel } from './gateLeaf.ts'
import { wheelPort, wheelStarboard } from './wheelhousePlan.ts'

export const innerHelm = 2.116
const face = new CircleGeometry(1, 40)

/** Coordinates are measured aft of the navigating bridge's after bulkhead. */
export function wheelhouse(k: Craft, f: Floor, L: number, H: number) {
  const W = f.region[1]
  f.region[3] = L + 3.368
  f.add(0, L + 0.034, 7.41, 0.254)
  f.add(0, L + 1.29, 0.59, 1.49)
  f.add(0, L + innerHelm, 1.35, 0.226)
  // Read the steering compass through the aft-facing opening in the hood.
  k.tube(ebony, 0, 1.473, L + 1.057, 0.156, 0.168, 1, 32, 0, half)
  k.ring(honey, 0, 1.473, L + 1.147, 0.143, 0.016)
  k.put(face, compass(), [0, 1.473, L + 1.145], [0.127, 0.127, 1])
  for (const y of [0.115, 0.302, 1.282, 1.379]) k.tube(honey, 0, y, L + 0.831, 0.232, 0.031, 1, 32)
  // Pendulum and double scale in the space between the two clocks.
  k.box('20', 0, 1.896, L + 3.297, 0.743, 0.591, 0.118)
  k.box(cream, 0, 1.86, L + 3.234, 0.676, 0.399, 0.013)
  for (let i = -6; i <= 6; i++) {
    const a = (i * pi) / 24
    k.box(
      ebony,
      Math.sin(a) * 0.364,
      2.082 - Math.cos(a) * 0.364,
      L + 3.223,
      0.007,
      i % 2 ? 0.032 : 0.071,
      0.009,
      0,
      0,
      a,
    )
  }
  k.tube(golden, 0, 2.082, L + 3.207, 0.044, 0.059, 1, 24, 0, half)
  k.tube(ebony, 0, 1.913, L + 3.192, 0.011, 0.338)
  k.ball(honey, 0, 1.762, L + 3.188, 0.029, 0.049, 0.018)
  for (const s of sides) {
    f.add(s * ((W + 4.566) / 2), L + 1.57, W - 4.566, 3.58)
    f.add(s * 4.619, L - 0.216, 0.15, 0.474)
    f.add(s * 4.522, L + 1.232, 0.188, 0.14)
    f.add(s * 2.031, L + 3.12, 1.249, 0.652)
    // Sliding glazed leaf, stowed inboard. The brass running gear sits
    // behind the lintel so neither threshold reduces standing headroom.
    const x = 4.095 * s,
      d = 3.21 * s
    k.box(enamel(s < 0 ? 'GREENWICH' : 'SHIP TIME'), s * 0.732, 1.687, L + 3.29, 0.519, 0.083, 0.036, pi)
    k.box('20', x, 2.19, L + 0.022, 0.985, 0.165, 0.251)
    k.box(enamel('WHEELHOUSE'), x, 2.208, L - 0.113, 0.712, 0.115, 0.038)
    k.box(honey, x, 0.012, L + 0.023, 0.887, 0.023, 0.244)
    k.box(ebony, s * 3.669, 2.208, L + 0.199, 1.81, 0.063, 0.069)
    k.box('0', d, 0.566, L + 0.163, 0.806, 1.108, 0.071)
    k.box(glazing, d, 1.584, L + 0.168, 0.786, 0.918, 0.021)
    for (const a of sides) {
      k.box('20', x + a * 0.441, 1.077, L + 0.021, 0.075, 2.157, 0.231)
      k.box('20', d + a * 0.402, 1.05, L + 0.166, 0.071, 2.101, 0.097)
      k.tube(honey, d + a * 0.326, 2.159, L + 0.193, 0.061, 0.071, 1, 16, 0, half)
      k.box('20', d, 1.58 + a * 0.482, L + 0.166, 0.866, 0.086, 0.109)
      k.ball(golden, d + s * 0.333, 1.052 + a * 0.088, L + 0.245, 0.023)
    }
    k.tube(honey, d + s * 0.333, 1.052, L + 0.25, 0.018, 0.174)
    const frame = s < 0 ? wheelPort : wheelStarboard
    const end = Math.abs(frame.x) - 0.587
    k.box('20', (s * end) / 2, 0.089, L + 3.328, end, 0.178, 0.086)
    k.box('0', (s * end) / 2, 0.925, L + 3.328, end, 0.092, 0.089)
    for (const side of sides) k.box(honey, frame.x + side * 0.59, 1.036, frame.z + 0.113, 0.09, 2.09, 0.251)
    k.box('0', frame.x, 2.08, frame.z + 0.113, 1.28, 0.09, 0.251)
    k.box(
      enamel(s < 0 ? 'OFFICERS' : 'NAVIGATING ROOM'),
      frame.x,
      2.231,
      frame.z + 0.025,
      1.068,
      0.148,
      0.043,
      Math.PI,
    )
    k.merge(leafModel('salon', true), frame.x + 0.55, 0, frame.z + 0.155, Math.PI)
    for (const u of [1.2, 3.04, 4.22]) k.box(cream, s * u, H - 0.116, L + 1.743, 0.123, 0.165, 3.208)
    k.tube(honey, s * 2.35, H - 0.196, L + 1.72, 0.152, 0.261, 0.448)
    k.ball(light, s * 2.35, H - 0.348, L + 1.72, 0.107)
    k.ring(golden, s * 2.35, H - 0.341, L + 1.72, 0.126, 0.009, half)
    for (const n of [1, 2]) {
      const px = s * (1.271 + n * 0.548)
      k.tube(honey, px, 2.245, L + 3.26, 0.021, 1.094)
      k.box(honey, px, 1.147, L + 2.901, 0.204, 0.057, 0.014)
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI
        k.ball(
          ebony,
          px - 0.126 - 0.084 * Math.cos(a),
          1.177 - 0.224 * Math.sin(a),
          L + 2.871,
          0.014,
          0.026,
          0.014,
        )
      }
    }
  }
  k.tube(golden, 0, 0.085, L + 1.808, 0.26, 0.148, 0.733, 32)
  for (const h of [0.18, 0.28, 0.825, 1.317]) k.tube(honey, 0, h, L + 1.808, 0.194, 0.034)
  for (let j = -8; j <= 8; j++) k.box('20', j * 0.068, 0.017, L + 2.693, 0.033, 0.034, 0.835)
  for (let i = -5; i <= 5; i++) k.box('0', 0, 0.015, L + 2.693 + i * 0.08, 1.139, 0.029, 0.027)
}
