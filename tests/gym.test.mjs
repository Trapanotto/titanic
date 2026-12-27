import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { materials, release } from '../src/craft.ts'
import { place } from '../src/catalog.ts'
import { interior } from '../src/rooms.ts'
globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }),
}
await materials()

test('the boat deck exit, every exercise machine and both chairs stay accessible', () => {
  const root = new Group()
  const p = place('gym')
  const f = interior(root, p, [])
  assert.equal(f.seats.length, 9)
  for (const x of [-0.292, 0, 0.292])
    for (let z = p.length / 2 - 1.5; z <= p.length / 2 - 0.563; z += 0.086) assert.ok(f.clear(x, z))
  assert.ok(!f.clear(-1.25, 1.17))
  for (const seat of f.seats) {
    let found = false
    for (let n = 0; n < 24 && !found; n++) {
      const yaw = (n * Math.PI) / 12
      for (let d = 0.34; d < 1.77; d += 0.11) {
        const q = { x: seat.x + Math.sin(yaw) * d, z: seat.z + Math.cos(yaw) * d, yaw, pitch: -0.21 }
        if (f.clear(q.x, q.z) && f.seatAt(q) === seat) {
          found = true
          break
        }
      }
    }
    assert.ok(found, JSON.stringify(seat))
  }
  release(root)
})

test('only exercise seats move the eye, dismount releases every machine', () => {
  const root = new Group(),
    ticks = [],
    camera = new PerspectiveCamera()
  const f = interior(root, place('gym'), ticks)
  const label = (seat) => root.userData.gymMachine(seat)?.label
  for (const seat of f.seats)
    assert.equal(root.userData.gymKind({ ...seat }), root.userData.gymMachine(seat)?.kind)
  const exercise = f.seats.filter(label)
  assert.equal(exercise.length, 7)
  assert.equal(f.seats.filter((s) => label(s) === 'Rad fahren').length, 2)
  assert.equal(f.seats.filter((s) => label(s) === 'Rudern').length, 2)
  let t = 0
  for (const seat of f.seats) {
    const values = []
    for (let j = 0; j < 100; j++) {
      camera.position.set(seat.x, 1.162, seat.z)
      root.userData.gymRide(seat, camera)
      assert.ok(camera.position.y > 1 && camera.position.y < 2.1)
      values.push(camera.position.y)
      t += 1 / 60
      for (const tick of ticks) tick(t, 1 / 60)
    }
    const spread = Math.max(...values) - Math.min(...values)
    assert.equal(spread > 0.009, Boolean(label(seat)))
    camera.position.set(0, 1.633, 0)
    root.userData.gymRide(undefined, camera)
    assert.deepEqual(camera.position.toArray(), [0, 1.633, 0])
  }
  release(root)
})
