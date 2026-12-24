import * as T from 'three'
import { Craft, half, type Tick } from './craft.ts'
import { company } from './company.ts'
import { ceilingLight, floorLight, lampWalls, type Glow } from './floorLight.ts'
import { hall } from './secondJoinery.ts'
import { tables } from './secondTables.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'

export function secondDining(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  f.spawn.z -= 1.9
  f.spawn.pitch = -0.128
  hall(k, f, root, p.width / 2, p.length / 2, p.height)
  tables(k, f)
  const lamps: Glow[] = []
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) if (i || j >= 0) lamps.push([i * 3.913, j * 3.089, 1.35])
  floorLight(root, f, p.width / 2, p.length / 2, lamps, { dusk: 0.52, peak: 1.5, under: 0.78 })
  ceilingLight(root, p.width / 2, p.length / 2, p.height, lamps)
  lampWalls(root, p.width / 2, p.length / 2, p.height, lamps)
  const who = company(root, ticks, undefined, f)
  who(-0.391, 3.276, 'steward', 0, 6.05, 0, 'tray')
  who(8.15, 3.12, 'steward', half, 5.03)
  who(-8.141, -3.12, 'steward', -half, 5.14)
  who(-4.25, 9.773, 'guest', -1.199)
  who(-3.313, 9.412, 'lady', 1.943)
}
