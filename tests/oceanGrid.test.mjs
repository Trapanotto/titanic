import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { oceanGrid } from '../src/oceanGrid.ts'

for (const compact of [true, false]) {
  test((compact ? 'mobile' : 'desktop') + ' sea retains the original surface and triangles', (t) => {
    const scale = compact ? 0.5 : 1
    const reference = new T.PlaneGeometry(8200, 8200, 386 * scale, 282 * scale)
    const v = reference.getAttribute('position')
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i) / 4100,
        z = v.getY(i) / 4100
      v.setXY(i, x * (175 + 3925 * x ** 6), z * (98 + 4002 * z ** 6))
    }
    const grid = oceanGrid(compact)
    const normals = grid.getAttribute('normal')
    assert.equal(normals.count, v.count)
    for (let i = 0; i < v.count; i++) {
      assert.ok(normals.getX(i) === 0 && normals.getY(i) === 0 && normals.getZ(i) === 1)
    }
    assert.ok(grid.index.array.every((n, i) => n === reference.index.array[i]))
    assert.equal(grid.index.count, reference.index.count)
    assert.ok(grid.getAttribute('position').array.every((n, i) => n === v.array[i]))
    const bytes = (g) =>
      g.index.array.byteLength + Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, 0)
    assert.ok(bytes(grid) < bytes(reference))
    t.diagnostic(JSON.stringify([bytes(reference), bytes(grid)]))
  })
}
