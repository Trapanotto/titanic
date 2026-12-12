import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, InstancedMesh, Matrix4, Vector3 } from 'three'
import { materials, release, Craft } from '../src/craft.ts'
import { place } from '../src/catalog.ts'
import { boilerDiameter, boilerLength, scotch, scotchAction, scotchUse } from '../src/scotch.ts'
import { interior } from '../src/rooms.ts'
import { sections } from '../src/stokeholds.ts'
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

function build(single = false) {
  const root = new Group(),
    k = new Craft(),
    ticks = []
  scotch(k, root, ticks, 0, single, 0)
  k.bake(root)
  return { root, ticks }
}
const view = (g, d = 1.063) => ({
  x: g.x,
  z: g.z + g.side * d,
  yaw: g.side === 1 ? 0 : Math.PI,
  pitch: Math.atan2(g.y - 1.633, d),
})
test('all 159 furnace mouths can be reached, targeted, opened and shut on the tank top', () => {
  assert.equal(boilerDiameter, 4.8006)
  assert.equal(boilerLength(true), 3.5814)
  assert.equal(boilerLength(false), 6.096)
  let total = 0
  for (const q of sections.slice(1)) {
    const root = new Group(),
      ticks = []
    const floor = interior(root, place('boilers'), ticks, q.gate)
    const unit = root.userData.fireboxes
    assert.equal(unit.mouths.length, q.n === 1 ? 15 : q.n === 6 ? 24 : 30)
    assert.equal(new Set(unit.mouths.map((g) => g.key)).size, unit.mouths.length)
    for (const mouth of unit.mouths) {
      total++
      const p = view(mouth, q.single ? 1.03 : 1.063)
      assert.ok(floor.clear(p.x, p.z), q.n + ' / ' + JSON.stringify(p))
      const action = scotchAction(p, root)
      assert.equal(action?.kind, 'furnace')
      assert.equal(action?.target, mouth.key)
      assert.equal(action.label, 'Feuertür öffnen')
      assert.ok(scotchUse(root, action))
      assert.equal(unit.selected, mouth)
      for (let i = 0; i < 9; i++) ticks.forEach((fn) => fn((i + 1) * 0.1, 0.1))
      assert.equal(mouth.phase, 1)
      assert.equal(scotchAction(p, root)?.label, 'Feuertür schließen')
      assert.equal(scotchUse(root, action), false)
      for (let i = 0; i < 7; i++) ticks.forEach((fn) => fn(1 + i * 0.1, 0.1))
      assert.equal(mouth.phase, 0)
      assert.equal(scotchAction({ ...p, yaw: p.yaw + Math.PI }, root), undefined)
      assert.equal(scotchAction(view(mouth, 3.785), root), undefined)
      if (q.single) assert.equal(scotchAction({ ...p, z: -p.z, yaw: Math.PI }, root), undefined)
    }
    release(root)
  }
  assert.equal(total, 159)
})

test('a moving latch precedes the leaf, with no opposing opening during a changeover', () => {
  const { root, ticks } = build()
  const unit = root.userData.fireboxes
  const a = unit.mouths[1],
    b = unit.mouths[4]
  const active = scotchAction(view(a), root),
    other = scotchAction(view(b), root)
  const matrices = () => {
    const collection = []
    for (const child of root.children)
      if (child instanceof InstancedMesh && child.count === 6 && !child.frustumCulled) {
        const m = new Matrix4()
        child.getMatrixAt(1, m)
        collection.push(m)
      }
    return collection
  }
  const closed = matrices()
  assert.ok(closed.length > 2)
  let t = 0
  function advance(n) {
    for (let i = 0; i < n; i++) {
      t += 1 / 60
      for (const tick of ticks) tick(t, 1 / 60)
      assert.ok(unit.mouths.filter((g) => g.phase > 0).length <= 1)
    }
  }
  scotchUse(root, active)
  advance(4)
  const moved = matrices().filter((m, i) => !m.equals(closed[i]))
  assert.ok(moved.length > 0 && moved.length < closed.length)
  advance(52)
  const open = matrices()
  const displacement = new Vector3()
    .setFromMatrixPosition(open[0])
    .distanceTo(new Vector3().setFromMatrixPosition(closed[0]))
  assert.ok(displacement > 0.32)
  assert.equal(a.phase, 1)
  scotchUse(root, other)
  advance(5)
  assert.ok(a.phase > 0 && a.phase < 1)
  assert.equal(b.phase, 0)
  advance(95)
  assert.equal(a.phase, 0)
  assert.equal(b.phase, 1)
  assert.ok(matrices().every((m, i) => m.equals(closed[i])))
  assert.equal(scotchUse(root, { kind: 'furnace', target: 'missing' }), false)
  assert.equal(unit.selected, b)
  release(root)
})

test('double-ended boilers reuse static resources and animate without allocating scene nodes', () => {
  const { root, ticks } = build(false),
    other = build(false)
  const materials = new Set(),
    geometries = new Set()
  let count = 0
  root.traverse((m) => {
    count++
    if (m.isMesh || m.isPoints) {
      materials.add(m.material)
      geometries.add(m.geometry)
    }
  })
  other.root.traverse((m) => {
    if (m.isMesh || m.isPoints) {
      assert.ok(materials.has(m.material))
      assert.ok(geometries.has(m.geometry))
    }
  })
  const action = scotchAction(view(root.userData.fireboxes.mouths[1]), root)
  for (let j = 0; j < 4; j++) {
    scotchUse(root, action)
    for (let i = 0; i < 64; i++) for (const tick of ticks) tick(j + i / 60, 1 / 60)
  }
  root.updateMatrixWorld(true)
  let after = 0
  root.traverse((m) => {
    after++
    assert.ok(m.matrixWorld.elements.every(Number.isFinite))
  })
  assert.equal(after, count)
  release(other.root)
  release(root)
})
