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
import { mkdir } from 'node:fs/promises'
await mkdir('qa-runs/foyer', { recursive: true })
const snap = async (name) => {
  await page.waitForTimeout(340)
  await page.screenshot({ path: 'qa-runs/foyer/' + name + '.jpg', quality: 93 })
}
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&treppe=Boot')
  await page.getByText('Freitreppe · Bootsdeck').click()
  await page.waitForFunction(() => window.qa?.world.state.floor.tier === -1)
  await page.keyboard.press('m')
  await page.click('[data-action="pin"]')
  const walk = (q) => follow(page, q)
  const f = await walk('Freitreppe F-Deck')
  assert.deepEqual(f.path, [
    'stairs/-1',
    'stairs/11',
    'stairs/0',
    'stairs/12',
    'stairs/1',
    'stairs/13',
    'stairs/2',
    'stairs/14',
    'stairs/3',
    'stairs/15',
    'stairs/4',
    'stairs/5',
  ])
  const pool = await walk('Schwimmbad')
  assert.equal(pool.path.at(-1), 'pool')
  const bath = await walk('Türkisches Bad')
  assert.deepEqual(bath.path, ['pool', 'stairs/5', 'bath'])
  const again = await walk('Freitreppe F-Deck')
  assert.equal(again.path.at(-1), 'stairs/5')
  const dining = await walk('Speisesaal der ersten')
  assert.ok(dining.path.includes('reception') && dining.path.at(-1) === 'dining')
  await snap('arrive-dining')
  const returned = await walk()
  assert.ok(returned.path.includes('reception') && returned.path.at(-1) === 'stairs/-1')
  await page.evaluate(() => qa.go('dining'))
  await page.evaluate(() => Object.assign(qa.world.state.view, { x: 1.02, z: -8.91, pitch: -0.48, yaw: 0 }))
  await page.waitForFunction(() => qa.world.state.action?.kind === 'menu')
  await snap('card')
  await page.keyboard.press('r')
  await page.getByText('Abendessen', { exact: true }).waitFor()
  await snap('menu')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
