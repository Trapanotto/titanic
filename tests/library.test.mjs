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

function library() {
  const root = new Group(),
    ticks = []
  const f = interior(root, place('library'), ticks)
  return { root, ticks, f }
}

test('central aisle reaches the bookcase from the C-deck door and all eight writing tables', () => {
  const { f, root } = library()
  const p = { ...f.spawn }
  const walk = (x, z) => {
    f.move(p, x - p.x, z - p.z)
    assert.ok(Math.hypot(x - p.x, z - p.z) < 1e-6, JSON.stringify({ x, z, p }))
  }
  const L = place('library').length / 2
  assert.equal(p.x, 0)
  // Visitors start inside the room. The door is behind them.
  walk(0, L - 1.12)
  walk(0, -L + 1.113)
  for (const side of [-1, 1]) {
    walk(0, 4.988)
    walk(6.801 * side, 4.988)
    for (let j = 3; j >= -3; j -= 2) {
      const x = 6.801 * side,
        z = (L * j) / 4
      walk(x, z)
      const chair = f.seatAt({ x, z, yaw: (-side * Math.PI) / 2, pitch: -0.14 })
      assert.ok(chair)
      assert.ok(Math.abs(chair.x - side * 7.6692) < 1e-6 && Math.abs(chair.z - z) < 1e-6)
    }
    walk(6.801 * side, 4.988)
    walk(0, 4.988)
  }
  assert.equal(root.children.filter((o) => o.userData.lookingGlass).length, 1)
  release(root)
})

test('only the chosen book opens and the steward follows the unobstructed aisle', () => {
  const { f, root, ticks } = library()
  const covers = []
  root.traverse((o) => {
    if (o.userData.libraryBinding !== undefined) covers.push(o)
  })
  const steward = root.children.find((o) => o.userData.role === 'steward')
  const seats = f.seats.filter((a) => a.pitch < -0.5)
  assert.equal(covers.length, 4)
  assert.equal(seats.length, 4)
  const actors = root.children.filter((o) => o.userData.role && !o.userData.seated)
  let low = 100,
    high = -100,
    frame = 0
  const advance = (n = 30) => {
    for (let i = 0; i < n; i++) {
      frame++
      for (const tick of ticks) tick(frame / 24, 1 / 24)
      for (const a of actors) assert.ok(f.clear(a.position.x, a.position.z))
      low = Math.min(low, steward.position.z)
      high = Math.max(high, steward.position.z)
    }
  }
  for (const seat of seats) {
    root.userData.read(seat)
    advance(8)
    assert.equal(covers.filter((c) => c.rotation.z > 0 && c.rotation.z < Math.PI).length, 1)
    advance()
    assert.equal(covers.filter((c) => c.rotation.z === Math.PI).length, 1)
    root.userData.read()
    advance()
    assert.ok(covers.every((c) => c.rotation.z === 0))
  }
  root.userData.read(f.seats.find((a) => a.pitch > -0.5))
  advance(1300)
  assert.ok(covers.every((c) => c.rotation.z === 0))
  assert.ok(high - low > 9.9, JSON.stringify({ low, high }))
  release(root)
})
test('every seat in the second-class library has a selectable clear approach', () => {
  const { root, f } = library()
  const unreachable = []
  for (const seat of f.seats) {
    // Another guest sits there.
    if (seat.taken) continue
    let found = false
    for (let a = 0; a < 72 && !found; a++) {
      const yaw = (a * Math.PI) / 36
      for (let distance = 0.575; distance < 1.81 && !found; distance += 0.084) {
        const x = seat.x + Math.sin(yaw) * distance,
          z = seat.z + Math.cos(yaw) * distance
        if (f.clear(x, z) && f.seatAt({ x, z, yaw, pitch: -0.376 }) === seat) found = true
      }
    }
    if (!found) unreachable.push(seat)
  }
  assert.deepEqual(unreachable, [])
  assert.equal(f.seats.length, 58)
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
