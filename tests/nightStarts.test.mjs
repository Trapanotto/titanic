import assert from 'node:assert/strict'
import test from 'node:test'
import { nightSave, restoreNight } from '../src/nightSave.ts'
import { sceneIds, scenes, startScene, completedScenes } from '../src/nightStarts.ts'
import { NightReplay } from '../src/nightReplay.ts'

test('Each scene entry supports all four speeds, restoring and replay without crediting skipped tasks', () => {
  for (const id of sceneIds)
    for (const duration of [10, 30, 60, 160]) {
      const state = startScene(id, duration)
      const { game, yaw, pitch, lantern } = state
      const view = { yaw, pitch, lantern }
      const snapshot = nightSave(game, view)
      assert.equal(game.minutes, scenes[id].at)
      assert.equal(game.duration, duration)
      assert.equal(game.journal.length, 1)
      assert.deepEqual(completedScenes(null, game), [])
      assert.deepEqual(restoreNight(snapshot), state)
      const replay = new NightReplay()
      replay.record(game, view, scenes[id].title)
      game.remember(scenes[id].memory)
      assert.deepEqual(completedScenes(['unknown', id, id], game), [id])
      assert.deepEqual(completedScenes({}, replay.replay(0).game), [])
    }
})
