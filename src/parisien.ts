import type * as T from 'three'
import type { Craft, Tick } from './craft.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { company } from './company.ts'
import { parisShell } from './parisDecor.ts'
import { parisTables } from './parisTables.ts'

export function parisien(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  parisShell(k, root, p)
  parisTables(k, f)
  f.spawn = { x: 0, z: p.length / 2 - 1.12, yaw: 0, pitch: -0.103 }
  const who = company(root, ticks, undefined, f)
  // Stand on the inboard side of the aisle so a visitor can pass the waiter.
  who(0.244, 0.083, 'steward', 0, 8.24, 0, 'tray')
  who(1.68, 0.451, 'lady', -1.83)
}
