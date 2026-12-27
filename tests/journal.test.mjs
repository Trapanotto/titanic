import test from 'node:test'
import assert from 'node:assert/strict'
import { Journal, experiences } from '../src/journal.ts'
import { tourStops } from '../src/tourStops.ts'
import { rooms } from '../src/manifest.ts'

test('every place in the journal can be walked to', () => {
  assert.equal(new Set(experiences.map((e) => e.key)).size, experiences.length)
  for (const e of experiences) {
    if (e.stop)
      assert.ok(
        tourStops.some((s) => s.name === e.stop),
        e.stop,
      )
    if (e.target)
      assert.ok(
        rooms.some((r) => r.target === e.target),
        e.target,
      )
  }
})
test('an experience is written up once, in the order it happened', () => {
  const j = new Journal(undefined)
  assert.equal(j.note('gym', 'helm'), undefined)
  assert.equal(j.note('pool', 'pool')?.key, 'pool')
  assert.equal(j.note('bridge', 'helm')?.key, 'helm')
  assert.equal(j.note('bridge', 'helm'), undefined)
  assert.deepEqual(
    j.written().map((e) => e.key),
    ['pool', 'helm'],
  )
  assert.equal(j.open().length, experiences.length - 2)
})
test('a damaged save does not break the journal', () => {
  assert.deepEqual(new Journal('x').done, [])
  assert.deepEqual(new Journal([1, null, 'helm', 'helm', 'gone', {}]).done, ['helm'])
})

test('promenade wishes lead to the nearby door on the correct side', () => {
  for (const key of ['dog', 'top']) {
    const wish = experiences.find((e) => e.key === key)
    const point = tourStops.find((s) => s.name === wish.stop)
    assert.equal(point.id, 'promenade')
    assert.equal(point.goal.side, Math.sign(point.z))
    const entrances = rooms.filter((c) => c.target === point.id && c.side === point.goal.side)
    assert.equal(Math.abs(point.goal.x - point.x), Math.min(...entrances.map((c) => Math.abs(c.x - point.x))))
  }
})
