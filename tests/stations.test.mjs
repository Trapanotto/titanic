import test from 'node:test'
import assert from 'node:assert/strict'
import { boilerRooms, layouts } from '../src/manifest.ts'
import { readFileSync } from 'node:fs'
import { chart, drawing } from './stationsDrawing.mjs'
import { divisions, boilerDivisions, engineDivision, funnelAxes, overCasing } from '../src/shipSection.ts'
import { funnels } from '../src/hull.ts'

test('the section reproduces the 850 foot table, and the plant doors lie inside the correct compartments', () => {
  assert.equal(
    divisions.reduce((n, q) => n + q.feet, 0),
    850,
  )
  assert.deepEqual(
    boilerDivisions.map((q) => q.from),
    [...'JHGFED'],
  )
  for (const [i, door] of [...boilerRooms, find(9, 'Maschinenraum')].entries()) {
    const q = boilerDivisions[i] ?? engineDivision
    assert.ok(door.x > q.aft && door.x < q.forward, door.title)
  }
  assert.equal(readFileSync(chart, 'utf8').replaceAll('\r\n', '\n'), drawing())
})

test('funnel axes remain clear down to D and access to stacked rooms lines up', () => {
  assert.deepEqual(funnelAxes, funnels)
  for (const deck of layouts.slice(0, 5))
    for (const c of deck)
      if (c.kind && c.dir !== c.side && overCasing(c.x, c.w)) assert.equal(c.kind, 'casing', c.key)
  for (const [target, n] of [
    ['stairs', 7],
    ['third', 2],
    ['mail', 2],
    ['squash', 2],
  ]) {
    const doors = layouts.flat().filter((c) => c.target === target)
    assert.equal(doors.length, n)
    for (const c of doors) {
      assert.equal(c.z, doors[0].z)
      assert.ok(Math.abs(c.x - doors[0].x) < (target === 'mail' ? 0.06 : 1e-6))
    }
  }
})

function find(deck, title) {
  const matches = layouts[deck].filter((room) => room.title === title)
  assert.equal(matches.length, 1, title)
  return matches[0]
}

test('the lamp room is on the port side of the forecastle near the forward well', () => {
  const lamp = find(3, 'Lampenraum')
  assert.equal(lamp.side, -1)
  assert.ok(lamp.x > find(3, 'Matrosenquartier').x)
  assert.ok(Math.abs(lamp.x - 96) < 2)
})

test('the forward holds run aft from the forepeak, with lower orlop at the first hold', () => {
  const bow = find(8, 'Vorpiek')
  const holds = Array.from({ length: 7 }, (_, i) => find(8, 'Frachtraum ' + (i + 1)))
  const forward = [bow, ...holds.slice(0, 6)]
  for (const [i, room] of forward.entries()) {
    assert.ok(room.x > 0, room.title)
    if (i) assert.ok(forward[i - 1].x - room.x >= room.w * 0.9, room.title)
    if (i > 1) assert.equal(room.side, -forward[i - 1].side, room.title)
  }
  for (const title of ['Unteres Orlop · Gepäck', 'Unteres Orlop · Ladung']) {
    const { x } = find(8, title)
    assert.ok(x >= holds[0].x && x <= bow.x, title)
  }
  assert.ok(holds[6].x < find(8, 'Vorratsraum').x)
  assert.ok(Math.abs(find(8, 'Postlager').x - find(8, 'Postlager auf Orlop').x) < 6)
})

test('each numbered coal bunker faces its corresponding boiler room across the machinery passage', () => {
  assert.equal(boilerRooms.length, 6)
  for (const [i, door] of boilerRooms.entries()) {
    const bunker = find(9, 'Bunker ' + (i + 1))
    assert.equal(door.title, 'Kesselraum ' + (i + 1))
    assert.equal(bunker.side, -door.side)
    assert.ok(Math.abs(bunker.x - door.x) < 0.01, bunker.title)
  }
})
