import assert from 'node:assert/strict'
import test from 'node:test'
import { MeshStandardMaterial, ShaderLib, LinearMipmapLinearFilter } from 'three'
import { surface } from '../src/surface.ts'

test('Joinery, deck boards and carpet share a filtered detail map and one shader', () => {
  const sample = (tile) => {
    const mat = new MeshStandardMaterial()
    surface(mat, tile)
    const shader = {
      uniforms: {},
      fragmentShader: ShaderLib.standard.fragmentShader,
      vertexShader: ShaderLib.standard.vertexShader,
    }
    mat.onBeforeCompile(shader)
    assert.match(shader.fragmentShader, /perturbNormalArb\(-vViewPosition/)
    assert.match(shader.fragmentShader, /texture2D\(finishDetail/)
    return {
      key: mat.customProgramCacheKey(),
      roughness: mat.roughness,
      map: shader.uniforms.finishDetail.value,
      profile: shader.uniforms.grainProfile.value,
    }
  }
  const wood = sample(1),
    deck = sample(10),
    carpet = sample(8)
  assert.equal(deck.map, wood.map)
  assert.equal(carpet.map, wood.map)
  assert.equal(wood.map.minFilter, LinearMipmapLinearFilter)
  assert.equal(wood.map.generateMipmaps, true)
  assert.equal(wood.key, carpet.key)
  assert.ok(wood.roughness < deck.roughness && deck.roughness < carpet.roughness)
  assert.ok(carpet.profile.w > 0 && wood.profile.z > 0)
})
