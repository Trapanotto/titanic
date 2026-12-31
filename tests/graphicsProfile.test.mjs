import assert from 'node:assert/strict'
import test from 'node:test'
import {
  allowRefinement,
  compactAssets,
  displayProfile,
  measuredTier,
  outputRatio,
  shadowSize,
} from '../src/graphicsProfile.ts'

const desktop = { mobile: false, modest: false, recovering: false, saveData: false }
const laptop = { ...desktop, modest: true }
const phone = { ...desktop, mobile: true }
const auto = { adaptive: true, high: true, tier: 2 }
const ultra = { ...auto, tier: 3, adaptive: false }
const low = { ...auto, high: false }

test('walks stream textures, manual desktop and film get final materials, data saver stays compact', () => {
  assert.ok(compactAssets(desktop, true, false))
  assert.ok(!compactAssets(desktop, true, true))
  assert.ok(!compactAssets(desktop, false, false))
  for (const device of [laptop, phone]) assert.ok(compactAssets(device, true, true))
  for (const device of [
    { ...phone, recovering: true },
    { ...desktop, saveData: true },
  ]) {
    assert.ok(compactAssets(device, false, true))
    assert.ok(!allowRefinement(device, ultra, 0))
  }
  assert.ok(allowRefinement(desktop, auto, 0))
  assert.ok(!allowRefinement(laptop, low, 0))
  assert.ok(!allowRefinement(phone, auto, 2))
  assert.ok(!allowRefinement(phone, { ...low, adaptive: false }, 0))
})

test('GPU result and screen size select Ultra, with conservative defaults and manual override', () => {
  assert.equal(measuredTier(0, 2073600), 2)
  assert.equal(measuredTier(1, 2073600), 3)
  assert.equal(measuredTier(1, 8294400), 2)
  assert.equal(measuredTier(12, 2073600), 0)
  assert.equal(displayProfile(auto, desktop, 3).tier, 3)
  assert.equal(displayProfile(auto, laptop, 3).tier, 0)
  assert.equal(displayProfile(auto, phone, 3).tier, 2)
  assert.equal(displayProfile(ultra, laptop, 0).tier, 3)
  assert.equal(displayProfile(ultra, { ...phone, recovering: true }, 3).tier, 0)
  assert.equal(auto.tier, 2)
})

test('automatic supersampling and shadows yield under pressure, fixed Ultra stays sharp', () => {
  const fast = displayProfile(auto, desktop, 3)
  const scale = (profile, level) => outputRatio(1, 1920, 1080, desktop, profile, level, false)
  assert.ok(scale(fast, 0) > 1)
  assert.equal(scale(fast, 1), 1)
  assert.equal(scale(ultra, 2), scale(fast, 0))
  assert.deepEqual(
    [0, 1, 2].map((level) => shadowSize(fast, level)),
    [4096, 2048, 1536],
  )
  assert.equal(shadowSize(ultra, 2), 4096)
})

test('presentation buffers fit the device in both orientations and low quality photos restore density', () => {
  for (const [device, profile, ceiling] of [
    [phone, low, 1050000],
    [laptop, low, 2073600],
    [desktop, ultra, 8294400],
    [phone, ultra, 3200000],
    [desktop, auto, 5184000],
  ]) {
    const ratio = outputRatio(3, 1920, 1200, device, profile, 0, false)
    assert.ok(1920 * 1200 * ratio ** 2 <= ceiling + 1)
    assert.equal(outputRatio(3, 1200, 1920, device, profile, 0, false), ratio)
  }
  assert.equal(outputRatio(3, 1080, 720, phone, low, 2, true), 2)
})
