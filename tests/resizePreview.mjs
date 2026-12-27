import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 560, height: 320 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  page.setDefaultTimeout(80000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&raum=promenade', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.tap('#home.sailing [data-action=tour]')
  await page.waitForFunction(() => window.qa?.world?.state.id === 'promenade' && !qa.world.fitting)
  await page.keyboard.press('l')
  await page.waitForSelector('#quality')
  const repeated = await page.evaluate(() => {
    const w = qa.world
    const canvas = w.renderer.domElement
    const observer = new MutationObserver((records) => (window.writes += records.length))
    window.writes = 0
    observer.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] })
    const start = performance.now()
    for (let i = 0; i < 12; i++) w.resize()
    const count = observer.takeRecords().length
    const present = w.present
    window.previews = []
    w.present = (now, preview) => {
      const before = w.renderer.info.render.frame
      present(now, preview)
      if (!w.fitting && w.renderer.info.render.frame > before)
        window.previews.push({
          preview,
          ratio: w.renderer.getPixelRatio(),
          width: canvas.width,
          height: canvas.height,
        })
    }
    return { count, ms: performance.now() - start }
  })
  console.log('12 unchanged resizes', repeated)
  await page.setViewportSize({ width: 620, height: 360 })
  await page.waitForFunction(() => window.previews.some((p) => p.width === 1240))
  const changed = await page.evaluate(() => {
    const count = window.writes
    window.writes = 0
    window.previews = []
    return count
  })
  console.log('rotated', changed)
  await page.selectOption('#quality', '1')
  await page.waitForFunction(() => !qa.world.fitting && qa.world.renderer.getPixelRatio() === 1.65)
  const result = await page.evaluate(() => ({
    previews: window.previews,
    writes: window.writes,
    paused: qa.world.state.paused,
  }))
  console.log('paused quality switch', result)
  assert.equal(repeated.count, 0)
  assert.equal(changed, 2)
  assert.equal(result.writes, 2)
  assert.equal(result.paused, true)
  assert.deepEqual(result.previews, [{ preview: true, ratio: 1.65, width: 1023, height: 594 }])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
