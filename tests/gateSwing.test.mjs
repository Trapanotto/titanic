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
