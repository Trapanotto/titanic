import test from 'node:test'
import assert from 'node:assert/strict'
import { assignments } from '../src/assignments.ts'
import { rememberTour, restoreTour } from '../src/tourMemory.ts'
import { roomSound } from '../src/roomSounds.ts'
import { byDesk, deskStyle, keepsake } from '../src/keepsakes.ts'
import { rooms } from '../src/manifest.ts'
import { routine, dwell } from '../src/routines.ts'

for (const m of assignments)
  test(m.id + ' keeps every station through save and resume', () => {
    let r = new m.route()
    for (let i = 0; i < m.count; i++) {
      const { point, answer, options } = r.task
      assert.ok(options[answer])
      assert.ok(r.station(point.id, point, point.tier)?.ready)
      assert.equal(r.station(point.id, point, point.tier + 1), undefined)
      assert.ok(!r.station(point.id, { ...point, yaw: point.yaw + Math.PI }, point.tier)?.ready)
      const saved = restoreTour({ tour: rememberTour(r) })
      assert.ok(saved instanceof m.route)
      assert.equal(saved.index, i)
      assert.equal(saved.task, r.task)
      r = saved.following()
    }
    assert.equal(r, undefined)
    assert.equal(restoreTour({ tour: { kind: m.id, index: m.count } }), undefined)
  })
test('desk items are only available inside the cabin facing the desk', () => {
  const cabins = rooms.filter((c) => c.kind === 'class1' && c.number)
  assert.equal(new Set(cabins.map(deskStyle)).size, 4)
  for (const c of cabins) {
    const yaw = c.dir === 1 ? Math.PI : 0
    const z = c.z + 2.4 * c.dir
    assert.ok(byDesk(c, { z, yaw }))
    assert.ok(!byDesk(c, { z, yaw: yaw + Math.PI }))
    assert.ok(!byDesk(c, { z: c.z, yaw }))
    assert.match(keepsake(c), /Brief aus/)
  }
})
test('service, night watch and local sound follow the selected time', () => {
  assert.ok(dwell('steward', 'evening') < dwell('steward', 'day'))
  assert.ok(dwell('officer', 'night') > dwell('officer', 'day'))
  assert.notEqual(routine('worker', 'day', 0, 0), routine('worker', 'day', 0, 10))
  const day = { period: 'day', cabin: false }
  assert.equal(roomSound('restaurant', false, day), 'china')
  assert.equal(roomSound('restaurant', false, { ...day, period: 'night' }), undefined)
  assert.equal(roomSound('library', false, day), 'paper')
  assert.equal(roomSound('engine', false, day), 'valve')
  assert.equal(roomSound('passage', true, { ...day, cabin: true }), 'creak')
})
