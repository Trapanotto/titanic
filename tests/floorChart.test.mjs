import { test } from 'node:test'
import assert from 'node:assert/strict'
import { charts, chartFloor, chartRoute } from '../src/floorChart.ts'
import { bathStops } from '../src/bathStops.ts'
import { materials } from '../src/craft.ts'
import { hallId, rooms, code } from '../src/manifest.ts'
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
test('all 63 floor charts return a usable mark and separate tiers at identical coordinates', () => {
  assert.equal(new Set(charts.map((s) => s.id + '/' + s.tier)).size, 63)
  const failures = []
  for (const sheet of charts) {
    const f = chartFloor(sheet)
    assert.equal(f.tier, sheet.tier)
    assert.equal(chartFloor(sheet), f)
    const mark = chartRoute(sheet, f.spawn)?.m
    if (!mark || mark.id !== sheet.id || mark.tier !== sheet.tier) failures.push(sheet.title)
    assert.equal(chartRoute(sheet, { x: f.region[0], z: f.region[3] }), undefined)
  }
  assert.deepEqual(failures, [])
})
test('free route previews guide around the pool edge and past furniture on both sides of each deck', () => {
  const pool = charts.find((c) => c.id === 'pool')
  assert.equal(chartRoute(pool, { x: 0, z: 0 }), undefined)
  for (const p of bathStops) {
    const sheet = charts.find((c) => c.id === p.id)
    const r = chartRoute(sheet, p)
    assert.ok(r, p.name)
    assert.equal(r.m.label, p.name)
    assert.ok(r.line.every((q) => chartFloor(sheet).clear(q.x, q.z)))
  }
  for (const n of ['A03', 'B16', 'C41', 'D31', 'E27', 'F34', 'G12']) {
    const room = rooms.find((c) => c.number && code(c) === n)
    assert.ok(room, n)
    const sheet = charts.find((c) => c.id === hallId(room.deck))
    const r = chartRoute(sheet, { x: room.x, z: room.z + room.dir * 0.95 })
    assert.equal(r?.m.room, room.key, n)
    assert.ok(r.line.length > 2)
  }
})
