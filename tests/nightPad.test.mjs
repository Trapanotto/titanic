import test from 'node:test'
import assert from 'node:assert/strict'
import { NightPad } from '../src/nightPad.ts'
const device = (index = 0) => ({
  index,
  connected: true,
  mapping: 'standard',
  axes: [0, 0, 0, 0],
  buttons: [{ pressed: false }],
})
test('held actions are ignored on connection and after resume', () => {
  const pad = new NightPad(),
    first = device()
  first.buttons[0].pressed = true
  pad.sample([first])
  assert.equal(pad.hit(0), false)
  first.buttons[0].pressed = false
  pad.sample([first])
  first.buttons[0].pressed = true
  pad.sample([first])
  assert.equal(pad.hit(0), true)
  pad.sample([first])
  assert.equal(pad.hit(0), false)
  pad.reset()
  pad.sample([first])
  assert.equal(pad.hit(0), false)
})
test('missing axes and drift stay neutral and disconnection clears movement', () => {
  const pad = new NightPad(),
    first = device()
  first.axes = [0.05, -0.07, NaN]
  pad.sample([first])
  assert.equal(pad.used, false)
  assert.deepEqual(pad.look, { x: 0, y: 0 })
  first.axes = [1, -1, 0, -1]
  pad.sample([first])
  assert.equal(pad.used, true)
  assert.ok(Math.abs(Math.hypot(pad.move.x, pad.move.y) - 1) < 1e-8)
  assert.equal(pad.look.y, 1)
  pad.sample([null])
  assert.equal(pad.connected, false)
  assert.deepEqual(pad.move, { x: 0, y: 0 })
})
test('an extra controller cannot take over an occupied slot', () => {
  const pad = new NightPad(),
    first = device(0),
    second = device(1)
  first.mapping = ''
  pad.sample([first, second])
  assert.equal(pad.activeIndex, 1)
  first.mapping = 'standard'
  first.buttons[0].pressed = true
  pad.sample([first, second])
  assert.equal(pad.activeIndex, 1)
  second.connected = false
  pad.sample([first, second])
  assert.equal(pad.activeIndex, 0)
  assert.equal(pad.hit(0), false)
})
