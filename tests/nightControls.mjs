import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true })
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.tap('#nightControls summary')
  for (const id of ['rightStick', 'turnStick', 'largeStick', 'tapStick']) await p.check('#' + id)
  await p.focus('#lookSpeed')
  await p.keyboard.press('End')
  await p.reload()
  assert.equal(await p.inputValue('#lookSpeed'), '200')
  await p.uncheck('#sound')
  await p.tap('#start')
  await p.waitForSelector('#stick:visible')
  const stick = await p.locator('#stick').boundingBox()
  const use = await p.locator('#use').boundingBox()
  assert.ok(stick.width > 100 && stick.x > use.x + use.width)
  const touch = await p.context().newCDPSession(p)
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: stick.x + stick.width * 0.85, y: stick.y + stick.height / 2 }],
  })
  await p.waitForTimeout(450)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await p.tap('#pause')
  const save = await p.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.night.pause.v1')))
  assert.ok(save.yaw < -0.1)
  assert.equal(save.x, 0)
  assert.ok(Math.abs(save.z - 11.2) < 0.05)
  await p.tap('#resume')
  await p.waitForSelector('#stick.ready')
  const centre = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [centre] })
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: centre.x + 26, y: centre.y }],
  })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.equal(await p.innerText('#use'), 'Weste anlegen')
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [centre] })
  await p.waitForTimeout(500)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await p.waitForTimeout(100)
  assert.ok(await p.isVisible('#use'))
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [centre] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
  await p.setViewportSize({ width: 640, height: 320 })
  await p.waitForTimeout(150)
  assert.ok(await p.isVisible('#use'))
  const landscape = await p.locator('#stick').boundingBox()
  assert.ok(landscape.x > 320)
  await p.tap('#stick i')
  await p.waitForSelector('#use', { state: 'hidden' })
  await p.tap('#pause')
  assert.match(await p.innerText('#summary'), /✓ Schwimmweste/)
  await p.tap('#nightControls summary')
  await p.tap('#resetControls')
  assert.equal(await p.inputValue('#lookSpeed'), '100')
  await p.tap('#resume')
  await p.waitForSelector('#stick:visible')
  assert.ok((await p.locator('#stick').boundingBox()).x < 100)
  await p.reload()
  assert.ok(!(await p.isChecked('#turnStick')))
  assert.ok(!(await p.isChecked('#tapStick')))
  console.log('Mirrored controls, large stick, persisted sensitivity and touch turning OK')
} finally {
  await browser.close()
}
