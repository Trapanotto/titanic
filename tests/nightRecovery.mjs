import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.tap('#start')
  await page.waitForSelector('#pause:visible')
  const lose = () =>
    page.evaluate(() => {
      const gl = document.querySelector('#ocean').getContext('webgl2')
      window.contextExtension = gl.getExtension('WEBGL_lose_context')
      window.contextExtension.loseContext()
    })
  await lose()
  await page.waitForSelector('#graphicsNotice:text("unterbrochen")')
  assert.ok(await page.isDisabled('#resume'))
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.night.pause.v1')))
  assert.ok(Number.isFinite(saved.minutes))
  const time = await page.textContent('#clock')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(1200)
  assert.equal(await page.textContent('#clock'), time)
  assert.ok(await page.isVisible('#overlay'))
  await page.evaluate(() => window.contextExtension.restoreContext())
  await page.waitForSelector('#graphicsNotice:text("wieder verfügbar")')
  assert.ok(await page.isVisible('#resume'))
  await page.tap('#resume')
  await page.waitForSelector('#pause:visible')
  await page.waitForFunction((t) => document.querySelector('#clock').textContent !== t, time)
  await page.keyboard.press('p')
  await page.check('#photoStereo')
  await lose()
  await page.waitForSelector('#graphicsNotice:text("unterbrochen")')
  assert.ok(await page.isHidden('#photoBar'))
  await page.reload()
  await page.tap('#loadPause')
  await page.waitForSelector('#pause:visible')
  assert.deepEqual(errors, [])
  console.log('WebGL loss, pause, recovery, 3D photo interruption and reload OK')
} finally {
  await browser.close()
}
