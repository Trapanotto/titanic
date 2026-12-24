import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { materials, release } from '../src/craft.ts'
import { interior } from '../src/rooms.ts'
import { place } from '../src/catalog.ts'
import { thirdDeckAt, thirdDoor } from '../src/mealDoors.ts'
import { components } from './clearance.mjs'
import { thirdPlan } from '../src/thirdService.ts'
import { foot, landing, stairHalf, exit } from '../src/thirdLinings.ts'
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
const root = new Group(),
  placeF = place('third'),
  ticks = [],
  f = interior(root, placeF, ticks)
after(() => release(root))
test('Both saloons, all aisles and the E landing form one component', () => {
  assert.equal(components(f).length, 1)
  assert.equal(thirdPlan().length, 20)
  assert.equal(f.seats.length, 473)
  for (const s of f.seats) {
    // Another guest sits there.
    if (s.taken) continue
    const found = Array.from({ length: 12 }, (_, i) => ({
      ...s,
      z: s.z + Math.cos(s.yaw) * (0.556 + i * 0.017),
    })).some((p) => f.clear(p.x, p.z) && f.seatAt(p) === s)
    assert.ok(found, JSON.stringify(s))
  }
})
test('Walk all aisles, both bulkhead passages and up to E and back', () => {
  const p = { ...f.spawn }
  function to(x, z) {
    f.move(p, x - p.x, z - p.z)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.001, JSON.stringify({ p, x, z }))
  }
  const bottom = thirdDoor(6),
    top = thirdDoor(5)
  // Visitors start a few steps in, beside the tables.
  to(p.x, 13.94)
  to(bottom.x, bottom.z)
  assert.equal(thirdDeckAt(p), 6)
  to(0, 13.94)
  for (const side of [-1, 1]) {
    const center = side * 3.84
    to(center, 13.94)
    for (const dir of [1, -1])
      for (const z of [13.94, 11.11, 8.43, 5.785, 3.18]) {
        to(center, z * dir)
        to(side * 13.11, z * dir)
        to(center, z * dir)
      }
    to(center, -0.886)
    to(0, -0.886)
    to(0, foot)
    to(0, landing)
    to(top.x, top.z)
    assert.equal(thirdDeckAt(p), 5)
    assert.equal(f.height(p.x, p.z), placeF.height)
    to(0, -0.886)
    to(center, -0.886)
    to(center, 13.94)
  }
  to(0, 13.94)
})
test('Continuous slope with closed sides and no shortcuts from F', () => {
  for (let z = foot; z > exit; z -= 0.035) {
    for (const s of [-1, 1]) assert.equal(f.clear(s * stairHalf, z), false)
    assert.ok(f.height(0, z) >= f.height(0, z + 0.035))
    assert.ok(f.height(0, z) - f.height(0, z + 0.035) < 0.024)
    assert.equal(f.height(3.84, z), 0)
    assert.equal(thirdDeckAt({ x: 3.84, z }), 6)
  }
  assert.equal(f.clear(0, exit), false)
})
test('both third-class stewards can patrol the length of their respective saloons', () => {
  const staff = root.children.filter((o) => o.userData.role === 'steward')
  assert.equal(staff.length, 2)
  const visits = staff.map(() => new Set())
  const start = staff.map((o) => o.position.z)
  for (let i = 0; i < 1000; i++) {
    for (const tick of ticks) tick(i * 0.075, 0.075)
    for (const [j, person] of staff.entries()) {
      const { x, z } = person.position
      assert.ok(f.clear(x, z))
      assert.equal(Math.sign(z), Math.sign(start[j]))
      const { started, index } = person.userData.travel
      if (started > 0) visits[j].add(index)
    }
  }
  for (const stops of visits) assert.deepEqual([...stops], [0, 1, 2, 3])
})
