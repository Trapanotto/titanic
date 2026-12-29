import assert from 'node:assert/strict'
import test from 'node:test'
import { presets, wind, remaining } from '../src/clockwork.ts'
test('Shortest clockwork hints solve all 64 positions', () => {
  const costs = new Map()
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 4; b++)
      for (let c = 0; c < 4; c++) {
        let state = [0, 0, 0]
        for (const [key, count] of [a, b, c].entries())
          for (let i = 0; i < count; i++) state = wind(state, key)
        costs.set(state.map((value) => (4 - value) % 4).join(), a + b + c)
      }
  assert.equal(costs.size, 64)
  for (const [id, cost] of costs) {
    let state = id.split(',').map(Number)
    const counts = remaining(state)
    assert.equal(
      counts.reduce((x, y) => x + y, 0),
      cost,
    )
    for (const [key, count] of counts.entries()) for (let i = 0; i < count; i++) state = wind(state, key)
    assert.deepEqual(state, [0, 0, 0])
  }
  assert.deepEqual(
    presets.map((p) => costs.get(p.join())),
    [2, 4, 6],
  )
})
