import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as tick, setTimeout as wait } from 'node:timers/promises'
import { asset, watchDownload } from '../src/assets.ts'

test('streamed assets share one progress update per frame and stop at the next stage', async (t) => {
  const frames = new Map()
  const streams = new Map()
  let next = 0
  const original = globalThis.fetch
  t.after(() => {
    watchDownload(undefined)
    globalThis.fetch = original
    delete globalThis.requestAnimationFrame
    delete globalThis.cancelAnimationFrame
  })
  globalThis.requestAnimationFrame = (callback) => {
    const id = next++
    frames.set(id, callback)
    return id
  }
  globalThis.cancelAnimationFrame = (id) => frames.delete(id)
  globalThis.fetch = async (url) =>
    new Response(
      new ReadableStream({
        start(controller) {
          streams.set(url, controller)
        },
      }),
    )
  const reports = []
  watchDownload((...args) => reports.push(args))
  const paint = () => {
    assert.equal(frames.size, 1)
    const [callback] = frames.values()
    frames.clear()
    callback()
  }

  const one = asset('heads/eye.webp')
  const two = asset('heads/lashes.webp')
  assert.equal(asset('heads/eye.webp'), one)
  const eye = streams.get('./heads/eye.webp')
  const lashes = streams.get('./heads/lashes.webp')
  for (let i = 0; i < 100; i++) {
    eye.enqueue(new Uint8Array(10))
    lashes.enqueue(new Uint8Array(20))
  }
  await tick()
  assert.equal(reports.length, 0)
  paint()
  const total = 13360 + 12552
  assert.deepEqual(reports, [[3000 / total, 3000, total]])
  // A connection breaks after 1000 bytes. Repeating the first 500
  // must neither double count them nor roll the displayed total back.
  eye.error(new Error('connection reset'))
  await tick()
  await wait(950)
  const retry = streams.get('./heads/eye.webp')
  assert.notEqual(eye, retry)
  retry.enqueue(new Uint8Array(500))
  await tick()
  assert.equal(frames.size, 0)
  retry.enqueue(new Uint8Array(600))
  await tick()
  paint()
  assert.deepEqual(reports[1], [3100 / total, 3100, total])
  retry.close()
  lashes.close()
  await Promise.all([one, two])
  paint()
  assert.deepEqual(reports[2], [1, total, total])

  const late = asset('yard.webp')
  const yard = streams.get('./yard.webp')
  yard.enqueue(new Uint8Array(16))
  await tick()
  assert.equal(frames.size, 1)
  watchDownload(undefined)
  assert.equal(frames.size, 0)
  yard.close()
  await late
  assert.equal(frames.size, 0)
  assert.equal(reports.length, 3)
})
