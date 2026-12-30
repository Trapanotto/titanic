import test from 'node:test'
import assert from 'node:assert/strict'
import { lightTour, modestDevice, sceneRatio } from '../src/renderLimits.ts'
import { NightQuality, nightRatio } from '../src/nightQuality.ts'
import { preferences } from '../src/preferences.ts'

test('Bound internal 3D pixels in both orientations, preserve sharp captures', () => {
  for (const [width, height, dpr, mobile] of [
    [390, 844, 3, true],
    [1024, 1366, 2, true],
    [1366, 768, 1, false],
    [1920, 1080, 2, false],
  ]) {
    const ratios = [0, 1, 2].map((level) => sceneRatio(dpr, width, height, mobile, level))
    assert.ok(ratios[0] <= dpr && ratios[1] < ratios[0] && ratios[2] < ratios[1])
    assert.ok(width * height * ratios[0] ** 2 <= (mobile ? 1050000 : 2073600) + 1)
    assert.equal(sceneRatio(dpr, height, width, mobile, 0), ratios[0])
    assert.equal(nightRatio(dpr, 'sharp', 2, width, height, mobile), Math.min(1.6, dpr))
  }
})

test('Power saving defaults respect explicit frame limits, including unlimited', () => {
  assert.equal(modestDevice(4), true)
  assert.equal(modestDevice(8, 4), true)
  assert.equal(modestDevice(8), false)
  assert.equal(preferences(null, false, true).rate, 60)
  assert.equal(preferences(null, false, false, true).rate, 30)
  for (const rate of [0, 30, 60]) assert.equal(preferences({ rate }, false, true, true).rate, rate)
})

test('A 30 FPS target does not trigger artificial overload, real pressure still does', () => {
  for (const modest of [true, false]) {
    const q = new NightQuality(modest)
    let count = 0
    for (let i = 0; i < 1200; i++) if (q.present((i * 1000) / 120)) count++
    assert.equal(count, modest ? 300 : 600)
    assert.equal(q.level, 0)
    for (let i = 0; i < 80; i++) q.present(10000 + i * 55)
    assert.equal(q.level, 2)
    for (let i = 0; i < 2400; i++) q.present(14400 + (i * 1000) / 120)
    assert.equal(q.level, 0)
  }
})

test('Linux laptops can start light before any graphics context is created', () => {
  assert.equal(lightTour(8, 'Linux x86_64', ''), true)
  assert.equal(lightTour(12, 'Linux x86_64', ''), false)
  assert.equal(lightTour(8, 'Win32', ''), false)
  assert.equal(lightTour(8, 'Linux armv8l', ''), false)
  assert.equal(lightTour(16, 'Win32', '?schnell=1'), true)
  assert.equal(lightTour(16, 'Win32', '?schnell=0'), false)
})
