import type { Rect, Seat } from './walk.ts'

// Test the central part of the line of sight. Leave room for a speaker
// leaning against a rail or sitting in a blocked chair at the far end.
function behindPartition(p: Seat, dx: number, dz: number, blocks: Rect[]) {
  for (const [l, r, a, b] of blocks) {
    if (
      r < Math.min(p.x, p.x + dx) ||
      l > Math.max(p.x, p.x + dx) ||
      b < Math.min(p.z, p.z + dz) ||
      a > Math.max(p.z, p.z + dz)
    )
      continue
    if (Math.abs(dx) < 1e-7 && (p.x < l || p.x > r)) continue
    if (Math.abs(dz) < 1e-7 && (p.z < a || p.z > b)) continue
    const nearX = dx ? ((dx > 0 ? l : r) - p.x) / dx : -Infinity
    const farX = dx ? ((dx > 0 ? r : l) - p.x) / dx : Infinity
    const nearZ = dz ? ((dz > 0 ? a : b) - p.z) / dz : -Infinity
    const farZ = dz ? ((dz > 0 ? b : a) - p.z) / dz : Infinity
    if (
      Math.max(0.04, nearX, nearZ) < Math.min(0.86, farX, farZ) &&
      !(p.x + dx >= l && p.x + dx <= r && p.z + dz >= a && p.z + dz <= b)
    )
      return true
  }
  return false
}
export function speakerScore(p: Seat, dx: number, dy: number, dz: number, blocks: Rect[], held: boolean) {
  const range = Math.hypot(dx, dz)
  if (range < 0.08 || range > (held ? 2.97 : 2.73) || Math.abs(dy) > 1.42) return Infinity
  const forward = (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / range
  const pitch = Math.atan2(dy, range) - p.pitch
  if (
    forward < (held ? 0.76 : 0.84) ||
    Math.abs(pitch) > (held ? 0.91 : 0.78) ||
    behindPartition(p, dx, dz, blocks)
  )
    return Infinity
  return range + 5.2 * (1 - forward) + 0.34 * Math.abs(pitch) - (held ? 0.32 : 0)
}
