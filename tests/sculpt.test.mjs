import assert from 'node:assert/strict'
import test from 'node:test'
import { casting } from '../src/sculpt.ts'

const make = (field, n) => casting(field, [0, 0, 0], [n, n, n], 1, [0, 0, 0], [1, 1, 1])

test('surface nets join all three axes in both directions without overwriting distances', () => {
  for (const sign of [1, -1]) {
    // A single sample on the other side of the surface creates exactly
    // eight vertices, one in each surrounding cell, and six quads.
    const { position, index, normal, color } = make(
      (x, y, z) => sign * (Math.hypot(x - 2, y - 2, z - 2) - 0.5),
      4,
    )
    assert.ok(index instanceof Uint16Array)
    assert.equal(position.length, 24)
    assert.equal(normal.length, position.length)
    assert.equal(color.length, position.length)
    assert.equal(index.length, 36)
    const faces = new Set()
    for (let i = 0; i < index.length; i += 6) {
      const [a, b, c, d, e, f] = index.slice(i, i + 6)
      assert.equal(a, d)
      assert.ok(b === f || c === e)
      const vertices = [...new Set([a, b, c, d, e, f])].sort()
      assert.equal(vertices.length, 4)
      faces.add(vertices.join(''))
      const delta = (j, k) => position[3 * j + k] - position[3 * a + k]
      const cross = [0, 1, 2].map((k) => {
        const u = (k + 1) % 3,
          v = (k + 2) % 3
        return delta(b, u) * delta(c, v) - delta(b, v) * delta(c, u)
      })
      assert.ok(cross.reduce((sum, n, k) => sum + n * normal[3 * a + k], 0) > 0)
    }
    assert.deepEqual(faces, new Set(['0123', '4567', '0145', '2367', '0246', '1357']))
  }
})

test('dense surfaces use 32-bit indices without truncation', () => {
  const n = 44
  const { position, index } = make((x) => Math.cos(Math.PI * x), n)
  assert.equal(position.length, 3 * n ** 3)
  assert.ok(index instanceof Uint32Array)
  assert.equal(
    index.reduce((largest, i) => Math.max(largest, i), 0),
    n ** 3 - 1,
  )
})
