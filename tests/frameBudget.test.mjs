import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DirectionalLight,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  SphereGeometry,
} from 'three'
import { filmDetail } from '../src/filmDetail.ts'
import { light } from '../src/craft.ts'
import { FrameBudget } from '../src/frameBudget.ts'
import { deckShadow, auxiliaryShadow } from '../src/stableShadow.ts'
import { visibleSash } from '../src/sidePassages.ts'
import { deckBays } from '../src/deckBays.ts'

test('film keeps lights in reflections, brings fine details back on a close shot and restores tour layers', () => {
  const ship = new Group(),
    board = new Group(),
    actor = new Mesh()
  const camera = new PerspectiveCamera(),
    water = new PerspectiveCamera()
  const small = new InstancedMesh(new SphereGeometry(), actor.material, 1)
  small.setMatrixAt(0, new Matrix4().makeScale(0.02, 0.02, 0.02))
  const bulb = small.clone()
  bulb.material = light
  board.add(actor)
  ship.add(board, small, bulb)
  const detail = filmDetail(ship, board, camera)
  detail(true, true)
  assert.ok(camera.layers.test(actor.layers))
  assert.ok(!water.layers.test(actor.layers))
  assert.ok(!camera.layers.test(small.layers))
  assert.ok(water.layers.test(bulb.layers))
  detail(true, false)
  assert.ok(camera.layers.test(small.layers))
  assert.ok(!water.layers.test(small.layers))
  detail(false)
  for (const node of [camera, actor, small, bulb]) assert.equal(node.layers.mask, 1)
})

test('wide shot figures follow the passengers and never appear over the original on the return trip', () => {
  const ship = new Group(),
    board = new Group(),
    passenger = new Group()
  const camera = new PerspectiveCamera(),
    body = new Mesh()
  ship.add(board)
  board.add(passenger)
  passenger.userData = { role: 'guest', identity: 0, stridePhase: 0.7 }
  passenger.add(body)
  passenger.position.set(20, 18, -11)
  const detail = filmDetail(ship, board, camera)
  // Near enough to make out a face, the passenger stays a person.
  detail(true, true)
  assert.ok(camera.layers.test(body.layers))
  camera.position.z = 200
  detail(true, true)
  const proxy = board.children.find((c) => c.isInstancedMesh)
  assert.ok(proxy.visible && camera.layers.test(proxy.layers))
  assert.ok(!camera.layers.test(body.layers))
  const m = new Matrix4()
  proxy.getMatrixAt(0, m)
  assert.equal(m.elements[12], 20)
  passenger.position.x = 22
  detail(true, true)
  proxy.getMatrixAt(0, m)
  assert.equal(m.elements[12], 22)
  detail(true, false)
  assert.ok(!proxy.visible && camera.layers.test(body.layers))
  detail(false)
  assert.ok(!proxy.visible && camera.layers.test(body.layers))
})

test('adapt to sustained missed frames, ignore pauses, and restore quality gradually', () => {
  const budget = new FrameBudget()
  let time = 1200
  const frame = (dt) => budget.update((time += dt), true)
  frame(16)
  for (let i = 0; i < 60; i++) frame(i === 32 ? 38 : 1000 / 60)
  assert.equal(budget.level, 0)
  frame(1000)
  for (let i = 0; i < 43; i++) frame(24)
  assert.equal(budget.level, 2)
  frame(3000)
  for (let i = 0; i < 202; i++) frame(12)
  assert.equal(budget.level, 1)
  assert.equal(budget.update(time + 24, false), 0)
})

test('a door view never replaces the main depth texture, even when it is cached', () => {
  const sun = new DirectionalLight()
  sun.castShadow = true
  const update = deckShadow(sun)
  const portal = auxiliaryShadow(sun)
  const original = sun.shadow
  update('boat', 1, true)
  assert.equal(original.needsUpdate, true)
  original.map = {}
  original.needsUpdate = false
  const restore = portal('a', 1)
  assert.notEqual(original, sun.shadow)
  assert.equal(sun.shadow.needsUpdate, true)
  restore()
  update('boat', 1.015, true)
  assert.equal(sun.shadow, original)
  assert.equal(original.needsUpdate, false)
  update('promenade', 1.021, true)
  assert.equal(original.needsUpdate, true)
  original.needsUpdate = false
  update('promenade', 1.055, true)
  assert.equal(original.needsUpdate, true)
  update('promenade', 1.061, false)
  assert.equal(original.autoUpdate, true)
})

test('a cabin wall hides adjacent sashes while its own window stays visible from the door', () => {
  for (const b of deckBays.filter((b) => b.room)) {
    const pane = b.side * 11.66
    assert.ok(visibleSash(b, { x: b.x, z: 6 * b.side }, pane))
    assert.ok(visibleSash(b, { x: b.x + b.room.w * 0.4, z: 8 * b.side }, pane))
    assert.equal(visibleSash(b, { x: b.x + b.room.w, z: 8 * b.side }, pane), false)
    assert.equal(visibleSash(b, { x: b.x - 4, z: 6 * b.side }, pane), false)
  }
})

test('deliberately resting between photos does not lower quality', () => {
  const budget = new FrameBudget()
  for (let n = 0; n < 90; n++) {
    budget.idle(n * 500)
    assert.equal(budget.update(n * 500 + 16, true), 0)
    assert.equal(budget.overtaxed, false)
  }
})
