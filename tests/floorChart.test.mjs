import { test } from 'node:test'
import assert from 'node:assert/strict'
import { charts, chartFloor, chartRoute, pinData, restorePins } from '../src/floorChart.ts'
import { tourStops } from '../src/tourStops.ts'
import { checkpoint, resumeFloor, savedView } from '../src/preferences.ts'
import { bathStops } from '../src/bathStops.ts'
import { Group } from 'three'
import { interior } from '../src/rooms.ts'
import { place } from '../src/catalog.ts'
import { materials, release } from '../src/craft.ts'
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
test('89 location choices use 89 floor plans and distinguish each boiler room and gallery', () => {
  assert.equal(new Set(charts.map(chartFloor)).size, 89)
  assert.equal(charts.length, 89)
  const failures = []
  for (const sheet of charts) {
    const f = chartFloor(sheet)
    assert.equal(f.tier, sheet.tier)
    assert.equal(chartFloor(sheet), f)
    const mark = chartRoute(sheet, f.spawn)?.m
    if (sheet.compartment) assert.equal(mark?.goal.key, sheet.compartment.key)
    assert.deepEqual(restorePins(JSON.parse(JSON.stringify([pinData(mark)]))), [mark], sheet.title)
    if (!mark || mark.id !== sheet.id || mark.tier !== sheet.tier) failures.push(sheet.title)
    assert.equal(chartRoute(sheet, { x: f.region[0], z: f.region[3] }), undefined)
  }
  assert.deepEqual(failures, [])
})
test('free route previews guide around the pool edge and past furniture on both sides of each deck', () => {
  const pool = charts.find((c) => c.id === 'pool')
  assert.equal(chartRoute(pool, { x: 0, z: 0 }), undefined)
  assert.equal(tourStops.length, bathStops.length + 26 + 56 + 50)
  assert.ok(tourStops.find((s) => s.name === 'Ruderhaus' && s.id === 'bridge'))
  for (const p of tourStops) {
    const sheet = charts.find((c) => c.id === p.id && (!c.compartment || c.compartment === p.goal))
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

test('restaurant plan retains the walking scene layout without its decorative meshes', () => {
  const root = new Group()
  try {
    const plan = chartFloor(charts.find((c) => c.id === 'restaurant'))
    const scene = interior(root, place('restaurant'), [])
    assert.deepEqual(plan.region, scene.region)
    assert.deepEqual(plan.spawn, scene.spawn)
    assert.deepEqual(plan.blocks, scene.blocks)
    const positions = (f) => f.seats.map(({ x, z, yaw }) => [x, z, yaw])
    assert.deepEqual(positions(plan), positions(scene))
    assert.ok(scene.seats.some((seat) => seat.taken))
    assert.ok(!plan.seats.some((seat) => seat.taken))
  } finally {
    release(root)
  }
})

test('checkpoints resolve all walkways, the lookout and intermediate stair landings from the entrance', () => {
  for (const sheet of charts.filter((q) => q.tier !== 0)) {
    const floor = chartFloor(sheet)
    const mark = chartRoute(sheet, floor.spawn).m
    const saved = savedView(JSON.parse(JSON.stringify(checkpoint(mark, floor.spawn))))
    assert.ok(saved, sheet.title)
    const entry = chartFloor(
      charts.find(
        (q) =>
          q.id === sheet.id &&
          q.compartment === sheet.compartment &&
          q.tier === (sheet.id === 'stairs' ? mark.goal.deck - 1 : 0),
      ),
    )
    assert.equal(resumeFloor(entry, saved), floor, sheet.title)
    assert.equal(resumeFloor(entry, { ...saved, tier: 900 }), undefined)
    assert.equal(resumeFloor(entry, { ...saved, x: floor.region[0] }), undefined)
  }
})

test('stale or invalid pins cannot inject labels or drop other saved points', () => {
  const sheet = charts.find((c) => c.id === 'pool')
  const mark = chartRoute(sheet, { x: -3.71, z: -4.85 }).m
  const pin = pinData(mark)
  assert.deepEqual(
    restorePins([
      null,
      { ...pin, key: 'missing' },
      { ...pin, tier: 1 },
      pin,
      { ...pin, x: Infinity },
      { ...pin, id: 'unknown' },
      { ...pin, label: '<b>test</b>' },
    ]),
    [mark],
  )
})
