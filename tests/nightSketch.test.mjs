import assert from 'node:assert/strict'
import test from 'node:test'
import { Night, sketches, clear } from '../src/night.ts'
import { nightSave, restoreNight } from '../src/nightSave.ts'
test('Each optional drawing can be collected once and survives reload', () => {
  let game = new Night()
  assert.equal(game.nearbySketch, undefined)
  game.sketchHunt = true
  for (const [i, player] of [
    { x: 1.9, z: 11.2 },
    { x: -1, z: 0 },
    { x: 4, z: -22 },
  ].entries()) {
    assert.ok(clear(player.x, player.z, game.minutes))
    game.player = player
    assert.equal(game.collectSketch(), sketches[i])
    assert.equal(game.collectSketch(), undefined)
    game = restoreNight(nightSave(game, { yaw: 0, pitch: 0, lantern: false })).game
    assert.equal(game.nearbySketch, undefined)
  }
  assert.equal(game.journal.length, 4)
  assert.equal(game.jacket, false)
})

test('Sketch hunt is optional and submerged or out-of-reach sheets stay unavailable', () => {
  const n = new Night()
  n.player = { x: -1, z: 0 }
  assert.equal(n.collectSketch(), undefined)
  n.sketchHunt = true
  assert.equal(n.nearbySketch.key, 'passage')
  n.advanceTo(146.75)
  assert.ok(!n.ended)
  assert.equal(n.collectSketch(), undefined)
  const onDeck = new Night()
  onDeck.sketchHunt = true
  onDeck.player = { x: 4, z: -22 }
  onDeck.aboard = 1
  assert.equal(onDeck.collectSketch(), undefined)
})
