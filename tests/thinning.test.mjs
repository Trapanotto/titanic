import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { thinnable, thinOut } from '../src/thinning.ts'

function row(n = 60) {
  const mesh = new T.InstancedMesh(new T.SphereGeometry(0.05), new T.MeshBasicMaterial(), n)
  for (let i = 0; i < n; i++) mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(i, 0, 0))
  thinnable(mesh)
  return mesh
}
const places = (mesh) =>
  Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.array[i * 16 + 12]).sort((a, b) => a - b)
function stage(limit = 0.005) {
  const scene = new T.Scene(),
    drawn = []
  const renderer = { render: (_, camera) => drawn.push(camera) }
  thinOut(renderer, () => limit)
  const look = (x) => {
    const camera = new T.PerspectiveCamera()
    camera.position.x = x
    renderer.render(scene, camera)
  }
  return { scene, look, drawn }
}

test('Only pieces large enough for a viewpoint are drawn, and they return on approach', () => {
  const { scene, look, drawn } = stage()
  const mesh = row()
  scene.add(mesh)
  look(0)
  // 5 cm are half a percent of 10 m, plus the allowance for walking on.
  assert.deepEqual(places(mesh), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  look(40)
  const seen = places(mesh)
  // The first viewpoint is still in use: both neighbourhoods are kept.
  for (const x of [0, 9, 31, 40, 49]) assert.ok(seen.includes(x), String(x))
  assert.ok(!seen.includes(20))
  assert.equal(drawn.length, 2)
})
test('A batch far from every viewpoint is skipped, but keeps its real extent', () => {
  const { scene, look } = stage()
  const mesh = row()
  scene.add(mesh)
  mesh.position.x = 400
  look(0)
  assert.equal(mesh.count, 0)
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.OrthographicCamera(-999, 999, 999, -999, -999, 999).projectionMatrix,
  )
  assert.equal(frustum.intersectsObject(mesh), false)
  look(400)
  assert.ok(mesh.count > 5)
  assert.ok(mesh.boundingSphere.radius > 29)
})
test('Moving a piece restores the original order first', () => {
  const { scene, look } = stage()
  const mesh = row()
  scene.add(mesh)
  look(59)
  assert.notEqual(mesh.instanceMatrix.array[12], 0)
  mesh.setMatrixAt(3, new T.Matrix4().makeTranslation(-7, 0, 0))
  assert.equal(mesh.count, 60)
  for (let i = 0; i < 60; i++) assert.equal(mesh.instanceMatrix.array[i * 16 + 12], i === 3 ? -7 : i)
  look(0)
  assert.equal(mesh.count, 60)
})

test('after stopping, only views still in use retain distant details', (t) => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const { scene, look } = stage()
  const mesh = row(120)
  scene.add(mesh)
  look(0)
  look(45)
  look(100)
  now = 1499
  look(45)
  assert.ok(places(mesh).includes(0))
  now = 1501
  look(100)
  const kept = places(mesh)
  assert.ok(!kept.includes(0))
  assert.ok(kept.includes(45) && kept.includes(100))
  now = 3100
  look(100)
  assert.ok(!places(mesh).includes(45))
  look(0)
  assert.ok(places(mesh).includes(0))
  mesh.dispose()
})

test('a busy set of reflections keeps the recently reused viewpoint', (t) => {
  let now = 0
  t.mock.method(performance, 'now', () => now++)
  const { scene, look } = stage()
  const mesh = row(100)
  scene.add(mesh)
  look(0)
  for (let x = 40; x < 63; x++) look(x)
  look(0)
  look(80)
  assert.ok(places(mesh).includes(0))
  mesh.dispose()
})
