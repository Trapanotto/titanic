import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
try {
  await page.goto(new URL('?test', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.waitForSelector('#home.sailing', { timeout: 60000 })
  for (const [id, answers] of Object.entries({
    uhr: '1020',
    gepaeck: '1201',
    service: '1000',
    maschine: '200',
  })) {
    await page.tap('#home [data-action=missions]')
    await page.tap('[data-mission=' + id + ']')
    for (const [index, answer] of [...answers].entries()) {
      console.log(id, index)
      await page.waitForFunction(
        (n) => !qa.world.fitting && document.querySelector('#routeName').textContent.startsWith(n + '/'),
        index + 1,
        { timeout: 15000 },
      )
      await page.tap('#meet')
      await page.waitForSelector('[data-answer]', { timeout: 5000 })
      if (index === 1 && id === 'uhr') {
        await page.tap('dialog .close')
        await page.keyboard.press('j')
        await page.tap('.ship-story summary')
        assert.match(await page.textContent('.ship-story'), /blauer Tinte/)
        await page.tap('dialog .close')
        await page.tap('#hud [data-action=back]')
        await page.tap('#home [data-action=missions]')
        await page.tap('[data-mission=uhr]')
        await page.waitForFunction(
          () => !qa.world.fitting && document.querySelector('#meet').textContent.includes('Löschblatt'),
        )
        await page.tap('#meet')
        await page.tap('.ship-story summary')
        assert.match(await page.textContent('.ship-story'), /blauer Tinte/)
      }
      if (index === 2 && id === 'maschine') {
        assert.ok(await page.isDisabled('[data-answer]'))
        await page.tap('[data-step="4"]')
        assert.ok(await page.isDisabled('[data-answer]'))
        await page.tap('[data-step="4"]')
        assert.equal(await page.textContent('#rpm'), '72 U/min')
      }
      if (index === 2 && id === 'service') {
        await page.tap('[data-drink=Tee]')
        await page.tap('[data-drink=Milch]')
        assert.ok(await page.isDisabled('[data-answer]'))
        await page.tap('[data-drink=Milch]')
        await page.tap('[data-drink=Wasser]')
      }
      if (index === 0) {
        await page.tap('[data-answer="' + ((+answer + 1) % 3) + '"]')
        assert.ok(await page.textContent('#clue'))
      }
      await page.tap('[data-answer="' + answer + '"]')
      if (index === answers.length - 1) {
        await page.tap('[data-dismiss]')
        assert.ok(
          await page.evaluate((k) => JSON.parse(localStorage.getItem('titanic.1912.missions'))[k].done, id),
        )
      } else await page.tap('[data-travel]')
    }
    await page.tap('#hud [data-action=back]')
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(
    errors,
    await page.evaluate(() => [
      qa.world.state.id,
      qa.world.state.view,
      document.querySelector('#meet').textContent,
      document.querySelector('#modalTitle')?.textContent,
      document.querySelector('#stage').textContent,
    ]),
  )
  throw e
} finally {
  await browser.close()
}
