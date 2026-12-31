import test from 'node:test'
import assert from 'node:assert/strict'
import { Governor, classify, makeQuality } from '../src/core/quality.ts'

/** Feed frames of `ms`; `cost` lets the frame time follow the scale. */
const run = (g, frames, ms) => { let changes = 0; for (let i = 0; i < frames; i++) if (g.frame(typeof ms === 'function' ? ms(g.scale) : ms)) changes++; return changes }

test('leaves a smooth game alone', () => {
  let shed = 0
  const g = new Governor(0.5, () => shed++)
  assert.equal(run(g, 3000, 16.7), 0)
  assert.equal(run(g, 3000, 8.3), 0)
  assert.equal(g.scale, 1); assert.equal(shed, 0)
})

test('scales down under load, never below the minimum', () => {
  const g = new Governor(0.6, () => {})
  assert.ok(run(g, 90, 33) >= 1)
  assert.ok(g.scale < 1)
  run(g, 2000, 40)
  assert.equal(g.scale, 0.6)
})

test('finds a scale that holds the frame rate when pixels are the bottleneck', () => {
  let shed = 0
  const g = new Governor(0.5, () => shed++)
  run(g, 3000, s => 4 + 24 * s * s)
  assert.ok(4 + 24 * g.scale ** 2 <= 21, `scale ${g.scale}`)
  assert.ok(g.scale > 0.6); assert.equal(shed, 0)
})

test('recovers slowly once the load is gone', () => {
  const g = new Governor(0.5, () => {})
  run(g, 1000, 45)
  assert.equal(g.scale, 0.5)
  run(g, 200, 16)
  assert.equal(g.scale, 0.5, 'not at once')
  run(g, 4000, 16)
  assert.equal(g.scale, 1)
})

test('sheds features only when the lowest scale does not help', () => {
  const at = []
  const g = new Governor(0.5, () => at.push(g.scale))
  run(g, 1200, 45)
  assert.ok(at.length >= 1)
  assert.ok(at.every(s => s <= 0.51), 'only at the minimum')
  const n = at.length
  run(g, 1200, 23)
  assert.equal(at.length, n, 'bearable frame times cost no features')
})

test('ignores pauses and single hitches', () => {
  let shed = 0
  const g = new Governor(0.5, () => shed++)
  g.pause(60)
  assert.equal(run(g, 60, 100), 0)
  assert.equal(run(g, 500, 900), 0, 'frames after a hidden tab')
  for (let i = 0; i < 40; i++) { run(g, 1, 70); run(g, 40, 16) }
  assert.equal(g.scale, 1); assert.equal(shed, 0)
})

/** A screen shows a finished frame only at its next refresh. */
const vsync = (cost, hz) => (Math.ceil((cost * hz) / 1000 - 1e-6) * 1000) / hz
/** Seconds of play with a cost in ms by scale and time. */
const play = (g, seconds, hz, cost) => {
  let t = 0, changes = 0, slow = 0
  while (t < seconds) { const ms = vsync(cost(g.scale, t), hz); t += ms / 1000; if (ms > 21) slow += ms / 1000; if (g.frame(ms)) changes++ }
  return { changes, slow }
}

test('a 30 Hz cap or a busy processor costs neither resolution nor features', () => {
  for (const [hz, cost] of [[30, 20], [60, 24]]) {
    let shed = 0
    const g = new Governor(0.55, () => shed++)
    play(g, 60, hz, () => cost)
    assert.equal(g.scale, 1); assert.equal(shed, 0)
    play(g, 20, 60, s => 5 + 60 * s * s)
    assert.ok(g.scale < 0.6, 'still reacts to a heavier scene')
  }
})

for (const hz of [50, 60, 90, 120]) {
  test(`settles on a ${hz} Hz screen that is slightly too much`, () => {
    let shed = 0
    const g = new Governor(0.5, () => shed++), cost = s => 3 + 22 * s * s
    play(g, 60, hz, cost)
    const { changes, slow } = play(g, 240, hz, cost)
    assert.ok(changes <= 10, `${changes} changes`); assert.ok(slow < 6, `${slow} s slow`)
    assert.ok(g.scale > 0.55 && g.scale < 1); assert.equal(shed, 0)
  })
  test(`full resolution returns on a ${hz} Hz screen`, () => {
    const g = new Governor(0.5, () => {})
    play(g, 180, hz, (s, t) => (t % 120 < 60 ? 3 + 30 * s * s : 5))
    play(g, 90, hz, () => 5)
    assert.equal(g.scale, 1)
  })
}

const PC = { touch: false, cores: 8, memory: 8 }, PHONE = { touch: true, cores: 8, memory: 8 }
for (const [gpu, h, tier] of [
  ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', { ...PC, cores: 32 }, 0],
  ['llvmpipe (LLVM 15.0.7, 256 bits)', PC, 0],
  ['ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)', PC, 0],
  ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)', PC, 3],
  ['ANGLE (AMD, AMD Radeon RX 6800 XT Direct3D11 vs_5_0 ps_5_0, D3D11)', PC, 3],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)', PC, 3],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M4, Unspecified Version)', PC, 2],
  ['Apple GPU', PC, 2],
  ['ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 6GB Direct3D11 vs_5_0 ps_5_0)', PC, 2],
  ['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0)', PC, 1],
  ['ANGLE (Intel, Intel(R) HD Graphics 4000 Direct3D11 vs_5_0 ps_5_0)', { ...PC, cores: 4 }, 0],
  ['Mesa DRI Intel(R) HD Graphics 520 (SKL GT2)', { ...PC, cores: 4, memory: 4 }, 0],
  ['Unknown', { ...PC, cores: 2, memory: 4 }, 0],
  ['Unknown', PC, 1],
  ['Apple GPU', { touch: true, cores: 6, memory: 8 }, 1],
  ['Apple GPU', { touch: true, cores: 4, memory: 8 }, 1],
  ['Adreno (TM) 740', PHONE, 1],
  ['Adreno (TM) 660', PHONE, 1],
  ['Adreno (TM) 610', PHONE, 0],
  ['Adreno (TM) 506', PHONE, 0],
  ['Mali-T830', PHONE, 0],
  ['Mali-G52 MC2', PHONE, 0],
  ['Mali-G715', PHONE, 1],
  ['Adreno (TM) 730', { ...PHONE, memory: 2 }, 0],
]) test(`${gpu} (${h.touch ? 'touch' : 'desktop'}, ${h.cores} cores) → tier ${tier}`, () => assert.equal(classify(gpu, h), tier))

test('tiers grow monotonically and the compact one leaves out everything costly', () => {
  const q = [0, 1, 2, 3].map(makeQuality)
  for (const k of ['detail', 'tex', 'dpr', 'shadow', 'mirror', 'aniso']) for (let i = 1; i < 4; i++) assert.ok(q[i][k] >= q[i - 1][k], `${k} at ${i}`)
  assert.deepEqual([q[0].shadow, q[0].mirror, q[0].msaa, q[0].post, q[0].pbr], [0, 0, 0, false, false])
})
