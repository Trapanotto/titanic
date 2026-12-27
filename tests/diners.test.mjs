import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, MeshStandardMaterial, BoxGeometry, Vector3 } from 'three'
import { origins } from '../src/cast.ts'
import { diners } from '../src/diners.ts'

test('guests keep their coat colours across changes of distance without uploading them every frame', () => {
  const root = new Group(),
    ticks = [],
    eye = new Vector3(100, 0, 0)
  const seats = Array.from({ length: 555 }, (_, i) => ({
    x: (i % 25) - 12,
    z: Math.floor(i / 25) - 11,
    yaw: 0,
    pitch: 0,
  }))
  const material = new MeshStandardMaterial()
  origins.set(material, { original: material })
  const shape = new BoxGeometry()
  diners(
    root,
    seats,
    ticks,
    { x: 0, z: 0 },
    { count: 44, within: 24, party: 2.6 },
    (g) => g.add(new Mesh(shape, material)),
    eye,
    { guest: [1, 2, 3], lady: [4, 5, 6] },
    [],
  )
  const meshes = root.children[0].children
  const snapshot = () => {
    const result = new Map()
    for (const mesh of meshes) {
      for (let i = 0; i < mesh.count; i++) {
        const m = mesh.instanceMatrix.array
        result.set(
          [m[i * 16 + 12], m[i * 16 + 14]].join(','),
          Array.from(mesh.instanceColor.array.slice(3 * i, 3 * i + 3)),
        )
      }
    }
    return result
  }
  const versions = () => meshes.reduce((sum, m) => sum + m.instanceColor.version, 0)
  ticks[0](0)
  const initial = snapshot()
  assert.equal(initial.size, 44)
  const first = versions()
  for (let i = 1; i <= 60; i++) ticks[0](i / 60)
  const idle = versions() - first
  console.log('Colour buffer updates in 60 frames', idle)
  assert.ok(meshes.some((m) => m.instanceMatrix.version > 1))
  for (const x of [0, 2, -2, 4, 100]) {
    eye.x = x
    ticks[0](2)
    assert.deepEqual(snapshot(), initial)
  }
  assert.ok(versions() > first + idle)
  assert.equal(idle, 0)
})
