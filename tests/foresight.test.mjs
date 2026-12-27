import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { foresee } from '../src/foresight.ts'

function fixture(t) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const room = { root: new T.Group(), key: 'first' }
  const seen = []
  let clock = 0
  t.mock.method(performance, 'now', () => clock)
  const renderer = {
    info: { programs: [] },
    getRenderTarget: () => null,
    render() {},
    compile(batch) {
      batch.traverse((node) => seen.push(node))
    },
  }
  foresee(renderer, () => room)
  return {
    room,
    seen,
    renderer,
    advance(ms) {
      clock += ms
    },
    frame: () => renderer.render(scene, camera),
  }
}

test('large hidden branches span renders, compile each material group once and pick up new fittings', (t) => {
  const { room, seen, frame, advance } = fixture(t)
  const hidden = new T.Group()
  hidden.visible = false
  room.root.add(hidden)
  const mesh = new T.Mesh()
  hidden.add(mesh)
  for (let n = 0; n < 1200; n++) hidden.add(mesh.clone())
  const last = new T.Mesh(mesh.geometry, [new T.MeshBasicMaterial(), new T.MeshBasicMaterial()])
  hidden.add(last)
  frame()
  assert.deepEqual(seen, [mesh])
  frame()
  assert.equal(seen.length, 1)
  frame()
  assert.deepEqual(seen, [mesh, last])
  const fresh = mesh.clone()
  fresh.receiveShadow = true
  hidden.add(fresh)
  advance(699)
  frame()
  assert.equal(seen.length, 2)
  advance(1)
  for (let i = 0; i < 3; i++) frame()
  assert.deepEqual(seen, [mesh, last, fresh])
})

test('slow scans yield within a block and discard unfinished work on a room change', (t) => {
  const { room, seen, renderer, frame, advance } = fixture(t)
  const first = new T.Mesh()
  room.root.add(first)
  Object.defineProperty(first, 'receiveShadow', {
    get() {
      advance(1)
      return false
    },
  })
  for (let i = 0; i < 40; i++) room.root.add(new T.Group())
  room.root.add(new T.Mesh())
  frame()
  assert.deepEqual(seen, [first])
  room.root = new T.Group()
  room.key = 'second'
  const next = new T.Mesh()
  room.root.add(next)
  frame()
  assert.deepEqual(seen, [first, next])
  renderer.getRenderTarget = () => ({ isWebGLCubeRenderTarget: true })
  frame()
  assert.deepEqual(seen, [first, next, next])
})

test('linking a new shader pauses the queue without losing the next variant', (t) => {
  const { room, seen, renderer, frame } = fixture(t)
  const a = new T.Mesh(),
    b = new T.Mesh()
  room.root.add(a, b)
  renderer.compile = (batch) =>
    batch.traverse((node) => {
      seen.push(node)
      renderer.info.programs.push({})
    })
  frame()
  assert.deepEqual(seen, [a])
  frame()
  assert.deepEqual(seen, [a, b])
})
