import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, PerspectiveCamera, PointLight } from 'three'
import { saloonSight, unlit } from '../src/saloonSight.ts'

const room = () => {
  const node = new Group(),
    things = new Group(),
    lamp = new PointLight(),
    person = new Group()
  person.userData.role = 'guest'
  things.add(new Mesh())
  node.add(things, lamp, person)
  return { node, things, lamp, person }
}

test('rooms behind a wall are left out, their lamps stay lit and everything returns', () => {
  const dining = room(),
    reception = room(),
    stairs = room()
  const door = { x: 0, z: 0, half: 1, base: 0, height: 2.6 },
    arch = { x: 0, z: -16, half: 4, base: 0, height: 4 }
  reception.person.position.set(0, 0, -5)
  stairs.person.position.set(30, 0, -20)
  for (const { node } of [dining, reception, stairs]) node.updateMatrixWorld(true)
  const sight = saloonSight({ dining, reception, stairs }, [door], arch)
  const eye = new PerspectiveCamera(60, 1.6, 0.05, 100)
  eye.position.set(0, 1.6, 8)
  sight.narrow('dining', eye)
  assert.ok(reception.things.visible && reception.person.visible && stairs.things.visible)
  assert.equal(stairs.person.visible, false)
  sight.restore()
  assert.ok(stairs.person.visible)
  eye.rotation.y = Math.PI
  sight.narrow('dining', eye)
  assert.ok(dining.things.visible)
  for (const { things, lamp, node } of [reception, stairs]) {
    assert.equal(things.visible, false)
    assert.ok(lamp.visible && node.visible)
  }
  sight.restore()
  assert.ok(reception.things.visible && stairs.things.visible)
  // On the threshold nothing is left out, whichever way the visitor faces.
  eye.position.z = 0.3
  sight.narrow('dining', eye)
  assert.ok(reception.things.visible && stairs.things.visible)
  sight.restore()
})

test('groups without a lamp are found at any depth', () => {
  const root = new Group(),
    a = new Group(),
    b = new Group(),
    c = new Mesh()
  b.add(new PointLight(), c)
  root.add(a, b)
  const list = []
  assert.ok(unlit(root, list))
  assert.deepEqual(list, [a, c])
})
