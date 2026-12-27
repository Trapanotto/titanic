import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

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
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&raum=promenade', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.tap('#home.sailing [data-action=tour]')
  await page.waitForSelector('#stick:visible')
  const client = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  async function push() {
    const box = await page.locator('#stick').boundingBox()
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    await touch('touchStart', { id: 1, x, y })
    await touch('touchMove', { id: 1, x, y: y - 95 })
    await page.waitForFunction(() => qa.world.state.stick.run, null, { timeout: 4000 })
  }
  const neutral = async () => {
    assert.deepEqual(await page.evaluate(() => qa.world.state.stick), {
      x: 0,
      y: 0,
      run: false,
      crawl: false,
    })
    assert.equal(await page.locator('#stick.held,#stick.run').count(), 0)
  }
  await page.waitForFunction(() => !qa.world.fitting)
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction((w) => innerWidth === w, width, { timeout: 4000 })
    for (const id of ['crawl', 'jump', 'stick', 'minimap']) {
      assert.ok(
        await page.evaluate((id) => {
          const el = document.getElementById(id)
          const { x, y, width, height } = el.getBoundingClientRect()
          return (
            width >= 44 &&
            height >= 44 &&
            el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
          )
        }, id),
        id + ' at ' + width,
      )
    }
  }
  await page.tap('#crawl')
  await page.waitForFunction(() => qa.world.state.stride.crouch === 1)
  assert.equal(await page.getAttribute('#crawl', 'aria-pressed'), 'true')
  assert.ok(await page.isDisabled('#jump'))
  assert.equal(await page.evaluate(() => qa.world.jump()), false)
  await push()
  assert.equal(await page.locator('#stick.run').count(), 0)
  const speed = await page.evaluate(async () => {
    const state = qa.world.state
    const {
      time,
      view: { x, z },
    } = state
    while (state.time - time < 0.3) await new Promise(requestAnimationFrame)
    return Math.hypot(state.view.x - x, state.view.z - z) / (state.time - time)
  })
  assert.ok(speed > 0.85 && speed < 0.95, 'crawl speed in m/s ' + speed)
  await touch('touchEnd')
  await page.waitForFunction(() => !qa.world.state.stick.run)
  assert.ok(await page.evaluate(() => qa.world.state.stick.crawl && !qa.world.state.keys.has('KeyC')))
  await page.tap('#crawl')
  await page.waitForFunction(() => qa.world.state.stride.crouch === 0)
  await neutral()
  await page.tap('#crawl')
  await page.keyboard.press('p')
  await page.waitForFunction(() => !!qa.world.state.photo)
  assert.equal(await page.getAttribute('#crawl', 'aria-pressed'), 'false')
  assert.ok(await page.isHidden('#crawl'))
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction((w) => innerWidth === w, width)
    const plate = await page.locator('#photo .plate').boundingBox()
    for (const selector of ['#stick', '[data-photo-lift="1"]', '[data-photo-lift="-1"]']) {
      const box = await page.locator(selector).boundingBox()
      assert.ok(
        box.y >= 0 && box.y + box.height <= plate.y,
        selector + ' at ' + width + JSON.stringify({ box, plate }),
      )
    }
  }
  const before = await page.evaluate(() => qa.world.state.photo.pitch)
  for (const [direction, end] of [
    [1, 'touchEnd'],
    [-1, 'touchCancel'],
    [1, 'blur'],
  ]) {
    const box = await page.locator(`[data-photo-lift="${direction}"]`).boundingBox()
    const y = await page.evaluate(() => qa.world.state.photo.y)
    await touch('touchStart', { id: 2, x: box.x + box.width / 2, y: box.y + box.height / 2 })
    await page.waitForFunction(([y, d]) => (qa.world.state.photo.y - y) * d > 0.08, [y, direction], {
      timeout: 4000,
    })
    if (end === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    else await touch(end)
    await page.waitForFunction(() => qa.world.state.photo.lift === 0, null, { timeout: 4000 })
    if (end === 'blur') await touch('touchEnd')
  }
  await page.keyboard.press('h')
  assert.ok(await page.isHidden('#photo .lift'))
  await page.keyboard.press('h')
  await push()
  const down = await page.locator('[data-photo-lift="-1"]').boundingBox()
  await touch('touchStart', { id: 2, x: down.x + 26, y: down.y + 26 })
  await page.waitForFunction(() => qa.world.state.stick.run && qa.world.state.photo.lift === -1, null, {
    timeout: 4000,
  })
  await page.evaluate(async () => {
    for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame)
  })
  assert.equal(await page.evaluate(() => qa.world.state.photo.pitch), before)
  await page.keyboard.press('Escape')
  await neutral()
  await touch('touchEnd')
  await push()
  await page.keyboard.press('m')
  await page.waitForSelector('#finder')
  await neutral()
  await page.keyboard.press('Escape')
  await touch('touchEnd')
  await push()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await neutral()
  await touch('touchCancel')
  await push()
  await touch('touchCancel')
  await neutral()
  // The stick itself must still initiate a climb without simulating ArrowUp.
  await page.evaluate(() => qa.go('engine'))
  await page.waitForFunction(() => !qa.world.fitting)
  await page.evaluate(() => {
    const s = qa.world.state
    const ladder = s.floor.ladders.find((l) => l.destination.tier === 1)
    Object.assign(s.view, { x: ladder.x + 0.26, z: ladder.z, yaw: Math.PI / 2, pitch: 0.27 })
  })
  await page.waitForFunction(() => qa.world.state.action?.kind === 'ladder')
  await push()
  await page.waitForFunction(() => qa.world.state.climbing, null, { timeout: 6000 })
  await page.waitForSelector('#crawl', { state: 'hidden', timeout: 2500 })
  assert.equal(await page.evaluate(() => qa.world.state.keys.has('ArrowUp')), false)
  await touch('touchEnd')
  await page.waitForFunction(() => qa.world.state.floor.tier === 1, null, { timeout: 8000 })
  await neutral()
  assert.ok(await page.isEnabled('#jump'))
  assert.ok(await page.isVisible('#crawl'))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
