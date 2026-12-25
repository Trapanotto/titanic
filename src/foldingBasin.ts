import { Craft, brass, half, sides } from './craft.ts'
import { chinaBasin } from './basin.ts'
import { cabinKit } from './cabinKit.ts'

const mahogany = '20'
// The compact washstand of the second class: a mahogany case against the wall with
// a mirror, a water tank behind it and a basin that folds down on its flap. The
// waste runs into a can behind the door below.
export function foldingBasin(k: Craft) {
  k.merge(
    cabinKit('folding-basin', (a) => {
      const back = -4.36
      a.box(mahogany, 0, 0.64, back, 0.58, 1.28, 0.2)
      a.box(mahogany, 0, 1.3, back + 0.01, 0.64, 0.04, 0.25)
      a.box(mahogany, 0, 0.05, back + 0.01, 0.62, 0.1, 0.24)
      // Door below with its panel and knob.
      a.box(mahogany, 0, 0.42, back + 0.105, 0.5, 0.58, 0.02)
      for (const s of sides) {
        a.box(mahogany, s * 0.225, 0.42, back + 0.122, 0.05, 0.58, 0.018)
        a.box(mahogany, 0, 0.42 + s * 0.265, back + 0.122, 0.4, 0.05, 0.018)
      }
      a.ball(brass, 0.21, 0.5, back + 0.145, 0.016)
      // The flap hangs level on two stays and holds the bowl.
      a.box(mahogany, 0, 0.775, back + 0.3, 0.5, 0.03, 0.4)
      chinaBasin(a, 0, 0.83, back + 0.3)
      for (const s of sides) {
        a.rod(brass, [s * 0.262, 0.79, back + 0.42], [s * 0.262, 1.02, back + 0.1], 0.006, 6)
        a.box(mahogany, s * 0.262, 1, back + 0.11, 0.05, 0.52, 0.04)
      }
      // Tap of the tank and a shelf with soap above the bowl.
      a.rod(brass, [0, 0.93, back + 0.1], [0, 0.93, back + 0.2], 0.012, 8)
      a.rod(brass, [0, 0.93, back + 0.2], [0, 0.895, back + 0.215], 0.01, 8)
      a.ball(brass, 0, 0.955, back + 0.14, 0.014)
      a.box(mahogany, 0, 1.0, back + 0.13, 0.48, 0.018, 0.08)
      a.box(0xe8d2af, 0.13, 1.024, back + 0.135, 0.075, 0.03, 0.045, 0.2)
      a.tube(0xf4f1e8, -0.13, 1.052, back + 0.135, 0.032, 0.085, 1, 18)
      a.glass(0, 1.15, back + 0.104, 0.42, 0.24, 0)
      a.ring(brass, -0.2, 0.62, back + 0.13, 0.05, 0.005, 0, half)
    }),
    0,
    0,
    0,
  )
}
