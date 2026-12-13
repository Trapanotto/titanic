import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Craft, materials } from '../src/craft.ts'
import { rooms } from '../src/manifest.ts'
import { fit, roomLining } from '../src/fitout.ts'
import { pillow } from '../src/cabinLinen.ts'
import { lightSource } from '../src/insidePane.ts'

globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }),
}
await materials()

test('plain cabin lining and continuous pillow seams', () => {
  for (const kind of ['class2', 'class3']) assert.equal(typeof roomLining(kind), 'number')
  const { position, uv } = pillow.attributes
  let start = 0
  for (let i = 0; i < uv.count; i++) {
    if (uv.getX(i) === 0) start = i
    if (uv.getX(i) === 1)
      assert.ok(
        new T.Vector3()
          .fromBufferAttribute(position, start)
          .distanceTo(new T.Vector3().fromBufferAttribute(position, i)) < 1e-6,
      )
  }
})

function model(c) {
  const k = new Craft()
  fit(c, k, true, () => {})
  return k
}
test('wall cistern, towels and mirror respect the sidelight in every third-class compartment', () => {
  const cabins = rooms.filter((c) => c.kind === 'class3' && !c.area && !c.target)
  assert.ok(cabins.length > 300)
  const styles = new Set()
  for (const c of cabins) {
    const k = model(c)
    assert.equal(k.panes.length, 1)
    const pane = k.panes[0]
    const open = !!lightSource(c)
    styles.add(open)
    if (open) assert.ok(Math.abs(pane.x) - pane.w / 2 > 0.36)
    const bins = [...k.bins.values()].filter((b) => b.geometry.name.startsWith('Cabin / wall-basin'))
    assert.ok(bins.length <= 5 && bins.length > 1)
    for (const { geometry: g, transforms } of bins) {
      g.computeBoundingBox()
      const box = g.boundingBox.clone().applyMatrix4(transforms[0])
      assert.ok(Math.max(Math.abs(box.min.x), Math.abs(box.max.x)) < c.w / 2 - 0.065)
      assert.ok(box.min.z >= -4.51 && box.max.z < -4.02)
    }
  }
  assert.equal(styles.size, 2)
})

test('finished lamp housings use shared batches and all fitted kits remain finite', () => {
  const used = new Set(),
    lamps = new Set()
  for (const c of rooms.filter((c) => !c.target && !c.area)) {
    const k = model(c)
    let lamp = false
    for (const { geometry: g } of k.bins.values()) {
      if (g.name.startsWith('Cabin / lamp-')) {
        lamps.add(g)
        lamp = true
      }
      if (!/^(Cabin|Linen) \/ /.test(g.name) || used.has(g)) continue
      used.add(g)
      const box = new T.Box3().setFromBufferAttribute(g.attributes.position)
      assert.ok(Number.isFinite(box.max.length()) && Number.isFinite(box.min.length()), g.name)
      assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
      assert.ok(g.attributes.normal.array.every(Number.isFinite))
    }
    assert.ok(lamp, c.key)
  }
  assert.equal(lamps.size, 4)
})
