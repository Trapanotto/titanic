import { setImmediate as tick } from 'node:timers/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
import { asset, takeAsset, portraitBytes, requestTextures } from '../src/assets.ts'

test('completed preloads stay shared until consumed, then release their payload without resetting progress', async (t) => {
  const name = 'heads/eye.webp'
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('eye'))
  const preload = await asset(name)
  const [first, second] = await Promise.all([takeAsset(name), takeAsset(name)])
  assert.equal(first, preload)
  assert.equal(second, first)
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(portraitBytes(), 13360)
  const fresh = await takeAsset(name)
  assert.notEqual(fresh, first)
  assert.equal(fetch.mock.callCount(), 2)
  assert.equal(portraitBytes(), 13360)
})

test('each tour shares exactly its nine initial files across preload and decoding', async (t) => {
  const files = ['atelier', 'yard', 'cast', 'backs', 'portraits', 'coats', 'trims', 'cabinet']
  const seen = []
  t.mock.method(globalThis, 'fetch', async (path) => {
    seen.push(path.slice(2))
    return new Response('texture')
  })
  for (const group of ['desktop', 'mobile']) {
    const expected =
      group === 'desktop'
        ? ['sky-small.webp', ...files.map((name) => name + '.webp')]
        : ['sky', ...files].map((name) => 'mobile/' + name + '.webp')
    requestTextures(group)
    await tick()
    requestTextures(group)
    await Promise.all(expected.map((file) => takeAsset(file)))
    assert.deepEqual(seen.splice(0).sort(), expected.sort())
  }
})
