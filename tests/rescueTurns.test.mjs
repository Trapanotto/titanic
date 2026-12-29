import test from 'node:test'
import assert from 'node:assert/strict'
import { boardDeparture, boardTurns } from '../src/rescueTurns.ts'
import { nightSave, restoreNight } from '../src/nightSave.ts'

test('Every reachable map turn transfers to 3D and round-trips through night saves', () => {
  const pending = [[]]
  let transferred = 0,
    failed = 0,
    aboard = 0
  while (pending.length) {
    const sequence = pending.pop()
    const state = boardTurns(sequence)
    if (state.moves.length !== sequence.length) continue
    const departure = boardDeparture(sequence, 30)
    if (!sequence.length || state.reason) {
      assert.equal(departure, undefined)
      if (state.reason) {
        failed++
        continue
      }
    } else {
      assert.ok(departure, sequence.join())
      const { game, yaw, pitch, lantern } = departure
      assert.equal(game.duration, 30)
      assert.equal(game.rescue, !sequence.includes('skip'))
      assert.equal(game.minutes, state.game.minutes)
      assert.deepEqual(game.player, state.game.player)
      const restored = restoreNight(nightSave(game, { yaw, pitch, lantern }))
      assert.ok(restored, sequence.join())
      assert.equal(restored.game.target.text, game.target.text)
      assert.equal(restored.game.escort, game.escort)
      assert.equal(restored.game.letter, game.letter)
      transferred++
      if (game.aboard >= 0) {
        aboard++
        continue
      }
    }
    for (const move of ['act', 'rush', 'skip']) pending.push([...sequence, move])
  }
  assert.ok(transferred > 100 && failed > 0 && aboard > 0)
  console.log({ transferred, failed, aboard })
})

test('Reject missing turns, impossible skips, exhausted sprints and unknown choices', () => {
  for (const history of [
    null,
    [],
    ['skip'],
    ['act', 'invalid'],
    Array(5).fill('rush'),
    Array(10).fill('act'),
    {},
    ['act', null],
  ])
    assert.equal(boardDeparture(history, 10), undefined)
})
