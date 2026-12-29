import test from 'node:test'
import assert from 'node:assert/strict'
import { altitude, pose, wadingLimit, Night } from '../src/night.ts'
import { floodedAreas, forecastNight, nightMap } from '../src/nightMap.ts'

test('Waiting preview predicts gate, launches and flood without changing the real journey', () => {
  const game = new Night()
  game.jacket = true
  game.player = { x: 1, z: -3.9 }
  game.advanceTo(62.3)
  const snapshot = JSON.stringify(game)
  assert.equal(forecastNight(game, 62).minutes, 62.3)
  assert.equal(forecastNight(game, 65).boat, 1)
  const gate = forecastNight(game, 112)
  assert.equal(gate.player.z, -3.59)
  assert.match(nightMap(gate, 0).markup, /Rechts gesperrt/)
  assert.equal(forecastNight(game, 145).boat, -1)
  const flooded = forecastNight(game, 153)
  assert.ok(flooded.water > 1.48)
  assert.match(nightMap(flooded, 0).markup, /Weg steht unter Wasser/)
  assert.equal(JSON.stringify(game), snapshot)
})

test('The waterline follows list, trim and the sloping staircase at both depth thresholds', () => {
  assert.deepEqual(floodedAreas(65), [])
  assert.equal(floodedAreas(160, wadingLimit).length, 4)
  for (const minute of [130, 135, 140, 143, 145, 149, 151, 156]) {
    for (const threshold of [0, wadingLimit]) {
      for (const polygon of floodedAreas(minute, threshold)) {
        for (const point of polygon) assert.ok(altitude(point, pose(minute)) <= -threshold + 1e-8)
      }
    }
  }
  const game = new Night(10, true)
  game.advanceTo(145)
  assert.match(nightMap(game, 0).markup, /Schraffiert/)
})
