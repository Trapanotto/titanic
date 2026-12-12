import { test } from 'node:test'
import assert from 'node:assert/strict'
import { places, decks, adjacent, levels } from '../src/catalog.ts'
import { crossWell } from '../src/landings.ts'
import { Floor } from '../src/walk.ts'
import { filmFrame, duration, shots } from '../src/sequence.ts'
import { weatherDeck, beam, makeVessel } from '../src/hull.ts'
import { approach } from '../src/pilot.ts'
import { encounter } from '../src/encounters.ts'
import { interior } from '../src/rooms.ts'
import { materials, release } from '../src/craft.ts'
import { Group, Scene } from 'three'

// Texture sources are immaterial to geometry tests. Real WebGL and image decoding run in journey.mjs.
globalThis.Image = class {
  width = 1200
  async decode() {}
}
globalThis.document = {
  createElement() {
    return {
      getContext() {
        return new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
      },
    }
  },
}
await materials()

test('the complete tour cycles in both directions, every level is represented', () => {
  assert.equal(new Set(places.map((p) => p.id)).size, places.length)
  assert.equal(levels.length, decks.length)
  for (let i = 0; i < decks.length; i++) assert.ok(places.some((p) => p.deck === i))
  for (const p of places) {
    assert.equal(adjacent(adjacent(p.id, 1).id, -1), p)
    assert.ok(p.width > 0 && p.length > 0 && p.height > 2)
  }
})
test('movement slides along walls, even on long frames', () => {
  const f = new Floor(30, 12)
  f.add(0, 0, 0.02, 12)
  const p = { x: -4, z: 0 }
  f.move(p, 11, 3)
  assert.ok(p.x < -0.24 && Math.abs(p.z - 3) < 0.0001 && f.clear(p.x, p.z))
})
test('a complete film is seekable and all lens and hull values remain finite', () => {
  assert.equal(shots.length, 12)
  let last = filmFrame(0)
  for (let i = 0; i <= duration * 60; i++) {
    const t = i / 60,
      pose = filmFrame(t)
    for (const v of Object.values(pose).flat()) assert.ok(Number.isFinite(v))
    for (const half of ['bow', 'stern'])
      for (let i = 0; i < 4; i++) assert.ok(Math.abs(last[half][i] - pose[half][i]) < 0.5)
    if (t < 56) assert.deepEqual(pose.bow, pose.stern)
    assert.ok(pose.power >= 0 && pose.power <= 1)
    last = pose
  }
  assert.ok(last.stern[0] < -140)
  assert.equal(last.fade, 1)
  assert.deepEqual(filmFrame(67), filmFrame(67))
})
test('the body and the davits have the intended counts and projection', () => {
  const w = makeVessel(new Scene())
  assert.equal(w.boats.length, 16)
  assert.equal(w.stacks.length, 4)
  assert.ok(beam(0) * 2 > 28 && beam(0) * 2 < 28.2)
  assert.ok(beam(133) < 1 && beam(-134) < 1)
  for (const id of ['boat', 'fore', 'promenade']) {
    const f = weatherDeck(id),
      p = { ...f.spawn }
    assert.ok(f.clear(p.x, p.z))
    f.move(p, id === 'fore' ? -3 : 3, 0)
    assert.ok(Math.abs(p.x - f.spawn.x) > 2.9)
  }
})
test('each interior has finite geometry, headroom and an accessible approach', () => {
  for (const p of places) {
    if (['boat', 'fore', 'promenade', 'suite'].includes(p.id)) continue
    const root = new Group(),
      updates = []
    const f = interior(root, p, updates)
    const start = f.spawn
    assert.ok(f.clear(start.x, start.z), p.id)
    const walks = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].map(([x, z]) => {
      const v = { ...start }
      f.move(v, x, z)
      return Math.hypot(v.x - start.x, v.z - start.z)
    })
    assert.ok(Math.max(...walks) > 0.44, p.id + ' lacks space')
    for (const u of updates) u(16, 0.016)
    root.updateMatrixWorld(true)
    root.traverse((m) => {
      assert.ok(m.matrixWorld.elements.every(Number.isFinite), p.id)
      if (m.isInstancedMesh) assert.ok(m.instanceMatrix.array.every(Number.isFinite), p.id)
    })
    if (p.id === 'stairs') {
      const v = { ...start }
      f.move(v, 1, 0)
      f.move(v, 0, -5.5)
      const turn = crossWell(f, v)
      turn.move(v, 0, -3.6)
      assert.equal(turn.height(v.x, v.z), 1.65)
      turn.move(v, 2.5, 0)
      turn.move(v, 0, 4.1)
      const boat = crossWell(turn, v)
      assert.equal(boat.tier, -1)
      boat.move(v, 0, 5.42)
      assert.ok(boat.height(v.x, v.z) > 3.2)
      boat.move(v, -3.5, 0)
      assert.equal(
        approach(p.id, { ...v, yaw: Math.PI }, undefined, undefined, new Set(), '', boat.tier)?.target,
        'hall0',
      )
    }
    release(root)
  }
})
test('each conversation points to a valid station', () => {
  for (const { id } of places)
    for (const role of ['officer', 'lady', 'guest', 'steward', 'worker'])
      for (const night of [false, true]) {
        const { target } = encounter(id, role, night)
        assert.ok(places.some((p) => p.id === target))
      }
})
