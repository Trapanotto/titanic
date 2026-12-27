import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 480 } })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&kabine=B51', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.getByText('B51 betreten').click()
  await page.waitForFunction(() => window.qa?.world.state.current?.area === 'salon' && !qa.world.fitting)
  await page.keyboard.press('m')
  await page.fill('#finder', 'B53')
  await page.click('#found [data-walk]')
  await page.waitForFunction(() => document.querySelector('#range').textContent.includes('B53'))
  await page.evaluate(async () => {
    const { Navigator } = await import('/src/navigator.ts')
    const next = Navigator.prototype.next
    window.directions = 0
    Navigator.prototype.next = function (...args) {
      window.directions++
      return next.apply(this, args)
    }
  })
  const sample = () =>
    page.evaluate(async () => {
      const before = window.directions
      for (let i = 0; i < 16; i++) await new Promise(requestAnimationFrame)
      return window.directions - before
    })
  const walking = await sample()
  await page.keyboard.press('m')
  await page.waitForSelector('#finder')
  const plan = await sample()
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !qa.world.state.paused)
  const resumed = await sample()
  await page.keyboard.press('p')
  await page.waitForFunction(() => !!qa.world.state.photo)
  const photo = await sample()
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !qa.world.state.photo)
  const returned = await sample()
  console.log('Route queries over 16 frames', { walking, plan, resumed, photo, returned })
  assert.ok(walking && resumed && returned)
  assert.equal(plan, 0)
  assert.equal(photo, 0)
  assert.match(await page.textContent('#range'), /B53/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
