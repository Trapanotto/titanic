import assert from 'node:assert/strict'
import test from 'node:test'
import { breadthAt } from '../src/beam.ts'
import { levels } from '../src/catalog.ts'
import { deckBays } from '../src/deckBays.ts'
import { gateFrames, nearGate } from '../src/gateways.ts'
import { deckDoors, weatherDeck } from '../src/hull.ts'
import { sashZ } from '../src/insidePane.ts'
import { layouts, rooms, deckPortal, footprint, hallId, passageEnd } from '../src/manifest.ts'
import { facingDoor, floorPlan, localRoom } from '../src/passages.ts'
import { across, insideDoor } from '../src/aDoors.ts'

test('Every booked cell has a distinct footprint and every fitted lower-deck room fits at both hull frames', () => {
  assert.equal(rooms.length, 1289)
  for (const [deck, cells] of layouts.entries()) {
    const occupied = cells.filter((c) => c.kind)
    for (const [i, c] of occupied.entries()) {
      const a = footprint(c)
      assert.ok(a.high > a.low && a.right > a.left, c.key)
      for (const other of occupied.slice(i + 1)) {
        const b = footprint(other)
        const dx = Math.min(a.right, b.right) - Math.max(a.left, b.left)
        const dz = Math.min(a.high, b.high) - Math.max(a.low, b.low)
        assert.ok(dx < 1e-6 || dz < 1e-6, [c.key, other.key, dx, dz])
      }
      if (deck < 2 || c.target) continue
      for (const x of [a.left, a.right]) {
        assert.ok(Math.max(Math.abs(a.low), Math.abs(a.high)) <= breadthAt(x, levels[deck]), c.key)
      }
    }
  }
})

test('32 side doors have one exact opposite threshold and a walkable connection past the adjoining rooms', () => {
  let count = 0
  for (const d of [0, 1]) {
    const id = d ? 'promenade' : 'boat'
    const outer = weatherDeck(id)
    const hall = floorPlan(d)
    const gates = layouts[d].filter(deckPortal)
    assert.equal(deckDoors(id).length, gates.length)
    for (const c of gates) {
      const [door] = deckDoors(id).filter((q) => q.gateKey === c.key)
      const {
        hall: from,
        rooms: [to],
      } = gateFrames(c)
      assert.equal(door.x, c.x)
      assert.equal(Math.sign(door.z), c.side)
      assert.equal(c.side, c.dir)
      assert.equal(from.z, c.side * passageEnd)
      assert.ok(Math.abs(from.x - to.x) < 1e-9)
      const p = { x: c.x, z: c.side * 6, yaw: from.yaw, pitch: 0 }
      const end = insideDoor(from, 0.69)
      hall.move(p, 0, end.z - p.z)
      assert.ok(Math.abs(p.z - end.z) < 1e-6, c.key)
      assert.equal(localRoom(d, p), undefined)
      assert.equal(facingDoor(d, p), c)
      const link = nearGate(hallId(d), hall, p)
      assert.equal(link?.gate, c)
      const outside = { ...insideDoor(to, 0.68), yaw: to.yaw, pitch: 0 }
      assert.ok(outer.clear(outside.x, outside.z))
      assert.equal(nearGate(id, outer, outside)?.gate, c)
      const inside = across(to, from, outside)
      assert.ok(Math.abs(inside.x - c.x) < 1e-6)
      for (const bay of deckBays.filter(
        (b) => b.deck === d && b.side === c.side && (b.room || b.id === hallId(d)),
      )) {
        // Windows and doors must apply the same translation to an observer, but
        // for the 162 mm by which the slimmer door stands closer to the wall.
        const shift = sashZ(c.side, bay.room) - (bay.z + c.side * 0.19)
        assert.ok(Math.abs(shift - (from.z - to.z)) < 0.1621, c.key + ' ' + bay.id)
      }
      count++
    }
  }
  assert.equal(count, 32)
})

test('The engineers’ smoking room has its own starboard window, tank wall and passage door', () => {
  const c = layouts[0].find((r) => r.kind === 'engineers')
  const tank = layouts[0].find((r) => r.kind === 'tank' && r.side === 1)
  const door = layouts[0].find((r) => deckPortal(r) && r.side === 1 && Math.abs(r.x - c.x - c.w) < 0.001)
  assert.equal(c.side, 1)
  assert.equal(c.dir, c.side)
  assert.ok(Math.abs(footprint(tank).right - footprint(c).left) < 1e-6)
  assert.equal(deckBays.find((b) => b.room === c)?.x, c.x)
  const f = floorPlan(0)
  const p = { x: door.x, z: passageEnd - 0.6, yaw: 0, pitch: 0 }
  f.move(p, c.x - p.x, 0)
  assert.equal(localRoom(0, p), undefined)
  assert.ok(p.x > footprint(c).right)
  f.move(p, 0, 6 - p.z)
  f.move(p, c.x - p.x, 0)
  p.yaw = Math.PI
  assert.equal(facingDoor(0, p), c)
  assert.equal(nearGate('hall0', f, p), undefined)
  f.move(p, 0, 3.31)
  assert.equal(localRoom(0, p), c)
  f.move(p, 0, -3.31)
  assert.equal(localRoom(0, p), undefined)
})

test('Navigation and captain occupy starboard and the operators live alongside the wireless room', () => {
  const byName = (name) => layouts[0].find((c) => c.title === name)
  for (const name of ['Navigationszimmer', 'Kapitänskajüte']) assert.equal(byName(name).side, 1)
  const radio = layouts[0].find((c) => c.target === 'wireless')
  assert.equal(byName('Funkerkabine').x, radio.x)
  assert.ok(Math.abs(byName('Funkerkabine').z) < 6)
})

test('All exterior viewing positions remain clear of chairs and deckhouse edges', () => {
  const decks = [weatherDeck('boat'), weatherDeck('promenade')]
  for (const b of deckBays) {
    assert.ok(decks[b.deck].clear(b.x, b.z + b.side * 1.1), [b.id, b.side, b.x])
  }
})

test('The D-deck infirmary faces the service side. E-deck passenger cabins use the starboard passage.', () => {
  const d = layouts[4]
  assert.ok(d.filter((c) => c.kind === 'hospital').every((c) => c.side === 1))
  assert.equal(d.find((c) => c.title === 'Anrichte zweiter Klasse').side, -1)
  const e = layouts[5]
  const cabins = e.filter((c) => c.kind === 'class1' || c.kind === 'class2')
  assert.equal(cabins.length, 31)
  assert.ok(cabins.every((c) => c.side === 1))
  assert.equal(e.find((c) => c.target === 'stairs').side, 1)
  assert.equal(e.find((c) => c.title === 'Ingenieursmesse').side, -1)
  assert.ok(e.filter((c) => c.title === 'Matrosen').every((c) => c.side === -1))
})
