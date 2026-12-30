import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Scene } from 'three'
import { stations, boatId, launch } from '../src/evacuation.ts'
import { filmFrame } from '../src/sequence.ts'
import { makeVessel, split } from '../src/hull.ts'
import { materials } from '../src/craft.ts'
import { splash } from '../src/spray.ts'
import { effects } from '../src/atlantic.ts'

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
    assert.equal(hull[0].morphTargetInfluences[0], t >= 55.71 ? 1 : 0)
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
  const times = [0, 21, 23, 32, 43, 49, 53, 55, 56, 57, 63, 68, 73]
  const samples = times.map(frame)
  for (let i = times.length - 1; i >= 0; i--) assert.deepEqual(frame(times[i]), samples[i])
  frame(57)
  assert.equal(v.collapsibles.find((c) => c.id === 'B').g.rotation.x > 3, true)
  v.animate(null)
  effects(0, false)
  for (const { g, r } of all) {
    assert.equal(g.parent, r)
    assert.equal(g.children[0].visible, false)
  }
  for (const mesh of hull) assert.equal(mesh.morphTargetInfluences[0], 0)
})

test('only the film creates debris, tracks the bow and hides the effects on return', () => {
  const scene = new Scene()
  const update = splash(scene)
  update(0, false)
  assert.equal(scene.children.length, 1)
  const lamp = scene.children[0]
  assert.equal(lamp.isPointLight, true)
  assert.equal(lamp.intensity, 0)
  const bow = new Matrix4().makeTranslation(7, 2, -9)
  update(16, true, bow)
  const children = scene.children.slice()
  const debris = children.find((item) => item.isInstancedMesh && !item.matrixAutoUpdate)
  assert.ok(debris.visible && debris.matrix.equals(bow))
  update(56, true)
  update(0, false)
  assert.equal(lamp.intensity, 0)
  assert.ok(children.every((item) => item === lamp || !item.visible))
  update(17, true, bow)
  assert.ok(debris.visible)
  assert.equal(scene.children.length, children.length)
  assert.ok(scene.children.every((item, i) => item === children[i]))
})

test('only funnel smoke is built on deck until the film starts, then its effects reset and replay', () => {
  const air = new Scene()
  const update = effects(air)
  const clouds = () => air.children.filter((m) => m.geometry.attributes.spot)
  const shell = () => air.children.find((m) => m.geometry.attributes.way)
  update(0, false, 0)
  assert.equal(clouds().length, 1)
  assert.ok(clouds()[0].visible)
  assert.equal(shell(), undefined)
  function breakup() {
    update(49.8, true, 0)
    assert.equal(clouds().length, 4)
    assert.ok(shell().visible)
    return clouds()
      .filter((m) => m.visible)
      .map(({ geometry: g }) => g.attributes.spot.array.slice(0, g.instanceCount * 4))
  }
  const first = breakup()
  assert.ok(first.length >= 2)
  const rocket = shell()
  update(0, false, 0)
  assert.equal(rocket.visible, false)
  assert.deepEqual(
    clouds().map((m) => m.visible),
    [true, false, false, false],
  )
  assert.deepEqual(breakup(), first)
  assert.equal(shell(), rocket)
})
