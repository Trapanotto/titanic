import { test } from 'node:test'
import assert from 'node:assert/strict'
import { weatherDeck } from '../src/hull.ts'

function walk(id, start, waypoints) {
  const f = weatherDeck(id)
  const p = start ? { x: start[0], z: start[1] } : { ...f.spawn }
  assert.ok(f.clear(p.x, p.z), id + ' start')
  for (const [x, z] of waypoints) {
    f.move(p, x - p.x, z - p.z)
    assert.ok(
      Math.hypot(p.x - x, p.z - z) < 0.01,
      id + ' obstruction near ' + JSON.stringify(p) + ' heading for ' + x + ', ' + z,
    )
  }
}
test('both sides of the promenades join around the after end of each deckhouse', () => {
  for (const s of [-1, 1]) {
    walk(
      'promenade',
      [68, s * 12.19],
      [
        [-75, s * 12.19],
        [-75, -s * 12.19],
        [68, -s * 12.19],
      ],
    )
    // The continuous walking lane passes inboard of the davits and
    // outboard of the deck chairs, changing lanes at the two open bays.
    walk(
      'boat',
      [64, s * 9.33],
      [
        [20, s * 9.33],
        [20, s * 11.25],
        [-26, s * 11.25],
        [-26, s * 9.33],
        [-75, s * 9.33],
        [-75, -s * 9.33],
        [-26, -s * 9.33],
        [-26, -s * 11.25],
        [20, -s * 11.25],
        [20, -s * 9.33],
        [64, -s * 9.33],
      ],
    )
  }
})
test('the foremast can be reached and climbed, and the nest gives a view both ways', () => {
  walk('fore', null, [
    [106, 0.58],
    [106, 4.83],
    [100.4, 4.83],
    [100.4, 4],
    [92, 4],
    [91, 0],
  ])
  const deck = weatherDeck('fore')
  const [up] = deck.ladders,
    nest = up.destination
  assert.ok(deck.clear(up.x, up.z))
  assert.ok(nest.clear(nest.spawn.x, nest.spawn.z))
  assert.equal(nest.ladders[0].destination, deck)
  const p = { ...nest.spawn }
  for (const [x, z] of [
    [88.7, 0.66],
    [87.38, 0.66],
  ])
    nest.move(p, x - p.x, z - p.z)
  assert.ok(p.x < 87.4)
  // Nobody falls out.
  nest.move(p, -9, 0)
  nest.move(p, 0, 9)
  assert.ok(Math.hypot(p.x - 87.98, p.z) < 1.1)
})
test('both marked companionways can be reached past the deck fittings directly from the respective spawn point', () => {
  walk('stern', null, [
    [-111, 0],
    [-102.68, 0],
  ])
  for (const s of [-1, 1])
    walk('fore', null, [
      [106, 0.58],
      [106, s * 4.83],
      [100, s * 4.83],
      [100, 0],
      [96.68, 0],
    ])
  for (const s of [-1, 1])
    walk('fore', null, [
      [110.64, 0.58],
      [110.64, s * 6.987],
      [106, s * 6.987],
      [106, s * 4.83],
      [100, s * 4.83],
      [100, 0],
      [96.68, 0],
    ])
})
