import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.setDefaultTimeout(30000)
const trip = (k) => page.tap('[data-trip="' + k + '"]')
const shot = (name) => page.screenshot({ path: 'qa-runs/p3-' + name + '.jpg' })
const status = () =>
  page.evaluate(() => [
    document.querySelector('#modalTitle')?.textContent,
    document.querySelector('#routeName').textContent,
    document.querySelector('#meet').textContent,
    window.qa?.world.state.id,
    window.qa?.world.state.view,
    window.qa?.world.state.current?.key,
  ])
try {
  await page.goto(new URL('?test', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.waitForSelector('#home.sailing', { timeout: 80000 })
  await shot('home')
  for (const [i, id] of ['first', 'second', 'third', 'crew'].entries()) {
    await page.tap('#home [data-action=travel]')
    if (!i) await shot('roles')
    await trip('role-' + id)
    await page.fill('#traveller', 'Zoë & <Mira>')
    await trip('issue')
    assert.equal(await page.locator('.travel-ticket strong').first().textContent(), 'Zoë & Mira')
    if (!i) {
      await shot('ticket')
      const download = page.waitForEvent('download')
      await trip('download')
      const bytes = await readFile(await (await download).path())
      assert.equal(bytes.readUInt32BE(16), 1440)
      assert.equal(bytes.readUInt32BE(20), 600)
    }
    await trip('check')
    await trip('choose-' + (i % 2))
    for (let n = 1; n < 7; n++) {
      console.log(id, n + 1)
      await trip('direct')
      await page.waitForFunction(
        (n) =>
          !qa.world.fitting &&
          document.querySelector('#routeName').textContent.startsWith(n + 1 + '/8') &&
          !document.querySelector('#meet').hidden,
        n,
        { timeout: 18000 },
      )
      if (n === 2 && !i) {
        await page.tap('#hud [data-action=back]')
        await page.reload()
        await page.tap('#home #continue')
        await page.waitForFunction(
          () => window.qa && !qa.world.fitting && document.querySelector('#meet').textContent.includes('Ada'),
        )
        await page.keyboard.press('j')
        await page.tap('.journey summary')
        await trip('jump')
        await page.waitForFunction(
          () => !qa.world.fitting && document.querySelector('#meet').textContent.includes('Ada'),
        )
      }
      if (n >= 4) assert.equal(await page.evaluate(() => qa.world.state.night), true)
      await page.tap('#meet')
      await page.waitForSelector('[data-trip=choose-0]', { timeout: 4500 })
      if (!i && n === 2) await shot('choice')
      await trip('choose-' + (i % 2))
    }
    assert.equal(await page.textContent('#modalTitle'), 'Was bleibt')
    assert.equal(await page.locator('.travel-log li').count(), 7)
    if (!i) await shot('end')
    await trip('home')
  }
  assert.equal(
    await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('titanic.1912.travels'))).length),
    4,
  )
  await page.tap('#home [data-action=travel]')
  await trip('role-first')
  await trip('reset')
  await trip('menu')
  await trip('role-first')
  assert.equal(await page.textContent('#modalTitle'), 'Was bleibt')
  await trip('home')
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(e, errors, page.url(), await status().catch(() => null))
  await shot('failure')
  throw e
} finally {
  await browser.close()
}
