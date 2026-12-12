import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1120, height: 700 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
import { follow } from './follow.mjs'
const walk = (q) => follow(page, q)
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&kabine=B51&blick=promenade')
  await page.getByText('B51 betreten').click()
  await page.waitForFunction(() => window.qa?.world.state.current?.area === 'gallery')
  await page.keyboard.press('m')
  await page.click('[data-action="pin"]')
  const c = await walk('C62')
  assert.ok(c.path.includes('hall2') && c.path.includes('hall3'))
  const b = await walk()
  assert.match(b.path.at(-1), /gallery/)
  const a = await walk('Gymnastikraum')
  assert.ok(a.path.includes('hall1') && a.path.includes('hall0') && a.path.includes('gym'))
  const p = await walk('B53')
  assert.match(p.path.at(-1), /front/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
