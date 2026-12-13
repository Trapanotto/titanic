import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Stride, pace } from '../src/stride.ts'
test('Walking, running and crawling use different speeds, holding Shift does not override crawl', () => {
  const s = new Stride()
  assert.ok(Math.abs(s.speed(false) / 2.24 - 1.12) < 0.005)
  assert.ok(Math.abs(s.speed(true) / 4.63 - 1.12) < 0.005)
  for (let i = 0; i < 21; i++) s.update(1 / 60, true)
  assert.ok(Math.abs(s.eye(0) - 0.593) < 0.001)
  assert.ok(Math.abs(s.speed(true) - pace.crawl) < 1e-8)
  assert.ok(Math.abs(s.eye(0.52) - s.eye(0)) < 1e-8)
  assert.equal(s.leap(), false)
  for (let i = 0; i < 21; i++) s.update(1 / 60, false)
  assert.equal(s.eye(0), 1.633)
})
test('Jump integrates the same parabola across frame rates, lands once and respects low beams', () => {
  for (const fps of [15, 24, 30, 60, 120, 240]) {
    const s = new Stride()
    assert.ok(s.leap())
    let peak = 0,
      landed = 0
    for (let i = 0; i < fps; i++) {
      if (s.airborne) assert.equal(s.leap(), false)
      if (s.update(1 / fps, false)) landed++
      peak = Math.max(peak, s.height)
      assert.ok(s.eye(0.55) <= 1.084)
    }
    assert.equal(landed, 1)
    assert.ok(peak > 0.332 && peak < 0.344)
    assert.ok(Math.abs(s.eye(0) - 1.633) < 0.001)
    assert.ok(s.leap())
    s.reset()
    assert.ok(!s.airborne && s.eye(0) === 1.633)
  }
})
