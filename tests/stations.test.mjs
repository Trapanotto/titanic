import test from 'node:test'
import assert from 'node:assert/strict'
import { boilerRooms, layouts } from '../src/manifest.ts'
import { readFileSync } from 'node:fs'
import { chart, drawing } from './stationsDrawing.mjs'
import {
  divisions,
  boilerDivisions,
  engineDivision,
  funnelAxes,
  overCasing,
  stairTrunks,
  trunkHalfLength,
} from '../src/shipSection.ts'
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
  for (const [d, deck] of layouts.slice(0, 5).entries())
    for (const c of deck)
      if (c.kind && c.dir !== c.side && overCasing(c.x, c.w, d)) assert.equal(c.kind, 'casing', c.key)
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

test('Lowe’s officer groups and the captain’s three rooms share the correct passage sides', () => {
  const port = ['Leitender', 'Erster', 'Zweiter', 'Dritter', 'Fünfter', 'Sechster'].map((t) =>
    find(0, t + ' Offizier'),
  )
  for (const [i, c] of port.entries()) {
    assert.equal(c.side, -1)
    if (i) assert.ok(c.x < port[i - 1].x, c.title)
  }
  const starboard = [
    'Navigationszimmer',
    'Kapitänskajüte',
    'Schlafzimmer des Kapitäns',
    'Vierter Offizier',
    'Privatbad des Kapitäns',
    'Rauchzimmer der Offiziere',
  ].map((t) => find(0, t))
  for (const [i, c] of starboard.entries()) {
    assert.equal(c.side, 1)
    if (i) assert.ok(c.x < starboard[i - 1].x, c.title)
  }
  const passage = layouts[0].filter(
    (c) => c.target === 'boat' && c.side === 1 && c.x > starboard[5].x && c.x < starboard[3].x,
  )
  assert.equal(passage.length, 1)
  assert.ok(Math.abs(passage[0].x - 52.31) < 0.1)
})

test('the nine staff cabins and unnumbered C deck service spaces retain their locations', () => {
  const staff = layouts.flat().filter((c) => c.kind === 'stewardess')
  assert.deepEqual(
    staff.filter((c) => c.title.includes('ersten')).map((c) => c.deck),
    [1, 2, 3, 3, 3, 4, 5],
  )
  assert.deepEqual(
    staff.filter((c) => c.title.includes('zweiten')).map((c) => c.deck),
    [5, 6],
  )
  const officers = ['Oberstewards', 'Restaurantleiters', 'Assistenzarztes'].map((t) =>
    find(3, 'Kabine des ' + t),
  )
  for (const [i, c] of officers.entries()) {
    assert.equal(c.side, -1)
    assert.equal(c.dir, -1)
    assert.equal(c.number, 0)
    if (i) assert.ok(Math.abs(c.x - officers[i - 1].x - c.w) < 1e-6)
  }
  const dining = find(3, 'Speisesalon für Zofen und Kammerdiener')
  const pantry = find(3, 'Anrichte für Zofen und Kammerdiener')
  assert.equal(pantry.z, dining.z)
  assert.ok(Math.abs(dining.x - dining.w / 2 - stairTrunks[0] - trunkHalfLength) < 1e-6)
  assert.ok(Math.abs(pantry.x - dining.x - dining.w) < 1e-6)
  assert.equal(find(3, 'Kleiderbügelei').kind, 'pressing')
})

test('the three refrigeration levels are stacked in K–L and after cargo doors follow the subdivision table', () => {
  function inDivision(room, letter) {
    const q = divisions.find((v) => v.from === letter)
    assert.ok(room.x > q.aft && room.x < q.forward, room.title)
  }
  const compressor = find(9, 'Kältemaschinen der Firma J. & E. Hall')
  const chamber = find(8, 'Verdampferraum der Kälteanlage')
  const pumps = find(8, 'Pumpenraum der Solekühlung')
  const tanks = find(7, 'Rücklauftanks der Solekühlung')
  for (const room of [compressor, chamber, pumps, tanks]) {
    assert.equal(room.side, -1)
    inDivision(room, 'K')
  }
  assert.equal(chamber.x, compressor.x)
  assert.ok(Math.abs(chamber.x - tanks.x) < 1)
  assert.ok(Math.abs(pumps.x - chamber.x - chamber.w) < 1e-6)
  for (const name of ['Turbinenraum', 'Kondensatoren']) inDivision(find(9, name), 'L')
  for (const name of ['Lichtmaschinen', 'Schaltraum der Lichtmaschinen']) inDivision(find(9, name), 'M')
  for (const kind of ['mutton', 'greens', 'florist', 'soda', 'champagne', 'restaurantstores']) {
    const doors = layouts[8].filter((c) => c.kind === kind)
    assert.equal(doors.length, 1, kind)
    inDivision(doors[0], 'M')
  }
  inDivision(find(8, 'Kühlraum für verderbliche Fracht'), 'N')
  inDivision(find(8, 'Frachtraum 7'), 'O')
})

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
