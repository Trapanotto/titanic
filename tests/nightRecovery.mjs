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
  await page.addInitScript(() => {
    const schedule = window.requestAnimationFrame.bind(window)
    window.delayMs = 0
    window.requestAnimationFrame = (cb) => schedule((now) => cb(now + window.delayMs))
  })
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
  // A missing 30 seconds would otherwise cost eight minutes of ship time at 16×.
  const clockAfterStall = await page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    await frame()
    await frame()
    const clock = document.querySelector('#clock')
    const before = clock.textContent
    window.delayMs = 30000
    await frame()
    return [before, clock.textContent]
  })
  const minutes = (value) => {
    const [h, m] = value.split(':').map(Number)
    return h * 60 + m
  }
  assert.ok((minutes(clockAfterStall[1]) - minutes(clockAfterStall[0]) + 1440) % 1440 <= 1)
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
