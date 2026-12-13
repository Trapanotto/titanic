import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Group, Vector3 } from 'three'
import { reflectedView } from '../src/glass.ts'
import { code, rooms } from '../src/manifest.ts'
import { fittings } from '../src/lodging.ts'
import { weatherDeck } from '../src/hull.ts'

test('a translated and rotated mirror maps its four corners to the aperture at any eye position', () => {
  const cam = new PerspectiveCamera()
  const pane = new Group()
  pane.position.set(18, 13, -7)
  for (const angle of [Math.PI / 2, -Math.PI / 2, 0, 0.84]) {
    pane.rotation.y = angle
    const world = (x, y, z) => pane.localToWorld(new Vector3(x, y, z))
    for (const pos of [
      [-0.6, -0.4, 1],
      [0.35, 0.17, 0.55],
      [0, 0, 4],
    ]) {
      assert.ok(reflectedView(cam, pane, world(...pos), 0.7, 0.8))
      const [x, y, z] = pos
      assert.ok(cam.position.distanceTo(world(x, y, -z)) < 1e-7)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const p = world(i * 0.35, j * 0.4, 0).project(cam)
          assert.ok(Math.abs(p.x + i) < 1e-7)
          assert.ok(Math.abs(p.y - j) < 1e-7)
          assert.ok(Math.abs(p.z + 1) < 1e-7)
        }
      assert.ok(world(0.1, 0.1, -0.04).project(cam).z < -1)
    }
    assert.equal(reflectedView(cam, pane, world(0, 0, -1), 0.5, 0.5), false)
  }
})
test('documented cabin configurations and saloons are assigned individually', () => {
  const cabin = (id) => rooms.find((c) => c.number && code(c) === id)
  for (const n of ['C41', 'C43', 'C45', 'C48', 'C53', 'C58', 'C60'])
    assert.equal(cabin(n).dir, -cabin(n).side, n)
  for (const n of ['C40', 'C42', 'C44', 'C46']) assert.equal(cabin(n).dir, cabin(n).side, n)
  for (const n of ['B52', 'C55', 'C62']) assert.equal(cabin(n).kind, 'suite')
  assert.equal(cabin('B51').area, 'salon')
  assert.equal(cabin('B51').target, '')
  assert.ok(fittings(cabin('C45')).pullman)
  assert.ok(fittings(cabin('B24')).sofa)
  assert.ok(fittings(cabin('A10')).skylight)
  assert.ok(!fittings(cabin('C41')).pullman)
  for (const c of rooms) assert.ok(!(fittings(c).sofa && fittings(c).pullman))
})
test('seating uses an actual nearby chair and respects sight direction', () => {
  const f = weatherDeck('boat')
  const seat = f.seats[0]
  assert.ok(seat)
  assert.equal(f.seatAt({ ...seat, z: seat.z + 1.4, yaw: 0 }), seat)
  assert.equal(f.seatAt({ ...seat, z: seat.z + 1.4, yaw: Math.PI }), undefined)
  assert.equal(f.seatAt(f.spawn), undefined)
})
