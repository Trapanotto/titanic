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

import { morsePulses } from '../src/wirelessSet.ts'
test('MGY reproduces two long, two long and a short, then long-short-long-long', () => {
  const pulses = morsePulses('mGy')
  assert.deepEqual(
    pulses.map(([a, b]) => Math.round((b - a) * 1000)),
    [204, 204, 204, 204, 68, 204, 68, 204, 204],
  )
  assert.equal(Math.round((pulses[2][0] - pulses[1][1]) * 1000), 204)
  assert.deepEqual(morsePulses(''), [])
})
test('Silent room and operators bunks have an unobstructed return to the key and passage', () => {
  const { root, floor, ticks, to } = visit('wireless')
  assert.equal(root.children.filter((o) => o.userData.lookingGlass).length, 1)
  assert.ok(root.getObjectByName('MarconiKey'))
  root.userData.morse('MGY')
  for (const tick of ticks) tick(0, 0)
  to(0, 0.644)
  to(-1.875, 0.644)
  to(-2.429, 0.644)
  to(0, 0.644)
  to(2.019, 0.644)
  to(2.019, 0.378)
  to(2.266, -0.425)
  to(2.266, 0.644)
  to(0, 0.644)
  to(floor.spawn.x, floor.spawn.z)
  to(0, place('wireless').length / 2 - 0.376)
  release(root)
})
