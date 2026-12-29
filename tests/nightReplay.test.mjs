import test from 'node:test'
import assert from 'node:assert/strict'
import { Night } from '../src/night.ts'
import { NightReplay } from '../src/nightReplay.ts'
const view = { yaw: 1, pitch: 0.2, lantern: true }

test('Replay restores the old perspective and removes later choices without mutating the chapter', () => {
  const history = new NightReplay()
  const n = new Night(30, true)
  n.escort = 'waiting'
  history.record(n, view, 'Start')
  n.act()
  n.advanceTo(140)
  history.record(n, view, 'Sprung')
  n.advanceTo(158)
  assert.ok(n.ended)
  assert.equal(history.replay(99), undefined)
  const back = history.replay(0)
  assert.equal(back.game.minutes, 130)
  assert.equal(back.game.jacket, false)
  assert.equal(back.lantern, true)
  assert.equal(back.game.escort, 'waiting')
  back.game.act()
  assert.equal(history.replay(0).game.jacket, false)
  assert.deepEqual(history.labels, ['01:50 · Start'])
})
