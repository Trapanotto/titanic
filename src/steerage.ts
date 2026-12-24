import type * as T from 'three'
import type { Craft, Tick } from './craft.ts'
import type { Floor } from './walk.ts'
import type { Place } from './catalog.ts'

import { company } from './company.ts'
import { half, pi, sides } from './craft.ts'
import { baggage, pegs, stool } from './steerageCases.ts'
import { pair, station } from './berthsOutfit.ts'
import { outside, sections } from './berthsShell.ts'
export function steerage(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  outside(k, f, root, p, false)
  const W = p.width / 2
  let serial = 0
  for (const s of sides) {
    const count = s < 0 ? 4 : 3
    const D = p.length / count
    sections(
      k,
      f,
      root,
      p,
      s,
      Array.from({ length: count }, (_, i) => 'No. ' + (i * 2 + (s < 0 ? 1 : 2))),
      false,
    )
    for (let j = 0; j < count; j++) {
      const z = -p.length / 2 + (j + 0.5) * D
      const align = j % 2 ? 1 : -1
      for (const d of sides) {
        const u = z + d * (D / 2 - 0.485)
        pair(k, f, s * 2.376, u, s * half, d * s, ++serial, false)
        if (s === 1 && d === align) pair(k, f, s * 4.501, u, s * half, d * s, ++serial, false)
        else if (d !== align) baggage(k, f, s * 4.479, z + d * (D / 2 - 0.382), d, j)
        else {
          stool(k, f, s * 4.479, z + d * (D / 2 - 0.376), s)
          pegs(k, s * 5.377, z + (d * D) / 2, d)
        }
      }
      station(k, f, s * (W - 0.33), z, -s * half, false, j === 1)
    }
  }
  const person = company(root, ticks, undefined, f, 'plain')
  // Families and mates who share a cabin, talking or waiting for the gong.
  person(-4.813, 4.996, 'lady', half, 0, 0, 'folded')
  person(-3.72, 5.02, 'guest', -half, 0, 0, 'behind')
  person(4.945, -4.378, 'guest', half, 0, 0, 'crossed')
  person(-2.714, -2.401, 'guest', pi, 0, 0, 'paper')
  person(2.9, 0.35, 'lady', 0.35, 0, 0, 'bundle')
  person(3.2, 1.3, 'lady', -2.8, 0, 0, 'folded')
  person(-3.9, 1.75, 'lady', 0.6, 0, 0, 'folded')
  person(4.0, 6.3, 'guest', -half, 0, 0, 'behind')
  person(0.159, -1.918, 'steward', pi, 5.799)
}
