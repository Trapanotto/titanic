import { position, stations, connectingRod, rpm } from '../src/engineMotion.ts'
import { fixedY } from '../src/engineMetals.ts'
import { joinTank, sections, throat } from '../src/stokeholds.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { materials, release } from '../src/craft.ts'
import { place } from '../src/catalog.ts'
import { interior } from '../src/rooms.ts'
globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }),
}
await materials()

test('the two four-crank engines keep their stroke, phases and constant connecting rod length', () => {
  assert.deepEqual(
    stations.map((s) => s.bore),
    [97, 54, 84, 97],
  )
  assert.deepEqual(
    stations.map((s) => s.dead),
    [206, 0, 106, 260],
  )
  for (const side of [-1, 1])
    for (const v of stations) {
      const top = ((v.dead / 360) * 60) / rpm
      const first = position(top, side, v)
      const low = position(top + 30 / rpm, side, v)
      assert.ok(Math.abs(first.pinX) < 1e-7)
      assert.ok(Math.abs(first.crossY - low.crossY - 1.905) < 1e-7)
      for (let i = 0; i < 360; i++) {
        const t = ((i / 360) * 60) / rpm
        const state = position(t, side, v)
        assert.ok(Math.abs(Math.hypot(state.pinX, state.pinY - state.crossY) - connectingRod) < 1e-7)
        assert.ok(Math.abs(state.pinX - connectingRod * Math.sin(state.inclination)) < 1e-7)
        assert.ok(Math.abs(state.crossY - (fixedY + connectingRod)) <= 0.953)
      }
    }
})
test('the service crossing clears both shafts, the workers stand on deck and the K opening remains accessible', () => {
  const root = new Group(),
    ticks = []
  const p = place('engine')
  const f = interior(root, p, ticks)
  joinTank(f, sections[0])
  const walk = { ...f.spawn }
  const go = (x, z) => {
    f.move(walk, x - walk.x, z - walk.z)
    assert.ok(Math.hypot(x - walk.x, z - walk.z) < 1e-6, JSON.stringify({ walk, x, z }))
  }
  go(0, 9.53)
  go(throat(1).x, 9.53)
  go(throat(1).x, p.length / 2 + 0.18)
  go(throat(1).x, 9.53)
  go(0, 9.53)
  for (const s of [-1, 1]) {
    go(9.67 * s, 9.53)
    go(9.67 * s, -9.53)
    go(5.13 * s, -9.53)
    assert.ok(f.height(walk.x, walk.z) > fixedY + 0.42)
    go(0, -9.53)
    assert.equal(f.height(0, -9.53), 0)
    go(0, 9.53)
  }
  const crew = root.children.filter((o) => o.userData.role === 'worker')
  assert.equal(crew.length, 3)
  for (const actor of crew) {
    const { x, y, z } = actor.position
    assert.ok(f.clear(x, z))
    assert.equal(f.height(x, z), y)
  }
  const motions = root.children.filter((o) => o.userData.engineMoving)
  assert.ok(motions.length > 0 && motions.length < 72)
  const sample = motions.map((m) => m.instanceMatrix.array.slice())
  for (const tick of ticks) tick(0.127, 1 / 60)
  for (const [j, m] of motions.entries()) {
    assert.ok(m.instanceMatrix.array.every(Number.isFinite))
    assert.ok(m.instanceMatrix.array.some((v, i) => v !== sample[j][i]))
  }
  release(root)
})
