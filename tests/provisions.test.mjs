import assert from 'node:assert/strict'
import test from 'node:test'
import { orders, ProvisionRound } from '../src/provisions.ts'
import { rememberTour, restoreTour } from '../src/tourMemory.ts'

test('every order can be packed exactly, toggled and reached at the labelled shelf', () => {
  let round = new ProvisionRound()
  for (const [i, { point, sizes, target }] of orders.entries()) {
    assert.equal(round.index, i)
    assert.equal(round.station('mail', point), undefined)
    assert.equal(round.station('store', { ...point, x: point.x + 1 }), undefined)
    assert.equal(round.station('store', { ...point, yaw: point.yaw + Math.PI }).ready, false)
    assert.equal(round.station('store', point).ready, true)
    for (const bad of [NaN, -1, 1.5, sizes.length]) round.toggle(bad)
    assert.equal(round.remaining, target)
    let solved = false
    for (let mask = 1; mask < 2 ** sizes.length; mask++) {
      const toggle = () =>
        sizes.forEach((_, i) => {
          if (mask & (1 << i)) round.toggle(i)
        })
      toggle()
      if (round.remaining === 0) solved = true
      toggle()
      assert.equal(round.remaining, target)
    }
    assert.ok(solved)
    round.toggle(0)
    const resumed = restoreTour({ tour: rememberTour(round) })
    assert.ok(resumed instanceof ProvisionRound)
    assert.equal(resumed.index, i)
    assert.equal(resumed.remaining, target)
    round = round.following()
  }
  assert.equal(round, undefined)
  assert.equal(restoreTour({ tour: { kind: 'provisions', index: orders.length } }), undefined)
})
