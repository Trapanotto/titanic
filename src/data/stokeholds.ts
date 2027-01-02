import { place } from './catalog.ts'
import { boilerRooms, rooms, type Room } from './manifest.ts'
import type { Floor } from './types.ts'

// A longitudinal section through the tank top. Positive Z points to the bow,
// local zero is always the centre of a boiler or engine, in metres.
const ft = 0.3048
export const boilerLength = (single: boolean) => (single ? 3.5814 : 6.096)
export const engineGate = rooms.find((r) => r.target === 'engine')!
export const isMachinery = (id: string) => id === 'boilers' || id === 'engine'
export function section(id: string, gate?: Room) {
  return id === 'engine' ? 0 : boilerRooms.findIndex((c) => c.key === gate?.key) + 1 || 6
}
export function throat(n: number) {
  // Bulkhead at the aft end of section n. K is the narrow engine entrance.
  return n === 1
    ? { x: -8.5 * ft, r: 1.375 * ft }
    : n === 7
      ? { x: 0, r: 2 * ft }
      : { x: -(9 + 2 / 12) * ft, r: 2 * ft }
}
function dimensions(n: number) {
  const length = n ? [0, 36, 60, 57, 57, 57, 54][n] * ft : place('engine').length
  const bunker = [0, 12, 13.5, 10.5, 10.5, 9, 9][n] * ft
  const single = n === 1
  const count = n === 0 ? 0 : n === 6 ? 4 : 5
  const centres = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * 5.02)
  const bank = (count - 1) * 2.51 + 2.457
  const aft = -(length - bunker) / 2 + (single ? 0.32 : 0)
  const end = aft + length
  const fore = end - bunker
  const barrel = boilerLength(single) / 2
  const clearances = centres.slice(1).map((x) => x - 2.51)
  return {
    n,
    length,
    bunker,
    single,
    centres,
    bank,
    barrel,
    clearances,
    aft,
    end,
    fore,
    hall: n === 6 ? end : fore,
    width: n === 6 ? 11.63 : 13.92,
    gate: n ? boilerRooms[n - 1] : engineGate,
    bulkhead: 'LKJHGFE'[n],
    origin: 0,
  }
}
export const sections = Array.from({ length: 7 }, (_, n) => dimensions(n))
export type Section = (typeof sections)[number]
for (let n = 1; n < sections.length; n++) {
  const prev = sections[n - 1]
  sections[n].origin = prev.origin + prev.end - sections[n].aft
}
export function chamber(gate?: Room) {
  return sections[section('boilers', gate)]
}

// Keep a small overlap for the last walking step. The rest of the transverse
// bulkhead must remain solid, even for a diagonal approach across the seam.
const linked = new WeakMap<Floor, Section>()
export function joinTank(f: Floor, section: Section) {
  if (linked.has(f)) return
  linked.set(f, section)
  const { n, aft, end } = section
  function opening(index: number, low: number, high: number) {
    const { x, r } = throat(index)
    f.blocks.push([-20, x - r, low, high], [x + r, 20, low, high])
  }
  if (n > 0) {
    opening(n, aft - 0.56, aft + 0.1)
    f.region[2] = aft - 0.55
  }
  if (n < 6) {
    opening(n + 1, n === 0 ? f.region[3] : end - 0.09, end + 0.56)
    f.region[3] = end + 0.55
  }
}
// Between two 15'9" drums the wide lower opening narrows above
// shoulder level. Lower the eye before the visitor reaches a band.
export function stoop(q: Section, p: { x: number; z: number }) {
  const depth = q.barrel + 0.976 - Math.abs(p.z)
  if (depth <= 0 || !q.n) return 0
  const offset = Math.min(...q.clearances.map((x) => Math.abs(p.x - x)))
  const a = Math.max(0, Math.min(1, depth / 0.853, (0.59 - offset) / 0.39))
  return a * a * (3 - 2 * a)
}
export function nextBulkhead(f: Floor, goal: Room) {
  const here = linked.get(f)
  if (!here || !isMachinery(goal.target)) return
  const step = Math.sign(section(goal.target, goal) - here.n)
  if (!step) return
  const index = here.n + step
  const { x } = throat(Math.max(here.n, index))
  const wall = step === 1 ? here.end : here.aft
  return {
    x,
    z: wall - step * 0.78,
    label: sections[index].gate.title,
    through: true,
    align: 0.134,
    extend: { x, z: wall + step * 0.42 },
  }
}
