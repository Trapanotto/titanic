import test from 'node:test'
import assert from 'node:assert/strict'
import { minimap } from '../src/minimap.ts'

test('minimap skips stationary frames and redraws after movement, route and floor changes', () => {
  let draws = 0
  const context = new Proxy(
    {
      clearRect() {
        draws++
      },
      createRadialGradient: () => ({ addColorStop() {} }),
    },
    { get: (obj, key) => obj[key] ?? (() => {}) },
  )
  const button = { hidden: false, querySelector: () => ({ width: 320, getContext: () => context }) }
  const draw = minimap(button)
  const state = {
    id: 'bridge',
    swimming: false,
    view: { x: 0, z: 1, yaw: 0 },
    floor: { tier: 0, region: [-10, 10, -10, 10], blocks: [] },
  }
  draw(state, 0)
  state.view.x += 0.003
  draw(state, 40)
  assert.equal(draws, 1)
  state.view.x += 0.003
  draw(state, 80)
  state.view.yaw += 0.2
  draw(state, 120)
  assert.equal(draws, 3)
  const target = { x: 3, z: 2 }
  draw(state, 160, target)
  draw(state, 200, { ...target })
  assert.equal(draws, 4)
  target.x++
  draw(state, 240, target)
  draw(state, 280)
  state.floor = { ...state.floor }
  draw(state, 320)
  assert.equal(draws, 7)
  state.swimming = true
  draw(state, 360)
  assert.equal(button.hidden, true)
  assert.equal(draws, 7)
})
