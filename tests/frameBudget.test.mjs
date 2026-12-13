import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DirectionalLight } from 'three'
import { FrameBudget } from '../src/frameBudget.ts'
import { deckShadow, auxiliaryShadow } from '../src/stableShadow.ts'
import { visibleSash } from '../src/sidePassages.ts'
import { deckBays } from '../src/deckBays.ts'

test('adapt to sustained missed frames, ignore pauses, and restore quality gradually', () => {
  const budget = new FrameBudget()
  let time = 1200
  const frame = (dt) => budget.update((time += dt), true)
  frame(16)
  for (let i = 0; i < 60; i++) frame(i === 32 ? 38 : 1000 / 60)
  assert.equal(budget.level, 0)
  frame(1000)
  for (let i = 0; i < 43; i++) frame(24)
  assert.equal(budget.level, 2)
  frame(3000)
  for (let i = 0; i < 202; i++) frame(12)
  assert.equal(budget.level, 1)
  assert.equal(budget.update(time + 24, false), 0)
})

test('a door view never replaces the main depth texture, even when it is cached', () => {
  const sun = new DirectionalLight()
  sun.castShadow = true
  const update = deckShadow(sun)
  const portal = auxiliaryShadow(sun)
  const original = sun.shadow
  update('boat', 1, true)
  assert.equal(original.needsUpdate, true)
  original.map = {}
  original.needsUpdate = false
  const restore = portal('a', 1)
  assert.notEqual(original, sun.shadow)
  assert.equal(sun.shadow.needsUpdate, true)
  restore()
  update('boat', 1.015, true)
  assert.equal(sun.shadow, original)
  assert.equal(original.needsUpdate, false)
  update('promenade', 1.021, true)
  assert.equal(original.needsUpdate, true)
  original.needsUpdate = false
  update('promenade', 1.055, true)
  assert.equal(original.needsUpdate, true)
  update('promenade', 1.061, false)
  assert.equal(original.autoUpdate, true)
})

test('a cabin wall hides adjacent sashes while its own window stays visible from the door', () => {
  for (const b of deckBays.filter((b) => b.room)) {
    const pane = b.side * 11.66
    assert.ok(visibleSash(b, { x: b.x, z: 6 * b.side }, pane))
    assert.ok(visibleSash(b, { x: b.x + b.room.w * 0.4, z: 8 * b.side }, pane))
    assert.equal(visibleSash(b, { x: b.x + b.room.w, z: 8 * b.side }, pane), false)
    assert.equal(visibleSash(b, { x: b.x - 4, z: 6 * b.side }, pane), false)
  }
})
