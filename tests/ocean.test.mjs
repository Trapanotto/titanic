import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { oceanY, atmosphere } from '../src/atlantic.ts'
import { dayglass } from '../src/craft.ts'
import { Swim } from '../src/swim.ts'

test('Raised bow wave and open swell stay continuous when replayed', () => {
  const sample = (x, z) => Array.from({ length: 901 }, (_, i) => oceanY(x, z, i / 30))
  for (const sign of [-1, 1]) {
    const bow = sample(127.83, sign * (6.7 * 0.361 + 0.428))
    const outside = sample(127.83, sign * 26)
    const mean = (a) => a.reduce((x, y) => x + y) / a.length
    assert.ok(mean(bow) - mean(outside) > 0.59)
    assert.ok(bow.every((h, i) => Number.isFinite(h) && (!i || Math.abs(bow[i - 1] - h) < 0.061)))
    assert.deepEqual(bow, sample(127.83, sign * (6.7 * 0.361 + 0.428)))
  }
})

test('Sea, spray and cabin windows return to daylight after twilight and a film seek', () => {
  const scene = new T.Scene(),
    ocean = atmosphere(scene, new T.Texture())
  const { sea } = ocean
  const spray = sea.getObjectByName('Bow spray')
  assert.equal(spray.material.uniforms.wake, sea.material.uniforms.wake)
  ocean.update(4, true, 0, null, true)
  assert.equal(dayglass.uniforms.twilight.value, 1)
  ocean.update(51, true, 0, { bow: [1, 2, 3, 4], stern: [0, 0, 0, 0] })
  assert.equal(sea.material.uniforms.flood.value, 1)
  ocean.update(10, false, 0)
  for (const name of ['twilight', 'night', 'flood']) assert.equal(sea.material.uniforms[name].value, 0)
  assert.equal(spray.material.uniforms.time.value, 10)
  assert.equal(dayglass.uniforms.twilight.value, 0)
})

test('Swimmer follows day and night wave elevations on either side', () => {
  for (const night of [true, false])
    for (const side of [1, -1]) {
      const p = { x: 13, z: side * 13.5, yaw: 0, pitch: 0 }
      const swimmer = new Swim(p, 17)
      for (let j = 0; j < 500; j++) {
        const t = j / 60
        swimmer.update(p, 1 / 60, t, 0, 0, night, { tone() {} })
        if (j > 360) {
          const gap = swimmer.height - oceanY(p.x, p.z, t) * (night ? 0.19 : 1)
          assert.ok(gap > 0.37 && gap < 0.51)
        }
      }
    }
})

test('indoor starts keep window reflections but wait for the exterior to build the sea once', () => {
  const ocean = atmosphere(new T.Scene(), new T.Texture(), true)
  const { sea } = ocean
  assert.equal(sea.visible, false)
  assert.equal(sea.geometry.index, null)
  assert.equal(sea.children.length, 0)
  const normals = sea.material.uniforms.normalSampler.value
  assert.ok(normals.isTexture)
  // Reference slope, contact foam and wake samples across the repeating tile.
  const { data, width } = normals.image
  for (const [x, y, ...channels] of [
    [0, 0, 119, 132, 223, 85],
    [255, 0, 129, 134, 220, 69],
    [0, 255, 121, 138, 226, 99],
    [255, 255, 130, 140, 221, 78],
    [131, 99, 141, 112, 220, 60],
    [91, 208, 138, 104, 245, 192],
  ]) {
    const offset = (y * width + x) * 4
    assert.deepEqual([...data.subarray(offset, offset + 4)], channels)
  }
  ocean.update(9, false, 0)
  ocean.prepareSea()
  const grid = sea.geometry
  assert.ok(grid.index.count > 0)
  const spray = sea.getObjectByName('Bow spray')
  assert.equal(spray.material.uniforms.time.value, 9)
  ocean.prepareSea()
  assert.equal(sea.geometry, grid)
  assert.equal(sea.children.length, 1)
  assert.equal(sea.material.uniforms.normalSampler.value, normals)
})
