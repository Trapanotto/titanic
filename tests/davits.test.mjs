import test from 'node:test'
import assert from 'node:assert/strict'
import { descents, lowering } from '../src/davits.ts'
test('Every permitted descent can finish level at the water', () => {
  const totals = descents.map((stage, level) => {
    function explore(path) {
      const game = lowering(level, path)
      assert.ok(Math.abs(game.depth.bow - game.depth.stern) <= stage.limit)
      if (game.landed) return 1
      const options = ['bow', 'stern'].filter(game.safe)
      assert.ok(options.length)
      return options.reduce((count, end) => count + explore([...path, end]), 0)
    }
    return explore([])
  })
  assert.deepEqual(totals, [64, 1, 4])
  assert.deepEqual(lowering(1, ['bow']).path, [])
})
