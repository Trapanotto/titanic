import { print } from './wallThings.ts'
import { notice } from './thirdWalls.ts'
import { Craft, brass, cream, dayglass, half, sides } from './craft.ts'
import { deckBays } from './deckBays.ts'
import { innerCurtains } from './deckWindows.ts'
import { aperture } from './lightOpenings.ts'
import { fittings } from './lodging.ts'
import { passageEnd, type Room } from './manifest.ts'

// Local +Z faces the room. The outside and inside use the same opening and sash height.
export function hasPane(c: Room) {
  return (
    c.deck < 2 &&
    c.dir === c.side &&
    deckBays.some((q) => q.deck === c.deck && q.side === c.side && q.x === c.x)
  )
}
export function lightSource(c: Room) {
  if (fittings(c).skylight) return 'skylight'
  if (hasPane(c)) return 'window'
  if (c.side === c.dir && c.deck < 7) return 'porthole'
}
const sashOpening: [number, number] = [1.054, 1.119]
export function sashPanel(width: number, height: number, center: number) {
  return aperture(width, height, 1.63 - center, sashOpening)
}
export const cabinSash = -4.469
export function cabinWindow(k: Craft, c: Room) {
  innerSash(k, cabinSash)
  const bay = deckBays.find((b) => b.room?.key === c.key)
  if (bay?.curtained) innerCurtains(k, bay, cabinSash + 0.154)
}
const passageSash = 0.061
// Place the view 3 mm in front of the glass, behind the horizontal brass rail.
const viewOffset = 0.071 + 0.014 / 2 + 0.003
export function sashZ(side: number, room?: Room) {
  return room ? room.z - side * (cabinSash + viewOffset) : side * (passageEnd - passageSash - viewOffset)
}
export function innerSash(k: Craft, z: number) {
  const wood = '20'
  k.put(sashPanel(1.226, 1.269, 1.63), wood, [0, 1.63, z], [1, 1, 0.085])
  k.put(sashPanel(1.113, 1.181, 1.63), brass, [0, 1.63, z + 0.048], [1, 1, 0.031])
  k.box(dayglass, 0, 1.63, z + 0.071, 1.059, 1.124, 0.014)
  for (const s of sides) {
    k.box(cream, 0.587 * s, 1.63, z + 0.057, 0.099, 1.289, 0.128)
    k.box(cream, 0, 1.63 + 0.61 * s, z + 0.055, 1.28, 0.096, 0.179)
    k.box(wood, s * 0.46, 1.858, z + 0.086, 0.073, 0.053, 0.023)
    k.tube(brass, s * 0.064, 1.87, z + 0.111, 0.015, 0.055, 1, 10, 0, half)
  }
  k.box(brass, 0, 1.844, z + 0.091, 1.08, 0.043, 0.025)
  k.box(wood, 0, 1.011, z + 0.091, 1.341, 0.049, 0.204)
}
export function partition(c: Room, k: Craft, rich: boolean) {
  const a = new Craft(),
    trim = rich ? '20' : 0x666f6e
  const panel = rich ? '3/3/1' : '16'
  if (hasPane(c)) a.put(sashPanel(c.w, 2.56, 1.279), panel, [0, 1.279, 0], [1, 1, 0.096])
  else a.box(panel, 0, 1.279, 0, c.w, 2.56, 0.096)
  for (const height of [0.091, 0.78, 2.394]) {
    a.box(trim, 0, height, 0.069, c.w + 0.004, height === 0.091 ? 0.166 : 0.049, 0.052)
    if (rich) a.box(brass, 0, height + 0.034, 0.073, c.w + 0.004, 0.01, 0.051)
  }
  if (rich && !hasPane(c)) {
    // The middle one of three panels carries a print, a framed notice or nothing.
    const n = Math.abs(Math.round(c.x * 3.1 + c.z * 7.7 + c.deck * 11)) % 5
    if (n < 3) print(a, 0, 1.54, 0.048, n === 1)
    else if (n === 3) notice(a, 2, 0, 1.5, 0.048, 0)
  }
  // In line with the rail beside the cabin doors.
  a.rod(trim, [-c.w / 2, 0.839, 0.163], [c.w / 2, 0.839, 0.163], 0.034, 12)
  for (const s of sides) {
    const x = s * (c.w / 2 - 0.047)
    // The two halves of a pilaster overlap and cover the joint.
    if (rich) {
      a.box(cream, s * (c.w / 2 - 0.048), 1.27, 0.052, 0.106, 2.24, 0.026)
      // Broad steps only. Thin beads break up into dots in the view through a door.
      a.box(cream, s * (c.w / 2 - 0.021), 1.6, 0.066, 0.052, 1.42, 0.034)
    } else a.box(0x83817c, s * (c.w / 2 - 0.04), 1.276, 0.064, 0.083, 2.54, 0.061)
    a.rod(brass, [x, 0.789, 0.092], [x, 0.836, 0.161], 0.018, 9)
    a.tube(brass, x, 0.839, 0.163, 0.043, 0.041, 1, 12, 0, 0, half)
  }
  if (hasPane(c)) innerSash(a, passageSash)
  else if (rich && c.dir !== c.side && Math.round(c.x / c.w) % 3 === 0) {
    // A print under glass, in a gilt-edged walnut frame.
    a.box('1', 0, 1.655, 0.079, 1.516, 1.007, 0.05)
    a.box(brass, 0, 1.655, 0.112, 1.436, 0.946, 0.022)
    a.box(cream, 0, 1.655, 0.129, 1.379, 0.89, 0.017)
    a.box('12', 0, 1.655, 0.145, 1.212, 0.763, 0.021)
  }
  k.merge(a, c.x, 0, c.z, c.dir === 1 ? Math.PI : 0)
}
