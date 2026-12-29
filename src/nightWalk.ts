import { clear, depth, floor, wadingLimit, type Point } from './night.ts'

type Vec = Point & { y: number }

// Work in the ship's tilted coordinate system. The stair treads share the
// movement ramp, so a touch between risers also has a stable destination.
export function floorHit(origin: Vec, direction: Vec) {
  const above = (d: number) => origin.y + d * direction.y - floor(origin.z + d * direction.z)
  for (let d = 0.05; d <= 24; d += 0.05) {
    if (above(d) > 0) continue
    let lo = d - 0.05,
      hi = d
    for (let i = 0; i < 9; i++) {
      const mid = (hi + lo) / 2
      if (above(mid) > 0) lo = mid
      else hi = mid
    }
    return { x: origin.x + hi * direction.x, z: origin.z + hi * direction.z }
  }
}

export function walkableLine(start: Point, end: Point, minutes: number) {
  const dx = end.x - start.x,
    dz = end.z - start.z
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.06)
  let water = depth(start, minutes)
  for (let i = 1; i <= steps; i++) {
    const x = start.x + (dx * i) / steps,
      z = start.z + (dz * i) / steps
    const level = depth({ x, z }, minutes)
    if (!clear(x, z, minutes) || level > Math.max(wadingLimit, water + 0.0001)) return false
    water = level
  }
  return true
}
