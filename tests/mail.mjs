import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'mail')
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
  await p.evaluate(() => qa.go('mail'))
  await shot('entry')
  await move(-0.495, 2.749, 1.149, -0.236)
  await shot('slots')
  await move(-1.693, -2.438, 0.064, -0.486)
  await shot('scale')
  await move(1.536, -2.284, 0.036, -0.405)
  await shot('books')
  await move(0.008, -0.32, 0.021, -0.783)
  await shot('stairs')
  await move(0.018, -5.341, 0.243, -0.15)
  await shot('bags')
  await move(0.16, -7.934, -1.12, -0.114)
  await shot('hoist')
  await move(0.086, -5.944, 3.041, 0.26)
  await shot('up')
  await move(0, -11.722, 0, -0.118)
  await shot('orlop')
  await move(0, 3.176, Math.PI, -0.081)
  await action('passage')
  await p.evaluate(() => qa.go('store'))
  await shot('passage')
  for (const [name, x, z, yaw, pitch] of [
    ['fruit', -2.351, 5.136, 1.512, -0.11],
    ['vegetables', 2.268, 4.646, -1.514, -0.152],
    ['milk', -2.408, 0.569, 1.324, -0.171],
    ['cheese', 2.295, 0.663, -1.092, -0.203],
    ['wine', -2.549, -4.719, 1.545, -0.089],
    ['water', 2.534, -4.813, -1.36, -0.236],
    ['hatch', 0, 2.919, -2.214, -0.019],
  ]) {
    await move(x, z, yaw, pitch)
    await shot(name)
  }
  await move(0, 6.196, Math.PI, -0.081)
  await action('passage')
  assert.deepEqual(errors, [])
  console.log('PASS · mail and stores')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
