import { layouts, roomDepth, type Room } from './manifest.ts'
import { rng } from './scalars.ts'

// Local coordinates are measured from the centre of the threshold, looking into the room.
export function roomSide(c: Room) {
  if (c.deck === 3 && c.number === 41) return -1
  const rand = rng(c.number * 731 + Math.floor(c.x * 1193) + c.deck * 31)
  rand()
  return rand() > 0.5 ? 1 : -1
}

export type Walker = { x: number; z: number; yaw: number; pitch: number }
// Register entry just beyond the jamb. On the way out wait until the
// eye actually clears it, so a turn at the sill cannot replay both sounds.
export function localRoom(d: number, p: Walker, previous?: Room) {
  return layouts[d].find(
    (c) =>
      c.kind &&
      c.kind !== 'gate' &&
      Math.abs(c.x - p.x) <= c.w / 2 + 1e-6 &&
      (p.z - c.z) * c.dir <= (c.depth ?? roomDepth) + 1e-6 &&
      Math.sign(p.z) === c.side &&
      (p.z - c.z) * c.dir > (c.area && !c.number ? -1e-6 : c === previous ? 0 : 0.06),
  )
}
