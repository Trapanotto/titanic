import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pixelRatio, sharpShare } from '../src/sharpness.ts'
import { weakGraphics } from '../src/strength.ts'
import { FrameBudget } from '../src/frameBudget.ts'

test('no load ever makes the picture softer than the screen shows', () => {
  for (const phone of [false, true])
    for (const high of [false, true])
      for (const screen of [0.8, 1, 1.25, 1.5, 2, 3])
        for (const level of [0, 1, 2]) {
          const ratio = pixelRatio(screen, high, phone)
          const drawn = ratio * sharpShare(ratio, level, high, phone)
          assert.ok(drawn >= Math.min(screen, phone ? 1.5 : 1) - 1e-9, [phone, high, screen, level] + '')
          assert.ok(drawn <= screen + 1e-9)
        }
})

test('weak chips are told from strong ones, and a larger screen asks for more', () => {
  assert.equal(weakGraphics(0.7, 3840 * 2160), false)
  assert.equal(weakGraphics(5, 1366 * 768), false)
  assert.equal(weakGraphics(5, 3840 * 2160), true)
  assert.equal(weakGraphics(40, 1366 * 768), true)
})

test('only lasting strain marks a device as overtaxed', () => {
  const budget = new FrameBudget()
  let time = 1200
  const frames = (n, dt) => {
    for (let i = 0; i < n; i++) budget.update((time += dt), true)
  }
  frames(150, 40)
  assert.equal(budget.overtaxed, false)
  frames(1, 900)
  frames(260, 15)
  frames(150, 40)
  assert.equal(budget.overtaxed, false)
  frames(100, 40)
  assert.equal(budget.overtaxed, true)
})
