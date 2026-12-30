import test from 'node:test'
import assert from 'node:assert/strict'
import { carvePanel } from '../src/carving.ts'

test('in-place panelling preserves every pixel including the shadow border and final row', (t) => {
  const FloatArray = globalThis.Float32Array
  t.after(() => {
    globalThis.Float32Array = FloatArray
  })
  let shared,
    separate = false
  // Run the same carving with an independent height field as a reference.
  globalThis.Float32Array = class extends FloatArray {
    constructor(...args) {
      if (args[0] instanceof ArrayBuffer) {
        shared = args[0]
        if (separate) args[0] = new ArrayBuffer(shared.byteLength)
      }
      super(...args)
    }
  }
  const { pixels, width, height } = carvePanel(1)
  assert.equal(pixels.buffer, shared)
  assert.equal(pixels.byteLength, width * height * 4)
  separate = true
  const expected = carvePanel(1).pixels
  assert.ok(Buffer.from(pixels.buffer).equals(expected))
})
