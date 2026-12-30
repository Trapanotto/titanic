import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as tick } from 'node:timers/promises'
import { likenesses } from '../src/likeness.ts'
import { takeAsset } from '../src/assets.ts'

test('a stalled portrait snapshot frees active slots and skips queued files and retries', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const starts = []
  let cancelled = 0
  let recovered = false
  t.mock.method(globalThis, 'fetch', async (path, { signal }) => {
    starts.push(path)
    if (recovered) return new Response('fresh request')
    if (starts.length === 1) throw new Error('connection reset')
    return new Promise((_, reject) => {
      signal.addEventListener('abort', () => {
        cancelled++
        reject(signal.reason)
      })
    })
  })
  const snapshot = likenesses(true)
  await tick()
  assert.equal(starts.length, 5)
  t.mock.timers.tick(900)
  await tick()
  assert.equal(starts.length, 5)
  t.mock.timers.tick(1100)
  await snapshot
  await tick()
  assert.equal(cancelled, 4)
  t.mock.timers.tick(20000)
  await tick()
  assert.equal(starts.length, 5)
  recovered = true
  const files = ['eye', 'strands', 'skin0', 'skin1'].map((name) => takeAsset('heads/' + name + '.webp'))
  assert.equal(starts.length, 9)
  await Promise.all(files)
})
