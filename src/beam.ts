const profile = [
  [-134.53, 0.03],
  [-133, 2.2],
  [-130, 4.3],
  [-125, 6.1],
  [-112, 9.35],
  [-96, 11.7],
  [-80, 13.25],
  [-58, 14.05],
  [-41, 14.097],
  [48, 14.097],
  [69, 13.74],
  [83, 12.6],
  [99, 10.35],
  [113, 7.1],
  [124, 3.88],
  [134.53, 0.035],
]
export function beam(x: number) {
  for (let i = 1; i < profile.length; i++) {
    const [a, b] = profile[i - 1],
      [c, d] = profile[i]
    if (x <= c) return b + (d - b) * Math.max(0, Math.min(1, (x - a) / (c - a)))
  }
  return 0.035
}
const unit = (v: number) => Math.max(0, Math.min(1, v))
// Same profile for the shell renderer and the room allocator. Below the
// waterline the bilge narrows. At the stern each frame also shifts forward.
export function section(x: number, y: number) {
  const lower = unit(-y / 10.3)
  const taper = 0.12 + 0.88 * Math.pow(1 - lower ** 4, 0.33)
  const tuck = unit((-x - 82) / 52) ** 3 * unit((7 - y) / 12)
  return {
    x: x + 14 * tuck - 3 * lower ** 2 * unit((x - 90) / 45),
    width: beam(x) * taper * (1 - 0.86 * tuck),
  }
}

export function breadthAt(x: number, y: number) {
  let frame = section(x, y)
  if (frame.x === x) return frame.width
  let low = -134.53,
    high = 134.53
  for (let i = 0; i < 19; i++) {
    const mid = (low + high) / 2
    frame = section(mid, y)
    if (frame.x < x) low = mid
    else high = mid
  }
  return frame.width
}
