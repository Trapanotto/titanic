import test from 'node:test'
import assert from 'node:assert/strict'
import { FireRound, fireStops } from '../src/fireRound.ts'
import { boilerRooms } from '../src/manifest.ts'
import { rememberTour, restoreTour } from '../src/tourMemory.ts'

test('fire inspections distinguish sides, boiler rooms, and central doors after resume', () => {
  let route = new FireRound()
  for (const [i, { point, target }] of fireStops.entries()) {
    assert.equal(route.index, i)
    assert.equal(route.reached(), false)
    const room = boilerRooms[2]
    const action = { kind: 'furnace', target, label: 'Feuertür öffnen' }
    assert.equal(route.accepts('boilers', room, action), true)
    assert.equal(route.accepts('boilers', boilerRooms[3], action), false)
    assert.equal(route.accepts('boilers', room, { ...action, target: target.slice(0, -1) + '1' }), false)
    assert.equal(route.station('boilers', room, 1, point, action), undefined)
    assert.equal(route.station('boilers', room, 0, point, action).label, action.label)
    assert.equal(route.station('boilers', room, 0, { ...point, pitch: 1 }).label, 'Blick senken')
    const restored = restoreTour({ tour: rememberTour(route) })
    assert.ok(restored instanceof FireRound)
    assert.equal(restored.index, i)
    route = restored.following()
  }
  assert.equal(route, undefined)
  assert.equal(restoreTour({ tour: { kind: 'fire', index: 3 } }), undefined)
})
