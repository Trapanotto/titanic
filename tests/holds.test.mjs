import { test } from 'node:test'
import assert from 'node:assert/strict'
import { components } from './clearance.mjs'
import { materials } from '../src/craft.ts'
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

import { rooms } from '../src/manifest.ts'
import { fit } from '../src/fitout.ts'
import { Craft } from '../src/craft.ts'
import { Floor } from '../src/walk.ts'

test('all bunkers, cargo, cold and linen rooms leave their door and central aisle connected', () => {
  const listed = rooms.filter((c) => ['coal', 'cargo', 'cold', 'linen'].includes(c.kind))
  assert.equal(listed.length, 81)
  const variation = new Set()
  for (const c of listed) {
    const depth = c.depth ?? 4.57
    const f = new Floor(c.w - 0.104, depth - 0.059 - 0.0925),
      k = new Craft()
    f.region[2] = -depth + 0.059
    f.region[3] = -0.0925
    fit(c, k, true, (x, z, w, d) => f.add(x, z, w, d))
    assert.equal(components(f).length, 1, c.key)
    for (let z = -0.429; z >= -3.274; z -= 0.15) assert.ok(f.clear(0, z), c.key)
    assert.ok(!f.clear(c.w / 2 - 0.499, -2.79))
    assert.ok(!f.clear(0.499 - c.w / 2, -2.79))
    if (c.kind === 'coal') {
      const loose = [...k.bins.values()].filter((b) => /Dodecahedron|Icosahedron/.test(b.geometry.type))
      assert.equal(loose.length, 16)
      assert.ok(loose.reduce((n, b) => n + b.transforms.length, 0) > 600)
    }
    variation.add([...k.bins.values()].reduce((n, b) => n + b.transforms.length, 0))
  }
  assert.ok(variation.size >= 14)
})
