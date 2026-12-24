import { Craft, brass, half, pi, sides } from './craft.ts'
import type { Floor } from './walk.ts'
import { wellY } from './landings.ts'
import { bouquet, palm } from './botany.ts'
import { caneChair, chesterfield } from './receptionFurniture.ts'
import { props } from './clutterProps.ts'
import type { company } from './company.ts'

// The landings of the great staircase are rooms to sit in: people wait here for
// the lift, for each other and for the bugle. All of it stands along the wall
// opposite the lifts, or in the corner beside them, clear of every way.
type Who = ReturnType<typeof company>
const wall = 5.62
function carpet(a: Craft, x: number, z: number, w: number, d: number, field: string) {
  a.box(0x3c2320, x, 0.011, z, w, 0.004, d)
  a.box(field, x, 0.0125, z, w - 0.26, 0.004, d - 0.26)
  for (const s of sides) {
    a.box(0xb78f55, x, 0.014, z + s * (d / 2 - 0.1), w - 0.16, 0.003, 0.018)
    a.box(0xb78f55, x + s * (w / 2 - 0.1), 0.014, z, 0.018, 0.003, d - 0.16)
    const n = Math.round(w / 0.03)
    for (let i = 0; i < n; i++)
      a.box(0xcdb490, x - w / 2 + (i + 0.5) * (w / n), 0.0105, z + s * (d / 2 + 0.03), 0.014, 0.002, 0.066)
  }
}
function occasional(a: Craft, x: number, z: number) {
  a.shade(x, z, 0.62)
  a.tube('0', x, 0.655, z, 0.27, 0.032, 1, 36)
  a.ring(brass, x, 0.657, z, 0.271, 0.004, half)
  a.tube('0', x, 0.36, z, 0.03, 0.57, 1.25, 16)
  a.ball('0', x, 0.24, z, 0.058, 0.075, 0.058)
  for (let i = 0; i < 3; i++) {
    const t = (i * 2 * pi) / 3 + 0.4
    a.rod('0', [x, 0.13, z], [x + 0.22 * Math.sin(t), 0.024, z + 0.22 * Math.cos(t)], 0.02, 10)
  }
}
const lay = (a: Craft, name: string, x: number, y: number, z: number, yaw = 0) =>
  a.merge(props[name](), x, y, z, yaw)

export function landingRooms(k: Craft, f: Floor, who: Who) {
  for (const d of [2, 3, 4, 5]) {
    const floor = f.well!.get(d - 1)!,
      a = new Craft()
    const settee = (z: number, variant: number) => {
      chesterfield(a, wall, z, -half, variant)
      floor.add(wall, z, 0.85, 2.16)
    }
    const chair = (z: number, yaw: number, pattern: number) => {
      caneChair(a, wall - 0.05, z, yaw, pattern)
      floor.add(wall - 0.05, z, 0.72, 0.72)
    }
    if (d === 2) {
      settee(3.5, 1)
      palm(a, 5.72, 2.05, 0.86)
      floor.add(5.72, 2.05, 0.66, 0.66)
      lay(a, 'book', wall - 0.05, 0.5, 3.95, 0.5)
      lay(a, 'umbrellaStand', -5.75, 0, 6.1)
      floor.add(-5.75, 6.1, 0.42, 0.42)
    } else if (d === 3) {
      chair(2.65, -half - 0.3, 1)
      chair(4.35, -half + 0.34, 3)
      occasional(a, wall + 0.05, 3.5)
      floor.add(wall + 0.05, 3.5, 0.5, 0.5)
      bouquet(a, wall + 0.12, 0.672, 3.5)
      lay(a, 'news', wall - 0.1, 0.673, 3.42, 1.1)
      lay(a, 'hatbox', -5.72, 0, 6.02, 0.3)
      lay(a, 'suitcase', -5.3, 0, 6.26, 0.1)
      floor.add(-5.55, 6.18, 1.05, 0.62)
    } else if (d === 4) {
      carpet(a, 3.55, 4.05, 2.1, 3.1, '30/2/3')
      settee(3.35, 0)
      palm(a, 5.68, 1.98, 0.9)
      floor.add(5.68, 1.98, 0.68, 0.68)
      occasional(a, 4.72, 4.72)
      floor.add(4.72, 4.72, 0.5, 0.5)
      lay(a, 'teaPair', 4.72, 0.673, 4.72, 0.6)
      lay(a, 'gloves', 4.58, 0.673, 4.86, 1.9)
      // Somebody's luggage waits for the lift.
      lay(a, 'luggage', -5.6, 0, 6.05, half + 0.1)
      lay(a, 'suitcase', -4.98, 0, 6.28, 0.2)
      lay(a, 'hatbox', -5.02, 0, 5.72, 1)
      lay(a, 'parasol', -4.62, 0, 6.3, 0.4)
      floor.add(-5.3, 6.08, 1.25, 1.1)
    } else {
      settee(3.6, 1)
      lay(a, 'newsOpen', wall - 0.05, 0.5, 3.1, 1.2)
      lay(a, 'coatStand', 5.75, 0, 2)
      floor.add(5.75, 2, 0.5, 0.5)
    }
    // The seats belong to this landing, not to the one at the top.
    for (const s of a.seats.splice(0)) floor.seats.push(s)
    k.merge(a, 0, wellY(d) + 0.002, 0)
  }
  const at = wellY(4)
  who(-3.35, 3.05, 'steward', 1.25, 0, at)
  who(1.95, 5.15, 'lady', -1.2, 0, at, 'bag')
  who(1.1, 5.45, 'guest', 1.94, 0, at)
  who(3.2, 2.7, 'guest', -2.1, 0, wellY(2), 'cane')
  who(-3.1, 4.9, 'lady', 0.4, 0, wellY(3))
}
