import { MailRound, mailStops } from '../src/mailRound.ts'
import { BathRound, bathRoundStops } from '../src/bathRound.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { GymRound, exercises } from '../src/gymRound.ts'
import { Navigator } from '../src/navigator.ts'
import { offices } from '../src/telegram.ts'
import { CustomTour } from '../src/customTour.ts'
import { destinationId, restorePlan, searchDirectory } from '../src/directory.ts'
import { rememberTour, restoreTour } from '../src/tourMemory.ts'
import { WatchRoute, watchStops } from '../src/watch.ts'
import { rooms, nameOf } from '../src/manifest.ts'
import { tourStops } from '../src/tourStops.ts'

const roundTrip = (route) => restoreTour(JSON.parse(JSON.stringify({ tour: rememberTour(route) })))

test('a saved walk resumes at the precise stop and preserves repeated visits', () => {
  const stops = ['C41', 'Steuerrad', 'C41'].map((q) => searchDirectory(q)[0])
  const tour = roundTrip(new CustomTour(stops).following())
  assert.equal(tour.label, '2/3 · Steuerrad')
  assert.equal(tour.mark, stops[1].point)
  assert.equal(tour.following().goal, stops[2].goal)
  assert.equal(tour.following().following(), undefined)
})

test('the bridge walk resumes at every leg, including the last one', () => {
  for (const [i, stop] of watchStops.entries()) {
    const route = roundTrip(new WatchRoute(i))
    assert.equal(route.goal, stop.goal)
    assert.equal(route.index, i)
    assert.equal(route.following()?.index, i + 1 < watchStops.length ? i + 1 : undefined)
  }
})

test('saved identifiers distinguish all rooms and points and resolve only catalogue data', () => {
  const entries = [
    ...rooms.map((goal) => ({ goal, name: nameOf(goal) })),
    ...tourStops.map((point) => ({ goal: point.goal, point, name: point.name })),
  ]
  const ids = entries.map(destinationId)
  assert.equal(new Set(ids).size, entries.length)
  assert.deepEqual(restorePlan(ids), entries)
  assert.deepEqual(restorePlan([ids[0], '<img src=x>']), [])
})

test('old saves, changed rooms and invalid indices do not start unrelated tours', () => {
  assert.equal(restoreTour({ id: 'bridge' }), undefined)
  assert.equal(roundTrip(undefined), undefined)
  for (const index of [NaN, -1, 2.5, '1', watchStops.length]) {
    assert.equal(restoreTour({ tour: { kind: 'bridge', index } }), undefined)
  }
  for (const stops of [[], null, 'x', [null], ['room/unknown/C41']]) {
    assert.equal(restoreTour({ tour: { kind: 'custom', index: 0, stops } }), undefined)
  }
})

test('single walks restore every cabin, room and exact catalogue point by identity', () => {
  for (const goal of rooms) {
    const route = roundTrip(new Navigator(goal))
    assert.equal(route.goal, goal)
    assert.equal(route.mark, undefined)
  }
  for (const point of tourStops) {
    const route = roundTrip(new Navigator(point.goal, point))
    assert.equal(route.goal, point.goal)
    assert.equal(route.mark, point)
  }
})

test('free markers, telegram tasks and stale destination IDs stay out of saved walks', () => {
  const point = tourStops[0]
  for (const mark of [...Object.values(offices), { ...point, x: 5 }]) {
    assert.equal(rememberTour(new Navigator(mark.goal, mark)), undefined)
  }
  for (const target of [null, 'room/unknown/C41', point, ['x']]) {
    assert.equal(restoreTour({ tour: { kind: 'destination', target } }), undefined)
  }
})

test('training resumes at each machine and only counts dismounts from the requested type', () => {
  for (const [i, { point, kind }] of exercises.entries()) {
    const leg = roundTrip(new GymRound(i))
    assert.equal(leg.index, i)
    assert.equal(leg.mark.x, point.x)
    assert.equal(leg.reached(), false)
    assert.equal(leg.completed('gym', { kind: 'sit', target: kind }), false)
    assert.equal(leg.completed('gym', { kind: 'rise' }), false)
    assert.equal(leg.completed('gym', { kind: 'rise', target: exercises[(i + 1) % 4].kind }), false)
    assert.equal(leg.completed('gym', { kind: 'rise', target: kind }), true)
    assert.equal(leg.following()?.index, i + 1 < exercises.length ? i + 1 : undefined)
  }
  assert.equal(restoreTour({ tour: { kind: 'gym', index: exercises.length } }), undefined)
})

test('pin walks follow a saved location across reordering and stop if removed', () => {
  const mark = { ...tourStops[0], x: 5 }
  const other = { ...mark, tier: 1 }
  const trip = { tour: rememberTour(new Navigator(mark.goal, mark), [mark, other]) }
  const restored = { ...mark }
  assert.equal(restoreTour(trip, [other, restored]).mark, restored)
  assert.equal(restoreTour(trip, [other]), undefined)
  assert.equal(restoreTour(trip), undefined)
})

test('bath visits resume and distinguish real actions from walking past or leaving a bench', () => {
  for (const [i, point] of bathRoundStops.entries()) {
    const leg = roundTrip(new BathRound(i))
    assert.equal(leg.index, i)
    assert.equal(leg.reached(point.id, undefined, point), i === 1 || i === 2)
    assert.equal(leg.completed('pool', { kind: 'rise' }), false)
    assert.equal(leg.completed('pool', { kind: 'rise', target: 'pool' }), i === 3)
    assert.equal(leg.completed('bath', { kind: 'fountain', target: 'open' }), false)
    assert.equal(leg.completed('bath', { kind: 'fountain', target: 'close' }), i === 0)
    assert.equal(leg.following()?.index, i < 3 ? i + 1 : undefined)
  }
  assert.equal(restoreTour({ tour: { kind: 'bath', index: bathRoundStops.length } }), undefined)
})

test('postal tasks require the correct room, working distance and direction even after a reload', () => {
  for (const [i, { point, action }] of mailStops.entries()) {
    const round = roundTrip(new MailRound(i))
    assert.equal(round.index, i)
    assert.equal(round.reached(), false)
    assert.equal(round.station('store', point), undefined)
    assert.equal(round.station('mail', { ...point, x: point.x + 1 }), undefined)
    assert.equal(round.station('mail', { ...point, yaw: point.yaw + Math.PI }).ready, false)
    assert.equal(round.station('mail', point).label, action)
    assert.equal(round.station('mail', point).ready, true)
    assert.equal(!!round.puzzle, i < 4)
    assert.equal(round.following()?.index, i < 4 ? i + 1 : undefined)
  }
  assert.equal(restoreTour({ tour: { kind: 'mail', index: mailStops.length } }), undefined)
})
