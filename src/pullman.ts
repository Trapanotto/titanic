import * as T from 'three'
import { Craft, brass, cream, group, sides, half } from './craft.ts'
import { cushionForBerth } from './furniture.ts'

export function bunk(root: T.Group, wide: number, side: number, open: boolean) {
  const pivot = group(root, side * (wide / 2 - 0.282), 1.411, -2.291)
  const k = new Craft(),
    x = -0.375 * side
  k.box('1', x, 0, 0, 0.772, 0.084, 1.94)
  k.box('32', x, 0.094, 0, 0.741, 0.112, 1.897)
  k.box('33', x, 0.154, 0.601, 0.743, 0.045, 0.7)
  k.box(cream, x, 0.171, -0.225, 0.73, 0.056, 0.173)
  cushionForBerth(k, x, 0.223, -0.682, 0.788)
  for (const s of sides) {
    k.box('2', x, -0.057, s * 0.447, 0.618, 0.038, 0.816)
    for (const q of sides) {
      k.box(brass, x + q * 0.319, -0.07, s * 0.447, 0.017, 0.014, 0.834)
      k.box(brass, x, -0.07, s * 0.447 + q * 0.418, 0.651, 0.014, 0.018)
    }
    k.rod(brass, [0, 0, s * 0.752], [0, 0, s * 0.919], 0.038)
    k.box('0', x, 0, s * 0.93, 0.761, 0.132, 0.066)
  }
  k.box('31', x * 2, 0.031, 0, 0.061, 0.161, 1.956)
  k.box(brass, x * 2, -0.053, 0, 0.068, 0.012, 1.957)
  k.box(brass, x * 2, 0.119, 0, 0.064, 0.017, 1.96)
  k.rod(brass, [x * 1.8, -0.113, -0.133], [x * 1.8, -0.113, 0.133], 0.014)
  for (const s of sides) k.rod(brass, [x * 1.8, -0.04, s * 0.133], [x * 1.8, -0.113, s * 0.133], 0.013)
  k.bake(pivot)
  // A second hinge retracts the safety rail as the bunk closes into the wall.
  const rail = group(pivot, x * 1.92, 0.11, -0.199)
  for (let i = -3; i <= 3; i++) k.tube(brass, 0, 0.146, i * 0.163, 0.009, 0.292)
  k.rod(brass, [0, 0.286, -0.49], [0, 0.286, 0.49], 0.015)
  k.bake(rail)
  let progress = open ? 1 : 0
  return (extended: boolean, dt: number) => {
    progress = Math.max(0, Math.min(1, progress + (extended ? 1 : -1) * dt * 1.32))
    const angle = progress * progress * (3 - 2 * progress)
    pivot.rotation.z = -side * half * (1 - angle)
    rail.rotation.z = -side * half * (1 - angle)
  }
}
