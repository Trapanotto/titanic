import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const desktop = process.env.POST_DESKTOP === '1'
  const page = await browser.newPage(
    desktop
      ? { viewport: { width: 1120, height: 720 } }
      : {
          viewport: { width: 320, height: 640 },
          hasTouch: true,
          isMobile: true,
        },
  )
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&weg=post', process.env.URL || 'http://127.0.0.1:5188/').href)
  const choose = async (selector) => {
    if (desktop) {
      await page.focus(selector)
      await page.keyboard.press('Enter')
    } else await page.tap(selector)
  }
  await choose('#home.sailing [data-action=tour]')
  if (desktop) {
    await page.waitForSelector('#routeName:visible')
    await page.keyboard.press('m')
    await choose('[data-action=cancelroute]')
    await page.keyboard.press('j')
    await choose('.wish [data-action=mail-round]')
  }
  const answers = [1, 0, 2, 1]
  for (const [index, action] of [
    'Adresse lesen',
    'Paket wiegen',
    'Eintrag suchen',
    'Sack auswählen',
    'Postsack heben',
  ].entries()) {
    await page.waitForFunction(
      (i) => document.querySelector('#routeName').textContent.startsWith(i + '/5'),
      index + 1,
    )
    const result = await page.evaluate(async (action) => {
      const s = qa.world.state
      const text = (id) => document.getElementById(id).textContent
      try {
        for (let i = 0; i < 400; i++) {
          await new Promise(requestAnimationFrame)
          if (text('stage') === action) break
          const turn = Number(
            document.querySelector('#bearing').style.transform.split('(')[1].split('rad')[0],
          )
          s.view.yaw -= turn
          if (text('stage') === 'Zum Arbeitsplatz drehen') s.keys.delete('KeyW')
          else s.keys.add('KeyW')
        }
        return { stage: text('stage'), height: s.floor.height(s.view.x, s.view.z), view: s.view }
      } finally {
        s.keys.clear()
      }
    }, action)
    console.log(result)
    assert.equal(result.stage, action)
    assert.equal(result.height < -2, index >= 3)
    if (index === 4) {
      if (!desktop) assert.ok((await page.locator('#status').boundingBox()).height < 100)
      await page.screenshot({ path: 'qa-runs/post-hoist.jpg' })
      if (desktop) await page.keyboard.press('r')
      else await page.tap('#meet')
      break
    }
    if (desktop || index % 2) await page.keyboard.press('r')
    else await page.tap('#meet')
    await page.waitForSelector('.mail-slip', { timeout: 4000 })
    if (index === 0) {
      await choose('[data-mail-answer="0"]')
      assert.ok(await page.isDisabled('[data-mail-answer="0"]'))
      assert.match(await page.textContent('#mailHint'), /Zeile/)
      await page.screenshot({ path: 'qa-runs/post-slip.jpg' })
      await page.keyboard.press('Escape')
      if (desktop) await page.keyboard.press('r')
      else await page.tap('#meet')
    }
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth + 1,
      ),
    )
    await choose('[data-mail-answer="' + answers[index] + '"]')
    if (index === 2) {
      await page.reload()
      await choose('#home.sailing #continue')
    }
  }
  await page.waitForFunction(
    () => document.getElementById('status').textContent.includes('Postdienst beendet'),
    null,
    { timeout: 4000 },
  )
  await page.waitForTimeout(1700)
  await page.screenshot({ path: 'qa-runs/post-lift.jpg' })
  await page.keyboard.press('j')
  await page.waitForSelector('.entry')
  assert.match(await page.textContent('.entry'), /Ein Paket für New York/)
  await page.keyboard.press('Escape')
  await page.keyboard.press('m')
  await choose('[data-action=mail-round]')
  await page.waitForFunction(() => document.querySelector('#routeName').textContent.startsWith('1/5'))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
