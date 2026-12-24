import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RadioNight, night } from '../src/radioNight.ts'

test('the traffic of the night runs through and waits for the visitor at the key', () => {
  const radio = new RadioNight()
  assert.equal(radio.update(1), undefined)
  const heard = [radio.start()]
  let presses = 0
  for (let i = 0; i < 60 * 240 && radio.running; i++) {
    if (radio.prompt) {
      // Nothing happens until the key is pressed.
      const stays = radio.index
      for (let j = 0; j < 100; j++) assert.equal(radio.update(1), undefined)
      assert.equal(radio.index, stays)
      heard.push(radio.press())
      presses++
    }
    const text = radio.signal.text
    const next = radio.update(1 / 60)
    // Every line has been written out in full before the next one.
    if (next && next !== 'end') heard.push(next)
    else if (radio.prompt) assert.equal(radio.written, text)
  }
  assert.deepEqual(heard, night)
  assert.equal(presses, night.filter((s) => s.send).length)
  assert.equal(radio.press(), undefined)
})
test('all keyed signs can be sent in Morse code', () => {
  for (const { code, text, force } of night) {
    assert.match(code, /^[A-Z ]+$/)
    assert.ok(text.length < 150 && force <= 0.2)
  }
})
