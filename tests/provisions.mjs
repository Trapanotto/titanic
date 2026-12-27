import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const desktop = process.env.PROVISION_DESKTOP === '1'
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
  await page.goto(new URL('?test&weg=proviant', process.env.URL || 'http://127.0.0.1:5188/').href)
  const choose = async (selector) => {
    if (desktop) {
      await page.focus(selector)
      await page.keyboard.press('Enter')
    } else await page.tap(selector)
  }
  await choose('#home.sailing [data-action=tour]')
  const solutions = [
    [1, 2],
    [1, 2],
    [0, 1, 3],
    [0, 2, 4],
  ]
  for (const [index, action] of [
    'Äpfel packen',
    'Milch packen',
    'Käse packen',
    'Mineralwasser packen',
  ].entries()) {
    await page.waitForFunction(
      (i) => document.querySelector('#routeName').textContent.startsWith(i + '/4'),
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
          if (text('stage') === 'Zum Regal drehen') s.keys.delete('KeyW')
          else s.keys.add('KeyW')
        }
        return { stage: text('stage'), height: s.floor.height(s.view.x, s.view.z), view: s.view }
      } finally {
        s.keys.clear()
      }
    }, action)
    console.log(result)
    assert.equal(result.stage, action)
    if (desktop) await page.keyboard.press('r')
    else await page.tap('#meet')
    await page.waitForSelector('.order-shelf', { timeout: 4000 })
    const pack = (i) => choose('[data-pack="' + i + '"]')
    assert.equal(await page.isDisabled('[data-load]'), true)
    if (index === 0) {
      await pack(0)
      await pack(1)
      assert.match(await page.textContent('dialog output'), /zu viel/)
      await page.keyboard.press('Escape')
      if (desktop) await page.keyboard.press('r')
      else await page.tap('#meet')
      await pack(1)
      await pack(0)
    }
    for (const i of solutions[index]) await pack(i)
    assert.equal(await page.isEnabled('[data-load]'), true)
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth + 1,
      ),
    )
    await page.screenshot({ path: 'qa-runs/provision-' + index + '-' + desktop + '.jpg' })
    await choose('[data-load]')
    if (index === 1) {
      await page.reload()
      await choose('#home.sailing #continue')
    }
  }
  await page.waitForFunction(
    () => document.getElementById('status').textContent.includes('Frühstücksdienst beendet'),
    null,
    { timeout: 5000 },
  )
  if (desktop) {
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.pointerLockElement, null, { timeout: 4000 })
    if (await page.isHidden('#home')) await page.keyboard.press('Escape')
  } else await choose('#hud [data-action=back]')
  await page.waitForSelector('#home.sailing:visible', { timeout: 6000 })
  await choose('#home.sailing [data-action=missions]')
  assert.match(await page.textContent('[data-mission=proviant]'), /Erneut spielen/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
