import { doorOffset, type Frame } from './aDoors.ts'

// Doors stay shut until the visitor opens them. Every kind of door reports here
// while it is closed. That keeps the visitor out and offers the handle. A door
// that has been opened stays open until the visitor has moved on.
export type Shut = Frame & { id: string; half: number }
type Point = { x: number; z: number }

class Doorkeeper {
  // The settings can bring back doors that open by themselves.
  automatic = true
  // Views of other rooms move their own doors. Those are not the visitor's.
  elsewhere = false
  private asked = new Set<string>()
  private shut: Shut[] = []
  may(id: string) {
    return this.automatic || this.asked.has(id)
  }
  ask(id: string) {
    this.asked.add(id)
  }
  forget(id: string) {
    if (!this.elsewhere) this.asked.delete(id)
  }
  // Another place, another set of doors.
  leave() {
    this.asked.clear()
    this.shut = []
  }
  begin() {
    this.shut = []
  }
  // `open`: how far, from 0 to 1.
  report(door: Shut, open: number) {
    if (!this.automatic && !this.elsewhere && open < 0.75) this.shut.push(door)
  }
  get opening() {
    return this.shut.some((d) => this.asked.has(d.id))
  }
  // Nobody walks through a closed leaf. Whoever stands in the opening gets out.
  blocks(p: Point, x: number, z: number) {
    return this.shut.some((d) => {
      const before = doorOffset(d, p),
        after = doorOffset(d, { x, z })
      if (Math.abs(after.side) > d.half + 0.2) return false
      const through = before.depth * after.depth < 0 && Math.abs(before.side) < d.half + 0.3
      return through || (Math.abs(after.depth) < 0.3 && Math.abs(after.depth) < Math.abs(before.depth))
    })
  }
  // The closed door that the visitor is looking at.
  ahead(p: Point & { yaw: number }, reach = 1.75) {
    let best = reach,
      found: Shut | undefined
    for (const d of this.shut) {
      const { depth, side } = doorOffset(d, p)
      const facing = Math.cos(p.yaw - d.yaw) * Math.sign(depth)
      if (Math.abs(depth) < best && Math.abs(side) < d.half + 0.25 && facing > 0.6) {
        best = Math.abs(depth)
        found = d
      }
    }
    return found
  }
}
export const doorkeeper = new Doorkeeper()
