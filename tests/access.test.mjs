import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layouts, rooms, berths, trunks, hallId, roomByKey, halfLength } from '../src/manifest.ts'
import { places, levels } from '../src/catalog.ts'
import { cabinDoors, crossing, floorPlan, localRoom, facingDoor } from '../src/passages.ts'
import { apartments, onHall, suiteView, aisle, turnAft, walkline, service, parlour } from '../src/parlours.ts'
import { suiteInterior } from '../src/suite.ts'
import { fit } from '../src/fitout.ts'
import { Group } from 'three'
import { interior } from '../src/rooms.ts'
import { cInterior } from '../src/cSuite.ts'
import { cRooms, crossC, linenC, bathDoor } from '../src/cSuitePlan.ts'
import { materials, release, Craft } from '../src/craft.ts'
import { approach, landing } from '../src/pilot.ts'
import { Swim } from '../src/swim.ts'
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
test('turning on a sill changes room and door sound only once in each direction', () => {
  for (const title of ['Privatbad des Kapitäns', 'Vierter Offizier']) {
    const room = layouts[0].find((c) => c.title === title)
    let previous
    const sequence = [0.01, 0.08, 0.054, 0.07, 0.02, -0.01, 0.033, -0.18].map((depth) => {
      const p = { x: room.x, z: room.z + room.dir * depth, yaw: 0, pitch: 0 }
      previous = localRoom(0, p, previous)
      return previous === room
    })
    assert.deepEqual(sequence, [false, true, true, true, true, false, false, false])
  }
})
test('both passage sides keep their door spacing, including public and service entrances', () => {
  for (const [d, cells] of layouts.entries()) {
    for (const side of [-1, 1]) {
      const xs = cells.filter((c) => c.side === side && c.kind && onHall(c)).map((c) => c.x)
      xs.push(-halfLength[d], halfLength[d])
      xs.sort((a, b) => a - b)
      const limit = d >= 8 ? 25.1 : d === 0 || d === 7 ? 17.5 : 15.1
      for (let i = 1; i < xs.length; i++)
        assert.ok(xs[i] - xs[i - 1] <= limit, [d, side, xs[i - 1], xs[i]].join('/'))
    }
  }
})
test('cabin leaves stay installed beyond 38 m and close independently after passage', () => {
  const group = new Group()
  const leaves = cabinDoors(group, 1)
  const cells = layouts[1].filter((c) => c.kind && c.kind !== 'gate' && onHall(c))
  const first = cells[0],
    last = cells.find((c) => Math.abs(c.x - first.x) > 50)
  assert.ok(last)
  assert.equal(leaves.doors.size, cells.length)
  const snapshot = () => group.children.flatMap((o) => o.children.map((m) => m.instanceMatrix.array.slice()))
  const initial = snapshot()
  leaves.update(first, first.z, 0.25)
  assert.equal(leaves.doors.get(first).phase, 1)
  assert.equal(leaves.doors.get(last).phase, 0)
  assert.notDeepEqual(snapshot(), initial)
  leaves.update(last, last.z, 0.16)
  assert.ok(leaves.doors.get(first).phase > 0 && leaves.doors.get(first).phase < 1)
  assert.equal(leaves.doors.get(last).phase, 1)
  leaves.update(undefined, last.z, 1)
  assert.deepEqual(snapshot(), initial)
  release(group)
})
test('all cabin numbers, duplicate keys and public entrances', () => {
  assert.equal(roomByKey.size, rooms.length)
  assert.equal(rooms.filter((c) => c.number).length, 840)
  for (const [d, deck] of layouts.entries()) {
    const numbered = deck.filter((c) => c.number)
    assert.equal(numbered.length, berths[d])
    assert.equal(new Set(numbered.map((c) => c.number)).size, numbered.length)
  }
  for (const p of places)
    if (p.id === 'suite')
      assert.ok(layouts[p.deck].some((c) => c.deck === 2 && c.area === 'salon' && c.number === 51))
    else if (p.id !== 'road')
      assert.ok(
        layouts[p.deck].some((c) => c.target === p.id),
        p.id,
      )
})
test('every doorway has a clear walking path from the cross passage through its threshold and back', () => {
  let mirrors = 0
  for (const [d, deck] of layouts.entries()) {
    const f = floorPlan(d)
    if (d === 2 || d === 3)
      for (const s of [-1, 1]) {
        const fitted = new Craft()
        const build = d === 2 ? suiteInterior : cInterior
        build(fitted, s, new Set(), new Set(), f)
        mirrors += fitted.panes.length
      }
    for (const c of deck.filter((c) => c.kind && onHall(c))) {
      const p = { x: 33.71, z: c.side * 6, yaw: c.dir === 1 ? Math.PI : 0, pitch: 0 }
      if (!c.target && !c.area) {
        const fitted = new Craft()
        fit(c, fitted, true, (x, z, w, h) => f.add(c.x - x * c.dir, c.z - z * c.dir, w, h))
        mirrors += fitted.panes.length
      } else if (c.target === 'cabin') {
        const scene = new Group()
        interior(
          scene,
          places.find((p) => p.id === 'cabin'),
          [],
        )
        scene.traverse((node) => {
          if (node.userData.lookingGlass) mirrors++
        })
        release(scene)
      }
      if (d === 2 && c.x < 24) {
        f.move(p, 24 - p.x, 0)
        f.move(p, 0, aisle * c.side - p.z)
        if (c.x < turnAft) {
          f.move(p, 6.66 - p.x, 0)
          f.move(p, 0, 6 * c.side - p.z)
        }
      }
      const origin = p.z
      f.move(p, c.x - p.x, 0)
      assert.ok(Math.abs(p.x - c.x) < 0.01, c.key + ' path')
      if (c.target === 'boat' || c.target === 'promenade') {
        f.move(p, 0, c.z - c.dir * 1.2 - p.z)
        assert.ok(Math.abs(c.z - p.z - c.dir * 1.2) < 0.01, c.key + ' side passage')
      }
      assert.equal(facingDoor(d, p), c, c.key + ' door')
      f.move(p, 0, 2.25 * c.dir)
      if (c.target) {
        const move = approach(hallId(d), p, undefined, c, new Set(), '')
        assert.equal(move.near, true, c.key)
        const out = landing(hallId(d), p, c.target, c)
        assert.ok(out && f.clear(out.x, out.z))
      } else {
        assert.equal(localRoom(d, p), c, c.key + ' enter')
        assert.ok(Math.abs(p.z - c.z) > 0.94, c.key + ' threshold')
        f.move(p, 0, origin - p.z)
        assert.ok(Math.abs(p.z - origin) < 0.01, c.key + ' exit')
      }
    }
  }
  assert.equal(
    mirrors,
    523 +
      rooms.filter((r) => r.kind === 'class3' && !r.target && !r.area).length +
      // The folding washstands of the second class have a glass of their own.
      rooms.filter((r) => r.kind === 'class2' && !r.target && !r.area).length +
      rooms.filter((r) => r.kind === 'wash' && r.title.startsWith('Waschraum')).length +
      rooms.filter((r) => r.kind === 'barber').length * 2,
    'actual mirror panes across all cabins and public suites',
  )
})
test('both B-deck apartments connect all ten spaces, the passageway and promenade by foot', () => {
  const f = floorPlan(2)
  for (const s of [-1, 1]) {
    const k = new Craft()
    suiteInterior(k, s, new Set(), new Set(), f)
    assert.equal(k.panes.length, 4)
    assert.ok(k.seats.length >= 27)
    for (const c of apartments(s)) {
      const p = suiteView(c)
      assert.ok(f.clear(p.x, p.z), c.key + ' spawn ' + JSON.stringify(p))
      assert.equal(localRoom(2, p)?.key, c.key)
    }
    const p = { x: parlour, z: s * aisle, yaw: 0, pitch: 0 }
    function move(x, z, area) {
      f.move(p, x - p.x, s * z - p.z)
      assert.ok(
        Math.hypot(p.x - x, p.z - s * z) < 0.01,
        area + ' ' + x + ' ' + z + ' from ' + JSON.stringify(p),
      )
      assert.equal(localRoom(2, p)?.area, area)
    }
    move(parlour, walkline, 'salon')
    move(parlour, 11.83, 'gallery')
    move(8.57, 11.83, 'gallery')
    move(21.84, 11.83, 'gallery')
    move(24, 11.83, 'boarding')
    move(24, 6, undefined)
    move(24, 11.83, 'boarding')
    move(21.84, 11.83, 'gallery')
    move(parlour, 11.83, 'gallery')
    move(parlour, walkline, 'salon')
    move(16.895, walkline, 'front')
    move(service, walkline, 'passage')
    move(service, 8.24, 'bath')
    move(service, walkline, 'passage')
    for (const [area, x] of [
      ['dresser', 14.42],
      ['wc', service],
      ['closet', 12.16],
    ]) {
      move(x, walkline, 'passage')
      move(x, 5.32, area)
      move(x, walkline, 'passage')
    }
    move(9.685, walkline, 'rear')
    move(9.685, aisle, undefined)
    move(16.895, aisle, undefined)
    move(16.895, walkline, 'front')
    move(parlour, walkline, 'salon')
    move(parlour, aisle, undefined)
  }
})
test('C-deck suites connect both bedrooms to the parlour, wardrobe rooms, bath and WC', () => {
  for (const side of [-1, 1]) {
    const rooms = cRooms(side)
    const k = new Craft(),
      f = floorPlan(3)
    cInterior(k, side, new Set(), new Set(), f)
    assert.equal(k.panes.length, 4)
    assert.ok(k.seats.length >= 8)
    for (const c of rooms) {
      assert.ok(layouts[3].some((slot) => slot.key === c.key))
      for (const look of ['', 'spiegel']) {
        const p = suiteView(c, look)
        assert.ok(f.clear(p.x, p.z), c.key + ' ' + look + ' ' + JSON.stringify(p))
        assert.equal(localRoom(3, p)?.key, c.key)
      }
    }
    const [salon, front, rear] = rooms
    const p = { x: salon.x, z: 6 * side, yaw: 0, pitch: 0 }
    function reach(x, z, area) {
      f.move(p, x - p.x, side * z - p.z)
      assert.ok(
        Math.hypot(p.x - x, p.z - side * z) < 0.01,
        area + ' ' + x + ' ' + z + ' from ' + JSON.stringify(p),
      )
      assert.equal(localRoom(3, p)?.area, area)
    }
    reach(salon.x, crossC, 'salon')
    reach(front.x, crossC, 'front')
    reach(front.x, linenC, 'front')
    reach(14.13, linenC, 'dresser')
    reach(front.x, linenC, 'front')
    reach(front.x, crossC, 'front')
    reach(bathDoor, crossC, 'passage')
    reach(bathDoor, 11.673, 'bath')
    reach(14.42, 11.673, 'wc')
    reach(bathDoor, 11.673, 'bath')
    reach(bathDoor, crossC, 'passage')
    reach(rear.x, crossC, 'rear')
    reach(rear.x, linenC, 'rear')
    reach(12.45, linenC, 'closet')
    reach(rear.x, linenC, 'rear')
    reach(rear.x, 6, undefined)
    reach(front.x, 6, undefined)
    reach(front.x, crossC, 'front')
    reach(salon.x, crossC, 'salon')
    reach(salon.x, 6, undefined)
  }
})
test('two stairwells, both directions, every landing', () => {
  const floors = levels.map((_, i) => floorPlan(i))
  for (const mid of trunks)
    for (const direction of [-1, 1]) {
      let d = direction > 0 ? 0 : 9
      const p = { x: mid + direction * 3.6, z: 6 }
      while (d + direction >= 0 && d + direction < 10) {
        const begin = d,
          side = Math.min(d, d + direction) % 2 ? -1 : 1
        floors[d].move(p, 0, side * 1.31 - p.z)
        assert.ok(Math.abs(p.z - side * 1.31) < 0.01, 'entrance ' + d)
        let y = levels[d]
        for (let step = 0; step < 72; step++) {
          floors[d].move(p, -direction * 0.1, 0)
          d = crossing(p.x, p.z, d)
          const next = floors[d].height(p.x, p.z)
          assert.ok(Math.abs(y - next) < 0.12)
          y = next
        }
        assert.equal(d, begin + direction)
        assert.equal(y, levels[d])
        floors[d].move(p, 0, -6 - p.z)
        floors[d].move(p, 7.2 * direction, 0)
        assert.ok(Math.abs(p.x - mid - direction * 3.6) < 0.01)
      }
    }
})
test('jump across railing and swim without entering ship', () => {
  const p = { x: 0, z: 12.71, yaw: 0, pitch: 0 }
  const s = new Swim(p, levels[0])
  for (let i = 0; i < 720; i++) s.update(p, 1 / 60, i / 60, 0, -0.05, false, { tone() {} })
  assert.ok(s.impact > 2 && s.impact < 2.6)
  assert.ok(p.z > 14.94 && s.height < 1)
})
