import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3, WebGLRenderTarget } from 'three'
import { speakerScore } from '../src/attention.ts'
import { preferences, savedView } from '../src/preferences.ts'
import { rooms } from '../src/manifest.ts'
import { cropView } from '../src/doorView.ts'

test('Conversation candidates must be in front, in view and on the same side of a partition', () => {
  const p = { x: 0, z: 0, yaw: 0, pitch: 0 }
  const score = (x, z, walls = [], held = false) => speakerScore(p, x, 0, z, walls, held)
  assert.equal(score(0, 1), Infinity)
  assert.equal(score(1.8, -0.8), Infinity)
  assert.equal(score(0, -2, [[-1, 1, -1.2, -1]]), Infinity)
  assert.ok(score(0, -2) < score(0.9, -1.65))
  assert.ok(score(0, -2, [], true) < score(0, -2))
  assert.ok(Number.isFinite(score(0, -2, [[-0.4, 0.4, -2.3, -1.6]])))
})
test('Preferences ignore malformed and out-of-range values and honor motion preferences', () => {
  const defaults = preferences(null, true)
  assert.equal(defaults.movement, 0)
  assert.deepEqual(
    preferences({ vignette: null, readingTime: 99, haze: 0.3, lens: -1, sound: 'false', settings: 1 }, true),
    defaults,
  )
  const p = preferences(
    { exposure: -0.6, textSize: 1.5, ambience: 0.4, effects: 0, high: false, sound: false },
    false,
  )
  assert.equal(p.effects, 0)
  assert.equal(p.high, false)
  assert.equal(p.textSize, 1.5)
  assert.equal(p.exposure, -0.6)
  assert.equal(p.sound, false)
})
test('Restoring a saved cabin validates its floor and rejects broken camera data', () => {
  const c = rooms.find((c) => c.kind === 'engineers')
  const pin = { x: c.x, z: 8, yaw: Math.PI, pitch: -0.11, id: 'hall0', key: c.key, tier: 0, label: c.title }
  assert.deepEqual(savedView(pin), pin)
  for (const change of [
    { key: 'absent' },
    { id: 'film' },
    { id: 'hall1' },
    { x: null },
    { yaw: Infinity },
    { pitch: 6 },
  ])
    assert.equal(savedView({ ...pin, ...change }), undefined)
})
test('Window and door crops preserve full-resolution screen pixels', () => {
  const camera = new PerspectiveCamera(64, 16 / 9, 0.04, 5400)
  const target = new WebGLRenderTarget(1920, 1080)
  const points = [new Vector3(1, 0.1, -5), new Vector3(-0.1, 0.3, -2), new Vector3(0.4, 0.1, -7)]
  const before = points.map((v) => v.clone().project(camera))
  assert.ok(cropView(camera, target, 750, 404, 1556, 820))
  for (const [i, v] of points.entries()) {
    const p = v.clone().project(camera)
    assert.ok(Math.abs(750 + 403 * (p.x + 1) - 960 * (1 + before[i].x)) < 1e-6)
    assert.ok(Math.abs(404 + 208 * (p.y + 1) - 540 * (1 + before[i].y)) < 1e-6)
    assert.ok(p.clone().unproject(camera).distanceTo(v) < 1e-8)
  }
  assert.equal(cropView(camera, target, 40, 40, 40, 40), false)
  target.dispose()
})

test('quality steps and frame rate survive a reload, unknown ones do not', () => {
  const steps = preferences({ high: true, adaptive: false, tier: 3, rate: 30 }, false)
  assert.deepEqual([steps.tier, steps.rate], [3, 30])
  // Automatic always starts from the same step.
  assert.equal(preferences({ adaptive: true, tier: 3 }, false).tier, 2)
  const odd = preferences({ adaptive: false, tier: 9, rate: 47 }, false)
  assert.deepEqual([odd.tier, odd.rate], [2, 0])
  // What was saved as "Maximal" before there were steps is now "Hoch".
  assert.equal(preferences({ high: true, adaptive: false }, false).tier, 2)
})
