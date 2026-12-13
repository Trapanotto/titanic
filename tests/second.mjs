import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'second')
await mkdir(dir, { recursive: true })
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const action = (kind) => p.waitForFunction((k) => qa.world.state.action?.kind === k, kind, { timeout: 5200 })
async function move(x, z, yaw, pitch) {
  await p.evaluate(
    (v) => {
      const s = qa.world.state
      if (!s.floor.clear(v.x, v.z)) throw Error('Blocked ' + JSON.stringify(v))
      Object.assign(s.view, v)
    },
    { x, z, yaw, pitch },
  )
}
async function shot(name) {
  await p.waitForTimeout(276)
  await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
}
try {
  await p.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await p.locator('[data-action=tour]:visible').click()
  await p.waitForFunction(() => !!window.qa)
  await p.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  await p.evaluate(() => qa.go('second'))
  assert.equal(await p.evaluate(() => qa.world.state.id), 'second')
  await shot('entry')
  await move(2.229, 6.24, -1.168, -0.171)
  await shot('table')
  await move(11.522, 0.021, -1.879, 0.054)
  await shot('windows')
  await move(1.829, 0.112, 0.632, -0.117)
  await shot('mirror')
  await move(0.287, -2.838, 0.18, -0.068)
  await shot('buffet')
  await move(1.804, -9.727, -2.256, -0.124)
  await shot('rear')
  await move(6.986, -6.184, 0.412, -0.493)
  await shot('head')
  await move(-10.277, 6.24, -0.031, -0.578)
  await shot('chair')
  await action('sit')
  await p.keyboard.press('r')
  await action('rise')
  await shot('seated')
  await p.keyboard.press('r')
  await action('sit')
  const back = await p.evaluate(() => qa.world.state.view)
  assert.ok(Math.hypot(-10.277 - back.x, 6.24 - back.z) < 0.013)
  await p.evaluate(() => (qa.world.state.night = true))
  await move(-10.2, -6.24, -2.201, -0.109)
  await shot('night')
  await move(0, 9.729, Math.PI, -0.062)
  await shot('door')
  await action('passage')
  assert.deepEqual(errors, [])
  console.log('PASS · second dining room')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
