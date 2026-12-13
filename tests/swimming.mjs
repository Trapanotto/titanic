import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'swimming')
await mkdir(dir, { recursive: true })
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const action = (kind) => p.waitForFunction((k) => qa.world.state.action?.kind === k, kind, { timeout: 5500 })
const move = (x, z, yaw, pitch) =>
  p.evaluate(
    (v) => {
      const s = qa.world.state
      if (!s.floor.clear(v.x, v.z)) throw Error('Blocked ' + JSON.stringify(v))
      Object.assign(s.view, v)
    },
    { x, z, yaw, pitch },
  )
async function shot(name) {
  await p.waitForTimeout(281)
  await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
}
try {
  await p.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await p.locator('[data-action=tour]:visible').click()
  await p.waitForFunction(() => !!window.qa)
  await p.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  await p.evaluate(() => qa.go('pool'))
  await action('pool')
  await shot('entry')
  const clip = { x: 535, y: 532, width: 366, height: 175 }
  const one = await p.screenshot({ clip })
  await p.waitForTimeout(369)
  const two = await p.screenshot({ clip })
  assert.ok(!one.equals(two), 'the water should move while standing still')
  await p.keyboard.press('r')
  await action('rise')
  await shot('surface')
  await p.keyboard.down('w')
  await p.waitForFunction(() => qa.world.state.view.z < -1.86, undefined, { timeout: 12800 })
  await p.keyboard.up('w')
  await p.evaluate(() => (qa.world.state.view.pitch = -0.713))
  await shot('basin')
  await p.keyboard.press('r')
  await p.waitForFunction(() => qa.world.state.view.z < -5)
  const after = await p.evaluate(() => {
    const s = qa.world.state
    return { free: s.floor.clear(s.view.x, s.view.z), x: s.view.x, z: s.view.z }
  })
  assert.ok(after.free && after.x > 1)
  await move(0, -5.578, Math.PI, -0.177)
  await shot('reverse')
  await move(-2.863, 0.97, Math.PI / 2, -0.337)
  await shot('changing')
  assert.notEqual(await p.evaluate(() => qa.world.state.action?.kind), 'pool')
  await move(3.406, 5.836, Math.PI, -0.292)
  await p.waitForFunction(() => qa.audio.tap.gain.value > 0.02, undefined, { timeout: 4600 })
  await shot('shower')
  await move(2.91, 0.264, -Math.PI / 2, -0.227)
  await p.waitForFunction(() => qa.audio.tap.gain.value < 0.005, undefined, { timeout: 4600 })
  await action('sit')
  await p.keyboard.press('r')
  await action('rise')
  await shot('bench')
  await p.keyboard.press('r')
  await action('sit')
  await p.evaluate(() => (qa.world.state.night = true))
  await move(0.328, 5.493, 0, -0.211)
  await shot('night')
  await p.evaluate(() => qa.go('stairs'))
  await p.evaluate(() => qa.go('pool'))
  await action('pool')
  assert.deepEqual(errors, [])
  console.log('PASS · swimming')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
