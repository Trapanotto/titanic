import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const desktop = process.env.RADIO_DESKTOP === '1'
  const page = await browser.newPage(
    desktop
      ? { viewport: { width: 1120, height: 720 } }
      : { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true },
  )
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&weg=funk', process.env.URL || 'http://127.0.0.1:5188/').href)
  const press = async (s) => {
    if (desktop) {
      await page.focus(s)
      await page.keyboard.press('Enter')
    } else await page.tap(s)
  }
  const enter = async () => {
    await page.waitForFunction(() => document.querySelector('#meet').textContent.includes('Funkübung öffnen'))
    if (desktop) await page.keyboard.press('r')
    else await press('#meet')
    await page.waitForSelector('#radio-practice')
  }
  const type = async (text) => {
    for (const c of text)
      if (desktop) await page.keyboard.press(c.toLowerCase())
      else await press('[data-key="' + c + '"]')
  }
  const shot = async (index) => {
    await page.screenshot({ path: 'qa-runs/radio-' + desktop + '-' + index + '.jpg' })
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth + 1,
      ),
    )
  }
  await press('#home.sailing [data-action=tour]')
  await enter()
  await shot(0)
  await press('[data-listen]')
  await type('MG')
  assert.match(await page.textContent('#radio-practice [role=status]'), /Versuch/)
  assert.ok(await page.isDisabled('[data-confirm]'))
  await page.keyboard.press('Escape')
  await enter()
  await type('PA')
  assert.match(await page.textContent('#radio-practice [role=status]'), /Carpathia/)
  await press('[data-confirm]')
  await page.reload()
  await press('#home.sailing #continue')
  await enter()
  assert.match(await page.textContent('#modalTitle'), /Nach Gehör/)
  assert.doesNotMatch(await page.textContent('.radio-tape'), /−/)
  await press('[data-listen]')
  await press('[data-reveal]')
  assert.match(await page.textContent('.radio-tape'), /−/)
  await shot(1)
  if (!desktop) {
    await press('[data-reveal]')
    await page.keyboard.press('Escape')
    await press('#more')
    await press('#sheet [data-action=sound]')
    await enter()
    assert.ok(await page.isDisabled('[data-listen]'))
    assert.match(await page.textContent('.radio-tape'), /−/)
  }
  await type('MKC')
  await press('[data-confirm]')
  await type('----')
  assert.ok(await page.isDisabled('[data-confirm]'))
  await type('.-.--')
  assert.match(await page.textContent('#radio-practice [role=status]'), /Titanic/)
  await shot(2)
  await page.evaluate(() => {
    const key = qa.world.morse
    qa.world.morse = (message) => {
      window.lastCall = message
      key(message)
    }
  })
  await press('[data-confirm]')
  assert.equal(await page.evaluate(() => window.lastCall), 'MGY')
  await page.waitForFunction(() =>
    document.querySelector('#status').textContent.includes('Funkübung beendet'),
  )
  if (desktop) {
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.pointerLockElement)
    if (await page.isHidden('#home')) await page.keyboard.press('Escape')
  } else await press('#hud [data-action=back]')
  await press('#home.sailing [data-action=missions]')
  assert.match(await page.textContent('[data-mission=funk]'), /Erneut spielen/)
  assert.deepEqual(errors, [])
  console.log('Funkübung abgeschlossen', desktop ? 'Desktop' : 'Touch')
} finally {
  await browser.close()
}
