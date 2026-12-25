import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { deckBays, exitStations } from '../src/deckBays.ts'
import { layouts, roomByKey } from '../src/manifest.ts'
import { place } from '../src/catalog.ts'
import { throughPane } from '../src/throughGlass.ts'

test('each glazed bay faces a furnished space or passage and clears the deck doors', () => {
  assert.equal(deckBays.length, 131)
  assert.equal(new Set(deckBays.map((b) => [b.deck, b.side, b.x].join('/'))).size, deckBays.length)
  assert.equal(deckBays.filter((b) => b.room).length, 46)
  assert.equal(deckBays.filter((b) => b.id.startsWith('hall')).length, 44)
  assert.equal(deckBays.filter((b) => b.id === 'stairs').length, 7)
  assert.equal(deckBays.filter((b) => b.id === 'gym').length, 8)
  for (const b of deckBays) {
    if (b.room) assert.equal(b.room, roomByKey.get(b.id))
    else if (b.id.startsWith('hall')) assert.equal(b.id, 'hall' + b.deck)
    else assert.equal(place(b.id).id, b.id)
    for (const door of exitStations(b.deck, b.side)) assert.ok(Math.abs(b.x - door) >= 1.42)
    for (const c of layouts[b.deck]) {
      if (!c.kind || c.dir !== b.side || c.side !== b.side || c === b.room || c.target === b.id) continue
      assert.ok(Math.abs(c.x - b.x) > c.w / 2 + 0.553, [b.id, b.x, c.title])
    }
  }
})

test('the four corners of each window remain fixed for a moving and crouching observer', () => {
  const cam = new PerspectiveCamera()
  for (const b of deckBays) {
    for (const [dx, dy, d] of [
      [0, 0, 0.31],
      [-1.6, 0.25, 2.5],
      [0.88, -1, 0.65],
    ]) {
      const eye = new Vector3(b.x + dx * b.side, b.y + dy, b.z + d * b.side)
      assert.ok(throughPane(cam, eye, b))
      const a = b.inside
      for (const sx of [-1, 1])
        for (const sy of [-1, 1]) {
          const q = new Vector3(
            a.x + sx * 0.553 * Math.cos(a.yaw),
            a.y + sy * 0.584,
            a.z - sx * 0.553 * Math.sin(a.yaw),
          ).project(cam)
          assert.ok(Math.abs(q.x - sx) < 1e-6 && Math.abs(q.y - sy) < 1e-6 && Math.abs(q.z + 1) < 1e-6, b.id)
        }
    }
  }
})
