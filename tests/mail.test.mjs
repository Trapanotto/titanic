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

for (const id of ['mail', 'store'])
  test(id + ' routes, stairs, gates and working clearances', () => {
    const root = new Group(),
      ticks = [],
      p = place(id),
      f = interior(root, p, ticks)
    assert.equal(components(f).length, 1)
    const q = { ...f.spawn }
    const go = (x, z) => {
      f.move(q, x - q.x, z - q.z)
      assert.ok(Math.hypot(q.x - x, q.z - z) < 1e-6, JSON.stringify({ x, z, q }))
    }
    if (id === 'mail') {
      for (const s of [-1, 1]) {
        go(0, -0.359)
        go(1.528 * s, -0.359)
        go(1.528 * s, -2.437)
        assert.equal(f.height(q.x, q.z), 0)
        go(1.528 * s, -0.359)
        go(0, -0.359)
      }
      go(0, -11.69)
      assert.equal(f.height(q.x, q.z), -p.height)
      go(0, f.spawn.z)
      assert.equal(f.height(q.x, q.z), 0)
    } else {
      for (const z of [p.length / 3, 0, -p.length / 3]) {
        go(0, z)
        for (const s of [-1, 1]) {
          go(3.62 * s, z)
          go(0, z)
        }
      }
      go(0, f.spawn.z)
    }
    const who = root.children.filter((v) => v.userData.role)
    assert.equal(who.length, 3)
    for (let j = 0; j < 320; j++) {
      for (const t of ticks) t(j * 0.05, 0.05)
      for (const m of who) {
        const { x, y, z } = m.position
        assert.ok(f.clear(x, z))
        assert.equal(f.height(x, z), y)
      }
    }
    release(root)
  })
