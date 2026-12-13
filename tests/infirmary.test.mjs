import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rooms } from '../src/manifest.ts'
import { Craft, materials } from '../src/craft.ts'
import { Floor } from '../src/walk.ts'
import { fit } from '../src/fitout.ts'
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

const hospital = rooms.filter((c) => c.kind === 'hospital')
test('All four D deck hospital rooms are on starboard and individually furnished', () => {
  assert.equal(hospital.length, 4)
  const signatures = new Set()
  for (const c of hospital) {
    assert.equal(c.deck, 4)
    assert.equal(c.side, 1)
    const f = new Floor(c.w - 0.11, 4.488)
    f.region[2] = -4.488
    f.region[3] = 0.29
    const k = new Craft()
    fit(c, k, true, (...a) => f.add(...a))
    signatures.add([...k.bins.values()].reduce((n, b) => n + b.transforms.length, 0))
    const q = { x: 0, z: 0.006 }
    for (const z of [-1.054, -2.235, -3.446, -2.235, -1.054, 0.006]) {
      f.move(q, 0, z - q.z)
      assert.ok(Math.abs(q.z - z) < 0.0001, c.title + ' ' + z)
    }
    for (const b of k.bins.values()) for (const m of b.transforms) assert.ok(m.elements.every(Number.isFinite))
    assert.equal(k.seats.length, c.title === 'Apotheke' ? 1 : 0)
  }
  assert.equal(signatures.size, 4)
})
