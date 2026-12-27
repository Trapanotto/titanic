import test from 'node:test'
import assert from 'node:assert/strict'
import { collections, passPanel } from '../src/boardingPass.ts'
import { missions, MissionBook } from '../src/missions.ts'
import { checkpoint } from '../src/preferences.ts'

test('every completed mission fills exactly one slot and stays stamped on replay', () => {
  const book = new MissionBook(null)
  assert.deepEqual(
    collections(book)
      .flatMap((group) => group.list.map((m) => m.id))
      .sort(),
    missions.map((m) => m.id).sort(),
  )
  for (const m of missions) {
    assert.ok(book.finish(new m.route(m.count - 1)))
    book.save(new m.route(), checkpoint(m.start, { pitch: -0.09, ...m.start }))
  }
  const loaded = new MissionBook(book.data())
  assert.ok(collections(loaded).every((group) => !group.next && group.count === group.list.length))
  const pass = passPanel(loaded, 12, 23, false)
  assert.match(pass, /ALLE STEMPEL GESAMMELT/)
  assert.match(pass, /12 \/ 23 ERLEBNISSE/)
  assert.doesNotMatch(pass, /data-mission=/)
})

test('an unfinished assignment takes precedence over starting a new mission in its collection', () => {
  const book = new MissionBook(null)
  const [first, second] = collections(book)
  const last = first.list.at(-1)
  book.save(new last.route(1), checkpoint(last.start, { pitch: -0.09, ...last.start }))
  const resumed = new MissionBook(book.data())
  assert.equal(collections(resumed)[0].next, last)
  assert.equal(collections(resumed)[1].next, second.list[0])
  assert.match(passPanel(resumed, 0, 23, false), /Fortsetzen/)
  assert.doesNotMatch(passPanel(resumed, 0, 23, true), /data-mission=/)
  resumed.finish(new last.route(last.count - 1))
  assert.equal(collections(resumed)[0].next, first.list[0])
})
