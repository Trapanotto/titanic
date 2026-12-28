import assert from 'node:assert/strict'
import test from 'node:test'
import { Night } from '../src/night.ts'
import { nightSave, restoreNight } from '../src/nightSave.ts'
const view = { yaw: 1.1, pitch: -0.2, lantern: true }
test('Night checkpoints retain progress on the stairs and during lowering', () => {
  const n = new Night(160, true)
  n.player = { x: -1, z: -6 }
  n.bell = n.jacket = true
  n.alarmAge = 3.5
  for (const z of [-6, -16]) {
    if (z === -16) {
      n.player = { x: 8, z }
      n.mustered = true
      n.act()
      n.advanceTo(147)
    }
    const saved = nightSave(n, view)
    const restored = restoreNight(JSON.parse(JSON.stringify(saved)))
    assert.deepEqual(restored, { game: n, ...view })
    assert.notEqual(restored.game.player, n.player)
  }
})
test('Invalid, flooded or already completed checkpoints cannot resume', () => {
  const n = new Night()
  const saved = nightSave(n, view)
  for (const bad of [
    null,
    {},
    true,
    ...[
      { x: 123 },
      { minutes: 153 },
      { pitch: NaN },
      { lantern: 'yes' },
      { mustered: true },
      { duration: 0 },
      { version: 2 },
      { aboard: 0 },
      { x: 1, z: -4, minutes: 130 },
      { aboard: 0, x: -8, z: -16, jacket: true, mustered: true, minutes: 69 },
    ].map((v) => ({ ...saved, ...v })),
  ]) {
    assert.equal(restoreNight(bad), undefined)
  }
})

test('Letter states round-trip, older saves start without a mission and malformed notes are rejected', () => {
  const n = new Night()
  const old = nightSave(n, view)
  delete old.letter
  delete old.postscript
  assert.deepEqual(restoreNight(old).game, n)
  n.jacket = true
  for (const stage of ['desk', 'carried', 'delivered']) {
    n.letter = stage
    n.mustered = stage === 'delivered'
    for (const ending of stage === 'desk' ? ['none'] : ['none', 'garden', 'song']) {
      n.postscript = ending
      assert.deepEqual(restoreNight(nightSave(n, view)).game, n)
    }
  }
  const snapshot = nightSave(n, view)
  for (const change of [
    { letter: 'desk' },
    { letter: 'off' },
    { postscript: 'unknown' },
    { mustered: false },
  ]) {
    assert.equal(restoreNight({ ...snapshot, ...change }), undefined)
  }
})
