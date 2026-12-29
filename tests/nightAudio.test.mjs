import test from 'node:test'
import assert from 'node:assert/strict'
import { Night } from '../src/night.ts'
import { NightCues, nightLevels } from '../src/nightAudio.ts'

test('Wind rises through the hatch, flooded rooms and floating boats bring water closer', () => {
  const game = new Night()
  const cabin = nightLevels(game, 0)
  assert.deepEqual([cabin[0], cabin[1], cabin[3]], [1, 0, 0])
  game.player.z = -6
  const stairs = nightLevels(game, 0)
  game.player.z = -16
  const deck = nightLevels(game, 0)
  assert.ok(deck[1] > stairs[1] && stairs[1] > cabin[1])
  game.aboard = 0
  game.advanceTo(68)
  const boat = nightLevels(game, 0)
  assert.ok(boat[2] > deck[2] && boat[1] < deck[1])
  assert.equal(boat[0], 0)
  const late = new Night(10, true)
  late.player.z = 1
  late.advanceTo(140)
  assert.ok(nightLevels(late, 0)[3] > 0)
})
test('Boat cues play once per transition and time skips never queue several waves', () => {
  const game = new Night()
  game.aboard = 0
  const cues = new NightCues(game, 0)
  game.advanceTo(65)
  assert.equal(cues.update(game, 0).name, 'creak')
  assert.equal(cues.update(game, 0.1), undefined)
  game.advanceTo(68)
  assert.equal(cues.update(game, 0.2).name, 'splash')
  assert.equal(cues.update(game, 100).name, 'wave1')
  assert.equal(cues.update(game, 100.1), undefined)
  assert.equal(cues.update(game, 130).name, 'wave2')
  assert.equal(new NightCues(game, 130).update(game, 130), undefined)
})
