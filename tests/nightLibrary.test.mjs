import test from 'node:test'
import assert from 'node:assert/strict'
import { Night, clear, inLibrary } from '../src/night.ts'
import { nightSave, restoreNight } from '../src/nightSave.ts'
import { nightMap, traceRoute } from '../src/nightMap.ts'

test('A 22 opens only at the doorway and a visit survives reload', () => {
  const n = new Night()
  n.player = { x: 0, z: 3 }
  n.move(-6, 0)
  assert.ok(!inLibrary(n.player))
  n.move(0, 1)
  n.move(-4, 0)
  assert.ok(inLibrary(n.player))
  assert.equal(n.journal.at(-1).key, 'library')
  const loaded = restoreNight(nightSave(n, { yaw: 0, pitch: 0, lantern: false })).game
  assert.match(nightMap(loaded, 0).markup, /Standort · Lesesalon/)
  loaded.move(7, 0)
  assert.ok(!inLibrary(loaded.player))
})
test('The guide can leave every part of the reading room', () => {
  const n = new Night()
  n.jacket = true
  for (let x = -6.9; x < -1.65; x += 0.4)
    for (let z = 2; z < 6.5; z += 0.4) {
      if (!clear(x, z, 0)) continue
      n.player = { x, z }
      assert.equal(traceRoute(n).goal.action, 'Glocke läuten', JSON.stringify(n.player))
    }
})

test('Guestbook requires a dry table and awards one entry across save and replay', () => {
  const n = new Night()
  const solution = ['Nora', 'Paul', 'Lina']
  assert.ok(!n.matchBookmarks(solution))
  n.player = { x: -4.9, z: 4.8 }
  const before = nightSave(n, { yaw: 0, pitch: 0, lantern: false })
  assert.ok(!n.matchBookmarks(['Nora', 'Paul', 'Paul']))
  assert.ok(n.matchBookmarks(solution))
  const after = restoreNight(nightSave(n, { yaw: 0, pitch: 0, lantern: false })).game
  assert.ok(after.bookSolved)
  assert.ok(!after.matchBookmarks(solution))
  assert.equal(after.journal.filter((item) => item.key === 'readers').length, 1)
  const flooded = restoreNight(before).game
  assert.ok(!flooded.bookSolved)
  flooded.advanceTo(149)
  assert.ok(!flooded.ended)
  assert.ok(!flooded.atBook)
  assert.ok(!flooded.matchBookmarks(solution))
})
