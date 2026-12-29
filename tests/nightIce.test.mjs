import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { morningIce } from '../src/nightIce.ts'

test('The ice field appears only at dawn and reuses its geometry through playback', () => {
  const scene = new Scene()
  const update = morningIce(scene)
  assert.equal(scene.children.length, 1)
  const [field] = scene.children
  const geometry = field.geometry
  assert.equal(field.visible, false)
  for (const [light, time] of [
    [0, 0],
    [0.45, 15],
    [1, 34],
  ]) {
    update(light, time)
    assert.equal(field.visible, true)
    assert.equal(field.geometry, geometry)
    assert.equal(field.material.uniforms.daylight.value, light)
    assert.equal(field.material.uniforms.elapsed.value, time)
  }
  update(-1, 0)
  assert.equal(field.visible, false)
})

test('Ice facets have valid motion attributes and clear both lifeboats', () => {
  const scene = new Scene()
  morningIce(scene)
  const { position, centre, normal } = scene.children[0].geometry.attributes
  assert.ok(position.count > 0)
  for (const attribute of [position, centre, normal]) {
    assert.equal(attribute.count, position.count)
    assert.ok(attribute.array.every(Number.isFinite))
  }
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    // Leave clearance for the hull and the horizontal drift of each floe.
    assert.ok(Math.hypot(x, z) > 5)
    assert.ok(Math.hypot(x - 10, z + 19) > 5)
  }
})
