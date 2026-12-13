import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { dress } from '../src/tailoring.ts'

function place(coat, identity) {
  const root = new T.Group()
  root.position.set(9.2, 1.7, -28.5)
  root.rotation.y = 0.63
  const actor = dress(root, coat, false, identity)
  root.updateMatrixWorld(true)
  return { root, ...actor }
}
const point = (mesh, index) => mesh.getVertexPosition(index, new T.Vector3()).applyMatrix4(mesh.matrixWorld)

test('work trousers meet along the fly while the pelvis turns and the legs swing', () => {
  for (const identity of [4, 18]) {
    const { root, base, joints } = place(4, identity)
    const pair = root.children.filter((m) => m.name === 'Work trousers')
    assert.equal(pair.length, 2)
    for (const q of [-0.5, 0, 0.5]) {
      base.rotation.set(0.12, 0.42 * q, 0.022)
      base.scale.set(1.06, 1, 1.04)
      for (const { s, leg, knee } of joints) {
        leg.rotation.x = s * q
        knee.rotation.x = 0.44 + 0.7 * s * q
      }
      root.updateMatrixWorld(true)
      // Six rings above the fork are sewn to the same hip bone.
      for (let i = 0; i < 6; i++) {
        const a = point(pair[0], 45 * i),
          b = point(pair[1], 45 * i)
        assert.ok(a.distanceTo(b) < 1e-5)
      }
      for (const mesh of pair) {
        const w = mesh.geometry.attributes.skinWeight
        for (let i = 0; i < w.count; i++) {
          const t = [w.getX(i), w.getY(i), w.getZ(i)]
          assert.ok(t.every((v) => v >= 0 && v <= 1))
          assert.ok(Math.abs(t.reduce((a, b) => a + b, 0) - 1) < 1e-5)
        }
      }
    }
  }
})

test('a twisting jacket carries the waistband while each trouser leg follows its own stride', () => {
  for (const coat of [0, 2, 3, 5]) {
    const { root, base, joints } = place(coat, coat === 5 ? 6 : coat)
    for (const { leg, s } of joints) {
      const panel = leg.children.find((o) => o.isSkinnedMesh)
      const waist = base.worldToLocal(point(panel, 0))
      const cuff = leg.worldToLocal(point(panel, 8 * 25))
      base.rotation.set(0.09, 0.14 * s, 0.024)
      base.position.x = 0.03
      leg.position.x += 0.03
      leg.rotation.x = -0.58 * s
      root.updateMatrixWorld(true)
      assert.ok(waist.distanceTo(base.worldToLocal(point(panel, 0))) < 1e-5)
      assert.ok(cuff.distanceTo(leg.worldToLocal(point(panel, 8 * 25))) < 1e-5)
    }
  }
})

test('collar and nape track different bones while the head turns', () => {
  for (const [c, i] of [
    [1, 12],
    [5, 6],
    [4, 4],
    [4, 18],
  ]) {
    const { root, head, base } = place(c, i)
    const neck = base.children.find((o) => o.isSkinnedMesh)
    const lower = point(neck, 0),
      upper = point(neck, 9 * 41 + 20)
    head.rotation.set(0.32, 0.68, -0.09)
    root.updateMatrixWorld(true)
    assert.ok(lower.distanceTo(point(neck, 0)) < 1e-5)
    assert.ok(upper.distanceTo(point(neck, 9 * 41 + 20)) > 0.01)
  }
})

test('skirt hem follows opposite steps independently and finger poses stay local to each actor', () => {
  const a = place(1, 12)
  const b = place(1, 12)
  const garment = a.skirt.children[0]
  const sample = 5 * 25 + 14
  const rest = point(garment, sample)
  a.drape[0] = 1
  const left = point(garment, sample)
  a.drape[0] = 0
  a.drape[1] = 1
  assert.ok(left.distanceTo(rest) > 0.01)
  assert.ok(left.distanceTo(point(garment, sample)) > 0.02)
  assert.deepEqual(b.drape, [0, 0, 0])
  const hand = a.joints[0].wrist
  const tip = 11 * 32 + 14 * 16
  const finger = point(hand, tip)
  hand.morphTargetInfluences[0] = 0.84
  assert.ok(finger.distanceTo(point(hand, tip)) > 0.02)
  assert.deepEqual(b.joints[0].wrist.morphTargetInfluences, [0, 0])
})
