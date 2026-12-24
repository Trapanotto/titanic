import { components } from './clearance.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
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

test('all 394 revolving chairs can be selected individually from the connected aisles', () => {
  const root = new Group(),
    f = interior(root, place('second'), [])
  assert.equal(f.seats.length, 394)
  assert.equal(components(f).length, 1)
  assert.equal(root.children.filter((m) => m.userData.lookingGlass).length, 1)
  // Walk up to the back of each chair. The two head seats face the
  // transverse aisle and the other 392 look across an installed table.
  let heads = 0
  for (const s of f.seats) {
    if (Math.abs(Math.sin(s.yaw)) > 0.95) heads++
    // Another guest sits there.
    if (s.taken) continue
    assert.ok(!f.clear(s.x, s.z))
    let selectable = false
    for (let d = 0.585; d <= 1.09; d += 0.095) {
      const q = { x: s.x + Math.sin(s.yaw) * d, z: s.z + Math.cos(s.yaw) * d, yaw: s.yaw, pitch: -0.21 }
      if (f.clear(q.x, q.z) && f.seatAt(q) === s) {
        selectable = true
        break
      }
    }
    assert.ok(selectable, JSON.stringify(s))
  }
  assert.equal(heads, 2)
  release(root)
})
test('a full circuit reaches both window runs and both sides of the central buffet, in either direction', () => {
  const root = new Group(),
    f = interior(root, place('second'), []),
    aisle = place('second').length / 2 - 1.12,
    pos = { ...f.spawn }
  const go = (x, z) => {
    f.move(pos, x - pos.x, z - pos.z)
    assert.ok(Math.hypot(x - pos.x, z - pos.z) < 1e-6, JSON.stringify({ x, z, pos }))
  }
  go(0, aisle)
  for (const sign of [-1, 1]) {
    const outer = 13.413 * sign,
      inner = 1.812 * sign
    go(outer, aisle)
    go(outer, -9.713)
    go(-outer, -9.713)
    go(-outer, aisle)
    go(0, aisle)
    go(0, -3.12)
    go(inner, -3.12)
    go(inner, -9.762)
    go(-inner, -9.762)
    go(-inner, -3.12)
    go(0, -3.12)
    for (const z of [0, 3.12, 6.24]) {
      go(0, z)
      go(outer, z)
      go(-outer, z)
      go(0, z)
    }
    go(0, aisle)
  }
  for (const [x, z] of [
    [2.229, 6.24],
    [11.522, 0.021],
    [1.829, 0.112],
  ])
    assert.ok(f.clear(x, z))
  release(root)
})
test('three stewards traverse service lanes without touching tables or columns', () => {
  const root = new Group(),
    ticks = [],
    f = interior(root, place('second'), ticks)
  const staff = root.children.filter((m) => m.userData.role === 'steward')
  assert.equal(staff.length, 3)
  const origin = staff.map((m) => m.position.clone()),
    spread = staff.map(() => 0)
  for (let i = 0; i < 900; i++) {
    for (const tick of ticks) tick(i * 0.05, 0.05)
    staff.forEach((m, index) => {
      assert.ok(f.clear(m.position.x, m.position.z))
      spread[index] = Math.max(spread[index], origin[index].distanceTo(m.position))
    })
  }
  assert.ok(spread.every((d) => d > 4.1))
  release(root)
})
