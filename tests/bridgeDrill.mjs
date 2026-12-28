import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 720 } })
  page.setDefaultTimeout(95000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&weg=wache', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.click('#home.sailing [data-action=tour]')
  await page.waitForSelector('#routeName:visible')
  for (const [i, kind] of ['helm', 'plot', 'bell', 'bearing', 'lamp'].entries()) {
    const result = await page.evaluate(async (index) => {
      const s = qa.world.state
      const text = (id) => document.getElementById(id).textContent
      const frame = () => new Promise(requestAnimationFrame)
      try {
        for (let j = 0; j < 350; j++) {
          await frame()
          if (!text('routeName').startsWith(index + 1 + '/5')) continue
          if (text('stage') === 'R drücken') break
          const turn = Number(
            document.getElementById('bearing').style.transform.split('(')[1].split('rad')[0],
          )
          s.view.yaw -= turn
          if (text('stage') === 'Zum Instrument drehen') s.keys.delete('KeyW')
          else s.keys.add('KeyW')
        }
        return { kind: s.action?.kind, view: s.view, label: text('routeName'), stage: text('stage') }
      } finally {
        s.keys.delete('KeyW')
      }
    }, i)
    console.log(result)
    assert.equal(result.kind, kind)
    assert.equal(result.stage, 'R drücken')
    await page.keyboard.press('r')
  }
  await page.waitForFunction(
    () => document.getElementById('status').textContent.includes('Brückenwache beendet'),
    null,
    { timeout: 5000 },
  )
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.pointerLockElement, null, { timeout: 4000 })
  if (await page.isHidden('#home')) await page.keyboard.press('Escape')
  await page.click('#home [data-action=missions]', { timeout: 6000 })
  assert.match(await page.textContent('#mission-tally'), /1 von 12/)
  assert.match(await page.textContent('[data-mission=wache]'), /Erneut spielen/)
  assert.equal(await page.locator('[data-restart=wache]').count(), 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
