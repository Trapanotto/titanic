import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as tick } from 'node:timers/promises'
import { asset } from '../src/assets.ts'

test('portraits wait for ship transfers, share requests and release slots on failure', async (t) => {
  const pending = new Map()
  t.mock.method(globalThis, 'fetch', (path) => new Promise((resolve) => pending.set(path.slice(2), resolve)))
  const finish = (file, status = 200) => {
    const resolve = pending.get(file)
    assert.ok(resolve, file)
    pending.delete(file)
    resolve(new Response('data', { status }))
  }
  const ship = ['backs.webp', 'atelier.webp', 'cabinet.webp', 'cast.webp', 'coats.webp']
  const names = Array.from({ length: 7 }, (_, i) => 'heads/head' + i + '.bin')
  const required = ship.map(asset)
  const heads = names.map(asset)
  const results = Promise.allSettled(heads)
  assert.equal(asset(names[0]), heads[0])
  assert.deepEqual([...pending.keys()], ship)
  finish(ship[0])
  await tick()
  assert.equal(pending.size, 4)
  for (const file of ship.slice(1)) finish(file)
  await Promise.all(required)
  assert.deepEqual([...pending.keys()], names.slice(0, 4))
  // A later mandatory file must still bypass the queue.
  const sky = asset('sky-small.webp')
  finish('sky-small.webp')
  await sky
  finish(names[0], 404)
  await tick()
  assert.deepEqual([...pending.keys()], names.slice(1, 5))
  for (const file of names.slice(1)) {
    finish(file)
    await tick()
  }
  assert.deepEqual(
    (await results).map((result) => result.status),
    ['rejected', ...Array(6).fill('fulfilled')],
  )
  assert.equal(pending.size, 0)
})
