import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { walkBearing, follow } from './follow.mjs'

const b = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await b.newPage({ viewport: { width: 1200, height: 750 } })
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-440))
})
const dir = 'qa-runs/engineWalk'
await mkdir(dir, { recursive: true })
async function shot(name) {
  await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 93 })
}
const url =
  (process.env.URL || 'http://127.0.0.1:5188/') +
  '?test&raum=kesselraum2&blick=feuerstand23achtern&ziel=manoeverstand'
try {
  await p.goto(url)
  await p.locator('[data-action=tour]:visible').click()
  await p.waitForFunction(() => window.qa?.world.state.compartment?.title === 'Kesselraum 2')
  await p.waitForFunction(() => !document.querySelector('#guide').hidden)
  const start = await p.evaluate(() => ({ ...qa.world.state.view }))
  assert.ok(Math.hypot(start.x, start.z + 4.765) < 0.001)
  assert.ok(Math.abs(Math.cos(start.yaw) + 1) < 0.001)
  await shot('start')
  await p.keyboard.press('m')
  await p.locator('[data-action=pin]').click()
  const route = ['boilers/Kesselraum 2', 'boilers/Kesselraum 1', 'engine']
  // Let the visible bearing steer the whole walk. Reading the approach to K
  // is solely for the screenshot. No coordinate or floor changes are injected.
  const throughK = () =>
    p.evaluate(async () => {
      const s = qa.world.state,
        room = s.id
      const deadline = performance.now() + 84000
      while (s.id === room && performance.now() < deadline) await new Promise(requestAnimationFrame)
      return { x: s.view.x, z: s.view.z, id: s.id }
    })
  const entered = throughK()
  const entry = p
    .waitForFunction(
      () => {
        const { compartment, view, id } = qa.world.state
        return (
          id === 'engine' ||
          (compartment?.title === 'Kesselraum 1' &&
            view.z < -2.24 &&
            Math.abs(view.x + 2.5908) < 0.38 &&
            Math.cos(view.yaw) > 0.614)
        )
      },
      null,
      { timeout: 84000 },
    )
    .then(() => shot('K'))
  const [outbound] = await Promise.all([walkBearing(p, 'Manöverstand'), entry])
  const passage = await entered
  assert.equal(passage.id, 'engine')
  assert.ok(Math.abs(passage.x + 2.5908) < 0.18 && passage.z > 10.08, JSON.stringify(passage))
  assert.deepEqual(outbound.path, route)
  assert.ok(Math.hypot(outbound.view.x - 0.241, outbound.view.z - 6.254) < 0.27)
  assert.equal(await p.textContent('#location'), 'Maschinenraum')
  await shot('stand')
  const left = throughK()
  const outboundK = p
    .waitForFunction(
      () => {
        const { id, view } = qa.world.state
        return (
          id === 'boilers' ||
          (id === 'engine' && view.z > 8.944 && Math.abs(view.x + 2.5908) < 0.61 && Math.cos(view.yaw) < -0.51)
        )
      },
      null,
      { timeout: 32000 },
    )
    .then(() => shot('Kreturn'))
  const [back] = await Promise.all([follow(p), outboundK])
  const returning = await left
  assert.equal(returning.id, 'boilers')
  assert.ok(Math.abs(returning.x + 2.5908) < 0.18 && returning.z < -2.9, JSON.stringify(returning))
  console.log('K', passage, returning)
  assert.deepEqual(back.path, route.slice().reverse())
  assert.equal(await p.textContent('#location'), 'Kesselraum 2')
  assert.ok(Math.hypot(start.x - back.view.x, start.z - back.view.z) < 0.46)
  await shot('return')
  assert.deepEqual(errors, [])
  console.log('PASS · engineWalk')
} catch (e) {
  await shot('failure')
  console.error(
    errors,
    await p.evaluate(() => ({
      id: window.qa?.world.state.id,
      view: window.qa?.world.state.view,
      status: document.querySelector('#status')?.textContent,
      guide: document.querySelector('#range')?.textContent,
    })),
  )
  throw e
} finally {
  await b.close()
}
