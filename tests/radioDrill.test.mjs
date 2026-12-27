import assert from 'node:assert/strict'
import test from 'node:test'
import { morseLetter, morsePulses } from '../src/morse.ts'
import { RadioDrill, radioDesk } from '../src/radioDrill.ts'
import { rememberTour, restoreTour } from '../src/tourMemory.ts'

test('the radio exercise uses the signal lengths of the real key and accepts one correct symbol at a time', () => {
  let drill = new RadioDrill()
  assert.equal(drill.station('wireless', radioDesk).ready, true)
  assert.equal(drill.station('wireless', { ...radioDesk, yaw: Math.PI }).ready, false)
  assert.equal(drill.station('wireless', { ...radioDesk, x: 1 }), undefined)
  assert.equal(drill.station('bridge', radioDesk), undefined)
  for (const [i, call] of ['MPA', 'MKC', 'MGY'].entries()) {
    assert.equal(drill.index, i)
    assert.equal(drill.reveal, i !== 1)
    const pattern = [...call].map(morseLetter).join('')
    assert.equal(
      pattern,
      morsePulses(call)
        .map(([start, end]) => (end - start > 0.1 ? '-' : '.'))
        .join(''),
    )
    for (const key of drill.sending ? pattern : call) {
      const before = [drill.entered, drill.partial]
      assert.equal(drill.input(drill.sending ? (key === '.' ? '-' : '.') : 'W'), false)
      assert.deepEqual([drill.entered, drill.partial], before)
      assert.equal(drill.solved, false)
      assert.equal(drill.input(key), true)
    }
    assert.equal(drill.solved, true)
    assert.equal(drill.input('M'), false)
    const resumed = restoreTour({ tour: rememberTour(drill) })
    assert.ok(resumed instanceof RadioDrill)
    assert.equal(resumed.index, i)
    assert.equal(resumed.solved, false)
    drill = drill.following()
  }
  assert.equal(drill, undefined)
  assert.equal(restoreTour({ tour: { kind: 'radioDrill', index: 3 } }), undefined)
})
