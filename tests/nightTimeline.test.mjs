import assert from 'node:assert/strict'
import test from 'node:test'
import { Night, clock } from '../src/night.ts'
import { voyageFrame, voyageStops } from '../src/nightTimeline.ts'

test('journal merges events without revealing later entries or moving the player', () => {
  const game = new Night()
  game.advanceTo(19)
  game.remember('jacket')
  game.advanceTo(25)
  game.remember('bell')
  game.advanceTo(26)
  const snapshot = structuredClone(game)
  const stops = voyageStops(game)
  assert.deepEqual(
    stops.map((row) => [clock(row.at), row.personal]),
    [
      ['23:40', false],
      ['23:40', true],
      ['23:59', true],
      ['00:05', false],
      ['00:05', true],
      ['00:06', false],
    ],
  )
  assert.deepEqual(structuredClone(game), snapshot)
})
test('profile shows launches, blackout and final submersion in sequence', () => {
  assert.deepEqual(
    voyageFrame(64).boats.map((b) => b.visible),
    [false, false],
  )
  assert.deepEqual(
    voyageFrame(65).boats.map((b) => b.visible),
    [true, false],
  )
  assert.deepEqual(
    voyageFrame(145).boats.map((b) => b.visible),
    [true, true],
  )
  assert.ok(voyageFrame(145).voltage > 0)
  assert.equal(voyageFrame(146).voltage, 0)
  const final = voyageFrame(160)
  assert.ok(final.y - 55 - 193 * Math.sin((final.angle * Math.PI) / 180) > 115)
})
test('final personal outcome follows the last ship event at the same time', () => {
  const game = new Night()
  game.advanceTo(160)
  const stops = voyageStops(game)
  assert.equal(stops.filter((s) => s.at === 146).length, 1)
  assert.equal(stops.at(-2).text, 'Die Titanic sinkt')
  assert.equal(stops.at(-1).text, 'Ende der Überfahrt')
})
