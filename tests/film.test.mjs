import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { stations, boatId, launch } from '../src/evacuation.ts'
import { filmFrame } from '../src/sequence.ts'
import { makeVessel, split } from '../src/hull.ts'
import { materials } from '../src/craft.ts'
import { splash } from '../src/spray.ts'

globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement() {
    return {
      getContext() {
        return new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
      },
    }
  },
}
await materials()

test('sixteen davit boats and two collapsibles are lowered in the documented relative order', () => {
  for (const [s, sequence] of [
    [1, ['7', '5', '3', '1', '9', '11', '13', '15', 'C']],
    [-1, ['8', '6', '16', '14', '12', '2', '10', '4', 'D']],
  ]) {
    const ids = stations.map((x) => String(boatId(x, s)))
    ids.push(s > 0 ? 'C' : 'D')
    assert.deepEqual(
      ids.sort((a, b) => launch[a] - launch[b]),
      sequence,
    )
  }
  assert.equal(launch.A, undefined)
  assert.equal(launch.B, undefined)
})
test('breakup morph, falls, rowboats, debris and returning from film are seekable', () => {
  const scene = new Scene(),
    v = makeVessel(scene),
    board = new Scene(),
    effects = splash(scene)
  const all = v.boats.concat(v.collapsibles)
  assert.equal(all.length, 20)
  const hull = []
  v.ship.traverse((o) => {
    if (o.morphTargetInfluences) hull.push(o)
  })
  assert.equal(hull.length, 2)
  function frame(t) {
    const a = filmFrame(t)
    for (const [i, part] of [v.fore, v.aft].entries()) {
      const [y, trim, list, x] = i ? a.stern : a.bow
      part.position.set(split + x, y, 0)
      part.rotation.set((list * Math.PI) / 180, 0, (trim * Math.PI) / 180)
    }
    v.animate(t, a, board)
    effects(t, true)
    assert.equal(hull[0].morphTargetInfluences[0], t >= 56.71 ? 1 : 0)
    const signature = []
    for (const { g } of all) {
      assert.ok(g.position.toArray().every(Number.isFinite))
      if (t > 53) assert.ok(Math.abs(g.position.y) < 0.25, 'floating')
      signature.push(...g.position.toArray(), ...g.quaternion.toArray())
    }
    for (const inst of scene.children.concat(v.ship.children)) {
      if (inst.isInstancedMesh && inst.visible && inst.count > 0) {
        assert.ok(inst.count <= inst.instanceMatrix.count)
        assert.ok(inst.instanceMatrix.array.every(Number.isFinite))
        signature.push(inst.count, ...inst.instanceMatrix.array.slice(0, inst.count * 16))
      }
    }
    return signature
  }
  const times = [0, 21, 23, 33, 44, 50, 54, 56, 57, 58, 63, 68, 73]
  const samples = times.map(frame)
  for (let i = times.length - 1; i >= 0; i--) assert.deepEqual(frame(times[i]), samples[i])
  frame(58)
  assert.equal(v.collapsibles.find((c) => c.id === 'B').g.rotation.x > 3, true)
  v.animate(null)
  effects(0, false)
  for (const { g, r } of all) {
    assert.equal(g.parent, r)
    assert.equal(g.children[0].visible, false)
  }
  for (const mesh of hull) assert.equal(mesh.morphTargetInfluences[0], 0)
})
