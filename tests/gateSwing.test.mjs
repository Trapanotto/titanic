import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rooms } from '../src/manifest.ts'
import { gateFrames, linkedGate } from '../src/gateways.ts'
import { across, insideDoor, doorOffset } from '../src/aDoors.ts'
import { GateSwing, roomOffsets, pin } from '../src/gateSwing.ts'
import { gateStyle, hingeDepth } from '../src/gateLeaf.ts'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b)
test('closed portholes request the view beyond the threshold without starting a swing', () => {
  for (const gate of rooms.filter(linkedGate)) {
    const { hall, rooms: sides } = gateFrames(gate)
    const link = { gate, here: hall, there: sides[0], fromHall: true }
    const swing = new GateSwing()
    const p = { ...insideDoor(hall, 2.66), yaw: hall.yaw, pitch: 0 }
    assert.equal(swing.aperture(link, p, 0.016), gateStyle(gate) !== 'salon')
    assert.equal(swing.turn, 0)
  }
})
test('Gate swings retain hinge, orientation and angle through both coordinate systems', () => {
  for (const gate of rooms.filter(linkedGate)) {
    const { hall, rooms: sides } = gateFrames(gate)
    for (const f of sides) {
      const a = { gate, here: hall, there: f, fromHall: true },
        b = { gate, here: f, there: hall, fromHall: false }
      for (const offset of [-0.254, 0, 0.254]) {
        const swing = new GateSwing()
        const p = { ...insideDoor(hall, 0.06), yaw: hall.yaw, pitch: 0.1 }
        p.x += Math.cos(hall.yaw) * offset
        p.z -= Math.sin(hall.yaw) * offset
        assert.ok(swing.aperture(a, p, 0.016))
        assert.equal(swing.turn, 1)
        const q = across(hall, f, p)
        const left = roomOffsets(a, p),
          right = roomOffsets(b, q)
        close(left.side, right.side)
        close(left.depth, right.depth)
        assert.ok(swing.aperture(b, q, 0.016))
        assert.equal(swing.turn, 1)
        for (const angle of [0, 0.25, 0.5, 0.75, 1]) {
          const pivot = pin(f, angle)
          const asHall = doorOffset(hall, across(f, hall, pivot))
          close(asHall.side, 0.55)
          close(asHall.depth, -hingeDepth)
          const handle = {
            ...pivot,
            x: pivot.x + 0.975 * Math.cos(pivot.yaw),
            z: pivot.z - 0.975 * Math.sin(pivot.yaw),
          }
          const v = doorOffset(hall, across(f, hall, handle))
          close(v.side, -doorOffset(f, handle).side)
          close(v.depth, -doorOffset(f, handle).depth)
          if (angle === 1) assert.ok(v.side > 0.55)
        }
        const leave = { ...insideDoor(f, 2.64), yaw: f.yaw + Math.PI, pitch: 0 }
        for (let i = 0; i < 100; i++) swing.aperture(b, leave, 0.016)
        assert.equal(swing.turn, 0)
      }
    }
  }
})

test('walking past a door that swings open leads around the leaf in both directions', () => {
  const gate = rooms.find((c) => linkedGate(c) && c.target === 'bath')
  const { hall, rooms: sides } = gateFrames(gate)
  const f = sides[0]
  const link = { gate, here: f, there: hall, fromHall: false }
  const floor = { clear: () => true }
  for (const direction of [-1, 1])
    for (const speed of [1.5, 4.6])
      for (const rate of [30, 60, 144])
        for (const depth of [0.45, 0.85, 1.2, 1.41]) {
          const swing = new GateSwing()
          const at = (side, d) => ({
            x: f.x + side * Math.cos(f.yaw) + d * Math.sin(f.yaw),
            z: f.z - side * Math.sin(f.yaw) + d * Math.cos(f.yaw),
          })
          const p = { ...at(-2.6 * direction, depth), yaw: 0, pitch: 0 }
          const step = speed / rate
          let done = false
          for (let i = 0; i < 9 / step && !done; i++) {
            const { x, z } = p
            const before = doorOffset(f, p)
            // Keep aiming for the far side, as a visitor or the guidance would.
            const goal = at(2.6 * direction, depth)
            const d = Math.hypot(goal.x - x, goal.z - z)
            p.x += ((goal.x - x) / d) * step
            p.z += ((goal.z - z) / d) * step
            p.yaw = Math.atan2(x - goal.x, z - goal.z)
            swing.constrain(link, p, x, z, floor)
            const after = doorOffset(f, p)
            // Rounding the leaf is a walk, never a jump. Only a leaf that has
            // just come round may push the visitor aside, once.
            if (after.depth > 1.2 && before.depth > 1.2)
              assert.ok(Math.hypot(p.x - x, p.z - z) < step * 2.2 + 0.3)
            swing.aperture(link, p, 1 / rate)
            done = after.side * direction > 2
          }
          assert.ok(done, JSON.stringify({ direction, speed, rate, depth, at: doorOffset(f, p) }))
        }
})

test('the squash court door releases the bottom of the gallery stair on a turn', () => {
  const gate = rooms.find((c) => c.target === 'squash' && c.deck === 7)
  const {
    hall,
    rooms: [here],
  } = gateFrames(gate)
  const link = { gate, here, there: hall, fromHall: false }
  const swing = new GateSwing()
  const p = { ...insideDoor(here, 1.23), yaw: here.yaw, pitch: 0 }
  swing.aperture(link, p, 0.016)
  assert.equal(swing.turn, 1)
  p.yaw -= Math.PI / 2
  for (let i = 0; i < 60; i++) swing.aperture(link, p, 1 / 60)
  assert.equal(swing.turn, 0)
  p.yaw = here.yaw
  swing.aperture(link, p, 0.016)
  assert.equal(swing.turn, 1)
})
