import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { interior } from '../src/rooms.ts'
import { materials, release } from '../src/craft.ts'
import { place } from '../src/catalog.ts'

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

function cafe() {
  const root = new Group(),
    ticks = []
  const f = interior(root, place('paris'), ticks)
  return { root, ticks, f }
}

test('The Café Parisien steward can serve the length of the aisle, leaving room to pass both ways', () => {
  const { root, f, ticks } = cafe()
  const p = { ...f.spawn }
  const walk = (x, z) => {
    f.move(p, x - p.x, z - p.z)
    assert.ok(Math.hypot(x - p.x, z - p.z) < 1e-6, JSON.stringify({ x, z, p }))
  }
  const L = place('paris').length / 2
  assert.equal(p.x, 0)
  assert.equal(p.z, L - 1.12)
  walk(-0.409, p.z)
  walk(-0.409, -9.144 + 1.12)
  walk(-0.409, 0)
  walk(1.98, 0)
  walk(0, 0)
  walk(0, L - 1.12)
  const steward = root.children.find((o) => o.userData.role === 'steward')
  let low = 100,
    high = -100
  for (let frame = 1; frame < 1600; frame++) {
    for (const tick of ticks) tick(frame / 24, 1 / 24)
    const { x, z } = steward.position
    assert.ok(f.clear(x, z))
    low = Math.min(low, z)
    high = Math.max(high, z)
  }
  assert.ok(high - low > 13, JSON.stringify({ low, high }))
  release(root)
})
test('every seat in the Café Parisien has a selectable clear approach', () => {
  const { root, f } = cafe()
  const unreachable = []
  // Some are taken. Most must be free for the visitor.
  const free = f.seats.filter((seat) => !seat.taken)
  assert.ok(free.length > 44)
  for (const seat of free) {
    let found = false
    for (let a = 0; a < 72 && !found; a++) {
      const yaw = (a * Math.PI) / 36
      for (let distance = 0.5; distance < 1.79 && !found; distance += 0.071) {
        const x = seat.x + Math.sin(yaw) * distance,
          z = seat.z + Math.cos(yaw) * distance
        if (f.clear(x, z) && f.seatAt({ x, z, yaw, pitch: -0.376 }) === seat) found = true
      }
    }
    if (!found) unreachable.push(seat)
  }
  assert.deepEqual(unreachable, [])
  assert.equal(f.seats.length, 68)
  if (process.env.SURFACES) {
    let meshes = 0,
      instances = 0,
      triangles = 0
    root.traverse((o) => {
      if (o.isMesh) {
        meshes++
        instances += o.count || 1
        triangles += ((o.count || 1) * (o.geometry.index?.count ?? o.geometry.attributes.position.count)) / 3
      }
    })
    console.log({ seats: f.seats.length, meshes, instances, triangles })
  }
  release(root)
})
