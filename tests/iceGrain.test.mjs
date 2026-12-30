import assert from 'node:assert/strict'
import test from 'node:test'
import { iceMaterial } from '../src/iceberg.ts'

test('ice detail is only created for a compiled iceberg and shared across variants', (t) => {
  const ByteArray = globalThis.Uint8Array
  let volumes = 0
  t.after(() => {
    globalThis.Uint8Array = ByteArray
  })
  globalThis.Uint8Array = class extends ByteArray {
    constructor(...args) {
      super(...args)
      if (this.byteLength === 48 ** 3 * 4) volumes++
    }
  }
  const ice = iceMaterial()
  assert.equal(volumes, 0)
  const compile = () => {
    const shader = { vertexShader: '', fragmentShader: '', uniforms: {} }
    ice.onBeforeCompile(shader)
    return shader.uniforms.iceGrain.value
  }
  const texture = compile()
  assert.equal(texture.isData3DTexture, true)
  assert.equal(compile(), texture)
  assert.equal(volumes, 1)
})
