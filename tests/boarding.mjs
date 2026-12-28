import { effects } from '../src/clips.ts'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const b = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await b.newPage({ viewport: { width: 1440, height: 864 } })
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const state = () =>
  p.evaluate(() => {
    const s = qa.world.state
    return [s.id, s.view.x, s.view.z, s.current?.key, s.action?.kind]
  })
const walk = async (key, ms) => {
  await p.keyboard.down(key)
  await p.waitForTimeout(ms)
  await p.keyboard.up(key)
}
// A room jump holds the first steps back while it loads, so walk until the
// door has been passed instead of for a fixed time.
const walkInto = async (id) => {
  // Keys pressed while a new place is still loading are forgotten.
  await p.waitForFunction(() => !qa.world.fitting && document.querySelector('#busy').hidden)
  await p.keyboard.down('w')
  await p
    .waitForFunction((n) => qa.world.state.id === n, id, { timeout: 12000 })
    .finally(() => p.keyboard.up('w'))
}
// A room that has never been shown keeps the last picture until it is ready.
const snap = async (name) => {
  await p.waitForFunction(() => !qa.world.fitting)
  await p.waitForTimeout(360)
  await p.screenshot({ path: 'qa-runs/walk/' + name + '.jpg', quality: 94 })
  console.log(name, await state())
}
const set = async (x, z, yaw, pitch = 0) =>
  p.evaluate((obj) => Object.assign(qa.world.state.view, obj), { x, z, yaw, pitch })
const waitAction = async (name) =>
  p.waitForFunction((n) => qa.world.state.action?.kind === n, name, { timeout: 5800 })
try {
  await mkdir('qa-runs/walk', { recursive: true })
  await p.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await p.click('[data-action=tour]:visible')
  await p.waitForFunction(() => !!window.qa)
  await p.evaluate(() => qa.go('boat'))
  await p.waitForFunction((names) => names.every((name) => qa.audio.samples.buffers.has(name)), effects, {
    timeout: 20000,
  })
  const energy = await p.evaluate(async () => {
    const c = qa.audio.ctx,
      a = c.createAnalyser(),
      arr = new Float32Array(2048)
    qa.audio.mix.connect(a)
    await new Promise((r) => setTimeout(r, 500))
    a.getFloatTimeDomainData(arr)
    qa.audio.mix.disconnect(a)
    return Math.max(...arr.map(Math.abs))
  })
  console.log('Audio peak', energy)
  assert.ok(energy > 0.002)
  await set(0, 12.92, 2.3, -0.46)
  await p.keyboard.press('Space')
  await snap('jump')
  await waitAction('return')
  await set(0, 21, 0, 0.38)
  await walk('w', 330)
  await snap('swim')
  assert.ok((await state())[2] < 21)
  await p.keyboard.press('r')
  await p.waitForFunction(() => !qa.world.state.swimming)
  // Through the middle of the deck door. Its frame stops anyone further aside.
  await set(0, 8.21, 0)
  await walk('w', 860)
  await snap('inside')
  assert.equal((await state())[0], 'hall0')
  await set(33.32, 1.31, Math.PI / 2, -0.36)
  await walk('w', 2830)
  await snap('landing')
  assert.equal((await state())[0], 'hall1')
  await p.keyboard.press('m')
  await p.fill('#finder', 'C41')
  await p.click('#found button:first-child')
  await snap('outside')
  await p.keyboard.down('w')
  await p
    .waitForFunction(() => qa.world.state.action?.kind === 'light', undefined, { timeout: 15000 })
    .finally(() => p.keyboard.up('w'))
  await snap('cabin')
  await p.keyboard.press('r')
  await snap('dark')
  await p.keyboard.press('r')
  await p.keyboard.down('s')
  await p
    .waitForFunction(() => !qa.world.state.current, undefined, { timeout: 15000 })
    .finally(() => p.keyboard.up('s'))
  assert.ok(!(await state())[3])
  await p.keyboard.press('m')
  await p.fill('#finder', 'türkisches bad')
  await p.click('#found button:first-child')
  await walkInto('bath')
  await snap('bath')
  assert.equal((await state())[0], 'bath')
  await p.evaluate(() => (qa.world.state.view.yaw = Math.PI))
  await walkInto('hall6')
  await snap('return')
  assert.equal((await state())[0], 'hall6')
  await p.evaluate(() => qa.go('wireless'))
  await waitAction('morse')
  await p.keyboard.press('r')
  await p.fill('#telegram', 'MGY')
  await p.click('[data-action=send]')
  await p.evaluate(() => qa.go('pool'))
  await waitAction('pool')
  await p.keyboard.press('r')
  await waitAction('rise')
  await snap('pool')
  await p.keyboard.press('r')
  await p.evaluate(() => qa.go('bridge'))
  await waitAction('helm')
  await p.keyboard.press('r')
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  console.log(errors)
  await b.close()
}
