import { Craft, brass, cream, dark, half, pi, sides } from './craft.ts'
import { outdoor } from './catalog.ts'
import type { Room } from './manifest.ts'

export type GateStyle = 'utility' | 'deck' | 'salon' | 'iron'
export function gateStyle(c: Room): GateStyle {
  return outdoor.has(c.target) ? 'deck' : c.deck === 9 ? 'iron' : c.deck >= 7 ? 'utility' : 'salon'
}
export const hingeDepth = 0.143
export function gateLeaf(k: Craft, c: Room) {
  const style = gateStyle(c)
  k.merge(leafModel(style), 0.55, 0, 0.245 - hingeDepth, pi)
  // Rebate and stops continue to the actual plane of the passage.
  const trim = style === 'iron' ? 0x343531 : style === 'utility' ? cream : '20'
  for (const s of sides) k.box(trim, s * 0.579, 1.02, 0.156, 0.059, 2.048, 0.177)
  k.box(trim, 0, 2.059, 0.156, 1.218, 0.044, 0.177)
  k.box(brass, 0, 0.009, 0.166, 1.115, 0.017, 0.154)
}

export function leafModel(type: GateStyle) {
  const k = new Craft()
  k.box(type === 'iron' ? '24' : type === 'utility' ? cream : '20', 0.548, 1.017, 0, 1.102, 2.047, 0.043)
  for (const s of sides) {
    if (type === 'iron') {
      k.box(0x404c4a, 0.548, 1.016, s * 0.022, 1.053, 1.985, 0.025)
      for (const a of sides) {
        const x = 0.548 + a * 0.486
        k.box(0x282d30, x, 1.016, s * 0.045, 0.052, 1.963, 0.041)
        for (let j = 1; j < 16; j++) k.tube(0x838079, x, j * 0.124, s * 0.072, 0.011, 0.013, 1, 6, 0, half)
      }
      for (const y of [0.156, 0.677, 1.276, 1.914]) {
        k.box(0x242629, 0.548, y, s * 0.048, 0.911, 0.054, 0.047)
        k.box(0x77796e, 0.548, y + 0.014, s * 0.072, 0.91, 0.009, 0.01)
        k.tube(brass, 0.039, y, s * 0.067, 0.033, 0.149)
      }
      k.tube(0x18272b, 0.548, 1.609, s * 0.044, 0.183, 0.035, 1, 32, 0, half)
      k.ring(brass, 0.548, 1.609, s * 0.068, 0.183, 0.019)
      k.rod(brass, [0.943, 1.046, s * 0.098], [0.806, 1.046, s * 0.098], 0.015)
    } else if (type !== 'salon') {
      const rim = type === 'utility' ? dark : brass
      k.box(type === 'deck' ? '2' : '16', 0.548, 0.571, 0.031 * s, 0.888, 0.859, 0.027)
      for (const y of [0.136, 1.012, 1.071, 1.957])
        k.box(type === 'deck' ? '1' : cream, 0.548, y, 0.044 * s, 0.93, 0.026, 0.024)
      for (const r of sides) {
        k.box(type === 'deck' ? '1' : cream, 0.548 + 0.456 * r, 1.048, 0.044 * s, 0.042, 1.85, 0.024)
        k.box(rim, 0.548 + 0.43 * r, 0.59, 0.048 * s, 0.009, 0.805, 0.01)
      }
      k.tube(dark, 0.548, 1.498, s * 0.047, 0.302, 0.074, 1, 28, 0, half)
      k.tube(0x314353, 0.548, 1.498, s * 0.089, 0.259, 0.014, 1, 28, 0, half)
      k.ring(rim, 0.548, 1.498, s * 0.088, 0.283, 0.034)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        k.ball(brass, 0.548 + 0.286 * Math.cos(a), 1.498 + 0.286 * Math.sin(a), s * 0.121, 0.011)
      }
    } else
      for (const y of [0.517, 1.529]) {
        k.box(y < 1 ? '2' : '5', 0.548, y, 0.031 * s, 0.889, 0.825, 0.021)
        for (const r of sides) {
          k.box('0', 0.548 + r * 0.45, y, s * 0.045, 0.043, 0.871, 0.023)
          k.box('0', 0.548, y + r * 0.416, s * 0.045, 0.891, 0.044, 0.023)
          k.box(brass, 0.548 + r * 0.427, y, s * 0.048, 0.009, 0.815, 0.011)
        }
      }
    k.box(brass, 0.975, 1.015, s * 0.049, 0.071, 0.224, 0.021)
    k.tube(brass, 0.975, 1.044, 0.08 * s, 0.019, 0.063, 1, 14, 0, half)
    k.ball(brass, 0.975, 1.044, s * 0.102, 0.035)
    k.ball(dark, 0.975, 0.951, 0.061 * s, 0.007, 0.015, 0.004)
    for (const y of [0.268, 0.959, 1.827]) {
      k.tube(brass, 0.008, y, s * 0.025, 0.021, 0.152, 1, 16)
      k.box(brass, 0.066, y, s * 0.026, 0.117, 0.054, 0.012)
      for (const x of [0.046, 0.097]) k.ball(dark, x, y, s * 0.033, 0.005)
    }
  }

  return k
}
