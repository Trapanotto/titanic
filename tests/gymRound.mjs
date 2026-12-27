import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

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
  page.setDefaultTimeout(95000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&weg=training', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.click('#home.sailing [data-action=tour]')
  await page.waitForSelector('#routeName:visible')
  for (const [i, kind] of ['chain', 'cam', 'slide', 'saddle'].entries()) {
    const result = await page.evaluate(
      async ([index, target]) => {
        const s = qa.world.state
        const text = (id) => document.getElementById(id).textContent
        const frame = () => new Promise(requestAnimationFrame)
        try {
          for (let j = 0; j < 350; j++) {
            await frame()
            if (!text('routeName').startsWith(index + 1 + '/4')) continue
            if (s.action?.kind === 'sit' && s.action.target === target) break
            const turn = Number(
              document.getElementById('bearing').style.transform.split('(')[1].split('rad')[0],
            )
            s.view.yaw -= turn
            if (text('stage') === 'Zum Gerät drehen') s.keys.delete('KeyW')
            else s.keys.add('KeyW')
          }
          return { kind: s.action?.target, view: s.view, label: text('routeName'), stage: text('stage') }
        } finally {
          s.keys.delete('KeyW')
        }
      },
      [i, kind],
    )
    console.log(result)
    assert.equal(result.kind, kind)
    await page.tap('#meet')
    await page.waitForFunction(
      () => document.getElementById('stage').textContent === 'Zum Abschließen aufstehen',
      null,
      { timeout: 3000 },
    )
    assert.ok((await page.textContent('#routeName')).startsWith(i + 1 + '/4'))
    await page.tap('#meet')
    if (i === 1) {
      await page.waitForFunction(() => document.getElementById('routeName').textContent.startsWith('3/4'))
      await page.reload()
      await page.click('#home.sailing #continue')
      await page.waitForSelector('#routeName:visible')
    }
  }
  await page.waitForFunction(
    () => document.getElementById('status').textContent.includes('Training beendet'),
    null,
    { timeout: 5000 },
  )
  await page.keyboard.press('m')
  await page.tap('[data-action=training]')
  await page.waitForFunction(
    () => document.getElementById('routeName').textContent === '1/4 · Fahrrad',
    null,
    { timeout: 4000 },
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
