import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stride } from '../src/gait.ts'
import { expression } from '../src/expression.ts'

test('feet stay planted through stance and rise clear of the deck during swing', () => {
  for (const span of [0.8, 1, 1.17]) {
    for (let i = 0; i <= 120; i++) {
      const phase = i / 120
      const l = stride(phase, span, 1, -1),
        r = stride(phase, span, 1, 1)
      assert.ok(Math.abs(l.height - r.height) < 1e-8)
      for (const [leg, off] of [
        [r, 0],
        [l, 0.5],
      ]) {
        const p = (phase + off) % 1
        const y = leg.height - 0.421 * Math.cos(leg.hip) - 0.394 * Math.cos(leg.hip + leg.knee)
        const z = -0.421 * Math.sin(leg.hip) - 0.394 * Math.sin(leg.hip + leg.knee)
        assert.ok(y >= 0.083 - 1e-7)
        if (p <= 0.5) {
          assert.ok(Math.abs(y - 0.083) < 1e-7)
          assert.ok(Math.abs(z + p * span - 0.25 * span) < 1e-7)
          assert.ok(Math.abs(leg.hip + leg.knee + leg.ankle) < 1e-7)
        } else if (p >= 0.7 && p <= 0.8) assert.ok(y > 0.171)
      }
    }
  }
})

test('independent facial controls blink, follow the visitor and settle', () => {
  for (let i = 0; i < 6; i++) {
    const m = [0, 0, 0, 0, 0],
      animate = expression({ morphTargetInfluences: m }, i)
    let closed = false
    for (let j = 0; j < 420; j++) {
      animate(j / 60, 0.51, -0.38, 1, 1 / 60)
      if (m[0] > 0.88) closed = true
      assert.ok(m.every(Number.isFinite))
    }
    assert.ok(closed)
    assert.ok(m[3] > 0.381 && m[4] < -0.23)
    for (let j = 420; j < 490; j++) animate(j / 60)
    assert.ok(Math.abs(m[3]) < 0.33 && Math.abs(m[4]) < 0.221)
  }
})

test('conversation opens the jaw in short bursts and settles on listening', () => {
  const weights = Array(6).fill(0)
  const animate = expression({ morphTargetInfluences: weights }, 1)
  const jaw = []
  for (let frame = 0; frame < 300; frame++) {
    animate(frame / 60, 0, 0, 0, 1 / 60, 1)
    jaw.push(weights[5])
  }
  assert.ok(Math.max(...jaw) > 0.78)
  assert.ok(jaw.filter((v) => v < 0.12).length > 20)
  animate(5, 0, 0, 0, 1 / 60, 0)
  assert.equal(weights[5], 0)
})
