import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Handheld } from '../src/handheld.ts'

test('step phase follows the path travelled at different display rates', () => {
  const sample = (hz) => {
    const h = new Handheld()
    for (let i = 1; i <= hz; i++) h.update(1 / hz, i / hz, 2.51 / hz, 1, 0, 1)
    return h
  }
  const a = sample(30),
    b = sample(144)
  for (const axis of ['height', 'pitch', 'yaw', 'roll', 'phase']) {
    assert.ok(Math.abs(a[axis] - b[axis]) < 1e-8)
  }
  const phase = a.phase
  for (let i = 0; i < 120; i++) a.update(1 / 60, i / 60, 0, 0, 0, 1)
  assert.equal(a.phase, phase)
  assert.ok(Math.abs(a.roll) < 1e-6)
})

test('zero body motion disables all camera offsets including when sprinting', () => {
  const h = new Handheld()
  h.update(0.12, 1.213, 0.618, -1, 0, 0)
  for (const axis of ['height', 'pitch', 'yaw', 'roll']) assert.ok(h[axis] === 0)
})
