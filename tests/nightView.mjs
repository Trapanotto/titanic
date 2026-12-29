import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#start')
  await p.waitForSelector('#pause:visible')
  for (const width of [320, 375, 401, 768, 980]) {
    await p.setViewportSize({ width, height: 640 })
    const pause = await p.locator('#pause').boundingBox()
    assert.ok(pause.x + pause.width <= width, 'Pause visible at ' + width)
  }
  await p.setViewportSize({ width: 375, height: 730 })
  await p.tap('#immersive')
  await p.waitForSelector('#event', { state: 'hidden' })
  for (const id of ['clock', 'stats', 'compass', 'skip', 'assist']) assert.ok(await p.isHidden('#' + id), id)
  for (const id of ['stick', 'pause', 'lantern', 'immersive']) assert.ok(await p.isVisible('#' + id), id)
  await p.tap('#watchKey')
  await p.waitForSelector('#watch:visible')
  assert.ok(await p.isVisible('#compass'))
  assert.match(await p.innerText('#watchTime'), /23:4. · Ablegen in \d+ Min\./)
  const hand = await p.getAttribute('#minuteHand', 'transform')
  if (process.env.WATCH_FRAME) await p.screenshot({ path: process.env.WATCH_FRAME })
  await p.waitForFunction(
    (before) => document.querySelector('#minuteHand').getAttribute('transform') !== before,
    hand,
  )
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width, height })
    const watch = await p.locator('#watch').boundingBox()
    for (const id of ['compass', 'use', 'stick']) {
      const box = await p.locator('#' + id).boundingBox()
      if (!box) continue
      assert.ok(
        box.x + box.width <= watch.x ||
          box.x >= watch.x + watch.width ||
          box.y + box.height <= watch.y ||
          box.y >= watch.y + watch.height,
        'Watch clears ' + id + ' at ' + width,
      )
    }
  }
  await p.setViewportSize({ width: 375, height: 730 })
  await p.keyboard.press('t')
  await p.waitForSelector('#watch', { state: 'hidden' })
  assert.ok(await p.isHidden('#compass'))
  await p.keyboard.press('t')
  await p.waitForSelector('#watch:visible')
  await p.waitForSelector('#watch', { state: 'hidden', timeout: 14000 })
  assert.ok(await p.isHidden('#compass'))
  await p.keyboard.press('h')
  await p.waitForSelector('#compass:visible')
  await p.tap('#assist')
  await p.keyboard.press('h')
  await p.waitForSelector('#compass', { state: 'hidden' })
  await p.waitForSelector('#use:visible')
  await p.tap('#pause')
  assert.ok(await p.isChecked('#freeView'))
  await p.reload()
  assert.ok(await p.isChecked('#freeView'))
  await p.uncheck('#sound')
  await p.selectOption('#pace', '160')
  await p.tap('#late')
  await p.tap('#watchKey')
  await p.waitForSelector('#watch:visible')
  assert.match(await p.innerText('#watchTime'), /01:50 · Ablegen in 15 Min\./)
  await p.tap('#pause')
  await p.tap('#resume')
  await p.waitForSelector('#pause:visible')
  assert.ok(await p.isHidden('#watch'))
  assert.equal(await p.getAttribute('#watchKey', 'aria-expanded'), 'false')
  assert.deepEqual(errors, [])
  console.log('Free view, touch controls, interaction and persistence OK')
} finally {
  await browser.close()
}
