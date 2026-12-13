import { test } from 'node:test'
import assert from 'node:assert/strict'
import { atCounter, offices, Telegram, wireCopy } from '../src/telegram.ts'
import { morsePulses } from '../src/morse.ts'
import { Sound } from '../src/sound.ts'
import { letterAt } from '../src/writingLetter.ts'
import { approach } from '../src/pilot.ts'
import { Navigator } from '../src/navigator.ts'
import { tourStops } from '../src/tourStops.ts'

test('The transmitted spelling is explicit and a long letter is never truncated', () => {
  assert.deepEqual(wireCopy(' Grüße,\nMère! '), { text: 'GRUESSE MERE STOP', warning: '' })
  for (const bad of ['', '   ', '⛴', '...', 'Gruß von 🚢', '<script>', 'A'.repeat(47) + 'ß']) {
    assert.ok(wireCopy(bad).warning)
    assert.equal(new Telegram().take(bad), false)
  }
  assert.equal(wireCopy('A'.repeat(48)).warning, '')
})

test('The stamp comes before transmission and the receipt follows the final pulse', () => {
  const note = new Telegram()
  assert.equal(note.next, offices.writing)
  assert.equal(note.start(0), false)
  assert.equal(note.stamp(), false)
  assert.ok(note.take('Grüße'))
  assert.equal(note.text, 'GRUESSE')
  assert.equal(note.next, offices.purser)
  assert.equal(note.take('Overwritten'), false)
  assert.equal(note.start(10), false)
  assert.ok(note.stamp())
  assert.equal(note.next, offices.wireless)
  assert.equal(note.stamp(), false)
  assert.ok(note.start(700))
  assert.equal(note.start(701), false)
  note.interrupt()
  assert.equal(note.next, offices.wireless)
  assert.equal(note.acknowledge(99999), false)
  assert.ok(note.start(800))
  const end = 800 + 1000 * morsePulses('GRUESSE').at(-1)[1]
  assert.equal(note.acknowledge(end - 1), false)
  assert.ok(note.acknowledge(end))
  assert.equal(note.stage, 'receipt')
  assert.equal(note.acknowledge(end + 1), false)
  note.clear()
  assert.equal(note.text, '')
  assert.equal(note.next, offices.writing)
})

test('The walking destinations and direct visits land at the same usable objects', () => {
  for (const mark of Object.values(offices)) {
    assert.equal(mark.goal.target, mark.id)
    assert.equal(tourStops[mark.index].name, mark.name)
    const nav = new Navigator(mark.goal, mark)
    assert.ok(nav.reached(mark.id, undefined, mark))
  }
  const action = (mark) => approach(mark.id, mark, undefined, undefined, new Set(), '')
  assert.equal(letterAt(offices.writing).kind, 'letter')
  assert.equal(action(offices.purser), undefined)
  assert.ok(atCounter(offices.purser))
  assert.equal(atCounter({ ...offices.purser, yaw: Math.PI }), false)
  assert.equal(atCounter({ ...offices.purser, z: -1 }), false)
  assert.equal(action(offices.wireless).kind, 'morse')
})

test('The audio carrier follows the entire mechanical key pattern and stops on exit', () => {
  const sound = new Sound()
  let stoppedAt = -1
  const times = []
  const gain = {
    setValueAtTime() {},
    linearRampToValueAtTime(level, t) {
      if (level === 0) times.push(t)
    },
  }
  sound.ctx = {
    currentTime: 12,
    createGain() {
      return { gain, connect() {} }
    },
    createOscillator() {
      return {
        frequency: {},
        connect(g) {
          return g
        },
        start() {},
        stop(t = 0) {
          stoppedAt = t
        },
      }
    },
  }
  sound.morse('AN DECK')
  const pulses = morsePulses('AN DECK')
  assert.deepEqual(
    times,
    pulses.map(([, end]) => 12 + end),
  )
  assert.equal(stoppedAt, times.at(-1))
  sound.stopMorse()
  assert.equal(stoppedAt, 0)
})
