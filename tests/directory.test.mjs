import test from 'node:test'
import assert from 'node:assert/strict'
import { restorePlan, searchDirectory } from '../src/directory.ts'
import { CustomTour, tourLink } from '../src/customTour.ts'
import { rooms } from '../src/manifest.ts'
import { tourStops } from '../src/tourStops.ts'

test('directory folds accents, German spelling and short cabin numbers', () => {
  assert.equal(searchDirectory('  · -'), undefined)
  assert.deepEqual(searchDirectory('xyzxyz'), [])
  assert.equal(searchDirectory('Cafe')[0].name, 'Café Parisien')
  assert.equal(searchDirectory('Heissluftbad')[0].name, 'Heißluftbad')
  assert.equal(searchDirectory('Kabine C 1').length, 1)
  assert.equal(searchDirectory('C-1')[0], searchDirectory('C01')[0])
  assert.equal(searchDirectory('C 41')[0].goal.number, 41)
  assert.equal(searchDirectory('F-Deck Schwimmbad')[0].goal.target, 'pool')
  assert.equal(searchDirectory('Freitreppe F-Deck')[0].goal.deck, 6)
  assert.equal(searchDirectory('Schwimmbad').filter((d) => d.point).length, 15)
  assert.equal(searchDirectory('Tuerkisches Bad').filter((d) => d.point).length, 7)
})

test('every room and walkable station remains searchable', () => {
  for (const goal of rooms)
    assert.ok(
      searchDirectory(goal.title).some((d) => d.goal === goal && !d.point),
      goal.title,
    )
  for (const point of tourStops)
    assert.ok(
      searchDirectory(point.name).some((d) => d.point === point),
      point.name,
    )
})

test('a tour keeps a snapshot and advances from precise stations to cabins and rooms', () => {
  const plan = ['Steuerrad', 'C41', 'Schwimmbad'].map((q) => searchDirectory(q)[0])
  const tour = new CustomTour(plan)
  plan.splice(1)
  assert.equal(tour.label, '1/3 · Steuerrad')
  assert.equal(tour.reached('bridge', undefined, tour.mark), true)
  assert.equal(tour.reached('bridge', undefined, { ...tour.mark, x: 5 }), false)
  const cabin = tour.following()
  assert.equal(cabin.label, '2/3 · C41')
  assert.equal(cabin.reached('hall3', cabin.goal, { x: 0, z: 0 }), true)
  const pool = cabin.following()
  assert.equal(pool.label, '3/3 · Schwimmbad')
  assert.equal(pool.reached('pool', undefined, { x: 0, z: 0 }), true)
  assert.equal(pool.following(), undefined)
})

test('links keep ordered catalogue stops, discard private parameters and reject stale entries', () => {
  const stops = ['Café Parisien', 'Steuerrad', 'C41', 'Steuerrad'].map((q) => searchDirectory(q)[0])
  const url = new URL(tourLink('https://example.org/titanic/?raum=bad&test#abc', stops))
  assert.equal(url.pathname, '/titanic/')
  assert.equal(url.hash, '')
  assert.deepEqual([...url.searchParams.keys()], stops.map(() => 'rundgang'))
  const ids = url.searchParams.getAll('rundgang')
  assert.deepEqual(restorePlan(ids), stops)
  assert.deepEqual(restorePlan([...ids, 'room/unknown']), [])
})
