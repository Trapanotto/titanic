import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Craft } from '../src/craft.ts'
import { rooms } from '../src/manifest.ts'
import { deskOffset, roomSide } from '../src/fitout.ts'
import { officerDetails } from '../src/officerCabins.ts'

test('officer belongings rest on their furniture and share the print atlas', () => {
  const ctx = new Proxy({}, { get: () => () => {} })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const printed = new Set()
  const cabins = rooms.filter((c) => c.deck === 0 && c.kind === 'officers')
  assert.equal(cabins.length, 8)
  for (const c of cabins) {
    const k = new Craft(),
      s = roomSide(c),
      w = c.w / 2 - 0.065
    officerDetails(k, c, s)
    assert.equal(k.bins.size, 3, c.title)
    const surfaces = [
      [deskOffset(c), 0.821, -4.03, 1.71, 0.738],
      [-s * (w - 0.293), 2.0765, -0.703, 0.593, 0.924],
      [s * (w - 0.53), 0.7145, -1.596, 0.933, 0.464],
    ]
    const bottom = [Infinity, Infinity, Infinity]
    const p = new T.Vector3()
    for (const { geometry, material, transforms } of k.bins.values()) {
      if (material.map) printed.add(material.map)
      const positions = geometry.attributes.position
      for (const m of transforms)
        for (let j = 0; j < positions.count; j++) {
          p.fromBufferAttribute(positions, j).applyMatrix4(m)
          const i = p.z < -3 ? 0 : p.y > 2 ? 1 : 2
          const [x, y, z, width, depth] = surfaces[i]
          assert.ok(Math.abs(p.x - x) < width / 2 && Math.abs(p.z - z) < depth / 2, c.title)
          bottom[i] = Math.min(bottom[i], p.y - y)
        }
    }
    assert.ok(
      bottom.every((h) => Math.abs(h) < 0.0001),
      c.title,
    )
  }
  assert.equal(printed.size, 1)
})
