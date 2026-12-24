import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1100, height: 680 } })
const errors = []
page.setDefaultTimeout(75000)
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
const lock = (captured) =>
  page.waitForFunction(
    (wanted) => (document.pointerLockElement === document.getElementById('world')) === wanted,
    captured,
  )
const shot = (name) => page.screenshot({ path: 'qa-runs/look-' + name + '.jpg', quality: 94 })
try {
  const url = new URL(process.env.URL || 'http://127.0.0.1:5188/')
  url.searchParams.set('test', '')
  url.searchParams.set('raum', 'promenade')
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#home.sailing')
  await page.click('#home [data-action=tour]')
  await lock(true)
  // The strollers keep their own hours. The reader in the deck chair stays.
  await page.evaluate(() => {
    Object.assign(qa.world.state.view, { x: -12.75, z: -10.6, yaw: -1.57, pitch: -0.2 })
  })
  await page.waitForSelector('#meet:visible')
  await page.keyboard.press('r')
  await page.waitForSelector('#speech:visible')
  assert.ok(await page.textContent('#words'))
  assert.equal(await page.locator('dialog[open]').count(), 0)
  await lock(true)
  await shot('subtitle')
  await page.keyboard.down('s')
  await page.waitForTimeout(420)
  await page.keyboard.up('s')
  await page.mouse.move(584, 309)
  await page.waitForSelector('#speech', { state: 'hidden', timeout: 14000 })
  await lock(true)
  await page.keyboard.press('l')
  await page.waitForSelector('#exposure')
  await lock(false)
  await page.locator('#exposure').press('ArrowLeft')
  assert.equal(await page.textContent('#ev'), '-0,1 EV')
  await page.locator('#shafts').uncheck()
  await page.locator('#shafts').check()
  await shot('settings')
  await page.click('[data-action=resume]')
  await lock(true)
  await page.keyboard.press('m')
  await lock(false)
  await page.click('[data-deck="1"]')
  await page.click('[data-place="lounge"]')
  await lock(true)
  await page.waitForFunction(() => document.querySelector('#location').textContent.includes('Salon'))
  await shot('salon')
  await page.keyboard.press('Escape')
  await lock(false)
  await page.waitForSelector('#hud [data-action=back]:visible')
  await page.mouse.click(515, 338)
  await lock(true)
  await page.keyboard.press('f')
  await lock(false)
  await page.waitForFunction(() => document.querySelector('#location').textContent.includes('Außenansicht'))
  assert.deepEqual(errors, [])
  console.log('OK', url.href, 'mouse, subtitles, live settings, deck plan, lounge and exterior')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
