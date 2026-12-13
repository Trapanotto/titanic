import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { follow, walkBearing } from './follow.mjs'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1120, height: 700 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-600))
})
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&raum=veranda&ziel=kohlenfeuer')
  await page.locator('[data-action=tour]:visible').click()
  await page.waitForFunction(() => !!window.qa)
  const a = await walkBearing(page, 'Beide Verandacafés und Rauchsalon')
  assert.deepEqual(a.path, ['veranda', 'smoking'])
  const back = await follow(page, 'Verandacafé')
  assert.deepEqual(back.path, ['smoking', 'veranda'])
  const b = await follow(page, 'Schreibzimmer')
  assert.ok(b.path.includes('hall1') && b.path.at(-1) === 'writing')
  const c = await follow(page, 'Salon der ersten Klasse')
  assert.deepEqual(c.path, ['writing', 'lounge'])
  const d = await follow(page, 'Sekretär')
  assert.deepEqual(d.path, ['lounge', 'writing'])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
