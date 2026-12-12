import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'paris')
await mkdir(dir, { recursive: true })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const move = (x, z, yaw, pitch) =>
  page.evaluate(
    (p) => {
      const state = qa.world.state
      if (!state.floor.clear(p.x, p.z)) throw Error('Blocked ' + JSON.stringify(p))
      Object.assign(state.view, p)
    },
    { x, z, yaw, pitch },
  )
const shot = async (name) => {
  await page.waitForTimeout(340)
  await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  console.log(name, await page.evaluate(() => qa.world.state.action?.kind))
}
const action = (kind) => page.waitForFunction((k) => qa.world.state.action?.kind === k, kind, { timeout: 5500 })
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await page.locator('[data-action=tour]:visible').click()
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  await page.evaluate(() => qa.go('paris'))

  await shot('entry')
  await move(0, 6.8, 1.29, -0.28)
  await shot('window')
  await action('sit')
  await page.keyboard.press('r')
  await action('rise')
  await shot('seated')
  await page.keyboard.press('r')
  await action('sit')
  await move(-0.24, 3.85, -1.05, -0.16)
  await shot('bay')
  await move(0.46, 0, -1.571, -0.05)
  await shot('portal')
  await move(0, -6.83, 0, -0.1)
  await shot('buffet')
  await move(0, -2, Math.PI, -0.179)
  await shot('reverse')
  await move(0.02, -5, 1.56, -0.44)
  await shot('linen')
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}
