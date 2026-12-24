import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { interior } from '../src/rooms.ts'
import { materials, release } from '../src/craft.ts'
import { outdoor, place, places } from '../src/catalog.ts'
import { squashEntrance, galleryRise } from '../src/racquets.ts'
globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement() {
    return {
      getContext() {
        return new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
      },
    }
  },
}
await materials()
// Divide each surface exactly at expanded collision edges. Nodes near both
// sides of a narrow door are retained, unlike on a coarse uniform raster.
function bands(f, axis) {
  const left = f.region[axis] + 0.246,
    right = f.region[axis + 1] - 0.246
  const bounds = [
    left,
    right,
    ...f.blocks.flatMap((b) => [b[axis] - 0.246, b[axis + 1] + 0.246]).filter((x) => x > left && x < right),
  ].sort((a, b) => a - b)
  const intervals = []
  for (let j = 1; j < bounds.length; j++) {
    const lo = bounds[j - 1],
      hi = bounds[j]
    if (hi - lo < 1e-7) continue
    intervals.push({ center: (lo + hi) / 2, width: hi - lo })
  }
  return intervals
}
function areas(f) {
  const X = bands(f, 0),
    Z = bands(f, 2)
  const points = new Map(),
    stride = X.length + 1
  for (const [j, z] of Z.entries())
    for (const [i, x] of X.entries()) {
      if (f.clear(x.center, z.center))
        points.set(j * stride + i, { x: x.center, z: z.center, area: x.width * z.width })
    }
  function reachable(p, q) {
    const trial = { x: p.x, z: p.z }
    f.move(trial, q.x - p.x, q.z - p.z)
    return Math.hypot(trial.x - q.x, trial.z - q.z) < 1e-6
  }
  const groups = []
  let start = [...points].find(([, v]) => reachable(f.spawn, v))
  assert.ok(start, 'entry must have a clear approach')
  while (points.size) {
    const [id, p] = start || points.entries().next().value
    start = undefined
    const queue = [[id, p]],
      bounds = [p.x, p.x, p.z, p.z]
    points.delete(id)
    let area = 0
    for (const [key, v] of queue) {
      area += v.area
      bounds[0] = Math.min(bounds[0], v.x)
      bounds[1] = Math.max(bounds[1], v.x)
      bounds[2] = Math.min(bounds[2], v.z)
      bounds[3] = Math.max(bounds[3], v.z)
      for (const next of [key - 1, key + 1, key - stride, key + stride]) {
        const q = points.get(next)
        if (q && reachable(v, q) && reachable(q, v)) {
          queue.push([next, q])
          points.delete(next)
        }
      }
    }
    groups.push({ area: +area.toFixed(4), bounds: bounds.map((x) => +x.toFixed(3)) })
  }
  return groups
}
test('all public-room floor areas link back to the entry', () => {
  const failures = []
  for (const p of places) {
    if (outdoor.has(p.id) || ['road', 'suite'].includes(p.id)) continue
    const root = new Group()
    const f = interior(root, p, [])
    for (const patch of f.well?.values() ?? [f]) {
      const groups = areas(patch)
      if (groups.length > 1) failures.push({ id: p.id, tier: patch.tier, groups })
      if (process.env.SURFACES) console.log(p.id, patch.tier, JSON.stringify(groups))
    }
    release(root)
  }
  assert.deepEqual(failures, [])
})
function walker(id) {
  const root = new Group()
  const f = interior(root, place(id), [])
  const p = { ...f.spawn }
  function to(x, z) {
    f.move(p, x - p.x, z - p.z)
    assert.ok(
      Math.hypot(x - p.x, z - p.z) < 1e-5,
      id + ' target ' + x + ' ' + z + ' stopped at ' + JSON.stringify(p),
    )
    return f.height(x, z)
  }
  return { root, f, p, to }
}
test('both machinery aisles, the purser’s workplace and both levels of the court admit a walking return', () => {
  for (const id of ['engine', 'boilers']) {
    const { root, f, to } = walker(id)
    const cross = id === 'engine' ? 8.957 : 5.38
    const side = id === 'engine' ? 9.672 : f.ladders[1].x
    to(0, cross)
    for (const s of [-1, 1]) {
      to(side * s, cross)
      to(side * s, -cross)
      if (id === 'engine') {
        to(0, -cross)
        to(0, cross)
      } else {
        to(side * s, cross)
        to(0, cross)
      }
    }
    to(f.spawn.x, f.spawn.z)
    release(root)
  }
  {
    const { root, f, to } = walker('purser')
    to(2.522, 2.267)
    to(2.522, -1.821)
    to(-1.409, -1.821)
    to(2.522, -1.821)
    to(2.522, 2.267)
    to(f.spawn.x, f.spawn.z)
    release(root)
  }
  {
    const { root, p, to } = walker('squash')
    const upper = squashEntrance(6),
      lower = squashEntrance(7)
    // Visitors start on the court itself, well clear of the lobby door.
    assert.ok(p.z < lower.z - 1.5)
    assert.equal(to(lower.x, 2.916), 0)
    assert.equal(to(0, 2.916), 0)
    assert.equal(to(0, -3.815), 0)
    to(0, 2.916)
    to(lower.x, 2.916)
    to(lower.x, lower.z)
    assert.equal(to(0, 7.16), galleryRise / 2)
    assert.equal(to(upper.x, upper.z), galleryRise)
    assert.equal(to(upper.x, 5.036), galleryRise)
    assert.equal(to(-0.726, 5.036), galleryRise)
    to(upper.x, 5.036)
    to(upper.x, upper.z)
    assert.equal(to(lower.x, lower.z), 0)
    release(root)
  }
})
