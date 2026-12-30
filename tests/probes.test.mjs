import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { lightProbes } from '../src/probes.ts'

function setup(t, compact = false) {
  const studio = new T.Scene()
  const captures = []
  const capture = t.mock.method(T.PMREMGenerator.prototype, 'fromScene', (scene) => {
    if (scene === studio) captures.push('studio')
    else {
      const { night, twilight } = scene.children[0].material.uniforms
      captures.push([night.value, twilight.value])
    }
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
  const scene = new T.Scene()
  const probes = lightProbes(renderer, scene, studio, compact)
  scene.environment = probes.live
  return { scene, probes, capture, captures, writes, current, studio }
}

test('room and live reflections populate all faces from a single filtered studio', (t) => {
  const { scene, probes, capture, writes, current, studio } = setup(t)
  const { room, studio: source } = probes
  assert.equal(capture.mock.callCount(), 1)
  assert.equal(capture.mock.calls[0].arguments[0], studio)
  assert.equal(current, null)
  probes.enter(false, false)
  probes.enter(false, true)
  assert.equal(writes.size, 1)
  assert.equal(probes.live, room)
  probes.update(new T.Vector3(), 'arrival', 0, 0, 0, true, source)
  const live = probes.live
  assert.equal(scene.environment, live)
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
  probes.enter(false, false)
  assert.equal(writes.get(live).length, 2 * faceCount)
  probes.enter(false, false)
  assert.equal(writes.get(live).length, 2 * faceCount)
  assert.equal(writes.get(room).length, faceCount)
})

test('limited devices filter each sky once on first use by a doorway or deck', (t) => {
  const { probes, captures } = setup(t)
  probes.paint(new T.Texture(), new T.Vector3(1, 0, 0), true)
  probes.enter(false, false)
  assert.deepEqual(captures, ['studio'])
  probes.enter(true, true, true)
  const dusk = probes.sky(true, true)
  assert.equal(captures.length, 2)
  assert.equal(captures[1][0], 1)
  assert.ok(captures[1][1] > 0)
  const day = probes.sky(false)
  probes.enter(true, false)
  const night = probes.sky(true)
  assert.equal(new Set([day, dusk, night]).size, 3)
  assert.equal(probes.sky(true, true), dusk)
  assert.deepEqual(captures.slice(2), [
    [0, 0],
    [1, 0],
  ])
})

test('eager sky preparation still warms all three environments', (t) => {
  const { probes, captures } = setup(t)
  probes.paint(new T.Texture(), new T.Vector3(1, 0, 0))
  assert.equal(captures.length, 4)
  probes.enter(true, false)
  probes.sky(true, true)
  probes.sky(true)
  assert.equal(captures.length, 4)
})

test('compact lighting releases scratch cubes and reuses the filtered result', (t) => {
  const dispose = t.mock.method(T.PMREMGenerator.prototype, 'dispose')
  const { probes, captures } = setup(t, true)
  assert.equal(dispose.mock.callCount(), 1)
  probes.paint(new T.Texture(), new T.Vector3(1, 0, 0), true)
  probes.enter(true, false)
  const day = probes.sky(false)
  probes.enter(false, false)
  probes.enter(true, false)
  assert.equal(probes.sky(false), day)
  assert.equal(dispose.mock.callCount(), 2)
  assert.deepEqual(captures, ['studio', [0, 0]])
})
