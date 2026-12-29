import test from 'node:test'
import assert from 'node:assert/strict'
import { Night } from '../src/night.ts'
import { FootWake } from '../src/nightWake.ts'

test('wet footfalls alternate and fade while stationary', () => {
  const n = new Night(160),
    wake = new FootWake()
  n.player = { x: 0, z: 4 }
  n.advanceTo(140)
  assert.equal(wake.update(n, 0, 0, 0), false)
  assert.ok(wake.update(n, 0.5, Math.PI, 0))
  assert.ok(wake.rings[1].x > 0)
  assert.ok(wake.update(n, 1, 2 * Math.PI, 0))
  assert.ok(wake.rings[2].x < 0)
  assert.equal(wake.update(n, 2.7, 2 * Math.PI, 0), false)
})
test('dry steps, jumps and scene changes do not leave rings', () => {
  const n = new Night(),
    wake = new FootWake()
  wake.update(n, 0, 0, 0)
  assert.equal(wake.update(n, 0.3, Math.PI, 0), false)
  n.player = { x: 0, z: 4 }
  n.advanceTo(140)
  assert.equal(wake.update(n, 0.6, 2 * Math.PI, 0), false)
  assert.ok(wake.update(n, 1, 3 * Math.PI, 0))
  assert.equal(wake.update(new Night(), 0, 0, 0), false)
  assert.ok(wake.rings.every((r) => r.w === 0))
})
