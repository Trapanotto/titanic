import type * as T from 'three'
import type { Craft, Tick } from './craft.ts'
import type { Floor } from './walk.ts'
import type { Place } from './catalog.ts'

import { company } from './company.ts'
import { half, pi, sides } from './craft.ts'
import { outside, sections, port } from './berthsShell.ts'
import { pair, locker } from './berthsOutfit.ts'
import { lavatory } from './berthsLavatory.ts'
export function berths(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  outside(k, f, root, p, true)
  const D = p.length / 3,
    W = p.width / 2
  sections(k, f, root, p, -1, ['TRIMMERS  II', 'SEAMEN', 'SEAMEN'], true)
  sections(k, f, root, p, 1, ['TRIMMERS  I', 'TRIMMERS  III', 'WASH PLACE'], true)
  let serial = 0
  for (const s of sides)
    for (const z of [-D, 0, D]) {
      port(k, f, s * W, z)
      if (z === D && s === 1) continue
      for (let j = 0; j < 3; j++)
        for (const d of sides) {
          const center = 2.263 + j * 2.448
          if (s < 0 && z === D && d === 1 && j === 0) {
            locker(k, f, -center, z + D / 2 - 0.318, pi, 7)
            continue
          }
          for (const v of sides) {
            const access = s * v * d
            pair(k, f, s * (center + v * 0.806), z + d * 2.074, d === 1 ? pi : 0, access, ++serial, true)
          }
        }
    }
  lavatory(k, f, W, p.length / 2)
  const person = company(root, ticks, undefined, f)
  person(-7.471, D - 0.526, 'worker', -half)
  person(7.675, 0.213, 'worker', -half)
  person(-2.303, -D + 0.812, 'worker', pi)
  person(4.582, D + 2.063, 'worker', 0)
  person(0.278, -1.928, 'steward', 0, 6.298)
}
