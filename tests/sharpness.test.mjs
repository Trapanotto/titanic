import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pixelRatio, sharpShare, Pace } from '../src/sharpness.ts'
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
          // A monitor of up to two pixels to the unit shows every one of them.
          if (!phone && screen <= 2 && (high || level < 2)) assert.equal(drawn, screen)
          if (!phone) assert.ok(drawn >= Math.min(screen, 2) * 0.85 - 1e-9)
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

test('the slowest devices are noticed too, and soon', () => {
  for (const dt of [120, 200, 260, 600]) {
    const budget = new FrameBudget()
    let time = 1200,
      spent = 0
    while (!budget.overtaxed && spent < 60000) {
      budget.update((time += dt), true)
      spent += dt
    }
    assert.ok(spent < 17000, dt + ' ms: ' + spent)
  }
  // Single hitches between smooth pictures do no harm.
  const budget = new FrameBudget()
  let time = 1200
  for (let i = 0; i < 600; i++) budget.update((time += i % 40 ? 16 : 400), true)
  assert.equal(budget.level, 0)
})

test('each quality step draws at least as many pixels as the one below', () => {
  for (const phone of [false, true])
    for (const screen of [1, 1.25, 1.5, 2, 3]) {
      const steps = [1, 2, 3].map((tier) => pixelRatio(screen, true, phone, tier))
      assert.ok(steps[0] <= steps[1] && steps[1] <= steps[2], steps + '')
      assert.ok(steps[0] >= Math.min(screen, 1), 'never softer than the page')
    }
  assert.equal(pixelRatio(2, true, false, 3), 2)
})

test('a limited frame rate is kept on screens of any beat', () => {
  for (const [screen, rate, expected] of [
    [60, 0, 60],
    [60, 60, 60],
    [59.94, 60, 59.94],
    [60, 30, 30],
    [120, 60, 60],
    [120, 30, 30],
    [144, 60, 60],
    [165, 30, 30],
  ]) {
    const pace = new Pace()
    let drawn = 0
    // A little jitter, as the browser has it.
    for (let i = 0; i < screen * 10; i++)
      drawn += pace.ready(1000 + (i * 1000) / screen + (i % 3) * 0.3, rate)
    assert.ok(Math.abs(drawn / 10 - expected) < 1.5, `${screen} Hz, ${rate}: ${drawn / 10}`)
  }
})

test('thirty pictures per second on request are not taken for strain', () => {
  const budget = new FrameBudget()
  let time = 1200
  for (let i = 0; i < 400; i++) budget.update((time += 1000 / 30), true, 2)
  assert.equal(budget.level, 0)
  assert.equal(budget.overtaxed, false)
  for (let i = 0; i < 80; i++) budget.update((time += 55), true, 2)
  assert.ok(budget.level > 0)
})

test('rate changes and long stalls restart pacing without bursts', () => {
  const pace = new Pace()
  for (const [now, rate] of [
    [1000, 30],
    [2000, 30],
    [2010, 60],
    [2020, 0],
    [2021, 30],
  ]) {
    assert.ok(pace.ready(now, rate))
    assert.equal(pace.ready(now + 8, rate), rate === 0)
  }
})

test('stable capped streams recover both quality steps even between display refresh rates', () => {
  for (const hz of [60, 75, 90, 120, 144, 165, 240]) {
    for (const rate of [30, 60]) {
      const budget = new FrameBudget()
      const pace = new Pace()
      const beat = 60 / rate
      let time = 1000
      const run = (seconds, expected) => {
        const start = time
        for (let i = 1; i <= seconds * hz; i++) {
          time = start + (i * 1000) / hz
          if (!pace.ready(time, rate)) continue
          budget.update(time, true, beat)
          if (expected !== undefined) assert.equal(budget.level, expected, hz + ' Hz at ' + rate)
        }
      }
      run(10, 0)
      for (let i = 0; i < 48; i++) budget.update((time += 30 * beat), true, beat)
      assert.equal(budget.level, 2)
      run(6, 2)
      run(13)
      run(5, 0)
    }
  }
})

test('a failed quality probe delays the next attempt on a constrained device', () => {
  const budget = new FrameBudget()
  let time = 1000
  const run = (count, dt) => {
    for (let i = 0; i < count; i++) budget.update((time += dt), true)
  }
  run(50, 25)
  assert.equal(budget.level, 2)
  run(550, 1000 / 60)
  assert.equal(budget.level, 1)
  run(30, 25)
  assert.equal(budget.level, 2)
  run(600, 1000 / 60)
  assert.equal(budget.level, 2)
  run(450, 1000 / 60)
  assert.equal(budget.level, 1)
})

test('switching from 30 to 60 fps discards the slower partial window', () => {
  const budget = new FrameBudget()
  let time = 1000
  for (let i = 0; i < 15; i++) budget.update((time += 1000 / 30), true, 2)
  for (let i = 0; i < 60; i++) assert.equal(budget.update((time += 1000 / 60), true), 0)
})
