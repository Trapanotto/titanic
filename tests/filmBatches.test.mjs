import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { filmBatches } from '../src/filmBatches.ts'

const box = new T.BoxGeometry()
const paint = (color, roughness = 0.5) => new T.MeshStandardMaterial({ color, roughness })
function batch(material, places) {
  const mesh = new T.InstancedMesh(box, material, places.length)
  places.forEach(([x, size], i) =>
    mesh.setMatrixAt(i, new T.Matrix4().makeScale(size, 1, 1).setPosition(x, 0, 0)),
  )
  mesh.castShadow = true
  return mesh
}

test('The film joins still pieces by paint and gives every one of them back', () => {
  const ship = new T.Group(),
    crew = new T.Group(),
    moving = batch(paint(0x00ff00), [[9, 1]])
  moving.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const red = batch(paint(0xff0000), [
      [0, 1],
      [4, 2],
    ]),
    blue = batch(paint(0x0000ff), [[8, 1]]),
    single = batch(paint(0xffffff), [[12, 1]])
  single.material.side = T.DoubleSide
  ship.add(crew, red, moving, blue, single)
  // Gloss travels with the vertices, like the colour.
  blue.material.roughness = 0.9
  const swap = filmBatches(ship, (mesh) => mesh.layers.mask)
  swap(true)
  assert.equal(ship.children[0], crew)
  assert.ok(ship.children.includes(moving) && ship.children.includes(single))
  assert.ok(!ship.children.includes(red) && !ship.children.includes(blue))
  const joined = ship.children.at(-1),
    { position, normal, color, gloss } = joined.geometry.attributes
  assert.equal(ship.children.length, 4)
  assert.equal(joined.geometry.index.count, 3 * box.index.count)
  assert.ok(joined.castShadow)
  joined.geometry.computeBoundingBox()
  assert.deepEqual(joined.geometry.boundingBox.min.toArray(), [-0.5, -0.5, -0.5])
  assert.deepEqual(joined.geometry.boundingBox.max.toArray(), [8.5, 0.5, 0.5])
  for (let i = 0; i < position.count; i++) {
    const n = new T.Vector3().fromBufferAttribute(normal, i)
    assert.ok(Math.abs(n.length() - 1) < 1e-3)
    assert.equal(Math.round(color.getX(i)), position.getX(i) < 6 ? 1 : 0)
    assert.equal(Math.round(color.getZ(i)), position.getX(i) < 6 ? 0 : 1)
    assert.ok(Math.abs(gloss.getX(i) - (position.getX(i) < 6 ? 0.5 : 0.9)) < 1e-3)
  }
  swap(false)
  assert.equal(ship.children[0], crew)
  assert.deepEqual(new Set(ship.children), new Set([crew, red, moving, blue, single]))
  assert.equal(ship.children.length, 5)
  swap(true)
  assert.equal(ship.children.at(-1), joined)
})
