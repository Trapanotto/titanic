import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { follow } from './follow.mjs'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1176, height: 720 } })
const errors = []
page.on('pageerror', (e) => {
  console.error(e)
  errors.push(e.message)
})
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&treppe=F')
  await page.getByText('Freitreppe · F-Deck').click()
  await page.waitForFunction(() => window.qa?.world.state.floor.tier === 5)
  const first = await follow(page, 'Umkleide 13')
  assert.deepEqual(first.path, ['stairs/5', 'pool'])
  await follow(page, 'Dusche 2')
  const bath = await follow(page, 'Dampfbad')
  assert.deepEqual(bath.path, ['pool', 'stairs/5', 'bath'])
  await follow(page, 'Elektrisches Bad')
  const stair = await follow(page, 'Freitreppe F-Deck')
  assert.deepEqual(stair.path, ['bath', 'stairs/5'])
  await page.keyboard.press('m')
  await page.fill('#finder', 'Schwimmbad')
  assert.equal(await page.locator('#found [data-point]').count(), 15)
  await page.fill('#finder', 'Türkisches Bad')
  assert.equal(await page.locator('#found [data-point]').count(), 7)
  await page.fill('#finder', 'Heissluftbad')
  await page.locator('#found [data-point]').first().click()
  await page.waitForFunction(() => document.querySelector('#location').textContent === 'Heißluftbad')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
