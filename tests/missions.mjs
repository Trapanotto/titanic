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
  const show = async () => {
    await page.tap('#home.sailing [data-action=missions]')
    assert.equal(await page.locator('#missions article').count(), 12)
  }
  const back = async () => {
    await page.tap('#hud [data-action=back]')
    await page.waitForSelector('#home.sailing:visible')
  }
  const step = async (text) =>
    page.waitForFunction(
      (t) => !qa.world.fitting && document.querySelector('#routeName').textContent.includes(t),
      text,
      { timeout: 20000 },
    )
  await page.goto(new URL('?test', process.env.URL || 'http://127.0.0.1:5188/').href)
  await show()
  await page.tap('[data-mission=post]')
  await step('1/5 · Briefsortierung')
  await page.tap('#meet')
  await page.tap('[data-mail-answer="1"]')
  await step('2/5')
  await back()
  await show()
  await page.tap('[data-mission=wache]')
  await step('1/5 · Steuerrad')
  await page.tap('#meet')
  await step('2/5')
  await back()
  await page.reload()
  await page.waitForSelector('#home.sailing')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [768, 600],
    [980, 720],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction((w) => innerWidth === w, width)
    const hidden = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#home .links button, #home .modes button:not([hidden])'))
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.x < 0 ||
            r.right > innerWidth ||
            r.bottom > innerHeight ||
            !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          )
        })
        .map((b) => b.textContent),
    )
    console.log(width, hidden)
    await page.screenshot({ path: 'qa-runs/mission-home-' + width + '.jpg' })
    assert.deepEqual(hidden, [])
    await show()
    await page.screenshot({ path: 'qa-runs/mission-panel-' + width + '.jpg' })
    assert.equal(await page.locator('[data-restart]').count(), 2)
    assert.equal(
      await page.evaluate(
        () => document.querySelector('dialog').scrollWidth > document.querySelector('dialog').clientWidth + 1,
      ),
      false,
    )
    await page.keyboard.press('Escape')
  }
  await show()
  await page.tap('[data-mission=post]')
  await step('2/5 · Einschreiben')
  assert.equal(await page.evaluate(() => qa.world.state.id), 'mail')
  await back()
  await show()
  await page.tap('[data-mission=wache]')
  await step('2/5 · Mittagsposition')
  await back()
  await show()
  await page.tap('[data-restart=post]')
  await step('1/5 · Briefsortierung')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
