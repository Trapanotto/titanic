import { inOpening, type Frame } from './aDoors.ts'
export type Rect = [number, number, number, number]
type Point = { x: number; z: number }
export type Seat = { x: number; z: number; yaw: number; pitch: number; taken?: boolean }
export type Ladder = {
  side: number
  x: number
  z: number
  destination: Floor
  // Where a raked ladder ends, and a name for it. Such a ladder is only climbed
  // on request, never by walking against it.
  other?: number
  label?: string
}
export class Floor {
  threshold?: Frame
  // Closed doors. They stop the visitor, the guidance still leads through them.
  shut?: (from: Point, x: number, z: number) => boolean
  tier = 0
  well?: Map<number, Floor>
  ladders: Ladder[] = []
  seats: Seat[] = []
  seatAt(p: Seat) {
    let chosen: Seat | undefined
    if (!this.seats.length) return
    const sin = Math.sin(p.yaw),
      cos = Math.cos(p.yaw)
    let best = 1.85
    for (const s of this.seats) {
      if (s.taken) continue
      // The facing penalty can only raise the distance score.
      const x = p.x - s.x
      if (Math.abs(x) > best) continue
      const z = p.z - s.z
      if (Math.abs(z) > best) continue
      const toward = x * sin + z * cos
      if (toward <= 0) continue
      const d = Math.hypot(x, z)
      const score = d + 0.72 * (d - toward)
      if (toward > 0.4 * d && score < best) {
        best = score
        chosen = s
      }
    }
    return chosen
  }
  region: Rect
  blocks: Rect[] = []
  spawn = { x: 0, z: 0, yaw: 0, pitch: 0 }
  height = (x: number, z: number) => 0
  constructor(width: number, length: number) {
    this.region = [-width / 2, width / 2, -length / 2, length / 2]
  }
  add(x: number, z: number, w: number, d: number) {
    this.blocks.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
  }
  clear(x: number, z: number) {
    if (this.threshold && inOpening(this.threshold, x, z)) return true
    const radius = 0.246
    const [l, r, a, b] = this.region
    if (x < l + radius || x > r - radius || z < a + radius || z > b - radius) return false
    return !this.blocks.some(
      ([l, r, a, b]) => x > l - radius && x < r + radius && z > a - radius && z < b + radius,
    )
  }
  move(p: Point, dx: number, dz: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12))
    for (let i = 0; i < n; i++) {
      const x = p.x + dx / n,
        z = p.z + dz / n
      if (
        this.clear(x, p.z) &&
        !this.shut?.(p, x, p.z) &&
        Math.abs(this.height(p.x, p.z) - this.height(x, p.z)) < 0.22
      )
        p.x = x
      if (
        this.clear(p.x, z) &&
        !this.shut?.(p, p.x, z) &&
        Math.abs(this.height(p.x, p.z) - this.height(p.x, z)) < 0.22
      )
        p.z = z
    }
  }
}
