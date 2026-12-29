import test from 'node:test'
import assert from 'node:assert/strict'
import { MissionBook, missions, missionPanel } from '../src/missions.ts'
import { missionIds } from '../src/returnMenu.ts'
import { checkpoint } from '../src/preferences.ts'
import { Navigator } from '../src/navigator.ts'

test('return menu counts exactly the missions in the tour catalogue', () => {
  assert.deepEqual(missionIds, missions.map((mission) => mission.id))
})

const reload = (book) => new MissionBook(JSON.parse(JSON.stringify(book.data())))

test('all onboard missions retain independent progress and completion across replays', () => {
  let book = new MissionBook(null)
  for (const m of missions) {
    const position = checkpoint(m.start, { pitch: -0.09, ...m.start })
    assert.equal(book.save(new m.route(1), position), true)
    assert.equal(book.finish(new m.route(1)), false)
  }
  book = reload(book)
  assert.equal(book.open.size, 12)
  for (const m of missions) {
    const saved = book.open.get(m.id)
    assert.equal(saved.index, 1)
    assert.equal(saved.position.id, m.start.id)
    assert.equal(saved.position.key, m.start.goal.key)
    assert.equal(book.finish(new m.route(m.count - 1)), true)
    book = reload(book)
    assert.equal(book.open.has(m.id), false)
    assert.equal(book.finished.has(m.id), true)
  }
  assert.match(missionPanel(book), /12 von 12 abgeschlossen/)
  const m = missions[0]
  book.save(new m.route(), checkpoint(m.start, { pitch: -0.09, ...m.start }))
  book = reload(book)
  assert.equal(book.finished.size, 12)
  assert.equal(book.open.size, 1)
  assert.equal(book.open.get(m.id).index, 0)
})

test('ordinary walks, corrupt coordinates and invalid stages do not become mission saves', () => {
  const m = missions[0]
  const position = checkpoint(m.start, { pitch: -0.09, ...m.start })
  const book = new MissionBook({
    post: { done: true, index: m.count, position },
    training: { index: -1, position },
    wache: { index: 1.2, position },
    heizer: { index: 0, position: { ...position, x: Infinity } },
    unknown: { index: 0, position, done: true },
  })
  assert.equal(book.save(new Navigator(m.start.goal), position), false)
  assert.equal(book.open.size, 0)
  assert.deepEqual([...book.finished], ['post'])
})
