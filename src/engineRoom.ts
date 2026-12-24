import * as T from 'three'
import { Craft, sides, type Tick } from './craft.ts'
import type { Place } from './catalog.ts'
import type { Floor } from './walk.ts'
import { company } from './company.ts'
import { catwalks } from './catwalk.ts'
import { controls } from './engineControls.ts'
import { engineBlocks } from './engineBlock.ts'
import { drive } from './engineMotion.ts'
import { engineHall } from './engineHall.ts'

export function engineRoom(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const W = p.width / 2,
    L = p.length / 2
  f.region = [-W + 0.686, W - 0.686, -L + 0.342, L - 0.357]
  f.spawn.z = L - 2.58
  f.spawn.pitch = 0.247
  for (const s of sides) {
    f.add(s * 5.246, 0, 6.962, 16.884)
    f.add(s * 1.941, 7.348, 0.953, 1.199)
  }
  engineHall(k, f, root, W, L, p.height)
  engineBlocks(k)
  drive(root, ticks, L)
  controls(k, root, ticks)
  catwalks(k, f, W, L, true)
  const who = company(root, ticks, undefined, f)
  who(-0.994, 4.691, 'worker', 1.882)
  who(0.971, -4.871, 'worker', -1.184)
  who(-9.717, 0.247, 'worker', -1.324)
}
