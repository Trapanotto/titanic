import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'purser')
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
  await page.evaluate(() => qa.go('purser'))

  await shot('enquiry')
  await move(-1.072, 1.464, 0, -0.285)
  await shot('dispatch')
  await action('dispatch')
  await page.keyboard.press('r')
  await shot('sent')
  await move(2.16, -1.765, 0, -0.144)
  await shot('letters')
  await move(2.154, -1.824, 1.553, -0.24)
  await shot('office')
  await move(-1.47, -1.559, -0.22, -0.376)
  await shot('desk')
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}
