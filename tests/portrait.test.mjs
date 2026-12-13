import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { portrait } from '../src/portrait.ts'
import { cast } from '../src/cast.ts'
import { materials } from '../src/craft.ts'
import { expression } from '../src/expression.ts'

globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement: () => ({
    getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
  }),
}
await materials()

test('Lip contact, jaw excursion and blinking survive smiling and a lateral gaze for every identity', () => {
  for (const [id] of cast.entries()) {
    const root = new Group()
    portrait(root, id)
    const skin = root.children[0]
    const p = (index) => skin.getVertexPosition(index, new Vector3())
    const m = skin.morphTargetInfluences
    const neutral = p(13).y - p(14).y
    assert.ok(neutral > 0 && neutral < 0.0006)
    m[5] = 1
    assert.ok(p(13).y - p(14).y > 0.0065)
    m[5] = 0
    m[0] = 1
    m[1] = 0.8
    m[2] = 0.39
    m[3] = -0.41
    m[4] = 0.58
    for (const [a, b] of [
      [159, 145],
      [386, 374],
      [246, 7],
      [173, 155],
      [398, 382],
      [466, 249],
    ]) {
      assert.ok(p(a).distanceTo(p(b)) < 0.000001, 'lid ' + a + ' on portrait ' + id)
    }
    let triangles = 0
    root.traverse((mesh) => {
      if (!mesh.isMesh) return
      triangles +=
        ((mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) * (mesh.count ?? 1)) / 3
    })
    assert.ok(triangles < 40000, 'near head ' + id + ' uses ' + triangles + ' triangles')
  }
})

test('Eyelines diverge for variants of one original portrait and steadiness increases with attention', () => {
  const sample = (identity, focus) => {
    const morphTargetInfluences = Array(6).fill(0)
    const move = expression({ morphTargetInfluences }, 1, identity)
    return Array.from({ length: 300 }, (_, i) => {
      move(i / 60, 0, 0, focus)
      return morphTargetInfluences[3]
    })
  }
  const first = sample(1, 0)
  const other = sample(10, 0)
  const watching = sample(1, 1)
  assert.ok(first.some((x, i) => Math.abs(x - other[i]) > 0.26))
  assert.ok(Math.max(...first) > 0.18)
  assert.ok(watching.every((x) => Math.abs(x) < 0.051))
})
