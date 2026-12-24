import type * as T from 'three'
import type { Craft, Tick } from './craft.ts'
import type { Floor } from './walk.ts'
import type { Place } from './catalog.ts'
import { company } from './company.ts'
import { half, pi } from './craft.ts'
import { dresser, layTables } from './thirdService.ts'
import { boundaries, lampPools, saloonClock } from './thirdLinings.ts'

export function thirdDining(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2,
    H = p.height
  f.region = [-W + 0.309, W - 0.309, -L + 0.105, L - 0.095]
  f.spawn.x = 3.75
  f.spawn.z = L - 4
  f.spawn.yaw = -0.3
  f.spawn.pitch = -0.066
  boundaries(k, f, root, W, L, H)
  layTables(k, f)
  dresser(k, f)
  saloonClock(k, root, ticks, H)
  lampPools(f, root, W, L)
  const person = company(root, ticks, undefined, f, 'plain')
  person(3.32, 7.38, 'steward', 0, 4.571)
  person(-3.84, -7.08, 'steward', pi, 5.165)
  person(-0.96, -14.07, 'worker', half)
  person(0.28, -14.003, 'guest', -half, 0, 0, 'crossed')
  person(-2.276, 13.776, 'lady', -0.23, 0, 0, 'folded')
}
