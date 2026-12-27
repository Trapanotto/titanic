import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 720 } })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&weg=heizer', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.click('#home.sailing [data-action=tour]')
  await page.waitForSelector('#routeName:visible')
  for (const [i, target] of ['2/1/0', '3/1/0', '3/-1/0'].entries()) {
    const result = await page.evaluate(async (index) => {
      const s = qa.world.state
      const text = (id) => document.getElementById(id).textContent
      try {
        for (let j = 0; j < 650; j++) {
          await new Promise(requestAnimationFrame)
          if (!text('routeName').startsWith(index + 1 + '/3')) continue
          if (text('stage') === 'Feuertür öffnen') break
          const turn = parseFloat(document.getElementById('bearing').style.transform.split('(')[1])
          s.view.yaw -= turn
          if (text('stage') === 'Zur mittleren Tür drehen') s.keys.delete('KeyW')
          else s.keys.add('KeyW')
        }
        return { target: s.action?.target, stage: text('stage'), label: text('routeName'), view: s.view }
      } finally {
        s.keys.delete('KeyW')
      }
    }, i)
    console.log(result)
    assert.equal(result.target, target)
    await page.keyboard.press('r')
    await page.waitForFunction(
      () => document.querySelector('#stage').textContent === 'Feuertür schließen',
      null,
      { timeout: 4000 },
    )
    assert.equal(await page.textContent('#routeName'), result.label)
    await page.keyboard.press('r')
    if (i === 0) {
      await page.waitForFunction(() => document.querySelector('#routeName').textContent.startsWith('2/3'))
      await page.reload()
      await page.click('#home.sailing #continue')
      await page.waitForFunction(() => document.querySelector('#routeName').textContent.startsWith('2/3'))
    }
  }
  await page.waitForFunction(
    () => document.querySelector('#status').textContent.includes('Heizerrunde beendet'),
    null,
    { timeout: 5000 },
  )
  await page.keyboard.press('m')
  await page.click('[data-action=fire-round]')
  await page.waitForFunction(() => document.querySelector('#routeName').textContent.startsWith('1/3'))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
