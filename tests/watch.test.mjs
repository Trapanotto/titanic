import test from 'node:test'
import assert from 'node:assert/strict'
import { WatchRoute, watchStops, wheel } from '../src/watch.ts'
import { makeWell, crossWell } from '../src/landings.ts'
import { Floor } from '../src/walk.ts'
import { GateSwing } from '../src/gateSwing.ts'
import { gateFrames, nearGate } from '../src/gateways.ts'
import { insideDoor } from '../src/aDoors.ts'
import { captainLink } from '../src/captainDoors.ts'
import { floorPlan, localRoom } from '../src/passages.ts'

test('Bridge walk has distinct reachable marks and the two captain door pairs in order', () => {
  const f = floorPlan(0)
  assert.equal(watchStops.length, 9)
  let route = new WatchRoute()
  for (const [i, p] of watchStops.entries()) {
    assert.ok(route)
    assert.equal(route.goal, p.goal)
    assert.ok(route.reached(p.id, p.room ? p.goal : undefined, p, p.tier))
    if (p.id === 'hall0') {
      assert.ok(f.clear(p.x, p.z), p.label)
      assert.equal(localRoom(0, p)?.key, p.goal.key)
    }
    if (i === 1 || i === 3) assert.ok(captainLink(p.goal).rooms.includes(watchStops[i + 1].goal))
    route = route.following()
  }
  assert.equal(route, undefined)
})

test('The bridge passage stays shut behind the helmsman until he turns around', () => {
  const gate = wheel.goal
  const {
    hall,
    rooms: [here],
  } = gateFrames(gate)
  const link = { gate, here, there: hall, fromHall: false }
  const swing = new GateSwing()
  assert.equal(swing.aperture(link, wheel, 1 / 60), false)
  assert.ok(swing.aperture(link, { ...wheel, yaw: Math.PI }, 1 / 60))
})

test('The bearing leads past the hinged leaf and back down to deck A at different frame intervals', () => {
  for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
    const route = new WatchRoute(watchStops.length - 1)
    const well = new Floor(12.35, 13.48)
    makeWell(well)
    let f = well.well.get(-1)
    const gate = route.goal
    const {
      rooms: [door],
    } = gateFrames(gate)
    const p = { ...insideDoor(door, 0.036), yaw: 0, pitch: 0 }
    const hinge = new GateSwing()
    for (let i = 0; i < 15 / dt && !route.reached('stairs', undefined, p, f.tier); i++) {
      const link = nearGate('stairs', f, p, gate, door)
      f.threshold = link?.here
      const { toward } = route.next('stairs', f, p)
      const { x, z } = p
      p.yaw = Math.atan2(x - toward.x, z - toward.z)
      f.move(p, -Math.sin(p.yaw) * dt * 2.4, -Math.cos(p.yaw) * dt * 2.4)
      if (link) {
        hinge.aperture(link, p, dt)
        hinge.constrain(link, p, x, z, f)
      }
      f = crossWell(f, p)
    }
    assert.ok(route.reached('stairs', undefined, p, f.tier), JSON.stringify({ dt, p, tier: f.tier }))
  }
})
