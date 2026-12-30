import assert from 'node:assert/strict'
import test from 'node:test'
import source from '../src/landmarks.json' with { type: 'json' }
import { packPortraits, portraitData } from '../src/portraitData.ts'

test('portrait offsets restore every measured coordinate and preserve face winding', () => {
  const packed = JSON.parse(JSON.stringify(packPortraits(source)))
  const decoded = portraitData(packed)
  assert.deepEqual(decoded, portraitData(source))
  assert.deepEqual(decoded.v, source.v.flat())
  assert.deepEqual(decoded.f, source.f.flat())
  assert.deepEqual(decoded.rings, source.rings)
  for (const [face, points] of source.uv.entries()) {
    assert.deepEqual(decoded.uv[face], points.flat())
  }
})
