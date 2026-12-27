import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const errors = []
page.on('pageerror', (e) => {
  console.error(e)
  errors.push(String(e))
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.error(m.text())
    errors.push(m.text())
  }
})
await mkdir('qa-runs/routes', { recursive: true })
async function shot(name) {
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'qa-runs/routes/' + name + '.jpg', quality: 92 })
}
const locate = async (query) => {
  await page.keyboard.press('m')
  await page.fill('#finder', query)
  await page.click('#found [data-walk]')
  await page.waitForFunction(() => !document.querySelector('#guide').hidden)
}
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&kabine=B51')
  await page.getByText('B51 betreten').click()
  await page.waitForFunction(() => window.qa?.world.state.current?.area === 'salon')
  await page.keyboard.press('m')
  await page.waitForSelector('.apartment')
  assert.equal(await page.locator('.apartment button').count(), 10)
  await shot('suite')
  await page.click('[data-action="pin"]')
  await page.keyboard.press('m')
  await page.click('.apartment .gallery')
  await page.waitForFunction(() => qa.world.state.current?.area === 'gallery')
  await page.keyboard.press('m')
  await page.click('[data-seek="0"]')
  await page.waitForFunction(() => document.querySelector('#range').textContent.includes('Markierung'))
  await page.reload()
  await page.click('#home.sailing #continue')
  await page.waitForFunction(() => window.qa?.world.state.current?.area === 'gallery')
  await page.waitForFunction(() => document.querySelector('#range').textContent.includes('Markierung'))
  await page.keyboard.press('m')
  assert.match(await page.textContent('[data-seek="0"]'), /B51/)
  await page.click('[data-unpin="0"]')
  assert.equal(await page.locator('[data-seek]').count(), 0)
  assert.equal(await page.locator('.stop-route').count(), 0)
  assert.equal(await page.evaluate(() => localStorage.getItem('titanic.1912.pins')), '[]')
  await page.keyboard.press('Escape')
  await locate('B53')
  await shot('guide')
  assert.match(await page.textContent('#range'), /B53/)
  // Follow the live HUD alone. Subdivide the movement to use the actual
  // collision and staircase code on each frame with no route state injection.
  const result = await page.evaluate(async () => {
    const w = qa.world,
      s = w.state
    const visited = new Set()
    for (let i = 0; i < 190; i++) {
      await new Promise(requestAnimationFrame)
      const p = s.view
      visited.add(s.current?.area || s.id)
      if (s.current?.number === 53) return [...visited]
      const css = document.getElementById('bearing').style.transform
      const angle = Number(css.split('(')[1].split('rad')[0])
      p.yaw -= angle
      s.floor.move(p, -0.108 * Math.sin(p.yaw), -0.108 * Math.cos(p.yaw))
    }
    return [...visited, s.view]
  })
  console.log('Followed guide', result)
  assert.deepEqual(result, ['gallery', 'salon', 'front'])
  await locate('C41')
  await page.keyboard.press('m')
  await page.waitForSelector('.stop-route')
  await page.fill('#finder', 'Privat')
  await shot('search')
  await page.click('.stop-route')
  await page.waitForFunction(() => document.querySelector('#guide').hidden)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.keyboard.press('m')
  await page.waitForSelector('.apartment')
  await shot('phone')
  assert.ok(
    await page.evaluate(() => {
      const rect = (q) => document.querySelector(q).getBoundingClientRect()
      return rect('.suite-title').top > rect('.outline').bottom && rect('.legend').bottom < rect('.chart').top
    }),
  )
  assert.ok(
    await page.evaluate(
      () => document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth + 1,
    ),
  )
  await page.keyboard.press('Escape')
  await page.evaluate(() => qa.go('boat'))
  await locate('B51')
  assert.match(await page.textContent('#range'), /Zum Gang/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
