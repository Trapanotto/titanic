import test from 'node:test'
import assert from 'node:assert/strict'
import { Night } from '../src/night.ts'
import { nightSave, restoreNight } from '../src/nightSave.ts'
const solution = [2, 1, 3]
test('only the correct sequence at the trunk unlocks the picture once', () => {
  const n = new Night()
  assert.equal(n.unlockTrunk(solution), false)
  n.player = { x: 2, z: 11 }
  for (const attempt of [[], [2, 1], [2, 1, 0], [...solution, 0]]) assert.equal(n.unlockTrunk(attempt), false)
  assert.ok(n.unlockTrunk(solution))
  assert.equal(n.unlockTrunk(solution), false)
  assert.equal(n.journal.filter((e) => e.key === 'trunk').length, 1)
  const saved = nightSave(n, { yaw: 0, pitch: 0, lantern: false })
  assert.equal(restoreNight(saved).game.trunkOpen, true)
})
test('the sketch and trunk can both be discovered without advancing time', () => {
  const n = new Night()
  n.sketchHunt = true
  n.player = { x: 2, z: 11 }
  assert.equal(n.nearbySketch.key, 'harbour')
  n.collectSketch()
  assert.ok(n.unlockTrunk(solution))
  assert.equal(n.minutes, 0)
  assert.deepEqual(
    n.journal.map((e) => e.key),
    ['start', 'harbour', 'trunk'],
  )
})
test('no remote access from a boat or after the end', () => {
  const n = new Night()
  n.player = { x: 2, z: 11 }
  n.aboard = 0
  assert.equal(n.atTrunk, false)
  n.aboard = -1
  n.advanceTo(160)
  assert.equal(n.unlockTrunk(solution), false)
})
