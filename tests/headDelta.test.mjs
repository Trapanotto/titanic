import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { transformHead } from '../src/headDelta.ts'
import { packHead } from '../tools/heads/delta.mjs'

for (const family of ['light', 'head']) {
  test(family + ' geometry decodes byte for byte with fewer bytes transferred', () => {
    for (let i = 0; i < 7; i++) {
      const name = family + i + '.bin'
      const source = readFileSync('public/heads/' + name)
      const packed = packHead(source)
      assert.ok(packed.length < source.length, name)
      const raw = gunzipSync(packed)
      const from = raw.readUInt32LE(0) + 4
      const { parts } = JSON.parse(raw.toString('utf8', 4, from))
      const file = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
      transformHead(file, from, parts, false)
      assert.ok(gunzipSync(source).equals(Buffer.from(file)), name)
    }
  })
}
