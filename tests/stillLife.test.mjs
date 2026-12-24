import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { stillLife } from '../src/stillLife.ts'
import { release } from '../src/craft.ts'

const box = new T.BoxGeometry()
function piece(parent, color, x, material = new T.MeshStandardMaterial({ color })) {
  const mesh = new T.InstancedMesh(box, material, 1)
  mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(x, 0, 0))
  parent.add(mesh)
  return mesh
}
function room() {
  const root = new T.Group(),
    table = new T.Group()
  table.position.x = 10
  root.add(table)
  const pieces = [piece(root, 1, 0), piece(root, 2, 2), piece(table, 3, 0), piece(table, 4, 1)]
  const life = stillLife()
  life.update([], true)
  life.fit(root)
  const joined = root.children.filter((c) => c.name === 'Zusammengefasst')
  return { root, table, pieces, life, joined }
}
const drawn = ({ geometry }) => geometry.index.array.filter((v, i, a) => i % 3 || v !== a[i + 1]).length

test('A room at rest becomes one mesh and comes apart again', () => {
  const { root, table, pieces, life, joined } = room()
  assert.equal(joined.length, 1)
  assert.deepEqual(root.children, [table, joined[0]])
  assert.equal(table.children.length, 0)
  joined[0].geometry.computeBoundingBox()
  assert.equal(joined[0].geometry.boundingBox.max.x, 11.5)
  life.update([], false)
  assert.ok(!root.children.includes(joined[0]))
  for (const [i, p] of pieces.entries()) assert.ok((i < 2 ? root : table).children.includes(p))
})

test('Whatever starts to move leaves the joined mesh in the same picture', () => {
  const { root, table, pieces, life, joined } = room()
  const before = drawn(joined[0])
  table.position.y = 1
  life.update([], true)
  assert.ok(table.children.includes(pieces[2]) && table.children.includes(pieces[3]))
  assert.ok(!root.children.includes(pieces[0]) && root.children.includes(joined[0]))
  assert.ok(drawn(joined[0]) < before)
  // Moving a single piece has the same effect.
  const next = room()
  next.pieces[2].setMatrixAt(0, new T.Matrix4())
  assert.ok(next.table.children.includes(next.pieces[2]))
})

test('Doors at rest belong to the wall and return to it', () => {
  const root = new T.Group(),
    door = new T.Group()
  let still = true
  door.userData.resting = () => still
  root.add(door)
  piece(root, 1, 0)
  const leaf = piece(door, 2, 3)
  leaf.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const life = stillLife()
  life.update([], true)
  life.fit(root)
  const joined = root.children.at(-1),
    whole = joined.geometry.index.array.slice()
  assert.equal(door.children.length, 0)
  still = false
  life.update([], true)
  assert.deepEqual(door.children, [leaf])
  assert.notDeepEqual(joined.geometry.index.array, whole)
  still = true
  life.update([], true)
  assert.equal(door.children.length, 0)
  assert.deepEqual(joined.geometry.index.array, whole)
})

test('A room that is torn down frees its joined mesh', () => {
  const { root, joined } = room()
  let freed = 0
  joined[0].geometry.addEventListener('dispose', () => freed++)
  release(root)
  assert.ok(freed > 0)
})

test('After a lost graphics context everything is joined anew', () => {
  const { root, pieces, life, joined } = room()
  life.renew()
  assert.ok(!root.children.includes(joined[0]) && root.children.includes(pieces[0]))
  life.fit(root)
  const next = root.children.find((c) => c.name === 'Zusammengefasst')
  assert.ok(next && next !== joined[0])
})
