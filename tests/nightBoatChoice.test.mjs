import test from 'node:test'
import assert from 'node:assert/strict'
import { Night } from '../src/night.ts'
import { boatOptions, forecastNight } from '../src/nightMap.ts'
import { nightSave, restoreNight } from '../src/nightSave.ts'
const view = { yaw: 0, pitch: 0, lantern: false }
function ready() {
  const game = new Night(160)
  game.player = { x: 0, z: -16 }
  game.jacket = game.bell = true
  game.advanceTo(55)
  game.act()
  return game
}
test('early choice follows muster and delivery and closes at the first departure', () => {
  const n = ready()
  n.letter = 'carried'
  assert.equal(n.switchBoat(), false)
  n.letter = 'delivered'
  n.player.z = 3
  assert.equal(n.switchBoat(), false)
  n.player.z = -16
  assert.equal(n.switchBoat(), true)
  assert.match(n.target.text, /Steuerbord/)
  assert.equal(n.switchBoat(), true)
  n.advanceTo(65)
  assert.equal(n.switchBoat(), false)
  assert.equal(n.boat, 1)
  n.advanceTo(145)
  assert.equal(n.boat, -1)
})
test('comparison uses the active pace without changing the current route or save', () => {
  const n = ready()
  n.player.x = -8
  const before = nightSave(n, view)
  const [port, starboard] = boatOptions(n, 160)
  assert.equal(port.walk, 0)
  assert.ok(starboard.walk > 5 && starboard.walk < 7)
  assert.equal(port.seconds, 600)
  assert.equal(boatOptions(n, 10)[1].seconds, 337.5)
  assert.equal(forecastNight(n, 65).boat, 1)
  assert.deepEqual(nightSave(n, view), before)
})
test('early starboard boarding survives loading but requires an explicit choice', () => {
  const n = ready()
  n.switchBoat()
  n.player.x = 8
  n.act()
  assert.equal(n.aboard, 1)
  const saved = nightSave(n, view)
  assert.equal(restoreNight(saved).game.aboard, 1)
  assert.equal(restoreNight({ ...saved, preferStarboard: false }), undefined)
  assert.equal(restoreNight({ ...saved, preferStarboard: 1 }), undefined)
  assert.equal(n.canSwitchBoat, false)
  n.advanceTo(65)
  assert.equal(n.afloat, false)
  assert.equal(n.ended, '')
  n.advanceTo(148)
  assert.ok(n.afloat)
})
test('old checkpoints default to the next available boat', () => {
  const saved = nightSave(ready(), view)
  delete saved.preferStarboard
  assert.equal(restoreNight(saved).game.boat, 0)
})
