import test from 'node:test'
import assert from 'node:assert/strict'
import { Night, launches } from '../src/night.ts'
import { rescueClock, rescueProgress, rescueStart } from '../src/nightRescue.ts'
import { nightSave, restoreNight } from '../src/nightSave.ts'

test('Only the challenge ends when the last boat leaves', () => {
  const { game } = rescueStart(10)
  assert.equal(rescueClock(game), '15:00')
  game.player = { x: 0, z: -16 }
  game.advanceTo(launches[1] - 0.001)
  assert.ok(!game.ended)
  assert.equal(rescueClock(game), '0:01')
  game.advanceTo(launches[1])
  assert.equal(rescueClock(game), '0:00')
  assert.equal(game.ended, 'Das letzte Boot hat abgelegt')
  const standard = new Night(10, true)
  standard.player = { x: 0, z: -16 }
  standard.advanceTo(launches[1])
  assert.ok(!standard.ended)
})

test('Challenge progress and boarding time survive saves and the launch', () => {
  const state = rescueStart(30)
  const { game } = state
  for (const [x, z] of [
    [-1.86, 10.2],
    [2.82, 8.55],
    [1.67, 2],
    [-1.4, 2],
    [0, -16],
    [-8, -17.8],
    [8.85, -16],
  ]) {
    game.player = { x, z }
    game.advanceTo(game.minutes + 1)
    game.act()
  }
  assert.equal(rescueProgress(game), 7)
  const restored = restoreNight(nightSave(game, state)).game
  assert.ok(restored.rescue)
  assert.equal(rescueProgress(restored), 7)
  assert.equal(rescueClock(restored), '8:00')
  restored.advanceTo(restored.boatEnd)
  assert.equal(restored.ended, 'Im Rettungsboot')
  assert.equal(rescueClock(restored), '8:00')
})
