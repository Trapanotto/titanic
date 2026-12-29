import test from 'node:test'
import assert from 'node:assert/strict'
import { bridgeReply } from '../src/nightMirror.ts'

test('two bridge signals precede a gradual approach with a steady light', () => {
  const at = (age) => bridgeReply(age, false)
  assert.deepEqual(at(-1), { light: 0, approach: 0 })
  for (const peak of [0.7, 2.1]) {
    assert.equal(at(peak).light, 1)
    assert.equal(at(peak).approach, 0)
    assert.ok(at(peak + 0.7).light < at(peak).light)
  }
  assert.equal(at(2.8).approach, 0)
  assert.ok(Math.abs(at(9.8).approach - 0.5) < 1e-6)
  assert.equal(at(17).approach, 1)
  assert.deepEqual(at(120), at(17))
})

test('reduced motion keeps the steamer still and the reply constant', () => {
  assert.equal(bridgeReply(-1, true).light, 0)
  const start = bridgeReply(0, true)
  assert.ok(start.light > 0)
  assert.equal(start.approach, 0)
  for (const time of [0.7, 1.4, 2.1, 9, 18]) assert.deepEqual(bridgeReply(time, true), start)
})
