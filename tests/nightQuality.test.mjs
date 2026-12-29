import assert from 'node:assert/strict'
import test from 'node:test'
import { NightQuality, nightMode, nightRatio } from '../src/nightQuality.ts'

test('Battery mode presents 30 frames per second without catching up after pauses', () => {
  for (const hz of [60, 75, 90, 120, 144]) {
    const q = new NightQuality()
    q.resume('eco')
    let count = 0
    for (let i = 0; i < hz * 10; i++) if (q.present((i * 1000) / hz)) count++
    assert.equal(count, 300)
    assert.ok(q.present(50000))
    assert.ok(!q.present(50001))
    q.resume('eco')
    assert.ok(q.present(50002))
  }
})

test('Adaptive resolution responds to sustained slow frames and preserves photo resolution', () => {
  const q = new NightQuality()
  q.present(100)
  q.present(1600)
  assert.equal(q.level, 0)
  for (let i = 1; i <= 90; i++) q.present(1600 + i * 35)
  assert.equal(q.level, 2)
  assert.ok(nightRatio(3, q.mode, q.level) < 1.2)
  assert.equal(nightRatio(3, 'sharp', q.level), 1.6)
  assert.ok(q.simpleSea)
  q.resume('auto')
  q.present(50000)
  assert.equal(q.level, 2)
  // A capped stream cannot exceed its target. Each recovery step takes
  // eight stable seconds plus the end of the current measurement window.
  for (let i = 1; i <= 1800; i++) q.present(50000 + i * 10)
  assert.equal(q.level, 0)
  assert.ok(!q.simpleSea)
  q.resume('sharp')
  assert.equal(q.level, 0)
  assert.equal(nightRatio(3, 'eco', 0), 1)
  assert.equal(nightMode('unknown'), 'auto')
})

test('Rendered FPS excludes idle callbacks and pause time', () => {
  const q = new NightQuality()
  q.resume('eco')
  for (let i = 0; i <= 120; i++) q.present((i * 1000) / 60)
  assert.equal(q.fps, 30)
  assert.ok(q.simpleSea)
  q.resume('sharp')
  assert.equal(q.fps, 0)
  for (let i = 0; i <= 120; i++) q.present(50000 + (i * 1000) / 60)
  assert.equal(q.fps, 60)
  assert.ok(!q.simpleSea)
})
