import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { interior } from '../src/rooms.ts'
import { materials, release } from '../src/craft.ts'
import { place } from '../src/catalog.ts'
import { approach } from '../src/pilot.ts'
import { bathRooms, bathAction } from '../src/baths.ts'
import { hallId } from '../src/manifest.ts'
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
const bath = () => {
  const root = new Group(),
    ticks = []
  const f = interior(root, place('bath'), ticks)
  return { root, ticks, f }
}

test('visitors reach all seven bathing rooms from both the stairs and F deck', () => {
  const { root, f } = bath()
  const p = { ...f.spawn }
  const to = (x, z) => {
    f.move(p, x - p.x, z - p.z)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 1e-6, JSON.stringify({ x, z, p }))
  }
  const use = (i, x, z) => {
    const q = bathRooms[i]
    assert.ok(f.clear(q.x, q.z) && Number.isFinite(q.yaw))
    to(x, z)
    to(q.x, q.z)
    to(x, z)
  }
  const see = (yaw, target) => {
    const action = approach('bath', { ...p, yaw }, undefined, undefined, new Set(), '')
    assert.equal(action?.target, target)
    assert.ok(action.near)
  }
  // The tour begins in the cooling room.
  to(-3.596, -2.529)
  to(0, -2.529)
  to(0, 10.845)
  see(Math.PI, hallId(6))
  to(0, 4.419)
  use(4, 2.08, 4.419)
  use(5, 2.301, 4.442)
  use(6, 4.854, 4.442)
  to(0, 4.442)
  to(0, 0.374)
  use(3, 0, 0.374)
  to(0, -4.234)
  use(2, 0, -4.234)
  to(0, -7.09)
  to(3.67, -7.09)
  to(0, -7.09)
  to(0, -9.716)
  use(1, 0, -9.716)
  to(0, -10.851)
  see(0, 'stairs')
  to(0, -9.836)
  to(-3.596, -9.836)
  use(0, -3.596, -9.836)
  to(-3.596, -2.529)
  to(0, -2.529)
  to(0, 10.845)
  let mirrors = 0
  root.traverse((o) => {
    if (o.userData.lookingGlass) mirrors++
  })
  assert.equal(mirrors, 1)
  release(root)
})
test('the marble drinking fountain is accessible and turns off', () => {
  const { root, f, ticks } = bath()
  const p = { x: -4.511, z: -7.43, yaw: Math.PI / 2 }
  assert.ok(f.clear(p.x, p.z))
  assert.equal(bathAction(p)?.kind, 'fountain')
  assert.equal(bathAction({ ...p, yaw: -Math.PI / 2 }), undefined)
  assert.equal(bathAction({ ...p, x: 0 }), undefined)
  for (const value of [true, false]) {
    root.userData.fountain()
    assert.equal(root.userData.tap, value)
    for (let j = 0; j < 12; j++) ticks.forEach((fn) => fn(j * 0.033, 0.033))
    root.updateMatrixWorld(true)
    root.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  }
  release(root)
})
test('every seat in the F-deck baths has a selectable clear approach', () => {
  const { root, f } = bath()
  const unreachable = []
  for (const seat of f.seats) {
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
  assert.equal(f.seats.length, 33)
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
