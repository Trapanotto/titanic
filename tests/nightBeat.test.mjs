import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Night, launches, strokeSeconds, beatWindow } from '../src/night.ts'
import { nightSave, restoreNight } from '../src/nightSave.ts'

function boat() {
  const game = new Night(30)
  game.rowing = game.jacket = game.mustered = true
  game.player = { x: -8, z: -16 }
  game.act()
  game.advanceTo(launches[0] + 3)
  return game
}

test('First stroke sets the pace and a late pull starts a new beat', () => {
  const game = boat()
  game.act()
  game.act()
  assert.equal(game.strokes, 1)
  assert.equal(game.onBeat, 0)
  game.advance(strokeSeconds + beatWindow + 0.1)
  game.act()
  assert.equal(game.onBeat, 0)
  game.advance(strokeSeconds)
  game.act()
  assert.equal(game.onBeat, 1)
})

test('Rhythm survives a mid-window save, including fractional frame time', () => {
  const game = boat()
  game.act()
  game.advance(strokeSeconds + 0.3)
  const save = nightSave(game, { yaw: 0, pitch: 0, lantern: false })
  const resumed = restoreNight(save).game
  assert.ok(Math.abs(resumed.beatLeft - (beatWindow - 0.3)) < 1e-6)
  assert.equal(restoreNight({ ...save, onBeat: 2 }), undefined)
  assert.equal(restoreNight({ ...save, beatLeft: 99 }), undefined)
  for (let i = 0; i < 5; i++) {
    resumed.act()
    resumed.advance(strokeSeconds)
  }
  assert.equal(resumed.onBeat, 5)
  assert.equal(resumed.ended, 'Im Rettungsboot')
})
