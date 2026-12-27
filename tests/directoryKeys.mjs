import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 840, height: 600 } })
  page.setDefaultTimeout(80000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&raum=bruecke', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.click('#home.sailing [data-action=tour]')
  await page.waitForFunction(() => window.qa?.world?.state.id === 'bridge' && !qa.world.fitting)
  const press = async (...keys) => {
    for (const key of keys) await page.keyboard.press(key)
  }
  const focused = async (selector) =>
    assert.ok(await page.evaluate((s) => document.activeElement.matches(s), selector), selector)
  await press('m')
  await page.fill('#finder', 'xyzxyz')
  await press('Enter')
  await focused('#finder')
  await page.fill('#finder', 'Kabine')
  await press('Enter')
  await focused('#found .destination:first-child [data-room]')
  await press('ArrowRight', 'ArrowDown')
  await focused('#found .destination:nth-child(2) [data-walk]')
  await press('ArrowRight', 'ArrowUp')
  await focused('#found .destination:first-child .add-stop')
  await press('ArrowUp')
  await focused('#finder')
  await page.focus('#found .destination:nth-child(30) [data-room]')
  await press('ArrowDown')
  await focused('#found > button')
  await press('Enter')
  await focused('#found .destination:nth-child(31) [data-room]')
  await press('ArrowUp')
  await focused('#found .destination:nth-child(30) [data-room]')
  await page.fill('#finder', 'Steuerrad')
  await press('ArrowDown', 'ArrowRight', 'ArrowRight', 'Enter')
  await focused('#finder')
  assert.match(await page.textContent('#planner li'), /Steuerrad/)
  await page.fill('#finder', 'C41')
  await press('Enter', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'Enter')
  await page.waitForFunction(() => document.querySelector('#routeName').textContent.includes('C41'), null, {
    timeout: 5000,
  })
  assert.equal(await page.evaluate(() => qa.world.state.id), 'bridge')
  await press('m')
  await page.fill('#finder', 'Dampfbad')
  await press('Enter')
  await focused('#found [data-point]')
  await press('Enter')
  await page.waitForFunction(
    () => qa.world.state.id === 'bath' && document.querySelector('#location').textContent === 'Dampfbad',
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
