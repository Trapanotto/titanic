import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.evaluate(() =>
    localStorage.setItem(
      'titanic.1912.missions',
      JSON.stringify({ wache: { done: true }, post: { done: true }, training: { done: true } }),
    ),
  )
  await page.reload()
  await page.tap('#home.sailing [data-action=missions]')
  await page.tap('dialog [data-action=pass]')
  assert.equal(await page.locator('[data-earned=true]').count(), 3)
  assert.equal(await page.locator('[data-stamp]').count(), 12)
  await page.fill('#inscription', 'Zoë & <Anna>')
  assert.equal(await page.textContent('#pass-name'), 'Zoë & <Anna>')
  assert.equal(await page.locator('#pass-name *').count(), 0)
  const download = page.waitForEvent('download', { timeout: 7000 })
  await page.tap('#save-pass')
  const file = await download
  assert.equal(file.suggestedFilename(), 'Titanic-Bordpass.png')
  await file.saveAs('qa-runs/pass.png')
  const png = await readFile('qa-runs/pass.png')
  assert.equal(png.readUInt32BE(16), 1832)
  assert.equal(png.readUInt32BE(20), 1864)
  await page.fill('#inscription', 'W'.repeat(28))
  assert.ok(await page.locator('#pass-name').evaluate((e) => e.getComputedTextLength() < 810))
  await page.fill('#inscription', 'Anna Berger')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [744, 900],
    [1280, 850],
  ]) {
    await page.setViewportSize({ width, height })
    await page.locator('dialog').evaluate((e) => (e.scrollTop = 0))
    assert.ok(await page.locator('dialog').evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
    await page.screenshot({ path: 'qa-runs/pass-' + width + '.jpg' })
  }
  await page.tap('#pass-layout [data-action=missions]')
  await page.tap('dialog [data-action=pass]')
  assert.equal(await page.inputValue('#inscription'), '')
  await page.tap('[data-mission=funk]')
  await page.waitForFunction(() =>
    document.querySelector('#routeName').textContent.includes('Streifen lesen'),
  )
  await page.keyboard.press('j')
  await page.tap('dialog [data-action=pass]')
  assert.equal(await page.locator('#pass-layout [data-mission]').count(), 0)
  await page.tap('#pass-layout [data-action=history]')
  assert.equal(await page.textContent('#modalTitle'), 'Reisetagebuch')
  await page.tap('dialog [data-action=pass]')
  assert.equal(await page.locator('[data-pass-walk=funk]').count(), 0)
  await page.tap('[data-pass-walk=proviant]')
  await page.waitForFunction(() => document.querySelector('#routeName').textContent.includes('1/4 · Obst'))
  assert.equal(await page.evaluate(() => qa.world.state.id), 'wireless')
  assert.deepEqual(errors, [])
  console.log('Bordpass · PNG, Namensfeld, vier Formate, Missionsstart und Tagebuch geprüft')
} finally {
  await browser.close()
}
