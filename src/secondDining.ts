import * as T from 'three'
import { Craft, half, type Tick } from './craft.ts'
import { company } from './company.ts'
import { hall } from './secondJoinery.ts'
import { tables } from './secondTables.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'

export function secondDining(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  f.spawn.pitch = -0.128
  hall(k, f, root, p.width / 2, p.length / 2, p.height)
  tables(k, f)
  const who = company(root, ticks, undefined, f)
  who(-0.391, 3.276, 'steward', 0, 6.05)
  who(8.15, 3.12, 'steward', half, 5.03)
  who(-8.141, -3.12, 'steward', -half, 5.14)
  who(-4.25, 9.773, 'guest', -1.199)
  who(-3.313, 9.412, 'lady', 1.943)
}
