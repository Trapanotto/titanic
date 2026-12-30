import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferGeometry } from 'three'
import { likenesses } from '../src/likeness.ts'

for (const family of ['head', 'light']) {
  test(family + ' retains only the normal, strand and index bytes it uses from each source', async (t) => {
    const geometries = []
    const setIndex = BufferGeometry.prototype.setIndex
    t.mock.method(BufferGeometry.prototype, 'setIndex', function (index) {
      geometries.push(this)
      return setIndex.call(this, index)
    })
    t.mock.method(globalThis, 'fetch', async (path) => new Response(readFileSync('public/' + path)))
    globalThis.createImageBitmap = async () => ({ width: 1, height: 1 })
    t.after(() => {
      delete globalThis.createImageBitmap
    })
    await likenesses(family === 'light')
    const expected = []
    for (let i = 0; i < 7; i++) {
      const raw = gunzipSync(readFileSync('public/heads/' + family + i + '.bin'))
      const from = raw.readUInt32LE(0) + 4
      const { parts } = JSON.parse(raw.toString('utf8', 4, from))
      for (const part of Object.values(parts)) {
        const bytes = (offset, n) => raw.subarray(from + offset, from + offset + n)
        expected.push(bytes(part.n, part.count * 4), bytes(part.i, part.indices * 2))
        if (part.t !== undefined) expected.push(bytes(part.t, part.count * 4))
      }
    }
    const views = geometries.flatMap((g) =>
      [g.index, g.attributes.normal, g.attributes.strand].filter(Boolean).map((a) => a.array),
    )
    const actual = views.map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)).sort(Buffer.compare)
    expected.sort(Buffer.compare)
    assert.equal(actual.length, expected.length)
    assert.ok(actual.every((bytes, i) => bytes.equals(expected[i])))
    const buffers = new Set(views.map((a) => a.buffer))
    const retained = [...buffers].reduce((sum, b) => sum + b.byteLength, 0)
    const used = views.reduce((sum, a) => sum + a.byteLength, 0)
    t.diagnostic(JSON.stringify({ family, retained, used }))
    assert.equal(retained, used)
  })
}
