import assert from 'node:assert/strict'
import test from 'node:test'
import { nightControls, stickInput } from '../src/nightControls.ts'

test('Thumb input has a neutral centre and bounded diagonal speed for either stick size', () => {
  for (const r of [30, 45]) {
    assert.deepEqual(stickInput(2, -2, r), { x: 0, y: 0 })
    const p = stickInput(r, -r, r)
    assert.ok(Math.abs(Math.hypot(p.x, p.y) - 1) < 1e-8)
    assert.ok(p.x > 0 && p.y > 0)
    assert.ok(Math.abs(stickInput(0, -r * 0.57, r).y - 0.5) < 1e-8)
  }
})
test('Invalid saved controls reset to usable defaults', () => {
  assert.deepEqual(nightControls({ right: 'yes', turn: 1, speed: Infinity }), nightControls(null))
  assert.equal(nightControls({ speed: 1.5 }).speed, 1.5)
})
