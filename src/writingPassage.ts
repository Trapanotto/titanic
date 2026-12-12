import type * as T from 'three'
import { place } from './catalog.ts'
import { Craft, cream, brass, light, lit, sides } from './craft.ts'
import { writingEnd, passageCentre } from './aDoors.ts'
import type { Floor } from './walk.ts'
import { enamel } from './yard.ts'

// A-Deck. The writing room lies beside a public passage, around the
// corner from the hearth in the lounge (The Shipbuilder 1911, fig. 80).
export function writingPassage(k: Craft, f: Floor, root: T.Group) {
  const L = place('writing').length / 2,
    W = writingEnd,
    C = passageCentre,
    H = place('writing').height
  f.region[0] = -W + 0.007
  f.region[1] = W
  f.region[3] = L + 1.96
  for (const s of sides) {
    f.add((s * (W + 0.56)) / 2, L, W - 0.56, 0.192)
    f.add(s * (W - 0.016), 0, 0.117, L * 2)
    k.box('0', (s * (W + 0.56)) / 2, 0.069, L + 0.091, W - 0.56, 0.138, 0.082)
    k.box(cream, (s * (W + 0.56)) / 2, 1.462, L + 0.048, W - 0.56, 2.938, 0.085)
    k.box('3', (s * (W + 0.56)) / 2, 0.508, L + 0.129, W - 0.56, 0.794, 0.088)
    k.box(brass, (s * (W + 0.56)) / 2, 0.953, L + 0.147, W - 0.56, 0.041, 0.134)
    k.box('1', s * 0.609, 1.064, L + 0.133, 0.097, 2.128, 0.142)
  }
  k.box(cream, 0, 2.937, L + 0.06, 2 * W, 1.649, 0.131)
  k.box('1', 0, 2.144, L + 0.14, 1.31, 0.11, 0.134)
  k.box(enamel('READING ROOM'), 0, 2.326, L + 0.156, 1.422, 0.217, 0.034)
  k.box('9/6/1', 0, -0.063, C, 2 * W, 0.126, 1.96)
  k.box('14/6/1', 0, H + 0.07, C, 2 * W, 0.14, 1.96)
  k.box('3/9/2', 0, H / 2, C + 1, 2 * W, H, 0.108)
  for (let i = -4; i <= 4; i++) {
    const x = (i * W) / 4.5
    k.box('29', x, 1.617, C + 0.923, 1.299, 2.622, 0.067)
    for (const s of sides) k.box(brass, x + s * 0.603, 1.617, C + 0.88, 0.016, 2.497, 0.027)
  }
  for (const h of [0.126, 0.863, 3.01, 3.49]) {
    k.box(h < 1 ? '0' : cream, 0, h, C + 0.886, 2 * W, 0.121, 0.166)
    k.box(brass, 0, h + 0.048, C + 0.792, 2 * W, 0.019, 0.02)
  }
  for (const x of [-4.83, -2.42, 0, 2.42, 4.83]) {
    k.tube(brass, x, H - 0.258, C, 0.044, 0.501)
    k.tube(brass, x, H - 0.492, C, 0.178, 0.073)
    k.ball(light, x, H - 0.618, C, 0.155, 0.179, 0.155)
    if (Math.abs(x) !== 2.42) lit(root, x, H - 0.79, C, 3.1, 5.1)
  }
  for (const s of sides) k.box(cream, W + 0.043, H / 2, C + s * 0.772, 0.107, H, 0.426)
  k.box(cream, W + 0.043, (H + 2.1) / 2, C, 0.107, H - 2.1, 1.12)
}
