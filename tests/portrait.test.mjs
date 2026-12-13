import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Raycaster, Vector3 } from 'three'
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

test('Hair roots meet each individual skull and the crown clears the skin', () => {
  for (const [id] of cast.entries()) {
    const head = new Group()
    portrait(head, id)
    const [skin, parts] = head.children
    const { position, hairline } = parts.children[0].geometry.attributes
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(hairline.array.every(Number.isFinite))
    const pitch = 137
    for (let j = 0; j < pitch - 1; j += 8) {
      // Measure independently with Three's triangle intersections.
      for (const row of [0, 4]) {
        const i = row * pitch + j
        const start = new Vector3(0, position.getY(i), -0.005)
        const offset = new Vector3().fromBufferAttribute(position, i).sub(start)
        const length = offset.length()
        const hit = new Raycaster(start, offset.normalize()).intersectObject(skin, false).at(-1)
        if (row === 0) {
          assert.ok(hit && Math.abs(length - hit.distance) < 0.0004, 'root at ' + j + ' on portrait ' + id)
          assert.ok(hairline.getX(i) > 0 && hairline.getY(i) > 0)
        } else if (hit) {
          assert.ok(length > hit.distance + 0.0005, 'hair clearance at ' + j + ' on portrait ' + id)
        }
      }
    }
    const duplicate = new Group()
    portrait(duplicate, id)
    assert.equal(duplicate.children[0].geometry, skin.geometry)
    assert.equal(duplicate.children[1].children[0].geometry, parts.children[0].geometry)
  }
})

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

test('The two curved eye patches close with the lids and all facial fibres move with their anchors', () => {
  for (const [id, member] of cast.entries()) {
    const root = new Group()
    portrait(root, id)
    const skin = root.children[0]
    const { position, socket, secondary } = skin.geometry.attributes
    const [closed, smile, raised] = skin.geometry.morphAttributes.position
    for (const shape of skin.geometry.morphAttributes.position) {
      assert.equal(shape.count, position.count)
      assert.ok(shape.array.every(Number.isFinite))
    }
    let lashes = 0,
      brow = 0,
      whiskers = 0
    const domes = new Set()
    for (let i = 0; i < position.count; i++) {
      if (secondary.getZ(i) !== -1) continue
      if (socket.getZ(i) === 1) {
        if (secondary.getX(i) !== 0.5) continue
        const a = position.getX(i) < 0 ? 159 : 386
        const b = a === 159 ? 145 : 374
        const v = secondary.getY(i)
        const chord = position.getZ(a) * (1 - v) + position.getZ(b) * v
        if (position.getZ(i) - chord > 0.001) domes.add(a)
        assert.ok(Math.abs(closed.getZ(i) - closed.getZ(a)) < 1e-6)
        assert.ok(Math.abs(closed.getY(i) - closed.getY(a)) < 1e-6)
      } else {
        if (closed.getY(i) - position.getY(i) < -0.003) lashes++
        if (raised.getY(i) - position.getY(i) > 0.001) brow++
        if (position.getY(i) < 0.09 && smile.getY(i) - position.getY(i) > 0.002) whiskers++
      }
    }
    assert.equal(domes.size, 2)
    assert.ok(lashes > 50 && brow > 50)
    assert.equal(whiskers > 0, Boolean(member.whiskers))
    const distant = new Group()
    portrait(distant, id, true)
    const low = distant.children[0].geometry
    assert.ok(low.attributes.position.count < 750)
    assert.ok(low.attributes.socket.array.every(Number.isFinite))
  }
})
