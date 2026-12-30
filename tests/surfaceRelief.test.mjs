import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { ShaderLib } from 'three'
import { universalSurfaces } from '../src/surfaces.ts'

test('shared surface relief preserves all three RGBA layers when reusing scratch buffers', () => {
  universalSurfaces({ getContext: () => ({ blendFuncSeparate() {} }) })
  const map = ShaderLib.standard.uniforms.surfaceRelief.value
  assert.equal(ShaderLib.physical.uniforms.surfaceRelief.value, map)
  const { width, height, depth, data } = map.image
  assert.deepEqual([width, height, depth], [256, 256, 3])
  // Reference bytes from the original independent per-layer generator.
  assert.equal(
    createHash('sha256').update(data).digest('hex'),
    '3744160478b12ccbc5c15f62a4773e61e19c7c7265b0cc4fa1224b22cf4023f8',
  )
})
