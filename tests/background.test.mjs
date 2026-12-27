import test from 'node:test'
import assert from 'node:assert/strict'
import { background } from '../src/background.ts'

function setup() {
  const workers = []
  const run = background(() => {
    const worker = {
      jobs: [],
      closed: false,
      postMessage(job) {
        if (job.input === 'bad') throw new Error('cannot clone')
        this.jobs.push(job)
      },
      terminate() {
        this.closed = true
      },
      reply(i, result) {
        this.onmessage({ data: { id: this.jobs[i].id, result } })
      },
    }
    workers.push(worker)
    return worker
  })
  return { run, workers }
}

test('overlapping requests for the same geometry complete independently', async () => {
  const { run, workers } = setup()
  const first = run('ice'),
    second = run('ice')
  assert.equal(workers.length, 1)
  workers[0].reply(1, 'second')
  assert.equal(await second, 'second')
  assert.equal(workers[0].closed, false)
  workers[0].reply(0, 'first')
  assert.equal(await first, 'first')
  assert.equal(workers[0].closed, true)
})

test('progress renews the deadline, a silent worker releases waiters and late events cannot stop a retry', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { run, workers } = setup()
  const first = run('bearer'),
    second = run('strapwork'),
    third = run('ice')
  t.mock.timers.tick(18000)
  workers[0].reply(0, 'ready')
  assert.equal(await first, 'ready')
  t.mock.timers.tick(18000)
  assert.equal(workers[0].closed, false)
  t.mock.timers.tick(2000)
  assert.deepEqual(await Promise.all([second, third]), [undefined, undefined])
  assert.equal(workers[0].closed, true)
  const retry = run('ice')
  workers[0].onerror()
  workers[0].reply(2, 'stale')
  workers[1].reply(0, 'fresh')
  assert.equal(await retry, 'fresh')
})

test('construction, posting and decoding errors leave fallbacks usable', async () => {
  const blocked = background(() => {
    throw new Error('blocked')
  })
  assert.equal(await blocked('ice'), undefined)
  const { run, workers } = setup()
  const valid = run('bearer')
  assert.equal(await run('bad'), undefined)
  assert.equal(workers[0].closed, false)
  workers[0].reply(0, 'ready')
  assert.equal(await valid, 'ready')
  const unreadable = run('ice')
  workers[1].onmessageerror()
  assert.equal(await unreadable, undefined)
  assert.equal(workers[1].closed, true)
})
