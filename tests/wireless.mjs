import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'wireless')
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
  await page.evaluate(() => qa.go('wireless'))

  await shot('operator')
  await action('morse')
  await page.keyboard.press('r')
  await page.fill('#telegram', 'MGY')
  await page.click('[data-action=send]')
  await move(-0.37, 0.332, -0.086, -0.698)
  await shot('key')
  await move(-1.875, 0.622, 0.432, -0.28)
  await shot('silent')
  await move(2.019, 0.378, -0.818, -0.224)
  await shot('sleep')
  await move(2.266, -0.425, -2.946, -0.191)
  await shot('basin')
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}
