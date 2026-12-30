import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { lightProbes } from '../src/probes.ts'

test('room and live reflections populate all faces from a single filtered studio', (t) => {
  const studio = new T.Scene()
  const capture = t.mock.method(T.PMREMGenerator.prototype, 'fromScene', (scene) => {
    assert.equal(scene, studio)
    const target = new T.WebGLCubeRenderTarget(256, {
      type: T.HalfFloatType,
      colorSpace: T.LinearSRGBColorSpace,
      minFilter: T.LinearMipmapLinearFilter,
      depthBuffer: false,
      generateMipmaps: false,
    })
    target.texture.isPMREMTexture = true
    target.texture.mipmaps = [256, 128, 64, 32, 16, 8].map((width) => ({ width, height: width }))
    return target
  })
  const writes = new Map()
  let current = null,
    face,
    lod
  const renderer = {
    coordinateSystem: T.WebGLCoordinateSystem,
    getRenderTarget: () => current,
    setRenderTarget(target, f, l) {
      current = target
      face = f
      lod = l
    },
    render(mesh) {
      const { texture, viewport } = current
      assert.equal(viewport.z, 256 >> lod)
      assert.equal(viewport.w, 256 >> lod)
      assert.equal(mesh.material.uniforms.face.value, face)
      assert.equal(mesh.material.uniforms.lod.value, lod)
      if (!writes.has(texture)) writes.set(texture, [])
      writes.get(texture).push(lod * 6 + face)
    },
  }
  const probes = lightProbes(renderer, new T.Scene(), studio)
  const { room, live, studio: source } = probes
  assert.equal(capture.mock.callCount(), 1)
  assert.equal(current, null)
  probes.enter(false, false)
  probes.enter(false, true)
  assert.equal(writes.size, 2)
  assert.ok(!writes.has(source))
  assert.notEqual(room, live)
  for (const texture of [room, live]) {
    assert.equal(texture.isPMREMTexture, true)
    assert.equal(texture.type, source.type)
    assert.equal(texture.minFilter, source.minFilter)
    assert.equal(texture.colorSpace, source.colorSpace)
    assert.equal(texture.generateMipmaps, false)
    assert.deepEqual(texture.mipmaps, source.mipmaps)
    assert.deepEqual(
      writes.get(texture),
      Array.from({ length: source.mipmaps.length * 6 }, (_, i) => i),
    )
  }
  // A different environment must still replace every mip. Returning to
  // another room with the same light should reuse that finished result.
  const faceCount = source.mipmaps.length * 6
  probes.update(new T.Vector3(), 'arrival', 0, 0, 0, true, source)
  assert.equal(writes.get(live).length, 2 * faceCount)
  probes.enter(false, false)
  assert.equal(writes.get(live).length, 3 * faceCount)
  probes.enter(false, false)
  assert.equal(writes.get(live).length, 3 * faceCount)
})
