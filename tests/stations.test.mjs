import test from 'node:test'
import assert from 'node:assert/strict'
import { boilerRooms, layouts } from '../src/manifest.ts'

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
