import type * as T from 'three'
import type { Craft, Tick } from './craft.ts'
import type { Floor } from './walk.ts'

export function ritzGalley(k: Craft, f: Floor, root: T.Group, ticks: Tick[]) {
  const middle = 11.662
  for (const s of [-1, 1]) {
    const x = s * 1.15
    for (const dir of [-1, 1]) {
      const z = middle + dir * 1.62
      k.box('3', x, 1.524, z, 0.14, 3.048, 1.796)
      k.box('1', x, 0.12, z, 0.18, 0.218, 1.796)
      k.box('2', x, 0.956, z, 0.165, 0.071, 1.796)
      f.add(x, z, 0.17, 1.796)
    }
    k.box('3', x, 2.62, middle, 0.14, 0.856, 1.448)
    for (const side of [-1, 1]) k.box('1', x, 1.11, middle + side * 0.73, 0.18, 2.22, 0.082)
    k.box('1', x, 2.217, middle, 0.18, 0.123, 1.61)
    const table = s * 5.93
    k.box('2', table, 0.421, middle, 0.896, 0.842, 4.533)
    k.box(0xf5ecd7, table, 0.887, middle, 0.976, 0.077, 4.57)
    f.add(table, middle, 0.98, 4.57)
    for (let n = -3; n <= 3; n++) {
      const z = middle + n * 0.579
      if (s < 0)
        for (let j = 0; j < 10; j++) k.tube(0xfff8e8, table, 0.934 + j * 0.013, z, 0.119, 0.012, 1.09)
      else {
        k.tube(0x71695d, table, 0.942, z, 0.187, 0.024)
        k.tube(0xb6aaa2, table, 1.085, z, 0.171, 0.26)
        k.tube(0x969593, table, 1.222, z, 0.19, 0.024)
        k.ball(0x44312a, table, 1.252, z, 0.04)
      }
      k.box('1', table, 1.783, z, 0.712, 0.052, 0.583)
      for (const a of [-1, 0, 1]) k.tube(0xf7efd9, table, 1.871, z + a * 0.154, 0.062, 0.12, 1.14)
    }
  }
}
