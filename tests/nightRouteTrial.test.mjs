import test from 'node:test'
import assert from 'node:assert/strict'
import { Night, launches } from '../src/night.ts'
import { rehearseRoute } from '../src/nightMap.ts'
import { rescueStart } from '../src/nightRescue.ts'

test('Rehearsing all rescue actions preserves the journey and accounts for reaction time', () => {
  const { game } = rescueStart(10)
  const before = JSON.stringify(game)
  const fast = rehearseRoute(game, 10)
  assert.equal(fast.legs.length, 7)
  assert.equal(fast.boat, 1)
  assert.ok(Math.abs(fast.seconds + fast.spare - 56.25) < 0.001)
  const slow = rehearseRoute(game, 10, 10)
  assert.equal(slow.boat, -1)
  assert.equal(slow.legs.at(-1).at, launches[1])
  assert.match(slow.reason, /abgelegt/)
  assert.equal(JSON.stringify(game), before)
})

test('The rehearsal switches sides if the first boat departs during boarding', () => {
  const game = new Night(10)
  game.jacket = game.bell = game.mustered = true
  game.player = { x: -8, z: -16 }
  game.advanceTo(64.9)
  const route = rehearseRoute(game, 10)
  assert.equal(route.boat, 1)
  assert.match(route.legs[0].action, /Backbord verpasst/)
  assert.equal(game.boat, 0)
  assert.equal(rehearseRoute(game, 160).boat, 0)
})

test('The left staircase bypasses the closed gate until flooding blocks progress', () => {
  const game = new Night(160)
  game.jacket = game.bell = true
  game.player = { x: 1, z: -3.45 }
  game.advanceTo(112.1)
  const route = rehearseRoute(game, 160)
  assert.ok(route.legs[0].path.find((p) => p.z < -4).x < 0)
  assert.equal(route.boat, 1)
  game.advanceTo(142)
  assert.equal(rehearseRoute(game, 160).reason, 'Weg blockiert')
})
