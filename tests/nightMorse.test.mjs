import assert from 'node:assert/strict'
import test from 'node:test'
import { LampSignal, distress } from '../src/nightMorse.ts'

test('Morse key accepts just one input and ignores cancelled holds', () => {
  const signal = new LampSignal()
  assert.ok(signal.press(0, 0))
  assert.equal(signal.press('keyboard', 11), false)
  signal.enter('.')
  signal.release(1, 40)
  assert.equal(signal.markAt(399), '.')
  assert.equal(signal.markAt(400), '-')
  signal.release(0)
  assert.equal(signal.code, '')
  signal.press('keyboard', 1000)
  signal.release('keyboard', 1450)
  assert.equal(signal.mistake, true)
  signal.press(1, 2000)
  signal.release(1, 2180)
  assert.equal(signal.code, '.')
  assert.equal(signal.mistake, false)
  assert.equal(signal.advance(60).done, false)
})

test('Nine flashes complete in order with dashes lasting three times as long', () => {
  const signal = new LampSignal()
  for (const mark of distress) signal.enter(mark)
  assert.equal(signal.press(1, 0), false)
  const durations = Array(9).fill(0)
  for (let i = 0; i < 576; i++) {
    const frame = signal.advance(i === 0 ? 0.005 : 0.01)
    assert.equal(frame.done, false)
    if (frame.lit) durations[frame.index]++
  }
  assert.deepEqual(durations, [24, 24, 24, 72, 72, 72, 24, 24, 24])
  assert.equal(signal.advance(0.01).done, true)
})
