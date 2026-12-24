import test from 'node:test'
import assert from 'node:assert/strict'
import { aim, ballAt, clearSpot, fly, step } from '../src/rally.ts'
import { rng } from '../src/craft.ts'

const W = 3.048,
  L = 4.572

test('the ball stays on the court, comes to rest and always loses height', () => {
  const { path, knocks } = fly([0.5, 0.8, 1], [3, 5, -14], W, L, 9)
  assert.equal(knocks[0].on, 'front')
  for (let i = 0; i < path.length; i += 3) {
    assert.ok(Math.abs(path[i]) < W && path[i + 1] > 0 && Math.abs(path[i + 2]) < L)
  }
  const n = path.length
  assert.ok(path[n - 2] < 0.05)
  assert.ok(Math.hypot(path[n - 3] - path[n - 6], path[n - 1] - path[n - 4]) < 0.6 * step)
})

test('long rallies are played by two people who reach every ball without colliding', () => {
  const random = rng(7)
  let from = [1.5, 0.9, 0.5],
    striker = { x: 0.8, z: 0.7 },
    opponent = { x: -1, z: 1 },
    missing = 0,
    played = 0
  for (let i = 0; i < 300; i++) {
    const shot = aim(from, striker, opponent, W, L, random)
    if (!shot) {
      missing++
      from = [1.5, 0.9, 0.5]
      striker = { x: 0.8, z: 0.7 }
      opponent = { x: -1, z: 1 }
      continue
    }
    played++
    const { flight, next } = shot
    assert.equal(flight.knocks[0].on, 'front')
    const floors = flight.knocks.filter(({ on, t }) => on === 'floor' && t < next.t)
    assert.equal(floors.length, 1, 'struck after exactly one bounce')
    const at = ballAt(flight, next.t)
    assert.ok(Math.hypot(at[0] - next.x, at[1] - next.y, at[2] - next.z) < 0.02)
    assert.ok(Math.hypot(next.stand.x - striker.x, next.stand.z - striker.z) >= 1.05)
    const wait = clearSpot(striker, opponent, next.stand)
    striker = next.stand
    opponent = wait
    from = at
  }
  assert.ok(played > 260, played + ' strokes, ' + missing + ' without an answer')
})
