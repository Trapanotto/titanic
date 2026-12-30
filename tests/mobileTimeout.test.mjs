import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as tick } from 'node:timers/promises'

test('mobile textures borrow time only before the first byte and within their group', (t) =>
  checkQueue(t, [
    'mobile/cast.webp',
    'mobile/trims.webp',
    'mobile/yard.webp',
    'mobile/sky.webp',
    'yard.webp',
  ]))
test('desktop textures follow the same rule independently', (t) =>
  checkQueue(t, ['sky-small.webp', 'cabinet.webp', 'coats.webp', 'cast.webp', 'mobile/backs.webp']))

async function checkQueue(t, files) {
  const { asset } = await import('../src/assets.ts?' + files[0])
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const advance = (ms) => {
    now += ms
    t.mock.timers.tick(ms)
  }
  const streams = new Map()
  t.mock.method(
    globalThis,
    'fetch',
    async (path, { signal }) =>
      new Response(
        new ReadableStream({
          start(controller) {
            streams.set(path.slice(2), { controller, signal })
          },
        }),
      ),
  )
  const transfers = files.map(asset)
  const [busy, queued, stalled, silent, other] = files.map((file) => streams.get(file))
  const chunk = new Uint8Array(100)
  stalled.controller.enqueue(chunk)
  await tick()
  advance(11000)
  busy.controller.enqueue(chunk)
  await tick()
  advance(1000)
  assert.equal(queued.signal.aborted, false)
  assert.equal(silent.signal.aborted, false)
  assert.equal(stalled.signal.aborted, true)
  assert.equal(other.signal.aborted, true)
  queued.controller.enqueue(chunk)
  await tick()
  advance(2000)
  assert.equal(queued.signal.aborted, false)
  assert.equal(silent.signal.aborted, true)
  advance(9000)
  assert.equal(busy.signal.aborted, true)
  assert.equal(queued.signal.aborted, false)
  advance(1000)
  assert.equal(queued.signal.aborted, true)
  // The mock keeps the streams open so we can inspect the original abort
  // signals without starting a new attempt.
  for (const { controller } of streams.values()) controller.close()
  await Promise.all(transfers)
}
