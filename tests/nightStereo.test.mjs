import assert from 'node:assert/strict'
import test from 'node:test'
import { Night } from '../src/night.ts'
import { bearing, guideCue, stereoField } from '../src/nightStereo.ts'

test('sideways targets keep a single click across angle wraparound', () => {
  for (const [angle, text, pan] of [
    [Math.PI / 2, 'Rechts', 1],
    [-Math.PI / 2, 'Links', -1],
    [Math.PI * 1.5, 'Links', -1],
  ]) {
    assert.deepEqual(guideCue(angle, 0), { text, pan, behind: false, interval: 0.65 })
  }
  assert.equal(guideCue(0, 5).text, 'Geradeaus')
  assert.equal(guideCue(Math.PI, 5).behind, true)
  assert.equal(guideCue(-Math.PI * 0.75, 5).text, 'Hinten links')
})
test('guide speeds up within twelve metres and limits the interval', () => {
  assert.equal(guideCue(0, 90).interval, 2)
  assert.equal(guideCue(0, 12).interval, 2)
  assert.ok(guideCue(0, 6).interval < 2 && guideCue(0, 6).interval > 0.65)
  assert.equal(guideCue(0, 0).interval, 0.65)
})
test('bell follows camera rotation and wind opens up on deck', () => {
  const game = new Night()
  Object.assign(game.player, { x: 0, z: 2 })
  assert.ok(stereoField('bell', game, 0).pan > 0)
  assert.ok(stereoField('bell', game, Math.PI).pan < 0)
  assert.equal(bearing(0, 0, 0), 0)
  game.player.z = 9
  const cabin = stereoField('wind', game, 0)
  game.player.z = -12
  assert.ok(stereoField('wind', game, 0).hz > cabin.hz * 10)
})
