import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { wheelPort, wheelStarboard, navigationRoom } from '../src/wheelhousePlan.ts'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(95000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-460))
  })
  await mkdir('qa-runs', { recursive: true })
  await page.goto(new URL('?test&raum=ruderhaus', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.waitForSelector('#home.sailing')
  const start = page.locator('#home [data-action=tour]')
  assert.equal(await start.textContent(), 'Ruderhaus betreten')
  await start.click()
  await page.waitForFunction(() => window.qa?.world.state.action?.kind === 'helm')
  await page.waitForTimeout(520)
  const picture = (name) => page.screenshot({ path: 'qa-runs/' + name + '.jpg', quality: 95 })
  await picture('sea-helm')
  await page.keyboard.press('r')
  for (const [name, frame] of [
    ['navigation', wheelStarboard],
    ['officer-hall', wheelPort],
  ]) {
    // Set up each shot once. Exercise the real controls, hinges, shadows
    // and collision floor through both crossings, with the GPU enabled.
    await page.evaluate(
      (f) => Object.assign(qa.world.state.view, { x: f.x, z: f.z - 1.45, yaw: f.yaw, pitch: -0.21 }),
      frame,
    )
    await page.waitForTimeout(860)
    await picture('wheel-to-' + name)
    await page.keyboard.down('w')
    await page.waitForFunction(() => qa.world.state.id === 'hall0', null, { timeout: 4800 })
    await page.waitForTimeout(230)
    await page.keyboard.up('w')
    const c = await page.evaluate(() => qa.world.state.current?.key ?? null)
    assert.equal(c, frame === wheelStarboard ? navigationRoom.key : null)
    await page.evaluate(() => {
      qa.world.state.view.yaw += Math.PI
    })
    await page.waitForTimeout(420)
    await picture(name + '-to-wheel')
    await page.keyboard.down('w')
    await page.waitForFunction(() => qa.world.state.id === 'bridge', null, { timeout: 4800 })
    await page.keyboard.up('w')
  }
  assert.deepEqual(errors, [])
  console.log('Wheelhouse, helm, passage and navigating room verified in both directions')
} finally {
  await browser.close()
}
