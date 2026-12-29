import test from 'node:test'
import assert from 'node:assert/strict'
import { goldTurns, seaBearing, seaHint, seaRoute, strokes } from '../src/seaRoute.ts'

test('All three survivors can reach the ship and the landing ends play', () => {
  const path = [18, 12, 6, 0, 1, 2, 8, 14, 15, 21, 15, 16, 17, 11, 5]
  const route = seaRoute([...path, 4])
  assert.equal(route.arrived, true)
  assert.equal(route.rescued, 3)
  assert.deepEqual(route.path, path)
  assert.equal(route.canRow(11), false)
  assert.equal(seaRoute(path.slice(0, 9)).rescued, 1)
})
test('Ice, edges, repeated visits and fatigue', () => {
  assert.equal(seaRoute([]).canRow(23), false)
  assert.equal(seaRoute([18]).canRow(19), false)
  const route = seaRoute([18, 12, 6, 0, ...Array(strokes).fill([6, 0]).flat()])
  assert.equal(route.rescued, 1)
  assert.equal(route.left, 0)
  assert.equal(route.canRow(0), false)
})

test('Course tips lead to all three rescues and detect a stranded boat', () => {
  let route = seaRoute([])
  const length = seaHint(route).distance
  for (let i = 0; i < length; i++) {
    const advice = seaHint(route)
    assert.equal(advice.rescued, 3)
    assert.equal(advice.distance, length - i)
    assert.ok(route.canRow(advice.next))
    route = seaRoute([...route.path, advice.next])
  }
  assert.ok(route.arrived)
  assert.equal(route.rescued, 3)
  assert.equal(seaHint(route), undefined)
  assert.equal(seaHint(seaRoute(Array(8).fill([18, 24]).flat())), undefined)
})

test('Fog signals point to remaining lights and then the ship', () => {
  assert.deepEqual(seaBearing(seaRoute([])), { dx: 0, dy: -4, distance: 4, ship: false })
  const path = [18, 12, 6, 0, 1, 2, 8, 14, 15, 21, 15, 16, 17]
  assert.deepEqual(seaBearing(seaRoute(path.slice(0, 4))), { dx: 3, dy: 3, distance: 6, ship: false })
  assert.deepEqual(seaBearing(seaRoute(path)), { dx: 0, dy: -2, distance: 2, ship: true })
  assert.equal(seaBearing(seaRoute([...path, 11, 5])), undefined)
})

test('Currents move one extra square on a single stroke and survive replay', () => {
  const route = seaRoute([28], true)
  assert.equal(route.boat, 22)
  assert.equal(route.canRow(28), false)
  assert.equal(route.rescued, 1)
  assert.equal(route.left, 12)
  assert.deepEqual(route.path, [28])
  let current = seaRoute([], true)
  for (let i = 0; i < 13 && !current.arrived; i++) {
    const advice = seaHint(current)
    assert.equal(advice.rescued, 3)
    current = seaRoute([...current.path, advice.next], true)
  }
  assert.ok(current.arrived)
  assert.equal(current.rescued, 3)
})

test('Ice channels close for a stroke and course planning accounts for their cycle', () => {
  let r = seaRoute([], 'tide')
  assert.equal(r.channel(16), 0)
  assert.equal(r.channel(25), 2)
  assert.equal(seaRoute([26, 25], 'tide').channel(25), 0)
  assert.ok(seaRoute([26, 25], 'tide').canRow(24))
  assert.equal(seaRoute([26], 'tide').canRow(20), false)
  for (let i = 0; i < 19; i++) {
    const hint = seaHint(r)
    assert.equal(hint.distance, 19 - i)
    assert.equal(hint.rescued, 3)
    assert.ok(r.canRow(hint.next))
    r = seaRoute([...r.path, hint.next], 'tide')
  }
  assert.equal(r.rescued, 3)
  assert.ok(r.arrived)
})

test('Waiting advances the ice cycle only on the third chart', () => {
  for (const chart of [false, true]) {
    const r = seaRoute([], chart)
    assert.equal(r.canRow(r.boat), false)
  }
  const start = seaRoute([26], 'tide')
  assert.equal(start.canRow(20), false)
  const waited = seaRoute([26, 26], 'tide')
  assert.equal(waited.boat, start.boat)
  assert.equal(waited.left, start.left - 1)
  assert.ok(waited.canRow(20))
  assert.equal(seaRoute(Array(24).fill(27), 'tide').canRow(27), false)
})

test('Gold requires the shortest full rescue on each practice chart', () => {
  for (const [i, chart] of [false, true, 'tide'].entries()) {
    const best = seaHint(seaRoute([], chart))
    assert.equal(best.rescued, 3)
    assert.equal(best.distance, goldTurns[i])
  }
})
