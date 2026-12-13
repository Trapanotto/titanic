import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { materials, release } from '../src/craft.ts'
import { chartFloor } from '../src/floorChart.ts'
import { aSuite } from '../src/aDeck.ts'
import { across, doorOffset, insideDoor, openings } from '../src/aDoors.ts'
import { cutAtDoor } from '../src/doorView.ts'
import { nearGate, gateFrames, linkedGate } from '../src/gateways.ts'
import { rooms, hallId, boilerRooms } from '../src/manifest.ts'
import { Navigator, markHere } from '../src/navigator.ts'

globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement() {
    return {
      getContext() {
        return new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
      },
    }
  },
}
await materials()
const doors = rooms.filter(linkedGate)
const floor = (id, deck, gate) =>
  chartFloor({
    id,
    deck,
    compartment: id === 'boilers' ? gate : undefined,
    tier: id === 'stairs' ? deck - 1 : 0,
  })
test('each public threshold preserves motion, pitch and lateral position on both sides', () => {
  assert.equal(doors.length, 66)
  const errors = []
  for (const gate of doors) {
    const { hall, rooms } = gateFrames(gate)
    for (const front of [hall, ...rooms]) {
      const id = front === hall ? hallId(gate.deck) : gate.target
      const f = floor(id, gate.deck, gate)
      const other = front === hall ? rooms.at(-1) : hall
      for (const offset of [-0.256, 0, 0.256]) {
        const p = { ...insideDoor(front, 0.541), yaw: front.yaw - 0.49, pitch: 0.27 }
        p.x += Math.cos(front.yaw) * offset
        p.z -= Math.sin(front.yaw) * offset
        const label = [gate.key, id, offset]
        if (!f.clear(p.x, p.z)) errors.push([...label, 'approach'])
        const a = nearGate(id, f, p, gate)
        if (!a || a.gate !== gate) {
          errors.push([...label, 'door'])
          continue
        }
        f.threshold = a.here
        f.move(p, -0.603 * Math.sin(front.yaw), -0.603 * Math.cos(front.yaw))
        f.threshold = undefined
        const r = across(front, other, p)
        const q = across(other, front, r)
        const d = doorOffset(other, r)
        if (Math.abs(d.depth - 0.062) > 1e-7 || Math.abs(d.side + offset) > 1e-7) errors.push([...label, d])
        assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 1e-9)
        assert.equal(q.pitch, p.pitch)
        assert.ok(Math.cos(q.yaw - p.yaw) > 0.99999999)
      }
    }
  }
  assert.deepEqual(errors, [])
})

test('after crossing any gate the route to a free point remains available', () => {
  const problems = []
  for (const gate of doors) {
    const { hall, rooms } = gateFrames(gate)
    for (const [door, id] of [[hall, hallId(gate.deck)], ...rooms.map((d) => [d, gate.target])]) {
      const f = floor(id, gate.deck, gate)
      const dest = insideDoor(door, 0.752)
      const mark = markHere(id, dest, undefined, f.tier)
      if (!f.clear(dest.x, dest.z)) continue
      const nav = new Navigator(mark.goal, { ...mark, precise: true })
      const p = insideDoor(door, 0.003)
      f.threshold = door
      for (let i = 0; i < 24 && !nav.reached(id, undefined, p, f.tier); i++) {
        const g = nav.next(id, f, p)
        if (!g) break
        const v = g.toward,
          angle = Math.atan2(p.x - v.x, p.z - v.z)
        f.move(p, -0.066 * Math.sin(angle), -0.066 * Math.cos(angle))
      }
      if (!nav.reached(id, undefined, p, f.tier)) problems.push([gate.key, id, doorOffset(door, p)])
      f.threshold = undefined
    }
  }
  assert.deepEqual(problems, [])
})

test('a mark in one of the six stokeholds requires the right doorway even at identical coordinates', () => {
  const failures = []
  for (const source of boilerRooms)
    for (const destination of boilerRooms) {
      if (source === destination) continue
      const room = floor('boilers', 9, source)
      const mark = markHere('boilers', floor('boilers', 9, destination).spawn, undefined, 0, destination)
      assert.equal(mark.goal.key, destination.key)
      const nav = new Navigator(destination, { ...mark, precise: true })
      const p = { ...room.spawn }
      let id = 'boilers',
        current = source,
        gate = source,
        f = room,
        count = 0
      assert.equal(nav.reached(id, undefined, p, f.tier, current), false)
      for (let i = 0; i < 1500; i++) {
        if (nav.reached(id, undefined, p, f.tier, current)) break
        const link = nearGate(id, f, p, gate)
        f.threshold = link?.here
        const guide = nav.next(id, f, p, current)
        if (!guide) break
        const { x, z } = guide.toward
        p.yaw = Math.atan2(p.x - x, p.z - z)
        f.move(p, -0.087 * Math.sin(p.yaw), -0.087 * Math.cos(p.yaw))
        if (link && doorOffset(link.here, p).depth <= 0) {
          Object.assign(p, across(link.here, link.there, p))
          f.threshold = undefined
          gate = link.gate
          id = link.to
          f = floor(id, 9, gate)
          current = id === 'boilers' ? gate : undefined
          count++
        }
      }
      if (current !== destination || count !== 2 || !nav.reached(id, undefined, p, 0, current))
        failures.push([source.title, destination.title, id, p, count])
      f.threshold = undefined
    }
  assert.deepEqual(failures, [])
})

test('the oblique camera clips the door backing while preserving both horizontal and vertical sight lines', () => {
  for (const yaw of [0, 0.46, -0.67]) {
    const camera = new PerspectiveCamera(68, 1.7, 0.044, 5400)
    camera.position.set(0.18, 1.62, 1.124)
    camera.rotation.set(0.17, yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    const aim = new Vector3(0.691, 2.17, -4.6)
    const before = aim.clone().project(camera)
    const ok = cutAtDoor(camera, new Vector3(0, 0, -1), new Vector3(0, 0, 0))
    assert.ok(ok)
    const after = aim.project(camera)
    assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < 1e-9)
    assert.ok(after.z > -1 && after.z < 1)
    assert.ok(new Vector3(0, 1.5, 0.005).project(camera).z < -1)
    assert.ok(new Vector3(0, 1.5, -0.005).project(camera).z > -1)
  }
})

test('paired A and B deck passages preserve the world camera and can be walked in both directions', () => {
  const root = new Group()
  for (const base of ['lounge', 'smoking', 'restaurant']) {
    const area = aSuite(root, [], base)
    const twin = openings[base].next
    for (const id of [base, twin]) {
      const door = openings[id]
      const p = { ...insideDoor(door, 0.09), yaw: door.yaw + 0.27, pitch: -0.15 }
      const f = area.rooms[id].floor
      assert.ok(f.clear(p.x, p.z))
      f.move(p, -0.146 * Math.sin(door.yaw), -0.146 * Math.cos(door.yaw))
      const eye = () => new Vector3(p.x, 0, p.z)
      const old = area.rooms[id].node.localToWorld(eye())
      const a = area.cross(id, f, p)
      assert.equal(a?.id, door.next)
      assert.ok(a.node.localToWorld(eye()).distanceTo(old) < 1e-8)
      assert.equal(p.pitch, -0.15)
      assert.ok(a.floor.clear(p.x, p.z))
    }
  }
  release(root)
})
