import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { finish } from '../src/craft.ts'

test('Ivory panels share one mipmapped relief, without using the gilding channel as transparency', () => {
  const a = finish('3'),
    b = finish('3/5/1'),
    c = finish('3/2/.24')
  assert.equal(finish('3'), a)
  for (const panel of [a, b, c]) {
    assert.equal(panel.transparent, false)
    assert.equal(panel.opacity, 1)
    assert.equal(panel.alphaTest, 0)
    assert.equal(panel.customProgramCacheKey(), a.customProgramCacheKey())
    assert.equal(panel.map.source, a.map.source)
    assert.equal(panel.map, panel.normalMap)
    assert.equal(panel.map.generateMipmaps, true)
    assert.equal(panel.map.minFilter, T.LinearMipmapLinearFilter)
  }
  assert.deepEqual(a.map.repeat.toArray(), [1, 1])
  assert.deepEqual(b.map.repeat.toArray(), [5, 1])
  assert.deepEqual(c.map.repeat.toArray(), [2, 0.24])
  const { data, width, height } = a.map.image
  assert.equal(a.map.wrapS, T.MirroredRepeatWrapping)
  assert.equal(a.map.wrapT, T.RepeatWrapping)
  assert.equal(height, 4 * width)
  assert.ok(width >= 768)
  assert.equal(data.length, width * height * 4)
  let metal = 0
  for (let i = 3; i < data.length; i += 4) if (data[i]) metal++
  assert.ok(metal > width * height * 0.015 && metal < width * height * 0.25)
})
