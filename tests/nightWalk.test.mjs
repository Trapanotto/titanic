import assert from 'node:assert/strict'
import test from 'node:test'
import { Night, floor } from '../src/night.ts'
import { floorHit, walkRoute, stops, walkableLine } from '../src/nightWalk.ts'

test('Taps project onto cabin floor, stairs and upper deck but not the sky', () => {
  for (const z of [10, -5, -15]) {
    const point = floorHit({ x: 1, y: floor(z) + 1.5, z: z + 2 }, { x: 0, y: -0.6, z: -0.8 })
    assert.ok(Math.abs(point.z - z) < 0.001)
  }
  assert.equal(floorHit({ x: 0, y: 1.6, z: 11 }, { x: 0, y: 0.6, z: -0.8 }), undefined)
})

test('All seven stops connect in both directions before and after the stair closure', () => {
  for (const minutes of [0, 130])
    for (const a of stops)
      for (const b of stops) {
        const n = new Night(160)
        n.player = { x: a.x, z: a.z }
        n.advanceTo(minutes)
        const path = walkRoute(n.player, b, minutes)
        const route = a.name + ' → ' + b.name + ' at ' + minutes
        assert.ok(path, route)
        for (const point of path) {
          const dx = point.x - n.player.x,
            dz = point.z - n.player.z
          assert.ok(walkableLine(n.player, point, minutes), route)
          n.move(dx, dz)
          assert.ok(Math.hypot(n.player.x - point.x, n.player.z - point.z) < 0.001, route)
        }
        assert.deepEqual(path.at(-1), b)
      }
})
test('Closed gate redirects to the opposite stair and submerged destinations stay blocked', () => {
  const start = { x: 1, z: -3.45 },
    end = { x: 1, z: -11 }
  assert.equal(walkRoute(start, end, 111).length, 1)
  assert.ok(walkRoute(start, end, 112).some((p) => p.x < 0))
  assert.equal(walkRoute(stops[0], { x: 1, z: -4 }, 112), undefined)
  assert.equal(walkRoute(stops[3], stops[0], 159), undefined)
})
