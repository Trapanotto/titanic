import { clear, altitude, pose, floor, wadingLimit, type Point } from './night.ts'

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
  const state = pose(minutes)
  let water = -altitude(start, state)
  for (let i = 1; i <= steps; i++) {
    const x = start.x + (dx * i) / steps,
      z = start.z + (dz * i) / steps
    const level = -altitude({ x, z }, state)
    if (!clear(x, z, minutes) || level > Math.max(wadingLimit, water + 0.0001)) return false
    water = level
  }
  return true
}

export const stops = [
  { name: 'Kabine', x: 0, z: 11.2 },
  { name: 'Gästebuch · Lesesalon A 22', x: -4.9, z: 4.65 },
  { name: 'Glocke im Gang', x: 0.75, z: 2 },
  { name: 'Sammelpunkt', x: 0, z: -16 },
  { name: 'Bugreling', x: 4, z: -22 },
  { name: 'Bootsplatz · Backbord', boat: 0, x: -8, z: -16 },
  { name: 'Bootsplatz · Steuerbord', boat: 1, x: 8, z: -16 },
]

// Connect doorways and both ends of each stair by clear lines. Use the same
// water test in both the planner and live movement, including uphill escapes.
const corners: Point[] = [
  [0, 7.7],
  [0, 6.2],
  [-1.1, 13.1],
  [2, 12.9],
  [-1.1, 7.7],
  [2, 7.7],
  [-1, 4],
  [-2.9, 4],
  [-2.9, 4.85],
  [-1, -2],
  [1, -2],
  [-1, -11],
  [1, -11],
  [-3, -19.6],
  [3, -19.6],
].map(([x, z]) => ({ x, z }))

export function walkRoute(start: Point, end: Point, minutes: number): Point[] | undefined {
  if (!clear(end.x, end.z, minutes)) return
  if (walkableLine(start, end, minutes)) return [end]
  const nodes = [start, end, ...corners]
  const cost = nodes.map(() => Infinity),
    previous = nodes.map(() => -1)
  const visited = new Set<number>()
  cost[0] = 0
  while (visited.size < nodes.length) {
    let current = -1,
      best = Infinity
    for (const [i, d] of cost.entries())
      if (!visited.has(i) && d < best) {
        current = i
        best = d
      }
    if (current < 0) return
    if (current === 1) {
      const path: Point[] = []
      for (let i = 1; i > 0; i = previous[i]) path.unshift(nodes[i])
      return path
    }
    visited.add(current)
    const p = nodes[current]
    for (const [i, q] of nodes.entries()) {
      if (visited.has(i)) continue
      const d = best + Math.hypot(q.x - p.x, q.z - p.z)
      if (d >= cost[i] || !walkableLine(p, q, minutes)) continue
      cost[i] = d
      previous[i] = current
    }
  }
}
