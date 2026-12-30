import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { shapeIce } from '../src/iceShape.ts'

test('reusing the ice field preserves the original triangles and their winding', () => {
  const { index, position, normal, hollow } = shapeIce(1.4)
  assert.ok(index instanceof Uint16Array)
  assert.equal(position.length, 3 * hollow.length)
  assert.equal(normal.length, position.length)
  assert.ok(index.every((i) => i < hollow.length))
  // Compare in the original 32-bit representation of the two-pass mesh.
  assert.equal(
    createHash('sha256').update(new Uint32Array(index)).digest('hex'),
    'fe754af3ff3c2d834bab63c97b1bbe6ba95924cdc2b084dacd01b943551d50dd',
  )
})
