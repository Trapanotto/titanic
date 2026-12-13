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
function visit(name) {
  const root = new Group(),
    ticks = [],
    floor = interior(root, place(name), ticks)
  const p = { ...floor.spawn }
  const to = (x, z) => {
    floor.move(p, x - p.x, z - p.z)
    assert.ok(Math.hypot(x - p.x, z - p.z) < 1e-6, JSON.stringify({ x, z, p }))
  }
  return { root, ticks, floor, to }
}

test('Pneumatic carrier leaves the enquiry desk and resets, both offices accessible', () => {
  const { root, floor, ticks, to } = visit('purser')
  const carrier = root.getObjectByName('PneumaticPost'),
    y = carrier.position.y
  root.userData.dispatch()
  for (let i = 0; i < 110; i++) {
    for (const tick of ticks) tick(i / 25, 1 / 25)
    if (i === 10) assert.ok(carrier.position.y > y + 0.17)
    if (i === 45) assert.ok(!carrier.visible)
  }
  assert.ok(carrier.visible)
  assert.equal(carrier.position.y, y)
  assert.equal(floor.seats.length, 2)
  to(-1.072, 1.464)
  to(2.16, 1.464)
  to(2.16, -1.765)
  to(2.154, -1.824)
  to(-1.47, -1.824)
  to(-1.47, -1.559)
  to(-1.47, -1.824)
  to(2.154, -1.824)
  to(2.154, 2.69)
  to(0, 2.69)
  to(0, place('purser').length / 2 - 0.376)
  release(root)
})
