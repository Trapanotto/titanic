import { chromium } from 'playwright-core'
import { walkBearing, follow } from './follow.mjs'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await b.newPage({ viewport: { width: 1120, height: 700 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-440))
})
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&raum=kesselraum1&ziel=kesselraum6')
  await page.locator('[data-action=tour]:visible').click()
  await page.waitForFunction(() => window.qa?.world.state.compartment?.title === 'Kesselraum 1')
  await page.keyboard.press('m')
  await page.click('[data-action="pin"]')
  const r = await walkBearing(page, 'Kesselraum 6')
  const expected = Array.from({ length: 6 }, (_, i) => 'boilers/Kesselraum ' + (i + 1))
  assert.deepEqual(r.path, expected)
  assert.equal(await page.textContent('#location'), 'Kesselraum 6')
  assert.deepEqual((await follow(page)).path, expected.reverse())
  assert.equal(await page.textContent('#location'), 'Kesselraum 1')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
