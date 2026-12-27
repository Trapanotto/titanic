import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&treppe=B', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.tap('#home.sailing [data-action=tour]')
  await page.waitForSelector('#minimap:visible')
  await page.waitForFunction(() => !qa.world.fitting)
  await page.evaluate(() => {
    Object.assign(qa.world.state.view, { x: -4.85, z: 4.3, yaw: Math.PI / 2, pitch: -0.031 })
  })
  await page.waitForFunction(() => qa.world.state.action?.kind === 'lift', null, { timeout: 5000 })
  const status = () =>
    page.evaluate(() => ({
      climbing: qa.world.state.climbing,
      tier: qa.world.state.floor.tier,
      recorded: JSON.parse(localStorage.getItem('titanic.1912.journal') || '[]').includes('lift'),
    }))
  const initial = { climbing: false, tier: 1, recorded: false }
  assert.deepEqual(await status(), initial)
  await page.tap('#more')
  await page.tap('#sheet [data-action=photo]')
  for (const name of ['Kamera heben', 'Kamera senken']) {
    await page.getByRole('button', { name }).tap()
    assert.deepEqual(await status(), initial)
  }
  await page.tap('[data-photo=close]')
  await page.tap('#meet')
  await page.waitForSelector('.lift-panel')
  await page.keyboard.press('Escape')
  assert.deepEqual(await status(), initial)
  await page.tap('#meet')
  await page.tap('.lift-panel [data-lift="1"]')
  assert.deepEqual(await status(), { climbing: true, tier: 1, recorded: true })
  await page.waitForFunction(() => !qa.world.state.climbing, null, { timeout: 20000 })
  assert.deepEqual(await status(), { climbing: false, tier: 0, recorded: true })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
