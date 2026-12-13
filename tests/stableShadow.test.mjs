import test from 'node:test'
import assert from 'node:assert/strict'
import { DirectionalLight, ShaderChunk, Vector3 } from 'three'
import { cabinLamps, deckSun, saveSun, shadowSpan, snapShadow, stablePCF } from '../src/stableShadow.ts'

test('connected rooms share a light loop and keep the shadow sampler fallback', () => {
  const original = ShaderChunk.lights_fragment_begin
  try {
    cabinLamps()
    const compiled = ShaderChunk.lights_fragment_begin
    assert.match(compiled, /NUM_POINT_LIGHT_SHADOWS == 0 && NUM_POINT_LIGHTS > 3/)
    assert.match(compiled, /getPointShadow\( pointShadowMap/)
    assert.match(compiled, /pointLights\[lampIndex\]/)
    cabinLamps()
    assert.equal(ShaderChunk.lights_fragment_begin, compiled)
  } finally {
    ShaderChunk.lights_fragment_begin = original
  }
})

test('A window or doorway render restores the original shadow camera and illumination', () => {
  const sun = new DirectionalLight()
  shadowSpan(sun, 12)
  deckSun(sun, new Vector3(13, 22, -8), false, 0.15, true)
  const state = () => [
    ...sun.position.toArray(),
    ...sun.target.position.toArray(),
    ...sun.color.toArray(),
    sun.intensity,
    sun.castShadow,
    sun.shadow.normalBias,
    sun.shadow.bias,
    ...sun.shadow.camera.projectionMatrix.toArray(),
  ]
  const original = state()
  const restore = saveSun(sun)
  shadowSpan(sun, 32)
  deckSun(sun, new Vector3(-8, 8, 2), true, 0, false)
  assert.notDeepEqual(state(), original)
  restore()
  assert.deepEqual(state(), original)
})

test('Moving along a deck changes the light-space position of a fixed rivet by whole texels only', () => {
  const light = new DirectionalLight()
  const direction = new Vector3(84, 34, 48).normalize()
  const resolution = 2048
  const shadow = light.shadow
  const camera = shadow.camera
  Object.assign(camera, { left: -32, right: 32, bottom: -32, top: 32, far: 226, near: 0.4 })
  camera.updateProjectionMatrix()
  const rivet = new Vector3(-6.23, 20.1, 7.16)
  let start
  for (let i = 0; i <= 700; i++) {
    const aim = new Vector3(-17 + i * 0.025, 10, 8.3 + 1.3 * Math.sin(0.02 * i))
    light.target.position.copy(snapShadow(aim, direction, 32, resolution))
    light.position.copy(light.target.position).addScaledVector(direction, 100)
    light.updateMatrixWorld()
    light.target.updateMatrixWorld()
    shadow.updateMatrices(light)
    const uv = rivet.clone().applyMatrix4(shadow.matrix).multiplyScalar(resolution)
    start ??= uv.clone()
    const delta = uv.sub(start)
    for (const d of [delta.x, delta.y]) assert.ok(Math.abs(d - Math.round(d)) < 1e-7)
  }
})

test('The directional PCF sampling pattern is independent of the screen pixel and installed once', () => {
  stablePCF()
  const source = ShaderChunk.shadowmap_pars_fragment
  assert.ok(source.includes('vec2(.62,.62) * radius'))
  assert.ok(!source.includes('vogelDiskSample( 0, 5, phi )'))
  stablePCF()
  assert.equal(ShaderChunk.shadowmap_pars_fragment, source)
})
