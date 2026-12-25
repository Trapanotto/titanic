import * as T from 'three'

// The part of the screen, from 0 to 1, that a flat opening covers. `corners` run
// around it in clip space and may lie behind the eye. Returns false when none of
// it is in sight.
const edges: ((p: T.Vector4) => number)[] = [
  (p) => p.w - 0.0001,
  (p) => p.w + p.x,
  (p) => p.w - p.x,
  (p) => p.w + p.y,
  (p) => p.w - p.y,
]
export function openingOnScreen(corners: T.Vector4[], crop: T.Vector4) {
  let shape = corners
  for (const inside of edges) {
    const cut: T.Vector4[] = []
    for (const [i, a] of shape.entries()) {
      const b = shape[(i + 1) % shape.length],
        da = inside(a),
        db = inside(b)
      if (da >= 0) cut.push(a)
      if (da >= 0 !== db >= 0) cut.push(a.clone().lerp(b, da / (da - db)))
    }
    shape = cut
  }
  if (shape.length < 3) return false
  let left = 1,
    right = -1,
    bottom = 1,
    top = -1
  for (const { x, y, w } of shape) {
    left = Math.min(left, x / w)
    right = Math.max(right, x / w)
    bottom = Math.min(bottom, y / w)
    top = Math.max(top, y / w)
  }
  if (left >= right || bottom >= top) return false
  crop.set((left + 1) / 2, (bottom + 1) / 2, (right - left) / 2, (top - bottom) / 2)
  return true
}
