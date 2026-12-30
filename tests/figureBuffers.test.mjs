import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { figure, statue } from '../src/figure.ts'

test('moving and fixed figures share the same triangle order and texture repeats across copies', () => {
  const root = new T.Group()
  const map = new T.Texture()
  map.repeat.set(2, 3)
  const material = new T.MeshStandardMaterial({ map })
  const plane = new T.PlaneGeometry()
  const flat = plane.toNonIndexed()
  root.add(new T.InstancedMesh(plane, material, 2), new T.Mesh(flat, material))
  const [{ geometry: fixed }] = statue(root)
  const actor = figure(root)
  actor.swap(true)
  const moving = root.children.find((m) => m.name === 'Person').geometry
  actor.swap(false)
  assert.equal(fixed.attributes.skinWeight, undefined)
  assert.equal(moving.attributes.skinWeight.count, 14)
  for (const g of [moving, fixed]) {
    assert.ok(g.index.array instanceof Uint16Array)
    assert.deepEqual(
      [...g.index.array],
      [...plane.index.array, ...plane.index.array.map((n) => n + 4), 8, 9, 10, 11, 12, 13],
    )
    const uv = [plane, plane, flat].flatMap((p) => [...p.attributes.uv.array])
    assert.deepEqual(
      [...g.attributes.uv.array],
      uv.map((n, i) => n * (i % 2 ? 3 : 2)),
    )
  }
})

test('a large figure keeps indices beyond the 16-bit restart marker', () => {
  const root = new T.Group()
  const panel = new T.PlaneGeometry(1, 1, 255, 255)
  root.add(new T.Mesh(panel, new T.MeshBasicMaterial()))
  const [{ geometry }] = statue(root)
  assert.ok(geometry.index.array instanceof Uint32Array)
  assert.ok(geometry.index.array.includes(65535))
  assert.equal(geometry.index.count, panel.index.count)
})
