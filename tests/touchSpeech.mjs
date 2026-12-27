import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 568, height: 320 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.tap('#home.sailing [data-action=tour]')
  await page.waitForFunction(() => window.qa?.world && !qa.world.fitting)
  await page.evaluate(() => qa.go('fore'))
  await page.waitForFunction(() => qa.world.state.id === 'fore' && !qa.world.fitting)
  await page.evaluate(() => {
    const s = qa.world.state
    s.floor = s.floor.ladders[0].destination
    Object.assign(s.view, s.floor.spawn, { yaw: Math.PI })
  })
  await page.waitForFunction(() => qa.world.state.action?.kind === 'telephone', null, { timeout: 5000 })
  await page.tap('#meet')
  await page.waitForSelector('#speech:visible')
  await page.waitForSelector('#meet:visible')
  for (const [width, height] of [
    [568, 320],
    [844, 390],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height })
    const result = await page.evaluate(() => {
      const speech = document.querySelector('#speech')
      speech.style.setProperty('--reading-size', '1.6')
      const covered = ['stick', 'meet', 'crawl', 'jump'].filter((id) => {
        const el = document.getElementById(id)
        const r = el.getBoundingClientRect()
        return !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      })
      const box = speech.getBoundingClientRect()
      const action = document.querySelector('#meet').getBoundingClientRect()
      const crawl = document.querySelector('#crawl').getBoundingClientRect()
      const overlap =
        Math.max(0, Math.min(action.right, crawl.right) - Math.max(action.left, crawl.left)) *
        Math.max(0, Math.min(action.bottom, crawl.bottom) - Math.max(action.top, crawl.top))
      return { covered, top: box.top, overlap }
    })
    console.log(width, result)
    assert.deepEqual(result.covered, [])
    assert.equal(result.overlap, 0)
    assert.ok(result.top >= 0)
    if (width === 568) {
      const client = await page.context().newCDPSession(page)
      const box = await page.locator('#words').boundingBox()
      const swipe = (type, offset) =>
        client.send('Input.dispatchTouchEvent', {
          type,
          touchPoints:
            type === 'touchEnd' ? [] : [{ x: box.x + box.width / 2, y: box.y + box.height - offset }],
        })
      await swipe('touchStart', 10)
      await swipe('touchMove', 50)
      await swipe('touchMove', 90)
      await swipe('touchEnd')
      await page.waitForFunction(() => document.querySelector('#words').scrollTop > 0, null, {
        timeout: 2000,
      })
      await page.tap('#meet')
      await page.waitForSelector('#meet:visible', { timeout: 2500 })
      await page.waitForFunction(() => document.querySelector('#words').scrollTop === 0, null, {
        timeout: 2000,
      })
    }
  }
  await page.tap('#crawl')
  assert.equal(await page.getAttribute('#crawl', 'aria-pressed'), 'true')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
