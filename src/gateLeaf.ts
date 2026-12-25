import * as T from 'three'
import { Craft, brass, cream, dark, half, pi, sides } from './craft.ts'
import { outdoor } from './catalog.ts'
import type { Room } from './manifest.ts'

export type GateStyle = 'utility' | 'deck' | 'salon' | 'iron'
export function gateStyle(c: Room): GateStyle {
  return outdoor.has(c.target) ? 'deck' : c.deck === 9 ? 'iron' : c.deck >= 7 ? 'utility' : 'salon'
}
export const hingeDepth = 0.143
// The opening of a door on deck stands this far before the deckhouse wall. The
// closed leaf that is seen from afar fits in between.
export const deckDoorDepth = 0.17
const glazing = new T.MeshStandardMaterial({
  color: 0x98bdca,
  roughness: 0.105,
  metalness: 0.38,
  transparent: true,
  opacity: 0.14,
  side: T.DoubleSide,
  depthWrite: false,
  envMapIntensity: 2.6,
})
glazing.forceSinglePass = true
const pane = new T.CircleGeometry(1, 64)
// Shared by the batched doors in the passage and the moving leaf at the
// threshold. The bore continues through the wood and the metal facings.
function bored(width: number, height: number, y: number, radius: number) {
  const w = width / 2,
    h = height / 2
  const panel = new T.Shape()
  panel.moveTo(-w, -h).lineTo(w, -h).lineTo(w, h).lineTo(-w, h).closePath()
  const hole = new T.Path()
  hole.absarc(0, y, radius, 0, 2 * pi, true)
  panel.holes.push(hole)
  const geo = new T.ExtrudeGeometry(panel, { depth: 1, bevelEnabled: false, curveSegments: 32 })
  geo.translate(0, 0, -0.5)
  const uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / width + 0.5, uv.getY(i) / height + 0.5)
  return geo
}
const timber = bored(1.102, 2.047, 1.498 - 1.017, 0.256)
const inside = bored(1.098, 2.043, 1.498 - 1.017, 0.256)
const metal = bored(1.102, 2.047, 1.609 - 1.017, 0.168)
const facing = bored(1.053, 1.985, 1.609 - 1.016, 0.168)
const sleeve = new T.CylinderGeometry(1, 1, 1, 64, 1, true)
const lining = new T.MeshStandardMaterial({
  color: 0x473424,
  metalness: 0.52,
  roughness: 0.32,
  side: T.DoubleSide,
})
export function gateLeaf(k: Craft, c: Room) {
  const style = gateStyle(c)
  k.merge(leafModel(style, c.target === 'bridge'), 0.55, 0, 0.245 - hingeDepth, pi)
  // Rebate and stops continue to the actual plane of the passage.
  const trim = style === 'iron' ? 0x343531 : style === 'utility' ? cream : '20'
  for (const s of sides) k.box(trim, s * 0.579, 1.02, 0.156, 0.076, 2.048, 0.19)
  k.box(trim, 0, 2.052, 0.156, 1.234, 0.067, 0.194)
  k.box(brass, 0, 0.009, 0.166, 1.115, 0.017, 0.154)
}

// `closed`: only the outer face, for a door that stands before a solid wall.
export function leafModel(type: GateStyle, officers = false, closed = false) {
  const k = new Craft()
  if (type === 'salon') k.box('20', 0.548, 1.017, 0, 1.102, 2.047, 0.043)
  else {
    const iron = type === 'iron'
    const r = iron ? 0.168 : 0.256
    const y = iron ? 1.609 : 1.498
    k.put(iron ? metal : timber, iron ? '24' : cream, [0.548, 1.017, 0], [1, 1, 0.043])
    // Outside, every door was painted white like the deckhouse around it. Only
    // the side towards the passage shows its wood.
    if (type === 'deck') k.put(inside, '20', [0.548, 1.017, -0.022], [1, 1, 0.006])
    k.put(pane, glazing, [0.548, y, 0], [r, r, 1])
    if (!closed)
      k.put(sleeve, lining, [0.548, y, 0], [r - 0.001, iron ? 0.14 : 0.18, r - 0.001], [half, 0, 0])
  }
  for (const s of closed ? [1] : sides) {
    if (type === 'iron') {
      k.put(facing, 0x404c4a, [0.548, 1.016, s * 0.022], [1, 1, 0.025])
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
      k.ring(brass, 0.548, 1.609, s * 0.068, 0.183, 0.019)
      k.rod(brass, [0.943, 1.046, s * 0.098], [0.806, 1.046, s * 0.098], 0.015)
    } else if (type === 'deck' && s > 0) {
      // Two sunk panels between plain rails, the upper one around the glass.
      for (const [low, high] of [
        [0.15, 0.985],
        [1.095, 1.945],
      ]) {
        for (const y of [low, high]) k.box(cream, 0.548, y, 0.03, 0.72, 0.034, 0.022)
        for (const q of sides)
          k.box(cream, 0.548 + q * 0.343, (low + high) / 2, 0.03, 0.034, high - low, 0.022)
      }
      k.ring(brass, 0.548, 1.498, 0.05, 0.277, 0.026)
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) * Math.PI) / 4
        k.ball(brass, 0.548 + 0.279 * Math.cos(a), 1.498 + 0.279 * Math.sin(a), 0.075, 0.009)
      }
    } else if (type !== 'salon') {
      const rim = type === 'utility' ? dark : brass
      k.box(type === 'deck' ? '2' : '16', 0.548, 0.571, 0.031 * s, 0.888, 0.859, 0.027)
      for (const y of [0.136, 1.012, 1.071, 1.957])
        k.box(type === 'deck' ? '1' : cream, 0.548, y, 0.044 * s, 0.93, 0.026, 0.024)
      for (const r of sides) {
        k.box(type === 'deck' ? '1' : cream, 0.548 + 0.456 * r, 1.048, 0.044 * s, 0.042, 1.85, 0.024)
        k.box(rim, 0.548 + 0.43 * r, 0.59, 0.048 * s, 0.009, 0.805, 0.01)
      }
      k.ring(dark, 0.548, 1.498, s * 0.047, 0.284, 0.032)
      k.ring(rim, 0.548, 1.498, s * 0.088, 0.283, 0.034)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        k.ball(brass, 0.548 + 0.286 * Math.cos(a), 1.498 + 0.286 * Math.sin(a), s * 0.121, 0.011)
      }
    } else
      for (const y of [0.517, 1.529]) {
        k.box(officers ? '1' : y < 1 ? '2' : '5', 0.548, y, 0.031 * s, 0.889, 0.825, 0.021)
        if (officers) {
          for (const x of [0.33, 0.766]) {
            k.box('20', x, y, 0.045 * s, 0.394, 0.764, 0.014)
            k.box('1', x, y, 0.052 * s, 0.356, 0.726, 0.015)
          }
        }
        for (const r of sides) {
          k.box('0', 0.548 + r * 0.45, y, s * 0.045, 0.043, 0.871, 0.023)
          k.box('0', 0.548, y + r * 0.416, s * 0.045, 0.891, 0.044, 0.023)
          k.box(brass, 0.548 + r * 0.427, y, s * 0.048, 0.009, 0.815, 0.011)
        }
      }
    if (type === 'deck' && s > 0) k.ball(brass, 0.975, 1.015, 0.03, 0.043, 0.128, 0.022)
    else k.box(brass, 0.975, 1.015, s * 0.049, 0.071, 0.224, 0.021)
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
