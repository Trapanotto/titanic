import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layouts, rooms, berths, trunks, hallId, roomByKey } from '../src/manifest.ts'
import { places, levels } from '../src/catalog.ts'
import { crossing, floorPlan, localRoom, facingDoor } from '../src/passages.ts'
import { fit } from '../src/fitout.ts'
import { materials, Craft } from '../src/craft.ts'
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
test('all cabin numbers, duplicate keys and public entrances', () => {
  assert.equal(roomByKey.size, rooms.length)
  assert.equal(rooms.filter((c) => c.number).length, 840)
  for (const [d, deck] of layouts.entries()) {
    const numbered = deck.filter((c) => c.number)
    assert.equal(numbered.length, berths[d])
    assert.equal(new Set(numbered.map((c) => c.number)).size, numbered.length)
  }
  for (const p of places)
    if (p.id !== 'road')
      assert.ok(
        layouts[p.deck].some((c) => c.target === p.id),
        p.id,
      )
})
test('every doorway has a clear walking path from the cross passage through its threshold and back', () => {
  for (const [d, deck] of layouts.entries()) {
    const f = floorPlan(d)
    for (const c of deck.filter((c) => c.kind)) {
      const p = { x: 33.71, z: c.side * 6, yaw: c.dir === 1 ? Math.PI : 0, pitch: 0 }
      if (!c.target) fit(c, new Craft(), true, (x, z, w, h) => f.add(c.x - x * c.dir, c.z - z * c.dir, w, h))
      f.move(p, c.x - p.x, 0)
      assert.ok(Math.abs(p.x - c.x) < 0.01, c.key + ' path')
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
        f.move(p, 0, c.side * 6 - p.z)
        assert.ok(Math.abs(p.z - 6 * c.side) < 0.01, c.key + ' exit')
      }
    }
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
