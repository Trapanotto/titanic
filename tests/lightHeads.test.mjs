import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { lightHead } from '../tools/heads/light.mjs'

function unpack(buffer) {
  const start = 4 + buffer.readUInt32LE(0)
  const { parts } = JSON.parse(buffer.toString('utf8', 4, start))
  return Object.fromEntries(
    Object.entries(parts).map(([key, part]) => {
      const [count, indices] = part.light ?? [part.count, part.indices]
      const data = (at, n) => buffer.subarray(start + at, start + at + n)
      const { p, n, uv, i, t, morph, ...metadata } = part
      return [
        key,
        {
          ...metadata,
          count,
          indices,
          p: data(p, count * 6),
          n: data(n, count * 4),
          uv: data(uv, count * 4),
          i: data(i, indices * 2),
          t: t === undefined ? undefined : data(t, count * 4),
          morph: Object.fromEntries(
            Object.entries(morph ?? {}).map(([name, at]) => [name, data(at, count * 6)]),
          ),
        },
      ]
    }),
  )
}

test('light models preserve every attribute and triangle used on phones', () => {
  const assets = readFileSync('src/assets.ts', 'utf8')
  for (let i = 0; i < 7; i++) {
    const full = readFileSync(`public/heads/head${i}.bin`)
    const light = readFileSync(`public/heads/light${i}.bin`)
    assert.ok(assets.includes(`'heads/light${i}.bin': ${light.length},`))
    assert.ok(light.length < full.length)
    const original = gunzipSync(full)
    const compact = gunzipSync(light)
    assert.deepEqual(compact, lightHead(original))
    assert.deepEqual(unpack(compact), unpack(original))
  }
})
